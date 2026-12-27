using System.Text.Json;
using System.Text.Json.Serialization;

namespace Love.Services;

/// <summary>
/// La prueba de la paciencia de China (Briska por el mundo): seis puzzles con fotos y una pintura de China, con el mismo motor
/// y los mismos récords (puzzle16/36/64) que los rápidos de /Juegos/Puzzle. Las fichas están en Seed/mundo/china/puzzles.json y
/// las imágenes en wwwroot/img/mundo/china/puzzles. Aquí se guarda lo que lleva cada uno (Config «mundo-puzzles:{id}») y se da
/// el premio: los seis terminados, con las piezas que sean → prueba superada y Briska de Terracota.
/// </summary>
public class PuzzlesChina(IWebHostEnvironment env, ConfigService cfg, MundoBriska mundo, Briskas briskas, Marcas marcas, ILogger<PuzzlesChina> log)
{
    public const string Marca = "china-puzzles", Premio = "terracota";
    public static readonly int[] Tamanos = [16, 36, 64];
    /// <summary>Con estas piezas o más, el sello del puzzle es el dorado.</summary>
    public const int Maestro = 36;

    public record Puzzle(
        [property: JsonPropertyName("id")] string Id, [property: JsonPropertyName("titulo")] string Titulo,
        [property: JsonPropertyName("lugar")] string Lugar, [property: JsonPropertyName("w")] int W, [property: JsonPropertyName("h")] int H,
        [property: JsonPropertyName("dato")] string Dato, [property: JsonPropertyName("pulga")] string Pulga,
        [property: JsonPropertyName("autor")] string Autor, [property: JsonPropertyName("licencia")] string Licencia,
        [property: JsonPropertyName("fuente")] string Fuente)
    {
        [JsonIgnore] public string Img => $"/img/mundo/china/puzzles/{Id}.webp";
        /// <summary>La página de la licencia en Creative Commons, si la foto lleva una.</summary>
        [JsonIgnore] public string? LicenciaUrl => Licencia.Split(' ') is ["CC", var tipo, var v] ? $"https://creativecommons.org/licenses/{tipo.ToLowerInvariant()}/{v}/" : null;
        [JsonIgnore] public string Mini => $"/img/mundo/china/puzzles/{Id}-mini.webp";
    }
    record Fichero([property: JsonPropertyName("puzzles")] List<Puzzle> Puzzles);

    /// <summary>Lo mejor que ha hecho con un puzzle: el mayor número de piezas y su tiempo.</summary>
    public class Hito { public int N { get; set; } public int S { get; set; } }

    public record Briska(string Nombre, string Frase, string? Img);
    public record Resultado(bool Primera, int Hechos, bool Superada, bool Record, int Mejor, List<Briska> Briskas, object? Dado);

    static List<Puzzle>? _lista; static DateTime _de;
    public List<Puzzle> Lista()
    {
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "mundo", "china", "puzzles.json");
        var de = File.GetLastWriteTimeUtc(ruta);
        if (_lista == null || de != _de) { _lista = JsonSerializer.Deserialize<Fichero>(File.ReadAllText(ruta))!.Puzzles; _de = de; }
        return _lista;
    }

    static string Clave(int u) => $"mundo-puzzles:{u}";

    /// <summary>Lo que lleva montado. Null si lo guardado no se puede leer: se enseña como vacío, pero no se escribe encima.</summary>
    async Task<Dictionary<string, Hito>?> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Dictionary<string, Hito>>(v) ?? new(); }
        catch (JsonException e) { log.LogError(e, "Puzzles de China: no se lee «{Clave}»", Clave(u)); return null; }
    }
    public async Task<Dictionary<string, Hito>> Progreso(int u) => await Leer(u) ?? new();

    /// <summary>Más de esto no cuenta como tiempo: es un puzzle que se dejó abierto. Se apunta como montado, con este tope.</summary>
    public const int TopeSeg = 6 * 3600;

    /// <summary>Apunta un puzzle terminado. Devuelve null si no cuadra (puzzle o tamaño que no existen, o un tiempo imposible) o si lo guardado no se lee.</summary>
    public async Task<Resultado?> Hecho(int u, string? id, int n, int seg)
    {
        var lista = Lista();
        if (lista.All(p => p.Id != id) || !Tamanos.Contains(n) || seg < n / 2) return null;   // ni a dos piezas por segundo
        seg = Math.Min(seg, TopeSeg);
        if (await Leer(u) is not { } prog) return null;
        var primera = !prog.TryGetValue(id!, out var h);
        h ??= prog[id!] = new Hito();
        if (n > h.N || (n == h.N && seg < h.S)) { h.N = n; h.S = seg; }
        await cfg.Set(Clave(u), JsonSerializer.Serialize(prog));

        var superada = lista.All(p => prog.ContainsKey(p.Id));
        var nuevas = new List<Briska>();
        if (superada)
        {
            await mundo.Marcar(u, Marca);
            if (await briskas.Desbloquear(u, Premio))
            {
                var b = Briskas.China.First(c => c.Id == Premio);
                nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
                await marcas.Anunciar(u, "briska:" + Premio, 0);
            }
        }
        var (record, mejor, dado) = await marcas.Apuntar(u, $"puzzle{n}", seg, true);
        return new(primera, prog.Count, superada, record, mejor, nuevas, dado);
    }
}
