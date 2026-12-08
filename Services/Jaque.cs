using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;
using M = Love.Services.AjedrezMotor;

namespace Love.Services;

/// <summary>
/// Ajedrez con reloj entre dos móviles (patrón de <see cref="Flota"/>: hasta tres mesas en memoria, SSE + POST). El servidor es el árbitro:
/// valida cada jugada con <see cref="AjedrezMotor"/>, lleva los dos relojes (el móvil solo los pinta) y decide el final: mate, ahogado,
/// material insuficiente, triple repetición, 50 jugadas, tiempo, abandono o tablas de mutuo acuerdo.
/// Si alguien se desconecta en plena partida no se reinicia la mesa: su reloj sigue corriendo y puede volver.
/// Una partida que acaba antes de que cada uno haya movido una vez se anula (no cuenta).
/// Histórico por pareja en Config["jaque:{a}-{b}"] = "victorias de a,victorias de b,tablas".
/// </summary>
public sealed class Jaque : IDisposable
{
    public record Ritmo(string Id, string Nombre, int Min, int Inc);
    public static readonly Ritmo[] Ritmos = [new("3", "3 min", 3, 0), new("5", "5 min", 5, 0), new("5+2", "5 + 2", 5, 2), new("10", "10 min", 10, 0)];
    public const int MaxMesas = 3;

    class Jugador
    {
        public required int Id; public required string Nombre;
        public Channel<string> Canal = NuevoCanal();
        public Guid Token = Guid.NewGuid();
        public DateTime Visto = DateTime.UtcNow;
        public bool Listo, Conectado = true;
    }

    class Mesa
    {
        public required int N;
        public readonly List<Jugador> sala = new();
        public string fase = "espera";          // espera | juego | fin
        public int partida;
        public string ritmo = "5";
        public int blancas;                     // id de quien lleva blancas
        public M.Pos pos = M.DesdeFen(M.FenInicial);
        public List<string> ucis = new(), sanes = new();
        public Dictionary<string, int> reps = new();
        public long[] resto = [0, 0];           // ms de blancas y negras (sin contar el turno en curso)
        public DateTime desde;                  // cuándo empezó el turno en curso
        public int? ofrece;                     // quién ofrece tablas
        public string? resultado, motivo;       // "1-0" | "0-1" | "½-½" | "anulada"
        public int? ganador;
        public object? final;
    }

    readonly IServiceScopeFactory scopes; readonly ILogger<Jaque> log;
    readonly Lock l = new();
    readonly List<Mesa> mesas = new();
    readonly Timer reloj;

    public Jaque(IServiceScopeFactory scopes, ILogger<Jaque> log)
    {
        this.scopes = scopes; this.log = log;
        reloj = new Timer(_ => Tic(), null, 250, 250);
    }
    public void Dispose() => reloj.Dispose();

    static Channel<string> NuevoCanal() => Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
    Mesa? MesaDe(int id) => mesas.FirstOrDefault(m => m.sala.Any(j => j.Id == id));
    static int Col(char t) => t == 'w' ? 0 : 1;
    static long Ms(DateTime a, DateTime b) => (long)(a - b).TotalMilliseconds;
    static long Restante(Mesa m, int col) => m.resto[col] - (m.fase == "juego" && Col(m.pos.T) == col ? Ms(DateTime.UtcNow, m.desde) : 0);
    static int IdDe(Mesa m, int col) => col == 0 ? m.blancas : m.sala.FirstOrDefault(j => j.Id != m.blancas)?.Id ?? 0;

