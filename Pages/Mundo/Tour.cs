using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>
/// El paseo por un país («parada estándar», ver .arq/borradores/ruta-mundo.md): ocho o diez fotos libres comentadas, para verlas
/// seguidas en unos cinco minutos. Los datos están en Seed/mundo/{país}/tour.json y las imágenes en
/// wwwroot/img/mundo/{país}/tour/{id}.webp. Cada país tiene su página (con su texto) y su modelo, que hereda de este y dice qué país es.
/// </summary>
public abstract class TourModel(IWebHostEnvironment env) : PageModel
{
    public record Lamina(string Id, string Titulo, string Lugar, string Texto, string Pulga, int W, int H, string Autor, string Licencia, string Fuente)
    {
        /// <summary>La página de la licencia, deducida de su nombre («CC BY-SA 4.0», «CC BY 2.0», «CC0»…). Null si no es de Creative Commons.</summary>
        public string? LicenciaUrl
        {
            get
            {
                if (Licencia == "CC0") return "https://creativecommons.org/publicdomain/zero/1.0/deed.es";
                var p = Licencia.Split(' ');
                return p.Length == 3 && p[0] == "CC" ? $"https://creativecommons.org/licenses/{p[1].ToLowerInvariant()}/{p[2]}/deed.es" : null;
            }
        }
    }
    record Fichero(List<Lamina> Laminas);

    public abstract MundoBriska.Pais Pais { get; }
    static readonly System.Collections.Concurrent.ConcurrentDictionary<string, List<Lamina>> _todas = new();
    public List<Lamina> Laminas { get; private set; } = [];
    public string Imagen(Lamina l) => $"/img/mundo/{Pais.Id}/tour/{l.Id}.webp";

    /// <summary>Si el país aún no tiene paseo (falta su tour.json), la página no existe.</summary>
    public Microsoft.AspNetCore.Mvc.IActionResult OnGet()
    {
        var fichero = Path.Combine(Pais.Carpeta(env), "tour.json");
        if (!_todas.ContainsKey(Pais.Id) && !System.IO.File.Exists(fichero)) return NotFound();
        Laminas = _todas.GetOrAdd(Pais.Id, _ =>
            JsonSerializer.Deserialize<Fichero>(System.IO.File.ReadAllText(fichero), new JsonSerializerOptions(JsonSerializerDefaults.Web))?.Laminas ?? []);
        return Page();
    }
}
