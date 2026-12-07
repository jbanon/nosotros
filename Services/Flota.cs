using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// Hundir la flota para dos móviles. Hasta tres mesas a la vez en memoria (dos o tres parejas). Aquí el servidor sí es el árbitro: guarda los dos
/// tableros, valida la colocación y los disparos y decide agua / tocado / hundido (nadie ve los barcos del otro).
/// Tras cada cambio manda a cada jugador su vista completa ("estado") por SSE, más un "evento" para animarlo.
/// Reglas: tablero 10x10, barcos que no se tocan, si tocas repites. Cada mesa elige un ESCENARIO (ver <see cref="FlotaEscenarios"/>):
/// historia, flota y trucos propios (olfato de Briska, bombas en cruz, chorro de ducha, tres tiros al azar…), una vez por partida cada uno.
/// Histórico por pareja en Config["flota:{a}-{b}"].
/// </summary>
public class Flota(IServiceScopeFactory scopes, ILogger<Flota> log)
{
    public const int N = 10;
    /// <summary>Los barcos del escenario por defecto (para los tests).</summary>
    public static TipoBarco[] Barcos => FlotaEscenarios.Todos[0].Barcos;

    class Barco { public required TipoBarco Tipo; public required int[] Celdas; }
    record Pista(int C, int N, int[] Zona, string Emoji);
    static void Limpia(Jugador j) { j.Listo = false; j.Flota = null; j.Recibidos.Clear(); j.Usados.Clear(); j.Pistas.Clear(); }
    class Jugador
    {
        public required int Id; public required string Nombre;
        public Channel<string> Canal = Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
        public Guid Token = Guid.NewGuid();
        public DateTime Visto = DateTime.UtcNow;
        public bool Listo;
        public List<Barco>? Flota;                 // null = sin colocar
        public Dictionary<int, string> Recibidos = new();   // celda → agua | tocado
        public HashSet<string> Usados = new();      // trucos ya gastados esta partida
        public List<Pista> Pistas = new();          // lo que han descubierto sus trucos de información (olfato, calculadora…)
    }

    /// <summary>Una mesa: dos jugadores y su partida.</summary>
    class Mesa
    {
        public required int N;
        public readonly List<Jugador> sala = new();
        public string fase = "espera";   // espera | colocar | batalla | fin
        public int partida, turno;
        public string esc = FlotaEscenarios.Defecto;           // escenario elegido
        public HashSet<string> relatos = new();                 // hitos de la historia ya contados en esta partida
        public int? ganador;
        public object? final;            // {victorias, castigo} al acabar
    }

    /// <summary>Hasta 3 mesas a la vez (dos o tres parejas jugando al mismo tiempo).</summary>
    public const int MaxMesas = 3;
    readonly Lock l = new();
    readonly List<Mesa> mesas = new();
    Mesa? MesaDe(int id) => mesas.FirstOrDefault(m => m.sala.Any(j => j.Id == id));

