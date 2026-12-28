using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Los cachorros de Briska», el juego de la parada del Reino Unido (Briska por el mundo): cachorros que andan solos y a los que
/// hay que abrir camino hasta casa. Niveles propios en Seed/cachorros-niveles.json (tools/mundo/cachorros-sim.js). El móvil
/// manda las órdenes que ha dado, con su paso, y aquí se vuelve a jugar el nivel (mismas reglas que js/mundo/cachorros-motor.js)
/// para darlo por bueno. Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa.
/// Es la prueba de los reflejos del Reino Unido: abre con el país y, con cinco niveles, da la prueba y su Briska (Fable).
/// </summary>
public class CachorrosLondres(ConfigService cfg, Marcas marcas, IWebHostEnvironment env, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "cachorros";
    public const int NivelesPrueba = 5;
    static MundoBriska.Pais Pais => MundoBriska.ReinoUnido;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);
    public record Premio(string Nombre, string Frase, string? Img);

    public record Nivel(string Nombre, string Pista, int Cachorros, int Meta, Dictionary<string, int> Ordenes, string[] Filas, JsonElement[][] Solucion, int? Cada);
    /// <summary>Lo que lleva: los mejores puntos de cada nivel superado (por número).</summary>
    public class Ficha { public Dictionary<int, int> N { get; set; } = []; }
    public record Orden(int T, int Perro, char K);
    public record Resultado(int Puntos, int Salvados, int Total, bool Record, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"cachorros:{u}";
    static List<Nivel>? _niveles;
    public List<Nivel> Niveles => _niveles ??= JsonSerializer.Deserialize<List<Nivel>>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "cachorros-niveles.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta un nivel superado. Null si las órdenes no lo superan o el nivel todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int nivel, IReadOnlyList<Orden> ordenes)
    {
        if (nivel < 0 || nivel >= Niveles.Count || ordenes.Count > 200) return null;
        var (puntos, salvados) = Jugar(Niveles[nivel], ordenes);
        if (puntos == 0) return null;
        var f = await Leer(u);
        if (nivel > 0 && !f.N.ContainsKey(nivel - 1)) return null;   // se abren de uno en uno
        f.N[nivel] = Math.Max(puntos, f.N.GetValueOrDefault(nivel));
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = f.N.Values.Sum(); var prueba = f.N.Count >= NivelesPrueba;
        var nuevas = new List<Premio>();
        if (prueba)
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
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
        return new(puntos, salvados, total, record, prueba, nuevas, dado);
    }

    // ---------- las reglas, repetidas ----------
    const int Caida = 4, Peldanos = 3, Cada = 7, Tope = 900;
    class Perro { public int X, Y, D, Caida, N, Pasos, Espera; public char E = 'a'; public bool Paraguas; public bool Activo => E is not ('h' or 'f'); }
    // estados: a anda, c cae, s sentado, d escarba, r roe, e escalera, h en casa, f fuera

    /// <summary>Juega el nivel con esas órdenes. Devuelve (0, _) si no se supera o alguna orden no se podía dar.</summary>
    public static (int Puntos, int Salvados) Jugar(Nivel nivel, IReadOnlyList<Orden> ordenes)
    {
        var g = nivel.Filas.Select(f => f.ToCharArray()).ToArray();
        int h = g.Length, w = g[0].Length, cx = 0, cy = 0, t = 0, salidos = 0, salvados = 0, sig = 0;
        for (var y = 0; y < h; y++)
            for (var x = 0; x < w; x++)
                if (g[y][x] == 'E') { cx = x; cy = y; g[y][x] = '.'; }
        var quedan = "SDREPG".ToDictionary(k => k, k => nivel.Ordenes.GetValueOrDefault(k.ToString()));
        var perros = new List<Perro>();
        char Celda(int x, int y) => y >= h ? '~' : x < 0 || x >= w || y < 0 ? 'X' : g[y][x];
        bool Solida(int x, int y) => Celda(x, y) is '#' or 'X' or '=';
        bool Roible(int x, int y) => Celda(x, y) is '#' or '=';
        bool Sentado(Perro p, int x, int y) => perros.Any(q => q != p && q.E == 's' && q.X == x && q.Y == y);

        bool Ordena(Orden o)
        {
            var k = o.K;
            if (k == 'G') { if (quedan[k] <= 0) return false; quedan[k]--; foreach (var q in perros) if (q.E == 'a') q.D = -q.D; return true; }
            if (o.Perro < 0 || o.Perro >= perros.Count || !quedan.ContainsKey(k)) return false;
            var p = perros[o.Perro];
            if (!p.Activo) return false;
            if (k == 'S' && p.E == 's') { p.E = 'a'; return true; }
            if (quedan[k] <= 0) return false;
            if (k == 'P') { if (p.Paraguas) return false; quedan[k]--; p.Paraguas = true; return true; }
            if (k == 'E' && p.E == 'e') { quedan[k]--; p.Pasos += Peldanos; return true; }
            if (p.E is not ('a' or 's')) return false;
            if (k == 'S' && Sentado(p, p.X, p.Y)) return false;
            if (k == 'D' && !Roible(p.X, p.Y + 1)) return false;
            quedan[k]--;
            if (k == 'S') p.E = 's';
            else { p.E = k == 'D' ? 'd' : k == 'R' ? 'r' : 'e'; p.N = 0; p.Pasos = Peldanos; p.Espera = 0; }
            return true;
        }

        void Mueve(Perro p)
        {
            if (Celda(p.X, p.Y) == '~') { p.E = 'f'; return; }
            if (Celda(p.X, p.Y) == 'H') { p.E = 'h'; salvados++; return; }
            if (!Solida(p.X, p.Y + 1))
            {
                if (p.E != 'c') { p.E = 'c'; p.Caida = 0; p.Espera = 0; }
                if (p.Paraguas && (p.Espera ^= 1) != 0) return;
                p.Y++; p.Caida++;
                if (Celda(p.X, p.Y) == '~') p.E = 'f';
                return;
            }
            if (p.E == 'c') { p.E = p.Caida > Caida && !p.Paraguas ? 'f' : 'a'; return; }
            if (p.E == 's') return;
            if (p.E == 'd')
            {
                if (!Roible(p.X, p.Y + 1)) { p.E = 'a'; return; }
                if ((p.Espera ^= 1) != 0) return;
                g[p.Y + 1][p.X] = '.'; p.Y++; return;
            }
            var x = p.X + p.D;
            if (p.E == 'r')
            {
                if (Roible(x, p.Y)) { if ((p.Espera ^= 1) != 0) return; g[p.Y][x] = '.'; p.X = x; p.N++; return; }
                if (p.N > 0 || Celda(x, p.Y) == 'X') p.E = 'a';
            }
            if (p.E == 'e')
            {
                if ((p.Espera ^= 1) != 0) return;
                if (Celda(x, p.Y) != 'H' && !Solida(x, p.Y - 1) && !Solida(p.X, p.Y - 1))
                {
                    if (!Solida(x, p.Y)) g[p.Y][x] = '=';
                    p.X = x; p.Y--; if (--p.Pasos <= 0) p.E = 'a';
                    return;
                }
                p.E = 'a';
            }
            if (Sentado(p, x, p.Y)) p.D = -p.D;
            else if (!Solida(x, p.Y)) p.X = x;
            else if (!Solida(x, p.Y - 1) && !Solida(p.X, p.Y - 1)) { p.X = x; p.Y--; }
            else p.D = -p.D;
        }

        while (true)
        {
            while (sig < ordenes.Count && ordenes[sig].T == t) if (!Ordena(ordenes[sig++])) return (0, 0);
            if (salidos < nivel.Cachorros && t % (nivel.Cada ?? Cada) == 0) { perros.Add(new Perro { X = cx, Y = cy, D = 1 }); salidos++; }
            foreach (var p in perros) if (p.Activo) Mueve(p);
            t++;
            if (salidos == nivel.Cachorros && !perros.Any(p => p.Activo) || t >= Tope) break;
            // quien pulsa «Terminar» deja el resto sentado: ya no se mueve nada
            if (sig >= ordenes.Count && salidos == nivel.Cachorros && perros.All(p => !p.Activo || p.E == 's')) break;
        }
        if (sig < ordenes.Count && ordenes.Skip(sig).Any(o => o.T < t)) return (0, 0);
        return salvados >= nivel.Meta ? (salvados * 100 + quedan.Values.Sum() * 20, salvados) : (0, salvados);
    }
}
