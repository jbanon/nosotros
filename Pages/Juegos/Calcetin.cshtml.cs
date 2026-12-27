using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Briska y el calcetín perdido»: la portada con los capítulos y el cajón, y (con ?cap=N) la partida. Ver Services/Calcetin.cs.</summary>
public class CalcetinModel(Calcetin calcetin) : PageModel
{
    public record Fila(Calcetin.Capitulo C, bool Abierto, bool Antes, bool Hecho, bool Empezado, List<string> Cajon, string? Ahora);
    public List<Fila> Capitulos { get; private set; } = [];
    public Calcetin.Capitulo? Cap { get; private set; }
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync(int? cap)
    {
        if (!Calcetin.Puede(User)) return Redirect("/Juegos");
        Response.Headers.CacheControl = "no-store";   // «atrás» no enseña una partida vieja
        var t = await calcetin.De(Yo); var admin = User.EsAdmin();
        Capitulos = calcetin.Capitulos().Select(c =>
        {
            var p = t.Partidas.GetValueOrDefault(c.Id); var abierto = calcetin.Abierto(c, admin);
            string? ahora = null;
            if (abierto && p != null && p.F.Contains("empezado") && !p.F.Contains("fin"))
            {
                using var d = JsonDocument.Parse(calcetin.Texto(c));
                ahora = d.RootElement.GetProperty("objetivos").EnumerateArray().FirstOrDefault(o => !p.F.Contains(o.GetProperty("hecho").GetString()!)) is { ValueKind: JsonValueKind.Object } o ? o.GetProperty("titulo").GetString() : null;
            }
            return new Fila(c, abierto, abierto && c.Desde > Reloj.Hoy, t.Hechos.Contains(c.Id), ahora != null, t.Cajon.GetValueOrDefault(c.Id) ?? [], ahora);
        }).ToList();
        if (!Capitulos.Any(f => f.Abierto)) return Redirect("/Juegos");
        if (cap == null) return Page();
        if (Capitulos.FirstOrDefault(f => f.C.N == cap) is not { Abierto: true } fila) return Redirect("/Juegos/Calcetin");
        Cap = fila.C;
        var sig = Capitulos.FirstOrDefault(f => f.C.N == cap + 1);
        // El capítulo va tal cual; «<» escapado para que no cierre el script
        Datos = $"{{\"cap\":{calcetin.Texto(Cap)},\"partida\":{JsonSerializer.Serialize(t.Partidas.GetValueOrDefault(Cap.Id))},\"cajon\":{JsonSerializer.Serialize(t.Cajon.GetValueOrDefault(Cap.Id) ?? [])},\"hecho\":{(fila.Hecho ? "true" : "false")},\"pintas\":{JsonSerializer.Serialize(Calcetin.Pintas)},\"siguiente\":{JsonSerializer.Serialize(sig == null ? null : new { n = sig.C.N, abierto = sig.Abierto })}}}".Replace("<", "\\u003c");
        return Page();
    }

    public async Task<IActionResult> OnPostGuardarAsync(int cap, [FromBody] Calcetin.Partida? p)
    {
        if (!Calcetin.Puede(User) || p == null || calcetin.Capitulos().FirstOrDefault(c => c.N == cap) is not { } c || !calcetin.Abierto(c, User.EsAdmin())) return BadRequest();
        return await calcetin.Guardar(Yo, c, p) is { } g ? new JsonResult(new { ok = true, primera = g.Primera, dado = g.Dado }) : BadRequest();
    }
}
