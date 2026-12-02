using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Ping pong para dos móviles. Una sola sala en memoria; el servidor solo hace de cartero: cada móvil recibe por un canal
/// SSE lo que manda el otro (posición de la pala, golpes, puntos, cacas de Briska, emojis…). La física es de cada móvil:
/// quien recibe la bola decide si la devuelve o pierde el punto (ver js/pingpong.js). El servidor arranca la partida
/// cuando los dos están listos y guarda el resultado (marcador histórico por pareja en Config).
/// </summary>
public class PingPong(IServiceScopeFactory scopes, ILogger<PingPong> log)
{
    public const int Puntos = 7;
    public record Jugador(int Id, string Nombre);

    class Conexion
    {
        public required Jugador J;
        public Channel<string> Canal = Channel.CreateBounded<string>(new BoundedChannelOptions(400) { FullMode = BoundedChannelFullMode.DropOldest });
        public bool Listo;
        public DateTime Visto = DateTime.UtcNow;
        public Guid Token = Guid.NewGuid();
    }

    readonly Lock l = new();
    readonly List<Conexion> sala = new();   // como mucho 2; el primero es el lado "A" (el de referencia de la mesa)
    int partida;
    bool jugando;
    readonly HashSet<int> guardadas = new();

    /// <summary>Castigos (de broma) para quien pierde: se sortea uno al acabar.</summary>
    public static readonly string[] Castigos =
    [
        "Quien pierde friega los cacharros de la cena 🍽️",
        "Quien pierde da un masaje de pies de cinco minutos 🦶",
        "Quien pierde prepara el desayuno mañana ☕",
        "Quien pierde saca a Briska la próxima vez 🐕",
        "Quien pierde elige peli… pero la elige el que gana 🎬",
        "Quien pierde da tres besos a elegir por el ganador 😘",
        "Quien pierde lleva la manta y el chocolate al sofá 🍫",
        "Quien pierde tiene que decir «eres el mejor jugador del mundo» con voz de presentador 🎤",
    ];

    /// <summary>Ya hay dos en la mesa y tú no eres ninguno.</summary>
    public string? Ocupada(int yo) { lock (l) { Limpiar(); return sala.Count >= 2 && sala.All(c => c.J.Id != yo) ? string.Join(" y ", sala.Select(c => c.J.Nombre)) : null; } }

    /// <summary>Alguien espera en la sala y no eres tú (para el aviso en Juegos y Para ti).</summary>
    public string? EsperaPara(int yo)
    {
        lock (l)
        {
            Limpiar();
            return sala.Count == 1 && sala[0].J.Id != yo ? sala[0].J.Nombre : null;
        }
    }

    /// <summary>Echa a quien lleva 45 s sin dar señales (conexión colgada) y, si estaban jugando, anula la partida.</summary>
    void Limpiar()
    {
        var viejos = sala.Where(c => DateTime.UtcNow - c.Visto > TimeSpan.FromSeconds(45)).ToList();
        if (viejos.Count == 0) return;
        foreach (var c in viejos) { sala.Remove(c); c.Canal.Writer.TryComplete(); }
        if (jugando) foreach (var x in sala) Enviar(x, new { tipo = "seFue", nombre = viejos[0].J.Nombre });
        jugando = false;
        foreach (var x in sala) x.Listo = false;
        EnviarSala();
    }

    static string Msg(object o) => JsonSerializer.Serialize(o);
    void Enviar(Conexion c, object o) => c.Canal.Writer.TryWrite(Msg(o));
    void EnviarSala()
    {
        var js = sala.Select(c => new { id = c.J.Id, nombre = c.J.Nombre, listo = c.Listo }).ToList();
        foreach (var c in sala) Enviar(c, new { tipo = "sala", jugadores = js, yo = c.J.Id, jugando });
    }

    /// <summary>Entra en la sala (al abrir el canal). Devuelve null si ya hay dos. Si es una reconexión (el canal se cortó un
    /// momento), conserva su sitio y la partida sigue.</summary>
    public (ChannelReader<string> Lector, Guid Token)? Entrar(Jugador j)
    {
        lock (l)
        {
            Limpiar();
            var i = sala.FindIndex(x => x.J.Id == j.Id);
            if (i < 0 && sala.Count >= 2) return null;
            var nueva = new Conexion { J = j };
            if (i >= 0) { nueva.Listo = sala[i].Listo; sala[i].Canal.Writer.TryComplete(); sala[i] = nueva; }
            else sala.Add(nueva);
            EnviarSala();
            return (nueva.Canal.Reader, nueva.Token);
        }
    }

    /// <summary>Se cerró su canal: si en 6 s no ha vuelto a conectar, sale de la sala (y se anula la partida).</summary>
    public void Salir(int id, Guid token)
    {
        _ = Task.Delay(TimeSpan.FromSeconds(6)).ContinueWith(_ =>
        {
            lock (l)
            {
                var c = sala.FirstOrDefault(x => x.J.Id == id && x.Token == token);
                if (c == null) return;   // ya ha vuelto con otro canal (o ya salió)
                sala.Remove(c);
                c.Canal.Writer.TryComplete();
                if (jugando) foreach (var x in sala) Enviar(x, new { tipo = "seFue", nombre = c.J.Nombre });
                jugando = false;
                foreach (var x in sala) x.Listo = false;
                EnviarSala();
            }
        });
    }

