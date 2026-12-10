using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>
/// Un marrón: escena (pillar), grupo, dilema, escala y ráfaga, en el orden del JSON. Todo se juega en el móvil
/// (js/marrones.js); aquí se guarda al acabar (cartas, cocos, aciertos a la primera) y, sobre la marcha, las
/// elecciones de los dilemas y las escalas, para enseñar lo que eligió el resto de la familia.
/// </summary>
public class JugarModel(MR mr, MarronesEntregas entregas, MarronesPremios premios) : PageModel
{
    public MarronesContenido.Marron M { get; private set; } = null!;
    public MarronesContenido.Temporada T { get; private set; } = null!;
    public string DatosJson { get; private set; } = "{}";

    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    MarronesContenido C => mr.C;

    async Task<MarronesContenido.Marron?> Cargar(string? id)
    {
        if (!await mr.Puede(User)) return null;
        var m = C.Buscar(id);
        if (m == null || !mr.Abierto(User, await mr.De(Yo), m)) return null;
        return m;
    }

    public async Task<IActionResult> OnGet(string id)
    {
        var m = await Cargar(id);
        if (m == null) return Redirect(await mr.Puede(User) ? "/Juegos/Marrones" : "/Juegos");
        M = m;
        T = C.Temporadas.First(t => t.Numero == m.Temporada);
        var prog = await mr.De(Yo);
        var conCara = mr.ConCara();
        var json = (JsonObject)m.Json.DeepClone();

        // Mano del grupo: las cartas del marrón y las de marrones anteriores que pida algún mensaje (con otras tantas
        // de antes para despistar: si no, la mano chivaría la respuesta).
        var mano = new List<string>(m.Cartas);
        foreach (var p in (json["pasos"] as JsonArray ?? []).OfType<JsonObject>().Where(p => p["tipo"]?.GetValue<string>() == "grupo"))
        {
            var oks = (p["mensajes"] as JsonArray ?? []).OfType<JsonObject>().Select(x => x["ok"]?.GetValue<string>() ?? "")
                .Where(k => k != "legal" && C.Cartas.ContainsKey(k)).Distinct().ToList();
            var extra = oks.Where(k => !mano.Contains(k)).ToList();
            var previas = C.Todos.Where(x => x.Orden < m.Orden).SelectMany(x => x.Cartas)
                .Where(k => !mano.Contains(k) && !extra.Contains(k))
                .OrderBy(k => Hash(k + m.Id)).ThenBy(k => k)
                .Take(Math.Min(extra.Count, Math.Max(0, 8 - mano.Count - extra.Count)));
            var manoPaso = mano.Concat(extra).Concat(previas).Distinct().ToList();
            p["mano"] = new JsonArray(manoPaso.Select(k => (JsonNode)k).ToArray());
        }

        var usadas = m.Cartas.Concat((json["pasos"] as JsonArray ?? []).OfType<JsonObject>()
            .SelectMany(p => (p["mano"] as JsonArray)?.Select(x => x!.GetValue<string>()) ?? [])).Distinct();
        var cartas = new JsonObject();
        foreach (var k in usadas)
            if (C.Cartas.TryGetValue(k, out var c))
                cartas[k] = new JsonObject { ["emo"] = c.Emo, ["nom"] = c.Nom, ["txt"] = c.Txt, ["ej"] = c.Ej, ["n"] = c.N, ["t"] = c.Temporada };

        var sig = C.Todos.FirstOrDefault(x => x.Orden == m.Orden + 1);
        DatosJson = MarronesContenido.JsonScript(new
        {
            marron = json,
            temporada = m.Temporada,
            numero = m.Numero,
            cartas,
            totalCartas = C.Cartas.Count,
            gente = MR.Gente.ToDictionary(g => g.Slug, g => new { n = g.Nombre, c = g.Color, cara = conCara.Contains(g.Slug) ? mr.UrlCara(g.Slug) : null }),
            sig = sig == null ? null : new { id = sig.Id, titulo = sig.Titulo, emoji = sig.Emoji },
            ya = prog.Hechos.ContainsKey(m.Id),
            fin = Request.Query["fin"] == "1",
            hecho = prog.Hechos.TryGetValue(m.Id, out var hh) ? new { cocos = hh.Cocos + (prog.LianteCocos.TryGetValue(m.Id, out var lc) ? lc : 0), prim = hh.Prim, tot = hh.Tot } : null,
            mias = m.Cartas.Where(prog.Cartas.Contains).ToArray(),
            entregas = new { papel = MarronesEntregas.Vista(await entregas.Una(Yo, m.Id, "papel")), escrito = MarronesEntregas.Vista(await entregas.Una(Yo, m.Id, "escrito")) },
            liante = new { mejor = prog.LianteCocos.TryGetValue(m.Id, out var lm) ? lm : (int?)null },
            yo = Enum.TryParse<Love.Models.Rol>(User.FindFirstValue(ClaimTypes.Role), out var rol) ? MR.SlugDe(rol) : null,
        });
        return Page();
    }

