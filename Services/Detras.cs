using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Models;

namespace Love.Services;

/// <summary>
/// «¡Elsa, detrás!» en tiempo real: una sola sala en memoria, de 1 a 7 móviles (lo que falte lo pone la máquina). El árbitro es el
/// servidor (<see cref="DetrasMotor"/>, a 20 pasos por segundo); los móviles mandan lo que hacen por POST y reciben el estado por SSE.
/// Mientras Javi no abra el juego (<see cref="Cuescos.Abierto"/>), todo es de prueba: no se guarda ni se desbloquea nada.
/// </summary>
public class Detras(IServiceScopeFactory scopes, ILogger<Detras> log)
{
    public const int MaxGente = 7, Tic = 50, MaxRivales = 6;
    class Gente
    {
        public required int Id; public required string Nombre, Slug; public bool Admin, Conectado = true;
        public Channel<string> Canal = NuevoCanal(); public Guid Token; public DateTime Visto = DateTime.UtcNow, Cae;
        public string Cuesco = "clasico"; public HashSet<string> Tiene = []; public bool QuiereEscoba;
    }
    static Channel<string> NuevoCanal() => Channel.CreateBounded<string>(new BoundedChannelOptions(300) { FullMode = BoundedChannelFullMode.DropOldest });
    /// <summary>Un sitio del corro: una persona (Id) o la máquina haciendo de alguien de la casa (Id 0).</summary>
    class Sitio { public int Id; public required string Nombre, Slug; public string Cuesco = "clasico"; public List<string> Confiscados = []; public bool Sale => Id == 0; }

    readonly Lock l = new();
    readonly Dictionary<int, Gente> sala = [];
    string fase = "sala"; long hasta;          // sala · cuenta · ronda · entre · final
    DetrasMotor? m; Sitio[] corro = []; Sitio? escoba; int partidas; int? cedida; int rivales = 3;
    int pedorraPara;   // quien se acaba de llevar la BriskaPedorra en esta partida (0: nadie)
    bool abierto; Task? bucle; long reloj;
    readonly List<(long T, string E)> cinta = []; List<string>? repe; double repeC = -1; long repeEn; int repeDe; double repeC2;
    readonly Dictionary<string, List<string>> bolsa = []; long narraEn; string ultimaFrase = "";
    readonly Random rnd = new();

