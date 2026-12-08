// Simulador de La Ruta de Briska: miles de partidas con bots para ajustar reglas y medir la DURACIÓN EN MINUTOS.
// uso: dotnet run -c Release -- [partidas=2000] [bots=goloso|azar|mixto] [semilla=1] [ajustes: meta=8 recursosInicio=2 puntosMision=3 ...]
// Modelo de tiempo (Javier, 2026-12-08): colocación 8 s por campamento; por turno 5 s de tirada + 25 s de decisión,
// +40 s si ha habido ronda de comercio entre jugadores, +20 s por misión completada (leer la historia).
using Love.Services;

var args2 = new Dictionary<string, string>(); foreach (var a in args) args2[a.Split('=')[0]] = a.Contains('=') ? a.Split('=', 2)[1] : "1";   // el último manda
int partidas = int.Parse(args2.GetValueOrDefault("partidas", "2000"));
string bots = args2.GetValueOrDefault("bots", "goloso");
int semilla0 = int.Parse(args2.GetValueOrDefault("semilla", "1"));
var raiz = AppContext.BaseDirectory; while (!File.Exists(Path.Combine(raiz, "Seed", "ruta.json"))) raiz = Path.GetDirectoryName(raiz)!;
var D = RutaDatos.Cargar(File.ReadAllText(Path.Combine(raiz, "Seed", "ruta.json")));
foreach (var (k, v) in args2)
{   // ajustes de reglas por línea de comandos (p. ej. meta=8)
    var f = typeof(RutaDatos.Reglas).GetField(char.ToUpper(k[0]) + k[1..].TrimEnd('2'));
    if (f == null) continue;
    foreach (var R in k.EndsWith("2") ? new[] { D.R2 } : new[] { D.R, D.R2 })   // «meta2=12» solo toca las reglas de dos jugadores
    {
        if (f.FieldType == typeof(int)) f.SetValue(R, int.Parse(v));
        else if (f.FieldType == typeof(string)) f.SetValue(R, v);
        else if (f.FieldType == typeof(int[])) f.SetValue(R, v.Split(',').Select(int.Parse).ToArray());
        else if (f.FieldType == typeof(string[])) f.SetValue(R, v.Split(','));
    }
    Console.WriteLine($"ajuste {f.Name} = {v}");
}
Console.WriteLine($"Reglas: dadosBarrio {D.R.DadosBarrio}, marcos {D.R.Marcos}, javi {D.R.Javi}, elsa {D.R.Elsa}, naia {D.R.NaiaUsos}, miranda {D.R.MirandaSendas}, meta {D.R.Meta}, misión {D.R.PuntosMision} pt, casa {D.R.PuntosCasa} pt, recursosInicio {D.R.RecursosInicio}, prodCasa {D.R.ProduccionCasa}, banco {D.R.Banco}/{D.R.Tienda}, dadoBriska {string.Join(",", D.R.DadoBriska)}");
Console.WriteLine($"Dos jugadores: {D.R2.CampamentosInicio} campamentos, meta {D.R2.Meta}");
Console.WriteLine($"Bots: {bots}, {partidas} partidas por tamaño de mesa\n");

foreach (int n in new[] { 2, 3, 4 })
{
    var st = new Stats(n, D);
    for (int g = 0; g < partidas; g++)
    {
        var rng = new Random(semilla0 * 100000 + n * 10000 + g);
        var pers = Enumerable.Range(0, D.Personajes.Length).OrderBy(_ => rng.Next()).Take(n).ToArray();
        var m = new RutaMotor(D, pers, rng.Next());
        var tipos = Enumerable.Range(0, n).Select(i => bots == "goloso" ? 0 : bots == "azar" ? 1 : i == 0 ? 1 : 0).ToArray();   // mixto: el asiento 0 es el azar
        var bot = new Bot(m, rng);
        double seg = n * m.R.CampamentosInicio * 8;
        int ofertas = 0, tratos = 0, bancos = 0, misiones = 0, briskaCome = 0;
        while (m.Fase == "colocacion") bot.Colocar(m.QuienColoca, tipos[m.QuienColoca]);
        while (m.Fase == "turno" && m.TurnosJugados < 400)
        {
            int j = m.Turno;
            var r = tipos[j] == 0 ? bot.Goloso(j) : bot.Azar(j);
            seg += 30 + (r.Oferta ? 40 : 0) + 20 * r.Misiones;
            ofertas += r.Oferta ? 1 : 0; tratos += r.Tratos; bancos += r.Bancos; misiones += r.Misiones;
        }
        foreach (var e in m.TomarEventos()) if (e.GetType().GetProperty("v")?.GetValue(e) is int v && v >= 0) briskaCome++;
        st.Apunta(m, seg, ofertas, tratos, bancos, misiones, tipos);
    }
    st.Imprime();
}

