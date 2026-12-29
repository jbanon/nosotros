using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using Love.Data;
using Love.Models;
using Love.Pages.Juegos;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// «Las cosas de Briska»: el cómic de los lunes (Javier, 2026-12-27). Cuatro viñetas con las caricaturas y Briska, y la broma sale de lo que pasó
/// en la app la semana anterior: un récord, una Briska nueva, una racha; si no hay nada, o de vez en cuando, un guion suelto; y en fechas señaladas,
/// el suyo. Los guiones están en Seed/comic/guiones.txt. Cada lunes se elige uno y se guarda con sus datos (Config «comic:numeros»): ya no cambia.
/// </summary>
public class Comic(AppDb db, ConfigService cfg, Marcas marcas, IWebHostEnvironment env, ILogger<Comic> log)
{
    public record Actor(string Quien, string Gesto);
    public record Globo(string De, string Tipo, string Texto);
    public record Vineta(string Escena, bool Noche, bool Cerca, bool Lluvia, List<Actor> Actores, List<Globo> Globos, string? Cartela, string? Sonido, string? Objeto);
    public record Guion(string Id, string Titulo, string Tipo, string? Desde, string? Hasta, List<Vineta> Vinetas);
    /// <summary>Un número ya publicado. Datos: quien y otro (slugs), juego, valor, briska, dias.</summary>
    public class Numero { public int N { get; set; } public string Lunes { get; set; } = ""; public string Guion { get; set; } = ""; public Dictionary<string, string> Datos { get; set; } = []; }
    /// <summary>Un número listo para dibujar: los textos, con los nombres puestos.</summary>
    public record Pagina(int N, DateOnly Lunes, string Titulo, List<Vineta> Vinetas);

    /// <summary>El primer lunes con cómic. Antes solo lo ve Javi, en vista previa.</summary>
    public static readonly DateOnly Estreno = new(2026, 12, 28);
    const string Clave = "comic:numeros";
    static string ClaveVisto(int u) => $"comic:visto:{u}";
    public static bool Puede(System.Security.Claims.ClaimsPrincipal u) => !u.EsInvitado();

    static readonly SemaphoreSlim turno = new(1, 1);

