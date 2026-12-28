using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «Los cachorros de Briska»: el juego corre en el móvil; aquí solo se comprueba y apunta cada nivel superado.
public class CachorrosModel(CachorrosLondres cachorros) : PageModel
{
    public CachorrosLondres.Ficha Ficha { get; private set; } = new();
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!CachorrosLondres.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await cachorros.Leer(Yo);
        Datos = JsonSerializer.Serialize(new { niveles = cachorros.Niveles.Select(n => new { n.Nombre, n.Pista, n.Cachorros, n.Meta, n.Ordenes, n.Filas, n.Cada }), hechos = Ficha.N },
            new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !CachorrosLondres.Abierto(User)) return BadRequest();
        int nivel; List<CachorrosLondres.Orden> ordenes;
        try
        {
            nivel = (int)(m["nivel"]?.GetValue<double>() ?? -1);
            if (m["ordenes"] is not JsonArray a || a.Count > 200) return BadRequest();
            ordenes = a.Select(x => new CachorrosLondres.Orden((int)x![0]!.GetValue<double>(), (int)x[1]!.GetValue<double>(), x[2]!.GetValue<string>().FirstOrDefault())).ToList();
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException or ArgumentOutOfRangeException or NullReferenceException) { return BadRequest(); }
        var r = await cachorros.Fin(Yo, nivel, ordenes);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, total = r.Total, record = r.Record, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
