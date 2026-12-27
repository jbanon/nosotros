using System.Globalization;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace Love.Services;

/// <summary>
/// «Briska y el calcetín perdido»: la aventura gráfica por capítulos (Javier, 2026-12-28: uno por semana y una partida por persona).
/// Los capítulos son datos (Seed/calcetin/capitulos.json con las fechas y capN.json con escenas, reglas, paneles y textos); el motor
/// está en js/calcetin-motor.js y la pantalla en js/calcetin.js. Cada capítulo se comprueba con tools/calcetin/comprueba.js.
/// Aquí se guarda lo que lleva cada uno: Config «calcetin:{usuario}».
/// </summary>
public partial class Calcetin(IWebHostEnvironment env, ConfigService cfg, Marcas marcas, ILogger<Calcetin> log)
{
    public const int Calcetines = 10;   // escondidos en cada capítulo

    /// <summary>Un capítulo de la lista. «Desde» null: aún no tiene fecha (no está hecho).</summary>
    public record Capitulo([property: JsonPropertyName("n")] int N, [property: JsonPropertyName("id")] string Id, [property: JsonPropertyName("titulo")] string Titulo,
        [property: JsonPropertyName("sub")] string Sub, [property: JsonPropertyName("desde")] DateOnly? Desde);

    /// <summary>Una partida: escena, hechos, bolsa, calcetines, pistas pedidas en total y pistas ya vistas del objetivo de ahora.</summary>
    public class Partida
    {
        [JsonPropertyName("esc")] public string Esc { get; set; } = "";
        [JsonPropertyName("f")] public List<string> F { get; set; } = [];
        [JsonPropertyName("b")] public List<string> B { get; set; } = [];
        [JsonPropertyName("c")] public List<string> C { get; set; } = [];
        [JsonPropertyName("p")] public int P { get; set; }
        [JsonPropertyName("h")] public Dictionary<string, int> H { get; set; } = [];
    }
    /// <summary>Lo de una persona: la partida de cada capítulo, los terminados (aunque los vuelva a empezar) y el cajón de calcetines.</summary>
    public class Todo
    {
        public Dictionary<string, Partida> Partidas { get; set; } = [];
        public List<string> Hechos { get; set; } = [];
        public Dictionary<string, List<string>> Cajon { get; set; } = [];
    }
    public record Guardado(bool Primera, object? Dado);

    /// <summary>Cómo es el calcetín número i de los escondidos: dibujo, fondo, adorno y talón con puntera (los símbolos cz-c-… de _CalcetinDibujos).</summary>
    public record Pinta([property: JsonPropertyName("d")] string D, [property: JsonPropertyName("a")] string A, [property: JsonPropertyName("b")] string B, [property: JsonPropertyName("c")] string C);
    public static readonly Pinta[] Pintas =
    [
        new("lunares", "#e8604c", "#fff6e2", "#ffd23f"), new("r2", "#4f9a6a", "#ffd23f", "#fff6e2"), new("rombos", "#3f7fc4", "#fff6e2", "#e8604c"), new("r3", "#8a63b8", "#ffd23f", "#ffd23f"), new("lunares", "#ffd23f", "#d6312b", "#3f7fc4"),
        new("r2", "#f3b5d0", "#8a63b8", "#8a63b8"), new("rombos", "#4f9a6a", "#ffd23f", "#ffd23f"), new("r3", "#fff6e2", "#3f7fc4", "#3f7fc4"), new("lunares", "#8fb7e8", "#fff6e2", "#8a63b8"), new("rombos", "#2a2433", "#e8604c", "#ffd23f"),
    ];

    static readonly SemaphoreSlim turno = new(1, 1);   // dos avisos a la vez del mismo móvil no se pisan
    string Dir => Path.Combine(env.ContentRootPath, "Seed", "calcetin");

    public static bool Puede(ClaimsPrincipal u) => !u.EsInvitado();

    public List<Capitulo> Capitulos() => JsonSerializer.Deserialize<List<Capitulo>>(File.ReadAllText(Path.Combine(Dir, "capitulos.json")))!;
    /// <summary>Se puede jugar: tiene fecha, ha llegado y está hecho. Javi entra antes, para probarlo.</summary>
    public bool Abierto(Capitulo c, bool admin) => c.Desde != null && (admin || c.Desde <= Reloj.Hoy) && File.Exists(Ruta(c));
    string Ruta(Capitulo c) => Path.Combine(Dir, c.Id + ".json");
    public string Texto(Capitulo c) => File.ReadAllText(Ruta(c));

    static string Clave(int u) => $"calcetin:{u}";

    /// <summary>Null si lo guardado no se puede leer: se juega sin guardar antes que escribir encima.</summary>
    async Task<Todo?> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Todo>(v) ?? new(); }
        catch (JsonException e) { log.LogError(e, "Calcetín: no se lee «{Clave}»", Clave(u)); return null; }
    }
    public async Task<Todo> De(int u) => await Leer(u) ?? new();

    [GeneratedRegex("^[a-z0-9]{1,24}$")] private static partial Regex Corto();
    static List<string> Limpia(List<string>? l) => (l ?? []).Where(x => x != null && Corto().IsMatch(x)).Distinct().Take(80).ToList();

    /// <summary>Guarda la partida. Al terminar un capítulo por primera vez cuenta como partida jugada y da la tirada del dado.
    /// Null si no cuadra (un final sin haber resuelto lo de antes) o si lo guardado no se lee.</summary>
    public async Task<Guardado?> Guardar(int u, Capitulo c, Partida p)
    {
        using var doc = JsonDocument.Parse(Texto(c)); var r = doc.RootElement;
        var escenas = r.GetProperty("escenas"); var objetos = r.GetProperty("objetos");
        var calcetines = r.GetProperty("calcetines").EnumerateArray().Select(x => x.GetProperty("id").GetString()!).ToHashSet();
        var pasos = r.GetProperty("objetivos").EnumerateArray().Select(x => x.GetProperty("hecho").GetString()!).ToList();
        if (p.Esc == null || !escenas.TryGetProperty(p.Esc, out _)) return null;
        p.F = Limpia(p.F); p.B = Limpia(p.B).Where(x => objetos.TryGetProperty(x, out _)).ToList(); p.C = Limpia(p.C).Where(calcetines.Contains).ToList();
        p.P = Math.Clamp(p.P, 0, 999); p.H = (p.H ?? []).Where(x => pasos.Contains(x.Key)).ToDictionary(x => x.Key, x => Math.Clamp(x.Value, 0, 3));
        var fin = p.F.Contains("fin");
        if (fin && !pasos.All(p.F.Contains)) return null;
        bool primera;
        await turno.WaitAsync();
        try
        {
            if (await Leer(u) is not { } t) return null;
            t.Partidas[c.Id] = p;
            t.Cajon[c.Id] = t.Cajon.GetValueOrDefault(c.Id, []).Union(p.C).ToList();
            primera = fin && !t.Hechos.Contains(c.Id);
            if (primera) t.Hechos.Add(c.Id);
            await cfg.Set(Clave(u), JsonSerializer.Serialize(t));
        }
        finally { turno.Release(); }
        if (!primera) return new(false, null);
        await marcas.Actividad(u);
        var dado = await marcas.Tirar(u, "calcetin", $"Por terminar el capítulo {c.N.ToString(CultureInfo.InvariantCulture)} del calcetín perdido");
        return new(true, dado ?? await marcas.Constancia(u, "calcetin"));
    }
}
