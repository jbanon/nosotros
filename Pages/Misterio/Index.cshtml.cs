using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Misterio;

public class PeticionMisterio
{
    public int N { get; set; }
    public int Op { get; set; }
    public string? Id { get; set; }
    public string[]? Ids { get; set; }
}

/// <summary>El caso de la estrella robada (ver <see cref="Services.Misterio"/>). Javi lo ve como vista previa (con ?fecha) sin guardar nada.</summary>
public class IndexModel(Services.Misterio misterio) : PageModel
{
    public DateOnly Hoy { get; set; }
    public bool Preview { get; set; }
    public string DatosJson { get; set; } = "{}";
    bool EsAdmin => User.EsAdmin();

    void Fecha(DateOnly? fecha)
    {
        Preview = EsAdmin;
        Hoy = fecha is DateOnly f && EsAdmin ? f : Reloj.Hoy;
    }

    /// <summary>El admin siempre empieza de cero (vista previa); Raquel, con su progreso.</summary>
    async Task<JsonObject> Estado() => EsAdmin ? new JsonObject { ["caps"] = new JsonObject(), ["tachados"] = new JsonArray(), ["acusaciones"] = new JsonArray() } : await misterio.Estado();

    public async Task<IActionResult> OnGet(DateOnly? fecha)
    {
        if (User.EsNina()) return Redirect("/");
        Fecha(fecha);
        ViewData["Tema"] = "navidad";
        var caso = misterio.Datos();
        var e = await Estado();
        var resuelto = Services.Misterio.Resuelto(e);
        var caps = misterio.Publicados(Hoy).Select(c =>
        {
            var op = Services.Misterio.Op(e, c.N);
            var rascado = Services.Misterio.Rascado(e, c.N);
            return new
            {
                n = c.N, fecha = c.Fecha.ToString("yyyy-MM-dd"), titulo = c.Titulo, texto = c.Texto, pregunta = c.Pregunta, acusacion = c.Acusacion,
                opciones = c.Opciones.Select(o => o.Texto),
                op, rascado,
                resultado = op is int i ? c.Opciones[i].Resultado : null,
                pista = op is int j ? c.Opciones[j].Pista : null,
                extra = op != null && c.Extra != null ? new { tipo = c.Extra.Tipo, texto = c.Extra.Texto } : null,
                canjeado = e["caps"]?[c.N.ToString()]?["canjeado"]?.GetValue<string>(),
            };
        }).ToList();
        var acusaciones = (e["acusaciones"] as JsonArray ?? new()).Select(x => x?.GetValue<string>() ?? "").Where(x => x != "").ToList();
        var sig = misterio.Siguiente(Hoy);
        DatosJson = AdvientoService.Serializar(new
        {
            titulo = caso.Titulo, detective = caso.Detective, admin = EsAdmin, fecha = fecha != null && EsAdmin ? Hoy.ToString("yyyy-MM-dd") : null,
            sospechosos = caso.Sospechosos.Select(s => new { id = s.Id, nombre = s.Nombre, emoji = s.Emoji, ficha = s.Ficha }),
            capitulos = caps,
            tachados = (e["tachados"] as JsonArray ?? new()).Select(x => x?.GetValue<string>()),
            fallos = acusaciones.Where(a => a != caso.Culpable).Select(a => new { id = a, texto = caso.Finales.GetValueOrDefault(a, "") }),
            final = resuelto ? caso.Finales.GetValueOrDefault(caso.Culpable, "") : null,
            carta = resuelto ? await misterio.Carta() : null,
            siguiente = sig == null ? null : new { n = sig.N, fecha = sig.Fecha.ToString("yyyy-MM-dd") },
            total = caso.Capitulos.Count,
        });
        return Page();
    }

    Services.Misterio.Capitulo? Disponible(JsonObject e, int n)
    {
        var pub = misterio.Publicados(Hoy);
        var c = pub.FirstOrDefault(x => x.N == n);
        if (c == null) return null;
        // En orden: los anteriores tienen que estar terminados (Javi, en la vista previa sin guardar, puede con todos)
        return EsAdmin || pub.Where(x => x.N < n).All(x => Services.Misterio.Hecho(e, x)) ? c : null;
    }

