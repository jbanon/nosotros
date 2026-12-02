using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// Hundir la flota para dos móviles. Una sola sala en memoria. Aquí el servidor sí es el árbitro: guarda los dos
/// tableros, valida la colocación y los disparos y decide agua / tocado / hundido (nadie ve los barcos del otro).
/// Tras cada cambio manda a cada jugador su vista completa ("estado") por SSE, más un "evento" para animarlo.
/// Reglas: tablero 10x10, 5 barcos que no se tocan, si tocas repites, un «olfato de Briska» por partida (cuenta las
/// casillas de barco en un 3x3 y pasa el turno). Histórico por pareja en Config["flota:{a}-{b}"].
/// </summary>
public class Flota(IServiceScopeFactory scopes, ILogger<Flota> log)
{
    public const int N = 10;
    public record TipoBarco(int Largo, string Nombre, string Emoji);
    public static readonly TipoBarco[] Barcos =
    [
        new(5, "Trineo de Papá Noel", "🛷"),
        new(4, "Barco turronero", "🚢"),
        new(3, "Lancha croqueta", "🚤"),
        new(3, "Submarino de Briska", "🐾"),
        new(2, "Patito de goma", "🦆"),
    ];

    class Barco { public required TipoBarco Tipo; public required int[] Celdas; }
    class Jugador
    {
        public required int Id; public required string Nombre;
        public Channel<string> Canal = Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
        public Guid Token = Guid.NewGuid();
        public DateTime Visto = DateTime.UtcNow;
        public bool Listo;
        public List<Barco>? Flota;                 // null = sin colocar
        public Dictionary<int, string> Recibidos = new();   // celda → agua | tocado
        public bool OlfatoUsado;
        public List<(int c, int n)> Olfatos = new();
    }

    readonly Lock l = new();
    readonly List<Jugador> sala = new();
    string fase = "espera";   // espera | colocar | batalla | fin
    int partida, turno;
    int? ganador;
    object? final;            // {victorias, castigo} al acabar

    /// <summary>Ya hay dos jugando y tú no eres ninguno.</summary>
    public string? Ocupada(int yo) { lock (l) { Limpiar(); return sala.Count >= 2 && sala.All(j => j.Id != yo) ? string.Join(" y ", sala.Select(j => j.Nombre)) : null; } }

    public string? EsperaPara(int yo)
    {
        lock (l) { Limpiar(); return sala.Count == 1 && sala[0].Id != yo ? sala[0].Nombre : null; }
    }

    void Limpiar()
    {
        var viejos = sala.Where(j => DateTime.UtcNow - j.Visto > TimeSpan.FromSeconds(45)).ToList();
        if (viejos.Count == 0) return;
        foreach (var j in viejos) { sala.Remove(j); j.Canal.Writer.TryComplete(); }
        Reiniciar(viejos[0].Nombre);
    }

    /// <summary>Alguien se ha ido: se vuelve a la sala de espera.</summary>
    void Reiniciar(string? seFue)
    {
        var enJuego = fase is "colocar" or "batalla";
        fase = "espera"; ganador = null; final = null;
        foreach (var j in sala) { j.Listo = false; j.Flota = null; j.Recibidos.Clear(); j.OlfatoUsado = false; j.Olfatos.Clear(); }
        if (seFue != null && enJuego) Evento(new { tipo = "seFue", nombre = seFue });
        Difundir();
    }

