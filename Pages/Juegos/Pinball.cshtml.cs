using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «El pinball de la carretera»: se juega en el móvil; aquí solo se comprueba y apunta cada partida.
public class PinballModel(PinballCarretera pinball) : PageModel
{
    public PinballCarretera.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!PinballCarretera.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await pinball.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !PinballCarretera.Abierto(User)) return BadRequest();
        int puntos, viajes, segundos;
        try
        {
            puntos = (int)(m["puntos"]?.GetValue<double>() ?? -1);
            viajes = (int)(m["viajes"]?.GetValue<double>() ?? -1);
            segundos = (int)(m["segundos"]?.GetValue<double>() ?? -1);
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await pinball.Fin(Yo, puntos, viajes, segundos);
        return r == null ? BadRequest() : new JsonResult(new { record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
