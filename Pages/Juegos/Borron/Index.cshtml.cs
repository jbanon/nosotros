using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.RazorPages;
using BO = Love.Services.Borron;

namespace Love.Pages.Juegos.Borron;

/// <summary>El Borrón: el juego (ver <see cref="BO"/>). El móvil pinta lo que le manda el servidor (js/borron.js).</summary>
public class IndexModel(BO bo, Love.Services.Marrones mr) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Salida => BO.NivelDe(Ninas.De(User));
    string Slug => Enum.TryParse<Love.Models.Rol>(User.FindFirstValue(ClaimTypes.Role), out var r) ? Love.Services.Marrones.SlugDe(r) ?? "" : "";
    string RutaRetrato => Path.Combine(mr.CarpetaCaras, Slug + ".jpg");
    public string DatosJson { get; private set; } = "{}";
    public bool Mayor => BO.Mayor(User);

    public override async Task OnPageHandlerExecutionAsync(PageHandlerExecutingContext ctx, PageHandlerExecutionDelegate next)
    {
        if (await bo.Puede(User)) await next();
        else ctx.Result = HttpMethods.IsGet(Request.Method) && !Request.Query.ContainsKey("handler") ? Redirect("/Juegos") : StatusCode(403);
    }

    public async Task OnGet()
    {
        var v = System.IO.File.Exists(RutaRetrato) ? System.IO.File.GetLastWriteTimeUtc(RutaRetrato).Ticks.ToString("x") : "0";
        DatosJson = MarronesContenido.JsonScript(new
        {
            retrato = $"/Juegos/Borron?handler=Retrato&v={v}", nombre = User.Identity!.Name, mayor = Mayor, salida = Salida,
            cara = mr.UrlCara(Slug),
            // Los demás retratos del museo: las caras de «¿Tú qué harías?»
            caras = mr.ConCara().Where(s => s != Slug).Select(mr.UrlCara),
            juego = bo.Vista(await bo.De(Yo)),
        });
    }

    /// <summary>Su caricatura. Solo la suya: no se puede pedir la de otro.</summary>
    public IActionResult OnGetRetrato()
    {
        if (!System.IO.File.Exists(RutaRetrato)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(RutaRetrato, "image/jpeg");
    }

    public record Peticion(string? Escena, string? Texto, string? Opcion, string? Nivel, string? Cap, bool Voz, int Id);

    public async Task<IActionResult> OnPostEmpezar([FromBody] Peticion p) =>
        new JsonResult(new { juego = await bo.Empezar(Yo, Salida, p.Cap ?? "c1", Mayor ? p.Nivel : null) });
    public async Task<IActionResult> OnPostSeguir([FromBody] Peticion p) =>
        new JsonResult(new { juego = await bo.Seguir(Yo, Salida, p.Escena ?? "", p.Opcion) });
    public async Task<IActionResult> OnPostEscribir([FromBody] Peticion p) =>
        new JsonResult(await bo.Escribir(Yo, p.Escena ?? "", p.Texto ?? "", p.Voz));
    public async Task<IActionResult> OnPostSinVoz([FromBody] Peticion p) =>
        new JsonResult(new { juego = await bo.SinVoz(Yo, p.Escena ?? "") });
    public async Task<IActionResult> OnPostLibre([FromBody] Peticion p) =>
        new JsonResult(await bo.Libre(Yo, p.Escena ?? "", p.Texto ?? ""));
    public async Task<IActionResult> OnGetLectura(string escena) =>
        new JsonResult(await bo.Lectura(Yo, escena));
    public async Task<IActionResult> OnPostPieza([FromBody] Peticion p) =>
        new JsonResult(new { ok = await bo.Pieza(Yo, p.Id) });
}
