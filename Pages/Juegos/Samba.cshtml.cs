using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «Ritmo de samba»: se toca en el móvil; aquí se cuentan los puntos y se sirven las grabaciones (solo a quien puede ver el juego).
public class SambaModel(SambaBrasil samba) : PageModel
{
    public SambaBrasil.Ficha Ficha { get; private set; } = new();
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!SambaBrasil.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await samba.Leer(Yo);
        Datos = JsonSerializer.Serialize(new { temas = samba.Temas, hechos = Ficha.T }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return Page();
    }

    public IActionResult OnGetTema(string? id)
    {
        if (!SambaBrasil.Abierto(User) || samba.Temas.FirstOrDefault(t => t.Id == id) is not { } tema) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(samba.Audio(tema), "audio/mpeg");
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null || !SambaBrasil.Abierto(User)) return BadRequest();
        int tema; List<int?> golpes; List<int> rotos;
        try
        {
            tema = (int)(m["tema"]?.GetValue<double>() ?? -1);
            if (m["golpes"] is not JsonArray g || m["rotos"] is not JsonArray r || g.Count > 2000 || r.Count > 2000) return BadRequest();
            golpes = g.Select(x => x == null ? (int?)null : (int)x.GetValue<double>()).ToList();
            rotos = r.Select(x => (int)x!.GetValue<double>()).ToList();
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException or NullReferenceException) { return BadRequest(); }
        var res = await samba.Fin(Yo, tema, golpes, rotos);
        return res == null ? BadRequest() : new JsonResult(new { puntos = res.Puntos, total = res.Total, aprobado = res.Aprobado, record = res.Record, superada = res.Superada, briskas = res.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = res.Dado });
    }
}
