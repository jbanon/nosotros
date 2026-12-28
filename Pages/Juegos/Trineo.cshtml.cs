using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«El trineo de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="TrineoLaponia"/>.</summary>
public class TrineoModel(TrineoLaponia trineo) : PageModel
{
    public TrineoLaponia.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!TrineoLaponia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await trineo.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!TrineoLaponia.Abierto(User) || m == null) return BadRequest();
        int metros, regalos, saltos; double seg;
        try
        {
            metros = (int)(m["metros"]?.GetValue<double>() ?? 0);
            regalos = (int)(m["regalos"]?.GetValue<double>() ?? 0);
            saltos = (int)(m["saltos"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await trineo.Fin(Yo, metros, regalos, saltos, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
