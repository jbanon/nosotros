using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo.India;

/// <summary>«Serpiente golosa»: la prueba de los reflejos de India. La página enseña lo que lleva cada uno; el juego corre en el
/// móvil y manda cada partida terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="SerpienteIndia"/>.</summary>
[SoloAbierto("india")]
public class SerpienteModel(SerpienteIndia serpiente, Briskas briskas) : PageModel
{
    public SerpienteIndia.Ficha Ficha { get; private set; } = new();
    public bool Superada => Ficha.M >= SerpienteIndia.PantallasPrueba;
    /// <summary>Las dos Briskas que da esta prueba: dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> Premios { get; private set; } = [];
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync()
    {
        Ficha = await serpiente.Leer(Yo);
        var mias = await briskas.Desbloqueadas(Yo);
        Premios = MundoBriska.India.Briskas.Where(b => b.Id is "yogui" or "chai").Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null) return BadRequest();
        int pantallas, laddus, jalebis; double seg;
        try
        {
            pantallas = (int)(m["pantallas"]?.GetValue<double>() ?? 0);
            laddus = (int)(m["laddus"]?.GetValue<double>() ?? 0);
            jalebis = (int)(m["jalebis"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await serpiente.Fin(Yo, pantallas, laddus, jalebis, seg);
        if (r == null) return BadRequest();
        return new JsonResult(new
        {
            puntos = r.Puntos, record = r.Record, mejor = r.Mejor, dulces = r.Dulces, superada = r.Superada,
            briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado,
        });
    }
}
