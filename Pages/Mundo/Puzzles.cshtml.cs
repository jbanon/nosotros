using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>La prueba de la paciencia de un país (la página es la de China): sus puzzles (ver <see cref="PuzzlesMundo"/>). El juego, en js/mundo/puzzles.js con el motor de js/puzzle-motor.js.</summary>
public class PuzzlesModel(PuzzlesMundo puzzles, Briskas briskas, Marcas marcas) : PageModel
{
    /// <summary>El país de la página. Las de otros países heredan de este modelo y lo cambian.</summary>
    public virtual MundoBriska.Pais Pais => MundoBriska.China;
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public List<PuzzlesMundo.Puzzle> Lista { get; private set; } = [];
    public Dictionary<string, PuzzlesMundo.Hito> Progreso { get; private set; } = [];
    public bool Superada => Lista.Count > 0 && Lista.All(p => Progreso.ContainsKey(p.Id));
    public (Briskas.Briska B, string? Img, bool Mia) Terracota { get; private set; }
    public string Datos { get; private set; } = "{}";

    public async Task OnGetAsync()
    {
        Lista = puzzles.Lista(Pais);
        Progreso = await puzzles.Progreso(Pais, Yo);
        var b = Pais.Briska(Pais.Prueba(PuzzlesMundo.Apartado).Premio!);
        Terracota = (b, briskas.Imagen(b), (await briskas.Desbloqueadas(Yo)).Contains(b.Id));
        var mejores = new Dictionary<int, int>();
        var clas = await marcas.Clasificaciones([Yo]);
        foreach (var n in PuzzlesMundo.Tamanos)
            if (clas.TryGetValue($"puzzle{n}", out var f) && f.FirstOrDefault() is { } x) mejores[n] = x.Valor;
        Datos = JsonSerializer.Serialize(new
        {
            puzzles = Lista.Select(p => new { id = p.Id, titulo = p.Titulo, lugar = p.Lugar, img = p.Img, w = p.W, h = p.H, dato = p.Dato, pulga = p.Pulga, autor = p.Autor, licencia = p.Licencia, fuente = p.Fuente, licenciaUrl = p.LicenciaUrl }),
            hechos = Progreso.ToDictionary(x => x.Key, x => new { n = x.Value.N, s = x.Value.S }),
            mejores, maestro = PuzzlesMundo.Maestro,
        });
    }

    public record Fin(string? Id, int N, int Seg);
    public async Task<IActionResult> OnPostHechoAsync([FromBody] Fin? f)
    {
        if (f == null || await puzzles.Hecho(Pais, Yo, f.Id, f.N, f.Seg) is not { } r) return BadRequest();
        return new JsonResult(new { primera = r.Primera, hechos = r.Hechos, superada = r.Superada, record = r.Record, mejor = r.Mejor, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
