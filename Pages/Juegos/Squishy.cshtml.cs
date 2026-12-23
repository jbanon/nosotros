using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Squishy Mullidito®, edición Raquel»: la caja y el juego. Solo Raquel y Javi; lo de Javi no se guarda.</summary>
public class SquishyModel(Squishy squishy) : PageModel
{
    public Squishy.Cuenta Cuenta { get; set; } = new();

    public async Task<IActionResult> OnGet()
    {
        if (!Squishy.Puede(User)) return Redirect("/Juegos");
        Response.Headers.CacheControl = "no-store";
        Cuenta = User.EsAdmin() ? new() : await squishy.Leer();
        return Page();
    }

    /// <summary>Raquel ha abierto la caja: se quita el aviso de su portada.</summary>
    public async Task<IActionResult> OnPostAbrir()
    {
        if (!Squishy.Puede(User)) return NotFound();
        if (!User.EsAdmin()) await squishy.Abrir();
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostGuardar([FromBody] Squishy.Peticion p)
    {
        if (!Squishy.Puede(User)) return NotFound();
        if (p == null) return BadRequest();
        if (User.EsAdmin()) return new JsonResult(new { ok = true, dado = (object?)null });
        return new JsonResult(new { ok = true, dado = await squishy.Apuntar(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), p) });
    }
}
