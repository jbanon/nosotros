using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Alfombra voladora»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada vuelo
/// terminado a <see cref="OnPostFinAsync"/>. Ver <see cref="AlfombraArabia"/>.</summary>
public class AlfombraModel(AlfombraArabia alfombra) : PageModel
{
    public AlfombraArabia.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!AlfombraArabia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await alfombra.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!AlfombraArabia.Abierto(User) || m == null) return BadRequest();
        int metros, datiles; double seg;
        try
        {
            metros = (int)(m["metros"]?.GetValue<double>() ?? 0);
            datiles = (int)(m["datiles"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await alfombra.Fin(Yo, metros, datiles, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, datiles = r.Datiles, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
