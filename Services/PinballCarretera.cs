using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «El pinball de la carretera», el juego de la parada de Estados Unidos (Briska por el mundo): mesa propia con cuatro paradas
/// (gasolinera, cafetería, motel y cañón) y la caravana (multibola). La física corre en el móvil (js/mundo/pinball*.js); aquí se
/// descarta lo imposible y se apunta. La prueba, con 10.000 en una partida o 25.000 entre todas: no puede depender de reflejos.
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de Estados Unidos:
/// al superar el reto da la marca y la Briska del Pinball.
/// </summary>
public class PinballCarretera(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "pinball";
    public const int PuntosPrueba = 10000, PuntosTotal = 25000;
    static MundoBriska.Pais Pais => MundoBriska.Eeuu;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    /// <summary>Lo que lleva: mejor partida, puntos de todas, viajes completos y partidas.</summary>
    public class Ficha { public int M { get; set; } public long T { get; set; } public int V { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);
    public static bool Superada(Ficha f) => f.M >= PuntosPrueba || f.T >= PuntosTotal;

    static string Clave(int u) => $"pinball:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta una partida. Null si las cifras no pueden ser.</summary>
    public async Task<Resultado?> Fin(int u, int puntos, int viajes, int segundos)
    {
        if (puntos < 1 || puntos > 5_000_000 || segundos < 5 || segundos > 7200 || puntos > segundos * 2500 + 20000 || viajes < 0 || viajes > segundos / 15 + 1) return null;
        var f = await Leer(u);
        f.N++; f.T += puntos; f.V += viajes; f.M = Math.Max(f.M, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, puntos >= PuntosPrueba);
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
        return new(record, mejor, Superada(f), nuevas, dado);
    }
}
