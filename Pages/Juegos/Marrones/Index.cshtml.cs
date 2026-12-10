using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Portada de «Marrones de casa»: quién juega, el camino al premio, temporadas, fichas, disfrazados y álbum.</summary>
public class IndexModel(MR mr, MarronesEntregas entregas, MarronesPremios premios) : PageModel
{
    public record FilaMarron(MarronesContenido.Marron M, string Estado);   // hecho · nuevo · abierto · repaso · fecha · orden
    public record Jugador(MR.Persona P, int Hechos, int Cartas, int Cocos, bool Cara, bool Yo);

    public MarronesContenido C => mr.C;
    public bool Explora { get; private set; }
    public MR.Progreso Prog { get; private set; } = new();
    public List<Jugador> Familia { get; } = [];
    public Dictionary<int, List<FilaMarron>> Filas { get; } = [];
    public int TemporadaActual { get; private set; } = 1;
    public int EnQuincena { get; private set; }
    public int DiasQuedan { get; private set; }
    public bool Revelacion { get; private set; }
    public int? Repaso { get; private set; }
    public int PorJuzgar { get; private set; }
    /// <summary>Temporada terminada cuyo cierre aún no ha visto.</summary>
    public int? Cierre { get; private set; }
    /// <summary>Marrones con un papel o escrito tirado a la papelera, a repetir.</summary>
    public HashSet<string> ARepetir { get; private set; } = [];
    /// <summary>La quincena en curso (null para Javi y Raquel, que no optan a premio).</summary>
    public MarronesPremios.Quincena? Quincena { get; private set; }
    public List<MarronesPremios.Quincena>? Premios { get; private set; }
    public DateOnly Hoy { get; private set; }
    /// <summary>«el día 16» si es este mes; si no, «el 1 de enero».</summary>
    public string CuandoAbre(MarronesContenido.Marron m) => CuandoAbre(MR.AbreEl(m), Hoy);
    public static string CuandoAbre(DateOnly d, DateOnly hoy) =>
        d.Month == hoy.Month && d.Year == hoy.Year ? $"el día {d.Day}" : d.ToString("'el' d 'de' MMMM", new System.Globalization.CultureInfo("es-ES"));
    public string[] ConCara { get; private set; } = [];
    public string AlbumJson { get; private set; } = "[]";

    public async Task<IActionResult> OnGet()
    {
        if (!await mr.Puede(User)) return Redirect("/Juegos");
        Explora = MR.Explora(User);
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        Prog = await mr.De(yo);
        ConCara = mr.ConCara();
        var miSlug = Enum.TryParse<Love.Models.Rol>(User.FindFirstValue(ClaimTypes.Role), out var rol) ? MR.SlugDe(rol) : null;
        var todos = await mr.DeTodos();
        foreach (var g in MR.Gente)
        {
            var p = g.Slug == miSlug ? Prog : todos[g.Slug];
            Familia.Add(new(g, p.Hechos.Count, p.Cartas.Count, p.Cocos, ConCara.Contains(g.Slug), g.Slug == miSlug));
        }

        var estados = C.Todos.ToDictionary(m => m.Id, m => mr.Estado(User, Prog, m));
        var siguiente = C.Todos.FirstOrDefault(m => estados[m.Id] is "abierto" or "repaso");
        TemporadaActual = (siguiente ?? C.Todos.FirstOrDefault(m => estados[m.Id] != "hecho"))?.Temporada ?? C.Temporadas.LastOrDefault()?.Numero ?? 1;
        foreach (var t in C.Temporadas)
            Filas[t.Numero] = t.Marrones.Select(m => new FilaMarron(m,
                estados[m.Id] == "abierto" && m == siguiente ? "nuevo" : estados[m.Id])).ToList();
        Repaso = mr.RepasoPendiente(User, Prog);
        if (!Explora) { Quincena = await premios.Actual(yo, Prog); Premios = await premios.Todas(yo, Prog); }
        if (!Explora) Cierre = mr.CierrePendiente(Prog);
        ARepetir = (await entregas.De(yo)).Where(e => !e.Viva && e.Tirada != null).Select(e => e.M).ToHashSet();
        if (Explora) PorJuzgar = (await entregas.PorJuzgar(User.EsAdmin() ? "javi" : "raquel")).Count;

        var hoy = mr.Hoy;
        Hoy = hoy;
        EnQuincena = MR.HechosEnQuincena(Prog, hoy);
        DiasQuedan = MR.Quincena(hoy).hasta.DayNumber - hoy.DayNumber + 1;
        Revelacion = Explora || mr.TodoHecho(Prog);

        AlbumJson = MarronesContenido.JsonScript(C.Cartas.Values.Select(c =>
        {
            var mia = Prog.Cartas.Contains(c.Id);
            return new { id = c.Id, emo = c.Emo, nom = mia || Explora ? c.Nom : null, txt = mia || Explora ? c.Txt : null, ej = mia || Explora ? c.Ej : null, t = c.Temporada, n = c.N, mia };
        }).ToList());
        return Page();
    }

    public async Task<IActionResult> OnPostElegir(string eleccion)
    {
        if (!await mr.Puede(User) || MR.Explora(User)) return Forbid();
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await premios.Elegir(yo, await mr.De(yo), eleccion);
        return Redirect("/Juegos/Marrones#premio");
    }

    public bool FichaAbierta(MarronesContenido.Temporada t) => Explora || mr.TemporadaHecha(Prog, t);
    /// <summary>Las pistas de un disfrazado se ven cuando ya has empezado su temporada.</summary>
    public bool PistasVisibles(MarronesContenido.Temporada t) => Explora || t.Marrones.Any(m => Prog.Hechos.ContainsKey(m.Id));
}
