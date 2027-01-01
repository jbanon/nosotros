using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Atrapa el maquillaje» (idea y dibujos de Elsa y Miranda): el neceser de cada uno en Config["maquillaje:{u}"] (puntos, partidas
/// ganadas, historial de premios y las tiradas de hoy). La partida se juega en el móvil; la ruleta la sortea el servidor: siempre
/// con premio, como mucho <see cref="TiradasDe"/> al día (2; Elsa y Miranda, que lo idearon, 4), y solo si la partida empezó hace al menos <see cref="SegundosMinimos"/>.
/// En el neceser se enseña su equivalencia en euros (Javier, 2026-12-30; desde 2027-01-01, <see cref="PuntosPorEuro"/> puntos = 1 €; solo se enseña, no va a Gastos).
/// </summary>
public class MaquillajeService(ConfigService cfg)
{
    // «Id» y no «Juego»: las constantes «Juego…» de Services son de las paradas del viaje y este juego no es de ninguna (Sorpresas)
    public const string Id = "maquillaje";
    public const int Meta = 15, TiradasAlDia = 2, SegundosMinimos = 30, PuntosPorEuro = 10;
    /// <summary>Tiradas de ruleta al día: Elsa y Miranda, 4 (Javier, 2026-12-30); los demás, <see cref="TiradasAlDia"/>.</summary>
    public static int TiradasDe(System.Security.Claims.ClaimsPrincipal u) =>
        u.IsInRole(nameof(Love.Models.Rol.Elsa)) || u.IsInRole(nameof(Love.Models.Rol.Miranda)) ? 4 : TiradasAlDia;

    public static readonly int[] Premios = [5, 10, 15, 20, 25];

    public record Premio(string F, int P);
    public class Ficha
    {
        public int Puntos { get; set; }
        public int Ganadas { get; set; }
        public List<Premio> Historial { get; set; } = new();
        public string Dia { get; set; } = "";
        public int Tiradas { get; set; }
        /// <summary>Cuándo empezó la partida en curso (UTC) y cuál es; null si ya ha dado su victoria.</summary>
        public DateTime? Inicio { get; set; }
        public string? Partida { get; set; }
        /// <summary>La última victoria y de qué partida: si la respuesta se pierde por el camino, al repetir se devuelve la misma.</summary>
        public string? PartidaGanada { get; set; }
        public Victoria? Ultima { get; set; }
    }

    /// <param name="Premio">Lo que ha salido en la ruleta; null si hoy ya no quedaban tiradas.</param>
    public record Victoria(int? Premio, string Fecha, int Quedan, int Puntos, int Ganadas);

    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    static readonly SemaphoreSlim turno = new(1, 1);

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get($"maquillaje:{u}");
        Ficha f;
        try { f = v == "" ? new() : JsonSerializer.Deserialize<Ficha>(v, Opc) ?? new(); } catch (JsonException) { f = new(); }
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        if (f.Dia != hoy) { f.Dia = hoy; f.Tiradas = 0; }   // la partida en curso no se toca: puede cruzar la medianoche
        return f;
    }

    Task Guardar(int u, Ficha f) => cfg.Set($"maquillaje:{u}", JsonSerializer.Serialize(f, Opc));

    async Task<T> DeUnoEnUno<T>(Func<Task<T>> accion)
    {
        await turno.WaitAsync();
        try { return await accion(); }
        finally { turno.Release(); }
    }

    public Task<bool> Empezar(int u, string partida) => DeUnoEnUno(async () =>
    {
        var f = await Leer(u); f.Inicio = DateTime.UtcNow; f.Partida = partida;
        await Guardar(u, f); return true;
    });

    /// <summary>La partida ha llegado a la meta. Null si no hay partida empezada hace lo bastante.</summary>
    public Task<Victoria?> Ganar(int u, string partida, int tope) => DeUnoEnUno<Victoria?>(async () =>
    {
        var f = await Leer(u);
        if (f.PartidaGanada == partida && f.Ultima != null) return f.Ultima;
        if (f.Partida != partida || f.Inicio is not { } ini || (DateTime.UtcNow - ini).TotalSeconds < SegundosMinimos) return null;
        f.Inicio = null; f.Ganadas++;
        int? premio = null;
        var cuando = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm");
        if (f.Tiradas < tope)
        {
            premio = Premios[Random.Shared.Next(Premios.Length)];
            f.Tiradas++; f.Puntos += premio.Value;
            f.Historial.Insert(0, new Premio(cuando, premio.Value));
            if (f.Historial.Count > 50) f.Historial.RemoveRange(50, f.Historial.Count - 50);
        }
        f.PartidaGanada = partida; f.Ultima = new(premio, cuando, Math.Max(0, tope - f.Tiradas), f.Puntos, f.Ganadas);
        await Guardar(u, f);
        return f.Ultima;
    });

    public Task<bool> BorrarHistorial(int u) => DeUnoEnUno(async () =>
    {
        var f = await Leer(u); f.Historial.Clear();
        await Guardar(u, f); return true;
    });
}
