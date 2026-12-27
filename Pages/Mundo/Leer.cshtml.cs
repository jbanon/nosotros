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
        if (l.Id == MundoBriska.ChinaDespedida && !(await mundo.Hecho(Yo)).Contains(MundoBriska.ChinaSello)) return Redirect("/Mundo/China");   // la despedida, solo con el sello
        L = l;
        (Html, Minutos) = mundo.Texto(l);
        Leida = (await mundo.Hecho(Yo)).Contains(l.Id);
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(string id)
    {
        if (MundoBriska.LecturaDe(id) is not { } l) return NotFound();
        if (l.Id == MundoBriska.ChinaDespedida && !(await mundo.Hecho(Yo)).Contains(MundoBriska.ChinaSello)) return Redirect("/Mundo/China");
        await mundo.Marcar(Yo, l.Id);
        // Tanda completa (los seis cuentos o los ocho capítulos de historia): prueba superada y su Briska
        if (MundoBriska.Tanda(l.Tipo) is var (marca, premio) && (await mundo.Hecho(Yo)) is var h
            && MundoBriska.Lecturas.Where(x => x.Tipo == l.Tipo).All(x => h.Contains(x.Id)))
        {
            await mundo.Marcar(Yo, marca);
            if (await briskas.Desbloquear(Yo, premio)) { await marcas.Anunciar(Yo, "briska:" + premio, 0); return Redirect(l.Volver + "?nueva=true"); }
        }
        return Redirect(l.Volver);
    }
}
