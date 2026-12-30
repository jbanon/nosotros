using System.Globalization;
using System.Text;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Sopa de Briska», la sopa de letras que ideó Aroa (2026-12-30): diez niveles, de 8×8 a 13×13, los tres últimos de emojis.
/// Las palabras de los niveles 1 a 5 son las suyas, tal cual. La rejilla sale de una semilla, así que el servidor puede rehacerla
/// y comprobar lo que manda el móvil antes de dar el nivel por superado, apuntar la marca (niveles superados) y cobrar la medalla.
/// Lo de cada uno, en Config["sopa:{u}"]: el mejor tiempo de cada nivel superado. Los niveles se abren de uno en uno.
/// </summary>
public class Sopa(ConfigService cfg, Marcas marcas, MedallasService medallas)
{
    public const string Id = "sopa";

    /// <param name="Rotulo">Como se lee en la lista. Entre corchetes, el trozo que se busca si no es la palabra entera.</param>
    /// <param name="Celdas">Lo que va en la rejilla, casilla a casilla (letras sin tilde o emojis enteros).</param>
    public record Palabra(string Rotulo, string[] Celdas);
    public record Nivel(int N, string Titulo, int Lado, bool Reves, bool Emojis, Palabra[] Palabras)
    {
        public int Medallas => N switch { 2 or 4 or 6 or 8 => 1, 10 => 3, _ => 0 };
    }

    static string[] Trozos(string s) { var l = new List<string>(); var e = StringInfo.GetTextElementEnumerator(s); while (e.MoveNext()) l.Add(e.GetTextElement()); return [.. l]; }
    static string Llana(string s) => new(s.Normalize(NormalizationForm.FormD).Where(c => char.IsLetter(c)).Select(char.ToUpperInvariant).ToArray());
    static Palabra Letras(string rotulo)
    {
        int a = rotulo.IndexOf('['), b = rotulo.IndexOf(']');
        return new(rotulo, Trozos(Llana(a >= 0 && b > a ? rotulo[(a + 1)..b] : rotulo)));
    }
    static Nivel L(int n, string titulo, int lado, bool reves, params string[] p) => new(n, titulo, lado, reves, false, [.. p.Select(Letras)]);
    static Nivel E(int n, string titulo, int lado, params string[] p) => new(n, titulo, lado, true, true, [.. p.Select(x => new Palabra(x, Trozos(x)))]);

    public static readonly Nivel[] Niveles =
    [
        L(1, "Familia", 8, false, "Aroa", "Briska", "Javi", "Raquel", "Naia", "Marcos", "Miranda", "Elsa"),
        // Las Briskas de Aroa. Briskanguro y Briska Cachas ya estaban en la app; Berth, Gochi y Maleón son suyas, tal cual las escribe.
        L(2, "Las Briskas de Aroa", 8, false, "Briska [Berth]", "Brisk[anguro]", "Briska [Cachas]", "Briska [Gochi]", "Briska [Maleón]"),
        L(3, "Belleza", 9, false, "polvos", "rímel", "gloss", "corrector", "blusa", "esponja"),
        L(4, "Navidad", 10, true, "árbol", "Navidad", "estrella", "villancico", "familia", "calendario", "calcetín"),
        L(5, "Azkoitia", 10, true, "Azkoitia", "Urola", "Loiola", "Balda", "plaza", "erreka", "mendi"),
        // Juegos de la app que están abiertos a todos desde siempre (ninguno es de una parada del viaje)
        L(6, "Juegos de casa", 10, true, "Murdoku", "crucigrama", "ajedrez", "puzzle", "bloques", "cifras", "globos", "ping pong"),
        L(7, "Cosas de Briska", 11, true, "pelota", "correa", "croqueta", "pienso", "collar", "hueso", "cama", "paseo"),
        E(8, "Animales", 11, "🐶🐱🐭", "🦊🐻🐼", "🐸🐵🐔", "🐧🦉🐴", "🐝🐢🐙", "🐰🐶🦊"),
        E(9, "Comida", 12, "🍎🍌🍇🍓", "🍒🍑🍍🥝", "🍅🥕🌽🍞", "🧀🍕🍔🍟", "🍩🍪🍎🍒", "🍓🍕🥕🍌", "🍇🧀🍩🌽"),
        E(10, "De todo", 13, "🐶🍎⭐🎈🚀", "🐱🍌🌙🎁⚽", "🦊🍓🎲🔑🐸", "🐼🍕🚀⭐🐝", "🐧🍩🎈🌙🐢", "🐙🍇⚽🎁🦉", "🐰🥕🔑🎲🐵", "🐻🍪⭐🐔🍒"),
    ];
    public static Nivel? NivelDe(int n) => Niveles.FirstOrDefault(x => x.N == n);

