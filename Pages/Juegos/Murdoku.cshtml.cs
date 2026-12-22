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
/// Murdokus en Juegos, con dos fuentes:
///  - «Casos de la casa» (/Juegos/Murdoku/casa/{id}): los de Seed/murdokus-casa.json, para toda la familia menos los invitados.
///  - Los del calendario de adviento que Raquel ya ha resuelto (/Juegos/Murdoku/{dia}), solo para los niños y Javi.
/// Cada uno juega con su propio progreso (Config["murdoku:{u}:{año}-{día}"] o "murdoku:{u}:casa-{id}"), sin tocar el
/// calendario de Raquel. Mismo tablero que en el adviento (js/adviento.js, que llama a Estado, Resolver y Pista de esta
/// página). Resolver uno da la tirada del día del dado de la BriskaFama («murdoku»).
/// </summary>
public class MurdokuModel(AppDb db, AdvientoService adv, ConfigService cfg, Marcas marcas, MurdokusCasa casa) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    /// <summary>Los murdokus del adviento de Raquel: niños y Javi.</summary>
    public static bool Puede(ClaimsPrincipal u) => u.EsNina() || u.EsAdmin();
    /// <summary>Los casos de la casa: toda la familia, invitados no.</summary>
    public static bool PuedeCasa(ClaimsPrincipal u) => MurdokusCasa.Puede(u);

    public record Caso(int Dia, string Titulo, bool Mio, bool Abierto);
    public record CasoCasa(string Id, string Titulo, string Dificultad, string[] Protagonistas, bool Mio, bool Abierto, string Coleccion);
    public List<Caso> Casos { get; set; } = new();
    public List<CasoCasa> CasosCasa { get; set; } = new();
    public AdvientoCasilla? Casilla { get; set; }
    public MurdokusCasa.Caso? Casa { get; set; }
    public string DatosJson { get; set; } = "{}";

    class Progreso { public string? Estado { get; set; } public bool Resuelta { get; set; } }
    async Task<Progreso> Leer(string clave)
    {
        var v = await cfg.Get(clave);
        try { return v == "" ? new() : JsonSerializer.Deserialize<Progreso>(v) ?? new(); } catch { return new(); }
    }
    Task Guardar(string clave, Progreso p) => cfg.Set(clave, JsonSerializer.Serialize(p));

    /// <summary>Los casos de una colección («casa» o «cine») en el orden en que se van abriendo: de fácil a difícil (y, dentro de cada
    /// dificultad, como están en el JSON). Cada colección es una escalera aparte.</summary>
    public static IEnumerable<MurdokusCasa.Caso> Escalera(MurdokusCasa casa, string coleccion) =>
        casa.Casos.Where(k => k.Coleccion == coleccion).OrderBy(k => k.Dificultad == "fácil" ? 0 : k.Dificultad == "media" ? 1 : 2);

    /// <summary>Cada uno va abriendo sus murdokus según los resuelve: está abierto el primero y cada uno cuando se han resuelto todos los anteriores.
    /// Javi (admin) los tiene todos abiertos, para poder revisarlos.</summary>
    bool SinCandado => User.EsAdmin();
    string ClaveAdviento(AdvientoCasilla c) => $"murdoku:{Yo}:{c.Anio}-{c.Dia}";
    string ClaveCasa(MurdokusCasa.Caso c) => $"murdoku:{Yo}:casa-{c.Id}";

    /// <summary>Los murdokus de este adviento que Raquel ya ha resuelto.</summary>
    public static Task<List<AdvientoCasilla>> Disponibles(AppDb db)
    {
        var anio = AdvientoService.AnioDe(Reloj.Hoy);
        return db.Adviento.Where(c => c.Anio == anio && c.Tipo == TipoCasilla.Murdoku && c.ResueltaEl != null).OrderBy(c => c.Dia).ToListAsync();
    }

    Task<AdvientoCasilla?> BuscarAdviento(int dia)
    {
        var anio = AdvientoService.AnioDe(Reloj.Hoy);
        return db.Adviento.FirstOrDefaultAsync(c => c.Anio == anio && c.Dia == dia && c.Tipo == TipoCasilla.Murdoku && c.ResueltaEl != null);
    }

    /// <summary>El caso pedido (por id de la casa o por día del adviento), si quien pregunta puede jugarlo, con su clave de progreso.</summary>
    async Task<(AdvientoCasilla? casilla, string clave)> Resolver(int? dia, string? id)
    {
        if (id != null)
        {
            var k = casa.Buscar(id) is { } b && b.Ve(User) ? b : null;
            if (k != null && !SinCandado)
                foreach (var x in Escalera(casa, k.Coleccion)) { if (x.Id == k.Id) break; if (!(await Leer(ClaveCasa(x))).Resuelta) { k = null; break; } }
            return k == null ? (null, "") : (k.Casilla, ClaveCasa(k));
        }
        if (dia != null)
        {
            var c = Puede(User) ? await BuscarAdviento(dia.Value) : null;
            if (c != null && !SinCandado)
                foreach (var x in await Disponibles(db)) { if (x.Dia == c.Dia) break; if (!(await Leer(ClaveAdviento(x))).Resuelta) { c = null; break; } }
            return c == null ? (null, "") : (c, ClaveAdviento(c));
        }
        return (null, "");
    }

    public async Task<IActionResult> OnGet(int? dia, string? id)
    {
        if (!Puede(User) && !PuedeCasa(User)) return Redirect("/Juegos");
        Response.Headers.CacheControl = "no-store";   // lo de cada uno (progreso y solución) no se guarda en el navegador: en un móvil compartido no lo ve otro
        ViewData["Tema"] = "navidad";
        if (dia == null && id == null)
        {
            if (PuedeCasa(User))
            {
                foreach (var col in new[] { "bournemouth", "casa", "raquel", "cine" })
                {
                    var abierto = true;
                    foreach (var k in Escalera(casa, col).Where(k => k.Ve(User)))
                    {
                        var hecho = (await Leer(ClaveCasa(k))).Resuelta;
                        CasosCasa.Add(new(k.Id, k.Titulo, k.Dificultad, k.Protagonistas, hecho, abierto || SinCandado, col));
                        if (!hecho) abierto = false;
                    }
                }
            }
            if (Puede(User))
            {
                var abierto = true;
                foreach (var c in await Disponibles(db))
                {
                    var hecho = (await Leer(ClaveAdviento(c))).Resuelta;
                    Casos.Add(new(c.Dia, c.Titulo, hecho, abierto || SinCandado));
                    if (!hecho) abierto = false;
                }
            }
            return Page();
        }
        var (casilla, clave) = await Resolver(dia, id);
        if (casilla == null) return Redirect("/Juegos/Murdoku");
        Casilla = casilla; Casa = id != null ? casa.Buscar(id) : null;
        var p = await Leer(clave);
        DatosJson = AdvientoService.Serializar(new
        {
            tipo = "Murdoku", vista = adv.VistaMurdoku(casilla), estado = p.Estado, resuelta = p.Resuelta,
            solucion = p.Resuelta ? new { eleccion = AdvientoService.Json(casilla)["solucion"], explicacion = adv.ExplicacionMurdoku(casilla) } : null,
        });
        return Page();
    }

    /// <summary>Foto de un caso de la casa («fotos» en el JSON, en Seed/murdokus-img): solo a quien puede jugar ese caso.</summary>
    public async Task<IActionResult> OnGetFoto(string? id, int n)
    {
        var (c, _) = id == null ? (null, "") : await Resolver(null, id);
        var fotos = c == null ? null : casa.Buscar(id)?.Fotos;
        if (fotos == null || n < 0 || n >= fotos.Length || casa.RutaFoto(fotos[n]) is not { } ruta) return NotFound();
        Response.Headers.CacheControl = "private, max-age=86400";
        return PhysicalFile(ruta, "image/jpeg");
    }

    public async Task<IActionResult> OnPostEstado(int? dia, string? id, [FromBody] PeticionJuego p)
    {
        var (c, clave) = await Resolver(dia, id);
        if (c == null || p?.Estado is not { Length: <= 20000 }) return BadRequest();
        var pr = await Leer(clave);
        if (pr.Resuelta) return new JsonResult(new { ok = true });
        pr.Estado = p.Estado; await Guardar(clave, pr);
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostResolver(int? dia, string? id, [FromBody] PeticionJuego p)
    {
        var (c, clave) = await Resolver(dia, id);
        if (c == null || p == null) return BadRequest();
        if (!adv.ComprobarMurdoku(c, p.Eleccion ?? [])) return new JsonResult(new { ok = false, mensaje = "Mmm, no. Alguien tiene coartada. Revisa las pistas." });
        var pr = await Leer(clave);
        object? dado = null;
        if (!pr.Resuelta)
        {
            pr.Resuelta = true; if (p.Estado is { Length: <= 20000 }) pr.Estado = p.Estado;
            await Guardar(clave, pr);
            await marcas.Actividad(Yo);
            dado = await marcas.Tirar(Yo, "murdoku", id != null ? "Por resolver un caso de la casa" : "Por resolver un murdoku");
            dado ??= await marcas.Constancia(Yo, "murdoku");
        }
        return new JsonResult(new { ok = true, solucion = new { eleccion = AdvientoService.Json(c)["solucion"], explicacion = adv.ExplicacionMurdoku(c) }, dado });
    }

    public async Task<IActionResult> OnPostPista(int? dia, string? id, [FromBody] PeticionJuego p)
    {
        var (c, _) = await Resolver(dia, id);
        if (c == null || p == null) return BadRequest();
        return new JsonResult(new { pista = adv.PistaMurdoku(c, p.Eleccion ?? []) });
    }
}
