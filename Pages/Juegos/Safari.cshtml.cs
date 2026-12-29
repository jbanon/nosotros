using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Safari de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="SafariSudafrica"/>.</summary>
public class SafariModel(SafariSudafrica safari) : PageModel
{
    public SafariSudafrica.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!SafariSudafrica.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await safari.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!SafariSudafrica.Abierto(User) || m == null) return BadRequest();
        int puntos, especies, fotos; double seg;
        try
        {
            puntos = (int)(m["puntos"]?.GetValue<double>() ?? 0);
            especies = (int)(m["especies"]?.GetValue<double>() ?? 0);
            fotos = (int)(m["fotos"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await safari.Fin(Yo, puntos, especies, fotos, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, suma = r.Suma, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
