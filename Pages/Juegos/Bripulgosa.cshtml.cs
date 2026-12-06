using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>
/// Bripulgosa: juego de salto cargado (ver js/bripulgosa.js). La pulga se escapa del baño subiendo por el pelo de Briska
/// hasta la oreja, antes de que la alcance la espuma del champú. El récord (tiempo) se apunta en Records como los demás.
/// </summary>
public class BripulgosaModel(Marcas marcas, Regalos regalos) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public int? Record { get; set; }

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var f = await marcas.FichaDe(Yo);
        if (f.J.TryGetValue("bripulgosa", out var m) && m.F != null) Record = m.M;
    }

    /// <summary>Ya ha visto el aviso del regalo de domingo.</summary>
    public async Task<IActionResult> OnPostVisto() { await regalos.Visto(Yo); return new NoContentResult(); }
}
