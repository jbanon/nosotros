using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Caricatura (recorte de la cara) de «Marrones de casa», servida desde App_Data/pensar (fuera del repo).</summary>
public class CaraModel(Love.Services.Marrones mr) : PageModel
{
    public IActionResult OnGet(string q)
    {
        if (mr.RutaCara(q) is not { } ruta) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(ruta, "image/jpeg");
    }
}
