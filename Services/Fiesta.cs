using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// La Gran Fiesta de Briska: concurso para 3-8 móviles en la misma sala, presentado por Briska. Una sola sala en memoria.
/// El servidor lleva la gala entera: quién está, quién es el anfitrión, el plan de pruebas, el reloj de cada etapa
/// (con un temporizador propio) y los puntos. Cada cambio manda a cada jugador su vista completa ("estado") por SSE,
/// con la hora del servidor para que los relojes de todos los móviles vayan a la par.
/// Pruebas (cada una en su fichero): «¿Quién ha dicho qué?» (Fiesta.Quien.cs), duelos por parejas con ruleta
/// (Fiesta.Duelo.cs), preguntas Disney y la gran final «Todo o nada» (Fiesta.Disney.cs). Plan en .arq/borradores/fiesta.md.
/// </summary>
public sealed partial class Fiesta : IDisposable
{
    public const int Max = 8, Min = 3;
    const int TTitulo = 6500, TMarcador = 8000;
    const int TGracia = 1200;   // cuando ya han acabado todos, un respiro antes de seguir

    static readonly string[] Paleta = ["#e8b84a", "#ef4444", "#22c55e", "#06b6d4", "#f472b6", "#a3e635", "#f97316", "#8b5cf6", "#4d96ff", "#14b8a6"];
    static readonly HashSet<string> Reacciones = ["😂", "😱", "👏", "🤔", "😍", "🙈"];

    class Jugador
    {
        public required int Id; public required string Nombre; public required string Color;
        public Channel<string> Canal = NuevoCanal();
        public Guid Token = Guid.NewGuid();
        public DateTime Visto = DateTime.UtcNow;
        public bool Conectado = true;
        public DateTime Desde = DateTime.UtcNow;      // desde cuándo está (des)conectado
        public int Puntos;
        // para los premios del podio
        public int Aciertos, Enganos, Respondidas, DuelosGanados, Disney;
        public long MsEscribir;
        public int Esperas;                           // duelos que le ha tocado mirar (impares)
        public DateTime UltReaccion;
        public void Limpiar() { Puntos = 0; Aciertos = 0; Enganos = 0; Respondidas = 0; DuelosGanados = 0; Disney = 0; MsEscribir = 0; Esperas = 0; }
    }
    static Channel<string> NuevoCanal() => Channel.CreateBounded<string>(new BoundedChannelOptions(300) { FullMode = BoundedChannelFullMode.DropOldest });

    /// <summary>Una prueba del plan: tipo, cuál es de las de su tipo y cuántas hay.</summary>
    record Prueba(string Tipo, int N, int De);

    readonly IServiceScopeFactory scopes;
    readonly ILogger<Fiesta> log;
    readonly string seed;
    readonly Lock l = new();
    readonly List<Jugador> sala = new();
    readonly Timer reloj;

    string fase = "sala";        // sala | gala
    string duracion = "normal";  // expres | normal
    int anfitrion;
    int gala;                    // número de gala (para el cliente)
    List<Prueba> plan = new();
    int iPlan;
    string etapa = "";           // titulo | marcador | podio | las de cada prueba
    long hasta;                  // ms (hora del servidor) en que acaba la etapa; 0 = sin límite
    long desde;                  // ms en que empezó (las animaciones van con este reloj)
    int nEtapa;                  // sube con cada etapa (el cliente lo usa para saber que ha cambiado)
    string cartel = "";          // lo que pone arriba: «Pregunta 2/3», «Duelo 1/2», «Disney 4/6», «Gran final»
    Dictionary<int, int> puntosAntes = new();
    object? podio;

    public Fiesta(IServiceScopeFactory scopes, IWebHostEnvironment env, ILogger<Fiesta> log)
    {
        this.scopes = scopes; this.log = log;
        seed = Path.Combine(env.ContentRootPath, "Seed");
        reloj = new Timer(_ => Tic(), null, 500, 300);
    }
    public void Dispose() => reloj.Dispose();

