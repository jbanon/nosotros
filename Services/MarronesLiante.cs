using System.Diagnostics;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// El Liante 🥸 de «Marrones de casa»: charla de verdad con el agente (rol en Seed/pensar/liante.md, que se pasa tal
/// cual como instrucciones). Cada charla vive en Config["marrones:charla:{usuario}:{marrón}:{n}"] (JSON). El turno del
/// agente corre en segundo plano y el móvil pregunta cada segundo. Límites: 6 respuestas del jugador por charla y
/// 5 charlas nuevas al día por persona. Cocos al acabar: aguanta 3, empate 1, liado 0 (cuenta la mejor por marrón).
/// Si el agente marca alerta, la charla acaba y Javi tiene el aviso arriba en Admin.
/// </summary>
public class MarronesLiante(Marrones mr, AppDb db, ConfigService cfg, AgenteService agente, IServiceScopeFactory scopes,
                            IWebHostEnvironment env, ILogger<MarronesLiante> log)
{
    public const int MaxRespuestas = 6, MaxCharlasDia = 5;
    public static readonly Dictionary<string, int> CocosPorEstado = new() { ["aguanta"] = 3, ["empate"] = 1, ["liado"] = 0 };
    const string Prefijo = "marrones:charla:";
    static readonly JsonSerializerOptions Js = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public class Mensaje
    {
        public string Quien { get; set; } = "";   // liante · jugador
        public string T { get; set; } = "";
        public DateTime F { get; set; }
    }

    public class Charla
    {
        public int U { get; set; }
        public string Q { get; set; } = "";
        public string M { get; set; } = "";
        public int N { get; set; }
        public DateTime Inicio { get; set; }
        public string Dia { get; set; } = "";
        public List<Mensaje> Mensajes { get; set; } = [];
        public bool Pensando { get; set; }
        public bool Fin { get; set; }
        public string Estado { get; set; } = "sigue";
        public bool Alerta { get; set; }
        public bool AlertaVista { get; set; }
        public string? Nota { get; set; }
        public string? Error { get; set; }
        public int? Cocos { get; set; }
        public List<int> Ms { get; set; } = [];
        public int Respuestas => Mensajes.Count(x => x.Quien == "jugador");
        public string Clave => $"{Prefijo}{U}:{M}:{N}";
    }

    public static Charla? Leer(string? v)
    {
        if (string.IsNullOrWhiteSpace(v)) return null;
        try { return JsonSerializer.Deserialize<Charla>(v, Js); } catch { return null; }
    }

    Task Guardar(Charla c) => cfg.Set(c.Clave, JsonSerializer.Serialize(c, Js));

    async Task<List<Charla>> Buscar(string prefijo) =>
        (await db.Configs.AsNoTracking().Where(x => x.Clave.StartsWith(prefijo)).Select(x => x.Valor).ToListAsync())
        .Select(Leer).OfType<Charla>().ToList();

    public Task<List<Charla>> De(int u, string marron) => Buscar($"{Prefijo}{u}:{marron}:");
    public Task<List<Charla>> Todas() => Buscar(Prefijo);

    public async Task<Charla?> Una(int u, string marron, int n) => Leer(await cfg.Get($"{Prefijo}{u}:{marron}:{n}"));

    /// <summary>Charlas empezadas hoy (hora de Madrid) por esta persona.</summary>
    public async Task<int> HoyDe(int u)
    {
        var hoy = mr.Hoy.ToString("yyyy-MM-dd");
        return (await Buscar($"{Prefijo}{u}:")).Count(c => c.Dia == hoy);
    }

    /// <summary>
    /// El jugador contesta. Si no hay charla abierta, empieza una (si le quedan hoy). Devuelve la charla o un motivo.
    /// </summary>
    public async Task<(Charla? c, string? motivo)> Decir(int u, string slug, MarronesContenido.Marron m, string texto)
    {
        texto = (texto ?? "").Trim();
        if (texto.Length == 0) return (null, "Escribe algo, que el Liante no lee mentes (todavía).");
        if (texto.Length > 400) texto = texto[..400];
        var abiertas = (await De(u, m.Id)).Where(c => !c.Fin).OrderByDescending(c => c.N).ToList();
        var c = abiertas.FirstOrDefault();
        if (c == null)
        {
            if (await HoyDe(u) >= MaxCharlasDia) return (null, "Por hoy ya está bien de liarse: 5 charlas. Mañana más 🥸");
            var n = (await De(u, m.Id)).Select(x => x.N).DefaultIfEmpty(0).Max() + 1;
            c = new Charla { U = u, Q = slug, M = m.Id, N = n, Inicio = DateTime.UtcNow, Dia = mr.Hoy.ToString("yyyy-MM-dd") };
            c.Mensajes.Add(new() { Quien = "liante", T = Apertura(m), F = DateTime.UtcNow });
        }
        if (c.Pensando) return (c, null);
        if (c.Respuestas >= MaxRespuestas) return (c, null);
        c.Mensajes.Add(new() { Quien = "jugador", T = texto, F = DateTime.UtcNow });
        c.Pensando = true; c.Error = null;
        await Guardar(c);
        Lanzar(c.Clave);
        return (c, null);
    }

    /// <summary>Vuelve a pedir el turno si falló el agente.</summary>
    public async Task<Charla?> Reintentar(int u, string marron, int n)
    {
        var c = await Una(u, marron, n);
        if (c == null || c.Fin || c.Pensando || c.Error == null) return c;
        c.Pensando = true; c.Error = null;
        await Guardar(c);
        Lanzar(c.Clave);
        return c;
    }

    void Lanzar(string clave) => _ = Task.Run(async () =>
    {
        try
        {
            using var scope = scopes.CreateScope();
            await scope.ServiceProvider.GetRequiredService<MarronesLiante>().Turno(clave);
        }
        catch (Exception e) { log.LogError(e, "Liante: fallo en el turno {Clave}", clave); }
    });

    public static string Apertura(MarronesContenido.Marron m) => m.Json["liante"]?["apertura"]?.GetValue<string>() ?? "¿Seguro? Yo no lo veo tan claro. 😏";

    string? rol;
    string Rol => rol ??= File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "pensar", "liante.md"));

    public const string Esquema = """
    {"type":"object","properties":{"texto":{"type":"string"},"estado":{"type":"string","enum":["sigue","aguanta","liado","empate"]},
     "fin":{"type":"boolean"},"alerta":{"type":"boolean"},"nota_jueces":{"type":"string"}},"required":["texto","estado","fin","alerta"]}
    """;

    /// <summary>El turno del agente (en segundo plano).</summary>
    async Task Turno(string clave)
    {
        var c = Leer(await cfg.Get(clave));
        if (c == null || !c.Pensando) return;
        var m = mr.C.Buscar(c.M);
        if (m == null) return;
        var p = await mr.De(c.U);
        var semilla = m.Json["liante"]?.DeepClone() as JsonObject ?? new JsonObject();
        var ctx = new JsonObject
        {
            ["jugador"] = Jugador(c.Q),
            ["marron"] = new JsonObject
            {
                ["titulo"] = m.Titulo,
                ["narra"] = m.Json["narra"]?.GetValue<string>() ?? "",
                ["cartas_ganadas"] = new JsonArray(m.Cartas.Where(p.Cartas.Contains).Select(k => (JsonNode)$"{mr.C.Cartas[k].Emo} {mr.C.Cartas[k].Nom}").ToArray()),
            },
            ["semilla"] = semilla,
            ["conversacion"] = new JsonArray(c.Mensajes.Select(x => (JsonNode)new JsonObject { ["quien"] = x.Quien, ["texto"] = x.T }).ToArray()),
            ["respuestas_del_jugador"] = c.Respuestas,
            ["maximo"] = MaxRespuestas,
        };
        var prompt = $"Contexto de este turno (JSON):\n{ctx.ToJsonString(MarronesContenido.Js)}\n\n" +
                     (c.Respuestas >= MaxRespuestas ? "Es su última respuesta: cierra ahora con deja_pensando, fin: true y el estado final. " : "") +
                     "Responde como el Liante con el JSON pedido.";
        var sw = Stopwatch.StartNew();
        var res = await agente.Charla(Rol, prompt, Esquema, CancellationToken.None);
        sw.Stop();
        c = Leer(await cfg.Get(clave)) ?? c;   // por si ha cambiado algo mientras tanto
        c.Pensando = false;
        c.Ms.Add((int)sw.ElapsedMilliseconds);
        log.LogInformation("Liante: turno {Clave} en {Ms} ms", clave, sw.ElapsedMilliseconds);
        if (res.Salida is not { } o)
        {
            c.Error = "El Liante se ha quedado sin palabras (algo ha fallado). Prueba otra vez.";
            log.LogWarning("Liante: error en {Clave}: {Error}", clave, res.Error);
            await Guardar(c);
            return;
        }
        var texto = o["texto"]?.GetValue<string>()?.Trim();
        c.Mensajes.Add(new() { Quien = "liante", T = string.IsNullOrEmpty(texto) ? "Hmm… me has dejado pensando. 🥸" : texto, F = DateTime.UtcNow });
        var estado = o["estado"]?.GetValue<string>() ?? "sigue";
        var fin = o["fin"]?.GetValue<bool>() == true || c.Respuestas >= MaxRespuestas;
        c.Alerta = o["alerta"]?.GetValue<bool>() == true;
        if (c.Alerta) fin = true;
        if (fin)
        {
            c.Fin = true;
            c.Estado = CocosPorEstado.ContainsKey(estado) ? estado : "empate";
            c.Nota = o["nota_jueces"]?.GetValue<string>();
            c.Cocos = c.Alerta ? 0 : CocosPorEstado[c.Estado];
            if (!c.Alerta)
            {
                p = await mr.De(c.U);
                if (!p.LianteCocos.TryGetValue(c.M, out var antes) || antes < c.Cocos.Value)
                {
                    p.LianteCocos[c.M] = c.Cocos.Value;
                    await mr.Guardar(c.U, p);
                }
            }
        }
        await Guardar(c);
    }

    internal static JsonObject Jugador(string slug)
    {
        if (Ninas.PorSlug(slug) is { } n)
            return new JsonObject { ["nombre"] = n.Nombre, ["edad"] = n.EdadEn(Reloj.Hoy), ["rasgos"] = n.Perfil };
        return slug switch
        {
            "javi" => new JsonObject { ["nombre"] = "Javi", ["edad"] = "adulto", ["rasgos"] = "El padre. Juega para probarlo; puedes apretarle como a un adulto (sin dejar de ser el Liante)." },
            "raquel" => new JsonObject { ["nombre"] = "Raquel", ["edad"] = "adulta", ["rasgos"] = "La madre. Juega para probarlo; puedes apretarle como a una adulta (sin dejar de ser el Liante)." },
            _ => new JsonObject { ["nombre"] = slug },
        };
    }

    // ---------- Avisos para Javi ----------
    public async Task<List<Charla>> AlertasSinVer() => (await Todas()).Where(c => c.Alerta && !c.AlertaVista).ToList();

    public async Task MarcarVista(int u, string marron, int n)
    {
        var c = await Una(u, marron, n);
        if (c == null) return;
        c.AlertaVista = true;
        await Guardar(c);
    }
}
