using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Ping pong contra Briskabot: diez rivales que van a más. Todo corre en el navegador (js/pingpong.js + js/pingpong-bot.js);
/// aquí solo se lee cuántos lleva superados quien juega (récord «pingpongbot» de Marcas, formato nivel).</summary>
public class PingPongBotModel(Marcas marcas) : PageModel
{
    public int MiId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public int Superados { get; set; }

    public async Task OnGetAsync()
    {
        ViewData["Tema"] = "navidad";
        var f = await marcas.FichaDe(MiId);
        Superados = f.J.TryGetValue("pingpongbot", out var m) ? Math.Clamp(m.M, 0, 10) : 0;
    }
}
