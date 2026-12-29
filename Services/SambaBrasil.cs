using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Ritmo de samba», el juego de la parada de Brasil (Briska por el mundo): tres tambores y tres grabaciones libres (créditos en
/// Seed/mundo/CREDITOS.md). Las partituras salen de la propia grabación (tools/mundo/samba-genera.js). El móvil manda cuánto se
/// desvió en cada nota y aquí se cuentan los puntos (mismas reglas que js/mundo/samba-motor.js).
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de Brasil: con un
/// tema aprobado (para que nadie se quede fuera) da la marca y la Briska del Surdo; el reto del juego sigue siendo aprobar dos.
/// </summary>
public class SambaBrasil(ConfigService cfg, Marcas marcas, IWebHostEnvironment env, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "samba";
    public const int TemasPrueba = 2;
    public const int TemasMaestro = 1;
    static MundoBriska.Pais Pais => MundoBriska.Brasil;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    public record Tema(string Id, string Nombre, string Quien, int Bpm, int Dura, int[][] Notas);
    /// <summary>Lo que lleva: los mejores puntos de cada tema aprobado (por número).</summary>
    public class Ficha { public Dictionary<int, int> T { get; set; } = []; }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, int Total, bool Aprobado, bool Record, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"samba:{u}";
    static List<Tema>? _temas;
    public List<Tema> Temas => _temas ??= JsonSerializer.Deserialize<List<Tema>>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "samba-temas.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
    public string Audio(Tema t) => Path.Combine(env.ContentRootPath, "Seed", "samba", t.Id + ".mp3");

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    public static (int Puntos, bool Aprobado) Cuenta(int n, IReadOnlyList<int?> golpes, IReadOnlyList<int> rotos)
    {
        int puntos = 0, combo = 0, aciertos = 0;
        var r = rotos.ToHashSet();
        for (var i = 0; i < n; i++)
        {
            if (r.Contains(i)) combo = 0;
            var d = i < golpes.Count ? golpes[i] : null;
            var v = d is not int x || x is < -150 or > 150 ? 0 : x is >= -70 and <= 70 ? 100 : 60;
            if (v == 0) { combo = 0; continue; }
            aciertos++; puntos += v * Math.Min(4, 1 + combo / 10); combo++;
        }
        return (puntos, aciertos >= n * .65 && rotos.Count <= n * .5);
    }

    /// <summary>Apunta un tema tocado. Null si no cuadra con la partitura o el tema todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int tema, IReadOnlyList<int?> golpes, IReadOnlyList<int> rotos)
    {
        if (tema < 0 || tema >= Temas.Count || golpes.Count != Temas[tema].Notas.Length || rotos.Count > 2000) return null;
        var f = await Leer(u);
        if (tema > 0 && !f.T.ContainsKey(tema - 1)) return null;   // se abren de uno en uno
        var (puntos, aprobado) = Cuenta(golpes.Count, golpes, rotos);
        if (!aprobado) return new(puntos, f.T.Values.Sum(), false, false, f.T.Count >= TemasPrueba, [], null);
        f.T[tema] = Math.Max(puntos, f.T.GetValueOrDefault(tema));
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = f.T.Values.Sum(); var prueba = f.T.Count >= TemasPrueba;
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
        var nuevas = new List<Premio>();
        if (f.T.Count >= TemasMaestro)
        {
            await mundo.Marcar(u, Pais.Marca("arcade"));
            var id = Pais.Prueba("arcade").Premio!;
            if (await briskas.Desbloquear(u, id))
            {
                var b = Pais.Briska(id);
                nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
                await marcas.Anunciar(u, "briska:" + id, 0);
            }
        }
        return new(puntos, total, true, record, prueba, nuevas, dado);
    }
}
