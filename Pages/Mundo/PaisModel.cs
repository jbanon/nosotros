using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>
/// La portada de un país de «Briska por el mundo»: lo que lleva hecho quien entra, el sello cuando supera todas las pruebas, sus
/// Briskas, el corto y la música de fondo. Cada país tiene su página (su texto, su maestro y su paisaje) con un modelo que hereda
/// de este y dice qué país es.
/// </summary>
public abstract class PaisModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PageModel
{
    public abstract MundoBriska.Pais Pais { get; }
    public HashSet<string> Hecho { get; private set; } = [];
    public bool Llegada => Hecho.Contains(Pais.Llegada);
    public bool Sellado => Hecho.Contains(Pais.MarcaSello);
    public bool DespedidaLeida => Hecho.Contains(Pais.Despedida);
    /// <summary>Acaba de superar la última prueba: es la visita en la que se estampa el sello.</summary>
    public bool RecienSellado { get; private set; }
    /// <summary>Las Briskas del país: su dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> BriskasPais { get; private set; } = [];

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
        // Todas las pruebas: se estampa el sello (una vez) y llega la Briska del sello
        if (Pais.Superado(Hecho) && await mundo.Marcar(yo, Pais.MarcaSello))
        {
            Hecho.Add(Pais.MarcaSello);
            RecienSellado = true;
            if (await briskas.Desbloquear(yo, Pais.BriskaSello)) await marcas.Anunciar(yo, "briska:" + Pais.BriskaSello, 0);
        }
        var mias = await briskas.Desbloqueadas(yo);
        BriskasPais = Pais.Briskas.Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }

    // El corto «El pasaporte de las mil huellas» del país (tools/mundo/corto): vive en Seed y solo se sirve con sesión
    string Fichero(string nombre) => Path.Combine(Pais.Carpeta(env), nombre);
    string Corto => $"episodio{Pais.Episodio}";
    public bool HayEpisodio => System.IO.File.Exists(Fichero(Corto + ".mp4"));
    /// <summary>Cambia cuando se vuelve a renderizar el corto: va en la dirección para que el móvil no enseñe el antiguo guardado.</summary>
    public string VersionEpisodio => System.IO.File.GetLastWriteTimeUtc(Fichero(Corto + ".mp4")).Ticks.ToString("x");

    // La música de fondo de la portada, grabada muy baja (−28 LUFS). Apagada mientras no se pida (js/mundo/fondo.js)
    public bool HayFondo => System.IO.File.Exists(Fichero("musica/fondo.m4a"));
    public string VersionFondo => System.IO.File.GetLastWriteTimeUtc(Fichero("musica/fondo.m4a")).Ticks.ToString("x");
    public IActionResult OnGetFondo() => Servir("musica/fondo.m4a", "audio/mp4");

    public IActionResult OnGetEpisodio() => Servir(Corto + ".mp4", "video/mp4");
    public IActionResult OnGetCartel() => Servir(Corto + ".jpg", "image/jpeg");

    IActionResult Servir(string nombre, string tipo)
    {
        var ruta = Fichero(nombre);
        if (!System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=86400";
        return new PhysicalFileResult(ruta, tipo) { EnableRangeProcessing = true };   // con rangos: el móvil pide el vídeo a trozos
    }
}
