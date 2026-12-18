namespace Love.Services;

/// <summary>
/// Las reglas de «¡Elsa, detrás!», sin red ni base de datos (así se pueden simular miles de partidas: tools/detras).
/// Los demás están en el borde de un campo ovalado (<see cref="Ancho"/> de ancho y <see cref="Alto"/> de largo, de radio) y Elsa, dentro. Su escoba llega a <see cref="Alcance"/>:
/// desde el centro, justa a los más cercanos (los de los lados); a los demás tiene que ir corriendo, y desde allí no llega a los de enfrente.
/// El golpe tarda según la distancia.
/// Todos los tiempos, en milisegundos de partida. Las decisiones son del servidor; los móviles solo avisan y pintan.
/// </summary>
public class DetrasMotor
{
    // ---------- Ajustes ----------
    public const double Ancho = 1.2, Alto = 2.2, Alcance = 1.34, Margen = .72, Velocidad = .5;
    public const int Ronda = 60_000, Rondas = 3, Carga = 3000, Vuelo = 1500, Fuera = 2300, Verde = 3200, Culpa = 480, Amago = 1000, Atasco = 1000, Corto = 420,
        Recobra = 380, VentanaSincro = 400, SorpresaEn = 20_000, SorpresaDura = 20_000, Aviso = 2200, RachaLentejada = 7, Compensa = 300;
    /// <summary>Lo que aguanta la pinza por cada rival; se ajusta un poco entre rondas para que todas tengan emoción.</summary>
    public static double Aguante(int rivales) => rivales switch { 1 => A[0], 2 => A[1], 3 => A[2], 4 => A[3], 5 => A[4], _ => A[5] };
    public static double[] A = [3.2, 3.3, 17.9, 28.2, 37.8, 46.4];

    public enum E { Quieto, Aprieta, Amago, Volando, Verde, Lentejas }
    public enum Sorpresa { Ninguna, Fabada, Luz, Ventilador }

    public class Rival
    {
        public int N; public double Ang; public double X => Math.Sin(Ang) * Ancho; public double Y => Math.Cos(Ang) * Alto;
        public E Estado; public long Desde; public double C; public bool Letal, Bot;
        public long FueAprieta = -9999;                    // última vez que estaba apretando (para compensar el retardo)
        public long PensarEn; public double Meta; public bool Artista;   // bots
        // cuentas de la partida
        public int Puntos, Colados, Escobazos, Amagos, Picados, Sincros, Escapes, CasiLimite, Rapidos; public double Mejor; public bool LimpioRonda = true, LimpioAlguna;
        public int EnRonda;
    }
    public class Nube { public int Id, De; public long Sale, Llega; public double C; public bool Letal, Triple; public double Danio; }

    public record Evento(string Tipo, int A = -1, int B = -1, double V = 0);

    // ---------- Estado ----------
    public readonly Rival[] R; public readonly List<Nube> Nubes = []; public readonly List<Evento> Eventos = [];
    readonly Random rnd;
    public long T; public int NumRonda; public long RondaT; public bool EnJuego;
    public double X, Y, MX, MY; public double Pinza, PinzaMax, Factor = 1;
    public bool ElsaBot;
    public int Objetivo = -1; public long GolpeSale, GolpeLlega; public bool GolpeCorto; public double GolpeDist; bool golpeValido;
    public long LibreEn; public bool Atascada; public int Racha, MejorRacha, TotalEscobazos, AlAire, RondasElsa, RondasRivales, Lentejadas, Devueltas; public bool LentejadaLista;
    public Sorpresa Plan, Activa; public readonly List<Sorpresa> Orden;
    public long VentiladorEn;
    int ids; long pensarElsa; int vistoElsa = -1;

    public DetrasMotor(int rivales, int semilla)
    {
        rnd = new(semilla);
        R = [.. Enumerable.Range(0, rivales).Select(i => new Rival { N = i, Ang = 2 * Math.PI * i / rivales + (rivales == 1 ? Math.PI : rivales == 2 ? Math.PI / 2 : 0) })];
        Orden = [.. new[] { Sorpresa.Fabada, Sorpresa.Luz, Sorpresa.Ventilador }.OrderBy(_ => rnd.Next())];
    }

    public long Queda => Math.Max(0, Ronda - (T - RondaT));
    public static double Distancia(double x, double y, Rival r) => Math.Sqrt((x - r.X) * (x - r.X) + (y - r.Y) * (y - r.Y));
    public bool Llega(Rival r) => Distancia(X, Y, r) <= Alcance;
    static int TiempoGolpe(double d) => (int)(120 + 250 * Math.Min(1.2, d));
    double DuraCarga(Rival r) => Carga * (r.Letal ? 1.5 : 1) * (Activa == Sorpresa.Fabada ? .5 : 1);
    void Ev(string t, int a = -1, int b = -1, double v = 0) => Eventos.Add(new(t, a, b, v));

