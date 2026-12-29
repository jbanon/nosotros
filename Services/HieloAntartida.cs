using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Briska sobre hielo», el juego de la parada de la Antártida (Briska por el mundo): patinar hasta chocar, comerse los
/// peces y llegar a la base. Niveles propios en Seed/hielo-niveles.json (tools/mundo/hielo-genera.js); el móvil manda las
/// jugadas de cada solución y aquí se vuelven a jugar (mismas reglas que js/mundo/hielo-motor.js). Hasta que abre su
/// parada solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de la Antártida: con tres niveles
/// resueltos (para que nadie se quede fuera) da la marca y la Briska Patinadora; el reto del juego sigue siendo resolver ocho.
/// </summary>
public class HieloAntartida(ConfigService cfg, Marcas marcas, IWebHostEnvironment env, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "hielo";
    public const int NivelesPrueba = 8;
    public const int NivelesMaestro = 3;
    static MundoBriska.Pais Pais => MundoBriska.Antartida;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    public record Nivel(string Nombre, int Par, string[] Filas);
    /// <summary>Lo que lleva: las jugadas de la mejor solución de cada nivel resuelto (por número).</summary>
    public class Ficha { public Dictionary<int, int> N { get; set; } = []; }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, int Total, int Estrellas, bool Record, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"hielo:{u}";
    static List<Nivel>? _niveles;
    public List<Nivel> Niveles => _niveles ??= JsonSerializer.Deserialize<List<Nivel>>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "hielo-niveles.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

    public static int Puntos(int jugadas, int par) => 300 + Math.Max(0, 200 - 20 * Math.Max(0, jugadas - par));
    public static int Estrellas(int jugadas, int par) => jugadas <= par ? 3 : jugadas <= (int)Math.Ceiling(par * 1.35) ? 2 : 1;
    public int Total(Ficha f) => f.N.Where(p => p.Key >= 0 && p.Key < Niveles.Count).Sum(p => Puntos(p.Value, Niveles[p.Key].Par));

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>¿Las jugadas (U D L R) resuelven el nivel, todas legales y sin sobrar ninguna? Los bordes son roca.</summary>
    public static bool Resuelve(string[] filas, string jugadas)
    {
        var w = filas[0].Length;
        var roca = new HashSet<int>(); var nieve = new HashSet<int>(); var peces = new HashSet<int>(); var pinguinos = new HashSet<int>();
        int briska = -1, iglu = -1;
        for (var y = 0; y < filas.Length; y++)
            for (var x = 0; x < w; x++)
            {
                var c = filas[y][x]; var i = y * w + x;
                if (c == '#') roca.Add(i);
                if (c == 'o') nieve.Add(i);
                if (c == 'f') peces.Add(i);
                if (c == 'P') pinguinos.Add(i);
                if (c == 'I') iglu = i;
                if (c == '@') briska = i;
            }
        bool Libre(int i) => !roca.Contains(i) && !pinguinos.Contains(i) && i != briska;
        var hecho = false;
        foreach (var j in jugadas)
        {
            var p = j switch { 'U' => -w, 'D' => w, 'L' => -1, 'R' => 1, _ => 0 };
            if (hecho || p == 0) return false;
            if (pinguinos.Contains(briska + p))
            {
                var i = briska + p; var de = i;
                while (Libre(i + p)) { pinguinos.Remove(i); i += p; pinguinos.Add(i); if (nieve.Contains(i)) break; }
                if (i == de) return false;
            }
            else
            {
                var de = briska;
                while (Libre(briska + p))
                {
                    briska += p; peces.Remove(briska);
                    if (briska == iglu && peces.Count == 0) { hecho = true; break; }
                    if (nieve.Contains(briska)) break;
                }
                if (briska == de) return false;
            }
        }
        return hecho;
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
        if (f.N.Count >= NivelesMaestro)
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
