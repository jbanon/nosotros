using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Love.Data;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// El agente que lee los textos libres del Borrón (rol en Seed/borron/agente.md), como el Liante: en segundo plano y con
/// el móvil preguntando cada segundo. El texto se guarda en Config["borron:texto:{usuario}"]; si el agente falla o pasa
/// de 25 s, la historia sigue con una frase de reserva. Nunca se le manda el nombre de quien escribe.
/// </summary>
public partial class BorronLector(ConfigService cfg, AppDb db, AgenteService agente, BorronContenido contenido, IConfiguration conf,
                          IServiceScopeFactory scopes, ILogger<BorronLector> log)
{
    public const int MaxSegundos = 25, MaxDia = 10, MaxFaltas = 3;
    const string PrefijoAlerta = "borron:alerta:";
    static readonly JsonSerializerOptions Js = new(JsonSerializerDefaults.Web);

    public record FaltaTexto(string Fragmento, string Correcto, string Regla, string Pista);
    public class Texto
    {
        public string Id { get; set; } = "";
        public string Dia { get; set; } = "";
        public int N { get; set; }                   // textos de ese día
        public string Escena { get; set; } = "";
        public string Cuerpo { get; set; } = "";
        public string Situacion { get; set; } = "";
        public string Nivel { get; set; } = "";
        public string[] Cuestan { get; set; } = [];
        public DateTime Inicio { get; set; }
        public bool Pensando { get; set; }
        public bool Aplicado { get; set; }
        public string? Respuesta { get; set; }
        public List<FaltaTexto> Faltas { get; set; } = [];
        public bool Alerta { get; set; }
        public int Ms { get; set; }
        [System.Text.Json.Serialization.JsonIgnore] public bool Caducado => DateTime.UtcNow > Inicio.AddSeconds(MaxSegundos);
    }
    public record Alerta(int U, string Texto, DateTime F, string Clave);

    static string Clave(int u) => $"borron:texto:{u}";
    public async Task<Texto?> De(int u)
    {
        var v = await cfg.Get(Clave(u));
        if (v == "") return null;
        try { return JsonSerializer.Deserialize<Texto>(v, Js); } catch (JsonException) { return null; }
    }
    public Task Guardar(int u, Texto t) => cfg.Set(Clave(u), JsonSerializer.Serialize(t, Js));

    /// <summary>Deja el texto al agente. Pasados los 10 del día (o sin agente), queda ya contestado con la reserva.</summary>
    public async Task Encargar(int u, string escena, string texto, string situacion, string nivel, string[] cuestan)
    {
        var antes = await De(u);
        if (antes is { Pensando: true, Caducado: false } && antes.Escena == escena) return;   // doble toque
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        var n = antes?.Dia == hoy ? antes.N : 0;
        var t = new Texto
        {
            Id = Guid.NewGuid().ToString("N"), Dia = hoy, N = n + 1, Escena = escena, Cuerpo = texto, Situacion = situacion, Nivel = nivel,
            Cuestan = cuestan, Inicio = DateTime.UtcNow, Pensando = n < MaxDia && agente.Disponible,
        };
        await Guardar(u, t);
        if (t.Pensando) _ = Task.Run(async () =>
        {
            try
            {
                using var s = scopes.CreateScope();
                await s.ServiceProvider.GetRequiredService<BorronLector>().Leer(u, t);
            }
            catch (Exception e) { log.LogError(e, "Borrón: fallo al leer el texto de {U}", u); }
        });
    }

    const string Esquema = """
    {"type":"object","properties":{"respuesta":{"type":"string"},"faltas":{"type":"array","items":{"type":"object","properties":{
     "fragmento":{"type":"string"},"correcto":{"type":"string"},"regla":{"type":"string"},"pista":{"type":"string"}},
     "required":["fragmento","correcto","regla","pista"]}},"alerta":{"type":"boolean"}},"required":["respuesta","faltas","alerta"]}
    """;

    async Task Leer(int u, Texto t)
    {
        var ctx = new JsonObject
        {
            ["situacion"] = t.Situacion,
            ["nivel"] = t.Nivel switch { "A" => "unos 10 años", "B" => "11 o 12 años", _ => "13 años o más" },
            ["le_cuesta"] = new JsonArray(t.Cuestan.Select(x => (JsonNode)x).ToArray()),
            ["reglas"] = new JsonArray(contenido.Reglas.Select(r => (JsonNode)new JsonObject { ["id"] = r.Id, ["de_que_va"] = r.Nombre }).ToArray()),
            ["texto"] = t.Cuerpo,
        };
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(MaxSegundos));
        AgenteService.Resultado res;
        try
        {
            res = await agente.Charla(contenido.Rol, $"Contexto (JSON):\n{ctx.ToJsonString(MarronesContenido.Js)}\n\nContesta como el personaje con el JSON pedido.",
                Esquema, cts.Token, MaxSegundos, conf["Agente:BorronModelo"] ?? "sonnet", conf["Agente:BorronEsfuerzo"] ?? "low");
        }
        catch (OperationCanceledException) { res = new(null, 0, "Sin sitio en la cola a tiempo"); }
        if (res.Error != null) log.LogWarning("Borrón: el agente no ha contestado a {U}: {Error}", u, res.Error);
        var alerta = res.Salida?["alerta"] is JsonValue a && a.TryGetValue<bool>(out var si) && si;
        if (alerta) await cfg.Set($"{PrefijoAlerta}{u}:{t.Id}", JsonSerializer.Serialize(new Alerta(u, t.Cuerpo, DateTime.UtcNow, ""), Js));
        db.ChangeTracker.Clear();
        var ahora = await De(u);
        if (ahora == null || ahora.Id != t.Id || ahora.Aplicado) return;   // ya se siguió con la reserva
        ahora.Pensando = false;
        ahora.Ms = (int)(DateTime.UtcNow - t.Inicio).TotalMilliseconds;
        ahora.Alerta = alerta;
        if (res.Salida is { } o)
        {
            ahora.Respuesta = BorronContenido.S(o, "respuesta").Trim();
            if (ahora.Respuesta.Length > 400) ahora.Respuesta = ahora.Respuesta[..400] + "…";
            if (!alerta && Vetadas().IsMatch(ahora.Respuesta)) ahora.Respuesta = null;   // rompe el cuento: mejor la frase de reserva
            if (!alerta) ahora.Faltas = Validas(t.Cuerpo, o["faltas"] as JsonArray);
        }
        log.LogInformation("Borrón: texto de {U} leído en {Ms} ms, {N} faltas", u, ahora.Ms, ahora.Faltas.Count);
        await Guardar(u, ahora);
    }

    /// <summary>Lo que no se dice nunca en el juego.</summary>
    [GeneratedRegex(@"ortograf|gram[aá]tic|ejercicio|falta de|caballero|señorit", RegexOptions.IgnoreCase)]
    private static partial Regex Vetadas();

    public static Match? Buscar(string texto, string fragmento)
    {
        var m = Regex.Match(texto, @"(?<!\p{L})" + Regex.Escape(fragmento) + @"(?!\p{L})");
        return m.Success ? m : null;
    }

    /// <summary>Lo que dice el agente no se da por bueno: fuera lo que no está en el texto, lo que no cambia nada, lo que es
    /// otra palabra (estilo) y las reglas desconocidas.</summary>
    public List<FaltaTexto> Validas(string texto, JsonArray? faltas)
    {
        var l = new List<(FaltaTexto f, Match m)>();
        foreach (var o in faltas?.OfType<JsonObject>() ?? [])
        {
            string frag = BorronContenido.S(o, "fragmento").Trim(), bien = BorronContenido.S(o, "correcto").Trim(), id = BorronContenido.S(o, "regla"), pista = BorronContenido.S(o, "pista").Trim();
            if (frag == "" || bien == "" || frag.Length > 40 || bien.Length > 40 || bien.Any(char.IsControl) || contenido.Buscar(id) is not { } regla) continue;
            string a = BorronLengua.Norma(frag), b = BorronLengua.Norma(bien);
            if (b == "" || a == b && !(id == "mayus" && char.IsLower(frag[0]) && char.IsUpper(bien[0]))) continue;
            if (BorronLengua.Sonido(a) != BorronLengua.Sonido(b) && BorronLengua.Distancia(a, b) > Math.Max(2, b.Length / 3)) continue;
            if (Buscar(texto, frag) is not { } m || l.Any(x => m.Index < x.m.Index + x.m.Length && x.m.Index < m.Index + m.Length)) continue;
            if (l.Any(x => BorronLengua.Norma(x.f.Fragmento) == a)) continue;
            if (pista == "" || pista.Length > 160 || Vetadas().IsMatch(pista) || $" {BorronLengua.Norma(pista)} ".Contains($" {b} ")) pista = regla.Pista;
            l.Add((new(frag, bien, id, pista), m));
            if (l.Count == MaxFaltas) break;
        }
        return l.Select(x => x.f).ToList();
    }

    // ---------- Avisos para Javi (como los del Liante) ----------
    public async Task<List<Alerta>> Alertas() =>
        (await db.Configs.AsNoTracking().Where(c => c.Clave.StartsWith(PrefijoAlerta) && c.Valor != "").ToListAsync())
        .Select(c => JsonSerializer.Deserialize<Alerta>(c.Valor, Js)! with { Clave = c.Clave }).OrderByDescending(x => x.F).ToList();
    public async Task Vista(string clave)
    {
        if (clave.StartsWith(PrefijoAlerta) && await cfg.Get(clave) != "") await cfg.Set(clave, "");
    }
}
