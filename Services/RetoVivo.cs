using System.Security.Claims;

namespace Love.Services;

/// <summary>
/// El reto en vivo (Javier, 2026-12-28): de 2 a 4 móviles juegan a la vez a «Croquetas al vapor» o a «Cruza, Briska», con la
/// misma semilla, durante 1, 2, 3 o 5 minutos; gana quien más puntos haga. Cada 30 s se carga un pedo de Briska (uno guardado
/// como mucho) que le cae a quien mejor vaya de los demás y lo deja lento 10 s. Todo en memoria, sondeo de ~1 s: si el servidor
/// se reinicia, el reto se cancela; si alguien se queda sin red, cuenta lo último que mandó. Solo las victorias se guardan.
/// </summary>
public class RetoVivo(IServiceScopeFactory scopes, ILogger<RetoVivo> log)
{
    public const int MaxSalas = 3, MaxJugadores = 4, CargaSeg = 30, LentoSeg = 10, CuentaSeg = 7, GraciaSeg = 8;
    public static readonly int[] Minutos = [1, 2, 3, 5];
    public record Juego(string Id, string Nombre, string Emoji, string Pais, string Url);
    public static readonly Juego[] Juegos =
    [
        new("croquetas", "Croquetas al vapor", "🥟", "china", "/Mundo/Croquetas"),
        new("cruza", "Cruza, Briska", "🚅", "japon", "/Mundo/Japon/Cruza"),
        new("rally", "Rally a lo loco", "🏎️", "italia", "/Juegos/Rally"),
    ];
    public static bool Puede(ClaimsPrincipal u, Juego j) => MundoBriska.PaisDe(j.Pais) is { } p && p.Abierto(u);

    class Jug
    {
        public required int Id; public required string Nombre;
        public int Puntos, Tirados, Recibidos; public bool Acabado;
        public DateTime Visto = DateTime.UtcNow, Carga, LentoHasta;
    }
    record Pedo(int N, int De, int A, DateTime Hasta);
    class Sala
    {
        public required string Id; public required Juego Juego; public int Min, Creador, Semilla;
        public List<Jug> J = []; public List<Pedo> Pedos = [];
        public DateTime? Inicio; public bool Cerrada; public DateTime Toque = DateTime.UtcNow;
        public DateTime Final => Inicio!.Value.AddMinutes(Min);
    }

    readonly Lock l = new();
    readonly List<Sala> salas = [];

    void Limpiar()
    {
        var ahora = DateTime.UtcNow;
        foreach (var s in salas.Where(s => s.Inicio == null))
        {
            s.J.RemoveAll(j => ahora - j.Visto > TimeSpan.FromSeconds(25));   // quien se fue de la sala de espera
            if (s.J.Count > 0 && s.J.All(j => j.Id != s.Creador)) s.Creador = s.J[0].Id;
        }
        salas.RemoveAll(s => s.J.Count == 0 || ahora - s.Toque > TimeSpan.FromMinutes(20) || (s.Inicio != null && ahora > s.Final.AddMinutes(3)));
    }
    // quien salió con la partida en marcha se queda en ella solo como marca (Visto a cero): ya no es «su» sala
    static bool Sigue(Sala s, int u) => s.J.Any(j => j.Id == u && j.Visto != default);
    Sala? Mia(int u) => salas.FirstOrDefault(s => Sigue(s, u));
    Sala? Mia(int u, string? sala) => salas.FirstOrDefault(s => s.Id == sala && Sigue(s, u));

    /// <summary>Quién espera rival en un juego que puedes jugar (para el aviso en Juegos).</summary>
    public string? RetoPara(ClaimsPrincipal u, int yo)
    {
        lock (l)
        {
            Limpiar();
            if (Mia(yo) != null) return null;
            var s = salas.FirstOrDefault(s => s.Inicio == null && s.J.Count < MaxJugadores && Puede(u, s.Juego));
            return s?.J.FirstOrDefault(j => j.Id == s.Creador)?.Nombre;
        }
    }