    // ---------- guiones ----------
    static List<Guion>? _guiones; static DateTime _de;
    public List<Guion> Guiones()
    {
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "comic", "guiones.txt");
        var de = File.GetLastWriteTimeUtc(ruta);
        if (_guiones == null || de != _de) { _guiones = Leer(File.ReadAllLines(ruta)); _de = de; }
        return _guiones;
    }

    static readonly Regex Dice = new(@"^(?<q>\{?[a-z]+\}?)(?: \((?<t>piensa|grita)\))?: (?<x>.+)$");
    public static List<Guion> Leer(IEnumerable<string> lineas)
    {
        var l = new List<Guion>(); Vineta? v = null;
        void Cambia(Vineta n) { l[^1].Vinetas[^1] = n; v = n; }
        foreach (var cruda in lineas)
        {
            var s = cruda.Trim();
            if (s.Length == 0 || s[0] == '#') continue;
            if (s.StartsWith("== "))
            {
                var p = s[3..].Split('|', StringSplitOptions.TrimEntries); var t = p.Length > 3 ? p[3].Split("..") : null;
                l.Add(new(p[0], p[1], p[2], t?[0], t?[1], [])); v = null;
            }
            else if (s.StartsWith("-- "))
            {
                var p = s[3..].Split(' ', StringSplitOptions.RemoveEmptyEntries);
                l[^1].Vinetas.Add(v = new(p[0], p.Contains("noche"), p.Contains("cerca"), p.Contains("lluvia"), [], [], null, null, null));
            }
            else if (v == null) throw new FormatException($"Guion «{l.LastOrDefault()?.Id}»: línea suelta «{s}»");
            else if (s.StartsWith("@ ")) v.Actores.AddRange(s[2..].Split(' ', StringSplitOptions.RemoveEmptyEntries).Select(a => a.Split(':')).Select(a => new Actor(a[0], a.Length > 1 ? a[1] : a[0] == "briska" ? "normal" : "")));
            else if (s.StartsWith("* ")) Cambia(v with { Cartela = s[2..] });
            else if (s.StartsWith("! ")) Cambia(v with { Sonido = s[2..] });
            else if (s.StartsWith("+ ")) Cambia(v with { Objeto = s[2..] });
            else if (Dice.Match(s) is { Success: true } m) v.Globos.Add(new(m.Groups["q"].Value, m.Groups["t"].Success ? m.Groups["t"].Value : "habla", m.Groups["x"].Value));
            else throw new FormatException($"Guion «{l[^1].Id}»: no se entiende «{s}»");
        }
        return l;
    }

    // ---------- números ----------
    public async Task<List<Numero>> Numeros() => await Guardados() ?? [];

    /// <summary>Null si lo guardado no se entiende: entonces no hay cómic, pero tampoco se pisa el archivo.</summary>
    async Task<List<Numero>?> Guardados()
    {
        var v = await cfg.Get(Clave);
        if (v.Length == 0) return [];
        try { return JsonSerializer.Deserialize<List<Numero>>(v); }
        catch (JsonException e) { log.LogError(e, "Cómic: no se entiende Config «{Clave}»", Clave); return null; }
    }

    /// <summary>Los que se pueden leer ya, del primero al último. Si falta el de esta semana (servidor parado el lunes), se hace ahora.</summary>
    public async Task<List<Numero>> Publicados()
    {
        await Poner(Reloj.Hoy);
        return await Numeros();
    }

    /// <summary>Hace el número de la semana si falta; con «elegido», lo cambia por ese guion. Null si aún no toca, si el elegido cuenta
    /// algo que esa semana no ha pasado (nunca se publica un dato de ejemplo) o si lo guardado no se entiende.</summary>
    public async Task<Numero?> Poner(DateOnly hoy, string? elegido = null)
    {
        var lunes = Reloj.Lunes(hoy);
        if (lunes < Estreno) return null;
        var clave = lunes.ToString("yyyy-MM-dd");
        await turno.WaitAsync();
        try
        {
            if (await Guardados() is not { } l) return null;
            var ya = l.FirstOrDefault(x => x.Lunes == clave);
            if (ya != null && elegido == null) return ya;
            if (await Elegir(lunes, l.Where(x => x.Lunes != clave).ToList(), elegido) is not var (g, datos)) return null;
            if (ya != null) { ya.Guion = g.Id; ya.Datos = datos; }
            else l.Add(ya = new() { N = l.Count + 1, Lunes = clave, Guion = g.Id, Datos = datos });
            await cfg.Set(Clave, JsonSerializer.Serialize(l));
            return ya;
        }
        finally { turno.Release(); }
    }

    record Hecho(string Tipo, string Quien, Dictionary<string, string> Datos, int Peso);

    /// <summary>Lo que pasó en la semana anterior y se puede contar delante de todos (lo mismo que ya sale en Récords).</summary>
    async Task<List<Hecho>> Hechos(DateOnly lunes)
    {
        string desde = lunes.AddDays(-7).ToString("yyyy-MM-dd"), hasta = lunes.ToString("yyyy-MM-dd");
        bool Dentro(string? f) => f != null && string.CompareOrdinal(f, desde) >= 0 && string.CompareOrdinal(f, hasta) < 0;
        var gente = await db.Usuarios.AsNoTracking().Where(u => u.Rol != Rol.Invitado).ToListAsync();
        var fichas = new Dictionary<int, Marcas.Ficha>();
        foreach (var g in gente) fichas[g.Id] = await marcas.FichaDe(g.Id);
        var l = new List<Hecho>();
        foreach (var g in gente)
        {
            if (Marrones.SlugDe(g.Rol) is not { } slug) continue;
            foreach (var (id, m) in fichas[g.Id].J)
            {
                // El Borrón no lo ven todos, los de una parada cerrada son sorpresa (Javi los prueba antes) y en los de sumar semanas no hay récord que contar
                if (!Dentro(m.F) || m.M <= 0 || id == "borron" || Marcas.DePaisCerrado(id) || Marcas.Solos.FirstOrDefault(j => j.Id == id) is not { } j || j.Formato == "puntos") continue;
                var otras = fichas.Where(x => x.Key != g.Id && x.Value.J.TryGetValue(id, out var y) && y.F != null && y.M > 0).Select(x => x.Value.J[id].M).ToList();
                var casa = otras.All(o => j.Formato == "seg" ? m.M <= o : m.M >= o);
                if (m.N < 2 && !(casa && otras.Count > 0)) continue;   // la primera partida solo es récord si gana a alguien
                l.Add(new("record", slug, new() { ["juego"] = j.Nombre, ["valor"] = RecordsModel.Valor(j.Formato, m.M) }, (casa ? 2 : 0) + (otras.Count > 0 ? 1 : 0)));
            }
            if (fichas[g.Id] is { Racha: >= 5 } f && f.Ult != null && string.CompareOrdinal(f.Ult, lunes.AddDays(-2).ToString("yyyy-MM-dd")) >= 0) l.Add(new("racha", slug, new() { ["dias"] = $"{f.Racha}" }, f.Racha >= 10 ? 1 : 0));
        }
        foreach (var n in await marcas.Noticias())
            if (n.J.StartsWith("briska:") && Dentro(n.F) && gente.FirstOrDefault(g => g.Id == n.U) is { } g && Marrones.SlugDe(g.Rol) is { } s && Briskas.Todas.Concat(Briskas.DelMundo).FirstOrDefault(b => b.Id == n.J[7..]) is { } b)
                l.Add(new("briska", s, new() { ["briska"] = b.Nombre }, 0));
        return l;
    }

    async Task<(Guion, Dictionary<string, string>)?> Elegir(DateOnly lunes, List<Numero> antes, string? elegido)
    {
        var todos = Guiones(); var hechos = await Hechos(lunes);
        int Usado(string id) => antes.FindLastIndex(x => x.Guion == id);   // -1: nunca; cuanto mayor, más reciente
        int Salio(string q) => antes.FindLastIndex(x => x.Datos.GetValueOrDefault("quien") == q);
        Guion? g = elegido == null ? null : todos.FirstOrDefault(x => x.Id == elegido);
        var md = lunes.ToString("MM-dd");
        g ??= todos.FirstOrDefault(x => x.Tipo == "fecha" && EnFecha(x, md) && !antes.Any(a => a.Guion == x.Id && a.Lunes[..4] == lunes.ToString("yyyy")));
        if (g == null)
        {
            // Dos semanas de lo que ha pasado en casa y una de respiro
            var sueltos = todos.Where(x => x.Tipo == "libre");
            bool DeCasa(Numero x) => todos.FirstOrDefault(t => t.Id == x.Guion)?.Tipo is "record" or "briska" or "racha";
            var toca = antes.Count >= 2 && antes.TakeLast(2).All(DeCasa) ? sueltos : todos.Where(x => hechos.Any(h => h.Tipo == x.Tipo));
            if (!toca.Any()) toca = sueltos;
            g = toca.OrderBy(x => Usado(x.Id)).First();
        }
        var datos = new Dictionary<string, string>();
        if (g.Tipo is "record" or "briska" or "racha")
        {
            // Que vayan saliendo todos: primero quien lleva más tiempo sin salir; de lo suyo, lo mejor
            if (hechos.Where(x => x.Tipo == g.Tipo).OrderBy(x => Salio(x.Quien)).ThenByDescending(x => x.Peso).FirstOrDefault() is not { } h) return null;
            datos = new(h.Datos) { ["quien"] = h.Quien };
        }
        datos["otro"] = Otro(datos.GetValueOrDefault("quien"), lunes.DayNumber / 7);
        return (g, datos);
    }

    /// <summary>¿El lunes cae en el tramo del guion? (MM-dd; en los guiones ningún tramo salta de un año a otro salvo el de fin de año.)</summary>
    static bool EnFecha(Guion g, string md) => string.CompareOrdinal(g.Desde, g.Hasta) <= 0
        ? string.CompareOrdinal(md, g.Desde) >= 0 && string.CompareOrdinal(md, g.Hasta) <= 0
        : string.CompareOrdinal(md, g.Desde) >= 0 || string.CompareOrdinal(md, g.Hasta) <= 0;

    /// <summary>Solo para la vista previa: esto no ha pasado.</summary>
    static Hecho Ejemplo(string tipo) => tipo switch
    {
        "record" => new(tipo, "elsa", new() { ["juego"] = "Tablas relámpago", ["valor"] = "41 aciertos" }, 0),
        "briska" => new(tipo, "marcos", new() { ["briska"] = "Briska Cachas" }, 0),
        _ => new(tipo, "aroa", new() { ["dias"] = "12" }, 0),
    };
    static string Otro(string? quien, int n) => Marrones.Gente.Select(g => g.Slug).Where(s => s != quien).ToArray() is var l ? l[n % l.Length] : "";

    // ---------- páginas ----------
    public Pagina? Montar(Numero n) => Guiones().FirstOrDefault(g => g.Id == n.Guion) is { } g ? Montar(g, n.N, DateOnly.ParseExact(n.Lunes, "yyyy-MM-dd", CultureInfo.InvariantCulture), n.Datos) : null;

    /// <summary>Vista previa de un guion (solo Javi), con datos de ejemplo.</summary>
    public Pagina? Prueba(string id, string? quien = null)
    {
        if (Guiones().FirstOrDefault(g => g.Id == id) is not { } g) return null;
        var h = g.Tipo is "record" or "briska" or "racha" ? Ejemplo(g.Tipo) : null;
        var q = quien != null && Marrones.Gente.Any(x => x.Slug == quien) ? quien : h?.Quien;
        var d = h == null ? new Dictionary<string, string>() : new(h.Datos) { ["quien"] = q! };
        d["otro"] = Otro(q, 1);
        return Montar(g, 0, Reloj.Lunes(Reloj.Hoy), d);
    }

    static Pagina Montar(Guion g, int n, DateOnly lunes, Dictionary<string, string> d)
    {
        static string Nombre(string slug) => Marrones.Gente.FirstOrDefault(x => x.Slug == slug)?.Nombre ?? slug;
        string Q(string q) => q is "{quien}" or "{otro}" ? d.GetValueOrDefault(q[1..^1], "javi") : q;
        string? T(string? t) { if (t != null) foreach (var (k, v) in d) t = t.Replace("{" + k + "}", k is "quien" or "otro" ? Nombre(v) : v); return t; }
        return new(n, lunes, g.Titulo, g.Vinetas.Select(v => v with
        {
            Actores = v.Actores.Select(a => a with { Quien = Q(a.Quien) }).ToList(),
            Globos = v.Globos.Select(b => b with { De = Q(b.De), Texto = T(b.Texto)! }).ToList(),
            Cartela = T(v.Cartela), Sonido = T(v.Sonido),
        }).ToList());
    }

    /// <summary>Recorte de cuerpo entero de alguien de casa (fuera de wwwroot: solo con sesión).</summary>
    public string? Ruta(string? slug)
    {
        if (slug == null || !Marrones.Gente.Any(g => g.Slug == slug)) return null;
        var r = Path.Combine(env.ContentRootPath, "Seed", "comic", "img", slug + ".webp");
        return File.Exists(r) ? r : null;
    }

    // ---------- leído ----------
    public async Task<int> Visto(int u) => int.TryParse(await cfg.Get(ClaveVisto(u)), out var n) ? n : 0;
    public async Task Leido(int u, int n) { if (n > await Visto(u)) await cfg.Set(ClaveVisto(u), $"{n}"); }
}

/// <summary>Publica el cómic a las 00:00 de cada lunes (y al arrancar, si falta el de esta semana), para que cuente la semana recién acabada.</summary>
public class ComicProgramador(IServiceScopeFactory scopes, ILogger<ComicProgramador> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(6), ct);
            while (true)
            {
                var espera = TimeSpan.FromHours(1);
                try
                {
                    using var s = scopes.CreateScope();
                    await s.ServiceProvider.GetRequiredService<Comic>().Poner(Reloj.Hoy);
                }
                catch (Exception e) { log.LogError(e, "Cómic: no se pudo publicar el número de esta semana"); }
                var falta = Reloj.Lunes(Reloj.Hoy).AddDays(7).ToDateTime(TimeOnly.MinValue) - Reloj.Ahora + TimeSpan.FromSeconds(2);
                await Task.Delay(falta < espera ? falta : espera, ct);
            }
        }
        catch (OperationCanceledException) { }
    }
}
