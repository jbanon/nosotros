using System.Text.Json;
using System.Text.Json.Serialization;

namespace Love.Services;

/// <summary>
/// La prueba de la paciencia de cada país de «Briska por el mundo»: puzzles con fotos y pinturas del país, con el mismo motor
/// y los mismos récords (puzzle16/36/64) que los rápidos de /Juegos/Puzzle. Las fichas están en Seed/mundo/{país}/puzzles.json y
/// las imágenes en wwwroot/img/mundo/{país}/puzzles. Aquí se guarda lo que lleva cada uno (Config, ver MundoBriska.Pais.Clave) y
/// se da el premio: todos terminados, con las piezas que sean → prueba superada y la Briska del apartado (en China, la de Terracota).
/// </summary>
public class PuzzlesMundo(IWebHostEnvironment env, ConfigService cfg, MundoBriska mundo, Briskas briskas, Marcas marcas, ILogger<PuzzlesMundo> log)
{
    public const string Apartado = "puzzles";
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
        /// <summary>El país del puzzle: lo pone <see cref="Lista"/> al leer el fichero.</summary>
        [JsonIgnore] public string Pais { get; init; } = "";
        [JsonIgnore] public string Img => $"/img/mundo/{Pais}/puzzles/{Id}.webp";
        /// <summary>La página de la licencia en Creative Commons, si la foto lleva una.</summary>
        [JsonIgnore] public string? LicenciaUrl => Licencia.Split(' ') is ["CC", var tipo, var v] ? $"https://creativecommons.org/licenses/{tipo.ToLowerInvariant()}/{v}/" : null;
        [JsonIgnore] public string Mini => $"/img/mundo/{Pais}/puzzles/{Id}-mini.webp";
    }
    record Fichero([property: JsonPropertyName("puzzles")] List<Puzzle> Puzzles);

    /// <summary>Lo mejor que ha hecho con un puzzle: el mayor número de piezas y su tiempo.</summary>
    public class Hito { public int N { get; set; } public int S { get; set; } }

    public record Briska(string Nombre, string Frase, string? Img);
    public record Resultado(bool Primera, int Hechos, bool Superada, bool Record, int Mejor, List<Briska> Briskas, object? Dado);

    static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (List<Puzzle> Lista, DateTime De)> _listas = new();
    public List<Puzzle> Lista(MundoBriska.Pais pais)
    {
        var ruta = Path.Combine(pais.Carpeta(env), "puzzles.json");
        if (!File.Exists(ruta)) return [];   // el país aún no tiene puzzles
        var de = File.GetLastWriteTimeUtc(ruta);
        if (!_listas.TryGetValue(pais.Id, out var x) || x.De != de)
            _listas[pais.Id] = x = (JsonSerializer.Deserialize<Fichero>(File.ReadAllText(ruta))!.Puzzles.Select(p => p with { Pais = pais.Id }).ToList(), de);
        return x.Lista;
    }

    static string Clave(MundoBriska.Pais pais, int u) => pais.Clave("puzzles", u);

    /// <summary>Lo que lleva montado. Null si lo guardado no se puede leer: se enseña como vacío, pero no se escribe encima.</summary>
    async Task<Dictionary<string, Hito>?> Leer(MundoBriska.Pais pais, int u)
    {
        var v = await cfg.Get(Clave(pais, u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Dictionary<string, Hito>>(v) ?? new(); }
        catch (JsonException e) { log.LogError(e, "Puzzles de {Pais}: no se lee «{Clave}»", pais.Nombre, Clave(pais, u)); return null; }
    }
    public async Task<Dictionary<string, Hito>> Progreso(MundoBriska.Pais pais, int u) => await Leer(pais, u) ?? new();

    /// <summary>Más de esto no cuenta como tiempo: es un puzzle que se dejó abierto. Se apunta como montado, con este tope.</summary>
    public const int TopeSeg = 6 * 3600;

    /// <summary>Apunta un puzzle terminado. Devuelve null si no cuadra (puzzle o tamaño que no existen, o un tiempo imposible) o si lo guardado no se lee.</summary>
    public async Task<Resultado?> Hecho(MundoBriska.Pais pais, int u, string? id, int n, int seg)
    {
        var lista = Lista(pais);
        if (lista.All(p => p.Id != id) || !Tamanos.Contains(n) || seg < n / 2) return null;   // ni a dos piezas por segundo
        seg = Math.Min(seg, TopeSeg);
        if (await Leer(pais, u) is not { } prog) return null;
        var primera = !prog.TryGetValue(id!, out var h);
        h ??= prog[id!] = new Hito();
        if (n > h.N || (n == h.N && seg < h.S)) { h.N = n; h.S = seg; }
        await cfg.Set(Clave(pais, u), JsonSerializer.Serialize(prog));

        var superada = lista.All(p => prog.ContainsKey(p.Id));
        var nuevas = new List<Briska>();
        if (superada)
        {
            await mundo.Marcar(u, pais.Marca(Apartado));
            if (pais.Prueba(Apartado).Premio is { } premio && await briskas.Desbloquear(u, premio))
            {
                var b = pais.Briska(premio);
                nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
                await marcas.Anunciar(u, "briska:" + premio, 0);
            }
        }
        if (!pais.YaAbierto) return new(primera, prog.Count, superada, false, 0, nuevas, null);   // probándolo antes de que abra: ni récord ni partida
        var (record, mejor, dado) = await marcas.Apuntar(u, $"puzzle{n}", seg, true);
        return new(primera, prog.Count, superada, record, mejor, nuevas, dado);
    }
}
