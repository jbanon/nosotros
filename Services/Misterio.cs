using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// "El caso de la estrella robada": historia por capítulos (Seed/misterio.json) que salen cada 3-4 días en Para ti.
/// En cada uno Raquel elige un camino y rasca la tarjeta para ver qué pasa y llevarse la pista (y a veces un mini-vale).
/// En el último acusa al culpable; si acierta, se abre la carta de Javi (Admin › Misterio).
/// Estado de Raquel en Config["misterio-estado"]: {"caps":{"1":{"op":0,"rascado":true,"canjeado":"..."}},"tachados":[],"acusaciones":[],"resuelto":"..."}.
/// </summary>
public class Misterio(AppDb db, IWebHostEnvironment env)
{
    public const string ClaveEstado = "misterio-estado";
    public const string ClaveCarta = "misterio-carta";

    public record Opcion(string Texto, string Resultado, string Pista);
    public record Extra(string Tipo, string Texto);
    public record Capitulo(int N, DateOnly Fecha, string Titulo, string Texto, string Pregunta, List<Opcion> Opciones, Extra? Extra, bool Acusacion);
    public record Sospechoso(string Id, string Nombre, string Emoji, string Ficha);
    public record Caso(string Titulo, string Detective, List<Sospechoso> Sospechosos, string Culpable, List<Capitulo> Capitulos, Dictionary<string, string> Finales);

    static Caso? caso;
    static readonly object cerrojo = new();

    public Caso Datos()
    {
        lock (cerrojo)
        {
            if (caso != null) return caso;
            using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "misterio.json")));
            var r = doc.RootElement;
            string S(JsonElement e, string k) => e.TryGetProperty(k, out var v) ? v.GetString() ?? "" : "";
            int n = 0;
            caso = new Caso(S(r, "titulo"), S(r, "detective"),
                r.GetProperty("sospechosos").EnumerateArray().Select(s => new Sospechoso(S(s, "id"), S(s, "nombre"), S(s, "emoji"), S(s, "ficha"))).ToList(),
                S(r, "culpable"),
                r.GetProperty("capitulos").EnumerateArray().Select(c => new Capitulo(++n, DateOnly.Parse(S(c, "fecha")), S(c, "titulo"), S(c, "texto"), S(c, "pregunta"),
                    c.TryGetProperty("opciones", out var ops) ? ops.EnumerateArray().Select(o => new Opcion(S(o, "texto"), S(o, "resultado"), S(o, "pista"))).ToList() : new(),
                    c.TryGetProperty("extra", out var x) ? new Extra(S(x, "tipo"), S(x, "texto")) : null,
                    c.TryGetProperty("acusacion", out var a) && a.GetBoolean())).ToList(),
                r.GetProperty("finales").EnumerateObject().ToDictionary(p => p.Name, p => p.Value.GetString() ?? ""));
            return caso;
        }
    }

    public List<Capitulo> Publicados(DateOnly hoy) => Datos().Capitulos.Where(c => c.Fecha <= hoy).ToList();
    public Capitulo? Siguiente(DateOnly hoy) => Datos().Capitulos.FirstOrDefault(c => c.Fecha > hoy);

    // ---------- Estado ----------
    public async Task<JsonObject> Estado()
    {
        var v = (await db.Configs.FindAsync(ClaveEstado))?.Valor;
        try { return (string.IsNullOrWhiteSpace(v) ? null : JsonNode.Parse(v) as JsonObject) ?? Nuevo(); } catch { return Nuevo(); }
    }
    static JsonObject Nuevo() => new() { ["caps"] = new JsonObject(), ["tachados"] = new JsonArray(), ["acusaciones"] = new JsonArray() };

    public async Task Guardar(JsonObject e)
    {
        var c = await db.Configs.FindAsync(ClaveEstado);
        if (c == null) db.Configs.Add(new Config { Clave = ClaveEstado, Valor = e.ToJsonString() });
        else c.Valor = e.ToJsonString();
        await db.SaveChangesAsync();
    }

    public static JsonObject Cap(JsonObject e, int n)
    {
        var caps = e["caps"] as JsonObject ?? (JsonObject)(e["caps"] = new JsonObject());
        return caps[n.ToString()] as JsonObject ?? (JsonObject)(caps[n.ToString()] = new JsonObject());
    }
    public static int? Op(JsonObject e, int n) => (e["caps"]?[n.ToString()]?["op"] as JsonValue)?.TryGetValue<int>(out var o) == true ? o : null;
    public static bool Rascado(JsonObject e, int n) => (e["caps"]?[n.ToString()]?["rascado"] as JsonValue)?.TryGetValue<bool>(out var b) == true && b;
    public static bool Resuelto(JsonObject e) => e["resuelto"] != null;

    /// <summary>Capítulo terminado: elegido y rascado (o, el último, resuelto).</summary>
    public static bool Hecho(JsonObject e, Capitulo c) => c.Acusacion ? Resuelto(e) : Op(e, c.N) != null && Rascado(e, c.N);

    /// <summary>Hay un capítulo publicado sin terminar (para el aviso de Para ti).</summary>
    public async Task<Capitulo?> Pendiente(DateOnly hoy)
    {
        var e = await Estado();
        return Publicados(hoy).FirstOrDefault(c => !Hecho(e, c));
    }

    public Task<string> Carta() => db.Configs.Where(c => c.Clave == ClaveCarta).Select(c => c.Valor).FirstOrDefaultAsync().ContinueWith(t => t.Result ?? "");

    /// <summary>Mini-vales canjeados (para el aviso de Admin).</summary>
    public async Task<List<(string Texto, DateTime Cuando)>> Canjes()
    {
        var e = await Estado(); var res = new List<(string, DateTime)>();
        foreach (var c in Datos().Capitulos)
            if (e["caps"]?[c.N.ToString()]?["canjeado"]?.GetValue<string>() is { } f && DateTime.TryParse(f, null, System.Globalization.DateTimeStyles.RoundtripKind, out var d) && c.Extra != null)
                res.Add((c.Extra.Texto, d));
        return res;
    }
}
