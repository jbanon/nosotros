using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// «Marrones de casa» (Javier, 2026-12-10): situaciones del día a día para pensar, sin que parezca nunca una clase.
/// El contenido vive en Seed/pensar/t1.json … t8.json y final.json (lo escribió un agente; ver Seed/pensar/guia.md).
/// Esta clase solo lo carga una vez (singleton) y lo ofrece ya ordenado; el progreso de cada uno está en
/// <see cref="Marrones"/>.
/// </summary>
public class MarronesContenido(IWebHostEnvironment env)
{
    public record Carta(string Id, string Emo, string Nom, string Txt, int Temporada, int N);
    public record Marron(string Id, string Titulo, string Emoji, string Teaser, int Temporada, int Numero, int Orden,
                         string[] Cartas, int Grupo, int Rafaga, int Escalas, int Dilemas, JsonObject Json);
    public record Temporada(int Numero, string Titulo, string Subtitulo, string Emoji, string Apodo, string[] Pistas,
                            JsonObject Ficha, List<Marron> Marrones);

    public static readonly JsonSerializerOptions Js = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
    /// <summary>JSON para meter en un &lt;script type="application/json"&gt; sin que un «&lt;/» lo cierre.</summary>
    public static string JsonScript(object o) => JsonSerializer.Serialize(o, Js).Replace("</", "<\\/");

    (List<Temporada> t, Dictionary<string, Carta> c, JsonObject f)? datos;
    (List<Temporada> t, Dictionary<string, Carta> c, JsonObject f) D => datos ??= Cargar();

    public IReadOnlyList<Temporada> Temporadas => D.t;
    public IReadOnlyDictionary<string, Carta> Cartas => D.c;
    public JsonObject Final => D.f;
    public IEnumerable<Marron> Todos => D.t.SelectMany(t => t.Marrones);
    public int Total => Todos.Count();
    public Marron? Buscar(string? id) => id == null ? null : Todos.FirstOrDefault(m => m.Id == id);

    (List<Temporada>, Dictionary<string, Carta>, JsonObject) Cargar()
    {
        var dir = Path.Combine(env.ContentRootPath, "Seed", "pensar");
        var temporadas = new List<Temporada>();
        var cartas = new Dictionary<string, Carta>();
        int orden = 0;
        for (var i = 1; i <= 8; i++)
        {
            var ruta = Path.Combine(dir, $"t{i}.json");
            if (!File.Exists(ruta)) continue;
            var t = JsonNode.Parse(File.ReadAllText(ruta))!.AsObject();
            var dis = t["disfrazado"] as JsonObject;
            var lista = new List<Marron>();
            var num = 0;
            foreach (var m in (t["marrones"] as JsonArray ?? []).OfType<JsonObject>())
            {
                num++;
                var ids = new List<string>();
                foreach (var c in (m["cartas"] as JsonArray ?? []).OfType<JsonObject>())
                {
                    var id = S(c, "id");
                    ids.Add(id);
                    cartas.TryAdd(id, new Carta(id, S(c, "emo"), S(c, "nom"), S(c, "txt"), i, cartas.Count + 1));
                }
                var pasos = (m["pasos"] as JsonArray ?? []).OfType<JsonObject>().ToList();
                int Cuenta(string tipo, string lista) => pasos.Where(p => S(p, "tipo") == tipo).Sum(p => (p[lista] as JsonArray)?.Count ?? 0);
                lista.Add(new Marron(S(m, "id"), S(m, "titulo"), S(m, "emoji"), S(m, "teaser"), i, num, orden++, ids.ToArray(),
                    Cuenta("grupo", "mensajes"), Cuenta("rafaga", "frases"), pasos.Count(p => S(p, "tipo") == "escala"),
                    pasos.Count(p => S(p, "tipo") == "dilema"), m));
            }
            temporadas.Add(new Temporada(i, S(t, "titulo"), S(t, "subtitulo"), S(t, "emoji"), dis == null ? "" : S(dis, "apodo"),
                (dis?["pistas"] as JsonArray)?.Select(p => p!.GetValue<string>()).ToArray() ?? [],
                t["ficha"] as JsonObject ?? new JsonObject(), lista));
        }
        var rf = Path.Combine(dir, "final.json");
        var final = File.Exists(rf) ? JsonNode.Parse(File.ReadAllText(rf))!.AsObject() : new JsonObject();
        return (temporadas, cartas, final);
    }

