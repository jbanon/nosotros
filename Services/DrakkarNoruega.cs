using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «El drakkar de Briska», el juego de la parada de Noruega (Briska por el mundo). Corre en el móvil (js/mundo/drakkar*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Fable le dará prueba, sello y Briskas.
/// </summary>
public class DrakkarNoruega(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "drakkar";
    public const int OlaPrueba = 4;
    public static readonly DateTime Abre = new(2027, 2, 11, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: mar más lejano (ola) y mejor puntuación, barriles de todas las travesías y travesías hechas.</summary>
    public class Ficha { public int O { get; set; } public int P { get; set; } public int B { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, object? Dado);

    static string Clave(int u) => $"drakkar:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una travesía. Null si no cuadra: entre ola y ola pasa al menos segundo y medio, una ola no da más de 8.000 puntos
    /// (todo en cadena) y la serpiente, que tarda en volver, no más de 3.000 cada veinte segundos.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int puntos, int olas, int barriles, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 14400 || puntos < 1 || olas < 1 || barriles < 0) return null;
        if (olas > seg / 1.5 + 1 || barriles > olas * 8) return null;
        if (puntos > 8000L * olas + 3000L * (long)(seg / 20 + 1)) return null;
        var f = await Leer(u);
        f.N++; f.B += barriles; f.O = Math.Max(f.O, olas); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, olas >= OlaPrueba);
        return new(puntos, record, mejor, f.O >= OlaPrueba, dado);
    }
}