    // ---------- Sala ----------
    public string? Ocupada(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) != null || mesas.Count < MaxMesas || mesas.Any(m => m.sala.Count < 2)) return null;
            return string.Join(", ", mesas.Select(m => string.Join(" y ", m.sala.Select(j => j.Nombre))));
        }
    }

    /// <summary>Alguien espera solo en una mesa y no eres tú (para el aviso en Juegos).</summary>
    public string? EsperaPara(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) is { sala.Count: 2 }) return null;
            return mesas.FirstOrDefault(m => m.sala.Count == 1 && m.sala[0].Id != yo && m.sala[0].Conectado)?.sala[0].Nombre;
        }
    }

    /// <summary>Quita a quien lleva rato sin dar señales, salvo en plena partida (ahí manda su reloj).</summary>
    void Limpiar()
    {
        foreach (var m in mesas.ToList())
        {
            if (m.fase == "juego") continue;
            var viejos = m.sala.Where(j => DateTime.UtcNow - j.Visto > TimeSpan.FromSeconds(45)).ToList();
            foreach (var j in viejos) Quitar(m, j);
        }
    }

    void Quitar(Mesa m, Jugador j)
    {
        m.sala.Remove(j); j.Canal.Writer.TryComplete();
        // si la partida acaba de terminar (o la ha abandonado), quien se queda sigue viendo el resultado
        if (m.fase != "fin") { m.fase = "espera"; m.final = null; m.resultado = null; m.motivo = null; m.ganador = null; }
        m.ofrece = null;
        foreach (var x in m.sala) x.Listo = false;
        if (m.sala.Count == 0) mesas.Remove(m);
        else Evento(m, new { tipo = "aviso", texto = $"{j.Nombre} se ha ido de la mesa." });
        DifundirTodas();
    }

    public (ChannelReader<string>, Guid)? Entrar(int id, string nombre)
    {
        lock (l)
        {
            Limpiar();
            var m = MesaDe(id);
            Jugador j;
            if (m != null)
            {   // reconexión: conserva su sitio (y su partida, si la hay)
                j = m.sala.First(x => x.Id == id); j.Canal.Writer.TryComplete();
                j.Canal = NuevoCanal(); j.Token = Guid.NewGuid(); j.Visto = DateTime.UtcNow; j.Conectado = true;
            }
            else
            {
                m = mesas.Where(x => x.sala.Count == 1 && x.fase != "juego").OrderBy(x => x.N).FirstOrDefault();
                if (m == null)
                {
                    if (mesas.Count >= MaxMesas) return null;
                    m = new Mesa { N = Enumerable.Range(1, MaxMesas).First(n => mesas.All(x => x.N != n)) };
                    mesas.Add(m);
                }
                j = new Jugador { Id = id, Nombre = nombre };
                m.sala.Add(j);
                if (m.fase == "fin") { m.fase = "espera"; m.final = null; m.resultado = null; foreach (var x in m.sala) x.Listo = false; }
            }
            DifundirTodas();
            return (j.Canal.Reader, j.Token);
        }
    }

    public void Cambiar(int id, int n)
    {
        lock (l)
        {
            var de = MesaDe(id); var a = mesas.FirstOrDefault(x => x.N == n);
            if (de == null || a == null || de == a || de.fase == "juego" || a.fase == "juego" || a.sala.Count != 1) return;
            var j = de.sala.First(x => x.Id == id);
            de.sala.Remove(j); a.sala.Add(j);
            foreach (var x in a.sala.Concat(de.sala)) x.Listo = false;
            foreach (var x in new[] { a, de }) { x.fase = "espera"; x.final = null; x.resultado = null; x.partida = 0; }
            if (de.sala.Count == 0) mesas.Remove(de);
            DifundirTodas();
        }
    }

    /// <summary>Se ha cerrado su canal: si no vuelve en unos segundos, sale de la mesa (en plena partida solo se marca desconectado).</summary>
    public void Salir(int id, Guid token) => _ = Task.Delay(TimeSpan.FromSeconds(8)).ContinueWith(_ =>
    {
        lock (l)
        {
            var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id && x.Token == token);
            if (m == null || j == null) return;
            if (m.fase == "juego") { j.Conectado = false; Difundir(m, Resumen()); }
            else Quitar(m, j);
        }
    });

    /// <summary>Se va a propósito: en plena partida es abandonar.</summary>
    public void Irse(int id)
    {
        Fin? fin = null;
        lock (l)
        {
            var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id); if (m == null || j == null) return;
            if (m.fase == "juego") fin = Terminar(m, m.blancas == id ? "0-1" : "1-0", $"{j.Nombre} ha abandonado");
            Quitar(m, j);
        }
        if (fin != null) _ = Guardar(fin);
    }

    public void Latido(int id) { lock (l) { var j = MesaDe(id)?.sala.FirstOrDefault(x => x.Id == id); if (j != null) { j.Visto = DateTime.UtcNow; j.Conectado = true; } } }

    // ---------- Partida ----------
    void Empezar(Mesa m)
    {
        var r = Ritmos.First(x => x.Id == m.ritmo);
        // la primera partida de la mesa, colores al azar; después, se alternan
        var ids = m.sala.Select(j => j.Id).ToArray();
        m.blancas = m.partida == 0 || !ids.Contains(m.blancas) ? ids[Random.Shared.Next(2)] : ids.First(x => x != m.blancas);
        m.partida++; m.fase = "juego";
        m.pos = M.DesdeFen(M.FenInicial); m.ucis.Clear(); m.sanes.Clear(); m.reps.Clear(); m.reps[M.Clave(m.pos)] = 1;
        m.resto = [r.Min * 60_000L, r.Min * 60_000L]; m.desde = DateTime.UtcNow;
        m.ofrece = null; m.resultado = null; m.motivo = null; m.ganador = null; m.final = null;
        foreach (var j in m.sala) j.Listo = false;
        Evento(m, new { tipo = "empieza", blancas = m.blancas });
    }

    /// <summary>Lo que hay que guardar al acabar una partida (fuera del cerrojo).</summary>
    record Fin(Mesa M, string Resultado, int? Ganador, int A, int B);

    /// <summary>Cierra la partida.</summary>
    Fin Terminar(Mesa m, string resultado, string motivo)
    {
        if (m.ucis.Count < 2) resultado = "anulada";
        // congela los relojes
        var c = Col(m.pos.T); m.resto[c] = Math.Max(0, Restante(m, c));
        m.fase = "fin"; m.resultado = resultado; m.motivo = motivo; m.ofrece = null;
        m.ganador = resultado switch { "1-0" => IdDe(m, 0), "0-1" => IdDe(m, 1), _ => null };
        return new Fin(m, resultado, m.ganador, IdDe(m, 0), IdDe(m, 1));
    }

    void Tic()
    {
        var fines = new List<Fin>();
        lock (l)
        {
            foreach (var m in mesas.Where(x => x.fase == "juego"))
            {
                var c = Col(m.pos.T);
                if (Restante(m, c) > 0) continue;
                var nombre = m.sala.FirstOrDefault(j => j.Id == IdDe(m, c))?.Nombre ?? "Alguien";
                // si al que le queda tiempo solo tiene el rey, no puede ganar: tablas
                fines.Add(M.SoloRey(m.pos, c == 0 ? 'b' : 'w')
                    ? Terminar(m, "½-½", $"A {nombre} se le ha acabado el tiempo, pero solo con el rey no se puede ganar")
                    : Terminar(m, c == 0 ? "0-1" : "1-0", $"A {nombre} se le ha acabado el tiempo ⏰"));
            }
            if (fines.Count > 0) DifundirTodas();
        }
        foreach (var f in fines) _ = Guardar(f);
    }

    public void Recibir(int id, JsonObject msg)
    {
        var tipo = msg["tipo"]?.GetValue<string>() ?? "";
        Fin? fin = null;
        lock (l)
        {
            var m = MesaDe(id); var yo = m?.sala.FirstOrDefault(j => j.Id == id);
            if (m == null || yo == null) return;
            yo.Visto = DateTime.UtcNow; yo.Conectado = true;
            var otro = m.sala.FirstOrDefault(j => j.Id != id);
            var miCol = m.blancas == id ? 0 : 1;
            switch (tipo)
            {
                case "listo":
                    if (m.fase == "juego") return;
                    yo.Listo = msg["listo"]?.GetValue<bool>() ?? true;
                    if (otro != null && m.sala.All(j => j.Listo)) Empezar(m);
                    break;
                case "ritmo":
                {
                    var r = msg["id"]?.GetValue<string>() ?? "";
                    if (m.fase == "juego" || Ritmos.All(x => x.Id != r) || r == m.ritmo) return;
                    m.ritmo = r; foreach (var j in m.sala) j.Listo = false;
                    break;
                }
                case "mover":
                {
                    if (m.fase != "juego" || Col(m.pos.T) != miCol) return;
                    if ((msg["n"]?.GetValue<int>() ?? -1) != m.ucis.Count) return;   // jugada repetida o fuera de tiempo
                    var u = msg["uci"]?.GetValue<string>() ?? "";
                    var legales = M.Legales(m.pos);
                    var j = legales.FirstOrDefault(x => M.Uci(x) == u);
                    if (j == default) { Difundir(m, Resumen()); return; }
                    var r = Restante(m, miCol);
                    if (r <= 0) return;   // el temporizador lo cierra
                    var inc = Ritmos.First(x => x.Id == m.ritmo).Inc;
                    m.resto[miCol] = r + inc * 1000L; m.desde = DateTime.UtcNow;
                    m.sanes.Add(M.San(m.pos, j, legales)); m.ucis.Add(u);
                    m.pos = M.Jugar(m.pos, j);
                    var clave = M.Clave(m.pos); m.reps[clave] = m.reps.GetValueOrDefault(clave) + 1;
                    if (m.ofrece != null && m.ofrece != id) m.ofrece = null;   // mover es rechazar las tablas que te ofrecían
                    var sig = M.Legales(m.pos);
                    if (sig.Count == 0)
                        fin = M.EnJaque(m.pos, m.pos.T) ? Terminar(m, miCol == 0 ? "1-0" : "0-1", "¡Jaque mate!") : Terminar(m, "½-½", "Rey ahogado: no puede mover y no está en jaque");
                    else if (M.MaterialInsuficiente(m.pos)) fin = Terminar(m, "½-½", "No queda material para dar mate");
                    else if (m.reps[clave] >= 3) fin = Terminar(m, "½-½", "La misma posición tres veces");
                    else if (m.pos.Medio >= 100) fin = Terminar(m, "½-½", "50 jugadas sin capturas ni peones");
                    break;
                }
                case "tablas":
                    if (m.fase != "juego" || otro == null) return;
                    if (m.ofrece == otro.Id) fin = Terminar(m, "½-½", "Tablas de mutuo acuerdo 🤝");
                    else if (m.ofrece == null) { m.ofrece = id; Enviar(otro, new { tipo = "aviso", texto = $"{yo.Nombre} te ofrece tablas 🤝" }); }
                    else return;
                    break;
                case "rechazar":
                    if (m.fase != "juego" || otro == null || m.ofrece != otro.Id) return;
                    m.ofrece = null; Enviar(otro, new { tipo = "aviso", texto = $"{yo.Nombre} no quiere tablas. ¡Se sigue! ♟️" });
                    break;
                case "rendirse":
                    if (m.fase != "juego") return;
                    fin = Terminar(m, miCol == 0 ? "0-1" : "1-0", $"{yo.Nombre} se rinde 🏳️");
                    break;
                case "emoji":
                    var e = msg["e"]?.GetValue<string>() ?? "";
                    if (otro != null) Enviar(otro, new { tipo = "emoji", e = e.Length <= 4 ? e : "❤️" });
                    return;
                default: return;
            }
            DifundirTodas();
        }
        if (fin != null) _ = Guardar(fin);
    }

    // ---------- Histórico y dado ----------
    static string Clave(int a, int b) => $"jaque:{Math.Min(a, b)}-{Math.Max(a, b)}";

    async Task Guardar(Fin f)
    {
        var (m, resultado, ganador, a, b) = f;
        if (resultado == "anulada" || a == 0 || b == 0) return;
        int[] v = [0, 0, 0]; object? dado = null;
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var clave = Clave(a, b); int min = Math.Min(a, b);
            var c = await db.Configs.FindAsync(clave);
            var p = (c?.Valor ?? "0,0,0").Split(',').Select(x => int.TryParse(x, out var n) ? n : 0).ToArray();
            for (int i = 0; i < 3; i++) v[i] = p.ElementAtOrDefault(i);
            if (ganador == null) v[2]++; else v[ganador == min ? 0 : 1]++;
            var valor = string.Join(',', v);
            if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = valor }); else c.Valor = valor;
            await db.SaveChangesAsync();
            if (ganador is int g) dado = await Marcas.DadoDuelo(scopes, g, g == a ? b : a, "jaque");
            else { var mc = s.ServiceProvider.GetRequiredService<Marcas>(); await mc.Actividad(a); await mc.Actividad(b); }
        }
        catch (Exception e) { log.LogWarning("Jaque: no se pudo guardar el resultado: {Msg}", e.Message); }
        lock (l)
        {
            int min = Math.Min(a, b), max = Math.Max(a, b);
            m.final = new { marcador = new Dictionary<string, int> { [min.ToString()] = v[0], [max.ToString()] = v[1] }, tablas = v[2] };
            DifundirTodas();
            if (dado != null) foreach (var j in m.sala.Where(j => j.Id == ganador)) Enviar(j, new { tipo = "dado", dado });
        }
    }

    // ---------- Envío ----------
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(JsonSerializer.Serialize(o));
    static void Evento(Mesa m, object e) { foreach (var j in m.sala) Enviar(j, e); }

    object Resumen() => mesas.OrderBy(m => m.N).Select(m => new { n = m.N, jugadores = m.sala.Select(j => new { id = j.Id, nombre = j.Nombre }), jugando = m.fase == "juego" }).ToList();
    void DifundirTodas() { var r = Resumen(); foreach (var m in mesas) Difundir(m, r); }

    static void Difundir(Mesa m, object resumen)
    {
        bool hayPartida = m.fase != "espera" || m.partida > 0 && m.ucis.Count > 0;
        var negras = m.sala.FirstOrDefault(j => j.Id != m.blancas);
        var blancas = m.sala.FirstOrDefault(j => j.Id == m.blancas);
        foreach (var j in m.sala)
        {
            Enviar(j, new
            {
                tipo = "estado", fase = m.fase, partida = m.partida, yo = j.Id, mesa = m.N, mesas = resumen,
                jugadores = m.sala.Select(x => new { id = x.Id, nombre = x.Nombre, listo = x.Listo, conectado = x.Conectado }),
                ritmo = m.ritmo, ritmos = Ritmos.Select(r => new { id = r.Id, nombre = r.Nombre }),
                color = !hayPartida ? null : m.blancas == j.Id ? "w" : "b",
                blancas = blancas == null ? null : new { id = blancas.Id, nombre = blancas.Nombre },
                negras = negras == null ? null : new { id = negras.Id, nombre = negras.Nombre },
                fen = M.Fen(m.pos), ucis = m.ucis, sanes = m.sanes,
                reloj = new { w = Math.Max(0, Restante(m, 0)), b = Math.Max(0, Restante(m, 1)), corre = m.fase == "juego" ? m.pos.T.ToString() : null },
                ofrece = m.ofrece, resultado = m.resultado, motivo = m.motivo, ganador = m.ganador, final = m.final,
            });
        }
    }
}
