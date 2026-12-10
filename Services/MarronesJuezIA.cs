using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// «🤖 Pedir opinión a la IA» en Jueces: el agente mira una entrega (escrito o foto del papel) con el rol de
/// Seed/pensar/juez.md y propone trampas detectadas, estrellas, motivo y un comentario para el niño. Propone, no vota.
/// La opinión se guarda por entrega en Config["marrones:opinion:{u}:{marrón}:{tipo}"] (vale mientras no la reenvíe).
/// Como mucho <see cref="MaxDia"/> opiniones al día por juez.
/// </summary>
public class MarronesJuezIA(ConfigService cfg, AgenteService agente, MarronesEntregas entregas, Marrones mr, IWebHostEnvironment env, IConfiguration conf)
{
    public const int MaxDia = 30;
    static readonly JsonSerializerOptions Js = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    static string? rol;
    string Rol => rol ??= File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "pensar", "juez.md"));
    string Modelo => conf["Agente:JuezModelo"] ?? "sonnet";
    string Esfuerzo => conf["Agente:JuezEsfuerzo"] ?? "medium";

    public class Opinion
    {
        public long Version { get; set; }          // Ticks de la entrega opinada: si la reenvía, ya no vale
        public DateTime F { get; set; }
        public string Juez { get; set; } = "";
        public int Ms { get; set; }
        public JsonObject? R { get; set; }
    }

    static string Clave(int u, string m, string tipo) => $"marrones:opinion:{u}:{m}:{tipo}";
    static string ClaveDia(string juez) => $"marrones:opinion-dia:{juez}:{Reloj.Hoy:yyyy-MM-dd}";

    public async Task<Opinion?> Guardada(MarronesEntregas.Entrega e)
    {
        var v = await cfg.Get(Clave(e.U, e.M, e.Tipo));
        if (string.IsNullOrWhiteSpace(v)) return null;
        try { var o = JsonSerializer.Deserialize<Opinion>(v, Js); return o?.Version == e.F.Ticks ? o : null; } catch { return null; }
    }

    public async Task<int> QuedanHoy(string juez) => MaxDia - (int.TryParse(await cfg.Get(ClaveDia(juez)), out var n) ? n : 0);

    public async Task<(Opinion? o, string? error)> Pedir(int u, string m, string tipo, string juez, bool otra, CancellationToken ct)
    {
        var e = await entregas.Una(u, m, tipo);
        if (e == null || !e.Viva) return (null, "Esa entrega ya no está.");
        if (!otra && await Guardada(e) is { } ya) return (ya, null);
        if (await QuedanHoy(juez) <= 0) return (null, $"Por hoy ya van {MaxDia} opiniones. Mañana más.");
        var marron = mr.C.Buscar(m);
        var (_, consigna, rubrica) = MarronesEntregas.Pedido(marron, tipo);
        string? foto = tipo == "papel" ? entregas.RutaFoto(e) : null;
        if (tipo == "papel" && (foto == null || !File.Exists(foto))) return (null, "No encuentro la foto.");

        var jugador = Ninas.PorSlug(e.Q) is { } n ? new JsonObject { ["nombre"] = n.Nombre, ["edad"] = n.EdadEn(Reloj.Hoy) }
            : new JsonObject { ["nombre"] = e.Q == "javi" ? "Javi" : e.Q == "raquel" ? "Raquel" : e.Q, ["edad"] = "adulto" };
        var ctx = new JsonObject
        {
            ["jugador"] = jugador,
            ["marron"] = new JsonObject
            {
                ["titulo"] = marron?.Titulo, ["situacion"] = marron?.Json["narra"]?.DeepClone(),
                ["cartas"] = new JsonArray((marron?.Cartas ?? []).Select(id => mr.C.Cartas.GetValueOrDefault(id)).OfType<MarronesContenido.Carta>().Select(c => (JsonNode)new JsonObject { ["nombre"] = c.Nom, ["explicacion"] = c.Txt }).ToArray()),
            },
            ["entrega"] = new JsonObject
            {
                ["tipo"] = tipo, ["consigna"] = consigna,
                ["rubrica"] = new JsonObject(rubrica.Select(kv => KeyValuePair.Create(kv.Key, (JsonNode?)kv.Value))),
                ["texto"] = e.Texto,
            },
        };
        var prompt = (foto != null ? "La foto del papel está en {FOTO}: léela con Read antes de nada.\n\n" : "") + ctx.ToJsonString(MarronesContenido.Js);

        await cfg.Set(ClaveDia(juez), (MaxDia - await QuedanHoy(juez) + 1).ToString());
        var sw = Stopwatch.StartNew();
        var r = await agente.Charla(Rol, prompt, Esquema, ct, foto != null ? 120 : 90, Modelo, Esfuerzo, foto);
        // El comentario lo lee el niño: si se le escapa una palabra de colegio, otra vuelta avisándole (una sola).
        if (r.Salida?["comentario"]?.GetValue<string>() is { } com && Prohibida.Match(com) is { Success: true } pr)
        {
            var r2 = await agente.Charla(Rol, prompt + $"\n\nOJO: en un intento anterior el comentario decía «{pr.Value}», que suena a colegio. Escríbelo sin esa palabra ni otras de la lista.",
                                         Esquema, ct, foto != null ? 120 : 90, Modelo, Esfuerzo, foto);
            if (r2.Salida != null) r = r2;
        }
        sw.Stop();
        if (r.Salida == null) return (null, "La IA no ha podido opinar: " + (r.Error ?? "sin respuesta"));
        var o = new Opinion { Version = e.F.Ticks, F = DateTime.UtcNow, Juez = juez, Ms = (int)sw.ElapsedMilliseconds, R = r.Salida };
        await cfg.Set(Clave(u, m, tipo), JsonSerializer.Serialize(o, Js));
        return (o, null);
    }

    static readonly System.Text.RegularExpressions.Regex Prohibida = new(
        @"\b(cursos?|clases?|lecci\w*|estudi\w*|ex[aá]men\w*|profes?\w*|deberes|temas?|aprend\w*|explicaci\w*|tests?|cuestionarios?|notas?|suspen\w*|aprob\w*|tareas?|ejercicios?|filos\w*)\b",
        System.Text.RegularExpressions.RegexOptions.IgnoreCase);

    public const string Esquema = """
        {"type":"object","additionalProperties":false,
         "properties":{"transcripcion":{"type":"string"},
                       "trampas":{"type":"array","items":{"type":"object","additionalProperties":false,
                                  "properties":{"carta":{"type":"string"},"frase":{"type":"string"},"bien":{"type":"boolean"}},
                                  "required":["carta","frase","bien"]}},
                       "estrellas":{"type":"integer","minimum":1,"maximum":3},
                       "motivo":{"type":"string"},"comentario":{"type":"string"}},
         "required":["transcripcion","trampas","estrellas","motivo","comentario"]}
        """;
}
