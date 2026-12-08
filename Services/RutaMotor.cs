using System.Text.Json;

namespace Love.Services;

/// <summary>
/// Datos fijos de «La Ruta de Briska» (Seed/ruta.json): mapa, misiones, personajes, frases y reglas.
/// Recursos por índice: 0 croquetas, 1 huesos, 2 lana, 3 palos, 4 pelotas. Sin dependencias: lo usa también el simulador de tools/ruta.
/// </summary>
public sealed class RutaDatos
{
    public const int NR = 5;
    public record Recurso(string Id, string Nombre, string Emoji, string Plural);
    public record Lugar(int I, string Id, string Nombre, string Emoji, int Recurso, int Numero, int X, int Y, bool Tienda, int[] Vecinos);
    public record Mision(int I, string Id, string Titulo, string Emoji, int Lugar, int[] Coste, string Premio, int PremioRecurso, string Insignia, string Texto);
    public record Personaje(string Id, string Nombre, string Emoji, string Rol, string Color, string Poder, string PoderNombre, string PoderDesc);
    public sealed class Reglas
    {
        public int Meta = 10, JugadoresMin = 2, JugadoresMax = 4, CampamentosInicio = 2, RecursosInicio = 1;
        public int PuntosCampamento = 1, PuntosCasa = 2, PuntosMision = 3;
        public int[] CosteSenda = new int[NR], CosteCampamento = new int[NR], CosteCasa = new int[NR];
        public int MaxCampamentos = 5, MaxCasas = 3, MaxSendas = 12;
        public int Banco = 3, Tienda = 2, MisionesAbiertas = 2, RelojTurnoSeg = 60;
        public int ProduccionCasa = 2, PrimeroExtra = 0, DadosBarrio = 1, NaiaUsos = 1, MirandaSendas = 1;
        /// <summary>Poder de Marcos: «nuevo» (+1 al recibir un recurso que no tenía), «mision» (+1 al azar al completar misión), «dado» (+1 cuando saca doble en su tirada).</summary>
        public string Marcos = "nuevo"; public string Javi = "siempre"; public string Elsa = "banco";   // Elsa: «banco» (2×1) o «siete» (2×1 y +1 del que menos tiene cuando sus dados suman 7)   // Javi: «siempre» (+🍖 con cada 😴) o «consuelo» (solo si el barrio no le dio nada)
        public string[] DadoBriska = ["huella", "olfato", "olfato", "duerme", "duerme", "duerme"];
        public Reglas Copia() => (Reglas)MemberwiseClone();
    }

    public string Nombre = "";
    public Recurso[] Recursos = [];
    public Lugar[] Lugares = [];
    public (int A, int B)[] Sendas = [];
    public Mision[] Misiones = [];
    public Personaje[] Personajes = [];
    public Dictionary<string, string[]> Frases = new();
    public Reglas R = new();
    /// <summary>Reglas cuando juegan solo dos (más campamentos de salida y meta más alta: si no, la partida se arrastra).</summary>
    public Reglas R2 = new();
    public string JsonOriginal = "";
    readonly Dictionary<(int, int), int> sendaIdx = new();

    public int IndiceRecurso(string id) => Array.FindIndex(Recursos, r => r.Id == id);
    public int IndiceLugar(string id) => Array.FindIndex(Lugares, l => l.Id == id);
    /// <summary>Índice de la senda entre dos lugares vecinos, o -1.</summary>
    public int Senda(int a, int b) => sendaIdx.TryGetValue((Math.Min(a, b), Math.Max(a, b)), out var i) ? i : -1;
    public IEnumerable<int> SendasDe(int lugar) => Lugares[lugar].Vecinos.Select(v => Senda(lugar, v));