    public void Crear(ClaimsPrincipal u, int yo, string juego, int min)
    {
        var g = Juegos.FirstOrDefault(x => x.Id == juego);
        if (g == null || !Puede(u, g) || !Minutos.Contains(min)) return;
        lock (l)
        {
            Limpiar(); SalirDe(yo);
            if (salas.Count >= MaxSalas) return;
            salas.Add(new Sala { Id = Guid.NewGuid().ToString("N")[..10], Juego = g, Min = min, Creador = yo, J = [new Jug { Id = yo, Nombre = u.Identity!.Name! }] });
        }
    }

    public void Unirse(ClaimsPrincipal u, int yo, string? sala)
    {
        lock (l)
        {
            Limpiar();
            var s = salas.FirstOrDefault(x => x.Id == sala);
            if (s == null || s.Inicio != null || s.J.Count >= MaxJugadores || !Puede(u, s.Juego) || s.J.Any(j => j.Id == yo)) return;
            SalirDe(yo);
            s.J.Add(new Jug { Id = yo, Nombre = u.Identity!.Name! }); s.Toque = DateTime.UtcNow;
        }
    }

    public void Empezar(int yo)
    {
        lock (l)
        {
            var s = Mia(yo);
            if (s == null || s.Creador != yo || s.Inicio != null || s.J.Count < 2) return;
            s.Inicio = DateTime.UtcNow.AddSeconds(CuentaSeg); s.Toque = DateTime.UtcNow; s.Semilla = Random.Shared.Next(1, int.MaxValue);
            foreach (var j in s.J) { j.Carga = s.Inicio.Value.AddSeconds(CargaSeg); j.Puntos = j.Tirados = j.Recibidos = 0; j.Acabado = false; j.LentoHasta = default; }
            s.Pedos.Clear(); s.Cerrada = false;
        }
    }

    /// <summary>De la pantalla final a la sala de espera, con la misma gente.</summary>
    public void Revancha(int yo)
    {
        lock (l) { if (Mia(yo) is { Cerrada: true } s) { s.J.RemoveAll(j => j.Visto == default); if (s.J.All(j => j.Id != s.Creador)) s.Creador = yo; s.Inicio = null; s.Cerrada = false; s.Toque = DateTime.UtcNow; foreach (var j in s.J) j.Visto = DateTime.UtcNow.AddSeconds(j.Id == yo ? 0 : 35); } }   // los demás tienen un minuto para volver del podio
    }

    public void Salir(int yo) { lock (l) SalirDe(yo); }
    void SalirDe(int yo)
    {
        foreach (var s in salas.ToList())
        {
            if (s.J.All(j => j.Id != yo)) continue;
            // con la partida en marcha su marca se queda: solo deja de estar conectado
            if (s.Inicio != null && !s.Cerrada) { var j = s.J.First(j => j.Id == yo); j.Acabado = true; j.Visto = default; if (s.J.All(x => x.Visto == default)) salas.Remove(s); continue; }
            s.J.RemoveAll(j => j.Id == yo);
            if (s.J.Count == 0) salas.Remove(s); else if (s.Creador == yo) s.Creador = s.J[0].Id;
        }
    }

    public void Tirar(int yo, string? sala)
    {
        lock (l)
        {
            var s = Mia(yo, sala); var ahora = DateTime.UtcNow;
            if (s?.Inicio == null || s.Cerrada || ahora < s.Inicio || ahora >= s.Final) return;
            var mio = s.J.First(j => j.Id == yo);
            if (ahora < mio.Carga) return;
            // al que mejor va de los demás (así, si el primero eres tú, le cae al segundo); a ser posible, uno conectado
            var a = s.J.Where(j => j.Id != yo).OrderByDescending(j => Conectado(j, ahora)).ThenByDescending(j => j.Puntos).FirstOrDefault();
            if (a == null) return;
            mio.Carga = ahora.AddSeconds(CargaSeg); mio.Tirados++; a.Recibidos++; a.LentoHasta = ahora.AddSeconds(LentoSeg);
            s.Pedos.Add(new(s.Pedos.Count + 1, yo, a.Id, a.LentoHasta));
        }
    }
    static bool Conectado(Jug j, DateTime ahora) => ahora - j.Visto < TimeSpan.FromSeconds(6);

