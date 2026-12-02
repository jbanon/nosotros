using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Bloques: modo Aventura (todas las pantallas seguidas; al final, una Briska nueva) y pantallas sueltas.</summary>
public class BloquesModel(Briskas briskas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public List<(Briskas.Briska B, string? Img, bool Mia)> Galeria { get; set; } = new();

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var mias = await briskas.Desbloqueadas(Yo);
        Galeria = Briskas.Fundadoras.Select(b => (b, briskas.Imagen(b), true))
            .Concat(Briskas.Todas.Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id)))).ToList();
    }

    public async Task<IActionResult> OnPostGanar()
    {
        var (dado, b, nueva, todas) = await briskas.TirarDado(Yo);
        return new JsonResult(new { dado, todas, nueva, briska = b == null ? null : new { id = b.Id, nombre = b.Nombre, frase = b.Frase, img = briskas.Imagen(b) } });
    }
}
