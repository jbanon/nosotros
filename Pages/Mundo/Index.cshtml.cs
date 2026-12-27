using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>«Briska por el mundo»: el mapa con las paradas, la carta de la Hermandad y el pasaporte. Ver Services/MundoBriska.cs.</summary>
public class IndexModel(MundoBriska mundo) : PageModel
{
    public HashSet<string> Hecho { get; private set; } = [];
    public bool CartaLeida => Hecho.Contains(MundoBriska.Carta);
    public bool EnChina => Hecho.Contains(MundoBriska.ChinaLlegada);
    public bool ChinaSellada => Hecho.Contains(MundoBriska.ChinaSello);

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
    }
}