    public static RutaDatos Cargar(string json)
    {
        var d = new RutaDatos { JsonOriginal = json };
        using var doc = JsonDocument.Parse(json);
        var r = doc.RootElement;
        d.Nombre = r.GetProperty("nombre").GetString() ?? "";
        d.Recursos = r.GetProperty("recursos").EnumerateArray().Select(x => new Recurso(S(x, "id"), S(x, "nombre"), S(x, "emoji"), S(x, "plural"))).ToArray();
        var lugs = r.GetProperty("lugares").EnumerateArray().ToArray();
        var ids = lugs.Select(x => S(x, "id")).ToList();
        d.Lugares = lugs.Select((x, i) => new Lugar(i, S(x, "id"), S(x, "nombre"), S(x, "emoji"), d.IndiceRecurso(S(x, "recurso")), x.GetProperty("numero").GetInt32(),
            x.GetProperty("x").GetInt32(), x.GetProperty("y").GetInt32(), x.GetProperty("tienda").GetBoolean(),
            x.GetProperty("vecinos").EnumerateArray().Select(v => ids.IndexOf(v.GetString()!)).ToArray())).ToArray();
        d.Sendas = r.GetProperty("sendas").EnumerateArray().Select(x => { var p = x.EnumerateArray().Select(v => ids.IndexOf(v.GetString()!)).ToArray(); return (Math.Min(p[0], p[1]), Math.Max(p[0], p[1])); }).ToArray();
        for (int i = 0; i < d.Sendas.Length; i++) d.sendaIdx[d.Sendas[i]] = i;
        d.Misiones = r.GetProperty("misiones").EnumerateArray().Select((x, i) =>
        {
            var pr = x.GetProperty("premio");
            return new Mision(i, S(x, "id"), S(x, "titulo"), S(x, "emoji"), d.IndiceLugar(S(x, "lugar")), Coste(d, x.GetProperty("coste")), S(pr, "tipo"),
                pr.TryGetProperty("recurso", out var pe) ? d.IndiceRecurso(pe.GetString()!) : -1, S(x, "insignia"), S(x, "texto"));
        }).ToArray();
        d.Personajes = r.GetProperty("personajes").EnumerateArray().Select(x => new Personaje(S(x, "id"), S(x, "nombre"), S(x, "emoji"), S(x, "rol"), S(x, "color"), S(x, "poder"), S(x, "poderNombre"), S(x, "poderDesc"))).ToArray();
        foreach (var f in r.GetProperty("frases").EnumerateObject()) d.Frases[f.Name] = f.Value.EnumerateArray().Select(v => v.GetString() ?? "").ToArray();
        var g = r.GetProperty("reglas"); var R = d.R;
        R.Meta = g.GetProperty("meta").GetInt32(); R.JugadoresMin = g.GetProperty("jugadoresMin").GetInt32(); R.JugadoresMax = g.GetProperty("jugadoresMax").GetInt32();
        R.CampamentosInicio = g.GetProperty("campamentosInicio").GetInt32();
        if (g.TryGetProperty("recursosInicio", out var ri)) R.RecursosInicio = ri.GetInt32();
        if (g.TryGetProperty("produccionCasa", out var pc)) R.ProduccionCasa = pc.GetInt32();
        if (g.TryGetProperty("dadosBarrio", out var db)) R.DadosBarrio = db.GetInt32();
        if (g.TryGetProperty("primeroExtra", out var pe2)) R.PrimeroExtra = pe2.GetInt32();
        if (g.TryGetProperty("naiaUsos", out var nu)) R.NaiaUsos = nu.GetInt32();
        if (g.TryGetProperty("mirandaSendas", out var ms)) R.MirandaSendas = ms.GetInt32();
        if (g.TryGetProperty("marcos", out var mk)) R.Marcos = mk.GetString() ?? R.Marcos;
        if (g.TryGetProperty("javi", out var jv)) R.Javi = jv.GetString() ?? R.Javi;
        if (g.TryGetProperty("elsa", out var el)) R.Elsa = el.GetString() ?? R.Elsa;
        var p = g.GetProperty("puntos"); R.PuntosCampamento = p.GetProperty("campamento").GetInt32(); R.PuntosCasa = p.GetProperty("casa").GetInt32(); R.PuntosMision = p.GetProperty("mision").GetInt32();
        var c = g.GetProperty("costes"); R.CosteSenda = Coste(d, c.GetProperty("senda")); R.CosteCampamento = Coste(d, c.GetProperty("campamento")); R.CosteCasa = Coste(d, c.GetProperty("casa"));
        var m = g.GetProperty("maximos"); R.MaxCampamentos = m.GetProperty("campamentos").GetInt32(); R.MaxCasas = m.GetProperty("casas").GetInt32(); R.MaxSendas = m.GetProperty("sendas").GetInt32();
        R.Banco = g.GetProperty("banco").GetInt32(); R.Tienda = g.GetProperty("tienda").GetInt32(); R.MisionesAbiertas = g.GetProperty("misionesAbiertas").GetInt32(); R.RelojTurnoSeg = g.GetProperty("relojTurnoSeg").GetInt32();
        R.DadoBriska = g.GetProperty("dadoBriska").EnumerateArray().Select(v => v.GetString() ?? "duerme").ToArray();
        d.R2 = R.Copia();
        if (r.TryGetProperty("reglasDos", out var g2))
        {
            if (g2.TryGetProperty("campamentosInicio", out var ci)) d.R2.CampamentosInicio = ci.GetInt32();
            if (g2.TryGetProperty("meta", out var me)) d.R2.Meta = me.GetInt32();
        }
        return d;
    }
    static string S(JsonElement e, string k) => e.TryGetProperty(k, out var v) ? v.GetString() ?? "" : "";
    static int[] Coste(RutaDatos d, JsonElement e) { var c = new int[NR]; foreach (var p in e.EnumerateObject()) c[d.IndiceRecurso(p.Name)] = p.Value.GetInt32(); return c; }
}