    static long Ahora => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    // ---------- Para la tarjeta de Juegos ----------
    /// <summary>(fase, cuántos hay conectados, nombre del anfitrión): para avisar en Juegos de que hay fiesta.</summary>
    public (string Fase, int Conectados, string? Anfitrion) Resumen()
    {
        lock (l) { var c = sala.Count(j => j.Conectado); return (fase, c, sala.FirstOrDefault(j => j.Id == anfitrion)?.Nombre); }
    }

    /// <summary>¿Puede entrar? (null = sí; si no, por qué)</summary>
    public string? NoCabe(int yo)
    {
        lock (l) return sala.Any(j => j.Id == yo) || sala.Count < Max ? null : $"La fiesta está completa ({Max} jugadores).";
    }

    // ---------- Entrar y salir ----------
    public (ChannelReader<string>, Guid)? Entrar(int id, string nombre, Rol rol)
    {
        lock (l)
        {
            var j = sala.FirstOrDefault(x => x.Id == id);
            if (j != null)
            {   // reconexión: conserva sus puntos y lo que llevaba
                j.Canal.Writer.TryComplete();
                j.Canal = NuevoCanal(); j.Token = Guid.NewGuid();
                if (!j.Conectado) { j.Conectado = true; j.Desde = DateTime.UtcNow; }
            }
            else
            {
                if (sala.Count >= Max) return null;
                j = new Jugador { Id = id, Nombre = nombre, Color = ColorLibre(rol) };
                sala.Add(j);
                if (fase == "gala") puntosAntes[id] = 0;
            }
            j.Visto = DateTime.UtcNow;
            if (SinAnfitrionActivo()) anfitrion = id;   // primera en llegar, o el anfitrión se había ido
            Difundir();
            return (j.Canal.Reader, j.Token);
        }
    }

    bool SinAnfitrionActivo() => sala.FirstOrDefault(x => x.Id == anfitrion) is not { Conectado: true };

    string ColorLibre(Rol rol)
    {
        var usados = sala.Select(j => j.Color).ToHashSet();
        var suyo = Marcas.ColorDe(rol);
        return !usados.Contains(suyo) ? suyo : Paleta.FirstOrDefault(c => !usados.Contains(c)) ?? suyo;
    }

    /// <summary>Se ha cortado su canal: si no vuelve en unos segundos, cuenta como desconectado (no pierde los puntos).</summary>
    public void Salir(int id, Guid token) => _ = Task.Delay(TimeSpan.FromSeconds(6)).ContinueWith(_ =>
    {
        lock (l)
        {
            var j = sala.FirstOrDefault(x => x.Id == id && x.Token == token);
            if (j == null || !j.Conectado) return;
            j.Conectado = false; j.Desde = DateTime.UtcNow;
            CambiaAnfitrionSiHaceFalta();
            AlDesconectar();
            Difundir();
        }
    });

    /// <summary>Se va del todo (botón Salir).</summary>
    public void Irse(int id)
    {
        lock (l)
        {
            var j = sala.FirstOrDefault(x => x.Id == id);
            if (j == null) return;
            if (fase == "sala") { sala.Remove(j); j.Canal.Writer.TryComplete(); }
            else { j.Conectado = false; j.Desde = DateTime.UtcNow; j.Canal.Writer.TryComplete(); }
            CambiaAnfitrionSiHaceFalta();
            AlDesconectar();
            Difundir();
        }
    }

    public void Latido(int id) { lock (l) { var j = sala.FirstOrDefault(x => x.Id == id); if (j != null) j.Visto = DateTime.UtcNow; } }

    void CambiaAnfitrionSiHaceFalta()
    {
        if (!SinAnfitrionActivo()) return;
        var otro = sala.FirstOrDefault(x => x.Conectado);
        if (otro != null) anfitrion = otro.Id;
    }

    /// <summary>Alguien se ha ido: si era al único que se esperaba, la etapa no se queda colgada.</summary>
    void AlDesconectar()
    {
        if (fase != "gala") return;
        switch (etapa)
        {
            case "escribir" or "emparejar": QuienComprobarTodos(); break;
            case "duelo": DueloComprobarTodos(); break;
            case "disney" or "final" or "final-apuesta": DisneyComprobarTodos(); break;
        }
    }

