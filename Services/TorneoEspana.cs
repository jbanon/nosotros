using System.Text.Json;
using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// El torneo de la vuelta a casa: la prueba de reflejos de España (Arq, 2026-12-29). Una tarjeta con una casilla por cada país del
/// viaje, la de su juego. Una casilla se sella al cumplir, con España ya abierta, el reto del día que ese juego tiene desde siempre
/// (<see cref="Marcas.Juego.Reto"/>): no toca ningún juego, se engancha en <see cref="Marcas.Apuntar"/>. Con
/// <see cref="CasillasPrueba"/> casillas se supera la prueba; hay Briskas a las 6, 12, 18 y todas. Se queda abierto para siempre.
/// Lo de cada uno se guarda en Config («mundo-torneo-espana:{u}»), sin tabla propia.
/// </summary>
public class TorneoEspana(AppDb db, MundoBriska mundo, Briskas briskas)
{
    public const int CasillasPrueba = 12;
    static MundoBriska.Pais Pais => MundoBriska.Espana;

    public record Casilla(MundoBriska.Pais Pais, Marcas.Juego Juego);
    /// <summary>Lo que acaba de pasar al sellar: la casilla, cuántas lleva, las Briskas que llegan con ella y si con esta se supera la prueba.</summary>
    public record Sellada(Casilla Casilla, int Llevo, int Total, List<Briskas.Briska> Briskas, bool Prueba);

    /// <summary>Una por país, en el orden de la ruta: su primer juego con reto (Egipto, la antecámara; Francia, el solitario).</summary>
    public static readonly Lazy<Casilla[]> DeLaRuta = new(() => MundoBriska.Paises.Where(p => p != Pais)
        .Select(p => (p, j: p.Juegos.Concat(p.JuegosYaAbiertos).Select(Marcas.Buscar).FirstOrDefault(j => j?.Reto != null)))
        .Where(x => x.j != null).Select(x => new Casilla(x.p, x.j!)).ToArray());
    public static Casilla[] Casillas => DeLaRuta.Value;

    /// <summary>Casillas que hacen falta para cada Briska del torneo; la última, todas.</summary>
    public static (int Casillas, string Briska)[] Premios => [(6, "maleta"), (CasillasPrueba, "medallas"), (18, "copa"), (Casillas.Length, "invicta")];

    /// <summary>Casilla (id del juego) → día en que se selló (yyyy-MM-dd).</summary>
    public class Tarjeta { public Dictionary<string, string> C { get; set; } = new(); }

    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    static readonly SemaphoreSlim turno = new(1, 1);   // sellar, de uno en uno: dos partidas a la vez no se pisan la tarjeta
    static string Clave(int u) => Pais.Clave("torneo", u);

    public async Task<Tarjeta> De(int u)
    {
        var v = (await db.Configs.FindAsync(Clave(u)))?.Valor;
        if (string.IsNullOrEmpty(v)) return new();
        try { return JsonSerializer.Deserialize<Tarjeta>(v, Opc) ?? new(); } catch { return new(); }
    }

    /// <summary>Las tarjetas de todos los que llevan alguna casilla (para la tabla de la casa).</summary>
    public async Task<Dictionary<int, Tarjeta>> DeTodos(IEnumerable<int> usuarios)
    {
        var r = new Dictionary<int, Tarjeta>();
        foreach (var u in usuarios) { var t = await De(u); if (t.C.Count > 0) r[u] = t; }
        return r;
    }

    /// <summary>Se llama al cumplir el reto de un juego. Sella su casilla si España está abierta, el juego es del viaje y aún no la tenía;
    /// si no, null. Da las Briskas que toquen y, al llegar a <see cref="CasillasPrueba"/>, marca la prueba.</summary>
    public async Task<Sellada?> Sellar(int u, string juego)
    {
        if (!Pais.YaAbierto) return null;
        var casilla = Casillas.FirstOrDefault(c => c.Juego.Id == juego);
        if (casilla == null) return null;
        await turno.WaitAsync();
        try
        {
            var t = await De(u);
            if (!t.C.TryAdd(juego, Reloj.Hoy.ToString("yyyy-MM-dd"))) return null;
            var v = JsonSerializer.Serialize(t, Opc);
            var c = await db.Configs.FindAsync(Clave(u));
            if (c == null) db.Configs.Add(new Config { Clave = Clave(u), Valor = v }); else c.Valor = v;
            await db.SaveChangesAsync();
            var llevo = t.C.Count;
            var nuevas = new List<Briskas.Briska>();
            foreach (var (n, id) in Premios)
                if (llevo >= n && await briskas.Desbloquear(u, id)) nuevas.Add(Pais.Briska(id));
            var prueba = llevo >= CasillasPrueba && await mundo.Marcar(u, Pais.Marca("arcade"));
            return new(casilla, llevo, Casillas.Length, nuevas, prueba);
        }
        finally { turno.Release(); }
    }
}