/// <summary>
/// Motor de reglas puro de La Ruta de Briska: estado compacto, acciones validadas y lista de eventos (para animar y para los deltas SSE).
/// Sin red ni base de datos; RNG con semilla para poder simular. Fases: colocacion → turno → fin.
/// Todas las acciones devuelven null si valen o el texto del error.
/// </summary>
public sealed class RutaMotor
{
    public readonly RutaDatos D;
    public readonly RutaDatos.Reglas R;   // las de la mesa (2 jugadores: D.R2)
    readonly Random rng;
    public const int NR = RutaDatos.NR;

    public sealed class Jugador
    {
        public int I; public int Personaje;          // índice en D.Personajes
        public int[] Recursos = new int[NR];
        public List<int> Campamentos = new();         // lugares (las casas también están aquí)
        public HashSet<int> Casas = new();
        public List<int> Sendas = new();              // índices de senda
        public List<int> Misiones = new();            // abiertas
        public List<int> Hechas = new();              // completadas (insignias)
        public bool Olfato, Fuera, AmigasTurno;
        public int SendasGratis, PoderUsos;   // PoderUsos: veces que ha usado su poder (Naia, Miranda)
        public int Total => Recursos.Sum();
    }

    public readonly Jugador[] J;
    public readonly int[] CampEn;      // lugar → jugador o -1
    public readonly int[] SendaDe;     // senda → jugador o -1
    public int Briska = -1;            // lugar donde está Briska; -1 = dormida
    public string Fase = "colocacion"; // colocacion | turno | fin
    public int Turno;                  // jugador activo
    public int Ronda;                  // vueltas completas
    public int Ganador = -1;
    public bool Anulada;
    public bool BriskaPendiente;        // el activo debe mover a Briska antes de nada
    public int DadoBarrio, DadoBarrio2, DadoBriskaCara; public string DadoBriska = "";
    public readonly List<int> Mazo = new();
    public readonly List<object> Eventos = new();   // se vacían con TomarEventos()
    readonly List<int> ordenColocacion = new(); int pasoColocacion;
    public int Semilla { get; }
    public int TurnosJugados;           // turnos (de cualquiera) empezados

    public RutaMotor(RutaDatos d, int[] personajes, int semilla)
    {
        D = d; R = personajes.Length == 2 ? d.R2 : d.R; Semilla = semilla; rng = new Random(semilla);
        J = personajes.Select((p, i) => new Jugador { I = i, Personaje = p }).ToArray();
        CampEn = Enumerable.Repeat(-1, d.Lugares.Length).ToArray();
        SendaDe = Enumerable.Repeat(-1, d.Sendas.Length).ToArray();
        for (int i = 0; i < d.Misiones.Length; i++) Mazo.Add(i);
        Barajar(Mazo);
        var n = J.Length;
        for (int k = 0; k < R.CampamentosInicio; k++)
            for (int i = 0; i < n; i++) ordenColocacion.Add(k % 2 == 0 ? i : n - 1 - i);
        Ev(new { t = "colocar", j = ordenColocacion[0] });
    }

