using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «Briska sobre hielo»: el juego entero corre en el móvil; aquí solo se comprueba y apunta cada nivel resuelto.
public class HieloModel(HieloAntartida hielo) : PageModel
{
    public HieloAntartida.Ficha Ficha { get; private set; } = new();
    public int Total { get; private set; }
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!HieloAntartida.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await hielo.Leer(Yo);
        Total = hielo.Total(Ficha);
        Datos = JsonSerializer.Serialize(new { niveles = hielo.Niveles, hechos = Ficha.N }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !HieloAntartida.Abierto(User)) return BadRequest();
        int nivel; string? jugadas;
        try { nivel = (int)(m["nivel"]?.GetValue<double>() ?? -1); jugadas = m["jugadas"]?.GetValue<string>(); }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await hielo.Fin(Yo, nivel, jugadas);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, total = r.Total, estrellas = r.Estrellas, record = r.Record, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
