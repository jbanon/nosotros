using System.Security.Claims;
using Love.Data;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Mundo.Espana;

/// <summary>El torneo de la vuelta a casa: la tarjeta de casillas de quien entra, las Briskas en juego y la tabla de la casa.
/// No se juega aquí: cada casilla lleva a su juego, y se sella sola al cumplir su reto (<see cref="TorneoEspana"/>).</summary>
[SoloAbierto("espana")]
public class TorneoModel(TorneoEspana torneo, Briskas briskas, AppDb db, IWebHostEnvironment env) : PageModel
{
    public MundoBriska.Pais Pais => MundoBriska.Espana;
    public record Fila(TorneoEspana.Casilla C, string? Dia);
    public List<Fila> Casillas { get; private set; } = [];
    public int Llevo => Casillas.Count(c => c.Dia != null);
    public bool Superada => Llevo >= TorneoEspana.CasillasPrueba;
    public List<(int Casillas, Briskas.Briska B, string? Img, bool Mia)> Premios { get; private set; } = [];
    /// <summary>La tabla de la casa: solo la familia (los invitados tienen su tarjeta, pero no salen aquí), de más a menos casillas.
    /// Quien empata comparte puesto: no se desempata por nada (Arq).</summary>
    public List<(int Puesto, string Nombre, string Color, int Casillas, bool Yo)> Tabla { get; private set; } = [];
    /// <summary>Casillas que ha sellado al menos uno de la familia.</summary>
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
        // En desarrollo entran también los usuarios de prueba (que son invitados), para poder ver la tabla sin sembrar a nadie de la familia.
        var casa = usuarios.Where(u => (u.Rol != Models.Rol.Invitado || (env.IsDevelopment() && u.Nombre.StartsWith("I-Prueba"))) && tarjetas.ContainsKey(u.Id))
            .Select(u => (u, n: tarjetas[u.Id].C.Keys.Count(k => TorneoEspana.Casillas.Any(c => c.Juego.Id == k)))).Where(x => x.n > 0).ToList();
        Tabla = casa.OrderByDescending(x => x.n).ThenBy(x => x.u.Nombre, StringComparer.Create(new System.Globalization.CultureInfo("es-ES"), true))
            .Select(x => (1 + casa.Count(o => o.n > x.n), x.u.Nombre, Marcas.ColorDe(x.u.Rol), x.n, x.u.Id == yo)).ToList();
        EntreTodos = casa.SelectMany(x => tarjetas[x.u.Id].C.Keys).Distinct().Count(k => TorneoEspana.Casillas.Any(c => c.Juego.Id == k));
    }

    /// <summary>Solo en desarrollo (tools/mundo/torneo-prueba.sh): sella las «n» primeras casillas que falten, por el mismo camino que una
    /// partida de verdad (<see cref="TorneoEspana.Sellar"/>), para probar las 12, las 18 y las 24 sin ganar los 24 juegos. «u» siembra a otra
    /// persona, para ver la tabla con dos: solo vale un usuario de pruebas (nombre «I-Prueba…»), nunca uno de la familia. En producción no existe: 404.</summary>
    public async Task<Microsoft.AspNetCore.Mvc.IActionResult> OnPostSembrarAsync(int n, string? u)
    {
        if (!env.IsDevelopment()) return NotFound();
        var quien = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (u != null)
        {
            var pruebas = await db.Usuarios.Where(x => x.Nombre.StartsWith("I-Prueba")).Select(x => new { x.Id, x.Nombre }).ToListAsync();
            var otro = pruebas.FirstOrDefault(x => x.Nombre == u);
            if (otro == null) return BadRequest("Usuarios de prueba: " + string.Join(", ", pruebas.Select(x => x.Nombre)));
            quien = otro.Id;
        }
        var t = await torneo.De(quien);
        var hechas = new List<object>();
        foreach (var c in TorneoEspana.Casillas.Where(c => !t.C.ContainsKey(c.Juego.Id)).Take(Math.Clamp(n, 0, 24)))
        {
            var s = await torneo.Sellar(quien, c.Juego.Id);
            if (s != null) hechas.Add(new { pais = s.Casilla.Pais.Nombre, llevo = s.Llevo, prueba = s.Prueba, briskas = s.Briskas.Select(b => b.Nombre) });
        }
        return new Microsoft.AspNetCore.Mvc.JsonResult(hechas);
    }

    public bool EnDesarrollo => env.IsDevelopment();
    public static string Dia(string d) => DateTime.TryParse(d, out var f) ? f.ToString("d 'de' MMMM", new System.Globalization.CultureInfo("es-ES")) : d;
}
