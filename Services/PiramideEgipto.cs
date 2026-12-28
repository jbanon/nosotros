using System.Security.Claims;

namespace Love.Services;

/// <summary>
/// «Las trampas de la pirámide», el juego de la parada de Egipto (Briska por el mundo): un buscaminas propio. Corre en el móvil
/// (js/mundo/piramide*.js); aquí van los récords (el tiempo de cada cámara, sin tropiezos ni pistas). Hasta que abre su parada
/// solo lo ve el administrador: el destino es sorpresa. Cuando exista el país, Fable le da la prueba, el sello y las Briskas.
/// </summary>
public class PiramideEgipto(Marcas marcas)
{
    public const string Juego1 = "piramide1", Juego2 = "piramide2", Juego3 = "piramide3";
    public static readonly DateTime Abre = new(2027, 1, 21, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();
    public static bool EsSuyo(string juego) => juego is Juego1 or Juego2 or Juego3;

    public record Resultado(bool Record, int Mejor, object? Dado);

    /// <summary>Apunta una cámara recorrida. Null si no cuadra (cámara que no existe o un tiempo imposible).</summary>
    public async Task<Resultado?> Salida(int u, int nivel, int seg)
    {
        var minimo = nivel switch { 1 => 4, 2 => 15, 3 => 35, _ => int.MaxValue };
        if (seg < minimo || seg > 24 * 3600) return null;
        var (record, mejor, dado) = await marcas.Apuntar(u, nivel switch { 1 => Juego1, 2 => Juego2, _ => Juego3 }, seg, true);
        // una sola tirada al día por la pirámide, sea cual sea la cámara
        if (nivel != 1) dado = await marcas.Tirar(u, Juego1, "Por salir de la pirámide con todo en su sitio") ?? dado;
        return new(record, mejor, dado);
    }
}