class Stats(int n, RutaDatos D)
{
    readonly List<double> min = new(), rondas = new(); int bloqueos, anuladas; readonly int[] asiento = new int[n]; readonly int[] pers = new int[D.Personajes.Length], persJug = new int[D.Personajes.Length];
    double ptsSum, ofertasSum, tratosSum, bancosSum, misSum, campSum, casaSum, sendaSum; int partidas; readonly int[] bot = new int[2], botJug = new int[2];
    public void Apunta(RutaMotor m, double seg, int ofertas, int tratos, int bancos, int misiones, int[] tipos)
    {
        partidas++;
        if (m.Fase != "fin") { bloqueos++; return; }
        if (m.Anulada) { anuladas++; return; }
        min.Add(seg / 60); rondas.Add((double)m.TurnosJugados / n);
        asiento[m.Ganador]++; pers[m.J[m.Ganador].Personaje]++; foreach (var j in m.J) persJug[j.Personaje]++;
        foreach (var j in m.J) botJug[tipos[j.I]]++; bot[tipos[m.Ganador]]++;
        ptsSum += m.J.Average(j => m.Puntos(j.I)); ofertasSum += ofertas; tratosSum += tratos; bancosSum += bancos; misSum += misiones;
        campSum += m.J.Average(j => j.Campamentos.Count); casaSum += m.J.Average(j => j.Casas.Count); sendaSum += m.J.Average(j => j.Sendas.Count);
    }
    static double P(List<double> l, double p) { var s = l.OrderBy(x => x).ToList(); return s.Count == 0 ? 0 : s[Math.Min(s.Count - 1, (int)(p * s.Count))]; }
    public void Imprime()
    {
        int ok = min.Count;
        Console.WriteLine($"=== {n} jugadores: {partidas} partidas, {bloqueos} bloqueos (sin fin en 400 turnos), {anuladas} anuladas ===");
        Console.WriteLine($"  minutos: media {min.Average():F1}  p10 {P(min, .1):F1}  p50 {P(min, .5):F1}  p90 {P(min, .9):F1}  max {min.Max():F1}");
        Console.WriteLine($"  rondas (turnos por jugador): media {rondas.Average():F1}  p90 {P(rondas, .9):F1}");
        Console.WriteLine($"  victorias por asiento: {string.Join("  ", asiento.Select((v, i) => $"#{i + 1} {100.0 * v / ok:F0}%"))}");
        Console.WriteLine($"  victorias por personaje (ganadas/jugadas): {string.Join("  ", D.Personajes.Select((p, i) => $"{p.Nombre} {(persJug[i] == 0 ? 0 : 100.0 * pers[i] / persJug[i]):F0}%"))}");
        if (botJug[1] > 0) Console.WriteLine($"  gana el goloso {100.0 * bot[0] / botJug[0]:F0}% de sus asientos, el azar {100.0 * bot[1] / botJug[1]:F0}%");
        Console.WriteLine($"  medias por partida: puntos/jugador {ptsSum / ok:F1}, misiones {misSum / ok:F1}, ofertas {ofertasSum / ok:F1}, tratos {tratosSum / ok:F1}, cambios con Briska {bancosSum / ok:F1}");
        Console.WriteLine($"  por jugador al final: campamentos {campSum / ok:F1}, casas {casaSum / ok:F1}, sendas {sendaSum / ok:F1}\n");
    }
}

/// <summary>Los dos bots: «goloso» (va a lo que más puntos da) y «azar con sentido» (hace cosas legales al azar).</summary>
class Bot(RutaMotor m, Random rng)
{
    readonly RutaDatos D = m.D; const int NR = RutaDatos.NR;
    public record Res(bool Oferta, int Tratos, int Bancos, int Misiones);

