using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

// El reto en vivo: la sala de espera. La partida se juega en la página de cada juego (js/reto-vivo.js), que sondea aquí.
public class RetoModel(RetoVivo reto, ConfigService cfg) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public List<RetoVivo.Juego> Juegos { get; private set; } = [];
    public string Elegido { get; private set; } = "";
    public int Victorias { get; private set; }

    public async Task<IActionResult> OnGetAsync(string? juego)
    {
        Juegos = RetoVivo.Juegos.Where(j => RetoVivo.Puede(User, j)).ToList();
        if (Juegos.Count == 0) return RedirectToPage("/Juegos/Index");
        Elegido = Juegos.Any(j => j.Id == juego) ? juego! : Juegos[0].Id;
        int.TryParse(await cfg.Get($"retovivo:{Yo}"), out var v); Victorias = v;
        return Page();
    }

    public IActionResult OnGetEstado(string? sala, int? puntos, bool acabado) => new JsonResult(reto.Estado(User, Yo, sala, puntos, acabado));
    public IActionResult OnPostCrear(string juego, int min) { reto.Crear(User, Yo, juego, min); return OnGetEstado(null, null, false); }
    public IActionResult OnPostUnirse(string sala) { reto.Unirse(User, Yo, sala); return OnGetEstado(null, null, false); }
    public IActionResult OnPostEmpezar() { reto.Empezar(Yo); return OnGetEstado(null, null, false); }
    public IActionResult OnPostRevancha() { reto.Revancha(Yo); return OnGetEstado(null, null, false); }
    public IActionResult OnPostSalir() { reto.Salir(Yo); return OnGetEstado(null, null, false); }
    public IActionResult OnPostPedo(string sala) { reto.Tirar(Yo, sala); return OnGetEstado(sala, null, false); }
}
