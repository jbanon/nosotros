using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La llama de Briska», el juego de la parada de Perú (Briska por el mundo): empujar piedras hasta las marcas del sol, con
/// una llama que solo se aparta si le ladran. Los niveles están en Seed/llama-niveles.json (tools/mundo/llama-genera.js) y
/// el móvil manda las jugadas de cada solución: aquí se vuelven a jugar antes de darla por buena (mismas reglas que
/// js/mundo/llama-motor.js). Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa. Es la prueba del
/// juego de Perú: con tres niveles resueltos (para que nadie se quede fuera) da la marca y la Briska Pedrera; el reto del
/// juego sigue siendo resolver seis.
/// </summary>
public class LlamaPeru(ConfigService cfg, Marcas marcas, IWebHostEnvironment env, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "llama";
    public const int NivelesPrueba = 6;
    public const int NivelesMaestra = 3;
    static MundoBriska.Pais Pais => MundoBriska.Peru;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    public record Nivel(string Nombre, int Par, string[] Filas);
    /// <summary>Lo que lleva: las jugadas de la mejor solución de cada nivel resuelto (por número).</summary>
    public class Ficha { public Dictionary<int, int> N { get; set; } = []; }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, int Total, int Estrellas, bool Record, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"llama:{u}";
    static List<Nivel>? _niveles;
    public List<Nivel> Niveles => _niveles ??= JsonSerializer.Deserialize<List<Nivel>>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "llama-niveles.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

    public static int Puntos(int jugadas, int par) => 300 + Math.Max(0, 200 - 8 * Math.Max(0, jugadas - par));
    public static int Estrellas(int jugadas, int par) => jugadas <= par ? 3 : jugadas <= (int)Math.Ceiling(par * 1.35) ? 2 : 1;
    public int Total(Ficha f) => f.N.Where(p => p.Key >= 0 && p.Key < Niveles.Count).Sum(p => Puntos(p.Value, Niveles[p.Key].Par));

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>¿Las jugadas (U D L R y B de ladrar) resuelven el nivel, todas legales y sin sobrar ninguna?</summary>
    public static bool Resuelve(string[] filas, string jugadas)
    {
        var w = filas.Max(f => f.Length);
        var muro = new HashSet<int>(); var marcas = new List<int>(); var piedras = new HashSet<int>();
        int briska = -1, llama = -1;
        for (var y = 0; y < filas.Length; y++)
            for (var x = 0; x < w; x++)
            {
                var c = x < filas[y].Length ? filas[y][x] : ' '; var i = y * w + x;
                if (c is '#' or ' ') muro.Add(i);
                if (c is '*' or '+' or 'l') marcas.Add(i);
                if (c is '$' or '+') piedras.Add(i);
                if (c == '@') briska = i;
                if (c is 'L' or 'l') llama = i;
            }
        var total = w * filas.Length;
        int Paso(char d) => d switch { 'U' => -w, 'D' => w, 'L' => -1, 'R' => 1, _ => 0 };
        bool Libre(int i) => i >= 0 && i < total && !muro.Contains(i) && !piedras.Contains(i) && i != llama;
        bool Hecho() => marcas.All(piedras.Contains);
        foreach (var j in jugadas)
        {
            if (Hecho()) return false;
            if (j == 'B')
            {
                var dir = 0;
                foreach (var d in "UDLR")
                {
                    var i = briska;
                    while (true) { i += Paso(d); if (i == llama) { dir = Paso(d); break; } if (!Libre(i)) break; }
                    if (dir != 0) break;
                }
                if (dir == 0 || !Libre(llama + dir)) return false;
                llama += dir;
                continue;
            }
            var p = Paso(j); if (p == 0) return false;
            var a = briska + p;
            if (piedras.Contains(a))
            {
                if (!Libre(a + p)) return false;
                piedras.Remove(a); piedras.Add(a + p);
            }
            else if (!Libre(a)) return false;
            briska = a;
        }
        return Hecho();
    }

    /// <summary>Apunta un nivel resuelto. Null si las jugadas no lo resuelven o el nivel todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int nivel, string? jugadas)
    {
        if (nivel < 0 || nivel >= Niveles.Count || jugadas is not { Length: > 0 and <= 4000 } || !Resuelve(Niveles[nivel].Filas, jugadas)) return null;
        var f = await Leer(u);
        if (nivel > 0 && !f.N.ContainsKey(nivel - 1)) return null;   // se abren de uno en uno
        if (!f.N.TryGetValue(nivel, out var antes) || jugadas.Length < antes) f.N[nivel] = jugadas.Length;
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = Total(f); var prueba = f.N.Count >= NivelesPrueba;
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
        var par = Niveles[nivel].Par;
        var nuevas = new List<Premio>();
        if (f.N.Count >= NivelesMaestra)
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
        return new(Puntos(jugadas.Length, par), total, Estrellas(jugadas.Length, par), record, prueba, nuevas, dado);
    }
}
