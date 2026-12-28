using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Safari de Briska», el juego de la parada de Sudáfrica (Briska por el mundo). Corre en el móvil (js/mundo/safari*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Cuando exista el país, se le da la prueba, el sello y las Briskas.
/// </summary>
public class SafariSudafrica(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "safari";
    public const int PuntosPrueba = 550;
    public static readonly DateTime Abre = new(2027, 5, 20, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: mejor puntuación, más especies en un paseo, puntos sumados (S, vía acumulada de la parada) y paseos.</summary>
    public class Ficha { public int P { get; set; } public int E { get; set; } public int S { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, object? Dado);

    static string Clave(int u) => $"safari:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta un paseo. Null si no cuadra: ocho especies como mucho, un carrete de 24 fotos, cada especie vale hasta 100 puntos
    /// y cada foto buena de más, 5.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int puntos, int especies, int fotos, double seg)
    {
        if (double.IsNaN(seg) || seg < 3 || seg > 3600 || puntos < 1 || especies is < 1 or > 8 || fotos < especies || fotos > 24) return null;
        if (puntos > especies * 100 + (fotos - especies) * 5) return null;
        var f = await Leer(u);
        f.N++; f.S += puntos; f.P = Math.Max(f.P, puntos); f.E = Math.Max(f.E, especies);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, puntos >= PuntosPrueba);
        return new(puntos, record, mejor, f.P >= PuntosPrueba, dado);
    }
}
