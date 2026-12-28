using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>La música de un país (la página es «La música del patio», de China; la de Japón, «La música de la escalera», hereda de este modelo): piezas tradicionales con licencia libre (Seed/mundo/{país}/musica.json y musica/*.m4a; créditos en CREDITOS.md).</summary>
public class MusicaModel(IWebHostEnvironment env) : PageModel
{
    public record Pieza(string Id, string Hanzi, string Titulo, string Instrumento, int Seg, string Nota, string Pulga, string Autor, string Interprete, string Licencia, string Fuente)
    {
        public string Dura => $"{Seg / 60}:{Seg % 60:00}";
        public string LicenciaUrl
        {
            get
            {
                if (Licencia == "CC0") return "https://creativecommons.org/publicdomain/zero/1.0/deed.es";
                if (Licencia == "Dominio público") return "https://creativecommons.org/publicdomain/mark/1.0/deed.es";
                var p = Licencia.Split(' ');   // «CC BY-SA 4.0», «CC BY 3.0», «CC BY-SA 2.5»…
                return p.Length == 3 && p[0] == "CC" ? $"https://creativecommons.org/licenses/{p[1].ToLowerInvariant()}/{p[2]}/deed.es" : "https://creativecommons.org/licenses/by-sa/3.0/deed.es";
            }
        }
        /// <summary>Dónde está publicada la grabación, para el enlace del crédito.</summary>
        public string Sitio => Fuente.Contains("archive.org") ? "Internet Archive" : "Wikimedia Commons";
    }

    /// <summary>El país de la página. Las de otros países heredan de este modelo y lo cambian.</summary>
    public virtual Love.Services.MundoBriska.Pais Pais => Love.Services.MundoBriska.China;
    static readonly System.Collections.Concurrent.ConcurrentDictionary<string, List<Pieza>> _listas = new();
    public List<Pieza> Lista { get; private set; } = [];

    string Dir => Pais.Carpeta(env);

    List<Pieza> Leer() => _listas.GetOrAdd(Pais.Id, _ => JsonSerializer.Deserialize<List<Pieza>>(System.IO.File.ReadAllText(Path.Combine(Dir, "musica.json")),
        new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? []);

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
