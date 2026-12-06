using System.Security.Claims;
using System.Text.Json;
using Love.Data;
using Love.Models;
using Love.Pages.Adviento;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Juegos;

/// <summary>
/// Murdokus para los niños: los casos del calendario de adviento que Raquel ya ha resuelto (casillas Murdoku con
/// ResueltaEl). Cada uno juega con su propio progreso (Config["murdoku:{u}:{año}-{día}"]), sin tocar el calendario de
/// Raquel. Mismo tablero que en el adviento (js/adviento.js, que llama a Estado, Resolver y Pista de esta página).
/// Resolver uno da la tirada del día del dado de la BriskaFama («murdoku»).
/// </summary>
public class MurdokuModel(AppDb db, AdvientoService adv, ConfigService cfg, Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public static bool Puede(ClaimsPrincipal u) => u.EsNina() || u.EsAdmin();

    public record Caso(int Dia, string Titulo, bool Mio);
    public List<Caso> Casos { get; set; } = new();
    public AdvientoCasilla? Casilla { get; set; }
    public string DatosJson { get; set; } = "{}";

    class Progreso { public string? Estado { get; set; } public bool Resuelta { get; set; } }
    string Clave(AdvientoCasilla c) => $"murdoku:{Yo}:{c.Anio}-{c.Dia}";
    async Task<Progreso> Leer(AdvientoCasilla c)
    {
        var v = await cfg.Get(Clave(c));
        try { return v == "" ? new() : JsonSerializer.Deserialize<Progreso>(v) ?? new(); } catch { return new(); }
    }
    Task Guardar(AdvientoCasilla c, Progreso p) => cfg.Set(Clave(c), JsonSerializer.Serialize(p));

    /// <summary>Los murdokus de este adviento que Raquel ya ha resuelto.</summary>
    public static Task<List<AdvientoCasilla>> Disponibles(AppDb db)
    {
        var anio = AdvientoService.AnioDe(Reloj.Hoy);
        return db.Adviento.Where(c => c.Anio == anio && c.Tipo == TipoCasilla.Murdoku && c.ResueltaEl != null).OrderBy(c => c.Dia).ToListAsync();
    }

    Task<AdvientoCasilla?> Buscar(int dia)
    {
        var anio = AdvientoService.AnioDe(Reloj.Hoy);
        return db.Adviento.FirstOrDefaultAsync(c => c.Anio == anio && c.Dia == dia && c.Tipo == TipoCasilla.Murdoku && c.ResueltaEl != null);
    }

    public async Task<IActionResult> OnGet(int? dia)
    {
        if (!Puede(User)) return Redirect("/Juegos");
        ViewData["Tema"] = "navidad";
        if (dia == null)
        {
            foreach (var c in await Disponibles(db)) Casos.Add(new(c.Dia, c.Titulo, (await Leer(c)).Resuelta));
            return Page();
        }
        Casilla = await Buscar(dia.Value);
        if (Casilla == null) return Redirect("/Juegos/Murdoku");
        var p = await Leer(Casilla);
        DatosJson = AdvientoService.Serializar(new
        {
            tipo = "Murdoku", vista = adv.VistaMurdoku(Casilla), estado = p.Estado, resuelta = p.Resuelta,
            solucion = p.Resuelta ? new { eleccion = AdvientoService.Json(Casilla)["solucion"], explicacion = adv.ExplicacionMurdoku(Casilla) } : null,
        });
        return Page();
    }

    public async Task<IActionResult> OnPostEstado(int dia, [FromBody] PeticionJuego p)
    {
        var c = Puede(User) ? await Buscar(dia) : null;
        if (c == null || p?.Estado is not { Length: <= 20000 }) return BadRequest();
        var pr = await Leer(c);
        if (pr.Resuelta) return new JsonResult(new { ok = true });
        pr.Estado = p.Estado; await Guardar(c, pr);
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostResolver(int dia, [FromBody] PeticionJuego p)
    {
        var c = Puede(User) ? await Buscar(dia) : null;
        if (c == null || p == null) return BadRequest();
        if (!adv.ComprobarMurdoku(c, p.Eleccion ?? [])) return new JsonResult(new { ok = false, mensaje = "Mmm, no. Alguien tiene coartada. Revisa las pistas." });
        var pr = await Leer(c);
        object? dado = null;
        if (!pr.Resuelta)
        {
            pr.Resuelta = true; if (p.Estado is { Length: <= 20000 }) pr.Estado = p.Estado;
            await Guardar(c, pr);
            await marcas.Actividad(Yo);
            dado = await marcas.Tirar(Yo, "murdoku", "Por resolver un murdoku");
        }
        return new JsonResult(new { ok = true, solucion = new { eleccion = AdvientoService.Json(c)["solucion"], explicacion = adv.ExplicacionMurdoku(c) }, dado });
    }

    public async Task<IActionResult> OnPostPista(int dia, [FromBody] PeticionJuego p)
    {
        var c = Puede(User) ? await Buscar(dia) : null;
        if (c == null || p == null) return BadRequest();
        return new JsonResult(new { pista = adv.PistaMurdoku(c, p.Eleccion ?? []) });
    }
}
