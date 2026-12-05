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
/// Fase 1: «¿Quién ha dicho qué?» (todos escriben, se emparejan respuestas y autores, se desvela con suspense).
/// Plan completo en .arq/borradores/fiesta.md.
/// </summary>
public sealed class Fiesta : IDisposable
{
    public const int Max = 8, Min = 3;
    public const int LargoRespuesta = 60;

    // Tiempos de cada etapa (ms)
    const int TTitulo = 6500, TPresenta = 6000, TPresentaPrimera = 9000, TEscribir = 75_000, TMarcador = 8000;
    const int TEmparejarBase = 30_000, TEmparejarPorRespuesta = 10_000, TEmparejarMax = 100_000;
    public const int TDesvelarPaso = 6500, TDesvelarFin = 2500;
    const int TGracia = 1200;   // cuando ya han contestado todos, un respiro antes de seguir

    // Puntos
    const int PAcierto = 100, PEngano = 50, PTeConozco = 100;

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
        public int Aciertos, Enganos, Respondidas;    // para los premios del podio
        public long MsEscribir;                       // suma de lo que tarda en escribir
        public DateTime UltReaccion;
    }
    static Channel<string> NuevoCanal() => Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });

    record Pregunta(int Id, string Texto);

    /// <summary>Una pregunta de «¿Quién ha dicho qué?».</summary>
    class Ronda
    {
        public required int Num;            // 1, 2, …
        public required string Texto;       // ya con {alguien} cambiado
        public HashSet<int> Juegan = new(); // quién estaba al empezar a escribir
        public long Inicio;                 // ms en que empieza a escribirse
        public Dictionary<int, (string Texto, long Ms)> Respuestas = new();
        public List<(string K, int Autor)> Orden = new();          // respuestas barajadas (K: clave opaca)
        public Dictionary<int, Dictionary<string, int>> Votos = new();   // quién → (respuesta → autor que cree)
        public HashSet<int> Listos = new();
        public object? Resultado;           // lo que se desvela (calculado al cerrar el emparejado)
        public Dictionary<int, int> Delta = new();
        public bool NoCuenta;               // menos de 2 respuestas: no hay nada que emparejar
    }

    readonly IServiceScopeFactory scopes;
    readonly ILogger<Fiesta> log;
    readonly string rutaPreguntas;
    readonly Lock l = new();
    readonly List<Jugador> sala = new();
    readonly Timer reloj;
    List<Pregunta>? preguntas;

    string fase = "sala";        // sala | gala
    string duracion = "normal";  // expres | normal
    int anfitrion;
    int gala;                    // número de gala (para el cliente)
    List<string> plan = new();   // titulo, quien, quien…, podio
    int iPlan;
    string etapa = "";           // titulo | presenta | escribir | emparejar | desvelar | marcador | podio
    long hasta;                  // ms (hora del servidor) en que acaba la etapa; 0 = sin límite
    long desde;                  // ms en que empezó (las animaciones de desvelar y podio van con este reloj)
    int nEtapa;                  // sube con cada etapa (el cliente lo usa para saber que ha cambiado)
    Ronda? ronda;
    int numRonda, totalRondas;
    Dictionary<int, int> puntosAntes = new();
    object? podio;
    readonly Queue<int> usadasGala = new();

    public Fiesta(IServiceScopeFactory scopes, IWebHostEnvironment env, ILogger<Fiesta> log)
    {
        this.scopes = scopes; this.log = log;
        rutaPreguntas = Path.Combine(env.ContentRootPath, "Seed", "fiesta-quien.json");
        reloj = new Timer(_ => Tic(), null, 500, 400);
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
    void AcortarSiTodos(bool todos)
    {
        if (!todos) return;
        var pronto = Ahora + TGracia;
        if (hasta == 0 || hasta > pronto) hasta = pronto;
    }

    IEnumerable<Jugador> Conectados => sala.Where(j => j.Conectado);

    // ---------- La gala ----------
    void Empezar()
    {
        var n = Conectados.Count();
        totalRondas = duracion == "expres" ? 3 : 5;
        plan = ["titulo", .. Enumerable.Repeat("quien", totalRondas), "podio"];
        iPlan = -1; numRonda = 0; ronda = null; podio = null; gala++;
        foreach (var j in sala) { j.Puntos = 0; j.Aciertos = 0; j.Enganos = 0; j.Respondidas = 0; j.MsEscribir = 0; }
        // Quien se había ido antes de empezar, fuera
        sala.RemoveAll(j => !j.Conectado);
        puntosAntes = sala.ToDictionary(j => j.Id, _ => 0);
        usadasGala.Clear();
        fase = "gala";
        log.LogInformation("Fiesta: empieza la gala {Gala} con {N} jugadores", gala, n);
        SiguientePaso();
    }

    void SiguientePaso()
    {
        iPlan++;
        if (iPlan >= plan.Count) { VolverASala(); return; }
        switch (plan[iPlan])
        {
            case "titulo": Etapa("titulo", TTitulo); break;
            case "quien":
                numRonda++;
                ronda = new Ronda { Num = numRonda, Texto = ElegirPregunta() };
                Etapa("presenta", numRonda == 1 ? TPresentaPrimera : TPresenta);
                break;
            case "podio": Podio(); break;
        }
    }

    /// <summary>La etapa actual se ha acabado (por tiempo, porque han terminado todos o porque el anfitrión la salta).</summary>
    void Avanzar()
    {
        switch (etapa)
        {
            case "titulo": SiguientePaso(); break;
            case "presenta":
                ronda!.Juegan = Conectados.Select(j => j.Id).ToHashSet();
                ronda.Inicio = Ahora;
                Etapa("escribir", TEscribir);
                break;
            case "escribir":
                Barajar();
                if (ronda!.NoCuenta) { CerrarRonda(); break; }
                Etapa("emparejar", Math.Min(TEmparejarMax, TEmparejarBase + TEmparejarPorRespuesta * ronda.Orden.Count));
                break;
            case "emparejar":
                CerrarRonda();
                break;
            case "desvelar":
                if (iPlan + 1 < plan.Count && plan[iPlan + 1] == "podio") SiguientePaso();
                else Etapa("marcador", TMarcador);
                break;
            case "marcador":
                puntosAntes = sala.ToDictionary(j => j.Id, j => j.Puntos);
                SiguientePaso();
                break;
            case "podio": break;
        }
    }

    void Barajar()
    {
        var r = ronda!;
        r.Orden = r.Respuestas.Select(kv => (K: Convert.ToHexString(Guid.NewGuid().ToByteArray())[..8], Autor: kv.Key))
            .OrderBy(_ => Random.Shared.Next()).ToList();
        r.NoCuenta = r.Orden.Count < 2;
    }

    /// <summary>Corrige el emparejado, reparte puntos y prepara lo que se desvela.</summary>
    void CerrarRonda()
    {
        var r = ronda!;
        var delta = sala.ToDictionary(j => j.Id, _ => 0);
        var aciertosDe = sala.ToDictionary(j => j.Id, _ => 0);
        var desvelar = new List<object>();
        foreach (var (k, autor) in r.Orden)
        {
            var votos = new List<object>();
            int pillado = 0, engano = 0;
            foreach (var (quien, v) in r.Votos)
            {
                if (quien == autor || !v.TryGetValue(k, out var dijo)) continue;
                var bien = dijo == autor;
                votos.Add(new { de = quien, dijo, bien });
                if (bien) { pillado++; delta[quien] += PAcierto; aciertosDe[quien]++; }
                else engano++;
            }
            delta[autor] = delta.GetValueOrDefault(autor) + engano * PEngano;
            var a = sala.FirstOrDefault(j => j.Id == autor);
            if (a != null) a.Enganos += engano;
            desvelar.Add(new { k, texto = r.Respuestas[autor].Texto, autor, votos, pillado, engano, puntosAutor = engano * PEngano });
        }
        // ¡Te conozco!: todas bien (si había al menos dos que emparejar)
        var conozco = new List<int>();
        foreach (var (quien, n) in aciertosDe)
        {
            var aEmparejar = r.Orden.Count(o => o.Autor != quien);
            if (aEmparejar >= 2 && n == aEmparejar) { delta[quien] += PTeConozco; conozco.Add(quien); }
        }
        foreach (var j in sala) { j.Puntos += delta.GetValueOrDefault(j.Id); j.Aciertos += aciertosDe.GetValueOrDefault(j.Id); }
        r.Delta = delta;
        r.Resultado = new { respuestas = desvelar, conozco, delta };
        Etapa("desvelar", r.NoCuenta ? 3500 : TDesvelarFin + TDesvelarPaso * r.Orden.Count);
    }

    void Podio()
    {
        var orden = sala.OrderByDescending(j => j.Puntos).ToList();
        int? Mejor(Func<Jugador, double> f, Func<Jugador, bool>? valido = null)
        {
            var c = sala.Where(valido ?? (_ => true)).OrderByDescending(f).ToList();
            return c.Count > 0 && f(c[0]) > 0 && (c.Count == 1 || f(c[0]) > f(c[1])) ? c[0].Id : null;
        }
        var premios = new List<object>();
        if (Mejor(j => j.Aciertos) is int conoce) premios.Add(new { id = conoce, emoji = "🎯", titulo = "Te conozco", texto = $"{sala.First(j => j.Id == conoce).Aciertos} aciertos emparejando" });
        if (Mejor(j => j.Enganos) is int misterio) premios.Add(new { id = misterio, emoji = "🎭", titulo = "Imprevisible", texto = $"Despistó {sala.First(j => j.Id == misterio).Enganos} veces" });
        if (Mejor(j => j.Respondidas > 0 ? 1e9 / Math.Max(1, j.MsEscribir / j.Respondidas) : 0, j => j.Respondidas >= Math.Max(1, totalRondas - 1)) is int rayo)
            premios.Add(new { id = rayo, emoji = "⚡", titulo = "Dedos de rayo", texto = "El que antes escribe" });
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
            var c = await db.Configs.FindAsync("fiesta:galas");
            var lista = c == null ? new JsonArray() : (JsonNode.Parse(c.Valor) as JsonArray ?? new JsonArray());
            lista.Insert(0, new JsonObject
            {
                ["f"] = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"),
                ["g"] = new JsonArray(ganadores.Select(g => (JsonNode)g).ToArray()),
                ["r"] = new JsonArray(ranking.Select(r => (JsonNode)new JsonArray(r.Id, r.Puntos)).ToArray()),
            });
            while (lista.Count > 50) lista.RemoveAt(lista.Count - 1);
            if (c == null) db.Configs.Add(new Config { Clave = "fiesta:galas", Valor = lista.ToJsonString() }); else c.Valor = lista.ToJsonString();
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

    void VolverASala()
    {
        fase = "sala"; etapa = ""; hasta = 0; ronda = null; podio = null; plan = new(); nEtapa++;
        sala.RemoveAll(j => { if (j.Conectado) return false; j.Canal.Writer.TryComplete(); return true; });
        foreach (var j in sala) j.Puntos = 0;
        CambiaAnfitrionSiHaceFalta();
    }

    // ---------- Preguntas ----------
    List<Pregunta> Preguntas()
    {
        if (preguntas != null) return preguntas;
        try
        {
            using var doc = JsonDocument.Parse(File.ReadAllText(rutaPreguntas));
            preguntas = doc.RootElement.EnumerateArray().Select(e => new Pregunta(e.GetProperty("id").GetInt32(), e.GetProperty("t").GetString()!)).ToList();
        }
        catch (Exception e) { log.LogError(e, "Fiesta: no se pudieron leer las preguntas"); preguntas = [new(0, "¿Qué es lo primero que harías si fueras invisible un día?")]; }
        return preguntas;
    }

    HashSet<int>? usadas;   // preguntas ya salidas (se leen una vez y se guardan al cambiar)

    /// <summary>Una pregunta que no haya salido hace poco (las usadas se guardan en Config["fiesta:usadas"]).</summary>
    string ElegirPregunta()
    {
        var todas = Preguntas();
        usadas ??= LeerUsadas();
        var libres = todas.Where(p => !usadas.Contains(p.Id) && !usadasGala.Contains(p.Id)).ToList();
        if (libres.Count == 0) { usadas.Clear(); libres = todas.Where(p => !usadasGala.Contains(p.Id)).ToList(); }
        if (libres.Count == 0) libres = todas;
        var p = libres[Random.Shared.Next(libres.Count)];
        usadasGala.Enqueue(p.Id);
        usadas.Add(p.Id);
        var copia = usadas.ToList();
        _ = Task.Run(() => GuardarUsadas(copia));
        var nombres = Conectados.Select(j => j.Nombre).ToList();
        return p.Texto.Replace("{alguien}", nombres.Count > 0 ? nombres[Random.Shared.Next(nombres.Count)] : "Briska");
    }

    HashSet<int> LeerUsadas()
    {
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var c = db.Configs.Find("fiesta:usadas");
            return c == null ? new() : JsonSerializer.Deserialize<HashSet<int>>(c.Valor) ?? new();
        }
        catch { return new(); }
    }

    async Task GuardarUsadas(List<int> usadas)
    {
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var c = await db.Configs.FindAsync("fiesta:usadas");
            var v = JsonSerializer.Serialize(usadas);
            if (c == null) db.Configs.Add(new Config { Clave = "fiesta:usadas", Valor = v }); else c.Valor = v;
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
            var yo = sala.FirstOrDefault(j => j.Id == id);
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
                case "respuesta":
                {
                    if (fase != "gala" || etapa != "escribir" || ronda == null || !ronda.Juegan.Contains(id)) return;
                    var t = Limpia(m["texto"]?.GetValue<string>());
                    if (t.Length == 0) { ronda.Respuestas.Remove(id); break; }
                    var primera = !ronda.Respuestas.ContainsKey(id);
                    var ms = Ahora - ronda.Inicio;
                    ronda.Respuestas[id] = (t, primera ? ms : ronda.Respuestas[id].Ms);
                    if (primera) { yo.Respondidas++; yo.MsEscribir += ms; }
                    AcortarSiTodos(ronda.Juegan.Where(j => sala.Any(x => x.Id == j && x.Conectado)).All(ronda.Respuestas.ContainsKey));
                    break;
                }
                case "emparejar":
                {
                    if (fase != "gala" || etapa != "emparejar" || ronda == null) return;
                    var votos = new Dictionary<string, int>();
                    var autores = ronda.Orden.Where(o => o.Autor != id).ToDictionary(o => o.K, o => o.Autor);
                    var usados = new HashSet<int>();
                    if (m["votos"] is JsonObject vs)
                        foreach (var (k, v) in vs)
                        {
                            if (!autores.ContainsKey(k) || v == null || !int.TryParse(v.ToString(), out var quien)) continue;
                            if (quien == id || !autores.ContainsValue(quien) || !usados.Add(quien)) continue;
                            votos[k] = quien;
                        }
                    ronda.Votos[id] = votos;
                    if (m["listo"]?.GetValue<bool>() == true) ronda.Listos.Add(id); else ronda.Listos.Remove(id);
                    AcortarSiTodos(Conectados.All(j => ronda.Listos.Contains(j.Id) || ronda.Orden.All(o => o.Autor == j.Id)));
                    break;
                }
                case "reaccion":
                {
                    var e = m["e"]?.GetValue<string>() ?? "";
                    if (!Reacciones.Contains(e) || DateTime.UtcNow - yo.UltReaccion < TimeSpan.FromMilliseconds(600)) return;
                    yo.UltReaccion = DateTime.UtcNow;
                    Evento(new { tipo = "reaccion", de = id, e });
                    return;
                }
                default: return;
            }
            Difundir();
        }
    }

    static string Limpia(string? t)
    {
        t = new string((t ?? "").Where(c => !char.IsControl(c)).ToArray());
        t = System.Text.RegularExpressions.Regex.Replace(t, @"\s+", " ").Trim();
        return t.Length > LargoRespuesta ? t[..LargoRespuesta].TrimEnd() : t;
    }

    // ---------- Envío ----------
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(JsonSerializer.Serialize(o));
    void Evento(object e) { foreach (var j in sala) Enviar(j, e); }

    void Difundir() { foreach (var j in sala) Enviar(j, Vista(j)); }

    /// <summary>Lo que ve cada uno: nunca las respuestas de otros con su autor antes de desvelarlas.</summary>
    object Vista(Jugador yo)
    {
        object? r = null;
        if (fase == "gala" && ronda != null && etapa is "presenta" or "escribir" or "emparejar" or "desvelar")
        {
            var juego = ronda.Juegan.Contains(yo.Id);
            r = etapa switch
            {
                "presenta" => new { num = ronda.Num, total = totalRondas, pregunta = ronda.Texto },
                "escribir" => new
                {
                    num = ronda.Num, total = totalRondas, pregunta = ronda.Texto, juego,
                    mia = ronda.Respuestas.TryGetValue(yo.Id, out var mia) ? mia.Texto : null,
                    hechos = ronda.Respuestas.Keys, juegan = ronda.Juegan,
                },
                "emparejar" => new
                {
                    num = ronda.Num, total = totalRondas, pregunta = ronda.Texto,
                    mia = ronda.Respuestas.TryGetValue(yo.Id, out var mia2) ? mia2.Texto : null,
                    respuestas = ronda.Orden.Where(o => o.Autor != yo.Id).Select(o => new { k = o.K, texto = ronda.Respuestas[o.Autor].Texto }),
                    candidatos = ronda.Orden.Where(o => o.Autor != yo.Id).Select(o => o.Autor).OrderBy(x => x),
                    misVotos = ronda.Votos.GetValueOrDefault(yo.Id) ?? new(),
                    listos = ronda.Listos,
                    // los que tienen algo que emparejar (para la lista de «ya está»)
                    emparejan = sala.Where(j => j.Conectado && ronda.Orden.Any(o => o.Autor != j.Id)).Select(j => j.Id),
                },
                _ => new { num = ronda.Num, total = totalRondas, pregunta = ronda.Texto, noCuenta = ronda.NoCuenta, paso = TDesvelarPaso, fin = TDesvelarFin, resultado = ronda.Resultado },
            };
        }
        return new
        {
            tipo = "estado", ahora = Ahora, yo = yo.Id, anfitrion, fase, duracion, gala, min = Min, max = Max,
            jugadores = sala.Select(j => new { id = j.Id, nombre = j.Nombre, color = j.Color, puntos = j.Puntos, conectado = j.Conectado }),
            etapa = new { tipo = etapa, n = nEtapa, desde, hasta, ronda = numRonda, rondas = totalRondas },
            // durante el desvelado y el marcador, los puntos de antes de la ronda (para no destripar el resultado)
            antes = etapa is "desvelar" or "marcador" ? puntosAntes : null,
            ronda = r,
            podio = etapa == "podio" ? podio : null,
        };
    }
}