    // ---------- Reloj ----------
    void Tic()
    {
        try
        {
            lock (l)
            {
                var cambio = false;
                var ahoraUtc = DateTime.UtcNow;
                // En la sala, quien lleva un rato desconectado se va; en la gala se le guarda el sitio
                if (fase == "sala")
                {
                    var idos = sala.Where(j => !j.Conectado && ahoraUtc - j.Desde > TimeSpan.FromSeconds(40)).ToList();
                    foreach (var j in idos) { sala.Remove(j); j.Canal.Writer.TryComplete(); cambio = true; }
                }
                else if (sala.All(j => !j.Conectado) && sala.Count > 0 && sala.Max(j => j.Desde) < ahoraUtc.AddMinutes(-5))
                {   // todos se han ido hace rato: fiesta abandonada
                    VolverASala(); cambio = true;
                }
                if (fase == "gala" && hasta > 0 && Ahora >= hasta) { Avanzar(); cambio = true; }
                if (cambio) Difundir();
            }
        }
        catch (Exception e) { log.LogWarning(e, "Fiesta: error en el reloj"); }
    }

    void Etapa(string tipo, int ms)
    {
        etapa = tipo; nEtapa++;
        desde = Ahora;
        hasta = ms > 0 ? desde + ms : 0;
    }

    /// <summary>Acorta la etapa si ya han acabado todos (con un respiro).</summary>
    void AcortarSiTodos(bool todos, int gracia = TGracia)
    {
        if (!todos) return;
        var pronto = Ahora + gracia;
        if (hasta == 0 || hasta > pronto) hasta = pronto;
    }

    IEnumerable<Jugador> Conectados => sala.Where(j => j.Conectado);
    Jugador? J(int id) => sala.FirstOrDefault(j => j.Id == id);

    // ---------- La gala ----------
    /// <summary>
    /// Exprés (≈10 min): 2 preguntas, 1 duelo, Disney (4) y final. Normal (≈20 min): 3 preguntas, 2 duelos, Disney (6) y final.
    /// Las pruebas se alternan para que no haya dos iguales seguidas.
    /// </summary>
    static List<Prueba> Plan(string duracion) => duracion == "expres"
        ? [new("titulo", 1, 1), new("quien", 1, 2), new("duelo", 1, 1), new("disney", 1, 1), new("quien", 2, 2), new("final", 1, 1), new("podio", 1, 1)]
        : [new("titulo", 1, 1), new("quien", 1, 3), new("duelo", 1, 2), new("quien", 2, 3), new("disney", 1, 1), new("duelo", 2, 2), new("quien", 3, 3), new("final", 1, 1), new("podio", 1, 1)];

    void Empezar()
    {
        plan = Plan(duracion);
        iPlan = -1; podio = null; gala++;
        // Quien se había ido antes de empezar, fuera
        sala.RemoveAll(j => !j.Conectado);
        foreach (var j in sala) j.Limpiar();
        puntosAntes = sala.ToDictionary(j => j.Id, _ => 0);
        NuevaGalaQuien(); NuevaGalaDuelo(); NuevaGalaDisney();
        fase = "gala";
        log.LogInformation("Fiesta: empieza la gala {Gala} ({Duracion}) con {N} jugadores", gala, duracion, sala.Count);
        SiguientePaso();
    }

    void SiguientePaso()
    {
        iPlan++;
        if (iPlan >= plan.Count) { VolverASala(); return; }
        var p = plan[iPlan];
        switch (p.Tipo)
        {
            case "titulo": cartel = ""; Etapa("titulo", TTitulo); break;
            case "quien": cartel = $"Pregunta {p.N}/{p.De}"; EmpezarQuien(p); break;
            case "duelo": cartel = $"Duelo {p.N}/{p.De}"; EmpezarDuelo(p); break;
            case "disney": EmpezarDisney(); break;
            case "final": cartel = "Gran final"; EmpezarFinal(); break;
            case "podio": cartel = ""; Podio(); break;
        }
    }

