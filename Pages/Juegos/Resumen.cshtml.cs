using System.Security.Claims;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Nuestro 2026»: el resumen del año en doce uvas (ver Services/ResumenAnual.cs). Javi puede ver el de cualquiera con ?de=slug.</summary>
public class ResumenModel(ResumenPantallas pantallas, IWebHostEnvironment env) : PageModel
{
    public ResumenPantallas.Historia H { get; private set; } = null!;
    /// <summary>Solo Javi: de quién más puede ver el resumen.</summary>
    public bool VistaPrevia => User.EsAdmin();
    public string Salida { get; private set; } = "/Juegos";

    Rol Mio => Enum.Parse<Rol>(User.FindFirstValue(ClaimTypes.Role)!);
    static Rol? RolDe(string? slug) => Enum.GetValues<Rol>().Where(r => slug != null && Love.Services.Marrones.SlugDe(r) == slug).Select(r => (Rol?)r).FirstOrDefault();

    public async Task<IActionResult> OnGetAsync(string? de)
    {
        if (!ResumenAnual.Puede(User)) return Redirect("/Juegos");
        if (await pantallas.De(User.EsAdmin() && RolDe(de) is { } r ? r : Mio) is not { } h) return Redirect("/Juegos");
        H = h;
        if (ResumenAnual.EnPortada(Reloj.Hoy)) Salida = User.Inicio();
        return Page();
    }

    /// <summary>Su caricatura de cuerpo entero: solo la suya (Javi, todas) y solo con sesión.</summary>
    public IActionResult OnGetRetrato(string? de)
    {
        if (!ResumenAnual.Puede(User)) return NotFound();
        var slug = Love.Services.Marrones.SlugDe(User.EsAdmin() && RolDe(de) is { } r ? r : Mio);
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "pensar", "img", $"{slug}.jpg");
        if (slug == null || !System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(ruta, "image/jpeg");
    }
}
