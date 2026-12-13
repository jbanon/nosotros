using System.Text.Json;
using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// Contenido de «El Borrón» (Javier, 2026-12-13), todo en Seed/borron: lo que se trabaja (reglas.json), el banco de
/// frases cortas para repasar (banco.json) y los capítulos (capitulos/*.json). El motor no sabe nada del capítulo 1: en
/// la fase 2 los capítulos que escriba el agente entrarán por el mismo formato.
/// </summary>
public class BorronContenido(IWebHostEnvironment env)
{
    public record Regla(string Id, string Nivel, string Nombre, string Pista, string Truco, string[] Ejemplos);

    /// <summary>Un hueco tal como viene en el JSON. En «frase», {0} {1}… son los huecos.</summary>
    public class Hueco
    {
        public string[] Ok { get; set; } = [];
        public string? Runa { get; set; }
        public string? Dibujo { get; set; }
        public string[] Reglas { get; set; } = [];
        public List<BorronLengua.Mala> Malas { get; set; } = [];
        /// <summary>Nombre propio: la inicial cuenta.</summary>
        public bool Mayus { get; set; }
        /// <summary>El hueco es de puntuación.</summary>
        public bool Punt { get; set; }
    }
    public class FraseBanco : Hueco { public string Frase { get; set; } = ""; }

    static readonly JsonSerializerOptions Js = new(JsonSerializerDefaults.Web);
    readonly string dir = Path.Combine(env.ContentRootPath, "Seed", "borron");

    (List<Regla> r, Dictionary<string, List<FraseBanco>> b, List<JsonObject> c)? datos;
    (List<Regla> r, Dictionary<string, List<FraseBanco>> b, List<JsonObject> c) D => datos ??= Cargar();

    (List<Regla>, Dictionary<string, List<FraseBanco>>, List<JsonObject>) Cargar()
    {
        var caps = Directory.GetFiles(Path.Combine(dir, "capitulos"), "*.json")
            .Select(f => JsonNode.Parse(File.ReadAllText(f))!.AsObject()).OrderBy(c => c["n"]!.GetValue<int>()).ToList();
        return (JsonSerializer.Deserialize<List<Regla>>(File.ReadAllText(Path.Combine(dir, "reglas.json")), Js)!,
                JsonSerializer.Deserialize<Dictionary<string, List<FraseBanco>>>(File.ReadAllText(Path.Combine(dir, "banco.json")), Js)!, caps);
    }

    public IReadOnlyList<Regla> Reglas => D.r;
    public Regla? Buscar(string? id) => D.r.FirstOrDefault(r => r.Id == id);
    public IReadOnlyList<FraseBanco> Banco(string regla) => D.b.TryGetValue(regla, out var l) ? l : [];
    public IReadOnlyList<JsonObject> Capitulos => D.c;
    public JsonObject? Capitulo(string id) => D.c.FirstOrDefault(c => c["id"]!.GetValue<string>() == id);
    public static JsonObject? Escena(JsonObject cap, string id) => cap["escenas"]!.AsArray().OfType<JsonObject>().FirstOrDefault(e => S(e, "id") == id);
    public static T Leer<T>(JsonNode n) => n.Deserialize<T>(Js)!;
    public static string S(JsonObject? o, string k) => o?[k] is JsonValue v && v.TryGetValue<string>(out var s) ? s : "";

    string? rol;
    public string Rol => rol ??= File.ReadAllText(Path.Combine(dir, "agente.md"));
}
