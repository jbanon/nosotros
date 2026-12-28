using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Los azulejos de Briska», el juego de la parada de Marruecos (Briska por el mundo). Corre en el móvil
/// (js/mundo/azulejos*.js); aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada
/// solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de Marruecos: se supera recogiendo las tres mesas en
/// una partida o, para que nadie se quede fuera, al acabar cinco partidas; entonces da la marca y la Briska Azulejera.
/// </summary>
public class AzulejosMarruecos(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "azulejos";
    public const int Tableros = 3, ParejasMax = 88, PartidasPrueba = 5;
    static MundoBriska.Pais Pais => MundoBriska.Marruecos;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    /// <summary>Lo que lleva: mejor puntuación, parejas de todas las partidas, tableros del mejor día y partidas.</summary>
    public class Ficha { public int P { get; set; } public int J { get; set; } public int T { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"azulejos:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una partida. Null si no cuadra: cada pareja da como mucho 200 puntos, cada tablero 1.460 y no se
    /// ven dos parejas en menos de tres décimas.</summary>
    public async Task<Resultado?> Fin(int u, int puntos, int parejas, int tableros, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 86400 || parejas < 1 || parejas > ParejasMax || tableros < 0 || tableros > Tableros) return null;
        if (puntos < 0 || puntos > parejas * 200 + tableros * 1460 || seg < parejas * 0.3) return null;
        var f = await Leer(u);
        f.N++; f.J += parejas; f.T = Math.Max(f.T, tableros); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, tableros == Tableros);
        var prueba = f.T >= Tableros || f.N >= PartidasPrueba;
        var nuevas = new List<Premio>();
        if (prueba)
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
        return new(puntos, record, mejor, f.T >= Tableros, nuevas, dado);
    }
}
