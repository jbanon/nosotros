using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>
/// Bripulgosa: juego de salto cargado (ver js/bripulgosa.js) con tres pantallas: el baño (sube por el pelo de Briska
/// huyendo de la espuma), la aspiradora (cruza el salón hasta el plato) y el paseo (recorre el lomo de Briska hasta la
/// cabeza). Cada pantalla tiene su récord de tiempo en Records («bripulgosa», «bripulgosa2», «bripulgosa3»); la 2 se abre
/// al terminar la 1 y la 3 al terminar la 2 (Javi las ve todas).
/// </summary>
public class BripulgosaModel(Marcas marcas, Regalos regalos) : PageModel
{
    public record Pantalla(int N, string Id, string Emoji, string Nombre, string Meta, int? Record, bool Abierta);
    public static readonly (string Id, string Emoji, string Nombre, string Meta)[] Pantallas =
    [
        ("bripulgosa", "🫧", "El baño", "la oreja"), ("bripulgosa2", "🧹", "¡La aspiradora!", "el plato"), ("bripulgosa3", "🌳", "El paseo", "la cabeza"),
    ];

    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public List<Pantalla> Lista { get; } = [];

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var f = await marcas.FichaDe(Yo);
        int? anterior = null;
        for (var i = 0; i < Pantallas.Length; i++)
        {
            var (id, emoji, nombre, meta) = Pantallas[i];
            int? r = f.J.TryGetValue(id, out var m) && m.F != null ? m.M : null;
            Lista.Add(new(i + 1, id, emoji, nombre, meta, r, i == 0 || User.EsAdmin() || anterior != null));
            anterior = r;
        }
    }

    /// <summary>Ya ha visto el aviso del regalo de domingo.</summary>
    public async Task<IActionResult> OnPostVisto() { await regalos.Visto(Yo); return new NoContentResult(); }
}
