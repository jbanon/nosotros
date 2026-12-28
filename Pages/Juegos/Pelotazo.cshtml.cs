using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Caos familiar (antes «¡Pelotazo!»; la ruta y el id «pelotazo» se quedan): Elsa tira balones con un tirachinas
/// gigante a las torres donde se han subido los demás (sus caricaturas de Marrones). Motor en js/tirachinas/ (física con Planck.js,
/// motor, tema y niveles JSON); la página en js/pelotazo.js. Aquí se leen los récords («pelotazo», pts) y se sirven
/// las imágenes de los tiradores con sesión (viven en Seed/pensar/img, fuera de wwwroot, como las caras).</summary>
public class PelotazoModel(Marcas marcas, Love.Services.Marrones mr) : PageModel
{
    /// <summary>Una pantalla se abre al superar la anterior (tener récord en ella); Javi las tiene todas.</summary>
    public record Pantalla(int N, string Id, string Emoji, string Nombre, int? Record, bool Abierta = true);
    public static readonly Pantalla[] Pantallas = [new(1, "pelotazo", "🌙", "Torres de medianoche", null), new(2, "pelotazo2", "🧨", "El fuerte de los petardos", null),
        new(3, "pelotazo3", "🎈", "La torre de cristal", null),
        new(4, "pelotazo4", "🪨", "Torres en el aire", null),
        new(5, "pelotazo5", "🏰", "La muralla vieja", null), new(6, "pelotazo6", "🎆", "La traca de fin de año", null),
        new(7, "pelotazo7", "😴", "Tres balones y a dormir", null)];
    /// <summary>Puntos para 2 y 3 estrellas en cada pantalla (también en el js).</summary>
    public static readonly int[][] Estrellas = [[60000, 80000], [48000, 58000], [46000, 55000], [50000, 62000], [50000, 62000], [52000, 64000], [30000, 38000]];
    /// <summary>Los rivales posibles (la familia); el tirador activo nunca sale de rival (el js lo cambia por Elsa).</summary>
    public static readonly string[] Rivales = ["javi", "raquel", "naia", "marcos", "miranda", "aroa", "elsa"];
    /// <summary>Tiradores: Elsa desde el principio; los demás se abren al superar una pantalla (tener récord en ella).
    /// Javi los tiene todos. Sus medidas, frases y poder están en js/tirachinas/tema-elsa.js; la imagen, en
    /// Seed/pensar/img/tirador-{id}.webp (fuera de wwwroot: se sirve solo con sesión).</summary>
    public record Tirador(string Id, string Nombre, int? Superar, string Poder);
    public static readonly Tirador[] Tiradores = [new("elsa", "Elsa", null, "Acelerón"), new("aroa", "Aroa", 1, "En picado"), new("naia", "Naia", 2, "Rebote"), new("marcos", "Marcos", 3, "Triple"), new("miranda", "Miranda", 4, "Balón gigante")];
    public record TiradorVista(string Id, string Nombre, int? Superar, string Poder, string Url, bool Abierto);
    public List<TiradorVista> ListaTiradores { get; } = [];

    public List<Pantalla> Lista { get; } = [];
    public string Gente { get; private set; } = "[]";
    public Dictionary<string, string> Caras { get; } = [];

    public async Task OnGetAsync()
    {
        var f = await marcas.FichaDe(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
        foreach (var p in Pantallas)
            Lista.Add(p with { Record = f.J.TryGetValue(p.Id, out var m) && m.F != null ? m.M : null,
                Abierta = p.N == 1 || User.EsAdmin() || Lista[p.N - 2].Record != null });
        foreach (var g in Love.Services.Marrones.Gente) Caras[g.Slug] = mr.UrlCara(g.Slug);
        foreach (var t in Tiradores)
            ListaTiradores.Add(new(t.Id, t.Nombre, t.Superar, t.Poder, UrlTirador(mr, t.Id), TieneTirador(t, f, User.EsAdmin())));
        Gente = JsonSerializer.Serialize(Love.Services.Marrones.Gente.Where(g => Rivales.Contains(g.Slug))
            .Select(g => new { slug = g.Slug, nombre = g.Nombre, color = g.Color, cara = Caras[g.Slug] }));
    }

    /// <summary>Un tirador tirando de la goma (recorte de su caricatura de cuerpo entero), solo con sesión.</summary>
    public IActionResult OnGetTirador(string id)
    {
        if (!Tiradores.Any(t => t.Id == id)) return NotFound();
        var ruta = RutaTirador(mr, id);
        if (!System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(ruta, "image/webp");
    }
    static string RutaTirador(Love.Services.Marrones mr, string id) => Path.Combine(mr.CarpetaCaras, $"tirador-{id}.webp");
    /// <summary>¿Lo tiene abierto alguien? (También para el Salón de la Fama.)</summary>
    public static bool TieneTirador(Tirador t, Marcas.Ficha f, bool admin) =>
        t.Superar is not int n || admin || (n <= Pantallas.Length && f.J.TryGetValue(Pantallas[n - 1].Id, out var m) && m.F != null);
    public static string UrlTirador(Love.Services.Marrones mr, string id) => $"/Juegos/Pelotazo?handler=Tirador&id={id}&v={System.IO.File.GetLastWriteTimeUtc(RutaTirador(mr, id)).Ticks:x}";
    /// <summary>Versión de los niveles JSON (para que el móvil no tire de la caché vieja).</summary>
    public string VersionNiveles(IWebHostEnvironment env) =>
        Directory.GetFiles(Path.Combine(env.WebRootPath, "js", "tirachinas", "niveles"), "*.json").Max(f => System.IO.File.GetLastWriteTimeUtc(f)).Ticks.ToString("x");

    public static int EstrellasDe(int n, int puntos) =>
        puntos <= 0 ? 0 : puntos >= Estrellas[n - 1][1] ? 3 : puntos >= Estrellas[n - 1][0] ? 2 : 1;
}
