using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La leñera de Briska», el juego de la parada de Rusia (Briska por el mundo): piezas que caen y filas que se queman en la
/// estufa. Corre en el móvil (js/mundo/caen*.js); aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas.
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Fable le dará prueba, sello y Briskas.
/// </summary>
public class LeneraRusia(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "lenera";
    public const int FilasPrueba = 20;
    public static readonly DateTime Abre = new(2027, 1, 28, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: mejor partida en filas y en puntos, filas de todas las partidas y partidas hechas.</summary>
    public class Ficha { public int F { get; set; } public int P { get; set; } public int T { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, object? Dado);

    static string Clave(int u) => $"lenera:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una partida. Null si no cuadra: no se colocan más de cinco piezas por segundo, cada fila pide dos piezas y media
    /// y los puntos no pasan de los de hacerlas de cuatro en cuatro en su nivel más lo que da soltar cada pieza.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int puntos, int filas, int piezas, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 14400 || puntos < 1 || filas < 0 || piezas < 1) return null;
        if (piezas > seg * 5 + 5 || filas > piezas * 4 / 10 + 1) return null;
        if (puntos > (long)filas * 200 * (1 + filas / 10) + 36L * piezas) return null;
        var f = await Leer(u);
        f.N++; f.T += filas; f.F = Math.Max(f.F, filas); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, filas >= FilasPrueba);
        return new(puntos, record, mejor, f.F >= FilasPrueba, dado);
    }
}
