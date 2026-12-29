using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Las piñatas de Briska», el juego de la parada de México (Briska por el mundo). Corre en el móvil (js/mundo/pinatas*.js);
/// aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada solo lo ve el
/// administrador: el destino es sorpresa. Es la prueba del juego de México: se supera limpiando cuatro tandas en una
/// partida o, para que nadie se quede fuera, al acabar cinco partidas; entonces da la marca y la Briska Piñatera.
/// </summary>
public class PinatasMexico(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "pinatas";
    public const int TandasPrueba = 4;
    public const int PartidasPrueba = 5;
    static MundoBriska.Pais Pais => MundoBriska.Mexico;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    /// <summary>Lo que lleva: mejor puntuación, más tandas limpias, piñatas rotas de todas las partidas y partidas.</summary>
    public class Ficha { public int P { get; set; } public int T { get; set; } public int R { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"pinatas:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una partida. Null si no cuadra: no se limpia una tanda en menos de cuatro segundos, no caben más de
    /// cinco piñatas por segundo ni más de 250 puntos por segundo.</summary>
    public async Task<Resultado?> Fin(int u, int puntos, int tandas, int rotas, int dulces, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 7200 || rotas < 1 || dulces < 0 || tandas < 0) return null;
        if (tandas > seg / 4 + 1 || rotas > seg * 5 + 5 || dulces > rotas * 2 + tandas * 20 + 20 || puntos < 0 || puntos > seg * 250 + 500) return null;
        var f = await Leer(u);
        f.N++; f.R += rotas; f.T = Math.Max(f.T, tandas); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, tandas >= TandasPrueba);
        var nuevas = new List<Premio>();
        if (f.T >= TandasPrueba || f.N >= PartidasPrueba)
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
        return new(puntos, record, mejor, f.T >= TandasPrueba, nuevas, dado);
    }
}
