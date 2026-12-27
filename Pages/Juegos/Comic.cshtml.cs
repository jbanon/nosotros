using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Las cosas de Briska»: el cómic de los lunes y su archivo (ver Services/Comic.cs). Javi puede ver cualquier guion con ?guion=id y cambiar el de la semana.</summary>
public class ComicModel(Comic comic) : PageModel
{
    public Comic.Pagina? P { get; private set; }
    public List<(Comic.Numero N, Comic.Pagina P)> Archivo { get; private set; } = [];
    public string? Guion { get; private set; }
    public string? De { get; private set; }
    public List<Comic.Guion> Guiones { get; private set; } = [];
    /// <summary>Por qué no se ha podido poner el guion elegido.</summary>
    public string? Aviso { get; private set; }
    public int Ultimo => Archivo.Count == 0 ? 0 : Archivo[^1].N.N;

    public async Task<IActionResult> OnGetAsync(int? n, string? guion, string? de, bool sin = false)
    {
        if (!Comic.Puede(User)) return Redirect("/Juegos");
        Archivo = (await comic.Publicados()).Select(x => (x, comic.Montar(x))).Where(x => x.Item2 != null).Select(x => (x.x, x.Item2!)).ToList();
        if (User.EsAdmin())
        {
            Guiones = comic.Guiones();
            if ((guion ?? (Archivo.Count == 0 ? Guiones[0].Id : null)) is { } g && comic.Prueba(g, de) is { } prueba) 
            {
                Guion = g; De = de; P = prueba;
                if (sin) Aviso = Reloj.Lunes(Reloj.Hoy) < Comic.Estreno ? "Todavía no: el primer número sale el lunes 28 de diciembre." : Guiones.First(x => x.Id == g).Tipo switch
                {
                    "record" => "No se ha puesto: la semana pasada no hubo ningún récord que contar.",
                    "briska" => "No se ha puesto: la semana pasada no salió ninguna Briska nueva.",
                    "racha" => "No se ha puesto: ahora mismo nadie lleva cinco días seguidos jugando.",
                    _ => "No se ha podido poner. Prueba otra vez.",
                };
                return Page();
            }
        }
        if (Archivo.Count == 0) return Redirect("/Juegos");
        var i = Archivo.FindIndex(x => x.N.N == n);
        P = Archivo[i < 0 ? Archivo.Count - 1 : i].P;
        await comic.Leido(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), P.N);
        return Page();
    }

    /// <summary>Javi cambia el cómic de esta semana por otro guion.</summary>
    public async Task<IActionResult> OnPostPonerAsync(string guion)
    {
        if (!User.EsAdmin() || comic.Guiones().All(g => g.Id != guion)) return NotFound();
        return Redirect(await comic.Poner(Reloj.Hoy, guion) is { } n ? $"/Juegos/Comic?n={n.N}" : $"/Juegos/Comic?guion={guion}&sin=true");
    }

    public IActionResult OnGetFigura(string? q)
    {
        if (!Comic.Puede(User) || comic.Ruta(q) is not { } ruta) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(ruta, "image/webp");
    }
}
