using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Bloques: modo Aventura (todas las pantallas seguidas; al final, una Briska nueva) y pantallas sueltas.</summary>
public class BloquesModel(Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public void OnGet() => ViewData["Tema"] = "navidad";

    public record Fin(int Seg);

    /// <summary>Aventura completada: su tiempo va a los récords y, una vez al día, se tira el dado (ver Marcas).</summary>
    public async Task<IActionResult> OnPostGanar([FromBody] Fin f)
    {
        var (record, mejor, dado) = await marcas.Apuntar(Yo, "aventura", f.Seg, true);
        return new JsonResult(new { record, mejor, dado });
    }
}
