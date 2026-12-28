using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Los azulejos de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="AzulejosMarruecos"/>.</summary>
public class AzulejosModel(AzulejosMarruecos azulejos) : PageModel
{
    public AzulejosMarruecos.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!AzulejosMarruecos.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await azulejos.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!AzulejosMarruecos.Abierto(User) || m == null) return BadRequest();
        int puntos, parejas, tableros; double seg;
        try
        {
            int N(string k) => (int)(m[k]?.GetValue<double>() ?? 0);
            puntos = N("puntos"); parejas = N("parejas"); tableros = N("tableros");
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await azulejos.Fin(Yo, puntos, parejas, tableros, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