    public void EmpezarRonda()
    {
        NumRonda++; RondaT = T; EnJuego = true; Nubes.Clear();
        PinzaMax = Aguante(R.Length) * Factor; Pinza = PinzaMax; X = Y = MX = MY = 0; Objetivo = -1; LibreEn = 0; Atascada = false; Racha = 0; LentejadaLista = false;
        Plan = Orden[(NumRonda - 1) % Orden.Count]; Activa = Sorpresa.Ninguna; VentiladorEn = 0;
        foreach (var r in R) { r.Estado = E.Quieto; r.C = 0; r.LimpioRonda = true; r.EnRonda = 0; r.FueAprieta = -9999; r.PensarEn = T + 500 + rnd.Next(1400); }
        pensarElsa = T + 600; vistoElsa = -1;
        Ev("ronda", NumRonda);
    }

    void AcabarRonda(bool elsa)
    {
        EnJuego = false; Nubes.Clear(); Objetivo = -1;
        if (elsa) RondasElsa++; else RondasRivales++;
        foreach (var r in R) { if (r.LimpioRonda && r.EnRonda > 0) r.LimpioAlguna = true; if (r.Estado == E.Aprieta) { r.Estado = E.Quieto; r.C = 0; } }
        // la siguiente, un poco a favor de quien ha perdido (más a favor de Elsa: es su regalo)
        Factor *= elsa ? (Pinza / PinzaMax > .5 ? .86 : .95) : 1.22;
        Ev("finRonda", elsa ? 1 : 0, NumRonda, Pinza / PinzaMax);
    }

    // ---------- Lo que hacen los jugadores ----------
    public void Pulsar(int i)
    {
        var r = R[i]; if (!EnJuego || r.Estado is not (E.Quieto or E.Amago)) return;
        r.Estado = E.Aprieta; r.Desde = T; r.C = 0; r.FueAprieta = T;
    }

    /// <param name="adelanto">ms que hace que levantó el dedo en su móvil (retardo de la red), para no cobrarle carga de más</param>
    public void Soltar(int i, bool amago, int adelanto = 0)
    {
        var r = R[i]; if (!EnJuego || r.Estado != E.Aprieta) return;
        var c = Math.Clamp((T - r.Desde - Math.Clamp(adelanto, 0, 150)) / DuraCarga(r), 0, 1);
        if (amago || c < .04) { r.Estado = E.Amago; r.Desde = T; r.C = 0; if (amago) { r.Amagos++; Ev("amago", i); } return; }
        r.Estado = E.Quieto; r.Desde = T; r.C = 0;
        var n = new Nube { Id = ++ids, De = i, Sale = T, Llega = T + Vuelo + (r.Letal ? 250 : 0), C = c, Letal = r.Letal, Danio = .22 + 1.0 * Math.Pow(c, 1.5) };
        // sincronizado: otro que haya soltado casi a la vez desde el lado contrario
        var otra = Nubes.LastOrDefault(o => o.De != i && !o.Triple && T - o.Sale <= VentanaSincro && Math.Cos(R[o.De].Ang - r.Ang) < -.3);
        Nubes.Add(n);
        Ev("suelta", i, n.Id, c);
        if (otra != null)
        {
            foreach (var o in new[] { n, otra }) { o.Triple = true; o.Danio *= 1.45; o.Llega = Math.Max(n.Llega, otra.Llega); R[o.De].Sincros++; }
            Ev("sincro", i, otra.De);
        }
    }

    public void Mover(double x, double y)
    {
        if (double.IsNaN(x) || double.IsNaN(y)) return;
        var m = Math.Sqrt(x * x / (Ancho * Ancho) + y * y / (Alto * Alto));
        if (m > Margen) { x *= Margen / m; y *= Margen / m; }
        MX = x; MY = y;
    }

    /// <param name="vista">ms de retardo con los que Elsa ve la partida: si lo vio apretando, vale</param>
    public void Golpe(int i, int vista = 0)
    {
        if (!EnJuego || T < LibreEn || Objetivo >= 0 || i < 0 || i >= R.Length) return;
        var r = R[i]; if (r.Estado is E.Volando or E.Verde or E.Lentejas) return;
        Objetivo = i; Atascada = false; GolpeDist = Distancia(X, Y, r); GolpeSale = T;
        GolpeCorto = GolpeDist > Alcance;
        GolpeLlega = T + Math.Max(90, TiempoGolpe(GolpeDist) - Math.Clamp(vista, 0, Compensa) / 2);
        golpeValido = Culpable(r, Math.Clamp(vista, 0, Compensa));
        Ev("golpe", i, GolpeCorto ? 0 : 1, GolpeLlega - T);
    }
    bool Culpable(Rival r, int vista) => r.Estado == E.Aprieta || T - r.FueAprieta <= vista && r.Estado != E.Amago || Nubes.Any(n => n.De == r.N && T - n.Sale <= Culpa + vista);

