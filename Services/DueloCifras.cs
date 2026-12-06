using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Duelo de Cifras entre dos, en memoria (hasta tres duelos a la vez). El marcador total es por pareja (quién contra quién). El servidor reparte los números, cronometra y
/// decide: gana quien se queda más cerca; a igualdad, quien llegó antes. Clavarlo acaba la ronda para los dos.
/// Las rondas terminadas se guardan en <see cref="DueloRonda"/> para el marcador histórico.
/// </summary>
public class DueloCifras(IServiceScopeFactory scopes)
{
    public const int Seg = 45;
    static readonly TimeSpan Cuenta = TimeSpan.FromSeconds(4), Caduca = TimeSpan.FromHours(3);
    public record Jugador(int Id, string Nombre);

    class Res { public int? Valor; public double? Seg; public string? Pasos; }
    class Ronda
    {
        public int N; public int[] Nums = []; public int Objetivo; public DateTime Inicio;
        public Dictionary<int, Res> Res = new(); public bool Fin; public int? Ganador;
    }
    class Sala
    {
        public Jugador A = null!; public Jugador? B; public DateTime Toque = DateTime.UtcNow;
        public Ronda? Ronda; public Dictionary<int, int> Victorias = new(); public int Empates;
        public Dictionary<int, DateTime> Visto = new();
    }

    /// <summary>Hasta 3 duelos a la vez (dos o tres parejas).</summary>
    public const int MaxSalas = 3;
    readonly Lock l = new();
    readonly List<Sala> salas = new();
    /// <summary>A quién se le fue el rival (id → quién y cuándo), para avisarle.</summary>
    readonly Dictionary<int, (string nombre, DateTime cuando)> salidas = new();
    /// <summary>Todas las rondas terminadas (quién contra quién y quién ganó): el marcador total es por pareja.</summary>
    List<(int A, int B, int? G)>? historico;

    void Caducar() => salas.RemoveAll(s => DateTime.UtcNow - s.Toque > Caduca);
    Sala? MiSala(int id) { Caducar(); return salas.FirstOrDefault(s => Dentro(s, id)); }
    Sala? RetoAbierto(int id) { Caducar(); return salas.FirstOrDefault(s => s.B == null && s.A.Id != id); }
    bool Dentro(Sala s, int id) => s.A.Id == id || s.B?.Id == id;

    /// <summary>Nombre de quien te reta, si hay un reto pendiente para ti.</summary>
    public string? RetoPara(int id)
    {
        lock (l) return MiSala(id) == null ? RetoAbierto(id)?.A.Nombre : null;
    }

    public void Retar(Jugador yo)
    {
        lock (l)
        {
            if (MiSala(yo.Id) != null) return;
            if (RetoAbierto(yo.Id) is { } s) { Unir(s, yo); return; }   // ya había alguien retando: se juega
            if (salas.Count >= MaxSalas) return;
            salas.Add(new Sala { A = yo }); salidas.Remove(yo.Id);
        }
    }

    public void Aceptar(Jugador yo)
    {
        lock (l) { if (MiSala(yo.Id) == null && RetoAbierto(yo.Id) is { } s) Unir(s, yo); }
    }

    void Unir(Sala s, Jugador yo) { s.B = yo; salidas.Remove(yo.Id); salidas.Remove(s.A.Id); NuevaRonda(s); }

    public void Nueva(Jugador yo)
    {
        lock (l)
        {
            var s = MiSala(yo.Id);
            if (s?.B != null && (s.Ronda == null || Revisar(s))) NuevaRonda(s);
        }
    }

    public void Salir(Jugador yo)
    {
        lock (l)
        {
            var s = MiSala(yo.Id);
            if (s == null) return;
            if (s.B != null) { var otro = s.A.Id == yo.Id ? s.B : s.A; salidas[otro.Id] = (yo.Nombre, DateTime.UtcNow); }
            salas.Remove(s);
        }
    }

    /// <summary>Un número nuevo; «pasos»: las operaciones con que se ha hecho («25 × 4 = 100 | 100 + 7 = 107»), para enseñarlas si lo clava.</summary>
    public void Jugada(Jugador yo, int valor, string? pasos = null)
    {
        lock (l)
        {
            var s = MiSala(yo.Id); var r = s?.Ronda;
            if (s == null || r == null || Revisar(s) || DateTime.UtcNow < r.Inicio || valor <= 0) return;
            var res = r.Res[yo.Id];
            if (res.Valor == null || Math.Abs(valor - r.Objetivo) < Math.Abs(res.Valor.Value - r.Objetivo))
            {
                res.Valor = valor; res.Seg = Math.Round((DateTime.UtcNow - r.Inicio).TotalSeconds, 1);
                res.Pasos = PasosValidos(pasos, valor);
            }
            s.Toque = DateTime.UtcNow;
            Revisar(s);
        }
    }

    /// <summary>Las operaciones solo se guardan si tienen buena pinta (cortas, solo números y signos, y acaban en el valor).</summary>
    static string? PasosValidos(string? pasos, int valor)
    {
        if (string.IsNullOrWhiteSpace(pasos) || pasos.Length > 240) return null;
        if (!System.Text.RegularExpressions.Regex.IsMatch(pasos, @"^\d+ [+−×÷] \d+ = \d+( \| \d+ [+−×÷] \d+ = \d+){0,4}$")) return null;
        return pasos.EndsWith("= " + valor) ? pasos : null;
    }

