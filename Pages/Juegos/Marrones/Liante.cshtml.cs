using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Charla con el Liante 🥸 al final de un marrón (ver <see cref="MarronesLiante"/>). El móvil pregunta cada
/// segundo mientras el Liante «piensa».</summary>
public class LianteModel(MR mr, MarronesLiante liante) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Slug => Enum.TryParse<Love.Models.Rol>(User.FindFirstValue(ClaimTypes.Role), out var r) ? MR.SlugDe(r) ?? "" : "";
    public MarronesContenido.Marron M { get; private set; } = null!;
    public string DatosJson { get; private set; } = "{}";

    async Task<MarronesContenido.Marron?> Cargar(string? id)
    {
        if (!await mr.Puede(User)) return null;
        var m = mr.C.Buscar(id);
        if (m == null) return null;
        var p = await mr.De(Yo);
        // El Liante sale al acabar el marrón (Javi y Raquel, cuando quieran)
        return MR.Explora(User) || p.Hechos.ContainsKey(m.Id) ? m : null;
    }

    /// <summary>Lo que ve el jugador de una charla (sin la nota para los jueces ni la alerta).</summary>
    public static object? Vista(MarronesLiante.Charla? c) => c == null ? null : new
    {
        n = c.N, mensajes = c.Mensajes.Select(x => new { quien = x.Quien, t = x.T }), pensando = c.Pensando, fin = c.Fin,
        estado = c.Fin ? c.Estado : "sigue", cocos = c.Cocos, error = c.Error, respuestas = c.Respuestas, max = MarronesLiante.MaxRespuestas,
        alerta = c.Alerta,
    };

    async Task<object> Datos(MarronesContenido.Marron m)
    {
        var charlas = await liante.De(Yo, m.Id);
        var actual = charlas.Where(c => !c.Fin).OrderByDescending(c => c.N).FirstOrDefault();
        var p = await mr.De(Yo);
        return new
        {
            id = m.Id, apertura = MarronesLiante.Apertura(m), charla = Vista(actual),
            quedanHoy = Math.Max(0, MarronesLiante.MaxCharlasDia - await liante.HoyDe(Yo)),
            mejor = p.LianteCocos.TryGetValue(m.Id, out var mj) ? mj : (int?)null,
            hechas = charlas.Count(c => c.Fin),
        };
    }

    public async Task<IActionResult> OnGet(string id)
    {
        var m = await Cargar(id);
        if (m == null) return Redirect(await mr.Puede(User) ? "/Juegos/Marrones" : "/Juegos");
        M = m;
        DatosJson = MarronesContenido.JsonScript(await Datos(m));
        return Page();
    }

    public record Texto(string? T);

    public async Task<IActionResult> OnPostDecir(string id, [FromBody] Texto t)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        var (c, motivo) = await liante.Decir(Yo, Slug, m, t.T ?? "");
        return new JsonResult(new { charla = Vista(c), motivo, quedanHoy = Math.Max(0, MarronesLiante.MaxCharlasDia - await liante.HoyDe(Yo)) });
    }

    public async Task<IActionResult> OnGetEstado(string id, int n)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        return new JsonResult(new { charla = Vista(await liante.Una(Yo, m.Id, n)) });
    }

    public async Task<IActionResult> OnPostReintentar(string id, int n)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        return new JsonResult(new { charla = Vista(await liante.Reintentar(Yo, m.Id, n)) });
    }
}
