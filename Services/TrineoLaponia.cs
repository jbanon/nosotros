using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «El trineo de Briska», el juego de la parada de Laponia (Briska por el mundo). Corre en el móvil (js/mundo/trineo*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Cuando exista el país, se le da la prueba, el sello y las Briskas.
/// </summary>
public class TrineoLaponia(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "trineo";
    public const int MetrosPrueba = 1000;
    public static readonly DateTime Abre = new(2027, 2, 4, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: bajada más larga y mejor puntuación, regalos de todas las bajadas y bajadas hechas.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int R { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, object? Dado);

    static string Clave(int u) => $"trineo:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una bajada. Null si no cuadra: el trineo no pasa de 40 metros por segundo, hay menos de un regalo cada diez metros
    /// y menos de un salto cada cinco. Los puntos los calcula el servidor.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int metros, int regalos, int saltos, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 3600 || metros < 1 || regalos < 0 || saltos < 0) return null;
        if (metros > seg * 40 + 10 || regalos > metros / 10 + 3 || saltos > metros / 5 + 3) return null;
        var puntos = metros + regalos * 25 + saltos * 10;
        var f = await Leer(u);
        f.N++; f.R += regalos; f.M = Math.Max(f.M, metros); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, metros >= MetrosPrueba);
        return new(puntos, record, mejor, f.M >= MetrosPrueba, dado);
    }
}
