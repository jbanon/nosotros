using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Los mil besitos» fuera del calendario: solo Javi, y Raquel cuando ya ha ganado el vale del día 15.</summary>
public class BesitosModel(Besitos besitos) : PageModel
{
    public Besitos.Cuenta Cuenta { get; set; } = new(0, 0, 0);

    public async Task<IActionResult> OnGet()
    {
        if (!await besitos.Puede(User)) return Redirect("/Juegos");
        Cuenta = await besitos.Leer();
        if (User.EsAdmin()) Cuenta = Cuenta with { N = 0 };   // él empieza siempre de cero
        return Page();
    }

    public async Task<IActionResult> OnPostBesos([FromBody] Besitos.Peticion p)
    {
        if (!await besitos.Puede(User)) return NotFound();
        return new JsonResult(User.EsAdmin() ? await besitos.Leer() : await besitos.Apuntar(p));
    }
}
