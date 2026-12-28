using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Las Olimpiadas de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="OlimpiadasGrecia"/>.</summary>
public class OlimpiadasModel(OlimpiadasGrecia juegos) : PageModel
{
    public OlimpiadasGrecia.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!OlimpiadasGrecia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await juegos.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!OlimpiadasGrecia.Abierto(User) || m == null) return BadRequest();
        int puntos, oros, platas, bronces; double seg;
        try
        {
            int N(string k) => (int)(m[k]?.GetValue<double>() ?? 0);
            puntos = N("puntos"); oros = N("oros"); platas = N("platas"); bronces = N("bronces");
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await juegos.Fin(Yo, puntos, oros, platas, bronces, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
