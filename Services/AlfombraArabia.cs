using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Alfombra voladora», el juego de la parada de Arabia (Briska por el mundo). Corre en el móvil (js/mundo/alfombra*.js); aquí
/// se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el administrador:
/// el destino es sorpresa (Arq, 2026-12-28). Cuando exista el país, Fable le da la prueba, el sello y las Briskas.
/// </summary>
public class AlfombraArabia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "alfombra";
    public const int MetrosPrueba = 500, PuntosDatil = 10;
    // Es la prueba de los reflejos de Arabia: abre cuando abre el país, y al superar el reto da la prueba y su Briska (Fable)
    static MundoBriska.Pais Pais => MundoBriska.Arabia;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);
    public record Premio(string Nombre, string Frase, string? Img);

    /// <summary>Lo que lleva: mejor vuelo en metros y en puntos, dátiles de todos los vuelos y vuelos hechos.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int D { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, int Datiles, bool Superada, List<Premio> Briskas, object? Dado);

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
        var nuevas = new List<Premio>();
        if (f.M >= MetrosPrueba)
        {
            await mundo.Marcar(u, Pais.Marca("arcade"));
            var id = Pais.Prueba("arcade").Premio!;
            if (await briskas.Desbloquear(u, id))
            {
                var b = Pais.Briska(id);
                nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
                await marcas.Anunciar(u, "briska:" + id, 0);
            }
        }
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, metros >= MetrosPrueba);
        return new(puntos, record, mejor, f.D, f.M >= MetrosPrueba, nuevas, dado);
    }
}