    /// <summary>Todas las mesas llenas y tú no estás en ninguna: quiénes juegan (para el aviso).</summary>
    public string? Ocupada(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) != null || mesas.Count < MaxMesas || mesas.Any(m => m.sala.Count < 2)) return null;
            return string.Join(", ", mesas.Select(m => string.Join(" y ", m.sala.Select(j => j.Nombre))));
        }
    }

    /// <summary>Alguien espera solo en una mesa y no eres tú.</summary>
    public string? EsperaPara(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) is { sala.Count: 2 }) return null;
            return mesas.FirstOrDefault(m => m.sala.Count == 1 && m.sala[0].Id != yo)?.sala[0].Nombre;
        }
    }

    void Limpiar()
    {
        foreach (var m in mesas.ToList())
        {
            var viejos = m.sala.Where(j => DateTime.UtcNow - j.Visto > TimeSpan.FromSeconds(45)).ToList();
            if (viejos.Count == 0) continue;
            foreach (var j in viejos) { m.sala.Remove(j); j.Canal.Writer.TryComplete(); }
            Reiniciar(m, viejos[0].Nombre);
        }
    }

    /// <summary>Alguien se ha ido: su mesa vuelve a la sala de espera (y desaparece si se queda vacía).</summary>
    void Reiniciar(Mesa m, string? seFue)
    {
        var enJuego = m.fase is "colocar" or "batalla";
        m.fase = "espera"; m.ganador = null; m.final = null;
        foreach (var j in m.sala) Limpia(j);
        if (seFue != null && enJuego) Evento(m, new { tipo = "seFue", nombre = seFue });
        if (m.sala.Count == 0) mesas.Remove(m);
        DifundirTodas();
    }

    public (ChannelReader<string>, Guid)? Entrar(int id, string nombre)
    {
        lock (l)
        {
            Limpiar();
            var m = MesaDe(id);
            Jugador nuevo;
            if (m != null)
            {   // reconexión: conserva su tablero y su sitio
                var viejo = m.sala.First(j => j.Id == id); viejo.Canal.Writer.TryComplete();
                viejo.Canal = Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
                viejo.Token = Guid.NewGuid(); viejo.Visto = DateTime.UtcNow; nuevo = viejo;
            }
            else
            {
                m = mesas.Where(x => x.sala.Count == 1 && x.fase is "espera" or "fin").OrderBy(x => x.N).FirstOrDefault();
                if (m == null)
                {
                    if (mesas.Count >= MaxMesas) return null;
                    m = new Mesa { N = Enumerable.Range(1, MaxMesas).First(n => mesas.All(x => x.N != n)) };
                    mesas.Add(m);
                }
                nuevo = new Jugador { Id = id, Nombre = nombre }; m.sala.Add(nuevo);
            }
            DifundirTodas();
            return (nuevo.Canal.Reader, nuevo.Token);
        }
    }

    /// <summary>Se cambia a otra mesa donde alguien espera solo (si ninguna de las dos está en partida).</summary>
    public void Cambiar(int id, int n)
    {
        lock (l)
        {
            var de = MesaDe(id); var a = mesas.FirstOrDefault(x => x.N == n);
            if (de == null || a == null || de == a || de.fase is "colocar" or "batalla" || a.fase is "colocar" or "batalla" || a.sala.Count != 1) return;
            var j = de.sala.First(x => x.Id == id);
            de.sala.Remove(j); a.sala.Add(j);
            foreach (var x in a.sala.Concat(de.sala)) Limpia(x);
            a.fase = "espera"; a.final = null; a.ganador = null; de.fase = "espera"; de.final = null; de.ganador = null;
            if (de.sala.Count == 0) mesas.Remove(de);
            DifundirTodas();
        }
    }

    public void Salir(int id, Guid token) => _ = Task.Delay(TimeSpan.FromSeconds(8)).ContinueWith(_ =>
    {
        lock (l)
        {
            var m = MesaDe(id);
            var j = m?.sala.FirstOrDefault(x => x.Id == id && x.Token == token);
            if (m == null || j == null) return;
            m.sala.Remove(j); j.Canal.Writer.TryComplete(); Reiniciar(m, j.Nombre);
        }
    });

    public void Irse(int id)
    {
        lock (l) { var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id); if (m == null || j == null) return; m.sala.Remove(j); j.Canal.Writer.TryComplete(); Reiniciar(m, j.Nombre); }
    }

    public void Latido(int id) { lock (l) { var j = MesaDe(id)?.sala.FirstOrDefault(x => x.Id == id); if (j != null) j.Visto = DateTime.UtcNow; } }

    // ---------- Mensajes ----------
    public async Task Recibir(int id, JsonObject m)
    {
        var tipo = m["tipo"]?.GetValue<string>() ?? "";
        (int a, int b, int g)? guardar = null;
        Mesa? mesa;
        lock (l)
        {
            mesa = MesaDe(id);
            var yo = mesa?.sala.FirstOrDefault(j => j.Id == id); if (mesa == null || yo == null) return;
            var sala = mesa.sala;
            yo.Visto = DateTime.UtcNow;
            var otro = sala.FirstOrDefault(j => j.Id != id);
            switch (tipo)
            {
                case "listo":
                    if (mesa.fase is not ("espera" or "fin")) return;
                    yo.Listo = m["listo"]?.GetValue<bool>() ?? true;
                    if (otro != null && sala.All(j => j.Listo))
                    {
                        mesa.fase = "colocar"; mesa.partida++; mesa.ganador = null; mesa.final = null; mesa.relatos.Clear();
                        foreach (var j in sala) Limpia(j);
                        Evento(mesa, new { tipo = "colocar" });
                    }
                    break;
                case "flota":
                    if (mesa.fase != "colocar") return;
                    var flota = Validar(m["barcos"] as JsonArray, FlotaEscenarios.Buscar(mesa.esc).Barcos);
                    if (flota == null) { Enviar(yo, new { tipo = "error", texto = "Esa colocación no vale: los barcos no pueden salirse ni tocarse." }); return; }
                    yo.Flota = flota;
                    if (otro?.Flota != null)
                    {
                        mesa.fase = "batalla"; mesa.turno = sala[Random.Shared.Next(2)].Id;
                        var inicio = FlotaEscenarios.Buscar(mesa.esc).Relatos["inicio"];
                        Evento(mesa, new { tipo = "batalla", turno = mesa.turno, relato = inicio[Random.Shared.Next(inicio.Length)] });
                    }
                    break;
                case "escenario":   // elige el escenario (solo antes de empezar; los dos tienen que volver a decir «listo»)
                {
                    if (mesa.fase is not ("espera" or "fin")) return;
                    var id2 = m["id"]?.GetValue<string>() ?? "";
                    if (FlotaEscenarios.Todos.All(e => e.Id != id2) || id2 == mesa.esc) return;
                    mesa.esc = id2; foreach (var j in sala) j.Listo = false;
                    break;
                }
                case "recolocar":   // quiere cambiar su flota antes de que empiece la batalla
                    if (mesa.fase == "colocar") yo.Flota = null;
                    break;
                case "disparo":
                {
                    if (mesa.fase != "batalla" || mesa.turno != id || otro?.Flota == null) return;
                    var c = m["celda"]?.GetValue<int>() ?? -1;
                    if (c < 0 || c >= N * N || otro.Recibidos.ContainsKey(c)) return;
                    var esc = FlotaEscenarios.Buscar(mesa.esc);
                    var t = Tira(otro, c);
                    if (t.res == "agua") mesa.turno = otro.Id;   // si tocas, repites
                    var fin = otro.Flota.All(b => b.Celdas.All(otro.Recibidos.ContainsKey));
                    if (fin) { mesa.fase = "fin"; mesa.ganador = id; guardar = (sala[0].Id, sala[1].Id, id); }
                    Evento(mesa, new { tipo = "tiro", de = id, celda = c, res = t.res, barco = t.barco == null ? null : new { nombre = t.barco.Tipo.Nombre, emoji = t.barco.Tipo.Emoji, frase = t.barco.Tipo.Hundido }, fin,
                        relato = fin ? null : Relato(mesa, esc, yo, otro, t.res != "agua", t.res == "hundido") });
                    break;
                }
                case "poder":
                {
                    if (mesa.fase != "batalla" || mesa.turno != id || otro?.Flota == null) return;
                    var esc = FlotaEscenarios.Buscar(mesa.esc);
                    var pid = m["poder"]?.GetValue<string>() ?? "";
                    var p = esc.Poderes.FirstOrDefault(x => x.Id == pid);
                    if (p == null || yo.Usados.Contains(p.Id)) return;
                    var c = m["celda"]?.GetValue<int>() ?? -1;
                    if (p.Tipo != "azar" && (c < 0 || c >= N * N)) return;
                    var f0 = c / N; var k0 = c % N;
                    bool sinBarco(int x) => !otro.Flota.Any(b => b.Celdas.Contains(x)) || otro.Recibidos.ContainsKey(x);
                    var zona = new List<int>(); var tiros = new List<int>(); int? n = null;
                    switch (p.Tipo)
                    {
                        case "olfato": case "bombardero":
                            for (int f = f0 - 1; f <= f0 + 1; f++) for (int k = k0 - 1; k <= k0 + 1; k++) if (f >= 0 && f < N && k >= 0 && k < N) zona.Add(f * N + k);
                            n = zona.Count(x => !sinBarco(x));
                            if (p.Tipo == "bombardero" && n > 0) { var cand = zona.Where(x => !sinBarco(x)).ToList(); tiros.Add(cand[Random.Shared.Next(cand.Count)]); }
                            break;
                        case "fila":
                            for (int k = 0; k < N; k++) zona.Add(f0 * N + k);
                            n = zona.Count(x => !sinBarco(x));
                            break;
                        case "cuadrado":
                        {
                            int f = Math.Min(f0, N - 2), k = Math.Min(k0, N - 2);
                            zona.AddRange([f * N + k, f * N + k + 1, (f + 1) * N + k, (f + 1) * N + k + 1]); tiros.AddRange(zona);
                            break;
                        }
                        case "cruz":
                            zona.Add(c);
                            if (f0 > 0) zona.Add(c - N); if (f0 < N - 1) zona.Add(c + N); if (k0 > 0) zona.Add(c - 1); if (k0 < N - 1) zona.Add(c + 1);
                            tiros.AddRange(zona);
                            break;
                        case "linea":
                        {
                            int k = Math.Min(k0, N - 4);
                            for (int i = 0; i < 4; i++) zona.Add(f0 * N + k + i);
                            tiros.AddRange(zona);
                            break;
                        }
                        case "azar":
                        {
                            var libres = Enumerable.Range(0, N * N).Where(x => !otro.Recibidos.ContainsKey(x)).OrderBy(_ => Random.Shared.Next()).Take(3).ToList();
                            tiros.AddRange(libres); zona.AddRange(libres);
                            break;
                        }
                        default: return;
                    }
                    yo.Usados.Add(p.Id);
                    var resultados = new List<object>(); bool algunTocado = false, algunHundido = false; Barco? ultimoHundido = null;
                    foreach (var x in tiros.Distinct().Where(x => !otro.Recibidos.ContainsKey(x)))
                    {
                        var t = Tira(otro, x);
                        if (t.res != "agua") algunTocado = true;
                        if (t.res == "hundido") { algunHundido = true; ultimoHundido = t.barco; }
                        resultados.Add(new { celda = x, res = t.res, barco = t.res == "hundido" ? new { nombre = t.barco!.Tipo.Nombre, emoji = t.barco.Tipo.Emoji, frase = t.barco.Tipo.Hundido } : null });
                    }
                    if (n != null && p.Tipo is "olfato" or "fila") yo.Pistas.Add(new Pista(c, n.Value, zona.ToArray(), p.Emoji));
                    else if (p.Tipo == "bombardero") yo.Pistas.Add(new Pista(c, n ?? 0, zona.ToArray(), p.Emoji));
                    var informacion = p.Tipo is "olfato" or "fila";
                    if (informacion || !algunTocado) mesa.turno = otro.Id;   // la información gasta el turno; el ataque, solo si todo es agua
                    var fin = otro.Flota.All(b => b.Celdas.All(otro.Recibidos.ContainsKey));
                    if (fin) { mesa.fase = "fin"; mesa.ganador = id; guardar = (sala[0].Id, sala[1].Id, id); }
                    Evento(mesa, new { tipo = "poder", de = id, poder = new { id = p.Id, nombre = p.Nombre, emoji = p.Emoji, tipo = p.Tipo }, celda = c, n, zona, tiros = resultados, fin,
                        relato = fin ? null : Relato(mesa, esc, yo, otro, algunTocado, algunHundido) });
                    break;
                }
                case "emoji":
                    if (otro != null) Enviar(otro, new { tipo = "emoji", e = (m["e"]?.GetValue<string>() ?? "").Length <= 4 ? m["e"]!.GetValue<string>() : "❤️" });
                    return;
                default: return;
            }
            if (guardar == null) DifundirTodas();
        }
        if (guardar is { } gd)
        {
            var hist = await GuardarResultado(gd.a, gd.b, gd.g);
            object? dado = null;
            try { dado = await Marcas.DadoDuelo(scopes, gd.g, gd.g == gd.a ? gd.b : gd.a, "flota"); } catch (Exception e) { log.LogWarning("Flota: dado: {Msg}", e.Message); }
            lock (l)
            {
                mesa.final = new { victorias = hist, castigo = PingPong.Castigos[Random.Shared.Next(PingPong.Castigos.Length)] }; DifundirTodas();
                if (dado != null) foreach (var j in mesa.sala.Where(j => j.Id == gd.g)) Enviar(j, new { tipo = "dado", dado });
            }
        }
    }

    /// <summary>Comprueba la flota: los barcos del escenario con su largo, en línea recta, dentro del tablero, sin solaparse ni tocarse.</summary>
    static List<Barco>? Validar(JsonArray? barcos, TipoBarco[] tipos)
    {
        if (barcos == null || barcos.Count != tipos.Length) return null;
        var res = new List<Barco>(); var ocupadas = new HashSet<int>();
        for (int i = 0; i < tipos.Length; i++)
        {
            var celdas = (barcos[i] as JsonArray)?.Select(x => x?.GetValue<int>() ?? -1).OrderBy(x => x).ToArray();
            if (celdas == null || celdas.Length != tipos[i].Largo || celdas.Any(c => c < 0 || c >= N * N)) return null;
            bool horiz = celdas.All(c => c / N == celdas[0] / N) && celdas.Zip(celdas.Skip(1), (a, b) => b - a).All(d => d == 1);
            bool vert = celdas.Zip(celdas.Skip(1), (a, b) => b - a).All(d => d == N);
            if (!horiz && !vert) return null;
            foreach (var c in celdas)
                for (int df = -1; df <= 1; df++) for (int dc = -1; dc <= 1; dc++)
                {
                    int f = c / N + df, k = c % N + dc;
                    if (f >= 0 && f < N && k >= 0 && k < N && ocupadas.Contains(f * N + k)) return null;
                }
            foreach (var c in celdas) ocupadas.Add(c);
            res.Add(new Barco { Tipo = tipos[i], Celdas = celdas });
        }
        return res;
    }

    /// <summary>Un disparo contra el tablero de «otro»: apunta el resultado y dice si ha sido agua, tocado u hundido.</summary>
    static (string res, Barco? barco) Tira(Jugador otro, int c)
    {
        var barco = otro.Flota!.FirstOrDefault(b => b.Celdas.Contains(c));
        otro.Recibidos[c] = barco == null ? "agua" : "tocado";
        var hundido = barco != null && barco.Celdas.All(otro.Recibidos.ContainsKey);
        return (barco == null ? "agua" : hundido ? "hundido" : "tocado", barco);
    }

    /// <summary>Un hito de la historia (primer tocado, primer hundido, media flota, último barco), una sola vez por partida; null si no toca.</summary>
    static string? Relato(Mesa m, Escenario e, Jugador atacante, Jugador defensor, bool tocado, bool hundido)
    {
        var hechos = defensor.Flota!.Count(b => b.Celdas.All(defensor.Recibidos.ContainsKey));
        var total = defensor.Flota.Count;
        string? clave = null;
        if (hundido && total - hechos == 1 && m.relatos.Add($"ultimo-{defensor.Id}")) clave = "ultimo";
        else if (hundido && hechos * 2 >= total && m.relatos.Add($"mitad-{defensor.Id}")) clave = "mitad";
        else if (hundido && m.relatos.Add("hundido1")) clave = "hundido1";
        else if (tocado && m.relatos.Add("primero")) clave = "primero";
        if (clave == null || !e.Relatos.TryGetValue(clave, out var textos) || textos.Length == 0) return null;
        return textos[Random.Shared.Next(textos.Length)].Replace("{a}", atacante.Nombre).Replace("{d}", defensor.Nombre);
    }

    // ---------- Envío ----------
    static string Json(object o) => JsonSerializer.Serialize(o);
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(Json(o));
    static void Evento(Mesa m, object e) { foreach (var j in m.sala) Enviar(j, e); }

    void DifundirTodas()
    {
        var resumen = mesas.OrderBy(m => m.N).Select(m => new { n = m.N, jugadores = m.sala.Select(j => new { id = j.Id, nombre = j.Nombre }), jugando = m.fase is "colocar" or "batalla" }).ToList();
        foreach (var m in mesas) Difundir(m, resumen);
    }

    /// <summary>Manda a cada uno su vista: sus barcos, lo que sabe del mar del otro y en qué punto está la partida.</summary>
    static void Difundir(Mesa m, object resumen)
    {
        var sala = m.sala; var fase = m.fase; var esc = FlotaEscenarios.Buscar(m.esc);
        foreach (var j in sala)
        {
            var o = sala.FirstOrDefault(x => x.Id != j.Id);
            Enviar(j, new
            {
                tipo = "estado", fase, partida = m.partida, yo = j.Id, turno = m.turno, ganador = m.ganador, final = m.final,
                mesa = m.N, mesas = resumen,
                jugadores = sala.Select(x => new { id = x.Id, nombre = x.Nombre, listo = x.Listo }),
                otro = o == null ? null : new { id = o.Id, nombre = o.Nombre, colocado = o.Flota != null },
                escenario = new
                {
                    id = esc.Id, nombre = esc.Nombre, emoji = esc.Emoji, lema = esc.Lema, historia = esc.Historia, colocar = esc.Colocar, gana = esc.Gana, pierde = esc.Pierde,
                    frases = esc.Frases,
                    poderes = esc.Poderes.Select(p => new { id = p.Id, nombre = p.Nombre, emoji = p.Emoji, tipo = p.Tipo, desc = p.Desc, usado = j.Usados.Contains(p.Id) }),
                },
                escenarios = fase is "espera" or "fin" ? FlotaEscenarios.Todos.Select(x => new { id = x.Id, nombre = x.Nombre, emoji = x.Emoji, lema = x.Lema }) : null,
                flotaTipos = esc.Barcos.Select(b => new { largo = b.Largo, nombre = b.Nombre, emoji = b.Emoji }),
                colocado = j.Flota != null,
                misBarcos = j.Flota?.Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas, hundido = b.Celdas.All(j.Recibidos.ContainsKey) }),
                recibidos = j.Recibidos.Select(kv => new { c = kv.Key, r = kv.Value }),
                disparos = o?.Recibidos.Select(kv => new { c = kv.Key, r = kv.Value }) ?? [],
                hundidos = o?.Flota?.Where(b => b.Celdas.All(o.Recibidos.ContainsKey)).Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas }) ?? [],
                // al acabar, se enseñan los barcos que quedaban del otro
                restoOtro = fase == "fin" ? o?.Flota?.Where(b => !b.Celdas.All(o.Recibidos.ContainsKey)).Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas }) : null,
                pistas = j.Pistas.Select(x => new { c = x.C, n = x.N, zona = x.Zona, e = x.Emoji }),
                olfateado = o?.Pistas.Select(x => new { c = x.C, e = x.Emoji }) ?? [],
            });
        }
    }

    // ---------- Histórico ----------
    static string Clave(int a, int b) => $"flota:{Math.Min(a, b)}-{Math.Max(a, b)}";

    async Task<Dictionary<int, int>> GuardarResultado(int a, int b, int g)
    {
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var clave = Clave(a, b);
            var c = await db.Configs.FindAsync(clave);
            var p = (c?.Valor ?? "0,0").Split(',').Select(x => int.TryParse(x, out var n) ? n : 0).ToArray();
            int min = Math.Min(a, b), max = Math.Max(a, b);
            var h = new Dictionary<int, int> { [min] = p.ElementAtOrDefault(0), [max] = p.ElementAtOrDefault(1) };
            h[g]++;
            var valor = $"{h[min]},{h[max]}";
            if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = valor }); else c.Valor = valor;
            await db.SaveChangesAsync();
            return h;
        }
        catch (Exception e) { log.LogWarning("Flota: no se pudo guardar el resultado: {Msg}", e.Message); return new(); }
    }
}