    void NuevaRonda(Sala s)
    {
        var rnd = Random.Shared;
        var bolsa = Enumerable.Range(1, 10).Concat(Enumerable.Range(1, 10)).Concat([25, 50, 75, 100]).ToList();
        var nums = new int[6];
        for (int i = 0; i < 6; i++) { var k = rnd.Next(bolsa.Count); nums[i] = bolsa[k]; bolsa.RemoveAt(k); }
        s.Ronda = new Ronda
        {
            N = (s.Ronda?.N ?? 0) + 1, Nums = nums, Objetivo = rnd.Next(101, 1000), Inicio = DateTime.UtcNow + Cuenta,
            Res = new() { [s.A.Id] = new Res(), [s.B!.Id] = new Res() },
        };
        s.Toque = DateTime.UtcNow;
    }

    static int? Dist(Res r, int obj) => r.Valor is int v ? Math.Abs(v - obj) : null;

    /// <summary>Cierra la ronda si toca (tiempo agotado o alguien lo ha clavado). Devuelve si está terminada.</summary>
    bool Revisar(Sala s)
    {
        var r = s.Ronda;
        if (r == null) return true;
        if (r.Fin) return true;
        var clavado = r.Res.Values.Any(x => Dist(x, r.Objetivo) == 0);
        if (!clavado && DateTime.UtcNow < r.Inicio.AddSeconds(Seg + 1)) return false;
        r.Fin = true;
        var (a, b) = (r.Res[s.A.Id], r.Res[s.B!.Id]);
        int da = Dist(a, r.Objetivo) ?? int.MaxValue, db = Dist(b, r.Objetivo) ?? int.MaxValue;
        r.Ganador = da < db ? s.A.Id : db < da ? s.B.Id
                  : da == int.MaxValue ? null : a.Seg < b.Seg ? s.A.Id : b.Seg < a.Seg ? s.B.Id : null;
        if (r.Ganador is int g) s.Victorias[g] = s.Victorias.GetValueOrDefault(g) + 1; else s.Empates++;
        var fila = new DueloRonda
        {
            Numeros = string.Join(",", r.Nums), Objetivo = r.Objetivo, AId = s.A.Id, AValor = a.Valor, ASeg = a.Seg,
            BId = s.B.Id, BValor = b.Valor, BSeg = b.Seg, GanadorId = r.Ganador,
        };
        historico?.Add((s.A.Id, s.B.Id, r.Ganador));
        _ = Task.Run(async () =>
        {
            using var sc = scopes.CreateScope();
            var db = sc.ServiceProvider.GetRequiredService<AppDb>();
            db.DueloRondas.Add(fila); await db.SaveChangesAsync();
        });
        return true;
    }

    async Task CargarHistorico()
    {
        if (historico != null) return;
        using var sc = scopes.CreateScope();
        var db = sc.ServiceProvider.GetRequiredService<AppDb>();
        var filas = await db.DueloRondas.Select(x => new { x.AId, x.BId, x.GanadorId }).ToListAsync();
        lock (l) historico ??= filas.Select(x => (x.AId, x.BId, x.GanadorId)).ToList();
    }

    public async Task<object> Estado(Jugador yo)
    {
        await CargarHistorico();
        lock (l)
        {
            var s = MiSala(yo.Id);
            var ahora = DateTime.UtcNow;
            object Hist(int rivalId)
            {
                var entre = historico!.Where(x => (x.A == yo.Id && x.B == rivalId) || (x.A == rivalId && x.B == yo.Id)).ToList();
                return new { yo = entre.Count(x => x.G == yo.Id), rival = entre.Count(x => x.G == rivalId), empates = entre.Count(x => x.G == null) };
            }
            if (s == null)
            {
                var aviso = salidas.TryGetValue(yo.Id, out var x) && ahora - x.cuando < TimeSpan.FromMinutes(2) ? $"{x.nombre} ha salido del duelo" : null;
                var abierto = RetoAbierto(yo.Id);
                if (abierto != null) return new { estado = "reto", rival = new { nombre = abierto.A.Nombre }, aviso };
                // sin sitio: todas las mesas con duelo en marcha
                if (salas.Count >= MaxSalas) aviso ??= "Ahora mismo hay " + MaxSalas + " duelos en marcha: espera a que acabe alguno.";
                return new { estado = "nada", aviso, llenas = salas.Count >= MaxSalas };
            }
            s.Visto[yo.Id] = ahora;
            if (s.B == null) return new { estado = "esperando" };
            var riv = s.A.Id == yo.Id ? s.B : s.A;
            var r = s.Ronda!;
            var fin = Revisar(s);
            var (mio, suyo) = (r.Res[yo.Id], r.Res[riv.Id]);
            return new
            {
                estado = fin ? "fin" : "ronda",
                rival = new { nombre = riv.Nombre, conectado = s.Visto.TryGetValue(riv.Id, out var v) && ahora - v < TimeSpan.FromSeconds(8) },
                sesion = new { yo = s.Victorias.GetValueOrDefault(yo.Id), rival = s.Victorias.GetValueOrDefault(riv.Id), empates = s.Empates },
                historico = Hist(riv.Id),
                ronda = new
                {
                    n = r.N, nums = r.Nums, objetivo = r.Objetivo,
                    msParaInicio = (int)(r.Inicio - ahora).TotalMilliseconds,
                    yo = new { valor = mio.Valor, d = Dist(mio, r.Objetivo), seg = mio.Seg, pasos = fin ? mio.Pasos : null },
                    // durante la ronda solo se ve lo cerca que va el otro, no su número
                    rival = new { valor = fin ? suyo.Valor : null, d = Dist(suyo, r.Objetivo), seg = suyo.Seg, pasos = fin ? suyo.Pasos : null },
                    ganador = !fin ? null : r.Ganador == null ? "empate" : r.Ganador == yo.Id ? "yo" : "rival",
                },
            };
        }
    }
}
