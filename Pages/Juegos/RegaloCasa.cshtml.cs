using System.Security.Claims;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Regalos para toda la casa (<see cref="Regalos.Lista"/>): abrirlos, dejarlos para luego y las imágenes con la cara de cada uno. Solo familia.</summary>
public class RegaloCasaModel(Regalos regalos, Briskas briskas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string? Slug => Love.Services.Marrones.SlugDe(Enum.Parse<Rol>(User.FindFirstValue(ClaimTypes.Role)!));   // null: invitado

    public IActionResult OnGet() => Redirect("/Juegos");

    public async Task<IActionResult> OnPostAbrir(string id)
    {
        if (Slug == null || await regalos.Abrir(id, Yo) is not { } b) return NotFound();
        b = briskas.De(b, Slug);
        return new JsonResult(new { nombre = b.Nombre, frase = b.Frase, img = briskas.Imagen(b) });
    }

    public async Task<IActionResult> OnPostLuego(string id)
    {
        if (Slug == null) return NotFound();
        await regalos.Luego(id, Yo);
        return new NoContentResult();
    }

    public IActionResult OnGetImagen(string slug)
    {
        if (Slug == null || briskas.FicheroNoel(slug) is not { } f) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(f, "image/webp");
    }
}