    public async Task<IActionResult> OnPostElegir([FromBody] PeticionMisterio p, DateOnly? fecha)
    {
        Fecha(fecha);
        var e = await Estado();
        var c = Disponible(e, p.N);
        if (c == null || c.Acusacion || p.Op < 0 || p.Op >= c.Opciones.Count) return BadRequest();
        var op = Services.Misterio.Op(e, c.N) ?? p.Op;   // ya elegido: no se cambia
        if (!EsAdmin && Services.Misterio.Op(e, c.N) == null) { Services.Misterio.Cap(e, c.N)["op"] = op; await misterio.Guardar(e); }
        var o = c.Opciones[op];
        return new JsonResult(new { op, resultado = o.Resultado, pista = o.Pista, extra = c.Extra == null ? null : new { tipo = c.Extra.Tipo, texto = c.Extra.Texto } });
    }

    public async Task<IActionResult> OnPostRascar([FromBody] PeticionMisterio p, DateOnly? fecha)
    {
        Fecha(fecha);
        var e = await Estado();
        var c = Disponible(e, p.N);
        if (c == null || Services.Misterio.Op(e, c.N) == null && !EsAdmin) return BadRequest();
        if (!EsAdmin && !Services.Misterio.Rascado(e, c.N)) { Services.Misterio.Cap(e, c.N)["rascado"] = true; await misterio.Guardar(e); }
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostCanjear([FromBody] PeticionMisterio p, DateOnly? fecha)
    {
        Fecha(fecha);
        var e = await Estado();
        var c = misterio.Publicados(Hoy).FirstOrDefault(x => x.N == p.N);
        if (c?.Extra?.Tipo != "vale" || !EsAdmin && !Services.Misterio.Rascado(e, c.N)) return BadRequest();
        var cuando = DateTime.UtcNow.ToString("o");
        if (!EsAdmin)
        {
            var cap = Services.Misterio.Cap(e, c.N);
            if (cap["canjeado"] == null) { cap["canjeado"] = cuando; await misterio.Guardar(e); }
            cuando = cap["canjeado"]!.GetValue<string>();
        }
        return new JsonResult(new { canjeado = cuando });
    }

    public async Task<IActionResult> OnPostTachar([FromBody] PeticionMisterio p)
    {
        if (EsAdmin) return new JsonResult(new { ok = true });
        var e = await misterio.Estado();
        var validos = misterio.Datos().Sospechosos.Select(s => s.Id).ToHashSet();
        e["tachados"] = new JsonArray((p.Ids ?? []).Where(validos.Contains).Distinct().Select(x => (JsonNode)JsonValue.Create(x)!).ToArray());
        await misterio.Guardar(e);
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostAcusar([FromBody] PeticionMisterio p, DateOnly? fecha)
    {
        Fecha(fecha);
        var e = await Estado();
        var caso = misterio.Datos();
        var c = caso.Capitulos.Last();
        if (Disponible(e, c.N) == null || !caso.Sospechosos.Any(s => s.Id == p.Id)) return BadRequest();
        var ok = p.Id == caso.Culpable;
        if (!EsAdmin && !Services.Misterio.Resuelto(e))
        {
            (e["acusaciones"] as JsonArray ?? (JsonArray)(e["acusaciones"] = new JsonArray())).Add(p.Id);
            if (ok) e["resuelto"] = DateTime.UtcNow.ToString("o");
            else
            {
                var t = e["tachados"] as JsonArray ?? (JsonArray)(e["tachados"] = new JsonArray());
                if (!t.Any(x => x?.GetValue<string>() == p.Id)) t.Add(p.Id);
            }
            await misterio.Guardar(e);
        }
        return new JsonResult(new { ok, texto = caso.Finales.GetValueOrDefault(p.Id!, ""), carta = ok ? await misterio.Carta() : null });
    }
}
