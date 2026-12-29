using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«El salto del lémur»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="LemurMadagascar"/>.</summary>
public class LemurModel(LemurMadagascar lemur) : PageModel
{
    public LemurMadagascar.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!LemurMadagascar.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await lemur.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!LemurMadagascar.Abierto(User) || m == null) return BadRequest();
        int metros, mangos; double seg;
        try
        {
            metros = (int)(m["metros"]?.GetValue<double>() ?? 0);
            mangos = (int)(m["mangos"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await lemur.Fin(Yo, metros, mangos, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, suma = r.Suma, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
