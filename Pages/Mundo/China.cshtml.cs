using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>Portada de China, primera parada de «Briska por el mundo»: el maestro Shi, el diario y los apartados del país.</summary>
public class ChinaModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PageModel
{
    public HashSet<string> Hecho { get; private set; } = [];
    public bool Llegada => Hecho.Contains(MundoBriska.ChinaLlegada);
    public bool Sellado => Hecho.Contains(MundoBriska.ChinaSello);
    public bool DespedidaLeida => Hecho.Contains(MundoBriska.ChinaDespedida);
    /// <summary>Acaba de superar la quinta prueba: es la visita en la que se estampa el sello.</summary>
    public bool RecienSellado { get; private set; }
    /// <summary>Las siete Briskas de China: su dibujo y si ya la tiene.</summary>
    public List<(Briskas.Briska B, string? Img, bool Mia)> Briskas7 { get; private set; } = [];

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await mundo.Marcar(yo, MundoBriska.Visto);
        Hecho = await mundo.Hecho(yo);
        // Las cinco pruebas: se estampa el sello (una vez) y llega la Briska Emperatriz
        if (MundoBriska.CincoPruebas(Hecho) && await mundo.Marcar(yo, MundoBriska.ChinaSello))
        {
            Hecho.Add(MundoBriska.ChinaSello);
            RecienSellado = true;
            if (await briskas.Desbloquear(yo, "emperatriz")) await marcas.Anunciar(yo, "briska:emperatriz", 0);
        }
        var mias = await briskas.Desbloqueadas(yo);
        Briskas7 = Briskas.China.Select(b => (b, briskas.Imagen(b), mias.Contains(b.Id))).ToList();
    }

    // El corto «El pasaporte de las mil huellas · Episodio 1» (tools/mundo/corto): vive en Seed y solo se sirve con sesión
    string Corto(string fichero) => Path.Combine(env.ContentRootPath, "Seed", "mundo", "china", fichero);
    public bool HayEpisodio => System.IO.File.Exists(Corto("episodio1.mp4"));
    /// <summary>Cambia cuando se vuelve a renderizar el corto: va en la dirección para que el móvil no enseñe el antiguo guardado.</summary>
    public string VersionEpisodio => System.IO.File.GetLastWriteTimeUtc(Corto("episodio1.mp4")).Ticks.ToString("x");

    // La música de fondo de la portada: «Lluvia sobre el platanero» grabada 9 dB más baja (−28 LUFS). Apagada mientras no se pida (js/mundo/fondo.js)
    public bool HayFondo => System.IO.File.Exists(Corto("musica/fondo.m4a"));
    public string VersionFondo => System.IO.File.GetLastWriteTimeUtc(Corto("musica/fondo.m4a")).Ticks.ToString("x");
    public IActionResult OnGetFondo() => Fichero("musica/fondo.m4a", "audio/mp4");

    public IActionResult OnGetEpisodio() => Fichero("episodio1.mp4", "video/mp4");
    public IActionResult OnGetCartel() => Fichero("episodio1.jpg", "image/jpeg");

    IActionResult Fichero(string nombre, string tipo)
    {
        var ruta = Corto(nombre);
        if (!System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=86400";
        return new PhysicalFileResult(ruta, tipo) { EnableRangeProcessing = true };   // con rangos: el móvil pide el vídeo a trozos
    }
}
