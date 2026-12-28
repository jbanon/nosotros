using System.Security.Claims;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Mundo;

/// <summary>La prueba de la memoria de China: la historia en ocho capítulos con fotos (Seed/mundo/china/historia, se leen en /Mundo/Leer). Leerlos todos da la Briska Rey Mono.</summary>
public class HistoriaModel(MundoBriska mundo, Briskas briskas) : PageModel
{
    /// <summary>El país de la página. Las de otros países heredan de este modelo y lo cambian.</summary>
    public virtual MundoBriska.Pais Pais => MundoBriska.China;
    public List<(MundoBriska.Lectura L, int Minutos, bool Leido)> Lista { get; private set; } = [];
    public (Briskas.Briska B, string? Img, bool Mia) Mono { get; private set; }
    public bool Superada => Lista.Count > 0 && Lista.All(c => c.Leido);
    /// <summary>Acaba de ganar la Briska Rey Mono (viene del último capítulo).</summary>
    public bool Nueva { get; private set; }

    public async Task OnGetAsync(bool nueva = false)
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var h = await mundo.Hecho(yo);
        Lista = MundoBriska.De(Pais, "historia").Select(l => (l, mundo.Texto(l).Minutos, h.Contains(l.Id))).ToList();
        var b = Pais.Briska(Pais.Prueba("historia").Premio!);
        var mia = (await briskas.Desbloqueadas(yo)).Contains(b.Id);
        Mono = (b, briskas.Imagen(b), mia);
        Nueva = nueva && mia;
    }
}
