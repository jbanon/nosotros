using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Juegos;

/// <summary>
/// Briska de bolsillo: mascota virtual. La simulación (hambre, ánimo, cacas, sueño, crecer…) va entera en el móvil
/// (`js/bolsillo.js`, con semilla, así dos móviles calculan lo mismo); aquí solo se guarda el estado de cada uno en
/// Config["bolsillo:{id}"] como {rev, e}. El calendario semanal lo pone el servidor (<see cref="CicloBriska"/>). «rev» evita que un móvil pise lo que acaba de guardar otro.
/// </summary>
public class BolsilloModel(AppDb db, Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    static string Clave(int u) => $"bolsillo:{u}";
    public string Datos { get; set; } = "{}";

    static readonly Dictionary<Rol, string> Colores = new()
    {
        [Rol.Admin] = "#4d96ff", [Rol.Raquel] = "#ff5d8f", [Rol.Miranda] = "#2fbf71", [Rol.Aroa] = "#a26bff",
        [Rol.Elsa] = "#f5a524", [Rol.Marcos] = "#ff7a45", [Rol.Naia] = "#1fb5c9",
    };

    static (int Rev, JsonNode? E) Leer(string? v)
    {
        if (string.IsNullOrEmpty(v)) return (0, null);
        try { var n = JsonNode.Parse(v); return ((int?)n?["rev"] ?? 0, n?["e"]); } catch { return (0, null); }
    }

    static long Ahora => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    /// <summary>Para la tarjeta de Juegos: «nacer» si toca que nazca, «despide» si ya es la hora, «llama» si Briska ya pedía algo, o null.</summary>
    public static string? Aviso(string? valor)
    {
        try { return CicloBriska.Aviso(Leer(valor).E, Ahora); } catch { return null; }   // un estado raro no rompe la página de Juegos
    }

    /// <summary>Cuántas ha criado hasta el final de cada forma (perra guía, modelo…), para el Salón de la Fama. Las que se fueron con la abuela no cuentan.</summary>
    public static Dictionary<string, int> Criadas(string? valor)
    {
        try
        {
            return (Leer(valor).E?["hist"] as JsonArray ?? []).Where(h => (string?)h?["forma"] != null && (string?)h["m"] is "gradua" or "campo")
                .GroupBy(h => (string)h!["forma"]!).ToDictionary(g => g.Key, g => g.Count());
        }
        catch { return []; }   // un estado raro no rompe el salón
    }

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var gente = await db.Usuarios.OrderBy(u => u.Id).Select(u => new { u.Id, u.Nombre, u.Rol }).ToListAsync();
        var claves = gente.Select(g => Clave(g.Id)).ToList();
        var guardados = await db.Configs.Where(c => claves.Contains(c.Clave)).ToDictionaryAsync(c => c.Clave, c => c.Valor);
        var (rev, mio) = Leer(guardados.GetValueOrDefault(Clave(Yo)));
        var familia = new List<object>();
        foreach (var g in gente)
        {
            if (g.Id == Yo) continue;
            var (_, e) = Leer(guardados.GetValueOrDefault(Clave(g.Id)));
            if (e == null) continue;
            try
            {
            familia.Add(new
            {
                nombre = g.Nombre, color = Colores.GetValueOrDefault(g.Rol, "#e8b84a"),
                fase = (string?)e["fase"], forma = (string?)e["forma"], gen = (int?)e["gen"] ?? 1,
                nace = (long?)e["nace"] ?? 0, t = (long?)e["t"] ?? 0, fin = e["fin"]?.DeepClone(),
                hist = (e["hist"] as JsonArray)?.Count ?? 0,
                v = (int?)e["v"] ?? 1, cal = e["cal"]?.DeepClone(),
            });
            }
            catch { }   // estado con forma inesperada: esa Briska no sale en la lista
        }
        Datos = JsonSerializer.Serialize(new { rev, estado = mio, familia, ciclo = CicloBriska.ParaMovil(Ahora) });
    }

    /// <summary>La hora y el calendario, para un móvil que vuelve a la página sin recargarla.</summary>
    public IActionResult OnGetCiclo()
    {
        Response.Headers.CacheControl = "no-store";
        return new JsonResult(CicloBriska.ParaMovil(Ahora));
    }

    public record Guardar(int Rev, JsonElement Estado, int V = 1);

    /// <summary>Guarda el estado. Si otro móvil guardó entre medias, devuelve 409 con lo último para seguir desde ahí.</summary>
    public async Task<IActionResult> OnPostGuardar([FromBody] Guardar g)
    {
        var json = g.Estado.GetRawText();
        if (g.Estado.ValueKind != JsonValueKind.Object || json.Length > 40_000) return BadRequest();
        var c = await db.Configs.FindAsync(Clave(Yo));
        var (rev, e) = Leer(c?.Valor);
        if (g.V < CicloBriska.Version)
        {
            bool puede;
            try { puede = CicloBriska.ViejoPuedeGuardar(e, JsonNode.Parse(json)); } catch { puede = false; }
            if (!puede) return new JsonResult(new { rev, estado = CicloBriska.HuevoDeEspera(e, Ahora) }) { StatusCode = 409 };
        }
        if (rev != g.Rev) return new JsonResult(new { rev, estado = e }) { StatusCode = 409 };
        var valor = $"{{\"rev\":{rev + 1},\"e\":{json}}}";
        if (c == null) db.Configs.Add(new Config { Clave = Clave(Yo), Valor = valor }); else c.Valor = valor;
        await db.SaveChangesAsync();
        return new JsonResult(new { rev = rev + 1 });
    }

    public record Final(string Motivo);

    /// <summary>Briska ha llegado al final de su vida en casa (se gradúa o se va a la casita del campo): la tirada del día del dado.</summary>
    public async Task<IActionResult> OnPostFin([FromBody] Final f)
    {
        await marcas.Actividad(Yo, pieza: false);
        var dado = f.Motivo is "gradua" or "campo"
            ? await marcas.Tirar(Yo, "bolsillo", f.Motivo == "gradua" ? "Por graduar a Briska como perra guía" : "Por criar a Briska hasta hacerse mayor")
            : null;
        return new JsonResult(new { dado });
    }
}