    // ---------- La rejilla ----------
    static readonly (int F, int C)[] Delante = [(0, 1), (1, 0), (1, 1)];
    static readonly (int F, int C)[] Todas = [(0, 1), (1, 0), (1, 1), (-1, 1), (0, -1), (-1, 0), (-1, -1), (1, -1)];
    static readonly string[] Abecedario = [.. "ABCDEFGHIJKLMNOPQRSTUVWXYZ".Select(c => c.ToString())];

    /// <summary>La rejilla de un nivel para una semilla: siempre la misma, y cada palabra sale una sola vez (en cualquier sentido).</summary>
    public static string[][] Rejilla(Nivel n, int semilla)
    {
        var azar = new Random(unchecked(semilla * 31 + n.N));
        var relleno = n.Emojis ? n.Palabras.SelectMany(p => p.Celdas).Distinct().ToArray() : Abecedario;
        var dirs = n.Reves ? Todas : Delante;
        for (var intento = 0; ; intento++)
        {
            var g = new string?[n.Lado][]; for (var i = 0; i < n.Lado; i++) g[i] = new string?[n.Lado];
            var bien = true;
            foreach (var p in n.Palabras.OrderByDescending(p => p.Celdas.Length))
            {
                var puesta = false;
                for (var k = 0; k < 400 && !puesta; k++)
                {
                    var (df, dc) = dirs[azar.Next(dirs.Length)]; int f = azar.Next(n.Lado), c = azar.Next(n.Lado), m = p.Celdas.Length;
                    int ff = f + df * (m - 1), cf = c + dc * (m - 1);
                    if (ff < 0 || ff >= n.Lado || cf < 0 || cf >= n.Lado) continue;
                    var cabe = true; for (var i = 0; i < m && cabe; i++) cabe = g[f + df * i][c + dc * i] is not { } x || x == p.Celdas[i];
                    if (!cabe) continue;
                    for (var i = 0; i < m; i++) g[f + df * i][c + dc * i] = p.Celdas[i];
                    puesta = true;
                }
                if (!puesta) { bien = false; break; }
            }
            if (!bien) continue;
            var fija = g.Select(f => f.Select(x => x != null).ToArray()).ToArray();
            var r = g.Select(f => f.Select(x => x ?? relleno[azar.Next(relleno.Length)]).ToArray()).ToArray();
            // Que el relleno no escriba por su cuenta otra vez ninguna palabra: se cambia una casilla suya y se vuelve a mirar
            for (var k = 0; k < 2000 && bien; k++)
            {
                var sobra = Sobrante(n, r, fija);
                if (sobra == null) return r;
                if (sobra.Value.F < 0) bien = false; else r[sobra.Value.F][sobra.Value.C] = relleno[azar.Next(relleno.Length)];
            }
        }
    }

