using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Los jueces (Javi y Raquel): papeles y escritos por juzgar, premios por canjear y las charlas del Liante.</summary>
public class JuecesModel(MR mr, MarronesLiante liante, MarronesEntregas entregas, MarronesPremios premios, MarronesJuezIA ia) : PageModel
{
    public MarronesContenido C => mr.C;
    public List<MarronesLiante.Charla> Charlas { get; private set; } = [];
    public List<MarronesEntregas.Entrega> Pendientes { get; private set; } = [];
    public List<MarronesEntregas.Entrega> Juzgadas { get; private set; } = [];
    public List<MarronesEntregas.Entrega> EnPapelera { get; private set; } = [];
    public List<MarronesPremios.Conseguido> Premios { get; private set; } = [];
    /// <summary>Opiniones de la IA ya pedidas, por entrega (clave u:m:tipo).</summary>
    public Dictionary<string, MarronesJuezIA.Opinion> Opiniones { get; } = [];
    public string Juez => User.EsAdmin() ? "javi" : "raquel";

    public async Task<IActionResult> OnGet()
    {
        if (!MR.Explora(User)) return Redirect("/Juegos/Marrones");
        Charlas = (await liante.Todas()).OrderByDescending(c => c.Alerta && !c.AlertaVista).ThenByDescending(c => c.Inicio).ToList();
        Premios = await premios.Conseguidos();
        var todas = await entregas.Todas();
        Pendientes = todas.Where(e => e.Viva && e.Q != Juez && !e.Votos.ContainsKey(Juez)).OrderBy(e => e.F).ToList();
        foreach (var e in todas.Where(e => e.Viva)) if (await ia.Guardada(e) is { } o) Opiniones[$"{e.U}:{e.M}:{e.Tipo}"] = o;
        EnPapelera = todas.Where(e => !e.Viva && e.Tirada != null).OrderByDescending(e => e.Tirada!.F).ToList();
        Juzgadas = todas.Where(e => e.Viva && e.Votos.ContainsKey(Juez)).OrderByDescending(e => e.Votos[Juez].F).ToList();
        return Page();
    }

    /// <summary>Javi marca un premio como canjeado (o lo desmarca si se equivocó).</summary>
    public async Task<IActionResult> OnPostCanjear(int u, string q, bool si)
    {
        if (!User.EsAdmin()) return Forbid();
        await premios.Canjear(u, q, si);
        return Redirect("/Juegos/Marrones/Jueces#premios");
    }

    /// <summary>A la papelera: el niño lo repite (sin castigo). Basta con un juez; el comentario es obligatorio.</summary>
    public async Task<IActionResult> OnPostPapelera(int u, string m, string tipo, string? c)
    {
        if (!MR.Explora(User)) return Forbid();
        await entregas.Papelera(u, m, tipo, Juez, c ?? "");
        return Redirect("/Juegos/Marrones/Jueces#por-juzgar");
    }

    public record PideOpinion(int U, string M, string Tipo, bool Otra);

    /// <summary>«🤖 Pedir opinión a la IA»: propone, no vota. Lo que devuelve solo lo ven los jueces.</summary>
    public async Task<IActionResult> OnPostOpinion([FromBody] PideOpinion p, CancellationToken ct)
    {
        if (!MR.Explora(User)) return Forbid();
        var (o, error) = await ia.Pedir(p.U, p.M, p.Tipo, Juez, p.Otra, ct);
        return new JsonResult(new { opinion = o == null ? null : Vista(o), error, quedan = await ia.QuedanHoy(Juez) });
    }

    public static object Vista(MarronesJuezIA.Opinion o) => new { r = o.R, ms = o.Ms, quien = Nombre(o.Juez) };

    public async Task<IActionResult> OnPostVotar(int u, string m, string tipo, int e, string? c)
    {
        if (!MR.Explora(User)) return Forbid();
        await entregas.Votar(u, m, tipo, Juez, e, c);
        return Redirect("/Juegos/Marrones/Jueces#por-juzgar");
    }

    public async Task<IActionResult> OnPostVista(int u, string m, int n)
    {
        if (!MR.Explora(User)) return Forbid();
        await liante.MarcarVista(u, m, n);
        return Redirect($"/Juegos/Marrones/Jueces#charla-{u}-{m}-{n}");
    }

    public (string titulo, string consigna, Dictionary<string, string> rubrica) Pedido(MarronesEntregas.Entrega e) => MarronesEntregas.Pedido(C.Buscar(e.M), e.Tipo);

    public static string Nombre(string slug) => MR.Gente.FirstOrDefault(g => g.Slug == slug)?.Nombre ?? slug;
}
