using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>«Briska por el mundo»: el mapa con las paradas, la carta de la Hermandad y el pasaporte. Ver Services/MundoBriska.cs.</summary>
public class IndexModel(MundoBriska mundo) : PageModel
{
    /// <summary>Los huecos del pasaporte, contando los de los países que aún no se han anunciado.</summary>
    public const int Sellos = 6;
    public HashSet<string> Hecho { get; private set; } = [];
    public bool CartaLeida => Hecho.Contains(MundoBriska.Carta);
    public bool Llegada(MundoBriska.Pais p) => Hecho.Contains(p.Llegada);
    public bool Sellado(MundoBriska.Pais p) => Hecho.Contains(p.MarcaSello);

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
    }
}
