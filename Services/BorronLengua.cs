using System.Text;

namespace Love.Services;

/// <summary>
/// La parte de lengua del Borrón (sin base de datos ni estado): compara lo que se ha escrito con lo que tocaba, decide
/// si el fallo es de los que se trabajan (y cuál) o solo un dedo que se ha ido, y señala la zona.
/// Puntuación y mayúsculas no cuentan (salvo la inicial de un nombre propio); las tildes, sí.
/// </summary>
public static class BorronLengua
{
    public enum Tipo { Bien, Falta, Casi, Otra }
    public record Mala(string[] Si, string Regla, string? Gag = null, string? Pista = null, string? En = null);
    public record Veredicto(Tipo Tipo, string? Regla = null, Mala? Mala = null);

    const string Fuera = "¡!¿?.,;:«»\"“”…()—–-*_";

    /// <summary>Minúsculas, sin puntuación y con los espacios justos.</summary>
    public static string Norma(string? s)
    {
        var sb = new StringBuilder();
        foreach (var c in (s ?? "").Normalize(NormalizationForm.FormC).ToLowerInvariant())
            if (char.IsWhiteSpace(c)) { if (sb.Length > 0 && sb[^1] != ' ') sb.Append(' '); }
            else if (!Fuera.Contains(c)) sb.Append(c);
        return sb.ToString().Trim();
    }

    public static string[] Palabras(string? s) => Norma(s).Split(' ', StringSplitOptions.RemoveEmptyEntries);

    public static string SinTildes(string s)
    {
        var sb = new StringBuilder(s.Length);
        foreach (var c in s) sb.Append(c switch { 'á' or 'à' => 'a', 'é' or 'è' => 'e', 'í' or 'ì' => 'i', 'ó' or 'ò' => 'o', 'ú' or 'ù' => 'u', _ => c });
        return sb.ToString();
    }

    // Cada cambio iguala las grafías que suenan igual
    static string H(string s) => s.Replace("ch", "\u0001").Replace("h", "").Replace("\u0001", "ch");
    static string LlY(string s) => s.Replace("ll", "y");
    static string BV(string s) => s.Replace('v', 'b').Replace('w', 'b');
    static string GJ(string s) => s.Replace("ge", "je").Replace("gi", "ji");
    static string CZQ(string s) => s.Replace("ch", "\u0001").Replace("qu", "k").Replace('q', 'k').Replace("ce", "ze").Replace("ci", "zi").Replace('c', 'k').Replace("\u0001", "ch");
    static string MP(string s) => s.Replace("np", "mp").Replace("nb", "mb").Replace("nv", "mb");
    static string RR(string s) => s.Replace("rr", "r");
    static string XS(string s) => s.Replace('x', 's').Replace("sce", "se").Replace("sci", "si").Replace("sze", "se").Replace("szi", "si");   // piscina, excelente

    /// <summary>Cómo suena (aproximado): dos grafías con el mismo sonido dan lo mismo. Sin espacios.</summary>
    public static string Sonido(string s)
    {
        s = SinTildes(Norma(s)).Replace(" ", "");
        s = XS(RR(CZQ(GJ(BV(LlY(MP(H(s))))))));
        s = s.Replace("gue", "ge").Replace("gui", "gi").Replace("güe", "gue").Replace("güi", "gui").Replace('ü', 'u');
        if (s.EndsWith('y')) s = s[..^1] + "i";
        if (s.StartsWith("ie")) s = "ye" + s[2..];   // iendo, hiendo
        return s;
    }

