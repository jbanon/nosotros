using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Las piñatas de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="PinatasMexico"/>.</summary>
public class PinatasModel(PinatasMexico pinatas) : PageModel
{
    public PinatasMexico.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!PinatasMexico.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await pinatas.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!PinatasMexico.Abierto(User) || m == null) return BadRequest();
        int puntos, tandas, rotas, dulces; double seg;
        try
        {
            int N(string k) => (int)(m[k]?.GetValue<double>() ?? 0);
            puntos = N("puntos"); tandas = N("tandas"); rotas = N("rotas"); dulces = N("dulces");
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await pinatas.Fin(Yo, puntos, tandas, rotas, dulces, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