    static string J(object o) => JsonSerializer.Serialize(o, new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
    void Todos(object o) { var s = J(o); foreach (var g in sala.Values) g.Canal.Writer.TryWrite(s); }

    // ---------- Entrar y salir ----------
    public async Task<(ChannelReader<string>, Guid)?> Entrar(int id, string nombre, string slug, bool admin)
    {
        HashSet<string> tiene;
        using (var sc = scopes.CreateScope())
        {
            var cu = sc.ServiceProvider.GetRequiredService<Cuescos>(); abierto = await cu.Abierto();
            tiene = admin && !abierto ? [.. Cuescos.Todos.Select(c => c.Id)] : await cu.De(id);
        }
        lock (l)
        {
            if (!sala.TryGetValue(id, out var g))
            {
                if (sala.Count >= MaxGente) return null;
                sala[id] = g = new Gente { Id = id, Nombre = nombre, Slug = slug, Admin = admin, Cuesco = Cuescos.DeSalida[rnd.Next(Cuescos.DeSalida.Length)] };
            }
            else { g.Canal.Writer.TryComplete(); g.Canal = NuevoCanal(); }
            g.Token = Guid.NewGuid(); g.Conectado = true; g.Visto = DateTime.UtcNow; g.Tiene = tiene;
            if (!Cuescos.Existe(g.Cuesco)) g.Cuesco = "clasico";
            // vuelve a su sitio si la máquina se lo estaba guardando
            if (m != null && corro.FirstOrDefault(s => s.Slug == slug) is { } s) { s.Id = id; m.R[Array.IndexOf(corro, s)].Bot = false; }
            if (m != null && escoba?.Slug == slug) { escoba.Id = id; m.ElsaBot = false; }
            MandaSala(); if (m != null) g.Canal.Writer.TryWrite(J(Partida()));
            return (g.Canal.Reader, g.Token);
        }
    }
    public void Latido(int id) { lock (l) if (sala.TryGetValue(id, out var g)) g.Visto = DateTime.UtcNow; }
    public void Salir(int id, Guid token)
    {
        lock (l)
        {
            if (!sala.TryGetValue(id, out var g) || g.Token != token) return;
            g.Conectado = false; g.Cae = DateTime.UtcNow; if (fase is "sala" or "final") MandaSala();
        }
        _ = Task.Delay(2500).ContinueWith(_ => { lock (l) if (sala.TryGetValue(id, out var g) && !g.Conectado && g.Token == token) Suplente(g); });
        _ = Task.Delay(90_000).ContinueWith(_ => { lock (l) if (sala.TryGetValue(id, out var g) && !g.Conectado && g.Token == token) { sala.Remove(id); MandaSala(); } });
    }
    public void Irse(int id)
    {
        lock (l) { if (!sala.Remove(id, out var g)) return; g.Canal.Writer.TryComplete(); Suplente(g); MandaSala(); }
    }
    /// <summary>Se le ha ido la conexión a mitad: la máquina le guarda el sitio hasta que vuelva.</summary>
    void Suplente(Gente g)
    {
        if (m == null) return;
        for (var i = 0; i < corro.Length; i++) if (corro[i].Id == g.Id) { m.Soltar(i, true); m.R[i].Bot = true; corro[i].Id = 0; }
        if (escoba?.Id == g.Id) { escoba.Id = 0; m.ElsaBot = true; }
        if (corro.All(s => s.Sale) && escoba is { Sale: true }) { fase = "sala"; m = null; }   // no queda nadie: se acabó
    }
    /// <summary>Al abrir o cerrar el juego: fuera todos los que ya no pueden estar.</summary>
    public void Cerrar() { lock (l) { foreach (var g in sala.Values.Where(g => !g.Admin).ToList()) { sala.Remove(g.Id); g.Canal.Writer.TryComplete(); Suplente(g); } abierto = false; MandaSala(); } }

    // ---------- Sala ----------
    Gente? Elsa => sala.Values.FirstOrDefault(g => g.Slug == "elsa" && g.Conectado);
    /// <summary>Quién lleva la escoba: Elsa siempre que esté; si la cede, esa persona una partida; de prueba, Javi si quiere.</summary>
    Gente? ConEscoba()
    {
        if (cedida is { } c && partidas > 0 && sala.TryGetValue(c, out var g) && g.Conectado) return g;
        return Elsa ?? (abierto ? null : sala.Values.FirstOrDefault(x => x.QuiereEscoba && x.Conectado));
    }
    int RivalesHumanos => sala.Values.Count(g => g.Conectado && g != ConEscoba());
    void MandaSala()
    {
        var e = ConEscoba();
        foreach (var g in sala.Values)
            g.Canal.Writer.TryWrite(J(new
            {
                k = "sala", fase, prueba = !abierto, yo = g.Id, mando = PuedeEmpezar(g), partidas, escoba = e?.Id ?? 0, rivales = Math.Max(rivales, RivalesHumanos),
                gente = sala.Values.Select(x => new { id = x.Id, n = x.Nombre, s = x.Slug, c = x.Cuesco, on = x.Conectado }), tiene = g.Tiene, quiero = g.QuiereEscoba,
            }));
    }
    bool PuedeEmpezar(Gente g) => Elsa == null || g == Elsa;

    public async Task Recibir(int id, JsonObject o)
    {
        int N(string k, int d = 0) { try { return (int)Math.Round(o[k]?.GetValue<double>() ?? d); } catch { return d; } }
        double D(string k) { try { var v = o[k]?.GetValue<double>() ?? 0; return double.IsFinite(v) ? v : 0; } catch { return 0; } }
        string T(string k) { try { return o[k]?.GetValue<string>() ?? ""; } catch { return ""; } }
        bool B(string k) { try { return o[k]?.GetValue<bool>() ?? false; } catch { return false; } }
        var k = T("k"); var arranca = false;
        lock (l)
        {
            if (!sala.TryGetValue(id, out var g)) return;
            g.Visto = DateTime.UtcNow;
            if (m != null && fase == "ronda")
            {
                var i = Array.FindIndex(corro, s => s.Id == id);
                if (i >= 0)
                {
                    if (k == "p") m.Pulsar(i);
                    else if (k == "s") { var r = m.R[i]; m.Soltar(i, B("a"), (int)Math.Max(0, m.T - r.Desde - N("d", 99999))); }
                    else if (k == "cuesco") Cambia(i, g, T("id"));
                }
                else if (escoba?.Id == id)
                {
                    if (k == "m") m.Mover(D("x"), D("y"));
                    else if (k == "g") m.Golpe(N("i", -1), N("v"));
                    else if (k == "l") m.Lentejada();
                    else if (k == "v") m.Ventilar();
                }
                Sucesos(); return;
            }
            if (m != null && fase is "cuenta" or "entre" && k == "cuesco") { var i = Array.FindIndex(corro, s => s.Id == id); if (i >= 0) Cambia(i, g, T("id")); return; }
            if (fase is not ("sala" or "final")) return;
            switch (k)
            {
                case "cuesco": if (Cuescos.Existe(T("id"))) g.Cuesco = T("id"); break;
                case "rivales": rivales = Math.Clamp(N("n", 3), 1, MaxRivales); break;
                case "escoba": g.QuiereEscoba = B("si"); if (g.QuiereEscoba) foreach (var x in sala.Values) if (x != g) x.QuiereEscoba = false; break;
                case "cede": if (g == Elsa && partidas > 0) cedida = N("a") is var a && sala.ContainsKey(a) && a != id ? a : null; break;
                case "empezar": if (PuedeEmpezar(g)) arranca = Preparar(); break;
            }
            if (!arranca) MandaSala();
        }
        if (arranca) await Task.CompletedTask;
    }

    bool Preparar()
    {
        var e = ConEscoba(); var gente = sala.Values.Where(g => g.Conectado && g != e).OrderBy(_ => rnd.Next()).Take(MaxRivales).ToList();
        var casa = Marrones.Gente.Where(p => p.Slug != (e?.Slug ?? "elsa") && gente.All(g => g.Slug != p.Slug)).OrderBy(p => p.Slug == "elsa" ? 1 : 0).ThenBy(_ => rnd.Next()).ToList();
        var lista = gente.Select(g => new Sitio { Id = g.Id, Nombre = g.Nombre, Slug = g.Slug, Cuesco = g.Cuesco }).ToList();
        foreach (var p in casa.Take(Math.Max(0, Math.Max(rivales, e == null && gente.Count == 1 ? 3 : 1) - lista.Count)))
            lista.Add(new Sitio { Id = 0, Nombre = p.Nombre, Slug = p.Slug, Cuesco = Cuescos.Todos[rnd.Next(Cuescos.Todos.Length)].Id });
        if (lista.Count == 0) return false;
        corro = [.. lista.OrderBy(_ => rnd.Next())];
        escoba = e != null ? new Sitio { Id = e.Id, Nombre = e.Nombre, Slug = e.Slug } : new Sitio { Id = 0, Nombre = "Elsa", Slug = "elsa" };
        m = new DetrasMotor(corro.Length, rnd.Next()) { ElsaBot = escoba.Sale };
        for (var i = 0; i < corro.Length; i++) { m.R[i].Bot = corro[i].Sale; m.R[i].Letal = corro[i].Cuesco == "letal"; }
        cinta.Clear(); repe = null; repeC = -1; repeEn = 0; reloj = 0; narraEn = -9999; peso = 0;
        fase = "cuenta"; Todos(Partida()); Fase("cuenta", 5200);
        bucle ??= Task.Run(Bucle);
        return true;
    }
    object Partida() => new
    {
        k = "partida", prueba = !abierto, escoba = new { id = escoba!.Id, n = escoba.Nombre, s = escoba.Slug }, fase, ronda = m!.NumRonda, marcador = new[] { m.RondasElsa, m.RondasRivales },
        alcance = DetrasMotor.Alcance, margen = DetrasMotor.Margen, vuelo = DetrasMotor.Vuelo, ancho = DetrasMotor.Ancho, alto = DetrasMotor.Alto, vel = DetrasMotor.Velocidad, carga = DetrasMotor.Carga,
        corro = corro.Select((s, i) => new { id = s.Id, n = s.Nombre, s = s.Slug, c = s.Cuesco, x = s.Confiscados, a = Math.Round(m.R[i].Ang, 4) }),
        // los de la máquina suenan en un solo móvil
        altavoz = corro.Concat([escoba]).FirstOrDefault(s => !s.Sale)?.Id ?? 0,
    };
    void Fase(string f, int ms) { fase = f; hasta = reloj + ms; Todos(new { k = "fase", f, ms, ronda = (m?.NumRonda ?? 0) + (f == "cuenta" ? 1 : 0), marcador = new[] { m?.RondasElsa ?? 0, m?.RondasRivales ?? 0 } }); }

    // ---------- El reloj ----------
    async Task Bucle()
    {
        using var p = new PeriodicTimer(TimeSpan.FromMilliseconds(Tic));
        var antes = Environment.TickCount64;
        while (await p.WaitForNextTickAsync())
        {
            object? fin = null; List<Sitio>? premio = null; DetrasMotor? acabado = null;
            lock (l)
            {
                try
                {
                    var ahora = Environment.TickCount64; var dt = (int)Math.Min(200, ahora - antes); antes = ahora;
                    if (m == null) { bucle = null; return; }
                    reloj += dt;
                    if (fase == "ronda")
                    {
                        for (var q = dt; q > 0; q -= Tic) m.Paso(Math.Min(Tic, q));
                        Sucesos(); if (m != null) Estado();
                        if (repeEn > 0 && m!.T >= repeEn) GuardaRepe();
                        if (!m!.EnJuego) { if (repeEn > 0) GuardaRepe(); Fase("entre", m.NumRonda >= DetrasMotor.Rondas ? 3800 : 6500); }
                        else if (m.T - narraEn > 5200) Narra("calma", -1, -1, 0);
                    }
                    else if (reloj >= hasta)
                    {
                        if (fase == "entre" && m.NumRonda >= DetrasMotor.Rondas) { acabado = m; premio = [.. corro]; }
                        else if (fase is "cuenta" or "entre") { fase = "ronda"; m.EmpezarRonda(); Todos(new { k = "fase", f = "ronda", ms = DetrasMotor.Ronda, ronda = m.NumRonda, marcador = new[] { m.RondasElsa, m.RondasRivales } }); Sucesos(); }
                    }
                }
                catch (Exception e) { log.LogError(e, "Detrás: fallo en un paso"); }
            }
            if (acabado != null)
            {
                var regalos = await Premiar(acabado, premio!);
                lock (l)
                {
                    if (m != acabado) continue;
                    fin = Final(regalos); fase = "final"; partidas++; if (escoba?.Slug != "elsa") cedida = null; m = null;
                    Todos(fin); MandaSala(); bucle = null; return;
                }
            }
        }
    }

    void Estado()
    {
        object A(bool ciega) => m!.R.Select(r => new[] { ciega && r.Estado is DetrasMotor.E.Aprieta or DetrasMotor.E.Amago && ciega ? 0 : (int)r.Estado, ciega ? 0 : (int)(r.C * 100), r.Puntos }).ToArray();
        string S(bool ciega) => J(new
        {
            k = "e", t = m!.T, q = m.Queda, p = Math.Round(m.Pinza / m.PinzaMax, 3), x = Math.Round(m.X, 3), y = Math.Round(m.Y, 3),
            g = m.Objetivo >= 0 ? new[] { m.Objetivo, (int)(m.GolpeLlega - m.T), (int)(m.GolpeLlega - m.GolpeSale) } : null, b = m.Atascada ? Math.Max(0, m.LibreEn - m.T) : 0,
            l = m.LentejadaLista ? 1 : 0, h = m.Racha, s = (int)m.Activa, a = A(ciega),
            n = m.Nubes.Where(n => !ciega || n.Llega - m.T < 350).Select(n => new[] { n.Id, n.De, (int)(100 * (m.T - n.Sale) / (n.Llega - n.Sale)), (int)(n.C * 100), n.Letal ? 1 : 0, n.Triple ? 1 : 0 }),
        });
        var s = S(false); var c = m!.Activa == DetrasMotor.Sorpresa.Luz ? S(true) : s;
        foreach (var g in sala.Values) g.Canal.Writer.TryWrite(g.Id == escoba!.Id ? c : s);
        cinta.Add((m.T, s)); while (cinta.Count > 0 && m.T - cinta[0].T > 2600) cinta.RemoveAt(0);
    }

    void GuardaRepe() { repe = [.. cinta.Where(x => x.T >= repeEn - 2300).Select(x => x.E)]; repeC = repeC2; repeEn = 0; }

    /// <summary>Pasa los sucesos del motor a los móviles, al comentarista y a la repetición.</summary>
    void Sucesos()
    {
        if (m == null || m.Eventos.Count == 0) return;
        var l2 = m.Eventos.ToList(); m.Eventos.Clear();
        Todos(new { k = "v", v = l2.Select(e => new object[] { e.Tipo, e.A, e.B, Math.Round(e.V, 2) }) });
        foreach (var e in l2)
            switch (e.Tipo)
            {
                case "ronda": Narra("ronda" + e.A, -1, -1, 9); break;
                case "llega":
                    var sit = corro[e.A];
                    if (m.R[e.A].Letal) Narra("letal", e.A, -1, 3); else Narra(e.V > .82 ? "cuelaBrutal" : e.V < .2 ? "cuelaMini" : "cuela", e.A, -1, e.V > .82 ? 5 : 2); break;
                case "sincro": Narra("sincro", e.A, e.B, 7); break;
                case "escobazo":
                    Confisca(e.A);
                    if (e.V > repeC && repeEn == 0) { repeC2 = e.V; repeDe = e.A; repeEn = m.T + 900; }
                    if (m.Racha is 4 or 6) Narra("racha", e.A, -1, 5, m.Racha); else Narra(e.V > .8 ? "escobazoLimite" : "escobazo", e.A, -1, e.V > .8 ? 5 : 3); break;
                case "atasco": Narra(e.B == 1 ? "amago" : "alAire", e.A, -1, 4); break;
                case "noLlega": Narra("noLlega", e.A, -1, 3); break;
                case "escape": Narra("escape", e.A, -1, 6); break;
                case "lentejada": Narra("lentejada", -1, -1, 9); break;
                case "hayLentejas": Narra("hayLentejas", -1, -1, 6); break;
                case "devuelta": Narra("devuelta", e.A, -1, 6); break;
                case "anuncia": Narra("anuncia" + (e.A - 1), -1, -1, 8); break;
                case "diez": Narra("diez", -1, -1, 7); break;
                case "finRonda": Narra(e.A == 1 ? "ganaE" : "pierdeE", -1, -1, 9); break;
            }
        if (m.EnJuego) { var ap = Array.FindIndex(m.R, r => r.Estado == DetrasMotor.E.Aprieta && r.C > .62); if (ap >= 0 && m.Activa != DetrasMotor.Sorpresa.Luz) Narra("aprieta", ap, -1, 1); }
    }

    int peso; 
    /// <summary>Un rótulo cada segundo y medio como mucho; lo importante pasa por delante.</summary>
    void Narra(string grupo, int a, int b, int importa, int n = 0)
    {
        if (m == null || !DetrasFrases.Todas.TryGetValue(grupo, out var todas)) return;
        var lleva = m.T - narraEn; if (lleva < 700 && importa < 9 || lleva < 1900 && importa <= peso) return;
        if (!bolsa.TryGetValue(grupo, out var q) || q.Count == 0) bolsa[grupo] = q = [.. todas.OrderBy(_ => rnd.Next())];
        var f = q[^1]; if (f == ultimaFrase && q.Count > 1) f = q[^2]; q.Remove(f); ultimaFrase = f;
        narraEn = m.T; peso = importa;
        Todos(new { k = "c", t = DetrasFrases.Poner(f, a >= 0 ? corro[a].Nombre : "", a >= 0 && DetrasFrases.Chico(corro[a].Slug), b >= 0 ? corro[b].Nombre : "", escoba!.Nombre, n) });
    }

    /// <summary>Cambio de cuesco en plena ronda (cualquiera de los 28 menos los confiscados; apretando, no).</summary>
    void Cambia(int i, Gente g, string id)
    {
        var s = corro[i]; if (!Cuescos.Existe(id) || s.Confiscados.Contains(id) || id == s.Cuesco || m!.R[i].Estado == DetrasMotor.E.Aprieta) return;
        s.Cuesco = g.Cuesco = id; m.R[i].Letal = id == "letal";
        Todos(new { k = "cambia", i, c = id });
    }

    /// <summary>Elsa se queda con su cuesco hasta el final de la partida; coge otro cualquiera.</summary>
    void Confisca(int i)
    {
        var s = corro[i]; s.Confiscados.Add(s.Cuesco);
        var tiene = Cuescos.Todos.Select(c => c.Id).Where(c => c != "letal").ToList();   // todos se pueden llevar; «tener» es para la colección
        var quedan = tiene.Where(c => !s.Confiscados.Contains(c)).ToList();
        if (quedan.Count == 0) { s.Confiscados.Clear(); quedan = tiene; }
        var antes = s.Cuesco; s.Cuesco = quedan[rnd.Next(quedan.Count)]; m!.R[i].Letal = s.Cuesco == "letal";
        Todos(new { k = "confisca", i, antes, c = s.Cuesco });
    }

    // ---------- Final ----------
    object Final(Dictionary<int, List<string>> regalos)
    {
        var tabla = corro.Select((s, i) => (s, r: m!.R[i])).OrderByDescending(x => x.r.Puntos).ToList(); var tit = Titulos();
        return new
        {
            k = "final", gana = m!.RondasElsa > m.RondasRivales ? 1 : 0, marcador = new[] { m.RondasElsa, m.RondasRivales }, escoba = new { id = escoba!.Id, n = escoba.Nombre, s = escoba.Slug, escobazos = m.TotalEscobazos, racha = m.MejorRacha, titulo = tit["escoba"] },
            tabla = tabla.Select(x => new { id = x.s.Id, n = x.s.Nombre, s = x.s.Slug, p = x.r.Puntos, colados = x.r.Colados, escobazos = x.r.Escobazos, titulo = tit[x.s.Slug] }),
            pedorra = pedorraPara == 0 ? null : new { id = pedorraPara, n = escoba.Nombre, s = escoba.Slug },
            regalos = regalos.ToDictionary(x => x.Key.ToString(), x => x.Value), repe = repe == null ? null : new { de = repeDe, e = repe.Select(x => JsonNode.Parse(x)) },
        };
    }
    Dictionary<string, string> Titulos()
    {
        var r = new Dictionary<string, string>(); var libres = corro.Select((s, i) => (s, r: m!.R[i])).ToList();
        void Da(string t, Func<DetrasMotor.Rival, double> v, double min) { var x = libres.OrderByDescending(q => v(q.r)).FirstOrDefault(); if (x.s != null && v(x.r) >= min) { r[x.s.Slug] = t; libres.Remove(x); } }
        Da("🥇 Intestino de oro", x => x.Puntos, 1);
        Da("😇 Cara de inocente", x => x.Picados, 1);
        Da("🤢 Se le escapó", x => x.Escapes, 1);
        Da("🧹 Imán de escobas", x => x.Escobazos, 5);
        Da("👯 Natación sincronizada", x => x.Sincros, 2);
        Da("🌋 Olla a presión", x => x.CasiLimite, 1);
        Da("🔫 Gatillo flojo", x => x.Rapidos, 2);
        Da("🕵️ Yo no he sido", x => -x.Escobazos, -4);
        string[] resto = ["🪟 Que alguien abra", "🫘 Promesa de la fabada", "🛋️ Culpó al sofá", "🐕 Culpó a Briska", "🌬️ Brisa marina"]; var k = rnd.Next(resto.Length);
        foreach (var x in libres) r[x.s.Slug] = resto[k++ % resto.Length];
        r["escoba"] = m!.Lentejadas >= 3 ? "👑 Reina de las lentejas" : m.MejorRacha >= 8 ? "👑 Escoba de oro" : m.AlAire >= 8 ? "👑 Azote del aire" : m.RondasElsa == 3 ? "👑 Nariz de acero" : "👑 Reina del salón";
        return r;
    }

    public class Historial { public int Partidas, Colados, Sincros, Picados, Escobazos, Ganadas, MejorColados, MejorEscobazos; }
    static readonly JsonSerializerOptions Campos = new() { IncludeFields = true };
    public static string ClaveHistorial(int u) => $"cuescos:historial:{u}";
    public static Historial LeerHistorial(string v) { try { return JsonSerializer.Deserialize<Historial>(v == "" ? "{}" : v, Campos) ?? new(); } catch (JsonException) { return new(); } }

    /// <summary>Cuescos nuevos de cada persona (de 2 a 3 por partida), historial y tirada del día. De prueba no se guarda nada.</summary>
    async Task<Dictionary<int, List<string>>> Premiar(DetrasMotor m, List<Sitio> corro)
    {
        var res = new Dictionary<int, List<string>>(); pedorraPara = 0;
        var ganaEscoba = m.RondasElsa > m.RondasRivales;
        if (!abierto) { if (escoba is { Sale: false } ep && ganaEscoba) pedorraPara = ep.Id; return res; }   // de prueba: se enseña, no se guarda
        try
        {
            using var sc = scopes.CreateScope(); var cu = sc.ServiceProvider.GetRequiredService<Cuescos>(); var cfg = sc.ServiceProvider.GetRequiredService<ConfigService>(); var marcas = sc.ServiceProvider.GetRequiredService<Marcas>();
            if (!await cu.Abierto()) return res;
            // BriskaPedorra (Javier, 2026-12-18): para quien lleve la escoba y gane, una vez por persona. Y la primera partida de Elsa fija el día del regalo.
            if (escoba is { Sale: false } e1)
            {
                if (e1.Slug == "elsa" && await cfg.Get(Regalos.ClavePrimeraElsa) == "") { await cfg.Set(Regalos.ClavePrimeraElsa, Reloj.Hoy.ToString("yyyy-MM-dd")); Regalos.PrimeraElsa(Reloj.Hoy); }
                if (ganaEscoba && await sc.ServiceProvider.GetRequiredService<Briskas>().Desbloquear(e1.Id, Briskas.Pedorra))
                {
                    await cfg.Set(Briskas.ClavePedorra(e1.Id), $"escoba;{Reloj.Hoy:yyyy-MM-dd}"); pedorraPara = e1.Id;
                }
            }
            var mejor = m.R.Max(r => r.Puntos);
            async Task Da(int id, Historial h, IEnumerable<(bool Si, string Id)> logros, IEnumerable<string> extra)
            {
                await cfg.Set(ClaveHistorial(id), JsonSerializer.Serialize(h, Campos));
                var tiene = await cu.De(id);
                var l = logros.Where(x => x.Si).Select(x => x.Id).Concat(extra).Where(c => !tiene.Contains(c)).Distinct().Take(3).ToList();
                // siempre cae alguno: como poco dos, los siguientes más fáciles
                foreach (var c in Cuescos.Todos) { if (l.Count >= 2) break; if (!tiene.Contains(c.Id) && !l.Contains(c.Id) && c.Id is not ("volcan" or "letal")) l.Add(c.Id); }
                var total = tiene.Count + l.Count;
                if (total >= 23 && !tiene.Contains("volcan") && !l.Contains("volcan")) { l.Add("volcan"); total++; }
                if (total >= 26 && !tiene.Contains("letal")) l.Add("letal");
                foreach (var c in l) await cu.Desbloquear(id, c);
                res[id] = l;
                var dado = await marcas.Tirar(id, "detras", "Por acabar una partida de «¡Elsa, detrás!»");
                if (dado != null) lock (l0) if (sala.TryGetValue(id, out var g)) g.Canal.Writer.TryWrite(J(new { k = "dado", dado }));
                lock (l0) if (sala.TryGetValue(id, out var g)) foreach (var c in l) g.Tiene.Add(c);
            }
            for (var i = 0; i < corro.Count; i++)
            {
                var s = corro[i]; var r = m.R[i]; if (s.Sale) continue;
                var h = LeerHistorial(await cfg.Get(ClaveHistorial(s.Id))); var gana = m.RondasRivales > m.RondasElsa;
                h.Partidas++; h.Colados += r.Colados; h.Sincros += r.Sincros; h.Picados += r.Picados; if (gana) h.Ganadas++; h.MejorColados = Math.Max(h.MejorColados, r.Colados);
                await Da(s.Id, h,
                [
                    (true, "croqueta"), (r.Colados > 0, "pato"), (r.Sincros > 0, "telegrama"), (r.Picados > 0, "motosierra"), (r.CasiLimite > 0, "puerta"), (r.Escapes > 0, "hipo"), (r.Amagos > 0, "pregunta"), (r.Rapidos > 0, "portazo"),
                    (r.LimpioAlguna, "abuela"), (r.Colados >= 3, "globo"), (r.Colados >= 5, "metralleta"), (r.Sincros >= 2, "jacuzzi"), (r.CasiLimite >= 3, "terremoto"), (r.Escobazos >= 3, "zapatilla"), (r.Puntos == mejor && mejor > 0, "villancico"), (gana, "elefante"),
                    (h.Partidas >= 3, "moto"), (h.Colados >= 10, "tuba"), (h.Picados >= 3, "mosquito"), (h.Sincros >= 5, "flauta"), (h.Partidas >= 6, "tunel"), (h.Colados >= 25, "cohete"), (h.Partidas >= 10, "eterno"),
                ], []);
            }
            if (escoba is { Sale: false } e)   // quien lleva la escoba se queda copia de lo que confisca
            {
                var h = LeerHistorial(await cfg.Get(ClaveHistorial(e.Id))); h.Partidas++; h.Escobazos += m.TotalEscobazos; if (m.RondasElsa > m.RondasRivales) h.Ganadas++; h.MejorEscobazos = Math.Max(h.MejorEscobazos, m.TotalEscobazos);
                await Da(e.Id, h, [], corro.SelectMany(s => s.Confiscados).Where(c => c is not ("volcan" or "letal")).OrderBy(_ => rnd.Next()));
            }
        }
        catch (Exception ex) { log.LogError(ex, "Detrás: no se han podido dar los premios"); }
        return res;
    }
    Lock l0 => l;
}
