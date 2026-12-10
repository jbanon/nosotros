using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>
/// Guía de los jueces (solo Javi y Raquel): qué hay detrás de «¿Tú qué harías?», las 8 temporadas y una clase de cada una.
/// Es una página estática generada con Seed/pensar/padres/gen.py (aquí sí se habla de filosofía: los niños no llegan).
/// </summary>
public class GuiaModel(IWebHostEnvironment env) : PageModel
{
    public IActionResult OnGet()
    {
        if (!MR.Explora(User)) return Redirect("/Juegos/Marrones");
        Response.Headers.CacheControl = "private, no-cache";
        return PhysicalFile(Path.Combine(env.ContentRootPath, "Seed", "pensar", "padres", "guia.html"), "text/html; charset=utf-8");
    }
}