    void Impacto()
    {
        var r = R[Objetivo]; Objetivo = -1;
        if (GolpeCorto) { LibreEn = T + Corto; Racha = 0; Ev("noLlega", r.N); return; }
        if (r.Estado is E.Volando or E.Verde or E.Lentejas) { LibreEn = T + Recobra; return; }
        // un amago a tiempo, con la escoba ya en el aire, también la engaña
        if (r.Estado != E.Amago && (golpeValido || Culpable(r, 0)))
        {
            var suyas = Nubes.Where(n => n.De == r.N).ToList(); var c = Math.Max(r.C, suyas.Select(n => n.C).DefaultIfEmpty(0).Max());
            foreach (var n in suyas) Nubes.Remove(n);
            r.Estado = E.Volando; r.Desde = T; r.C = 0; r.Escobazos++; r.LimpioRonda = false; r.Puntos = Math.Max(0, r.Puntos - 10);
            TotalEscobazos++; Racha++; MejorRacha = Math.Max(MejorRacha, Racha); LibreEn = T + Recobra;
            Ev("escobazo", r.N, suyas.Count, c);
            if (Racha >= RachaLentejada && !LentejadaLista) { LentejadaLista = true; Ev("hayLentejas"); }
            return;
        }
        var picado = r.Estado == E.Amago; if (picado) r.Picados++;
        Racha = 0; AlAire++; Atascada = true; LibreEn = T + Atasco; Ev("atasco", r.N, picado ? 1 : 0);
    }

    public void Lentejada()
    {
        if (!EnJuego || !LentejadaLista) return;
        LentejadaLista = false; Racha = 0; Lentejadas++; Nubes.Clear(); Objetivo = -1; LibreEn = T + 300; Atascada = false;
        foreach (var r in R) if (r.Estado is E.Quieto or E.Aprieta or E.Amago) { r.Estado = E.Lentejas; r.Desde = T; r.C = 0; r.LimpioRonda = false; }
        Pinza = Math.Min(PinzaMax, Pinza + PinzaMax * .08);
        Ev("lentejada");
    }

    public void Ventilar()
    {
        if (!EnJuego || Activa != Sorpresa.Ventilador || T < VentiladorEn) return;
        var cerca = Nubes.Where(n => (n.Llega - T) < Vuelo * .55).ToList();
        VentiladorEn = T + (cerca.Count > 0 ? 500 : 1300);
        Ev("ventilador", cerca.Count);
        foreach (var n in cerca)
        {
            Nubes.Remove(n); Devueltas++; var r = R[n.De];
            if (r.Estado is E.Volando or E.Verde or E.Lentejas) continue;
            r.Estado = E.Verde; r.Desde = T; r.C = 0; r.Puntos = Math.Max(0, r.Puntos - 10); r.LimpioRonda = false; Ev("devuelta", n.De, n.Id, n.C);
        }
    }

    // ---------- El tiempo ----------
    public void Paso(int ms)
    {
        T += ms; if (!EnJuego) return;
        var t = T - RondaT;
        var toca = t >= SorpresaEn && t < SorpresaEn + SorpresaDura ? Plan : Sorpresa.Ninguna;
        if (t >= SorpresaEn - Aviso && t - ms < SorpresaEn - Aviso) Ev("anuncia", (int)Plan);
        if (toca != Activa) { var antes = Activa; Activa = toca; Ev(toca == Sorpresa.Ninguna ? "finSorpresa" : "sorpresa", (int)(toca == Sorpresa.Ninguna ? antes : toca)); }
        if (t >= Ronda - 10_000 && t - ms < Ronda - 10_000) Ev("diez");

        // Elsa camina hacia su dedo
        double dx = MX - X, dy = MY - Y, d = Math.Sqrt(dx * dx + dy * dy), paso = Velocidad * ms / 1000.0 * (Atascada && T < LibreEn ? .35 : 1);
        if (d <= paso) { X = MX; Y = MY; } else { X += dx / d * paso; Y += dy / d * paso; }
        if (Atascada && T >= LibreEn) Atascada = false;

        foreach (var r in R)
        {
            var lleva = T - r.Desde;
            switch (r.Estado)
            {
                case E.Aprieta:
                    var dur = DuraCarga(r); r.C += ms / dur; r.FueAprieta = T;
                    if (r.C >= 1.06) { r.Estado = E.Verde; r.Desde = T; r.C = 0; r.Escapes++; r.Puntos = Math.Max(0, r.Puntos - 5); Ev("escape", r.N); }
                    break;
                case E.Amago when lleva >= Amago: r.Estado = E.Quieto; break;
                case E.Volando when lleva >= Fuera:
                case E.Lentejas when lleva >= 2600:
                case E.Verde when lleva >= Verde: r.Estado = E.Quieto; r.PensarEn = T + 200 + rnd.Next(900); Ev("vuelve", r.N); break;
            }
        }
        if (Objetivo >= 0 && T >= GolpeLlega) Impacto();

        foreach (var n in Nubes.Where(n => T >= n.Llega).ToList())
        {
            Nubes.Remove(n); var r = R[n.De]; Pinza -= n.Danio;
            var pts = (int)Math.Round((10 + 90 * Math.Pow(n.C, 1.5)) * (n.Triple ? 3 : 1));
            r.Puntos += pts; r.Colados++; r.EnRonda++; r.Mejor = Math.Max(r.Mejor, n.C); if (n.C >= .85) r.CasiLimite++; if (n.C <= .16) r.Rapidos++;
            Ev("llega", n.De, pts, n.C);
        }
        Bots(ms);
        if (Pinza <= 0) { Pinza = 0; AcabarRonda(false); return; }
        if (t >= Ronda) AcabarRonda(true);
    }

