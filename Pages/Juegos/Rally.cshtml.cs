using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «Rally a lo loco»: la carrera corre en el móvil; aquí se guardan el campeonato, el dinero y el taller.
public class RallyModel(RallyItalia rally, Love.Services.Marrones marrones) : PageModel
{
    static readonly JsonSerializerOptions Web = new(JsonSerializerDefaults.Web) { DictionaryKeyPolicy = null };
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!RallyItalia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        var yo = User.EsAdmin() ? "javi" : User.Identity!.Name!.ToLowerInvariant();
        Datos = JsonSerializer.Serialize(new { yo, caras = Love.Services.Marrones.Gente.ToDictionary(g => g.Slug, g => marrones.UrlCara(g.Slug)), ficha = await rally.Leer(Yo) }, Web);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !RallyItalia.Abierto(User)) return BadRequest();
        int circuito, puesto, recogido;
        try { circuito = Entero(m, "circuito"); puesto = Entero(m, "puesto"); recogido = Entero(m, "recogido"); }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await rally.Fin(Yo, circuito, puesto, recogido);
        return r == null ? BadRequest() : new JsonResult(new { ficha = r.Ficha, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado }, Web);
    }

    public async Task<IActionResult> OnPostCompraAsync([FromBody] JsonObject? m)
    {
        if (m == null || !RallyItalia.Abierto(User)) return BadRequest();
        string pieza;
        try { pieza = m["pieza"]?.GetValue<string>() ?? ""; }
        catch (Exception e) when (e is InvalidOperationException or FormatException) { return BadRequest(); }
        var f = await rally.Comprar(Yo, pieza);
        return f == null ? BadRequest() : new JsonResult(new { ficha = f }, Web);
    }

    static int Entero(JsonObject m, string k) => (int)(m[k]?.GetValue<double>() ?? -1);
}