    public void Colocar(int j, int tipo)
    {
        var libres = Enumerable.Range(0, D.Lugares.Length).Where(l => m.CampEn[l] == -1).ToList();
        int l = tipo == 1 ? libres[rng.Next(libres.Count)] : libres.OrderByDescending(x => ValorLugar(j, x) + rng.NextDouble() * .5).First();
        m.Colocar(j, l);
    }
    // Valor de un lugar para j: recurso que menos produce ya + tienda + misiones abiertas que están ahí
    double ValorLugar(int j, int l)
    {
        var L = D.Lugares[l]; var p = m.J[j];
        int ya = p.Campamentos.Count(c => D.Lugares[c].Recurso == L.Recurso);
        double v = 2 - ya + (L.Tienda ? .6 : 0) + p.Misiones.Count(mi => D.Misiones[mi].Lugar == l) * 1.5;
        if (l == m.Briska) v -= 1;
        return v;
    }

    int Lider(int salvo) => m.J.Where(p => p.I != salvo && !p.Fuera).OrderByDescending(p => m.Puntos(p.I)).ThenByDescending(p => p.Total).First().I;
    void MueveBriska(int j, bool azar)
    {
        var cand = Enumerable.Range(0, D.Lugares.Length).Where(l => l != m.Briska && m.CampEn[l] != j).ToList();
        int l;
        if (azar) l = cand[rng.Next(cand.Count)];
        else
        {
            int lider = Lider(j);
            var suyos = cand.Where(x => m.CampEn[x] == lider).ToList();
            l = suyos.Count > 0 ? suyos.OrderByDescending(x => m.J[lider].Casas.Contains(x) ? 1 : 0).First() : cand[rng.Next(cand.Count)];
        }
        m.MoverBriska(j, l);
    }

    public Res Azar(int j)
    {
        if (m.BriskaPendiente) MueveBriska(j, true);
        int misiones = 0, bancos = 0;
        for (int k = 0; k < 4 && m.Fase == "turno"; k++)
        {
            var acciones = new List<Action>();
            foreach (var mi in m.J[j].Misiones.ToList()) if (m.MisionPosible(j, mi)) acciones.Add(() => { if (m.Mision(j, mi) == null) misiones++; });
            foreach (var l in m.J[j].Campamentos) if (m.CasaPosible(j, l) && m.Paga(j, m.R.CosteCasa)) acciones.Add(() => m.Casa(j, l));
            for (int l = 0; l < D.Lugares.Length; l++) if (m.CampamentoPosible(j, l) && m.Paga(j, m.R.CosteCampamento)) { int ll = l; acciones.Add(() => m.Campamento(j, ll)); }
            for (int s = 0; s < D.Sendas.Length; s++) if (m.SendaPosible(j, s) && (m.Paga(j, m.R.CosteSenda) || m.J[j].SendasGratis > 0)) { int ss = s; acciones.Add(() => m.Senda(j, ss)); }
            for (int r = 0; r < NR; r++) if (m.J[j].Recursos[r] >= m.Tasa(j, r)) { int rr = r; acciones.Add(() => { if (m.Banco(j, rr, (rr + 1 + rng.Next(4)) % 5) == null) bancos++; }); }
            if (acciones.Count == 0 || rng.NextDouble() < .25) break;
            acciones[rng.Next(acciones.Count)]();
        }
        if (m.Fase == "turno") m.Pasar(j);
        return new(false, 0, bancos, misiones);
    }