    public (ChannelReader<string>, Guid)? Entrar(int id, string nombre)
    {
        lock (l)
        {
            Limpiar();
            var i = sala.FindIndex(j => j.Id == id);
            if (i < 0 && sala.Count >= 2) return null;
            Jugador nuevo;
            if (i >= 0)
            {   // reconexión: conserva su tablero y su sitio
                var viejo = sala[i]; viejo.Canal.Writer.TryComplete();
                viejo.Canal = Channel.CreateBounded<string>(new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });
                viejo.Token = Guid.NewGuid(); viejo.Visto = DateTime.UtcNow; nuevo = viejo;
            }
            else { nuevo = new Jugador { Id = id, Nombre = nombre }; sala.Add(nuevo); }
            Difundir();
            return (nuevo.Canal.Reader, nuevo.Token);
        }
    }

    public void Salir(int id, Guid token) => _ = Task.Delay(TimeSpan.FromSeconds(8)).ContinueWith(_ =>
    {
        lock (l)
        {
            var j = sala.FirstOrDefault(x => x.Id == id && x.Token == token);
            if (j == null) return;
            sala.Remove(j); j.Canal.Writer.TryComplete(); Reiniciar(j.Nombre);
        }
    });

    public void Irse(int id)
    {
        lock (l) { var j = sala.FirstOrDefault(x => x.Id == id); if (j == null) return; sala.Remove(j); j.Canal.Writer.TryComplete(); Reiniciar(j.Nombre); }
    }

    public void Latido(int id) { lock (l) { var j = sala.FirstOrDefault(x => x.Id == id); if (j != null) j.Visto = DateTime.UtcNow; } }

    // ---------- Mensajes ----------
    public async Task Recibir(int id, JsonObject m)
    {
        var tipo = m["tipo"]?.GetValue<string>() ?? "";
        (int a, int b, int g)? guardar = null;
        lock (l)
        {
            var yo = sala.FirstOrDefault(j => j.Id == id); if (yo == null) return;
            yo.Visto = DateTime.UtcNow;
            var otro = sala.FirstOrDefault(j => j.Id != id);
            switch (tipo)
            {
                case "listo":
                    if (fase is not ("espera" or "fin")) return;
                    yo.Listo = m["listo"]?.GetValue<bool>() ?? true;
                    if (otro != null && sala.All(j => j.Listo))
                    {
                        fase = "colocar"; partida++; ganador = null; final = null;
                        foreach (var j in sala) { j.Listo = false; j.Flota = null; j.Recibidos.Clear(); j.OlfatoUsado = false; j.Olfatos.Clear(); }
                        Evento(new { tipo = "colocar" });
                    }
                    break;
                case "flota":
                    if (fase != "colocar") return;
                    var flota = Validar(m["barcos"] as JsonArray);
                    if (flota == null) { Enviar(yo, new { tipo = "error", texto = "Esa colocación no vale: los barcos no pueden salirse ni tocarse." }); return; }
                    yo.Flota = flota;
                    if (otro?.Flota != null) { fase = "batalla"; turno = sala[Random.Shared.Next(2)].Id; Evento(new { tipo = "batalla", turno }); }
                    break;
                case "recolocar":   // quiere cambiar su flota antes de que empiece la batalla
                    if (fase == "colocar") yo.Flota = null;
                    break;
                case "disparo":
                {
                    if (fase != "batalla" || turno != id || otro?.Flota == null) return;
                    var c = m["celda"]?.GetValue<int>() ?? -1;
                    if (c < 0 || c >= N * N || otro.Recibidos.ContainsKey(c)) return;
                    var barco = otro.Flota.FirstOrDefault(b => b.Celdas.Contains(c));
                    otro.Recibidos[c] = barco == null ? "agua" : "tocado";
                    var hundido = barco != null && barco.Celdas.All(otro.Recibidos.ContainsKey);
                    var res = barco == null ? "agua" : hundido ? "hundido" : "tocado";
                    if (barco == null) turno = otro.Id;   // si tocas, repites
                    var fin = otro.Flota.All(b => b.Celdas.All(otro.Recibidos.ContainsKey));
                    if (fin) { fase = "fin"; ganador = id; guardar = (sala[0].Id, sala[1].Id, id); }
                    Evento(new { tipo = "tiro", de = id, celda = c, res, barco = hundido ? new { nombre = barco!.Tipo.Nombre, emoji = barco.Tipo.Emoji } : null, fin });
                    break;
                }
                case "olfato":
                {
                    if (fase != "batalla" || turno != id || yo.OlfatoUsado || otro?.Flota == null) return;
                    var c = m["celda"]?.GetValue<int>() ?? -1;
                    if (c < 0 || c >= N * N) return;
                    int f0 = c / N, c0 = c % N, n = 0;
                    for (int f = f0 - 1; f <= f0 + 1; f++) for (int k = c0 - 1; k <= c0 + 1; k++)
                        if (f >= 0 && f < N && k >= 0 && k < N && otro.Flota.Any(b => b.Celdas.Contains(f * N + k)) && !otro.Recibidos.ContainsKey(f * N + k)) n++;
                    yo.OlfatoUsado = true; yo.Olfatos.Add((c, n)); turno = otro.Id;
                    Evento(new { tipo = "olfato", de = id, celda = c, n });
                    break;
                }
                case "emoji":
                    if (otro != null) Enviar(otro, new { tipo = "emoji", e = (m["e"]?.GetValue<string>() ?? "").Length <= 4 ? m["e"]!.GetValue<string>() : "❤️" });
                    return;
                default: return;
            }
            if (guardar == null) Difundir();
        }
        if (guardar is { } gd)
        {
            var hist = await GuardarResultado(gd.a, gd.b, gd.g);
            object? dado = null;
            try { dado = await Marcas.DadoDuelo(scopes, gd.g, gd.g == gd.a ? gd.b : gd.a, "flota"); } catch (Exception e) { log.LogWarning("Flota: dado: {Msg}", e.Message); }
            lock (l)
            {
                final = new { victorias = hist, castigo = PingPong.Castigos[Random.Shared.Next(PingPong.Castigos.Length)] }; Difundir();
                if (dado != null) foreach (var j in sala.Where(j => j.Id == gd.g)) Enviar(j, new { tipo = "dado", dado });
            }
        }
    }

    /// <summary>Comprueba la flota: los 5 barcos con su largo, en línea recta, dentro del tablero, sin solaparse ni tocarse.</summary>
    static List<Barco>? Validar(JsonArray? barcos)
    {
        if (barcos == null || barcos.Count != Barcos.Length) return null;
        var res = new List<Barco>(); var ocupadas = new HashSet<int>();
        for (int i = 0; i < Barcos.Length; i++)
        {
            var celdas = (barcos[i] as JsonArray)?.Select(x => x?.GetValue<int>() ?? -1).OrderBy(x => x).ToArray();
            if (celdas == null || celdas.Length != Barcos[i].Largo || celdas.Any(c => c < 0 || c >= N * N)) return null;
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
            res.Add(new Barco { Tipo = Barcos[i], Celdas = celdas });
        }
        return res;
    }

    // ---------- Envío ----------
    static string Json(object o) => JsonSerializer.Serialize(o);
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(Json(o));
    void Evento(object e) { foreach (var j in sala) Enviar(j, e); }

    /// <summary>Manda a cada uno su vista: sus barcos, lo que sabe del mar del otro y en qué punto está la partida.</summary>
    void Difundir()
    {
        foreach (var j in sala)
        {
            var o = sala.FirstOrDefault(x => x.Id != j.Id);
            Enviar(j, new
            {
                tipo = "estado", fase, partida, yo = j.Id, turno, ganador, final,
                jugadores = sala.Select(x => new { id = x.Id, nombre = x.Nombre, listo = x.Listo }),
                otro = o == null ? null : new { id = o.Id, nombre = o.Nombre, colocado = o.Flota != null },
                flotaTipos = Barcos.Select(b => new { largo = b.Largo, nombre = b.Nombre, emoji = b.Emoji }),
                colocado = j.Flota != null,
                misBarcos = j.Flota?.Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas, hundido = b.Celdas.All(j.Recibidos.ContainsKey) }),
                recibidos = j.Recibidos.Select(kv => new { c = kv.Key, r = kv.Value }),
                disparos = o?.Recibidos.Select(kv => new { c = kv.Key, r = kv.Value }) ?? [],
                hundidos = o?.Flota?.Where(b => b.Celdas.All(o.Recibidos.ContainsKey)).Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas }) ?? [],
                // al acabar, se enseñan los barcos que quedaban del otro
                restoOtro = fase == "fin" ? o?.Flota?.Where(b => !b.Celdas.All(o.Recibidos.ContainsKey)).Select(b => new { nombre = b.Tipo.Nombre, emoji = b.Tipo.Emoji, celdas = b.Celdas }) : null,
                olfatoUsado = j.OlfatoUsado,
                olfatos = j.Olfatos.Select(x => new { c = x.c, n = x.n }),
                olfateado = o?.Olfatos.Select(x => x.c) ?? [],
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