    void Barajar<T>(List<T> l) { for (int i = l.Count - 1; i > 0; i--) { int k = rng.Next(i + 1); (l[i], l[k]) = (l[k], l[i]); } }
    void Ev(object e) => Eventos.Add(e);
    public List<object> TomarEventos() { var l = Eventos.ToList(); Eventos.Clear(); return l; }
    string Poder(int j) => D.Personajes[J[j].Personaje].Poder;

    // ---------- Consultas ----------
    public int Puntos(int j)
    {
        var p = J[j];
        return p.Campamentos.Count * R.PuntosCampamento + p.Casas.Count * (R.PuntosCasa - R.PuntosCampamento) + p.Hechas.Count * R.PuntosMision;
    }
    /// <summary>Quién debe colocar ahora (fase colocacion) o -1.</summary>
    public int QuienColoca => Fase == "colocacion" && pasoColocacion < ordenColocacion.Count ? ordenColocacion[pasoColocacion] : -1;
    /// <summary>¿El jugador «está» en el lugar (campamento o senda propia que llega)?</summary>
    public bool Llega(int j, int lugar) => CampEn[lugar] == j || D.SendasDe(lugar).Any(s => SendaDe[s] == j);
    /// <summary>¿Puede abrir esa senda? (libre y un extremo en su red).</summary>
    public bool SendaPosible(int j, int s)
    {
        if (SendaDe[s] != -1 || J[j].Sendas.Count >= R.MaxSendas) return false;
        var (a, b) = D.Sendas[s];
        return Llega(j, a) || Llega(j, b);
    }
    public bool CampamentoPosible(int j, int lugar) => CampEn[lugar] == -1 && J[j].Campamentos.Count < R.MaxCampamentos && D.SendasDe(lugar).Any(s => SendaDe[s] == j);
    public bool CasaPosible(int j, int lugar) => CampEn[lugar] == j && !J[j].Casas.Contains(lugar) && J[j].Casas.Count < R.MaxCasas;
    public bool Paga(int j, int[] coste) { for (int r = 0; r < NR; r++) if (J[j].Recursos[r] < coste[r]) return false; return true; }
    /// <summary>Cuántos del mismo recurso hay que dar a Briska por uno: 2 en su tienda (o Elsa), si no 3.</summary>
    public int Tasa(int j, int recurso) => Poder(j) == "cifras" || J[j].Campamentos.Any(l => D.Lugares[l].Tienda && D.Lugares[l].Recurso == recurso) ? R.Tienda : R.Banco;
    public bool MisionPosible(int j, int m) => J[j].Misiones.Contains(m) && Llega(j, D.Misiones[m].Lugar) && Paga(j, D.Misiones[m].Coste);
    public IEnumerable<int> Activos => J.Where(p => !p.Fuera).Select(p => p.I);

    // ---------- Colocación ----------
    public string? Colocar(int j, int lugar)
    {
        if (Fase != "colocacion") return "Ya no toca colocar.";
        if (QuienColoca != j) return "No te toca.";
        if (lugar < 0 || lugar >= CampEn.Length || CampEn[lugar] != -1) return "Ese lugar está ocupado.";
        Planta(j, lugar);
        Ev(new { t = "camp", j, l = lugar, inicio = true });
        pasoColocacion++;
        if (pasoColocacion < ordenColocacion.Count) { Ev(new { t = "colocar", j = ordenColocacion[pasoColocacion] }); return null; }
        // Recursos de salida y misiones
        foreach (var p in J)
        {
            foreach (var l in p.Campamentos) p.Recursos[D.Lugares[l].Recurso] += R.RecursosInicio;
            if (J.Length >= 3 && p.I < J.Length / 2) p.Recursos[D.Lugares[p.Campamentos[0]].Recurso] += R.PrimeroExtra;   // la primera mitad coloca peor en la serpiente: un recurso más
            for (int k = 0; k < R.MisionesAbiertas; k++) Roba(p.I);
            Ev(new { t = "mano", j = p.I, r = p.Recursos.ToArray(), m = p.Misiones.ToArray() });
        }
        Fase = "turno"; Turno = J.Length - 1;   // EmpezarTurno pasa al siguiente: el 0
        EmpezarTurno();
        return null;
    }
    void Planta(int j, int lugar) { CampEn[lugar] = j; J[j].Campamentos.Add(lugar); }
    void Roba(int j) { if (Mazo.Count == 0) return; J[j].Misiones.Add(Mazo[^1]); Mazo.RemoveAt(Mazo.Count - 1); }