    public Res Goloso(int j)
    {
        if (m.BriskaPendiente) MueveBriska(j, false);
        bool oferta = false; int tratos = 0, bancos = 0, misiones = 0;
        for (int paso = 0; paso < 24 && m.Fase == "turno"; paso++)
        {
            var p = m.J[j];
            // 1. misiones que ya se pueden
            var mi = p.Misiones.FirstOrDefault(x => m.MisionPosible(j, x), -1);
            if (mi >= 0) { m.Mision(j, mi); misiones++; continue; }
            // 2. casa
            if (m.Paga(j, m.R.CosteCasa) && p.Casas.Count < m.R.MaxCasas && p.Campamentos.Any(l => m.CasaPosible(j, l)))
            { m.Casa(j, p.Campamentos.Where(l => m.CasaPosible(j, l)).OrderByDescending(l => ValorLugar(j, l)).First()); continue; }
            // 3. campamento
            var camps = Enumerable.Range(0, D.Lugares.Length).Where(l => m.CampamentoPosible(j, l)).ToList();
            if (camps.Count > 0 && m.Paga(j, m.R.CosteCampamento)) { m.Campamento(j, camps.OrderByDescending(l => ValorLugar(j, l)).First()); continue; }
            // 4. senda hacia el objetivo
            var senda = SiguienteSenda(j);
            if (senda >= 0 && (p.SendasGratis > 0 || m.Paga(j, m.R.CosteSenda) || (D.Personajes[p.Personaje].Poder == "intrepida" && p.PoderUsos < m.R.MirandaSendas))) { m.Senda(j, senda); continue; }
            // 5. olfato: cambia la misión más lejana si está a más de 3 sendas
            if (p.Olfato && m.Mazo.Count > 0)
            {
                var lejana = p.Misiones.Select(x => (x, d: Distancia(j, D.Misiones[x].Lugar))).OrderByDescending(x => x.d).FirstOrDefault();
                if (lejana.d > 3) { m.CambiarMision(j, lejana.x); continue; }
            }
            // 6. comercio para el objetivo: con jugadores primero (una ronda), luego con Briska
            var falta = Faltan(j, senda, camps.Count > 0);
            if (falta == null) break;
            int quiero = Array.FindIndex(falta, x => x > 0); if (quiero < 0) break;
            var sobra = Sobrantes(j, falta);
            bool hecho = false;
            if (!oferta && sobra.Any(x => x > 0))
            {
                oferta = true;
                int doy = Array.IndexOf(sobra, sobra.Max());
                foreach (var o in m.J.Where(x => x.I != j && !x.Fuera).OrderBy(_ => rng.Next()))
                    if (Acepta(o.I, recibe: doy, da: quiero)) { var dA = new int[NR]; dA[doy] = 1; var dB = new int[NR]; dB[quiero] = 1; if (m.Trato(j, o.I, dA, dB) == null) { tratos++; hecho = true; break; } }
                if (hecho) continue;
            }
            int r = Array.FindIndex(sobra, (x) => x > 0 && p.Recursos[Array.IndexOf(sobra, x)] >= 0);
            for (int rr = 0; rr < NR; rr++) if (sobra[rr] >= m.Tasa(j, rr)) { if (m.Banco(j, rr, quiero) == null) { bancos++; hecho = true; } break; }
            if (!hecho) break;
        }
        if (m.Fase == "turno") m.Pasar(j);
        return new(oferta, tratos, bancos, misiones);
    }

    /// <summary>¿Acepta «o» dar «da» a cambio de «recibe»? Si lo que recibe le hace falta (o no tiene) y lo que da le sobra.</summary>
    bool Acepta(int o, int recibe, int da)
    {
        var p = m.J[o]; if (p.Recursos[da] < 1) return false;
        var falta = Faltan(o, SiguienteSenda(o), Enumerable.Range(0, D.Lugares.Length).Any(l => m.CampamentoPosible(o, l))) ?? new int[NR];
        if (falta[recibe] <= 0 && p.Recursos[recibe] > 0) return false;
        var sobra = Sobrantes(o, falta);
        return sobra[da] >= 1 && (falta[recibe] > 0 || p.Recursos[da] >= 3);
    }

