using System.Security.Claims;
using System.Text.Json;
using Love.Data;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Juegos;

/// <summary>
/// Puzzles (Javier, 2026-12-08). Dos modos en la misma página (js/puzzle.js):
/// · El puzzle de la casa: compartido, con piezas que se ganan jugando (ver <see cref="PuzzleCasa"/>).
/// · Rápidos: 16, 36 o 64 piezas con la Briska Socorrista, contra el reloj (récords «puzzle16/36/64»). Terminar uno de 64 da la Briska Socorrista.
/// </summary>
public class PuzzleModel(PuzzleCasa casa, Marcas marcas, Briskas briskas, AppDb db, IWebHostEnvironment env) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public string Datos { get; set; } = "{}";

    public static readonly (string Id, string Nombre, string Src, int W, int H)[] Imagenes =
    [
        ("tumbada", "Socorrista al sol", "/img/briska/puzzle/tumbada.webp", 795, 524),
        ("de-pie", "Socorrista de guardia", "/img/briska/puzzle/de-pie.webp", 346, 554),
        ("secuoyas", "Las secuoyas", "/img/briska/puzzle/secuoyas.webp", 900, 1378), // foto de Javier, 2026-12-26
        // Montajes graciosos con las caricaturas de casa (Javier, 2026-12-26; se hacen con tools/puzzles). En Seed/puzzle: solo con sesión.
        ("paseo", "¿Quién pasea a quién?", Montaje("secuoyas"), 900, 1378),
        ("museo", "Se ha colado en el museo", Montaje("museo"), 1200, 900),
        ("fotos", "Nueve fotos y una intrusa", Montaje("fotos"), 960, 1278),
        ("torre", "Siete Noeles y una croqueta", Montaje("torre"), 900, 1200),
    ];
    /// <summary>La torre de Noel no existe hasta Reyes (Javier, 2026-12-28): ni en el selector ni su imagen.</summary>
    static bool Sale(string id) => id != "torre" || Reloj.Hoy >= new DateOnly(2027, 1, 6);

    static string Montaje(string f) => $"/Juegos/Puzzle?handler=Montaje&f={f}&v=1";   // al rehacer uno, subir la v

    /// <summary>Un montaje de Seed/puzzle (llevan las caricaturas: nunca en wwwroot).</summary>
    public IActionResult OnGetMontaje(string? f)
    {
        if (f is not ("secuoyas" or "museo" or "fotos" or "torre") || !Sale(f)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=2592000";
        return PhysicalFile(Path.Combine(env.ContentRootPath, "Seed", "puzzle", f + ".webp"), "image/webp");
    }

    async Task<object> VistaCasa(PuzzleCasa.Estado e)
    {
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        var d = e.Dia.GetValueOrDefault(Yo);
        return new
        {
            img = PuzzleCasa.Imagen, cols = PuzzleCasa.Cols, filas = PuzzleCasa.Filas, semilla = e.Semilla,
            puestas = e.Puestas, mias = e.Bandejas.GetValueOrDefault(Yo) ?? new(),
            hoy = d != null && d.StartsWith(hoy + "|") ? int.Parse(d[(hoy.Length + 1)..]) : 0, max = PuzzleCasa.MaxAlDia,
            fin = e.Fin, premiados = e.Premiados,
            repartidas = e.Bandejas.Values.Sum(b => b.Count) + e.Puestas.Count,
        };
    }

    public async Task OnGet()
    {
        var e = await casa.Ver();
        var nombres = await db.Usuarios.Select(u => new { u.Id, u.Nombre }).ToDictionaryAsync(u => u.Id, u => u.Nombre);
        var mejores = new Dictionary<int, int>();
        var clas = await marcas.Clasificaciones([Yo]);
        foreach (var n in new[] { 16, 36, 64 })
            if (clas.TryGetValue($"puzzle{n}", out var f) && f.FirstOrDefault() is { } x) mejores[n] = x.Valor;
        var tengo = (await briskas.Desbloqueadas(Yo)).Contains("socorrista");
        Datos = JsonSerializer.Serialize(new
        {
            yo = Yo, nombres, casa = await VistaCasa(e), mejores, tengoSocorrista = tengo,
            imagenes = Imagenes.Where(i => Sale(i.Id)).Select(i => new { id = i.Id, nombre = i.Nombre, src = i.Src, w = i.W, h = i.H }),
        });
    }

    public async Task<IActionResult> OnGetCasa() => new JsonResult(await VistaCasa(await casa.Ver()));

    public record Pieza(int Id);
    public async Task<IActionResult> OnPostColocar([FromBody] Pieza p)
    {
        var (ok, terminado, e) = await casa.Colocar(Yo, p.Id);
        return new JsonResult(new { ok, terminado, casa = await VistaCasa(e) });
    }

    public record Rapido(int N, int Seg);
    /// <summary>Puzzle rápido terminado: récord, dado del día (36 y 64) y, con el de 64, la Briska Socorrista.</summary>
    public async Task<IActionResult> OnPostRapido([FromBody] Rapido r)
    {
        if (r.N is not (16 or 36 or 64)) return BadRequest();
        var (record, mejor, dado) = await marcas.Apuntar(Yo, $"puzzle{r.N}", Math.Max(1, r.Seg), true);
        var nueva = r.N == 64 && await briskas.Desbloquear(Yo, "socorrista");
        return new JsonResult(new { record, mejor, dado, socorrista = nueva });
    }
}
