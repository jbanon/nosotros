using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«La leñera de Briska»: la página enseña lo que lleva cada uno; el juego corre en el móvil y manda cada partida
/// terminada a <see cref="OnPostFinAsync"/>. Ver <see cref="LeneraRusia"/>.</summary>
public class LeneraModel(LeneraRusia lenera) : PageModel
{
    public LeneraRusia.Ficha Ficha { get; private set; } = new();
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync()
    {
        if (!LeneraRusia.Abierto(User)) return RedirectToPage("/Juegos/Index");
        Ficha = await lenera.Leer(Yo);
        return Page();
    }

    public async Task<IActionResult> OnPostFinAsync([FromBody] JsonObject? m)
    {
        if (!LeneraRusia.Abierto(User) || m == null) return BadRequest();
        int puntos, filas, piezas; double seg;
        try
        {
            puntos = (int)(m["puntos"]?.GetValue<double>() ?? 0);
            filas = (int)(m["filas"]?.GetValue<double>() ?? 0);
            piezas = (int)(m["piezas"]?.GetValue<double>() ?? 0);
            seg = m["seg"]?.GetValue<double>() ?? 0;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await lenera.Fin(Yo, puntos, filas, piezas, seg);
        return r == null ? BadRequest() : new JsonResult(new { puntos = r.Puntos, record = r.Record, mejor = r.Mejor, superada = r.Superada, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
