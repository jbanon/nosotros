using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>Portada de «Marrones de casa»: quién juega, el camino al premio, temporadas, fichas, disfrazados y álbum.</summary>
public class IndexModel(MR mr) : PageModel
{
    public record FilaMarron(MarronesContenido.Marron M, string Estado);   // hecho · nuevo · abierto · cerrado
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

        var siguiente = C.Todos.FirstOrDefault(m => !Prog.Hechos.ContainsKey(m.Id));
        TemporadaActual = siguiente?.Temporada ?? C.Temporadas.LastOrDefault()?.Numero ?? 1;
        foreach (var t in C.Temporadas)
            Filas[t.Numero] = t.Marrones.Select(m => new FilaMarron(m,
                Prog.Hechos.ContainsKey(m.Id) ? "hecho" : m == siguiente ? "nuevo" : mr.Abierto(User, Prog, m) ? "abierto" : "cerrado")).ToList();

        var hoy = Reloj.Hoy;
        EnQuincena = MR.HechosEnQuincena(Prog, hoy);
        DiasQuedan = MR.Quincena(hoy).hasta.DayNumber - hoy.DayNumber + 1;
        Revelacion = Explora || mr.TodoHecho(Prog);

        AlbumJson = MarronesContenido.JsonScript(C.Cartas.Values.Select(c =>
        {
            var mia = Prog.Cartas.Contains(c.Id);
            return new { id = c.Id, emo = c.Emo, nom = mia || Explora ? c.Nom : null, txt = mia || Explora ? c.Txt : null, t = c.Temporada, n = c.N, mia };
        }).ToList());
        return Page();
    }

    public bool FichaAbierta(MarronesContenido.Temporada t) => Explora || mr.TemporadaHecha(Prog, t);
    /// <summary>Las pistas de un disfrazado se ven cuando ya has empezado su temporada.</summary>
    public bool PistasVisibles(MarronesContenido.Temporada t) => Explora || t.Marrones.Any(m => Prog.Hechos.ContainsKey(m.Id));
}
