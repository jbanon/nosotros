using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Alfombra voladora», el juego de la parada de Arabia (Briska por el mundo). Corre en el móvil (js/mundo/alfombra*.js); aquí
/// se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el administrador:
/// el destino es sorpresa (Arq, 2026-12-28). Cuando exista el país, Fable le da la prueba, el sello y las Briskas.
/// </summary>
public class AlfombraArabia(ConfigService cfg, Marcas marcas)
{
    public const string Juego = "alfombra";
    public const int MetrosPrueba = 500, PuntosDatil = 10;
    public static readonly DateTime Abre = new(2027, 1, 14, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    /// <summary>Lo que lleva: mejor vuelo en metros y en puntos, dátiles de todos los vuelos y vuelos hechos.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int D { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, int Datiles, bool Superada, object? Dado);

    static string Clave(int u) => $"alfombra:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta un vuelo. Null si no cuadra: no se vuela a más de 23,2 metros por segundo (la velocidad tope del motor) y hay como
    /// mucho tres dátiles por cada obstáculo (uno cada 25 metros por lo menos).
    /// </summary>
    public async Task<Resultado?> Fin(int u, int metros, int datiles, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 3600 || metros < 1 || datiles < 0) return null;
        if (metros > seg * 23.5 + 5 || datiles > 3 * (metros / 25 + 2)) return null;
        var puntos = metros + datiles * PuntosDatil;
        var f = await Leer(u);
        f.N++; f.D += datiles; f.M = Math.Max(f.M, metros); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, metros >= MetrosPrueba);
        return new(puntos, record, mejor, f.D, f.M >= MetrosPrueba, dado);
    }
}