    /// <summary>Lo que falta para el objetivo más cercano: misión alcanzable > campamento posible > senda del camino > casa.</summary>
    int[]? Faltan(int j, int senda, bool hayCamp)
    {
        var p = m.J[j];
        int[]? objetivo = null; int mejor = int.MaxValue;
        foreach (var x in p.Misiones) if (m.Llega(j, D.Misiones[x].Lugar)) { var f = Resta(D.Misiones[x].Coste, p.Recursos); int t = f.Sum(); if (t > 0 && t < mejor) { mejor = t; objetivo = f; } }
        if (objetivo == null && hayCamp && p.Campamentos.Count < m.R.MaxCampamentos) objetivo = Resta(m.R.CosteCampamento, p.Recursos);
        if (objetivo == null && senda >= 0) objetivo = Resta(m.R.CosteSenda, p.Recursos);
        if (objetivo == null && p.Casas.Count < m.R.MaxCasas && p.Campamentos.Count > p.Casas.Count) objetivo = Resta(m.R.CosteCasa, p.Recursos);
        return objetivo != null && objetivo.Sum() > 0 ? objetivo : null;
    }
    static int[] Resta(int[] coste, int[] tengo) { var f = new int[NR]; for (int r = 0; r < NR; r++) f[r] = Math.Max(0, coste[r] - tengo[r]); return f; }
    int[] Sobrantes(int j, int[] falta)
    {
        var p = m.J[j]; var s = new int[NR];
        // lo que no hace falta para el objetivo; se guarda 1 de cada por si acaso cuando se tiene mucho
        for (int r = 0; r < NR; r++) s[r] = falta[r] > 0 ? 0 : p.Recursos[r];
        return s;
    }

    /// <summary>Primera senda del camino más corto desde la red de j hasta el lugar objetivo (misión no alcanzada; si no, un lugar libre para acampar). -1 si nada.</summary>
    int SiguienteSenda(int j)
    {
        var p = m.J[j]; if (p.Sendas.Count >= m.R.MaxSendas) return -1;
        var objetivos = p.Misiones.Select(x => D.Misiones[x].Lugar).Where(l => !m.Llega(j, l)).ToHashSet();
        bool camp = p.Campamentos.Count < m.R.MaxCampamentos;
        if (objetivos.Count == 0 && !camp) return -1;
        // BFS por sendas libres desde los lugares de la red
        var dist = Enumerable.Repeat(-1, D.Lugares.Length).ToArray(); var via = Enumerable.Repeat(-1, D.Lugares.Length).ToArray();
        var cola = new Queue<int>();
        for (int l = 0; l < D.Lugares.Length; l++) if (m.Llega(j, l)) { dist[l] = 0; cola.Enqueue(l); }
        int mejorL = -1; double mejorV = double.MinValue;
        while (cola.Count > 0)
        {
            int l = cola.Dequeue();
            if (dist[l] > 0)
            {
                double v = (objetivos.Contains(l) ? 6 : 0) + (camp && m.CampEn[l] == -1 ? 1 + ValorLugar(j, l) : 0) - dist[l] * 1.2;
                if (v > mejorV && (objetivos.Contains(l) || (camp && m.CampEn[l] == -1))) { mejorV = v; mejorL = l; }
            }
            foreach (var v in D.Lugares[l].Vecinos)
            {
                int s = D.Senda(l, v); if (m.SendaDe[s] != -1 || dist[v] != -1) continue;
                dist[v] = dist[l] + 1; via[v] = dist[l] == 0 ? s : via[l]; cola.Enqueue(v);
            }
        }
        return mejorL < 0 ? -1 : via[mejorL];
    }
    int Distancia(int j, int lugar)
    {
        if (m.Llega(j, lugar)) return 0;
        var dist = Enumerable.Repeat(-1, D.Lugares.Length).ToArray(); var cola = new Queue<int>();
        for (int l = 0; l < D.Lugares.Length; l++) if (m.Llega(j, l)) { dist[l] = 0; cola.Enqueue(l); }
        while (cola.Count > 0) { int l = cola.Dequeue(); if (l == lugar) return dist[l]; foreach (var v in D.Lugares[l].Vecinos) { int s = D.Senda(l, v); if (m.SendaDe[s] != -1 || dist[v] != -1) continue; dist[v] = dist[l] + 1; cola.Enqueue(v); } }
        return 99;
    }
}
