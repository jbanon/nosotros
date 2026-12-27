using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>La prueba del oído de China: los seis cuentos del maestro Shi (Seed/mundo/china/cuentos, se leen en /Mundo/Leer). Escucharlos todos da la Briskapanda.</summary>
public class CuentosModel(MundoBriska mundo, Briskas briskas) : PageModel
{
    public List<(MundoBriska.Lectura L, int Minutos, bool Leido)> Lista { get; private set; } = [];
    public (Briskas.Briska B, string? Img, bool Mia) Panda { get; private set; }
    public bool Superada => Lista.Count > 0 && Lista.All(c => c.Leido);
    /// <summary>Acaba de ganar la Briskapanda (viene del último cuento).</summary>
    public bool Nueva { get; private set; }

    public async Task OnGetAsync(bool nueva = false)
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var h = await mundo.Hecho(yo);
        Lista = MundoBriska.Cuentos.Select(l => (l, mundo.Texto(l).Minutos, h.Contains(l.Id))).ToList();
        var b = Briskas.China.First(x => x.Id == "panda");
        var mia = (await briskas.Desbloqueadas(yo)).Contains(b.Id);
        Panda = (b, briskas.Imagen(b), mia);
        Nueva = nueva && mia;
    }
}
