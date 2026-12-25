using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Arte;

/// <summary>"Disfruta la vista": lo de esta semana (capítulo del domingo y obra del miércoles) y el índice de colecciones por temas, con las obras sueltas aparte.</summary>
public class IndexModel(ArteService arte) : PageModel
{
    public List<(Obra obra, DateOnly fecha)> Publicadas { get; set; } = new();
    public (Obra obra, DateOnly fecha)? Semana { get; set; }
    public DateOnly? Proxima { get; set; }
    public int Favoritas => Publicadas.Count(p => p.obra.Favorita);
    /// <summary>Capítulos publicados (del más reciente al más antiguo) y el de esta semana, si toca capítulo.</summary>
    public List<(Capitulo cap, DateOnly fecha)> Capitulos { get; set; } = new();
    public (Capitulo cap, DateOnly fecha)? CapituloSemana { get; set; }
    /// <summary>El índice: todos los capítulos con su domingo, también los que faltan por salir. Los que están en preparación, solo para Javi.</summary>
    public List<(Capitulo cap, DateOnly? fecha)> Coleccion { get; set; } = new();

    public async Task OnGet()
    {
        var hoy = Reloj.Hoy;
        Publicadas = await arte.Publicadas(hoy);
        Semana = Publicadas.Cast<(Obra, DateOnly)?>().FirstOrDefault(p => ArteService.DeEstaSemana(p!.Value.Item2, hoy));
        Capitulos = await arte.CapitulosPublicados(hoy);
        CapituloSemana = Capitulos.Cast<(Capitulo, DateOnly)?>().FirstOrDefault(p => ArteService.DeEstaSemana(p!.Value.Item2, hoy));
        Coleccion = (await arte.Coleccion()).Where(x => x.fecha != null || User.EsAdmin()).ToList();
        var cal = (await arte.Calendario()).Values.Concat((await arte.CalendarioCapitulos()).Values);
        Proxima = cal.Where(f => f > hoy).OrderBy(f => f).Cast<DateOnly?>().FirstOrDefault();
    }
}
