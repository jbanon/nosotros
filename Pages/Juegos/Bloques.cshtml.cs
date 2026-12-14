using System.Security.Claims;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Bloques: modo Aventura (todas las pantallas seguidas; al final, una Briska nueva) y pantallas sueltas.</summary>
public class BloquesModel(Briskas briskas, Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public List<(Briskas.Briska B, string? Img, bool Mia)> Galeria { get; set; } = new();

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var mias = await briskas.Desbloqueadas(Yo);
        var slug = Love.Services.Marrones.SlugDe(Enum.Parse<Rol>(User.FindFirstValue(ClaimTypes.Role)!));
        Galeria = Briskas.Fundadoras.Select(b => (b, briskas.Imagen(b), true))
            .Concat(Briskas.Todas.Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))))
            .Concat(Briskas.Especiales.Select(b => briskas.De(b, slug)).Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id)))).ToList();
    }

    public record Fin(int Seg);

    /// <summary>Aventura completada: su tiempo va a los récords y, una vez al día, se tira el dado (ver Marcas).</summary>
    public async Task<IActionResult> OnPostGanar([FromBody] Fin f)
    {
        var (record, mejor, dado) = await marcas.Apuntar(Yo, "aventura", f.Seg, true);
        return new JsonResult(new { record, mejor, dado });
    }
}