    /// <summary>Sale a propósito (botón Salir): sin esperar.</summary>
    public void Irse(int id)
    {
        lock (l)
        {
            var c = sala.FirstOrDefault(x => x.J.Id == id);
            if (c == null) return;
            sala.Remove(c); c.Canal.Writer.TryComplete();
            if (jugando) foreach (var x in sala) Enviar(x, new { tipo = "seFue", nombre = c.J.Nombre });
            jugando = false;
            foreach (var x in sala) x.Listo = false;
            EnviarSala();
        }
    }

    public void Latido(int id) { lock (l) { var c = sala.FirstOrDefault(x => x.J.Id == id); if (c != null) c.Visto = DateTime.UtcNow; } }

    static readonly HashSet<string> Reenviables = ["pala", "golpe", "punto", "caca", "pringado", "cargada", "emoji", "ping", "pong", "saque"];

    /// <summary>Mensaje de un jugador: "listo" y "fin" los atiende el servidor; el resto se reenvía al otro tal cual.</summary>
    public async Task Recibir(int id, JsonObject m)
    {
        var tipo = m["tipo"]?.GetValue<string>() ?? "";
        (int a, int b, int? g, string marcador, int partida)? guardar = null;
        lock (l)
        {
            var yo = sala.FirstOrDefault(x => x.J.Id == id);
            if (yo == null) return;
            yo.Visto = DateTime.UtcNow;
            var otro = sala.FirstOrDefault(x => x.J.Id != id);
            if (tipo == "listo")
            {
                yo.Listo = m["listo"]?.GetValue<bool>() ?? true;
                if (!jugando && sala.Count == 2 && sala.All(x => x.Listo))
                {
                    jugando = true; partida++;
                    var saca = sala[Random.Shared.Next(2)].J.Id;
                    var js = sala.Select((c, i) => new { id = c.J.Id, nombre = c.J.Nombre, lado = i == 0 ? "A" : "B" }).ToList();
                    foreach (var c in sala) Enviar(c, new { tipo = "empieza", partida, saca, jugadores = js, puntos = Puntos, yo = c.J.Id });
                }
                else EnviarSala();
                return;
            }
            if (tipo == "fin")
            {
                // Lo manda quien pierde el último punto; se guarda una vez por partida
                var p = m["partida"]?.GetValue<int>() ?? 0;
                if (p != partida || !jugando || otro == null) return;
                jugando = false;
                foreach (var c in sala) c.Listo = false;
                var ganador = m["ganador"]?.GetValue<int>();
                if (guardadas.Add(p)) guardar = (sala[0].J.Id, sala[1].J.Id, ganador, m["marcador"]?.ToJsonString() ?? "", p);
            }
            else if (Reenviables.Contains(tipo) && otro != null)
            {
                m["de"] = id;
                otro.Canal.Writer.TryWrite(m.ToJsonString());
                return;
            }
            else return;
        }
        if (guardar is { } gd)
        {
            var hist = await GuardarResultado(gd.a, gd.b, gd.g);
            var castigo = Castigos[Random.Shared.Next(Castigos.Length)];
            object? dado = null;
            if (gd.g is int g) try { dado = await Marcas.DadoDuelo(scopes, g, g == gd.a ? gd.b : gd.a, "pingpong"); } catch (Exception e) { log.LogWarning("Ping pong: dado: {Msg}", e.Message); }
            lock (l)
            {
                foreach (var c in sala) Enviar(c, new { tipo = "historico", partida = gd.partida, victorias = hist, castigo });
                if (dado != null) foreach (var c in sala.Where(c => c.J.Id == gd.g)) Enviar(c, new { tipo = "dado", dado });
                EnviarSala();
            }
        }
    }

    static string Clave(int a, int b) => $"pingpong:{Math.Min(a, b)}-{Math.Max(a, b)}";

    /// <summary>Victorias de cada uno contra el otro (id → victorias).</summary>
    public async Task<Dictionary<int, int>> Historico(int a, int b)
    {
        using var s = scopes.CreateScope();
        var db = s.ServiceProvider.GetRequiredService<AppDb>();
        var v = (await db.Configs.FindAsync(Clave(a, b)))?.Valor ?? "0,0";
        var p = v.Split(',').Select(x => int.TryParse(x, out var n) ? n : 0).ToArray();
        return new() { [Math.Min(a, b)] = p.ElementAtOrDefault(0), [Math.Max(a, b)] = p.ElementAtOrDefault(1) };
    }

    async Task<Dictionary<int, int>> GuardarResultado(int a, int b, int? g)
    {
        try
        {
            var h = await Historico(a, b);
            if (g != null && h.ContainsKey(g.Value)) h[g.Value]++;
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var clave = Clave(a, b);
            var valor = $"{h[Math.Min(a, b)]},{h[Math.Max(a, b)]}";
            var c = await db.Configs.FindAsync(clave);
            if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = valor }); else c.Valor = valor;
            await db.SaveChangesAsync();
            return h;
        }
        catch (Exception e) { log.LogWarning("Ping pong: no se pudo guardar el resultado: {Msg}", e.Message); return new(); }
    }
}
