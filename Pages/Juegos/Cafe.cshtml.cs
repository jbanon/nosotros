using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «La ceremonia del café»: el juego corre en el móvil; aquí solo se comprueba y apunta cada día superado.
public class CafeModel(CafeEtiopia cafe) : PageModel
{
    public CafeEtiopia.Ficha Ficha { get; private set; } = new();
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!CafeEtiopia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await cafe.Leer(Yo);
        Datos = JsonSerializer.Serialize(new { dias = cafe.Dias, hechos = Ficha.D }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !CafeEtiopia.Abierto(User)) return BadRequest();
        int dia, puntos, segundos;
        try
        {
            dia = (int)(m["dia"]?.GetValue<double>() ?? -1);
            puntos = (int)(m["puntos"]?.GetValue<double>() ?? -1);
            segundos = (int)(m["segundos"]?.GetValue<double>() ?? -1);
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await cafe.Fin(Yo, dia, puntos, segundos);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, total = r.Total, record = r.Record, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
