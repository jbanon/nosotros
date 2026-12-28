using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>«La música del patio»: piezas tradicionales chinas con licencia libre (Seed/mundo/china/musica.json y musica/*.m4a; créditos en CREDITOS.md).</summary>
public class MusicaModel(IWebHostEnvironment env) : PageModel
{
    public record Pieza(string Id, string Hanzi, string Titulo, string Instrumento, int Seg, string Nota, string Pulga, string Autor, string Interprete, string Licencia, string Fuente)
    {
        public string Dura => $"{Seg / 60}:{Seg % 60:00}";
        public string LicenciaUrl => Licencia.EndsWith("4.0") ? "https://creativecommons.org/licenses/by-sa/4.0/deed.es" : "https://creativecommons.org/licenses/by-sa/3.0/deed.es";
    }

    static List<Pieza>? _lista;
    public List<Pieza> Lista { get; private set; } = [];

    string Dir => Path.Combine(env.ContentRootPath, "Seed", "mundo", "china");

    List<Pieza> Leer() => _lista ??= JsonSerializer.Deserialize<List<Pieza>>(System.IO.File.ReadAllText(Path.Combine(Dir, "musica.json")),
        new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? [];

    public void OnGet() => Lista = Leer();
    /// <summary>Cambia cuando se vuelve a codificar la pieza: va en la dirección para que el móvil no siga con la guardada.</summary>
    public string Version(string id) => System.IO.File.GetLastWriteTimeUtc(Path.Combine(Dir, "musica", id + ".m4a")).Ticks.ToString("x");

    /// <summary>El sonido de una pieza, con rangos (el móvil lo pide a trozos). Solo con sesión, como toda la app.</summary>
    public IActionResult OnGetPieza(string id)
    {
        if (Leer().All(p => p.Id != id)) return NotFound();
        var ruta = Path.Combine(Dir, "musica", id + ".m4a");
        if (!System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return new PhysicalFileResult(ruta, "audio/mp4") { EnableRangeProcessing = true };
    }
}