    static string S(JsonObject o, string k) => o[k]?.GetValue<string>() ?? "";
}

/// <summary>
/// Progreso de «Marrones de casa» por usuario, en Config["marrones:prog:{id}"] (JSON): marrones hechos (fecha, cocos,
/// aciertos a la primera), cartas, elecciones de los dilemas y respuestas de las escalas. Javi y Raquel lo tienen todo
/// abierto para explorar; los niños lo ven solo si Config["marrones:ninos"] = "1" (Admin › Configuración) y van en orden.
/// </summary>
public class Marrones(MarronesContenido contenido, ConfigService cfg, AppDb db, IWebHostEnvironment env)
{
    public const string ClaveNinos = "marrones:ninos";
    static string Clave(int u) => $"marrones:prog:{u}";
    public MarronesContenido C => contenido;

    public record Persona(string Slug, string Nombre, string Color);
    /// <summary>Los 7 que juegan, en el orden de la portada (con el color de su nombre en los bocadillos).</summary>
    public static readonly Persona[] Gente =
    [
        new("javi", "Javi", "#c0392b"), new("raquel", "Raquel", "#8e44ad"), new("naia", "Naia", "#b9770e"),
        new("marcos", "Marcos", "#1f5fa8"), new("elsa", "Elsa", "#16856b"), new("miranda", "Miranda", "#d1497a"),
        new("aroa", "Aroa", "#c2621a"),
    ];

    public class Hecho
    {
        public string F { get; set; } = "";
        public int Cocos { get; set; }
        public int Prim { get; set; }
        public int Tot { get; set; }
    }

    public class Progreso
    {
        public Dictionary<string, Hecho> Hechos { get; set; } = [];
        public List<string> Cartas { get; set; } = [];
        public Dictionary<string, string> Elec { get; set; } = [];
        public Dictionary<string, int[]> Esc { get; set; } = [];
        public int Cocos => Hechos.Values.Sum(h => h.Cocos);
    }

    static readonly JsonSerializerOptions JsProg = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public static bool Explora(ClaimsPrincipal u) => u.EsAdmin() || u.IsInRole(nameof(Rol.Raquel));

    public async Task<bool> Puede(ClaimsPrincipal u)
    {
        if (u.Identity?.IsAuthenticated != true || u.EsInvitado()) return false;
        if (Explora(u)) return true;
        return u.EsNina() && await NinosAbierto();
    }

    /// <summary>Abierto a los niños salvo que Javi lo cierre en Admin (Javier, 2026-12-10: «para todos»).</summary>
    public async Task<bool> NinosAbierto() => await cfg.Get(ClaveNinos, "1") != "0";
    public Task AbrirNinos(bool si) => cfg.Set(ClaveNinos, si ? "1" : "0");

    public static string? SlugDe(Rol r) => r switch { Rol.Admin => "javi", Rol.Raquel => "raquel", _ => Ninas.De(r)?.Slug };

    public async Task<Progreso> De(int u) => Leer(await cfg.Get(Clave(u)));

    static Progreso Leer(string v)
    {
        if (string.IsNullOrWhiteSpace(v)) return new();
        try { return JsonSerializer.Deserialize<Progreso>(v, JsProg) ?? new(); } catch { return new(); }
    }

    public Task Guardar(int u, Progreso p) => cfg.Set(Clave(u), JsonSerializer.Serialize(p, JsProg));

    /// <summary>Progreso de los 7 (por slug); los que aún no han jugado salen vacíos.</summary>
    public async Task<Dictionary<string, Progreso>> DeTodos()
    {
        var usuarios = await db.Usuarios.Where(x => x.Rol != Rol.Invitado).Select(x => new { x.Id, x.Rol }).ToListAsync();
        var claves = usuarios.Select(x => Clave(x.Id)).ToList();
        var valores = await db.Configs.Where(c => claves.Contains(c.Clave)).ToDictionaryAsync(c => c.Clave, c => c.Valor);
        var r = Gente.ToDictionary(g => g.Slug, _ => new Progreso());
        foreach (var x in usuarios)
            if (SlugDe(x.Rol) is { } s && valores.TryGetValue(Clave(x.Id), out var v)) r[s] = Leer(v);
        return r;
    }

