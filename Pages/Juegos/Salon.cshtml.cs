using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>El Salón de la Fama: las colecciones de cada uno (ver <see cref="Salon"/>). ?de=slug visita el de otro; sin nada, el propio.</summary>
public class SalonModel(Salon salon) : PageModel
{
    public record Puerta(Salon.Dueno D, int Tiene, int Total);
    public List<Puerta> Puertas { get; } = [];
    public Salon.Dueno Dueno { get; private set; } = null!;
    public List<Salon.Sala> Salas { get; private set; } = [];
    public bool Mio { get; private set; }

    public async Task<IActionResult> OnGet(string? de)
    {
        var gente = await salon.Visitables(User);
        Dueno = (de != null ? gente.FirstOrDefault(g => g.Slug == de) : null) ?? gente[0];
        Mio = Dueno.Id == gente[0].Id;
        foreach (var g in gente)
        {
            var s = await salon.De(User, g);
            if (g.Id == Dueno.Id) Salas = s;
            Puertas.Add(new(g, s.Sum(x => x.Tiene), s.Sum(x => x.Piezas.Count)));
        }
        return Page();
    }
}
