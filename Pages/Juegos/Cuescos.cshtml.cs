using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Audio de un cuesco. Para quien no puede verlos todavía, esta página no existe.</summary>
public class CuescosModel(Cuescos cuescos) : PageModel
{
    public async Task<IActionResult> OnGet(string? id)
    {
        if (!await cuescos.Puede(User) || cuescos.Fichero(id) is not { } f) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return new PhysicalFileResult(f, "audio/mpeg") { EnableRangeProcessing = true };
    }
}