    // ---------- Turno ----------
    void EmpezarTurno()
    {
        int n = J.Length, sig = Turno;
        for (int k = 0; k < n; k++) { sig = (sig + 1) % n; if (!J[sig].Fuera) break; }
        if (sig <= Turno) Ronda++;
        Turno = sig; TurnosJugados++;
        var p = J[Turno]; p.AmigasTurno = false;
        Ev(new { t = "turno", j = Turno, ronda = Ronda });
        Tirar();
    }

    void Tirar()
    {
        var p = J[Turno];
        var dados = new int[R.DadosBarrio]; for (int i = 0; i < dados.Length; i++) dados[i] = rng.Next(1, 7);
        int cara = rng.Next(6); var b = R.DadoBriska[cara];
        // Naia, giro de guion (automático): si la tirada no le produce nada y con ±1 en un dado sí, lo cambia (NaiaUsos veces por partida)
        if (Poder(Turno) == "guion" && p.PoderUsos < R.NaiaUsos && dados.Sum(d => ProduceA(Turno, d)) == 0)
        {
            var mejor = new[] { dados[0] - 1, dados[0] + 1 }.Where(x => x >= 1 && x <= 6).OrderByDescending(x => ProduceA(Turno, x)).First();
            if (ProduceA(Turno, mejor) > 0) { p.PoderUsos++; Ev(new { t = "guion", j = Turno, de = dados[0], a = mejor }); dados[0] = mejor; }
        }
        DadoBarrio = dados[0]; DadoBarrio2 = dados.Length > 1 ? dados[1] : 0; DadoBriskaCara = cara; DadoBriska = b;
        var prod = new int[J.Length][]; for (int i = 0; i < J.Length; i++) prod[i] = new int[NR];
        foreach (var d in dados)
            foreach (var l in D.Lugares)
            {
                if (l.Numero != d || l.I == Briska) continue;
                var due = CampEn[l.I]; if (due < 0 || J[due].Fuera) continue;
                int n = J[due].Casas.Contains(l.I) ? R.ProduccionCasa : 1;
                if (R.Marcos == "nuevo" && Poder(due) == "probar" && J[due].Recursos[l.Recurso] == 0 && prod[due][l.Recurso] == 0) n++;
                prod[due][l.Recurso] += n;
            }
        if (R.Marcos == "dado" && Poder(Turno) == "probar" && dados.Length > 1 && dados[0] == dados[1]) prod[Turno][rng.Next(NR)]++;
        if (R.Elsa == "siete" && Poder(Turno) == "cifras" && dados.Length > 1 && dados[0] + dados[1] == 7) { int menos = 0; for (int r = 1; r < NR; r++) if (p.Recursos[r] + prod[Turno][r] < p.Recursos[menos] + prod[Turno][menos]) menos = r; prod[Turno][menos]++; }
        if (b == "duerme" && Poder(Turno) == "croquetas" && (R.Javi == "siempre" || prod[Turno].Sum() == 0)) prod[Turno][0]++;
        for (int i = 0; i < J.Length; i++) for (int r = 0; r < NR; r++) J[i].Recursos[r] += prod[i][r];
        Ev(new { t = "dado", j = Turno, d = dados, b, prod });
        if (b == "huella") BriskaPendiente = true;
        else if (b == "olfato") { p.Olfato = true; }
    }
    int ProduceA(int j, int d) => D.Lugares.Where(l => l.Numero == d && l.I != Briska && CampEn[l.I] == j).Sum(l => J[j].Casas.Contains(l.I) ? R.ProduccionCasa : 1);

    string? Activo(int j) => Fase != "turno" ? "La partida no está en marcha." : Turno != j ? "No es tu turno." : BriskaPendiente ? "Primero lleva a Briska a algún sitio." : null;

