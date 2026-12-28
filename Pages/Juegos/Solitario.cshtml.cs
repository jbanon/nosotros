using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Solitario del café»: la mesa. El juego corre en el móvil y manda cada partida ganada a <see cref="OnPostGanadaAsync"/>.</summary>
public class SolitarioModel(Solitario solitario) : PageModel
{
    /// <summary>Los repartos con solución y los de hoy, para la página.</summary>
    public string Datos { get; private set; } = "{}";

    public void OnGet() => Datos = JsonSerializer.Serialize(new
    {
        hoy = Reloj.Hoy.ToString("yyyy-MM-dd"),
        dia = new { r1 = solitario.DelDia(1), r3 = solitario.DelDia(3) },
        lista = new { r1 = solitario.Lista.R1, r3 = solitario.Lista.R3 },
    });

    public async Task<IActionResult> OnPostGanadaAsync([FromBody] JsonObject? m)
    {
        if (m == null) return BadRequest();
        int semilla, roba, seg, jugadas;
        try
        {
            semilla = (int)(m["semilla"]?.GetValue<double>() ?? 0);
            roba = (int)(m["roba"]?.GetValue<double>() ?? 0);
            seg = (int)(m["seg"]?.GetValue<double>() ?? 0);
            jugadas = (int)(m["jugadas"]?.GetValue<double>() ?? 0);
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await solitario.Ganada(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), semilla, roba, seg, jugadas);
        return r == null ? BadRequest() : new JsonResult(new { record = r.Record, mejor = r.Mejor, dado = r.Dado, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }) });
    }
}
