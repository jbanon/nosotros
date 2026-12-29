using System.Security.Claims;
using Love.Data;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Mundo.Espana;

/// <summary>El torneo de la vuelta a casa: la tarjeta de casillas de quien entra, las Briskas en juego y la tabla de la casa.
/// No se juega aquí: cada casilla lleva a su juego, y se sella sola al cumplir su reto (<see cref="TorneoEspana"/>).</summary>
[SoloAbierto("espana")]
public class TorneoModel(TorneoEspana torneo, Briskas briskas, AppDb db) : PageModel
{
    public MundoBriska.Pais Pais => MundoBriska.Espana;
    public record Fila(TorneoEspana.Casilla C, string? Dia);
    public List<Fila> Casillas { get; private set; } = [];
    public int Llevo => Casillas.Count(c => c.Dia != null);
    public bool Superada => Llevo >= TorneoEspana.CasillasPrueba;
    public List<(int Casillas, Briskas.Briska B, string? Img, bool Mia)> Premios { get; private set; } = [];
    /// <summary>La tabla de la casa: quien lleva alguna casilla, de más a menos (a igualdad, quien llegó antes).</summary>
    public List<(string Nombre, string Color, int Casillas, bool Yo)> Tabla { get; private set; } = [];
    /// <summary>Casillas que ha sellado al menos uno de la casa.</summary>
    public int EntreTodos { get; private set; }

    public async Task OnGetAsync()
    {
        var yo = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var usuarios = await db.Usuarios.OrderBy(u => u.Id).Select(u => new { u.Id, u.Nombre, u.Rol }).ToListAsync();
        var tarjetas = await torneo.DeTodos(usuarios.Select(u => u.Id));
        var mia = tarjetas.GetValueOrDefault(yo) ?? new();
        Casillas = TorneoEspana.Casillas.Select(c => new Fila(c, mia.C.GetValueOrDefault(c.Juego.Id))).ToList();
        var mias = await briskas.Desbloqueadas(yo);
        Premios = TorneoEspana.Premios.Select(p => (p.Casillas, Pais.Briska(p.Briska), briskas.Imagen(Pais.Briska(p.Briska)), mias.Contains(p.Briska))).ToList();
        Tabla = usuarios.Where(u => tarjetas.ContainsKey(u.Id))
            .Select(u => (u, t: tarjetas[u.Id])).OrderByDescending(x => x.t.C.Count).ThenBy(x => x.t.C.Values.Max())
            .Select(x => (x.u.Nombre, Marcas.ColorDe(x.u.Rol), x.t.C.Count, x.u.Id == yo)).ToList();
        EntreTodos = tarjetas.Values.SelectMany(t => t.C.Keys).Distinct().Count(k => TorneoEspana.Casillas.Any(c => c.Juego.Id == k));
    }

    public static string Dia(string d) => DateTime.TryParse(d, out var f) ? f.ToString("d 'de' MMMM", new System.Globalization.CultureInfo("es-ES")) : d;
}
