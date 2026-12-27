using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>Portada de China, primera parada de «Briska por el mundo»: el maestro Shi, el diario y los apartados del país.</summary>
public class ChinaModel(MundoBriska mundo, Briskas briskas) : PageModel
{
    public HashSet<string> Hecho { get; private set; } = [];
    public bool Llegada => Hecho.Contains(MundoBriska.ChinaLlegada);
    /// <summary>Las siete Briskas de China: su dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> Briskas7 { get; private set; } = [];

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
        var mias = await briskas.Desbloqueadas(yo);
        Briskas7 = Briskas.China.Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }
}
