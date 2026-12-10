using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>«🧠 ¿Te acuerdas…?»: el repaso de antes de los marrones de una quincena nueva (ver <see cref="MarronesRepaso"/>).
/// A los niños les abre la temporada al acertar 4 de 5; Javi y Raquel lo prueban cuando quieran sin que cuente.</summary>
public class RepasoModel(MR mr) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public string PreguntasJson { get; private set; } = "[]";
    public int? Bloque { get; private set; }

    async Task<List<MarronesRepaso.Pregunta>?> Preparar()
    {
        if (!await mr.Puede(User)) return null;
        var p = await mr.De(Yo);
        Bloque = mr.RepasoPendiente(User, p);
        if (Bloque == null && !MR.Explora(User)) return null;
        var hechos = mr.C.Todos.Where(m => p.Hechos.ContainsKey(m.Id)).ToList();
        if (hechos.Count < 2) hechos = mr.C.Todos.Take(4).ToList();   // Javi o Raquel sin marrones hechos: los primeros
        return MarronesRepaso.Generar(mr.C, hechos, Random.Shared);
    }

    public async Task<IActionResult> OnGet()
    {
        var pr = await Preparar();
        if (pr == null) return Redirect(await mr.Puede(User) ? "/Juegos/Marrones" : "/Juegos");
        PreguntasJson = MarronesContenido.JsonScript(pr);
        return Page();
    }

    /// <summary>Preguntas nuevas para otra ronda.</summary>
    public async Task<IActionResult> OnGetPreguntas()
    {
        var pr = await Preparar();
        return pr == null ? Forbid() : new JsonResult(pr);
    }

    public record Fin(int Ronda, int Aciertos);

    public async Task<IActionResult> OnPostFin([FromBody] Fin f)
    {
        if (!await mr.Puede(User)) return Forbid();
        var (superado, cocos) = await mr.Repaso(User, Yo, f.Ronda, f.Aciertos);
        return new JsonResult(new { superado, cocos });
    }
}