    // ---------- La máquina ----------
    void Bots(int ms)
    {
        foreach (var r in R.Where(r => r.Bot)) PiensaRival(r);
        if (ElsaBot) PiensaElsa();
    }

    void PiensaRival(Rival r)
    {
        if (r.Estado == E.Quieto && T >= r.PensarEn)
        {
            var lejos = !Llega(r) || Atascada;
            if (rnd.NextDouble() < (lejos ? 1 : .55)) { Pulsar(r.N); r.Meta = lejos ? .6 + rnd.NextDouble() * .36 : .22 + rnd.NextDouble() * .6; r.Artista = rnd.NextDouble() < .22; if (rnd.NextDouble() < .04) r.Meta = 2; }
            else r.PensarEn = T + 250 + rnd.Next(700);
        }
        else if (r.Estado == E.Aprieta)
        {
            var viene = Objetivo == r.N && T - GolpeSale > 230;   // lo ve venir, si le da tiempo
            if (viene && rnd.NextDouble() < .05) { Soltar(r.N, true); r.PensarEn = T + 300 + rnd.Next(800); }
            else if (r.Artista && r.C > .35) { Soltar(r.N, true); r.PensarEn = T + 500 + rnd.Next(900); }
            else if (r.C >= r.Meta) { Soltar(r.N, false); r.PensarEn = T + 350 + rnd.Next(1500); }
        }
    }

    /// <summary>Corre hasta tenerlo a tiro (con un poco de margen), por la línea que va del rival al centro.</summary>
    void Hacia(Rival b) { var d = Math.Sqrt(b.X * b.X + b.Y * b.Y); var k = Math.Max(0, 1 - Alcance * .8 / d); Mover(b.X * k, b.Y * k); }

    void PiensaElsa()
    {
        if (LentejadaLista && (R.Count(r => r.Estado == E.Aprieta) >= Math.Max(2, R.Length / 2) || Queda < 4000 || rnd.NextDouble() < .004)) Lentejada();
        if (Activa == Sorpresa.Ventilador && T >= VentiladorEn && Nubes.Any(n => n.Llega - T is > 120 and < 450) && rnd.NextDouble() < .16) Ventilar();
        if (T < pensarElsa || Objetivo >= 0 || T < LibreEn) return;
        var ve = Activa == Sorpresa.Luz ? .66 : .34;   // cuánto se le tiene que notar a uno
        var malos = R.Where(r => r.Estado == E.Aprieta && r.C > (r.Letal ? ve + .12 : ve) || Nubes.Any(n => n.De == r.N && !n.Letal && T - n.Sale < Culpa - 150)).ToList();
        if (malos.Count == 0)
        {
            // mientras, se coloca cerca de donde más se mueven
            var a = R[rnd.Next(R.Length)]; var k = rnd.NextDouble() * .35; Mover(a.X * k, a.Y * k);
            if (rnd.NextDouble() < .06) { var f = R.Where(r => r.Estado == E.Amago || r.Estado == E.Aprieta).ToList(); if (f.Count > 0) Golpe(f[rnd.Next(f.Count)].N); }
            pensarElsa = T + 180 + rnd.Next(260); return;
        }
        var b = malos.OrderByDescending(r => r.C - Distancia(X, Y, r) * .35).First();
        if (vistoElsa != b.N) { vistoElsa = b.N; Hacia(b); pensarElsa = T + 230 + rnd.Next(380); return; }   // reacción de persona
        if (!Llega(b)) { Hacia(b); pensarElsa = T + 60; return; }
        Golpe(b.N); vistoElsa = -1; pensarElsa = T + 300 + rnd.Next(420);
    }
}
