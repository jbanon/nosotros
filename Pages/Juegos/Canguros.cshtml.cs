using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «La batalla de los canguros»: se juega en el móvil; aquí solo se comprueba y apunta cada batalla ganada.
public class CangurosModel(CangurosAustralia canguros) : PageModel
{
    public CangurosAustralia.Ficha Ficha { get; private set; } = new();
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!CangurosAustralia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await canguros.Leer(Yo);
        Datos = JsonSerializer.Serialize(new { hechos = Ficha.B }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !CangurosAustralia.Abierto(User)) return BadRequest();
        int batalla, puntos, tiros;
        try
        {
            batalla = (int)(m["batalla"]?.GetValue<double>() ?? -1);
            puntos = (int)(m["puntos"]?.GetValue<double>() ?? -1);
            tiros = (int)(m["tiros"]?.GetValue<double>() ?? -1);
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await canguros.Fin(Yo, batalla, puntos, tiros);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, total = r.Total, record = r.Record, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