    public string? MoverBriska(int j, int lugar)
    {
        if (Fase != "turno" || Turno != j) return "No es tu turno.";
        if (!BriskaPendiente) return "Briska no se ha escapado.";
        if (lugar < 0 || lugar >= CampEn.Length || lugar == Briska) return "Briska tiene que irse a otro lugar.";
        Briska = lugar; BriskaPendiente = false;
        int victima = -1, recurso = -1; bool raquel = false;
        var due = CampEn[lugar];
        if (due >= 0 && due != j && !J[due].Fuera)
        {
            if (Poder(due) == "corazon") { raquel = true; recurso = D.Lugares[lugar].Recurso; J[due].Recursos[recurso]++; }   // a Raquel le trae algo en vez de quitárselo
            else if (J[due].Total > 0)
            {
                int k = rng.Next(J[due].Total);
                for (int r = 0; r < NR; r++) { if (k < J[due].Recursos[r]) { recurso = r; break; } k -= J[due].Recursos[r]; }
                J[due].Recursos[recurso]--; victima = due;
            }
        }
        Ev(new { t = "briska", j, l = lugar, v = victima, r = recurso, raquel });
        return null;
    }

    public string? Senda(int j, int s)
    {
        if (Activo(j) is string e) return e;
        if (s < 0 || s >= SendaDe.Length) return "Esa senda no existe.";
        if (!SendaPosible(j, s)) return SendaDe[s] != -1 ? "Esa senda ya está abierta." : J[j].Sendas.Count >= R.MaxSendas ? "Te has quedado sin fichas de senda." : "Tu red no llega hasta ahí.";
        var p = J[j]; bool gratis = p.SendasGratis > 0 || (Poder(j) == "intrepida" && p.PoderUsos < R.MirandaSendas && !Paga(j, R.CosteSenda));
        if (!gratis && !Paga(j, R.CosteSenda)) return "Te faltan recursos para la senda.";
        if (gratis) { if (p.SendasGratis > 0) p.SendasGratis--; else p.PoderUsos++; } else Cobra(j, R.CosteSenda);
        SendaDe[s] = j; p.Sendas.Add(s);
        Ev(new { t = "senda", j, s, gratis });
        return null;
    }

    public string? Campamento(int j, int lugar)
    {
        if (Activo(j) is string e) return e;
        if (lugar < 0 || lugar >= CampEn.Length || !CampamentoPosible(j, lugar)) return CampEn.ElementAtOrDefault(lugar) != -1 ? "Ahí ya hay alguien." : J[j].Campamentos.Count >= R.MaxCampamentos ? "Te has quedado sin fichas de campamento." : "Necesitas una senda tuya que llegue.";
        if (!Paga(j, R.CosteCampamento)) return "Te faltan recursos para el campamento.";
        Cobra(j, R.CosteCampamento); Planta(j, lugar);
        Ev(new { t = "camp", j, l = lugar, inicio = false });
        Victoria(j);
        return null;
    }

    public string? Casa(int j, int lugar)
    {
        if (Activo(j) is string e) return e;
        if (lugar < 0 || lugar >= CampEn.Length || !CasaPosible(j, lugar)) return J[j].Casas.Count >= R.MaxCasas ? "Te has quedado sin fichas de casa." : "Solo puedes mejorar un campamento tuyo.";
        if (!Paga(j, R.CosteCasa)) return "Te faltan recursos para la casa.";
        Cobra(j, R.CosteCasa); J[j].Casas.Add(lugar);
        Ev(new { t = "casa", j, l = lugar });
        Victoria(j);
        return null;
    }

    public string? Mision(int j, int m)
    {
        if (Activo(j) is string e) return e;
        if (m < 0 || m >= D.Misiones.Length || !J[j].Misiones.Contains(m)) return "Esa misión no es tuya.";
        var mi = D.Misiones[m];
        if (!Llega(j, mi.Lugar)) return $"Tienes que llegar a {D.Lugares[mi.Lugar].Nombre}.";
        if (!Paga(j, mi.Coste)) return "Te faltan recursos para la misión.";
        Cobra(j, mi.Coste);
        var p = J[j]; p.Misiones.Remove(m); p.Hechas.Add(m);
        switch (mi.Premio)
        {
            case "recurso": p.Recursos[mi.PremioRecurso]++; break;
            case "senda": p.SendasGratis++; break;
            case "olfato": p.Olfato = true; break;
            case "briska": Briska = -1; break;
        }
        if (R.Marcos == "mision" && Poder(j) == "probar") p.Recursos[rng.Next(NR)]++;
        Roba(j);
        Ev(new { t = "mision", j, m, premio = mi.Premio, nueva = p.Misiones.Count > 0 ? p.Misiones[^1] : -1, mazo = Mazo.Count });
        Victoria(j);
        return null;
    }

