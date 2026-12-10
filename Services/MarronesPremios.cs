using System.Text.Json;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Premio de la quincena de «Marrones de casa» (del 1 al 15 y del 16 a fin de mes). Uno a elegir (💶 paga o 🏍️ paseo en
/// moto): 2 marrones terminados en la quincena + 1 papel aprobado. Los dos: además, ⭐⭐⭐ de los dos jueces en un papel o
/// en un «Lía a los jueces» de esa quincena (cuenta el día en que se entregó). Javi y Raquel no optan.
/// La elección y el canje (lo marca Javi) van en Config["marrones:premio:{u}:{quincena}"].
/// </summary>
public class MarronesPremios(AppDb db, ConfigService cfg, Marrones mr, MarronesEntregas entregas)
{
    const string Prefijo = "marrones:premio:";
    static readonly JsonSerializerOptions Js = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public class Premio
    {
        public string? Eleccion { get; set; }   // paga · moto (si es uno a elegir)
        public DateTime? Elegido { get; set; }
        public DateTime? Canjeado { get; set; }
    }

    public record Quincena(string Clave, DateOnly Desde, DateOnly Hasta, int Marrones, bool PapelAprobado, bool PapelPendiente,
                           bool Currado, Premio? Premio)
    {
        /// <summary>0 = nada aún · 1 = uno a elegir · 2 = los dos.</summary>
        public int Nivel => Marrones >= 2 && PapelAprobado ? (Currado ? 2 : 1) : 0;
        public bool Canjeado => Premio?.Canjeado != null;
        /// <summary>Lo que hay que pedirle a Javi (null si aún hay que elegir o no hay premio).</summary>
        public string? QueEs => Nivel == 2 ? "las dos: 💶 paga y 🏍️ paseo en moto" : Nivel == 1 && Premio?.Eleccion is { } e ? (e == "moto" ? "🏍️ paseo en moto" : "💶 paga") : null;
    }

    public static string ClaveDe(DateOnly d) => $"{d:yyyy-MM}-{(d.Day <= 15 ? 1 : 2)}";
    public static (DateOnly desde, DateOnly hasta) Rango(string clave)
    {
        var p = clave.Split('-');
        var d = new DateOnly(int.Parse(p[0]), int.Parse(p[1]), p[2] == "1" ? 1 : 16);
        return Marrones.Quincena(d);
    }

    static Premio? Leer(string v)
    {
        if (string.IsNullOrWhiteSpace(v)) return null;
        try { return JsonSerializer.Deserialize<Premio>(v, Js); } catch { return null; }
    }

    static bool En(string dia, DateOnly a, DateOnly b) => DateOnly.TryParse(dia, out var d) && d >= a && d <= b;

    public async Task<Quincena> De(int u, Marrones.Progreso p, List<MarronesEntregas.Entrega> mias, string clave)
    {
        var (a, b) = Rango(clave);
        var enQ = mias.Where(e => En(e.Dia, a, b)).ToList();
        return new Quincena(clave, a, b,
            p.Hechos.Values.Count(h => En(h.F, a, b)),
            enQ.Any(e => e.Tipo == "papel" && e.Aprobada),
            enQ.Any(e => e.Tipo == "papel" && e.Viva && !e.Juzgada),
            enQ.Any(e => e.Currada),
            Leer(await cfg.Get($"{Prefijo}{u}:{clave}")));
    }

    public async Task<Quincena> Actual(int u, Marrones.Progreso p) => await De(u, p, await entregas.De(u), ClaveDe(mr.Hoy));

    /// <summary>Las quincenas en que ha hecho algún marrón (para la ficha y para los jueces).</summary>
    public async Task<List<Quincena>> Todas(int u, Marrones.Progreso p)
    {
        var mias = await entregas.De(u);
        var claves = p.Hechos.Values.Select(h => DateOnly.TryParse(h.F, out var d) ? ClaveDe(d) : null).OfType<string>().Distinct().OrderBy(x => x);
        var r = new List<Quincena>();
        foreach (var k in claves) r.Add(await De(u, p, mias, k));
        return r;
    }

    public async Task<bool> Elegir(int u, Marrones.Progreso p, string eleccion)
    {
        if (eleccion is not ("paga" or "moto")) return false;
        var q = await Actual(u, p);
        if (q.Nivel != 1 || q.Canjeado) return false;
        var pr = q.Premio ?? new Premio();
        pr.Eleccion = eleccion; pr.Elegido = DateTime.UtcNow;
        await cfg.Set($"{Prefijo}{u}:{q.Clave}", JsonSerializer.Serialize(pr, Js));
        return true;
    }

    public async Task Canjear(int u, string clave, bool si)
    {
        var pr = Leer(await cfg.Get($"{Prefijo}{u}:{clave}")) ?? new Premio();
        pr.Canjeado = si ? DateTime.UtcNow : null;
        await cfg.Set($"{Prefijo}{u}:{clave}", JsonSerializer.Serialize(pr, Js));
    }

    public record Conseguido(int U, string Slug, string Nombre, Quincena Q);

    /// <summary>Premios conseguidos por los niños (los más recientes primero), para la página de jueces.</summary>
    public async Task<List<Conseguido>> Conseguidos()
    {
        var r = new List<Conseguido>();
        foreach (var x in await db.Usuarios.AsNoTracking().Where(x => x.Rol != Rol.Invitado && x.Rol != Rol.Admin && x.Rol != Rol.Raquel).ToListAsync())
        {
            if (Marrones.SlugDe(x.Rol) is not { } slug) continue;
            var p = await mr.De(x.Id);
            foreach (var q in await Todas(x.Id, p))
                if (q.Nivel > 0) r.Add(new(x.Id, slug, Marrones.Gente.First(g => g.Slug == slug).Nombre, q));
        }
        return r.OrderBy(c => c.Q.Canjeado).ThenByDescending(c => c.Q.Desde).ToList();
    }
}
