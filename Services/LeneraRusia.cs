using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La leñera de Briska», el juego de la parada de Rusia (Briska por el mundo): piezas que caen y filas que se queman en la
/// estufa. Corre en el móvil (js/mundo/caen*.js); aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas.
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Es la prueba de los reflejos de Rusia: abre con el
/// país, y da la prueba y su Briska con 25 filas en una partida o 60 entre todas (para quien los bloques se le resisten; Fable).
/// </summary>
public class LeneraRusia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "lenera";
    public const int FilasPrueba = 25, FilasTotal = 60;
    static MundoBriska.Pais Pais => MundoBriska.Rusia;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);
    public record Premio(string Nombre, string Frase, string? Img);
    public static bool Superada(Ficha f) => f.F >= FilasPrueba || f.T >= FilasTotal;

    /// <summary>Lo que lleva: mejor partida en filas y en puntos, filas de todas las partidas y partidas hechas.</summary>
    public class Ficha { public int F { get; set; } public int P { get; set; } public int T { get; set; } public int N { get; set; } }
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"lenera:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una partida. Null si no cuadra: no se colocan más de cinco piezas por segundo, no hay más filas que piezas y una
    /// fila no vale más de 700 puntos (con el fuego al máximo y quemando varias a la vez).
    /// </summary>
    public async Task<Resultado?> Fin(int u, int puntos, int filas, int piezas, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 14400 || puntos < 1 || filas < 0 || piezas < 1) return null;
        if (piezas > seg * 5 + 5 || filas > piezas + 2) return null;
        if (puntos > 700L * filas) return null;
        var f = await Leer(u);
        f.N++; f.T += filas; f.F = Math.Max(f.F, filas); f.P = Math.Max(f.P, puntos);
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
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, filas >= FilasPrueba);
        return new(puntos, record, mejor, Superada(f), nuevas, dado);
    }
}
