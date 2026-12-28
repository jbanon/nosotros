using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La carrera de Briska», el juego de la parada de Kenia (Briska por el mundo). Corre en el móvil (js/mundo/carrera*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Cuando exista el país, se le da la prueba, el sello y las Briskas.
/// </summary>
public class CarreraKenia(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "carrera";
    public const int MetrosPrueba = 600;
    public static readonly DateTime Abre = new(2027, 5, 27, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: la carrera más larga y la mejor puntuación, huesos y metros de todas, y carreras hechas.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int H { get; set; } public int T { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, object? Dado);

    static string Clave(int u) => $"carrera:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una carrera. Null si no cuadra: no se corren más de 40 metros por segundo ni hay más de un hueso cada cinco
    /// metros. Los puntos los calcula el servidor.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int metros, int huesos, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 3600 || metros < 1 || huesos < 0) return null;
        if (metros > seg * 40 + 20 || huesos > metros / 5 + 5) return null;
        var puntos = metros + huesos * 10;
        var f = await Leer(u);
        f.N++; f.H += huesos; f.T += metros;   // T: metros entre todas, para la vía acumulada de la parada
        f.M = Math.Max(f.M, metros); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, metros >= MetrosPrueba);
        return new(puntos, record, mejor, f.M >= MetrosPrueba, dado);
    }
}