    /// <summary>Se ha acabado una prueba: marcador (o, si ya toca, el podio).</summary>
    void FinPrueba()
    {
        if (iPlan + 1 < plan.Count && plan[iPlan + 1].Tipo == "podio") SiguientePaso();
        else Etapa("marcador", TMarcador);
    }

    /// <summary>La etapa actual se ha acabado (por tiempo, porque han terminado todos o porque el anfitrión la salta).</summary>
    void Avanzar()
    {
        switch (etapa)
        {
            case "titulo": SiguientePaso(); break;
            case "marcador":
                puntosAntes = sala.ToDictionary(j => j.Id, j => j.Puntos);
                SiguientePaso();
                break;
            case "podio": break;
            case "presenta" or "escribir" or "emparejar" or "desvelar": AvanzarQuien(); break;
            case "ruleta" or "duelo" or "resultado": AvanzarDuelo(); break;
            default: AvanzarDisney(); break;   // disney-intro, disney, disney-sol, final-*
        }
    }

    void Sumar(int id, int puntos) { var j = J(id); if (j != null) j.Puntos += puntos; }

    void Podio()
    {
        var orden = sala.OrderByDescending(j => j.Puntos).ToList();
        int? Mejor(Func<Jugador, double> f, Func<Jugador, bool>? valido = null)
        {
            var c = sala.Where(valido ?? (_ => true)).OrderByDescending(f).ToList();
            return c.Count > 0 && f(c[0]) > 0 && (c.Count == 1 || f(c[0]) > f(c[1])) ? c[0].Id : null;
        }
        var premios = new List<object>();
        if (Mejor(j => j.Aciertos) is int conoce) premios.Add(new { id = conoce, emoji = "🎯", titulo = "Te conozco", texto = $"{J(conoce)!.Aciertos} aciertos emparejando" });
        if (Mejor(j => j.Enganos) is int misterio) premios.Add(new { id = misterio, emoji = "🎭", titulo = "Imprevisible", texto = $"Despistó {J(misterio)!.Enganos} veces" });
        if (Mejor(j => j.DuelosGanados) is int duelista) premios.Add(new { id = duelista, emoji = "⚔️", titulo = "Rey de los duelos", texto = $"{J(duelista)!.DuelosGanados} duelos ganados" });
        if (Mejor(j => j.Disney) is int disney) premios.Add(new { id = disney, emoji = "🏰", titulo = "Corazón Disney", texto = $"{J(disney)!.Disney} aciertos Disney" });
        if (premios.Count < 3 && Mejor(j => j.Respondidas > 0 ? 1e9 / Math.Max(1, j.MsEscribir / j.Respondidas) : 0, j => j.Respondidas >= 2) is int rayo)
            premios.Add(new { id = rayo, emoji = "⚡", titulo = "Dedos de rayo", texto = "Quien antes escribe" });
        var max = orden.FirstOrDefault()?.Puntos ?? 0;
        var ganadores = orden.Where(j => j.Puntos == max && max > 0).Select(j => j.Id).ToList();
        podio = new { ranking = orden.Select(j => new { id = j.Id, puntos = j.Puntos }), ganadores, premios };
        Etapa("podio", 0);
        var ids = sala.Select(j => j.Id).ToList();
        var ranking = orden.Select(j => (j.Id, j.Puntos)).ToList();
        _ = Task.Run(() => Guardar(ids, ganadores, ranking));
    }

