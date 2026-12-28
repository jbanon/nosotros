using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «El trineo de Briska», el juego de la parada de Laponia (Briska por el mundo). Corre en el móvil (js/mundo/trineo*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Es la prueba de los reflejos de Laponia: abre con el país, y da la prueba y su Briska
/// con 1.000 metros en una bajada o 3.000 entre todas (Fable).
/// </summary>
public class TrineoLaponia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "trineo";
    public const int MetrosPrueba = 1000, MetrosTotal = 3000;
    static MundoBriska.Pais Pais => MundoBriska.Laponia;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);
    public record Premio(string Nombre, string Frase, string? Img);
    public static bool Superada(Ficha f) => f.M >= MetrosPrueba || f.T >= MetrosTotal;

    /// <summary>Lo que lleva: bajada más larga y mejor puntuación, regalos de todas las bajadas y bajadas hechas.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int R { get; set; } public int T { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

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
        f.N++; f.R += regalos; f.T += metros; f.M = Math.Max(f.M, metros); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var nuevas = new List<Premio>();
        if (Superada(f))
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
        return new(puntos, record, mejor, Superada(f), nuevas, dado);
    }
}
