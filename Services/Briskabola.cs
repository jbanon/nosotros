using System.Text.Json;

namespace Love.Services;

/// <summary>Briskabola (ids «bumpy»): Briska hecha pelota, el Bumpy de casa. Todo el juego corre en el móvil (js/bumpy/); aquí se
/// leen los mundos (Seed/bumpy/mundo-N.json, fuera de wwwroot: se sirven solo con sesión; añadir un mundo es añadir su fichero y su línea en Marcas) y se guarda
/// el progreso de cada uno en Config["bumpy:{u}"]: por pantalla, el mejor tiempo y los botes de ese tiempo.
/// Récords: «bumpy» (pantallas superadas) y «bumpyN» (tiempo del mundo N: la suma de sus mejores tiempos, con todas superadas).</summary>
public class Briskabola(ConfigService cfg, Marcas marcas, IWebHostEnvironment env)
{
    public record Pantalla(string Id, string Nombre);
    public record Mundo(int N, string Nombre, List<Pantalla> Pantallas);
    public class Pasada
    {
        public int Ms { get; set; }     // mejor tiempo
        public int B { get; set; }      // botes en ese tiempo
        public int N { get; set; }      // veces superada
    }
    /// <summary>Mundos previstos (los que aún no tienen fichero salen como «muy pronto»).</summary>
    public const int Previstos = 5;

    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    static (string V, List<Mundo> L)? cache;
    string Carpeta => Path.Combine(env.ContentRootPath, "Seed", "bumpy");
    /// <summary>Cambia al tocar cualquier fichero de niveles (para que el móvil no use los viejos).</summary>
    public string Version => Directory.GetFiles(Carpeta, "mundo-*.json").Select(f => File.GetLastWriteTimeUtc(f).Ticks).DefaultIfEmpty(0).Max().ToString("x");

    public string? Ruta(int n) => Path.Combine(Carpeta, $"mundo-{n}.json") is var r && File.Exists(r) ? r : null;

    public List<Mundo> Mundos()
    {
        var v = Version;
        if (cache is { } c && c.V == v) return c.L;
        var l = new List<Mundo>();
        foreach (var f in Directory.GetFiles(Carpeta, "mundo-*.json"))
        {
            using var d = JsonDocument.Parse(File.ReadAllText(f));
            var r = d.RootElement;
            l.Add(new Mundo(r.GetProperty("mundo").GetInt32(), r.GetProperty("nombre").GetString()!,
                r.GetProperty("pantallas").EnumerateArray().Select(p => new Pantalla(p.GetProperty("id").GetString()!, p.GetProperty("nombre").GetString()!)).ToList()));
        }
        l = l.OrderBy(m => m.N).ToList();
        cache = (v, l);
        return l;
    }

    static string Clave(int u) => $"bumpy:{u}";
    public async Task<Dictionary<string, Pasada>> Progreso(int u)
    {
        var v = await cfg.Get(Clave(u));
        if (v == "") return new();
        try { return JsonSerializer.Deserialize<Dictionary<string, Pasada>>(v, Opc) ?? new(); } catch (JsonException) { return new(); }
    }
    /// <summary>Una pantalla se abre al superar la anterior (también de un mundo al siguiente). Javi las tiene todas.</summary>
    public bool Abierta(string id, Dictionary<string, Pasada> pr, bool admin)
    {
        var ids = Mundos().SelectMany(m => m.Pantallas).Select(p => p.Id).ToList();
        var i = ids.IndexOf(id);
        return i >= 0 && (admin || i == 0 || pr.ContainsKey(id) || pr.ContainsKey(ids[i - 1]));
    }
    /// <summary>Suma de los mejores tiempos de un mundo, en segundos (null si queda alguna por superar).</summary>
    public static int? Tiempo(Mundo m, Dictionary<string, Pasada> pr) =>
        m.Pantallas.All(p => pr.ContainsKey(p.Id)) ? (int)Math.Ceiling(m.Pantallas.Sum(p => (long)pr[p.Id].Ms) / 1000.0) : null;

    /// <summary>Pantalla superada. Null si no existe, está cerrada o el tiempo no es creíble.</summary>
    public async Task<object?> Superar(int u, bool admin, string id, int ms, int botes)
    {
        var mundo = Mundos().FirstOrDefault(m => m.Pantallas.Any(p => p.Id == id));
        var pr = await Progreso(u);
        if (mundo == null || !Abierta(id, pr, admin) || ms < 1000 || ms > 6 * 3600 * 1000 || botes < 1 || botes > 100000) return null;
        var antes = Tiempo(mundo, pr);
        var nueva = !pr.TryGetValue(id, out var p);
        p ??= pr[id] = new Pasada();
        var mejora = !nueva && ms < p.Ms;
        if (nueva || mejora) { p.Ms = ms; p.B = botes; }
        p.N++;
        await cfg.Set(Clave(u), JsonSerializer.Serialize(pr, Opc));
        var ahora = Tiempo(mundo, pr);
        // El reto del dado: superar la última pantalla de un mundo con todas las demás hechas.
        var acaba = ahora != null && mundo.Pantallas[^1].Id == id;
        var (_, _, dado) = await marcas.Apuntar(u, "bumpy", pr.Count, acaba);
        if (ahora is int s && (antes == null || s < antes))
        {
            await marcas.Importar(u, new() { [$"bumpy{mundo.N}"] = (s, 1, 1) });
            await marcas.Anunciar(u, $"bumpy{mundo.N}", s);
        }
        return new { ms = p.Ms, botes = p.B, nueva, mejora, mundo = acaba ? ahora : null, dado };
    }
}