    public record Fin(string[]? Cartas, int GrupoPrim, int RafagaOk);

    public async Task<IActionResult> OnPostTerminar(string id, [FromBody] Fin fin)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        var (h, nuevo, nuevas) = await mr.Terminar(Yo, m, fin.Cartas ?? [], fin.GrupoPrim, fin.RafagaOk);
        var p = await mr.De(Yo);
        var t = C.Temporadas.First(x => x.Numero == m.Temporada);
        return new JsonResult(new
        {
            cocos = h.Cocos, prim = h.Prim, tot = h.Tot, nuevo, nuevas,
            cartas = p.Cartas.Count,
            temporada = mr.TemporadaHecha(p, t),
            todo = mr.TodoHecho(p),
        });
    }

    /// <summary>La ficha de la temporada del marrón, ya con los números de este (para la pantalla final).</summary>
    public async Task<IActionResult> OnGetFicha(string id)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        var t = C.Temporadas.First(x => x.Numero == m.Temporada);
        var p = await mr.De(Yo);
        return Partial("_Ficha", (C, t, p, MR.Explora(User) ? null : await premios.Todas(Yo, p)));
    }

    public record Eleccion(int Paso, string A, string B);

    /// <summary>Guarda lo elegido en un dilema (antes y después del giro) y devuelve lo que eligió cada uno.</summary>
    public async Task<IActionResult> OnPostElegir(string id, [FromBody] Eleccion e)
    {
        var m = await Cargar(id);
        if (m == null) return Forbid();
        var clave = $"{m.Id}:{e.Paso}";
        await mr.Elegir(Yo, clave, $"{Limpio(e.A)}|{Limpio(e.B)}");
        var todos = await mr.DeTodos();
        return new JsonResult(todos.Where(x => x.Value.Elec.ContainsKey(clave))
            .Select(x => { var v = x.Value.Elec[clave].Split('|'); return new { q = x.Key, a = v[0], b = v.Length > 1 ? v[1] : "" }; }));
    }

    public record Escalas(int Paso, int[] Valores);

    public async Task<IActionResult> OnPostEscala(string id, [FromBody] Escalas e)
    {
        var m = await Cargar(id);
        if (m == null || e.Valores == null || e.Valores.Length > 20) return Forbid();
        var clave = $"{m.Id}:{e.Paso}";
        await mr.Escala(Yo, clave, e.Valores);
        var todos = await mr.DeTodos();
        return new JsonResult(todos.Where(x => x.Value.Esc.ContainsKey(clave)).Select(x => new { q = x.Key, v = x.Value.Esc[clave] }));
    }

    // ---------- Entregas a los jueces: foto del papel y escrito (cuando el marrón está hecho) ----------
    string Slug => Enum.TryParse<Love.Models.Rol>(User.FindFirstValue(ClaimTypes.Role), out var r) ? MR.SlugDe(r) ?? "" : "";

    async Task<MarronesContenido.Marron?> Hecho(string id)
    {
        var m = await Cargar(id);
        return m != null && (MR.Explora(User) || (await mr.De(Yo)).Hechos.ContainsKey(m.Id)) ? m : null;
    }

    [RequestSizeLimit(14 * 1024 * 1024)]
    public async Task<IActionResult> OnPostPapel(string id, IFormFile? foto)
    {
        var m = await Hecho(id);
        if (m == null || foto == null) return Forbid();
        var (e, motivo) = await entregas.SubirPapel(Yo, Slug, m.Id, foto);
        return new JsonResult(new { entrega = MarronesEntregas.Vista(e), motivo });
    }

    public record Escrito(string? T);

    public async Task<IActionResult> OnPostEscrito(string id, [FromBody] Escrito t)
    {
        var m = await Hecho(id);
        if (m == null) return Forbid();
        var (e, motivo) = await entregas.Escribir(Yo, Slug, m.Id, t.T ?? "");
        return new JsonResult(new { entrega = MarronesEntregas.Vista(e), motivo });
    }

    /// <summary>La foto de un papel: la ve quien la subió y los jueces.</summary>
    public async Task<IActionResult> OnGetFoto(string id, int u)
    {
        if (!await mr.Puede(User) || (u != Yo && !MR.Explora(User))) return Forbid();
        var e = await entregas.Una(u, id, "papel");
        if (e == null || entregas.RutaFoto(e) is not { } ruta || !System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=86400";
        var ext = Path.GetExtension(ruta).ToLowerInvariant();
        return PhysicalFile(ruta, ext == ".png" ? "image/png" : ext == ".webp" ? "image/webp" : "image/jpeg");
    }

    static uint Hash(string s) { uint h = 2166136261; foreach (var ch in s) h = (h ^ ch) * 16777619; return h; }

    static string Limpio(string? s) => new string((s ?? "").Where(char.IsLetterOrDigit).Take(8).ToArray());
}
