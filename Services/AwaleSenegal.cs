using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «El awalé de Briska», el juego de la parada de Senegal (Briska por el mundo): el awalé de siempre contra Briska, en tres
/// niveles. Corre en el móvil (js/mundo/awale*.js); aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas.
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de Senegal: se supera ganando una
/// partida a cualquier nivel o, para que nadie se quede fuera, al acabar cinco; entonces da la marca y la Briska del Awalé.
/// </summary>
public class AwaleSenegal(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "awale";
    public const int PartidasPrueba = 5;
    static MundoBriska.Pais Pais => MundoBriska.Senegal;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    /// <summary>Lo que lleva: mejor puntuación, partidas ganadas a cada nivel y partidas jugadas.</summary>
    public class Ficha { public int P { get; set; } public int G1 { get; set; } public int G2 { get; set; } public int G3 { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"awale:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una partida terminada. Null si no cuadra: hay 48 semillas y la partida acaba cuando alguien pasa de 24
    /// o se reparten todas. Los puntos los calcula el servidor (como el motor).</summary>
    public async Task<Resultado?> Fin(int u, int nivel, int tuyas, int suyas, int jugadas, double seg)
    {
        if (nivel is < 1 or > 3 || tuyas < 0 || suyas < 0 || tuyas + suyas > 48 || (tuyas + suyas < 48 && Math.Max(tuyas, suyas) < 25)) return null;
        if (double.IsNaN(seg) || seg < 1 || seg > 86400 || jugadas < 6 || jugadas > 2000 || seg < jugadas * 0.3) return null;
        var gana = tuyas > suyas;
        var puntos = nivel * (tuyas * 10 + (gana ? 500 + (tuyas - suyas) * 10 : 0));
        var f = await Leer(u);
        f.N++; f.P = Math.Max(f.P, puntos);
        if (gana) { if (nivel == 1) f.G1++; else if (nivel == 2) f.G2++; else f.G3++; }
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, gana && nivel >= 2);
        var nuevas = new List<Premio>();
        if (f.G1 + f.G2 + f.G3 > 0 || f.N >= PartidasPrueba)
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
        return new(puntos, record, mejor, f.G2 + f.G3 > 0, nuevas, dado);
    }
}
