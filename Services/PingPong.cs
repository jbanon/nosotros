using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Ping pong para dos móviles. Hasta tres mesas a la vez en memoria (dos o tres parejas); el servidor solo hace de cartero: cada móvil recibe por un canal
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

    /// <summary>Una mesa: como mucho 2; el primero es el lado "A" (el de referencia de la mesa).</summary>
    class Mesa
    {
        public required int N;
        public readonly List<Conexion> Sala = new();
        public int Partida;
        public bool Jugando;
        public readonly HashSet<int> Guardadas = new();
    }

    /// <summary>Hasta 3 mesas a la vez (dos o tres parejas jugando al mismo tiempo).</summary>
    public const int MaxMesas = 3;
    readonly Lock l = new();
    readonly List<Mesa> mesas = new();

    Mesa? MesaDe(int id) => mesas.FirstOrDefault(m => m.Sala.Any(c => c.J.Id == id));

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

    /// <summary>Todas las mesas llenas y tú no estás en ninguna: quiénes juegan (para el aviso).</summary>
    public string? Ocupada(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) != null || mesas.Count < MaxMesas || mesas.Any(m => m.Sala.Count < 2)) return null;
            return string.Join(", ", mesas.Select(m => string.Join(" y ", m.Sala.Select(c => c.J.Nombre))));
        }
    }

    /// <summary>Alguien espera solo en una mesa y no eres tú (para el aviso en Juegos y Para ti).</summary>
    public string? EsperaPara(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) is { Sala.Count: 2 }) return null;
            return mesas.FirstOrDefault(m => m.Sala.Count == 1 && m.Sala[0].J.Id != yo)?.Sala[0].J.Nombre;
        }
    }

    /// <summary>Echa a quien lleva 45 s sin dar señales (conexión colgada) y, si estaban jugando, anula la partida.</summary>
    void Limpiar()
    {
        foreach (var m in mesas.ToList())
        {
            var viejos = m.Sala.Where(c => DateTime.UtcNow - c.Visto > TimeSpan.FromSeconds(45)).ToList();
            if (viejos.Count == 0) continue;
            foreach (var c in viejos) { m.Sala.Remove(c); c.Canal.Writer.TryComplete(); }
            Quitado(m, viejos[0].J.Nombre);
        }
    }

    /// <summary>Alguien ha dejado la mesa: se anula la partida y, si la mesa queda vacía, desaparece.</summary>
    void Quitado(Mesa m, string nombre)
    {
        if (m.Jugando) foreach (var x in m.Sala) Enviar(x, new { tipo = "seFue", nombre });
        m.Jugando = false;
        foreach (var x in m.Sala) x.Listo = false;
        if (m.Sala.Count == 0) mesas.Remove(m);
        EnviarSalas();
    }

    static string Msg(object o) => JsonSerializer.Serialize(o);
    void Enviar(Conexion c, object o) => c.Canal.Writer.TryWrite(Msg(o));
    /// <summary>A cada uno, su mesa y cómo están las demás (para poder cambiarse a la de alguien que espera).</summary>
    void EnviarSalas()
    {
        var resumen = mesas.OrderBy(m => m.N).Select(m => new { n = m.N, jugadores = m.Sala.Select(c => new { id = c.J.Id, nombre = c.J.Nombre }), jugando = m.Jugando }).ToList();
        foreach (var m in mesas)
        {
            var js = m.Sala.Select(c => new { id = c.J.Id, nombre = c.J.Nombre, listo = c.Listo }).ToList();
            foreach (var c in m.Sala) Enviar(c, new { tipo = "sala", jugadores = js, yo = c.J.Id, jugando = m.Jugando, mesa = m.N, mesas = resumen });
        }
    }

    /// <summary>Entra (al abrir el canal): en su mesa si ya estaba (reconexión: la partida sigue), con quien espere solo
    /// o en una mesa nueva. Null si no cabe nadie más.</summary>
    public (ChannelReader<string> Lector, Guid Token)? Entrar(Jugador j)
    {
        lock (l)
        {
            Limpiar();
            var nueva = new Conexion { J = j };
            var m = MesaDe(j.Id);
            if (m != null)
            {
                var i = m.Sala.FindIndex(x => x.J.Id == j.Id);
                nueva.Listo = m.Sala[i].Listo; m.Sala[i].Canal.Writer.TryComplete(); m.Sala[i] = nueva;
            }
            else
            {
                m = mesas.Where(x => x.Sala.Count == 1 && !x.Jugando).OrderBy(x => x.N).FirstOrDefault();
                if (m == null)
                {
                    if (mesas.Count >= MaxMesas) return null;
                    m = new Mesa { N = Enumerable.Range(1, MaxMesas).First(n => mesas.All(x => x.N != n)) };
                    mesas.Add(m);
                }
                m.Sala.Add(nueva);
            }
            EnviarSalas();
            return (nueva.Canal.Reader, nueva.Token);
        }
    }

    /// <summary>Se cambia a otra mesa donde alguien espera solo (si no está jugando).</summary>
    public void Cambiar(int id, int n)
    {
        lock (l)
        {
            var de = MesaDe(id); var a = mesas.FirstOrDefault(m => m.N == n);
            if (de == null || a == null || de == a || de.Jugando || a.Jugando || a.Sala.Count != 1) return;
            var c = de.Sala.First(x => x.J.Id == id);
            de.Sala.Remove(c); c.Listo = false; a.Sala.Add(c);
            foreach (var x in de.Sala) x.Listo = false;
            if (de.Sala.Count == 0) mesas.Remove(de);
            EnviarSalas();
        }
    }

    /// <summary>Se cerró su canal: si en 6 s no ha vuelto a conectar, sale de la mesa (y se anula la partida).</summary>
    public void Salir(int id, Guid token)
    {
        _ = Task.Delay(TimeSpan.FromSeconds(6)).ContinueWith(_ =>
        {
            lock (l)
            {
                var m = MesaDe(id);
                var c = m?.Sala.FirstOrDefault(x => x.J.Id == id && x.Token == token);
                if (m == null || c == null) return;   // ya ha vuelto con otro canal (o ya salió)
                m.Sala.Remove(c); c.Canal.Writer.TryComplete();
                Quitado(m, c.J.Nombre);
            }
        });
    }

    /// <summary>Sale a propósito (botón Salir): sin esperar.</summary>
    public void Irse(int id)
    {
        lock (l)
        {
            var m = MesaDe(id); var c = m?.Sala.FirstOrDefault(x => x.J.Id == id);
            if (m == null || c == null) return;
            m.Sala.Remove(c); c.Canal.Writer.TryComplete();
            Quitado(m, c.J.Nombre);
        }
    }

    public void Latido(int id) { lock (l) { var c = MesaDe(id)?.Sala.FirstOrDefault(x => x.J.Id == id); if (c != null) c.Visto = DateTime.UtcNow; } }

    static readonly HashSet<string> Reenviables = ["pala", "golpe", "punto", "caca", "pringado", "cargada", "emoji", "ping", "pong", "saque"];

    /// <summary>Mensaje de un jugador: "listo" y "fin" los atiende el servidor; el resto se reenvía al otro tal cual.</summary>
    public async Task Recibir(int id, JsonObject m)
    {
        var tipo = m["tipo"]?.GetValue<string>() ?? "";
        (int a, int b, int? g, string marcador, int partida)? guardar = null;
        Mesa? mesa;
        lock (l)
        {
            mesa = MesaDe(id);
            var yo = mesa?.Sala.FirstOrDefault(x => x.J.Id == id);
            if (mesa == null || yo == null) return;
            var sala = mesa.Sala;
            yo.Visto = DateTime.UtcNow;
            var otro = sala.FirstOrDefault(x => x.J.Id != id);
            if (tipo == "listo")
            {
                yo.Listo = m["listo"]?.GetValue<bool>() ?? true;
                if (!mesa.Jugando && sala.Count == 2 && sala.All(x => x.Listo))
                {
                    mesa.Jugando = true; mesa.Partida++;
                    var saca = sala[Random.Shared.Next(2)].J.Id;
                    var js = sala.Select((c, i) => new { id = c.J.Id, nombre = c.J.Nombre, lado = i == 0 ? "A" : "B" }).ToList();
                    foreach (var c in sala) Enviar(c, new { tipo = "empieza", partida = mesa.Partida, saca, jugadores = js, puntos = Puntos, yo = c.J.Id });
                }
                EnviarSalas();
                return;
            }
            if (tipo == "fin")
            {
                // Lo manda quien pierde el último punto; se guarda una vez por partida
                var p = m["partida"]?.GetValue<int>() ?? 0;
                if (p != mesa.Partida || !mesa.Jugando || otro == null) return;
                mesa.Jugando = false;
                foreach (var c in sala) c.Listo = false;
                var ganador = m["ganador"]?.GetValue<int>();
                if (mesa.Guardadas.Add(p)) guardar = (sala[0].J.Id, sala[1].J.Id, ganador, m["marcador"]?.ToJsonString() ?? "", p);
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
                foreach (var c in mesa.Sala) Enviar(c, new { tipo = "historico", partida = gd.partida, victorias = hist, castigo });
                if (dado != null) foreach (var c in mesa.Sala.Where(c => c.J.Id == gd.g)) Enviar(c, new { tipo = "dado", dado });
                EnviarSalas();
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
