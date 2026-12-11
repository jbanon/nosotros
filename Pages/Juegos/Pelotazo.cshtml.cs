using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>¡Pelotazo!: Briska tumba a pelotazos (pelotas de tenis con un tirachinas de palo y calcetín) los fuertes que los
/// botes de champú antipulgas montan en casa. Física con Planck.js (js/vendor/planck.min.js); todo el juego en js/pelotazo.js.
/// Aquí solo se leen los récords («pelotazo», formato pts). De momento una pantalla (el salón); vendrán dos más.</summary>
public class PelotazoModel(Marcas marcas) : PageModel
{
    public record Pantalla(int N, string Id, string Emoji, string Nombre, string Lugar, bool Hecha, int? Record);
    public static readonly Pantalla[] Pantallas = [new(1, "pelotazo", "🛋️", "El fuerte del salón", "el salón", true, null)];
    /// <summary>Puntos para 2 y 3 estrellas en cada pantalla (también en el js).</summary>
    public static readonly int[][] Estrellas = [[32000, 43000]];

    public List<Pantalla> Lista { get; } = [];

    public async Task OnGetAsync()
    {
        var f = await marcas.FichaDe(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
        foreach (var p in Pantallas)
            Lista.Add(p with { Record = f.J.TryGetValue(p.Id, out var m) && m.F != null ? m.M : null });
    }

    public static int EstrellasDe(int n, int puntos) =>
        puntos <= 0 ? 0 : puntos >= Estrellas[n - 1][1] ? 3 : puntos >= Estrellas[n - 1][0] ? 2 : 1;
}
