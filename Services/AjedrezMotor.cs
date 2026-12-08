using System.Text;

namespace Love.Services;

/// <summary>
/// Reglas del ajedrez en el servidor (las mismas que js/ajedrez-motor.js): jugadas legales, jaque, enroque, al paso, coronación,
/// mate, ahogado, material insuficiente, 50 jugadas y notación (SAN). Casillas 0..63 como en un FEN: 0 = a8, 63 = h1; '.' = vacía.
/// </summary>
public static class AjedrezMotor
{
    public const string FenInicial = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

    public sealed class Pos
    {
        public char[] B = new char[64];
        public char T = 'w';          // a quién le toca
        public string En = "";        // enroques posibles (KQkq)
        public int Ep = -1;           // casilla de captura al paso
        public int Medio;             // medias jugadas sin captura ni peón (regla de las 50)
        public int Num = 1;           // número de jugada
        public Pos Copia() => new() { B = (char[])B.Clone(), T = T, En = En, Ep = Ep, Medio = Medio, Num = Num };
    }

    /// <summary>Una jugada. P: pieza a la que se corona (q r b n); Enroque: 'c' corto, 'l' largo.</summary>
    public readonly record struct Jugada(int F, int T, char P = '\0', bool Doble = false, bool AlPaso = false, char Enroque = '\0');

