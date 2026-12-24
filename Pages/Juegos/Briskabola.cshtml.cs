using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Briskabola: elegir pantalla, jugar (js/bumpy/) y, solo para Javi, el editor de pantallas (?editor=1). Ver Services/Briskabola.cs.</summary>
public class BriskabolaModel(Briskabola bb) : PageModel
{
    public List<Briskabola.Mundo> Mundos { get; private set; } = [];
    public Dictionary<string, Briskabola.Pasada> Progreso { get; private set; } = [];
    public string Version => bb.Version;
    public bool Editor { get; private set; }
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync(int editor = 0)
    {
        Mundos = bb.Mundos();
        Progreso = await bb.Progreso(Yo);
        Editor = User.EsAdmin() && editor == 1;
    }
    public bool Abierta(string id) => bb.Abierta(id, Progreso, User.EsAdmin());
    public static string Tiempo(int ms) => $"{ms / 60000}:{ms / 1000 % 60:00}";

    /// <summary>Los niveles de un mundo (solo con sesión). La dirección lleva la versión: se puede guardar en el móvil.</summary>
    public IActionResult OnGetMundo(int n)
    {
        if (bb.Ruta(n) is not { } ruta) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(ruta, "application/json");
    }

    public record PasadaDto(string? Id, int Ms, int Botes);
    public async Task<IActionResult> OnPostSuperada([FromBody] PasadaDto? d)
    {
        if (d?.Id == null) return BadRequest();
        var r = await bb.Superar(Yo, User.EsAdmin(), d.Id, d.Ms, d.Botes);
        return r == null ? BadRequest() : new JsonResult(r);
    }
}
