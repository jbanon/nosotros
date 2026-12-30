using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Sopa de Briska» (idea de Aroa): la portada con los diez niveles y, con ?nivel=N, la partida. Ver Services/Sopa.cs.</summary>
public class SopaModel(Sopa sopa, MedallasService medallas) : PageModel
{
    public Sopa.Ficha Ficha { get; private set; } = new();
    public int Medallas { get; private set; }
    public Sopa.Nivel? Nivel { get; private set; }
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    static int Semilla() => Random.Shared.Next(1, 1_000_000_000);

    public async Task<IActionResult> OnGetAsync(int? nivel)
    {
        Ficha = await sopa.Leer(Yo);
        Medallas = (await medallas.Leer(Yo)).Total;
        if (nivel == null) return Page();
        if (Sopa.NivelDe(nivel.Value) is not { } n || !Ficha.Abierto(n.N)) return Redirect("/Juegos/Sopa");
        Response.Headers.CacheControl = "no-store";
        Nivel = n; var s = Semilla();
        Datos = JsonSerializer.Serialize(new
        {
            nivel = n.N, lado = n.Lado, emojis = n.Emojis, semilla = s, rejilla = Sopa.Rejilla(n, s),
            palabras = n.Palabras.Select(p => p.Celdas), medallas = n.Medallas, mejor = Ficha.T.GetValueOrDefault(n.N),
            siguiente = n.N < Sopa.Niveles.Length ? n.N + 1 : 0,
        }, Opc).Replace("<", "\\u003c");
        return Page();
    }

    /// <summary>Otra rejilla del mismo nivel (mezclar).</summary>
    public async Task<IActionResult> OnGetRejillaAsync(int nivel)
    {
        if (Sopa.NivelDe(nivel) is not { } n || !(await sopa.Leer(Yo)).Abierto(n.N)) return BadRequest();
        var s = Semilla();
        return new JsonResult(new { semilla = s, rejilla = Sopa.Rejilla(n, s) });
    }

    public record Envio(int Nivel, int Segundos, List<Sopa.Hallazgo>? Hallazgos);
    public async Task<IActionResult> OnPostFinAsync([FromBody] Envio? e)
    {
        if (e?.Hallazgos == null) return BadRequest();
        var r = await sopa.Fin(Yo, !User.EsInvitado(), e.Nivel, e.Hallazgos, e.Segundos);
        return r == null ? BadRequest() : new JsonResult(r);
    }
}
