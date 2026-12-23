using System.Security.Claims;
using System.Text.Json;
using Love.Pages.Adviento;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Criptofrases de la casa: mismo tablero que en el adviento (js/adviento.js). Resolver una da la tirada del día del dado.</summary>
public class CriptofrasesModel(ConfigService cfg, Marcas marcas, CriptofrasesCasa casa) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public CriptofrasesCasa.Item? Una { get; set; }
    public HashSet<string> Hechas { get; set; } = [];
    public IReadOnlyList<CriptofrasesCasa.Item> Todas => casa.Todas;
    public string DatosJson { get; set; } = "{}";

    class Progreso { public string? Estado { get; set; } public bool Resuelta { get; set; } }
    async Task<Progreso> Leer(string id)
    {
        var v = await cfg.Get(CriptofrasesCasa.Clave(Yo, id), "");
        try { return v == "" ? new() : JsonSerializer.Deserialize<Progreso>(v) ?? new(); } catch (JsonException) { return new(); }
    }
    Task Guardar(string id, Progreso p) => cfg.Set(CriptofrasesCasa.Clave(Yo, id), JsonSerializer.Serialize(p));
    CriptofrasesCasa.Item? Pedida(string? id) => CriptofrasesCasa.Puede(User) ? casa.Buscar(id) : null;

    public async Task<IActionResult> OnGet(string? id)
    {
        if (!CriptofrasesCasa.Puede(User)) return Redirect("/Juegos");
        Response.Headers.CacheControl = "no-store";
        ViewData["Tema"] = "navidad";
        if (id == null) { Hechas = await casa.Resueltas(cfg, Yo); return Page(); }
        Una = casa.Buscar(id);
        if (Una == null) return Redirect("/Juegos/Criptofrases");
        var p = await Leer(Una.Id);
        DatosJson = AdvientoService.Serializar(new
        {
            tipo = "Criptofrase", vista = Criptofrase.Vista(Una.Frase, Una.Semilla, Una.Pista), estado = p.Estado, resuelta = p.Resuelta,
            solucion = p.Resuelta ? Una.Frase : null,
        });
        return Page();
    }

    public async Task<IActionResult> OnPostEstado(string? id, [FromBody] PeticionJuego p)
    {
        var c = Pedida(id);
        if (c == null || p?.Estado is not { Length: <= 20000 }) return BadRequest();
        var pr = await Leer(c.Id);
        if (!pr.Resuelta) { pr.Estado = p.Estado; await Guardar(c.Id, pr); }
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostResolver(string? id, [FromBody] PeticionJuego p)
    {
        var c = Pedida(id);
        if (c == null || p == null) return BadRequest();
        if (!Criptofrase.Comprobar(c.Frase, c.Semilla, p.Asignacion ?? new())) return new JsonResult(new { ok = false, mensaje = "Aún no. Alguna letra no está en su sitio." });
        var pr = await Leer(c.Id);
        object? dado = null;
        if (!pr.Resuelta)
        {
            pr.Resuelta = true; if (p.Estado is { Length: <= 20000 }) pr.Estado = p.Estado;
            await Guardar(c.Id, pr);
            await marcas.Actividad(Yo);
            dado = await marcas.Tirar(Yo, "cripto", "Por descifrar una criptofrase");
            dado ??= await marcas.Constancia(Yo, "cripto");
        }
        return new JsonResult(new { ok = true, solucion = c.Frase, dado });
    }

    public IActionResult OnPostPista(string? id, [FromBody] PeticionJuego p)
    {
        var c = Pedida(id);
        if (c == null || p == null) return BadRequest();
        return new JsonResult(new { pista = Criptofrase.Pista(c.Frase, c.Semilla, p.Asignacion ?? new()) });
    }
}