    /// <summary>Una casilla de relleno de una aparición de más de alguna palabra; (-1,-1) si la aparición de más es toda de palabras puestas; null si no hay.</summary>
    static (int F, int C)? Sobrante(Nivel n, string[][] r, bool[][] fija)
    {
        foreach (var p in n.Palabras)
        {
            int m = p.Celdas.Length, veces = 0; (int F, int C)? mala = null;
            for (var f = 0; f < n.Lado; f++) for (var c = 0; c < n.Lado; c++) foreach (var (df, dc) in Todas)
            {
                if (!Lee(r, f, c, df, dc, p.Celdas)) continue;
                veces++;
                var libres = Enumerable.Range(0, m).Select(i => (F: f + df * i, C: c + dc * i)).Where(x => !fija[x.F][x.C]).ToList();
                if (libres.Count > 0) mala = libres[0];
            }
            if (veces > 1) return mala ?? (-1, -1);
        }
        return null;
    }

    static bool Lee(string[][] r, int f, int c, int df, int dc, string[] celdas)
    {
        int m = celdas.Length, lado = r.Length, ff = f + df * (m - 1), cf = c + dc * (m - 1);
        if (ff < 0 || ff >= lado || cf < 0 || cf >= lado) return false;
        for (var i = 0; i < m; i++) if (r[f + df * i][c + dc * i] != celdas[i]) return false;
        return true;
    }

    // ---------- Lo de cada uno ----------
    /// <summary>T: mejor tiempo (segundos) de cada nivel superado.</summary>
    public class Ficha
    {
        public Dictionary<int, int> T { get; set; } = [];
        public bool Abierto(int n) => n == 1 || T.ContainsKey(n - 1);
    }

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get($"sopa:{u}");
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <param name="P">Qué palabra (su posición en la lista del nivel).</param>
    /// <param name="S">La semilla de la rejilla en la que se encontró (cambia al mezclar).</param>
    public record Hallazgo(int P, int S, int F, int C, int Df, int Dc);
    public record Resultado(bool Primera, int Superados, int Mejor, bool Record, int Medallas, int Total, object? Dado);

    /// <summary>¿Está cada palabra del nivel, una vez, donde dice el móvil? (en la rejilla de la semilla en la que la encontró)</summary>
    public static bool Cuadra(Nivel n, List<Hallazgo> hallazgos)
    {
        if (hallazgos.Count != n.Palabras.Length || hallazgos.Select(h => h.P).Distinct().Count() != n.Palabras.Length || hallazgos.Select(h => h.S).Distinct().Count() > 40) return false;
        var rejillas = new Dictionary<int, string[][]>();
        foreach (var h in hallazgos)
        {
            if (h.P < 0 || h.P >= n.Palabras.Length || Math.Abs(h.Df) > 1 || Math.Abs(h.Dc) > 1 || (h.Df == 0 && h.Dc == 0) || h.F < 0 || h.C < 0 || h.F >= n.Lado || h.C >= n.Lado) return false;
            if (!rejillas.TryGetValue(h.S, out var r)) r = rejillas[h.S] = Rejilla(n, h.S);
            if (!Lee(r, h.F, h.C, h.Df, h.Dc, n.Palabras[h.P].Celdas)) return false;
        }
        return true;
    }

    /// <summary>Da un nivel por superado si lo encontrado está de verdad en la rejilla. Null si algo no cuadra o el nivel aún no está abierto.</summary>
    public async Task<Resultado?> Fin(int u, bool familia, int nivel, List<Hallazgo> hallazgos, int segundos)
    {
        if (NivelDe(nivel) is not { } n || segundos < n.Palabras.Length || !Cuadra(n, hallazgos)) return null;
        var f = await Leer(u);
        if (!f.Abierto(nivel)) return null;
        segundos = Math.Min(segundos, 24 * 3600);
        var primera = !f.T.ContainsKey(nivel);
        var record = primera || segundos < f.T[nivel];
        if (record) { f.T[nivel] = segundos; await cfg.Set($"sopa:{u}", JsonSerializer.Serialize(f)); }
        object? dado = null;
        if (familia) (_, _, dado) = await marcas.Apuntar(u, Id, f.T.Count, true);
        var cobradas = await medallas.Cobrar(u, Id, $"nivel-{nivel}", n.Medallas);
        return new(primera, f.T.Count, f.T[nivel], record && !primera, cobradas, (await medallas.Leer(u)).Total, dado);
    }
}