    /// <summary>Al acabar: cuenta el día a todos, guarda la gala en el historial y tira el dado de los ganadores.</summary>
    async Task Guardar(List<int> ids, List<int> ganadores, List<(int Id, int Puntos)> ranking)
    {
        try
        {
            using var s = scopes.CreateScope();
            var m = s.ServiceProvider.GetRequiredService<Marcas>();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            foreach (var id in ids) await m.Actividad(id);
            // Historial de galas (las últimas 50) para Récords
            var c = await db.Configs.FindAsync(ClaveGalas);
            var lista = c == null ? new JsonArray() : (JsonNode.Parse(c.Valor) as JsonArray ?? new JsonArray());
            lista.Insert(0, new JsonObject
            {
                ["f"] = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"),
                ["g"] = new JsonArray(ganadores.Select(g => (JsonNode)g).ToArray()),
                ["r"] = new JsonArray(ranking.Select(r => (JsonNode)new JsonArray(r.Id, r.Puntos)).ToArray()),
            });
            while (lista.Count > 50) lista.RemoveAt(lista.Count - 1);
            if (c == null) db.Configs.Add(new Config { Clave = ClaveGalas, Valor = lista.ToJsonString() }); else c.Valor = lista.ToJsonString();
            await db.SaveChangesAsync();
            foreach (var g in ganadores)
            {
                var dado = await m.Tirar(g, "fiesta", "Por ganar la Gran Fiesta de Briska");
                if (dado == null) continue;
                lock (l) foreach (var j in sala.Where(j => j.Id == g)) Enviar(j, new { tipo = "dado", dado });
            }
        }
        catch (Exception e) { log.LogWarning(e, "Fiesta: no se pudo guardar la gala"); }
    }

    public const string ClaveGalas = "fiesta:galas";
    public record Gala(DateTime Fecha, List<int> Ganadores, List<(int Id, int Puntos)> Ranking);

    /// <summary>Historial de galas (para Récords).</summary>
    public static List<Gala> LeerGalas(string? valor)
    {
        var res = new List<Gala>();
        if (string.IsNullOrEmpty(valor)) return res;
        try
        {
            foreach (var g in JsonNode.Parse(valor)!.AsArray())
            {
                if (g == null) continue;
                var f = DateTime.TryParse(g["f"]?.GetValue<string>(), out var d) ? d : DateTime.MinValue;
                var gan = g["g"]!.AsArray().Select(x => x!.GetValue<int>()).ToList();
                var rk = g["r"]!.AsArray().Select(x => (x![0]!.GetValue<int>(), x[1]!.GetValue<int>())).ToList();
                res.Add(new Gala(f, gan, rk));
            }
        }
        catch { }
        return res;
    }

    void VolverASala()
    {
        fase = "sala"; etapa = ""; hasta = 0; podio = null; plan = new(); nEtapa++; cartel = "";
        ronda = null; duelo = null; disney = null; final = null;
        sala.RemoveAll(j => { if (j.Conectado) return false; j.Canal.Writer.TryComplete(); return true; });
        foreach (var j in sala) j.Limpiar();
        CambiaAnfitrionSiHaceFalta();
    }

    // ---------- Bancos de preguntas (sin repetir hasta agotarlas) ----------
    readonly Dictionary<string, HashSet<int>> usadas = new();

    /// <summary>Elige n ids de «todos» que no hayan salido (las usadas se guardan en Config).</summary>
    List<int> ElegirSinRepetir(string banco, IReadOnlyCollection<int> todos, int n, Func<int, bool>? valido = null)
    {
        if (!usadas.TryGetValue(banco, out var us)) usadas[banco] = us = LeerUsadas(banco);
        var pool = todos.Where(i => valido?.Invoke(i) ?? true).ToList();
        var libres = pool.Where(i => !us.Contains(i)).ToList();
        if (libres.Count < n) { us.ExceptWith(pool); libres = pool; }
        var elegidos = libres.OrderBy(_ => Random.Shared.Next()).Take(n).ToList();
        us.UnionWith(elegidos);
        var copia = us.ToList();
        _ = Task.Run(() => GuardarUsadas(banco, copia));
        return elegidos;
    }

    static string ClaveUsadas(string banco) => banco == "quien" ? "fiesta:usadas" : $"fiesta:usadas:{banco}";

