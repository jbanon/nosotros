using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>Portada de China, primera parada de «Briska por el mundo»: el maestro Shi, el diario y los apartados del país.</summary>
public class ChinaModel(MundoBriska mundo) : PageModel
{
    public HashSet<string> Hecho { get; private set; } = [];
    public bool Llegada => Hecho.Contains(MundoBriska.ChinaLlegada);

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
    }
}
