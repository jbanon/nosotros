using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Los jueces (Javi y Raquel): papeles y escritos por juzgar, premios por canjear y las charlas del Liante.</summary>
public class JuecesModel(MR mr, MarronesLiante liante) : PageModel
{
    public MarronesContenido C => mr.C;
    public List<MarronesLiante.Charla> Charlas { get; private set; } = [];

    public async Task<IActionResult> OnGet()
    {
        if (!MR.Explora(User)) return Redirect("/Juegos/Marrones");
        Charlas = (await liante.Todas()).OrderByDescending(c => c.Alerta && !c.AlertaVista).ThenByDescending(c => c.Inicio).ToList();
        return Page();
    }

    public async Task<IActionResult> OnPostVista(int u, string m, int n)
    {
        if (!MR.Explora(User)) return Forbid();
        await liante.MarcarVista(u, m, n);
        return Redirect($"/Juegos/Marrones/Jueces#charla-{u}-{m}-{n}");
    }

    public static string Nombre(string slug) => MR.Gente.FirstOrDefault(g => g.Slug == slug)?.Nombre ?? slug;
}