    /// <summary>¿Puede jugar este marrón? Javi y Raquel, todos; el resto, en orden (abierto si el anterior está hecho).</summary>
    public bool Abierto(ClaimsPrincipal u, Progreso p, MarronesContenido.Marron m)
    {
        if (Explora(u) || m.Orden == 0 || p.Hechos.ContainsKey(m.Id)) return true;
        var anterior = contenido.Todos.FirstOrDefault(x => x.Orden == m.Orden - 1);
        return anterior != null && p.Hechos.ContainsKey(anterior.Id);
    }

    public bool TemporadaHecha(Progreso p, MarronesContenido.Temporada t) => t.Marrones.All(m => p.Hechos.ContainsKey(m.Id));
    public bool TodoHecho(Progreso p) => contenido.Todos.All(m => p.Hechos.ContainsKey(m.Id));

    /// <summary>
    /// Apunta un marrón terminado. Los cocos se calculan aquí (2 por carta, 1 por acierto a la primera, 2 por escala y
    /// 1 por cada elección de dilema) con lo que dice el móvil, recortado a lo que da de sí el marrón. Si se repite, se
    /// queda lo mejor.
    /// </summary>
    public async Task<(Hecho hecho, bool nuevo, int cartasNuevas)> Terminar(int u, MarronesContenido.Marron m, IEnumerable<string> cartas, int grupoPrim, int rafagaOk)
    {
        var p = await De(u);
        var validas = cartas.Where(c => m.Cartas.Contains(c)).Distinct().ToList();
        var prim = Math.Clamp(grupoPrim, 0, m.Grupo) + Math.Clamp(rafagaOk, 0, m.Rafaga);
        var cocos = 2 * validas.Count + prim + 2 * m.Escalas + 2 * m.Dilemas;
        var h = new Hecho { F = Reloj.Hoy.ToString("yyyy-MM-dd"), Cocos = cocos, Prim = prim, Tot = m.Grupo + m.Rafaga };
        var nuevo = !p.Hechos.TryGetValue(m.Id, out var antes);
        if (antes != null)
        {
            h.F = antes.F;   // la fecha de la primera vez (cuenta para la quincena en que se hizo)
            if (antes.Cocos > h.Cocos) h.Cocos = antes.Cocos;
            if (antes.Prim > h.Prim) h.Prim = antes.Prim;
        }
        p.Hechos[m.Id] = h;
        var nuevas = validas.Count(c => !p.Cartas.Contains(c));
        p.Cartas.AddRange(validas.Where(c => !p.Cartas.Contains(c)));
        await Guardar(u, p);
        return (h, nuevo, nuevas);
    }

    public async Task Elegir(int u, string clave, string valor)
    {
        var p = await De(u);
        p.Elec[clave] = valor;
        await Guardar(u, p);
    }

    public async Task Escala(int u, string clave, int[] valores)
    {
        var p = await De(u);
        p.Esc[clave] = valores.Select(v => Math.Clamp(v, 0, 10)).ToArray();
        await Guardar(u, p);
    }

    // ---------- Quincena (premio: de momento solo se ve el camino) ----------
    public static (DateOnly desde, DateOnly hasta) Quincena(DateOnly d) =>
        d.Day <= 15 ? (new DateOnly(d.Year, d.Month, 1), new DateOnly(d.Year, d.Month, 15))
                    : (new DateOnly(d.Year, d.Month, 16), new DateOnly(d.Year, d.Month, DateTime.DaysInMonth(d.Year, d.Month)));

    public static int HechosEnQuincena(Progreso p, DateOnly hoy)
    {
        var (a, b) = Quincena(hoy);
        return p.Hechos.Values.Count(h => DateOnly.TryParse(h.F, out var f) && f >= a && f <= b);
    }

    // ---------- Caricaturas: Seed/pensar/img/{slug}-cara.jpg (en el repo: Javier, 2026-12-10) ----------
    public string CarpetaCaras => Path.GetFullPath(Path.Combine(env.ContentRootPath, "Seed", "pensar", "img"));
    public string? RutaCara(string slug) =>
        Gente.Any(g => g.Slug == slug) && File.Exists(Path.Combine(CarpetaCaras, slug + "-cara.jpg")) ? Path.Combine(CarpetaCaras, slug + "-cara.jpg") : null;
    /// <summary>Slugs con caricatura (los que no, salen con su inicial).</summary>
    public string[] ConCara() => Gente.Where(g => RutaCara(g.Slug) != null).Select(g => g.Slug).ToArray();
}