    HashSet<int> LeerUsadas(string banco)
    {
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var c = db.Configs.Find(ClaveUsadas(banco));
            return c == null ? new() : JsonSerializer.Deserialize<HashSet<int>>(c.Valor) ?? new();
        }
        catch { return new(); }
    }

    async Task GuardarUsadas(string banco, List<int> ids)
    {
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var clave = ClaveUsadas(banco);
            var c = await db.Configs.FindAsync(clave);
            var v = JsonSerializer.Serialize(ids);
            if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = v }); else c.Valor = v;
            await db.SaveChangesAsync();
        }
        catch (Exception e) { log.LogWarning("Fiesta: no se pudieron guardar las preguntas usadas: {Msg}", e.Message); }
    }

    // ---------- Mensajes ----------
    public void Recibir(int id, JsonObject m)
    {
        var tipo = m["tipo"]?.GetValue<string>() ?? "";
        lock (l)
        {
            var yo = J(id);
            if (yo == null) return;
            yo.Visto = DateTime.UtcNow;
            var esAnfitrion = id == anfitrion;
            switch (tipo)
            {
                case "duracion":
                    if (!esAnfitrion || fase != "sala") return;
                    duracion = m["valor"]?.GetValue<string>() == "expres" ? "expres" : "normal";
                    break;
                case "empezar":
                    if (!esAnfitrion || fase != "sala" || Conectados.Count() < Min) return;
                    Empezar();
                    break;
                case "saltar":   // el anfitrión no quiere esperar más
                    if (!esAnfitrion || fase != "gala" || etapa == "podio") return;
                    Avanzar();
                    break;
                case "terminar":
                    if (!esAnfitrion || fase != "gala") return;
                    VolverASala();
                    Evento(new { tipo = "aviso", texto = "El anfitrión ha terminado la fiesta." });
                    break;
                case "otra":
                    if (!esAnfitrion || fase != "gala" || etapa != "podio") return;
                    VolverASala();
                    break;
                case "reaccion":
                {
                    var e = m["e"]?.GetValue<string>() ?? "";
                    if (!Reacciones.Contains(e) || DateTime.UtcNow - yo.UltReaccion < TimeSpan.FromMilliseconds(600)) return;
                    yo.UltReaccion = DateTime.UtcNow;
                    Evento(new { tipo = "reaccion", de = id, e });
                    return;
                }
                default:
                    if (fase != "gala") return;
                    // Mensajes de cada prueba; devuelven false si no hay que repintar a todos
                    var repinta = tipo switch
                    {
                        "respuesta" or "emparejar" => RecibirQuien(yo, tipo, m),
                        "marca" or "progreso" or "apuesta" => RecibirDuelo(yo, tipo, m),
                        "disney" or "apuesta-final" => RecibirDisney(yo, tipo, m),
                        _ => false,
                    };
                    if (!repinta) return;
                    break;
            }
            Difundir();
        }
    }

    // ---------- Envío ----------
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(JsonSerializer.Serialize(o));
    void Evento(object e) { foreach (var j in sala) Enviar(j, e); }

    void Difundir() { foreach (var j in sala) Enviar(j, Vista(j)); }

    /// <summary>Lo que ve cada uno (nunca lo que aún no debe saber: autores, respuesta buena…).</summary>
    object Vista(Jugador yo)
    {
        var enGala = fase == "gala";
        return new
        {
            tipo = "estado", ahora = Ahora, yo = yo.Id, anfitrion, fase, duracion, gala, min = Min, max = Max,
            jugadores = sala.Select(j => new { id = j.Id, nombre = j.Nombre, color = j.Color, puntos = j.Puntos, conectado = j.Conectado }),
            etapa = new { tipo = etapa, n = nEtapa, desde, hasta, cartel },
            // durante el desvelado y el marcador, los puntos de antes (para no destripar el resultado y animar el cambio)
            antes = enGala && etapa is "desvelar" or "marcador" ? puntosAntes : null,
            ronda = enGala ? VistaQuien(yo) : null,
            duelo = enGala ? VistaDuelo(yo) : null,
            disney = enGala ? VistaDisney(yo) : null,
            podio = etapa == "podio" ? podio : null,
        };
    }
}
