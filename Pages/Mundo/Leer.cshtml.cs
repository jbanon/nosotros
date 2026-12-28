using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>Lector de «Briska por el mundo»: la carta de la Hermandad, los capítulos del diario de Bripulgosa y los cuentos del maestro Shi. El botón del final lo apunta como leído.</summary>
public class LeerModel(MundoBriska mundo, Briskas briskas, Marcas marcas) : PageModel
{
    public MundoBriska.Lectura L { get; private set; } = null!;
    public MundoBriska.Pais? Pais => MundoBriska.PaisDe(L.Pais);
    public string Html { get; private set; } = "";
    public int Minutos { get; private set; }
    public bool Leida { get; private set; }
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    /// <summary>La despedida de un país solo se lee con su sello: devuelve el país al que hay que volver si aún no lo tiene.</summary>
    async Task<MundoBriska.Pais?> SinSello(MundoBriska.Lectura l) =>
        MundoBriska.DespedidaDe(l) is { } p && !(await mundo.Hecho(Yo)).Contains(p.MarcaSello) ? p : null;

    /// <summary>Las lecturas de un país que aún no ha abierto no existen (salvo para el administrador).</summary>
    bool Cerrada(MundoBriska.Lectura l) => MundoBriska.PaisDe(l.Pais) is { } p && !p.Abierto(User);

    public async Task<IActionResult> OnGetAsync(string id)
    {
        if (MundoBriska.LecturaDe(id) is not { } l) return NotFound();
        if (Cerrada(l)) return Redirect("/Mundo");
        if (await SinSello(l) is { } p) return Redirect(p.Url);
        L = l;
        (Html, Minutos) = mundo.Texto(l);
        Leida = (await mundo.Hecho(Yo)).Contains(l.Id);
        return Page();
    }

    public async Task<IActionResult> OnPostAsync(string id)
    {
        if (MundoBriska.LecturaDe(id) is not { } l) return NotFound();
        if (Cerrada(l)) return Redirect("/Mundo");
        if (await SinSello(l) is { } p) return Redirect(p.Url);
        await mundo.Marcar(Yo, l.Id);
        // Tanda completa (los seis cuentos o los ocho capítulos de historia): prueba superada y su Briska
        if (MundoBriska.Tanda(l) is var (todas, marca, premio) && (await mundo.Hecho(Yo)) is var h && todas.All(x => h.Contains(x.Id)))
        {
            await mundo.Marcar(Yo, marca);
            if (premio != null && await briskas.Desbloquear(Yo, premio)) { await marcas.Anunciar(Yo, "briska:" + premio, 0); return Redirect(l.Volver + "?nueva=true"); }
        }
        return Redirect(l.Volver);
    }
}
