using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>Lector de «Briska por el mundo»: la carta de la Hermandad, los capítulos del diario de Bripulgosa y los cuentos del maestro Shi. El botón del final lo apunta como leído.</summary>
public class LeerModel(MundoBriska mundo, Briskas briskas, Marcas marcas) : PageModel
{
    public MundoBriska.Lectura L { get; private set; } = null!;
    public string Html { get; private set; } = "";
    public int Minutos { get; private set; }
    public bool Leida { get; private set; }
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task<IActionResult> OnGetAsync(string id)
    {
        if (MundoBriska.LecturaDe(id) is not { } l) return NotFound();
        L = l;
        (Html, Minutos) = mundo.Texto(l);
        Leida = (await mundo.Hecho(Yo)).Contains(l.Id);
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(string id)
    {
        if (MundoBriska.LecturaDe(id) is not { } l) return NotFound();
        await mundo.Marcar(Yo, l.Id);
        // Los seis cuentos escuchados: prueba del oído superada y Briskapanda
        if (l.Tipo == "cuento" && (await mundo.Hecho(Yo)) is var h && MundoBriska.Cuentos.All(c => h.Contains(c.Id)))
        {
            await mundo.Marcar(Yo, MundoBriska.ChinaCuentos);
            if (await briskas.Desbloquear(Yo, "panda")) { await marcas.Anunciar(Yo, "briska:panda", 0); return Redirect(l.Volver + "?nueva=true"); }
        }
        return Redirect(l.Volver);
    }
}
