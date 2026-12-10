using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>
/// Cierre de temporada: «Lo que te llevas de esta temporada». Sale una vez al terminar su 4.º marrón (aviso en la portada
/// y botón en la pantalla final) y se vuelve a abrir desde la ficha. Javi y Raquel, cuando quieran.
/// </summary>
public class CierreModel(MR mr, MarronesEntregas entregas) : PageModel
{
    public MarronesContenido C => mr.C;
    public MarronesContenido.Temporada T { get; private set; } = null!;
    public MR.Progreso P { get; private set; } = new();
    public bool Explora => MR.Explora(User);
    public int Yo { get; private set; }
    public DateOnly Hoy => mr.Hoy;
    public record Fila(MarronesContenido.Marron M, MR.Hecho? H, List<MarronesContenido.Carta> Cartas, int? Liante,
                       MarronesEntregas.Entrega? Papel, MarronesEntregas.Entrega? Escrito);
    public List<Fila> Filas { get; } = [];

    public async Task<IActionResult> OnGet(int t)
    {
        if (!await mr.Puede(User)) return Redirect("/Juegos");
        if (C.Temporadas.FirstOrDefault(x => x.Numero == t) is not { } temp) return NotFound();
        Yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        P = await mr.De(Yo);
        if (!Explora && !mr.TemporadaHecha(P, temp)) return Redirect("/Juegos/Marrones");
        T = temp;
        var mias = await entregas.De(Yo);
        foreach (var m in temp.Marrones)
            Filas.Add(new(m, P.Hechos.GetValueOrDefault(m.Id),
                m.Cartas.Where(P.Cartas.Contains).Select(id => C.Cartas.GetValueOrDefault(id)).OfType<MarronesContenido.Carta>().ToList(),
                P.LianteCocos.TryGetValue(m.Id, out var lc) ? lc : null,
                mias.FirstOrDefault(e => e.M == m.Id && e.Tipo == "papel"), mias.FirstOrDefault(e => e.M == m.Id && e.Tipo == "escrito")));
        if (!Explora) await mr.CierreVisto(Yo, t);
        return Page();
    }

    public int Cocos => Filas.Sum(f => (f.H?.Cocos ?? 0) + (f.Liante ?? 0));
    public string S(string k) => T.Ficha[k]?.GetValue<string>() ?? "";
    public List<string> Claves => (T.Ficha["claves"] as System.Text.Json.Nodes.JsonArray)?.Select(x => x!.GetValue<string>()).ToList() ?? [];
    public MarronesContenido.Temporada? Siguiente => C.Temporadas.FirstOrDefault(x => x.Numero == T.Numero + 1);

    public static string Liante(int? c) => c switch
    {
        null => "No llegaste a hablar con él (sigue esperándote)",
        >= 3 => "🛡️ Le aguantaste",
        >= 1 => "🤝 Empate",
        _ => "🌀 Te lió… esta vez",
    };
}
