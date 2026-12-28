using System.Text.Json;
using System.Text.Json.Serialization;

namespace Love.Services;

/// <summary>
/// «Croquetas al vapor», la prueba de los reflejos de China (Briska por el mundo): arcade de diez pantallas en el que Briska
/// revienta a palillazos las croquetas que botan. El juego corre en el móvil (js/mundo/croquetas*.js) con las pantallas de
/// Seed/mundo/china/croquetas.json; aquí se guarda lo que lleva cada uno (Config «mundo-croquetas:{id}») y se dan los premios:
/// las cinco primeras pantallas → Briska Kung Fu y la prueba superada; <see cref="EstrellasDragon"/> estrellas → Briskadragón.
/// </summary>
public class CroquetasChina(IWebHostEnvironment env, ConfigService cfg, MundoBriska mundo, Briskas briskas, Marcas marcas)
{
    public const int EstrellasDragon = 12;
    /// <summary>Con las cinco primeras pantallas se supera la prueba (y llega Kung Fu); de la 6 a la 10 es «el camino largo»,
    /// que suma estrellas y récord pero no cuenta para el sello: quien ya lo tenía no pierde nada.</summary>
    public const int PantallasPrueba = 5;
    public const string Juego = "croquetas";

    public record Pantalla(
        [property: JsonPropertyName("n")] int N, [property: JsonPropertyName("id")] string Id,
        [property: JsonPropertyName("nombre")] string Nombre, [property: JsonPropertyName("par")] int Par,
        [property: JsonPropertyName("limite")] int Limite = 0);   // contrarreloj: segundos que hay (0 = sin límite)
    record Fichero([property: JsonPropertyName("pantallas")] List<Pantalla> Pantallas);

    /// <summary>Lo mejor que ha hecho en una pantalla: estrellas, puntos y segundos.</summary>
    public class Hito { public int E { get; set; } public int P { get; set; } public int S { get; set; } }

    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Estrellas, bool Mejora, int Total, int EstrellasTotal, bool Superada, List<Premio> Briskas, object? Dado);

    static string? _json; static List<Pantalla>? _pantallas; static DateTime _de;

    /// <summary>Las pantallas tal cual están en Seed (se le dan enteras al juego) y su ficha corta. Se relee si cambia el fichero.</summary>
    public (string Json, List<Pantalla> Lista) Pantallas()
    {
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "mundo", "china", "croquetas.json");
        var de = File.GetLastWriteTimeUtc(ruta);
        if (_json == null || de != _de)
        {
            var json = File.ReadAllText(ruta);
            _pantallas = JsonSerializer.Deserialize<Fichero>(json)!.Pantallas;
            _json = json; _de = de;
        }
        return (_json, _pantallas!);
    }

    static string Clave(int u) => $"mundo-croquetas:{u}";

    public async Task<Dictionary<int, Hito>> Progreso(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Dictionary<int, Hito>>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una pantalla pasada. Solo vale la siguiente a la última superada (o repetir una anterior). Las estrellas se cuentan
    /// aquí: una por pasarla, otra por hacerlo dentro del tiempo y otra por no llevarse ni un croquetazo. Devuelve null si no cuadra.
    /// </summary>
    public async Task<Resultado?> Pasada(int u, int n, double seg, int golpes, int puntos)
    {
        var (_, lista) = Pantallas();
        var p = lista.FirstOrDefault(x => x.N == n);
        var prog = await Progreso(u);
        if (p == null || n > prog.Count + 1 || double.IsNaN(seg) || seg < 3 || seg > 900 || golpes < 0) return null;
        if (p.Limite > 0 && seg > p.Limite) return null;   // en la contrarreloj no se puede haber pasado tarde
        puntos = Math.Clamp(puntos, 0, 6000);   // ninguna pantalla da tanto ni de lejos
        var e = 1 + (seg <= p.Par ? 1 : 0) + (golpes == 0 ? 1 : 0);
        var s = (int)Math.Ceiling(seg);
        var h = prog.TryGetValue(n, out var x) ? x : prog[n] = new Hito { S = s };
        var mejora = e > h.E || puntos > h.P;
        h.E = Math.Max(h.E, e); h.P = Math.Max(h.P, puntos); h.S = Math.Min(h.S, s);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(prog));

        var total = prog.Values.Sum(v => v.P);
        var estrellas = prog.Values.Sum(v => v.E);
        var superada = prog.Count >= PantallasPrueba;
        var nuevas = new List<Premio>();
        async Task Dar(string id)
        {
            if (!await briskas.Desbloquear(u, id)) return;
            var b = Briskas.China.First(c => c.Id == id);
            nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
            await marcas.Anunciar(u, "briska:" + id, 0);
        }
        if (superada) { await mundo.Marcar(u, MundoBriska.China.Marca("arcade")); await Dar("kungfu"); }
        if (estrellas >= EstrellasDragon) await Dar("dragon");
        var (_, _, dado) = await marcas.Apuntar(u, Juego, total, golpes == 0);
        return new(e, mejora, total, estrellas, superada, nuevas, dado);
    }
}
