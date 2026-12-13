using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.RazorPages;
using BO = Love.Services.Borron;

namespace Love.Pages.Juegos.Borron;

/// <summary>Qué se le resiste a cada uno en El Borrón. Solo Javi y Raquel.</summary>
public class ResisteModel(BO bo, BorronLector lector) : PageModel
{
    public List<BO.Resumen> Gente { get; private set; } = [];
    public List<BorronLector.Alerta> Alertas { get; private set; } = [];
    public bool Abierto { get; private set; }
    public BorronContenido C => bo.C;

    public override async Task OnPageHandlerExecutionAsync(PageHandlerExecutingContext ctx, PageHandlerExecutionDelegate next)
    {
        if (BO.Mayor(User)) await next();
        else ctx.Result = HttpMethods.IsGet(Request.Method) ? Redirect("/Juegos") : StatusCode(403);
    }

    public async Task OnGet()
    {
        Gente = await bo.DeTodos();
        Alertas = await lector.Alertas();
        Abierto = await bo.Abierto();
    }

    public async Task<IActionResult> OnPostAbrir(bool si)
    {
        if (!User.EsAdmin()) return StatusCode(403);
        await bo.Abrir(si);
        return RedirectToPage();
    }

    public async Task<IActionResult> OnPostVista(string clave)
    {
        await lector.Vista(clave ?? "");
        return RedirectToPage();
    }
}
