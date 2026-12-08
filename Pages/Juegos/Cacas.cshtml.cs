using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Cacas al cubo: arcade de pantalla única estilo maquinita LCD (todo corre en js/cacas.js). Aquí solo se lee el
/// récord de puntos («cacas» en Marcas, formato pts) y se fija el reto del dado.</summary>
public class CacasModel(Marcas marcas) : PageModel
{
    public const int Reto = 100;
    public int? Record { get; set; }

    public async Task OnGetAsync()
    {
        ViewData["Tema"] = "navidad";
        var f = await marcas.FichaDe(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
        Record = f.J.TryGetValue("cacas", out var m) && m.F != null ? m.M : null;
    }
}
