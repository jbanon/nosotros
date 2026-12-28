using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo.Japon;

/// <summary>«Cruza, Briska»: la prueba de los reflejos de Japón. La página enseña lo que lleva cada uno; el juego corre en el
/// móvil y manda cada partida terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="CruzaJapon"/>.</summary>
[SoloAbierto("japon")]
public class CruzaModel(CruzaJapon cruza, Briskas briskas) : PageModel
{
    public CruzaJapon.Ficha Ficha { get; private set; } = new();
    public bool Superada => Ficha.M >= CruzaJapon.FilasPrueba;
    /// <summary>Las dos Briskas que da esta prueba: dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> Premios { get; private set; } = [];
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync()
    {
        Ficha = await cruza.Leer(Yo);
        var mias = await briskas.Desbloqueadas(Yo);
        Premios = MundoBriska.Japon.Briskas.Where(b => b.Id is "karateka" or "sumo").Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (m == null) return BadRequest();
        int filas, croquetas; double seg;
        try
        {
            filas = (int)(m["filas"]?.GetValue<double>() ?? 0);
            croquetas = (int)(m["croquetas"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await cruza.Fin(Yo, filas, croquetas, seg);
        if (r == null) return BadRequest();
        return new JsonResult(new
        {
            puntos = r.Puntos, record = r.Record, mejor = r.Mejor, croquetas = r.Croquetas, superada = r.Superada,
            briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado,
        });
    }
}
