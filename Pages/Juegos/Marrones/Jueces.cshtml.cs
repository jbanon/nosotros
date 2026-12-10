using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Los jueces (Javi y Raquel): papeles y escritos por juzgar, premios por canjear y las charlas del Liante.</summary>
public class JuecesModel(MR mr, MarronesLiante liante, MarronesEntregas entregas, MarronesPremios premios) : PageModel
{
    public MarronesContenido C => mr.C;
    public List<MarronesLiante.Charla> Charlas { get; private set; } = [];
    public List<MarronesEntregas.Entrega> Pendientes { get; private set; } = [];
    public List<MarronesEntregas.Entrega> Juzgadas { get; private set; } = [];
    public List<MarronesEntregas.Entrega> EnPapelera { get; private set; } = [];
    public List<MarronesPremios.Conseguido> Premios { get; private set; } = [];
    public string Juez => User.EsAdmin() ? "javi" : "raquel";

    public async Task<IActionResult> OnGet()
    {
        if (!MR.Explora(User)) return Redirect("/Juegos/Marrones");
        Charlas = (await liante.Todas()).OrderByDescending(c => c.Alerta && !c.AlertaVista).ThenByDescending(c => c.Inicio).ToList();
        Premios = await premios.Conseguidos();
        var todas = await entregas.Todas();
        Pendientes = todas.Where(e => e.Viva && e.Q != Juez && !e.Votos.ContainsKey(Juez)).OrderBy(e => e.F).ToList();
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

    /// <summary>Qué se pedía y con qué mirarlo.</summary>
    public (string titulo, string consigna, Dictionary<string, string> rubrica) Pedido(MarronesEntregas.Entrega e)
    {
        var m = C.Buscar(e.M);
        if (e.Tipo == "papel")
            return ("📝 Misión de papel", m?.Json["papel"]?.GetValue<string>() ?? "",
                new() { ["1"] = "Lo ha hecho y se entiende.", ["2"] = "Bien hecho: se nota que ha pensado.", ["3"] = "Lo ha currado de verdad: ingenio, detalle o una idea propia que sorprende." });
        var lj = m?.Json["lia_jueces"];
        return ("✍️ Lía a los jueces", lj?["consigna"]?.GetValue<string>() ?? "",
            new() { ["1"] = lj?["rubrica"]?["1"]?.GetValue<string>() ?? "", ["2"] = lj?["rubrica"]?["2"]?.GetValue<string>() ?? "", ["3"] = lj?["rubrica"]?["3"]?.GetValue<string>() ?? "" });
    }

    public static string Nombre(string slug) => MR.Gente.FirstOrDefault(g => g.Slug == slug)?.Nombre ?? slug;
}
