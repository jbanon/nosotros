using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La batalla de los canguros», el juego de la parada de Australia (Briska por el mundo): guerra de globos de agua por turnos
/// contra una cuadrilla de canguros, con viento y arena que se come el agua. Se juega en el móvil (js/mundo/canguros*.js); aquí
/// se descarta lo imposible y se apunta. Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa.
/// Es la prueba del juego de Australia: con las tres primeras batallas ganadas da la marca y la Briska de los Globos.
/// </summary>
public class CangurosAustralia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "canguros";
    public const int BatallasPrueba = 3;
    static MundoBriska.Pais Pais => MundoBriska.Australia;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);
    /// <summary>Canguros de cada batalla (los mismos niveles que canguros-motor.js).</summary>
    public static readonly int[] Canguros = [1, 1, 1, 2, 2, 2, 3, 3];
    const int Tope = 500 + 500 + 11 * 50;

    /// <summary>Lo que lleva: los mejores puntos de cada batalla ganada (por número).</summary>
    public class Ficha { public Dictionary<int, int> B { get; set; } = []; }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, int Total, bool Record, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"canguros:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una batalla ganada. Null si las cifras no pueden ser o la batalla todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int batalla, int puntos, int tiros)
    {
        if (batalla < 0 || batalla >= Canguros.Length || puntos < 500 || puntos > Tope || tiros < Canguros[batalla] || tiros > 60) return null;
        var f = await Leer(u);
        if (batalla > 0 && !f.B.ContainsKey(batalla - 1)) return null;   // se abren de una en una
        f.B[batalla] = Math.Max(puntos, f.B.GetValueOrDefault(batalla));
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = f.B.Values.Sum(); var prueba = f.B.Count >= BatallasPrueba;
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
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
        return new(puntos, total, record, prueba, nuevas, dado);
    }
}
