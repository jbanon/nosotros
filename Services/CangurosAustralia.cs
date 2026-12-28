using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La batalla de los canguros», el juego de la parada de Australia (Briska por el mundo): guerra de globos de agua por turnos
/// contra una cuadrilla de canguros, con viento y arena que se come el agua. Se juega en el móvil (js/mundo/canguros*.js); aquí
/// se descarta lo imposible y se apunta. Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa.
/// </summary>
public class CangurosAustralia(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "canguros";
    public const int BatallasPrueba = 3;
    public static readonly DateTime Abre = new(2027, 5, 6, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();
    /// <summary>Canguros de cada batalla (los mismos niveles que canguros-motor.js).</summary>
    public static readonly int[] Canguros = [1, 1, 1, 2, 2, 2, 3, 3];
    const int Tope = 500 + 500 + 11 * 50;

    /// <summary>Lo que lleva: los mejores puntos de cada batalla ganada (por número).</summary>
    public class Ficha { public Dictionary<int, int> B { get; set; } = []; }
    public record Resultado(int Puntos, int Total, bool Record, bool Superada, object? Dado);

    static string Clave(int u) => $"canguros:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una batalla ganada. Null si las cifras no pueden ser o la batalla todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int batalla, int puntos, int tiros)
    {
        if (batalla < 0 || batalla >= Canguros.Length || puntos < 500 || puntos > Tope || tiros < Canguros[batalla] || tiros > 60) return null;
        var f = await Leer(u);
        if (batalla > 0 && !f.B.ContainsKey(batalla - 1)) return null;   // se abren de una en una
        f.B[batalla] = Math.Max(puntos, f.B.GetValueOrDefault(batalla));
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = f.B.Values.Sum(); var prueba = f.B.Count >= BatallasPrueba;
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
        return new(puntos, total, record, prueba, dado);
    }
}
