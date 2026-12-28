using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Las trampas de la pirámide»: la página con las tres cámaras. El juego corre en el móvil y manda cada cámara
/// recorrida limpia a <see cref="OnPostSalidaAsync"/>. Ver <see cref="PiramideEgipto"/>.</summary>
public class PiramideModel(PiramideEgipto piramide) : PageModel
{
    public IActionResult OnGet() => PiramideEgipto.Abierto(User) ? Page() : RedirectToPage("/Juegos/Index");

    public async Task<IActionResult> OnPostSalidaAsync([FromBody] JsonObject? m)
    {
        if (!PiramideEgipto.Abierto(User) || m == null) return BadRequest();
        int nivel, seg;
        try { nivel = (int)(m["nivel"]?.GetValue<double>() ?? 0); seg = (int)(m["seg"]?.GetValue<double>() ?? 0); }
        catch (Exception e) when (e is InvalidOperationException or FormatException or OverflowException) { return BadRequest(); }
        var r = await piramide.Salida(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), nivel, seg);
        return r == null ? BadRequest() : new JsonResult(new { record = r.Record, mejor = r.Mejor, briskas = r.Briskas.Select(b => new { nombre = b.Nombre, frase = b.Frase, img = b.Img }), dado = r.Dado });
    }
}
