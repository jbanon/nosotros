using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Problemas de ajedrez (ver <see cref="Services.Ajedrez"/> y js/ajedrez.js). Cada uno guarda los que ha resuelto en Config["ajedrez:{usuario}"].</summary>
public class AjedrezModel(Services.Ajedrez aj, ConfigService cfg, Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public HashSet<string> Resueltos { get; set; } = new();
    public Services.Ajedrez.Problema? Problema { get; set; }
    public Services.Ajedrez.Problema? Siguiente { get; set; }
    public string DatosJson { get; set; } = "{}";
    public Services.Ajedrez Datos => aj;

    async Task<HashSet<string>> Leer()
    {
        var v = await cfg.Get($"ajedrez:{Yo}");
        try { return v == "" ? new() : JsonSerializer.Deserialize<HashSet<string>>(v) ?? new(); } catch { return new(); }
    }

    public async Task<IActionResult> OnGet(string? id)
    {
        Resueltos = await Leer();
        if (id == null) return Page();
        Problema = aj.Buscar(id);
        if (Problema == null) return Redirect("/Juegos/Ajedrez");
        Siguiente = aj.Siguiente(Resueltos.Append(Problema.Id).ToHashSet(), Problema.Id);
        DatosJson = JsonSerializer.Serialize(new
        {
            id = Problema.Id, fen = Problema.Fen, jugadas = Problema.Jugadas, tipo = Problema.Tipo, mates = Problema.Mates, blancas = Problema.JuegaBlancas,
            resuelto = Resueltos.Contains(Problema.Id), siguiente = Siguiente?.Id,
        });
        return Page();
    }

    /// <summary>Lo ha resuelto en su móvil: se apunta y, como mucho una vez al día, hay tirada del dado.</summary>
    public async Task<IActionResult> OnPostResuelto(string id)
    {
        var p = aj.Buscar(id);
        if (p == null) return BadRequest();
        var hechos = await Leer();
        var nuevo = hechos.Add(p.Id);
        if (nuevo) await cfg.Set($"ajedrez:{Yo}", JsonSerializer.Serialize(hechos));
        var (_, _, dado) = await marcas.Apuntar(Yo, "ajedrez", hechos.Count, true);
        var sig = aj.Siguiente(hechos, p.Id);
        return new JsonResult(new { ok = true, resueltos = hechos.Count, total = aj.Problemas.Count, dado, siguiente = sig?.Id });
    }
}
