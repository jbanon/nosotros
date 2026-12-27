using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>«Croquetas al vapor»: la prueba de los reflejos de China. La página enseña las cinco pantallas y lo que lleva cada
/// uno; el juego corre en el móvil y manda cada pantalla pasada a <see cref="OnPostPasadaAsync"/>.</summary>
public class CroquetasModel(CroquetasChina croquetas, Briskas briskas) : PageModel
{
    public string Json { get; private set; } = "{}";
    public List<CroquetasChina.Pantalla> Pantallas { get; private set; } = [];
    public Dictionary<int, CroquetasChina.Hito> Progreso { get; private set; } = [];
    public int Estrellas => Progreso.Values.Sum(h => h.E);
    public bool Superada => Pantallas.Count > 0 && Progreso.Count >= Pantallas.Count;
    /// <summary>Las dos Briskas que da esta prueba: dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> Premios { get; private set; } = [];

    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync()
    {
        (Json, Pantallas) = croquetas.Pantallas();
        Progreso = await croquetas.Progreso(Yo);
        var mias = await briskas.Desbloqueadas(Yo);
        Premios = Briskas.China.Where(b => b.Id is "kungfu" or "dragon").Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }

    public async Task<IActionResult> OnPostPasadaAsync([FromBody] JsonObject? m)
    {
        if (m == null) return BadRequest();
        int n, golpes, puntos; double seg;
        try
        {
            n = (int)(m["n"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
            golpes = (int)(m["golpes"]?.GetValue<double>() ?? 0);
            puntos = (int)Math.Round(m["puntos"]?.GetValue<double>() ?? 0);
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await croquetas.Pasada(Yo, n, seg, golpes, puntos);
        if (r == null) return BadRequest();
        return new JsonResult(new
        {
            estrellas = r.Estrellas, mejora = r.Mejora, total = r.Total, estrellasTotal = r.EstrellasTotal, superada = r.Superada,
            briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado,
        });
    }
}