    public static int Distancia(string a, string b)
    {
        var d = new int[a.Length + 1, b.Length + 1];
        for (var i = 0; i <= a.Length; i++) d[i, 0] = i;
        for (var j = 0; j <= b.Length; j++) d[0, j] = j;
        for (var i = 1; i <= a.Length; i++)
            for (var j = 1; j <= b.Length; j++)
            {
                d[i, j] = Math.Min(Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1), d[i - 1, j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1));
                if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) d[i, j] = Math.Min(d[i, j], d[i - 2, j - 2] + 1);
            }
        return d[a.Length, b.Length];
    }

    static readonly (string Id, Func<string, string> F)[] Cambios =
        [("lly", LlY), ("bv", BV), ("h", H), ("gj", GJ), ("czq", CZQ), ("mp", MP), ("rr", RR), ("xs", XS)];

    static string ReglaTilde(string c)
    {
        if (c is "por qué" or "porqué") return "porque";
        if (c is "tú" or "él" or "mí" or "sí" or "más" or "tu" or "el" or "mi" or "si" or "mas") return "tu";
        if (c is "qué" or "cómo" or "cuándo" or "dónde" or "quién" or "cuál") return "que";
        if (c is "sé" or "dé") return "sede";
        if (c is "aún" or "aun") return "aun";
        for (var i = 0; i < c.Length; i++)
            if (c[i] is 'í' or 'ú' && (i > 0 && "aeoáéó".Contains(c[i - 1]) || i + 1 < c.Length && "aeoáéó".Contains(c[i + 1])
                || i > 1 && c[i - 1] == 'h' && "aeo".Contains(c[i - 2]))) return "hiatos";
        return "tildes";
    }

    /// <summary>Qué ha pasado con lo escrito. «mayus»: es un nombre propio y la inicial cuenta.</summary>
    public static Veredicto Juzgar(string texto, IReadOnlyList<string> ok, IReadOnlyList<string> reglas, IEnumerable<Mala>? malas = null, bool mayus = false)
    {
        var t = Norma(texto);
        if (t.Length == 0) return new(Tipo.Otra);
        foreach (var o in ok)
            if (Norma(o) == t)
            {
                var ini = texto.FirstOrDefault(char.IsLetter);
                return mayus && char.IsLower(ini) ? new(Tipo.Falta, "mayus") : new(Tipo.Bien);
            }
        if (malas?.FirstOrDefault(m => m.Si.Any(x => Norma(x) == t)) is { } mala) return new(Tipo.Falta, mala.Regla, mala);
        // La respuesta que más se parece
        var c = ok.Select(Norma).OrderBy(x => Distancia(t, x)).First();
        string ts = SinTildes(t), cs = SinTildes(c);
        if (ts == cs) return new(Tipo.Falta, ReglaTilde(c));
        if (Sonido(t) == Sonido(c))
        {
            if (ts.Replace(" ", "") == cs.Replace(" ", "")) return new(Tipo.Falta, reglas.FirstOrDefault(r => r is "aver" or "sino" or "porque" or "tambien" or "aparte") ?? "juntas");
            var antes = Distancia(ts, cs);
            foreach (var (id, f) in Cambios)
                if (Distancia(f(ts), f(cs)) < antes) return new(Tipo.Falta, id);
            return new(Tipo.Falta, reglas.FirstOrDefault() ?? "tildes");
        }
        return new(Distancia(ts, cs) <= Math.Max(1, cs.Length / 4) ? Tipo.Casi : Tipo.Otra);
    }

    /// <summary>Letras de «bueno» (por posición) donde está el fallo, para iluminarlas.</summary>
    public static int[] Zona(string texto, string bueno)
    {
        string a = Norma(texto), b = bueno.ToLowerInvariant();
        var l = new int[a.Length + 1, b.Length + 1];
        for (var i = a.Length - 1; i >= 0; i--)
            for (var j = b.Length - 1; j >= 0; j--)
                l[i, j] = a[i] == b[j] ? l[i + 1, j + 1] + 1 : Math.Max(l[i + 1, j], l[i, j + 1]);
        var zona = new SortedSet<int>();
        int x = 0, y = 0;
        while (x < a.Length && y < b.Length)
            if (a[x] == b[y]) { x++; y++; }
            else if (l[x + 1, y] >= l[x, y + 1]) { zona.Add(y); x++; }   // sobra una letra justo aquí
            else { zona.Add(y); y++; }
        for (; y < b.Length; y++) zona.Add(y);
        if (x < a.Length) zona.Add(b.Length - 1);
        return zona.Count == 0 ? [0] : [.. zona];
    }

    // ---------- Frases enteras (lo que dicta un personaje) ----------
    /// <summary>Un trozo de la frase dictada: unidades [Desde, Hasta) y lo que se ha escrito en su lugar (vacío: falta).</summary>
    public record Trozo(int Desde, int Hasta, string Escrito);

    /// <summary>Empareja lo escrito con la frase («por_qué» es una sola unidad) con el menor coste. Coste 0: todo igual.</summary>
    public static (List<Trozo> Trozos, double Coste) Alinear(IReadOnlyList<string> unidades, string texto)
    {
        var e = unidades.Select(u => Norma(u)).ToArray();
        var t = Palabras(texto);
        int n = e.Length, m = t.Length;
        var d = new double[n + 1, m + 1];
        var de = new (int i, int j)[n + 1, m + 1];
        for (var i = 0; i <= n; i++)
            for (var j = 0; j <= m; j++)
            {
                if (i == 0 && j == 0) continue;
                d[i, j] = double.MaxValue;
                void Prueba(int pi, int pj, double c) { if (pi >= 0 && pj >= 0 && d[pi, pj] + c < d[i, j] - 1e-9) { d[i, j] = d[pi, pj] + c; de[i, j] = (pi, pj); } }
                if (i > 0)
                    for (var s = 1; s <= 3 && s <= j; s++) Prueba(i - 1, j - s, Coste(e[i - 1], string.Join(' ', t[(j - s)..j])));
                if (i > 1 && j > 0 && Sonido(e[i - 2] + e[i - 1]) == Sonido(t[j - 1])) Prueba(i - 2, j - 1, .4);
                if (i > 0) Prueba(i - 1, j, 1);
                if (j > 0) Prueba(i, j - 1, .8);
            }
        var r = new List<Trozo>();
        for (int i = n, j = m; i > 0 || j > 0;)
        {
            var (pi, pj) = de[i, j];
            if (pi < i) r.Add(new(pi, i, string.Join(' ', t[pj..j])));
            (i, j) = (pi, pj);
        }
        r.Reverse();
        return (r, d[n, m]);
    }

    static double Coste(string e, string t)
    {
        if (e == t) return 0;
        if (Sonido(e) == Sonido(t)) return .25;
        return Math.Min(1.5, .3 + 1.4 * Distancia(SinTildes(e), SinTildes(t)) / Math.Max(e.Length, t.Length));
    }
}