    /// <summary>Olfato: cambia una misión abierta por la de arriba del mazo (la vieja va debajo).</summary>
    public string? CambiarMision(int j, int m)
    {
        if (Activo(j) is string e) return e;
        var p = J[j];
        if (!p.Olfato) return "Hoy Briska no ha olido nada nuevo.";
        if (!p.Misiones.Contains(m)) return "Esa misión no es tuya.";
        if (Mazo.Count == 0) return "El mazo de misiones está vacío.";
        p.Olfato = false; p.Misiones.Remove(m); Roba(j); Mazo.Insert(0, m);
        Ev(new { t = "cambio", j, de = m, a = p.Misiones[^1] });
        return null;
    }

    /// <summary>Comercio con Briska (banco): «tasa» recursos iguales por uno cualquiera.</summary>
    public string? Banco(int j, int da, int recibe)
    {
        if (Activo(j) is string e) return e;
        if (da < 0 || da >= NR || recibe < 0 || recibe >= NR || da == recibe) return "Elige qué das y qué quieres.";
        int t = Tasa(j, da);
        if (J[j].Recursos[da] < t) return $"Briska pide {t} iguales por uno.";
        J[j].Recursos[da] -= t; J[j].Recursos[recibe]++;
        Ev(new { t = "banco", j, da, n = t, recibe });
        return null;
    }

    /// <summary>Trato entre el activo (a) y otro (b): cada uno da lo suyo. Aroa recibe uno de regalo (una vez por turno).</summary>
    public string? Trato(int a, int b, int[] daA, int[] daB)
    {
        if (Activo(a) is string e) return e;
        if (b < 0 || b >= J.Length || b == a || J[b].Fuera) return "¿Con quién?";
        if (daA.Length != NR || daB.Length != NR || daA.Any(x => x < 0) || daB.Any(x => x < 0) || daA.Sum() == 0 || daB.Sum() == 0) return "Un trato tiene dos partes.";
        if (!Paga(a, daA)) return "No tienes lo que ofreces."; if (!Paga(b, daB)) return "El otro no tiene lo que pides.";
        Cobra(a, daA); Cobra(b, daB);
        for (int r = 0; r < NR; r++) { J[a].Recursos[r] += daB[r]; J[b].Recursos[r] += daA[r]; }
        int regalo = -1;
        if (Poder(a) == "amigas" && !J[a].AmigasTurno) { J[a].AmigasTurno = true; regalo = Array.FindIndex(daB, v => v > 0); J[a].Recursos[regalo]++; Ev(new { t = "amigas", j = a, r = regalo }); }   // solo en su turno
        Ev(new { t = "trato", a, b, daA, daB });
        return null;
    }

    public string? Pasar(int j)
    {
        if (Activo(j) is string e) return e;
        J[j].Olfato = false;
        EmpezarTurno();
        return null;
    }

    /// <summary>Se va de la partida: lo suyo se queda; si solo queda uno, se anula.</summary>
    public void Abandonar(int j)
    {
        if (Fase == "fin" || J[j].Fuera) return;
        J[j].Fuera = true;
        Ev(new { t = "fuera", j });
        if (Activos.Count() <= 1) { Fase = "fin"; Anulada = true; Ev(new { t = "fin", g = -1, anulada = true }); return; }
        if (Fase == "colocacion")
        {   // se saltan sus turnos de colocación
            while (pasoColocacion < ordenColocacion.Count && J[ordenColocacion[pasoColocacion]].Fuera) pasoColocacion++;
            if (pasoColocacion < ordenColocacion.Count) Ev(new { t = "colocar", j = ordenColocacion[pasoColocacion] });
            else { Fase = "turno"; Turno = J.Length - 1; EmpezarTurno(); }
            return;
        }
        if (Fase == "turno" && Turno == j) { BriskaPendiente = false; EmpezarTurno(); }
    }

    void Cobra(int j, int[] coste) { for (int r = 0; r < NR; r++) J[j].Recursos[r] -= coste[r]; }
    void Victoria(int j)
    {
        if (Puntos(j) < R.Meta) return;
        Fase = "fin"; Ganador = j;
        Ev(new { t = "fin", g = j, anulada = false });
    }
}
