using System.Security.Claims;
using System.Text.Json;
using Love.Models;
using Love.Pages.Adviento;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>
/// La prueba del olfato de un país (la página es la de China): sus casos de detectives (los de la colección del país, «china», de Seed/murdokus-casa.json, comprobados con
/// tools/murdokus). Mismo tablero y mismo progreso que los murdokus de Juegos (js/adviento.js, Config «murdoku:{u}:casa-{id}»),
/// con la estética de China. Cada caso resuelto abre el siguiente; los cinco → prueba superada y Briska de la Ópera.
/// </summary>
public class MurdokusModel(MurdokusCasa casa, AdvientoService adv, ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas) : PageModel
{
    public const string Apartado = "murdokus";
    /// <summary>El país de la página. Las de otros países heredan de este modelo y lo cambian.</summary>
    public virtual MundoBriska.Pais Pais => MundoBriska.China;
    string Premio => Pais.Prueba(Apartado).Premio!;
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public record Fila(MurdokusCasa.Caso Caso, bool Hecho, bool Abierto);
    public List<Fila> Lista { get; private set; } = [];
    public MurdokusCasa.Caso? Caso { get; private set; }
    public int Numero { get; private set; }
    public string DatosJson { get; private set; } = "{}";
    public (Briskas.Briska B, string? Img, bool Mia) Opera { get; private set; }
    public bool Superada => Lista.Count > 0 && Lista.All(f => f.Hecho);

    class Progreso { public string? Estado { get; set; } public bool Resuelta { get; set; } }
    static string Clave(int u, MurdokusCasa.Caso c) => $"murdoku:{u}:casa-{c.Id}";
    async Task<Progreso> Leer(MurdokusCasa.Caso c)
    {
        var v = await cfg.Get(Clave(Yo, c));
        try { return v == "" ? new() : JsonSerializer.Deserialize<Progreso>(v) ?? new(); } catch (JsonException) { return new(); }
    }

    /// <summary>Los casos en el orden en que se abren (de fácil a difícil), con lo que lleva cada uno. Javi los tiene todos abiertos.</summary>
    async Task<List<Fila>> Escalera()
    {
        var l = new List<Fila>(); var abierto = true;
        foreach (var k in Juegos.MurdokuModel.Escalera(casa, Pais.Id))
        {
            var hecho = (await Leer(k)).Resuelta;
            l.Add(new(k, hecho, abierto || User.EsAdmin()));
            if (!hecho) abierto = false;
        }
        return l;
    }

    async Task<MurdokusCasa.Caso?> Abierto(string? id) => (await Escalera()).FirstOrDefault(f => f.Caso.Id == id && f.Abierto)?.Caso;

    public async Task<IActionResult> OnGetAsync(string? id)
    {
        Response.Headers.CacheControl = "no-store";   // el progreso y la solución de cada uno no se quedan en el navegador
        Lista = await Escalera();
        var b = Pais.Briska(Premio);
        if (Superada) await Premiar();   // por si resolvió el último antes de que existiera el premio
        Opera = (b, briskas.Imagen(b), (await briskas.Desbloqueadas(Yo)).Contains(b.Id));
        if (id == null) return Page();
        var i = Lista.FindIndex(f => f.Caso.Id == id && f.Abierto);
        if (i < 0) return Redirect(Pais.Prueba(Apartado).Url!);
        Caso = Lista[i].Caso; Numero = i + 1;
        var p = await Leer(Caso); var casilla = Caso.Casilla;
        DatosJson = AdvientoService.Serializar(new
        {
            tipo = "Murdoku", vista = adv.VistaMurdoku(casilla), estado = p.Estado, resuelta = p.Resuelta,
            solucion = p.Resuelta ? new { eleccion = AdvientoService.Json(casilla)["solucion"], explicacion = adv.ExplicacionMurdoku(casilla) } : null,
        });
        return Page();
    }

    /// <summary>Los cinco resueltos: la prueba queda superada y llega la Briska de la Ópera. Devuelve la Briska si es nueva.</summary>
    async Task<object?> Premiar()
    {
        await mundo.Marcar(Yo, Pais.Marca(Apartado));
        if (!await briskas.Desbloquear(Yo, Premio)) return null;
        var b = Pais.Briska(Premio);
        await marcas.Anunciar(Yo, "briska:" + Premio, 0);
        return new { nombre = b.Nombre, frase = b.Frase, img = briskas.Imagen(b) };
    }

    public async Task<IActionResult> OnPostEstadoAsync(string? id, [FromBody] PeticionJuego? p)
    {
        if (await Abierto(id) is not { } c || p?.Estado is not { Length: <= 20000 }) return BadRequest();
        var pr = await Leer(c);
        if (!pr.Resuelta) { pr.Estado = p.Estado; await cfg.Set(Clave(Yo, c), JsonSerializer.Serialize(pr)); }
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostResolverAsync(string? id, [FromBody] PeticionJuego? p)
    {
        if (await Abierto(id) is not { } c || p == null) return BadRequest();
        var casilla = c.Casilla;
        if (!adv.ComprobarMurdoku(casilla, p.Eleccion ?? [])) return new JsonResult(new { ok = false, mensaje = $"Mmm, no. {Pais.Maestro} dice que alguien tiene coartada. Revisa las pistas." });
        var pr = await Leer(c);
        object? dado = null, briska = null; var superada = false;
        if (!pr.Resuelta)
        {
            pr.Resuelta = true; if (p.Estado is { Length: <= 20000 }) pr.Estado = p.Estado;
            await cfg.Set(Clave(Yo, c), JsonSerializer.Serialize(pr));
            await marcas.Actividad(Yo);
            superada = (await Escalera()).All(f => f.Hecho);
            if (superada) briska = await Premiar();
            dado = await marcas.Tirar(Yo, "murdoku", $"Por resolver un caso en {Pais.Nombre}");
            dado ??= await marcas.Constancia(Yo, "murdoku");
        }
        return new JsonResult(new { ok = true, solucion = new { eleccion = AdvientoService.Json(casilla)["solucion"], explicacion = adv.ExplicacionMurdoku(casilla) }, dado, superada, briska });
    }

    public async Task<IActionResult> OnPostPistaAsync(string? id, [FromBody] PeticionJuego? p)
    {
        if (await Abierto(id) is not { } c || p == null) return BadRequest();
        return new JsonResult(new { pista = adv.PistaMurdoku(c.Casilla, p.Eleccion ?? []) });
    }
}
