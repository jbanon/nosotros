using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// «Rally a lo loco», el juego de la parada de Italia (encargo de Javier). De momento, un circuito de prueba para probar el
// volante en el móvil: ni récords ni campeonato. Hasta el 4-3 solo lo ve el administrador (el destino es sorpresa).
public class RallyModel(Love.Services.Marrones marrones) : PageModel
{
    public static readonly DateTime Abre = new(2027, 3, 4, 16, 0, 0);
    public static bool Abierto(ClaimsPrincipal u) => Reloj.Ahora >= Abre || u.EsAdmin();
    public string Datos { get; private set; } = "{}";

    public IActionResult OnGet()
    {
        if (!Abierto(User)) return RedirectToPage("/Juegos/Index");
        var yo = User.EsAdmin() ? "javi" : User.Identity!.Name!.ToLowerInvariant();
        Datos = System.Text.Json.JsonSerializer.Serialize(new { yo, caras = Love.Services.Marrones.Gente.ToDictionary(g => g.Slug, g => marrones.UrlCara(g.Slug)) });
        return Page();
    }
}
