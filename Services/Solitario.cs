using System.Text.Json;

namespace Love.Services;

/// <summary>
/// Solitario del café (Klondike, parada Francia de «Briska por el mundo»). El juego corre en el móvil (js/solitario*.js); aquí
/// están los repartos con solución (Seed/solitario.json, los genera tools/solitario/repartos.js) y los récords: el tiempo de
/// una partida ganada, por separado robando 1 y robando 3. El servidor no rehace las jugadas: comprueba que sea plausible.
/// </summary>
public class Solitario(IWebHostEnvironment env, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego1 = "solitario", Juego3 = "solitario3";
    /// <summary>Menos que esto no hay quien lo termine, y hacen falta 52 jugadas solo para subir las cartas.</summary>
    public const int SegMinimo = 30, JugadasMinimas = 52;

    public record Repartos(int[] R1, int[] R3);
    static Repartos? _repartos;

    public Repartos Lista => _repartos ??= JsonSerializer.Deserialize<Repartos>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "solitario.json")), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;

    /// <summary>El reparto del día: el mismo para todos, hasta las doce de la noche de Madrid.</summary>
    public int DelDia(int roba)
    {
        var l = roba == 3 ? Lista.R3 : Lista.R1;
        return l[Reloj.Hoy.DayNumber % l.Length];
    }

    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(bool Record, int Mejor, object? Dado, List<Premio> Briskas);
    static MundoBriska.Pais Pais => MundoBriska.Francia;

    /// <summary>Apunta una partida ganada. Null si no cuadra.</summary>
    public async Task<Resultado?> Ganada(int u, int semilla, int roba, int seg, int jugadas)
    {
        if (roba != 1 && roba != 3 || seg < SegMinimo || seg > 24 * 3600 || jugadas < JugadasMinimas || jugadas > 20000) return null;
        if (!(roba == 3 ? Lista.R3 : Lista.R1).Contains(semilla)) return null;
        var (record, mejor, dado) = await marcas.Apuntar(u, roba == 3 ? Juego3 : Juego1, seg, true);
        // una sola tirada al día por el solitario, se robe como se robe
        if (roba == 3) dado = await marcas.Tirar(u, Juego1, "Por ganar una partida en el Solitario del café") ?? dado;
        // la primera prueba de Francia (Briska por el mundo): sacar un solitario, se robe como se robe (Fable)
        var nuevas = new List<Premio>();
        if (Pais.YaAbierto)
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
        return new(record, mejor, dado, nuevas);
    }
}