    /// <summary>El sondeo: cada móvil cuenta sus puntos (y si ya ha acabado) y recibe cómo va todo.</summary>
    public object Estado(ClaimsPrincipal u, int yo, string? sala = null, int? puntos = null, bool acabado = false)
    {
        lock (l)
        {
            Limpiar();
            var ahora = DateTime.UtcNow;
            var s = Mia(yo);
            if (sala != null && s?.Id != sala) return new { fase = "cancelado" };
            if (s == null)
            {
                return new
                {
                    fase = "nada", llenas = salas.Count >= MaxSalas,
                    salas = salas.Where(x => x.Inicio == null && x.J.Count < MaxJugadores && Puede(u, x.Juego))
                        .Select(x => new { id = x.Id, juego = x.Juego.Nombre, emoji = x.Juego.Emoji, min = x.Min, quien = x.J.Select(j => j.Nombre) }),
                };
            }
            var mio = s.J.First(j => j.Id == yo);
            mio.Visto = ahora;
            if (s.Inicio != null && !s.Cerrada && puntos is int p && sala != null)
            {
                var seg = Math.Max(0, (ahora - s.Inicio.Value).TotalSeconds);
                if (ahora <= s.Final.AddSeconds(GraciaSeg) && p >= mio.Puntos && p <= 1000 + seg * 500) mio.Puntos = p;
                if (acabado && ahora >= s.Final.AddSeconds(-2)) mio.Acabado = true;
            }
            if (s.Inicio != null && !s.Cerrada && ahora >= s.Final && (ahora >= s.Final.AddSeconds(GraciaSeg) || s.J.All(j => j.Acabado))) Cerrar(s);
            var fase = s.Inicio == null ? "sala" : s.Cerrada ? "fin" : ahora < s.Inicio ? "cuenta" : "juego";
            var max = s.J.Max(j => j.Puntos);
            return new
            {
                fase, id = s.Id, juego = s.Juego.Id, nombre = s.Juego.Nombre, url = s.Juego.Url, emoji = s.Juego.Emoji, min = s.Min, semilla = s.Semilla,
                yo, creador = s.Creador,
                falta = s.Inicio == null ? 0 : (int)Math.Max(0, (s.Inicio.Value - ahora).TotalMilliseconds),
                queda = s.Inicio == null ? 0 : (int)Math.Max(0, (s.Final - ahora).TotalMilliseconds),
                carga = s.Inicio == null ? CargaSeg * 1000 : (int)Math.Max(0, (mio.Carga - ahora).TotalMilliseconds),
                lento = Math.Max(0, (mio.LentoHasta - ahora).TotalSeconds),
                jugadores = s.J.Select(j => new
                {
                    id = j.Id, nombre = j.Nombre, puntos = j.Puntos, tirados = j.Tirados, recibidos = j.Recibidos,
                    conectado = Conectado(j, ahora), lento = j.LentoHasta > ahora, gana = s.Cerrada && max > 0 && j.Puntos == max,
                }),
                pedos = s.Pedos.Select(x => new { n = x.N, de = x.De, a = x.A }),
            };
        }
    }

    void Cerrar(Sala s)
    {
        s.Cerrada = true; s.Toque = DateTime.UtcNow;
        var max = s.J.Max(j => j.Puntos);
        if (max <= 0) return;
        var ganan = s.J.Where(j => j.Puntos == max).Select(j => j.Id).ToList();
        _ = Task.Run(async () =>
        {
            try
            {
                using var sc = scopes.CreateScope();
                var cfg = sc.ServiceProvider.GetRequiredService<ConfigService>();
                foreach (var id in ganan) { int.TryParse(await cfg.Get($"retovivo:{id}"), out var n); await cfg.Set($"retovivo:{id}", (n + 1).ToString()); }
            }
            catch (Exception e) { log.LogError(e, "No se ha podido apuntar la victoria del reto en vivo"); }
        });
    }
}