    static readonly (int, int)[] Cab = [(-1, -2), (-2, -1), (-2, 1), (-1, 2), (1, 2), (2, 1), (2, -1), (1, -2)];
    static readonly (int, int)[] ReyD = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)];
    static readonly (int, int)[] Diag = [(-1, -1), (-1, 1), (1, -1), (1, 1)], Recta = [(-1, 0), (1, 0), (0, -1), (0, 1)];
    static readonly (int, int)[] Dama = [.. Diag, .. Recta];

    public static string Nombre(int i) => $"{"abcdefgh"[i % 8]}{8 - i / 8}";
    static int Sq(string s) => (8 - (s[1] - '0')) * 8 + "abcdefgh".IndexOf(s[0]);
    static char Color(char p) => p == '.' ? ' ' : char.IsUpper(p) ? 'w' : 'b';
    static bool Dentro(int f, int c) => f >= 0 && f < 8 && c >= 0 && c < 8;
    static char Otro(char col) => col == 'w' ? 'b' : 'w';

    public static Pos DesdeFen(string fen)
    {
        var p = fen.Split(' '); var s = new Pos(); int i = 0;
        foreach (var c in p[0]) { if (c == '/') continue; if (char.IsDigit(c)) for (int k = 0; k < c - '0'; k++) s.B[i++] = '.'; else s.B[i++] = c; }
        s.T = p[1][0]; s.En = p[2] == "-" ? "" : p[2]; s.Ep = p.Length > 3 && p[3] != "-" ? Sq(p[3]) : -1;
        if (p.Length > 5) { s.Medio = int.Parse(p[4]); s.Num = int.Parse(p[5]); }
        return s;
    }

    public static string Fen(Pos s) => Clave(s) + $" {s.Medio} {s.Num}";

    /// <summary>La posición sin los contadores: sirve para la triple repetición.</summary>
    public static string Clave(Pos s)
    {
        var sb = new StringBuilder();
        for (int f = 0; f < 8; f++)
        {
            int v = 0;
            for (int c = 0; c < 8; c++) { var p = s.B[f * 8 + c]; if (p == '.') v++; else { if (v > 0) sb.Append(v); v = 0; sb.Append(p); } }
            if (v > 0) sb.Append(v);
            if (f < 7) sb.Append('/');
        }
        sb.Append(' ').Append(s.T).Append(' ').Append(s.En == "" ? "-" : s.En).Append(' ').Append(s.Ep >= 0 ? Nombre(s.Ep) : "-");
        return sb.ToString();
    }

    /// <summary>¿Está la casilla atacada por las piezas del color «por»?</summary>
    public static bool Atacada(Pos s, int sq, char por)
    {
        int f = sq / 8, c = sq % 8; var b = s.B; bool w = por == 'w';
        char pe = w ? 'P' : 'p', ca = w ? 'N' : 'n', al = w ? 'B' : 'b', to = w ? 'R' : 'r', da = w ? 'Q' : 'q', re = w ? 'K' : 'k';
        int pf = f + (w ? 1 : -1);   // un peón blanco ataca hacia arriba: viene desde la fila de abajo
        if (Dentro(pf, c - 1) && b[pf * 8 + c - 1] == pe || Dentro(pf, c + 1) && b[pf * 8 + c + 1] == pe) return true;
        foreach (var (df, dc) in Cab) if (Dentro(f + df, c + dc) && b[(f + df) * 8 + c + dc] == ca) return true;
        foreach (var (df, dc) in ReyD) if (Dentro(f + df, c + dc) && b[(f + df) * 8 + c + dc] == re) return true;
        foreach (var (dirs, a) in new[] { (Diag, al), (Recta, to) })
            foreach (var (df, dc) in dirs)
            {
                int ff = f + df, cc = c + dc;
                while (Dentro(ff, cc)) { var p = b[ff * 8 + cc]; if (p != '.') { if (p == a || p == da) return true; break; } ff += df; cc += dc; }
            }
        return false;
    }

    static int Rey(Pos s, char col) => Array.IndexOf(s.B, col == 'w' ? 'K' : 'k');
    public static bool EnJaque(Pos s, char col) { var r = Rey(s, col); return r >= 0 && Atacada(s, r, Otro(col)); }

    static List<Jugada> Pseudo(Pos s)
    {
        var mv = new List<Jugada>(48); var b = s.B; var col = s.T; bool mio = col == 'w';
        for (int i = 0; i < 64; i++)
        {
            var p = b[i]; if (p == '.' || Color(p) != col) continue;
            int f = i / 8, c = i % 8; var tipo = char.ToLower(p);
            if (tipo == 'p')
            {
                int d = mio ? -1 : 1, ini = mio ? 6 : 1, ult = mio ? 0 : 7, f1 = f + d;
                void Corona(int t) { if (t / 8 == ult) foreach (var q in "qrbn") mv.Add(new(i, t, q)); else mv.Add(new(i, t)); }
                if (Dentro(f1, c) && b[f1 * 8 + c] == '.')
                {
                    Corona(f1 * 8 + c);
                    if (f == ini && b[(f + 2 * d) * 8 + c] == '.') mv.Add(new(i, (f + 2 * d) * 8 + c, Doble: true));
                }
                foreach (var dc in new[] { -1, 1 })
                {
                    if (!Dentro(f1, c + dc)) continue;
                    int t = f1 * 8 + c + dc;
                    if (b[t] != '.' && Color(b[t]) != col) Corona(t);
                    else if (t == s.Ep) mv.Add(new(i, t, AlPaso: true));
                }
            }
            else if (tipo is 'n' or 'k')
            {
                foreach (var (df, dc) in tipo == 'n' ? Cab : ReyD)
                {
                    if (!Dentro(f + df, c + dc)) continue;
                    int t = (f + df) * 8 + c + dc; if (b[t] == '.' || Color(b[t]) != col) mv.Add(new(i, t));
                }
                if (tipo == 'k')
                {
                    int fila = mio ? 7 : 0; var en = Otro(col); char k = mio ? 'K' : 'k', q = mio ? 'Q' : 'q', torre = mio ? 'R' : 'r';
                    if (i == fila * 8 + 4 && !Atacada(s, i, en))
                    {
                        if (s.En.Contains(k) && b[fila * 8 + 5] == '.' && b[fila * 8 + 6] == '.' && b[fila * 8 + 7] == torre && !Atacada(s, fila * 8 + 5, en) && !Atacada(s, fila * 8 + 6, en))
                            mv.Add(new(i, fila * 8 + 6, Enroque: 'c'));
                        if (s.En.Contains(q) && b[fila * 8 + 3] == '.' && b[fila * 8 + 2] == '.' && b[fila * 8 + 1] == '.' && b[fila * 8] == torre && !Atacada(s, fila * 8 + 3, en) && !Atacada(s, fila * 8 + 2, en))
                            mv.Add(new(i, fila * 8 + 2, Enroque: 'l'));
                    }
                }
            }
            else
            {
                foreach (var (df, dc) in tipo == 'b' ? Diag : tipo == 'r' ? Recta : Dama)
                {
                    int ff = f + df, cc = c + dc;
                    while (Dentro(ff, cc))
                    {
                        int t = ff * 8 + cc;
                        if (b[t] == '.') mv.Add(new(i, t)); else { if (Color(b[t]) != col) mv.Add(new(i, t)); break; }
                        ff += df; cc += dc;
                    }
                }
            }
        }
        return mv;
    }

    public static Pos Jugar(Pos s, Jugada m)
    {
        var n = s.Copia(); var b = n.B; var p = b[m.F]; var col = s.T;
        bool captura = b[m.T] != '.' || m.AlPaso;
        b[m.T] = m.P != '\0' ? (col == 'w' ? char.ToUpper(m.P) : m.P) : p; b[m.F] = '.';
        if (m.AlPaso) b[m.T + (col == 'w' ? 8 : -8)] = '.';
        if (m.Enroque == 'c') { b[m.T - 1] = b[m.T + 1]; b[m.T + 1] = '.'; }
        if (m.Enroque == 'l') { b[m.T + 1] = b[m.T - 2]; b[m.T - 2] = '.'; }
        n.Ep = m.Doble ? (m.F + m.T) / 2 : -1;
        var en = s.En;
        if (p == 'K') en = en.Replace("K", "").Replace("Q", "");
        if (p == 'k') en = en.Replace("k", "").Replace("q", "");
        foreach (var (sq, c) in new[] { (63, "K"), (56, "Q"), (7, "k"), (0, "q") }) if (m.F == sq || m.T == sq) en = en.Replace(c, "");
        n.En = en; n.T = Otro(col);
        n.Medio = captura || char.ToLower(p) == 'p' ? 0 : s.Medio + 1;
        if (col == 'b') n.Num++;
        return n;
    }

    public static List<Jugada> Legales(Pos s) => Pseudo(s).Where(m => !EnJaque(Jugar(s, m), s.T)).ToList();
    public static string Uci(Jugada m) => Nombre(m.F) + Nombre(m.T) + (m.P == '\0' ? "" : m.P.ToString());

    /// <summary>Notación algebraica (con letras inglesas: el navegador las cambia por figuras).</summary>
    public static string San(Pos s, Jugada m, List<Jugada> legales)
    {
        string san;
        if (m.Enroque == 'c') san = "O-O";
        else if (m.Enroque == 'l') san = "O-O-O";
        else
        {
            var p = s.B[m.F]; var tipo = char.ToUpper(p); bool cap = s.B[m.T] != '.' || m.AlPaso;
            if (tipo == 'P') san = (cap ? $"{"abcdefgh"[m.F % 8]}x" : "") + Nombre(m.T) + (m.P == '\0' ? "" : "=" + char.ToUpper(m.P));
            else
            {
                var otros = legales.Where(o => o.T == m.T && o.F != m.F && s.B[o.F] == p).ToList();
                var dis = otros.Count == 0 ? "" : otros.All(o => o.F % 8 != m.F % 8) ? "abcdefgh"[m.F % 8].ToString()
                    : otros.All(o => o.F / 8 != m.F / 8) ? (8 - m.F / 8).ToString() : Nombre(m.F);
                san = $"{tipo}{dis}{(cap ? "x" : "")}{Nombre(m.T)}";
            }
        }
        var tras = Jugar(s, m);
        if (EnJaque(tras, tras.T)) san += Legales(tras).Count == 0 ? "#" : "+";
        return san;
    }

    /// <summary>Ni con ayuda se puede dar mate: solo reyes, rey y una pieza menor, o alfiles todos del mismo color de casilla.</summary>
    public static bool MaterialInsuficiente(Pos s)
    {
        var resto = Enumerable.Range(0, 64).Where(i => s.B[i] is not ('.' or 'K' or 'k')).ToList();
        if (resto.Count == 0) return true;
        if (resto.Count == 1 && char.ToLower(s.B[resto[0]]) is 'n' or 'b') return true;
        return resto.All(i => char.ToLower(s.B[i]) == 'b') && resto.Select(i => (i / 8 + i % 8) % 2).Distinct().Count() == 1;
    }

    /// <summary>¿Le queda a «col» algo más que el rey? (si al otro se le acaba el tiempo y tú solo tienes rey, es tablas).</summary>
    public static bool SoloRey(Pos s, char col) => s.B.All(p => p == '.' || Color(p) != col || char.ToLower(p) == 'k');

    public static long Perft(Pos s, int n) => n == 0 ? 1 : Legales(s).Sum(m => n == 1 ? 1L : Perft(Jugar(s, m), n - 1));
}
