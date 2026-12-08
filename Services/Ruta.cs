using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Microsoft.EntityFrameworkCore;
using Love.Models;

namespace Love.Services;

/// <summary>
/// La Ruta de Briska online: hasta 3 mesas de 2-4 móviles. El servidor es el árbitro: tiene el <see cref="RutaMotor"/> de cada mesa,
/// valida cada acción y manda a cada jugador su vista completa solo al conectar («estado»); después, eventos pequeños (deltas) con un
/// «sync» mínimo (totales, puntos, turno). Las manos y las misiones abiertas solo las ve su dueño. Un único reloj para todo el servicio:
/// turnos de 60 s (si no mueves, pasa solo), ofertas de 30 s, limpieza de mesas abandonadas. Nada de base de datos hasta el final
/// (histórico por grupo en Config["ruta:{ids}"] y dado para quien gana).
/// </summary>
public sealed class Ruta : IDisposable
{
    public const int MaxMesas = 3;
    readonly RutaDatos D;
    readonly IServiceScopeFactory scopes; readonly ILogger<Ruta> log;
    readonly Lock l = new();
    readonly List<Mesa> mesas = new();
    readonly Timer reloj;
    public RutaDatos Datos => D;

    public Ruta(IServiceScopeFactory scopes, IWebHostEnvironment env, ILogger<Ruta> log)
    {
        this.scopes = scopes; this.log = log;
        D = RutaDatos.Cargar(File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "ruta.json")));
        reloj = new Timer(_ => Tic(), null, 1000, 1000);
    }
    public void Dispose() => reloj.Dispose();

    sealed class Jugador
    {
        public required int Id; public required string Nombre; public required Rol Rol;
        public Channel<string> Canal = NuevoCanal();
        public Guid Token = Guid.NewGuid();
        public DateTime Visto = DateTime.UtcNow;
        public bool Listo, Conectado = true;
        public string Personaje = "";          // id de RutaDatos.Personaje
        public int Lentos;                      // turnos que el reloj le ha pasado seguidos
    }
    sealed class Oferta { public int De, A; public int[] Da = new int[5], Quiere = new int[5]; public bool Contra; public DateTime Hasta; public HashSet<int> Rechazos = new(); }
    sealed class Mesa
    {
        public required int N;
        public readonly List<Jugador> sala = new();
        public RutaMotor? motor;                       // null = sala de espera
        public int partida;
        public DateTime turnoHasta;
        public Oferta? oferta;
        public readonly List<string> historia = new();   // una línea por hecho importante (para el final)
        public object? final;
        public string Fase => motor == null ? "espera" : motor.Fase;
        public bool Jugando => motor != null && motor.Fase != "fin";
        public Jugador? Asiento(int i) => i >= 0 && i < sala.Count ? sala[i] : null;
    }
    static Channel<string> NuevoCanal() => Channel.CreateBounded<string>(new BoundedChannelOptions(300) { FullMode = BoundedChannelFullMode.DropOldest });
    Mesa? MesaDe(int id) => mesas.FirstOrDefault(m => m.sala.Any(j => j.Id == id));
    static string Json(object o) => JsonSerializer.Serialize(o);
    static void Enviar(Jugador j, object o) => j.Canal.Writer.TryWrite(Json(o));
    static void Todos(Mesa m, object o) { var s = Json(o); foreach (var j in m.sala) j.Canal.Writer.TryWrite(s); }
    string Frase(string clave, params (string, string)[] vars)
    {
        if (!D.Frases.TryGetValue(clave, out var arr) || arr.Length == 0) return "";
        var t = arr[Random.Shared.Next(arr.Length)];
        foreach (var (k, v) in vars) t = t.Replace("{" + k + "}", v);
        return t;
    }

    // ---------- Para la tarjeta de Juegos ----------
    /// <summary>(cuántos esperan en alguna sala, nombre de uno de ellos, cuántas mesas jugando).</summary>
    public (int Esperan, string? Quien, int Jugando) Resumen(int yo)
    {
        lock (l)
        {
            Limpiar();
            var esperan = mesas.Where(m => !m.Jugando).SelectMany(m => m.sala).Where(j => j.Id != yo).ToList();
            return (esperan.Count, esperan.FirstOrDefault()?.Nombre, mesas.Count(m => m.Jugando));
        }
    }
    /// <summary>Todas las mesas llenas o jugando y tú no estás en ninguna: quiénes juegan (para el aviso).</summary>
    public string? Ocupada(int yo)
    {
        lock (l)
        {
            Limpiar();
            if (MesaDe(yo) != null || mesas.Count < MaxMesas || mesas.Any(m => !m.Jugando && m.sala.Count < D.R.JugadoresMax)) return null;
            return string.Join(" · ", mesas.Select(m => string.Join(", ", m.sala.Select(j => j.Nombre))));
        }
    }

    // ---------- Entrar, salir, reconectar ----------
    public (ChannelReader<string>, Guid)? Entrar(int id, string nombre, Rol rol)
    {
        lock (l)
        {
            Limpiar();
            var m = MesaDe(id); Jugador j;
            if (m != null)
            {   // reconexión: mismo asiento, canal nuevo
                j = m.sala.First(x => x.Id == id); j.Canal.Writer.TryComplete();
                j.Canal = NuevoCanal(); j.Token = Guid.NewGuid(); j.Visto = DateTime.UtcNow;
                if (!j.Conectado) { j.Conectado = true; j.Lentos = 0; Todos(m, new { t = "vuelve", j = m.sala.IndexOf(j) }); }
            }
            else
            {
                m = mesas.Where(x => !x.Jugando && x.sala.Count < D.R.JugadoresMax).OrderBy(x => x.N).FirstOrDefault();
                if (m == null)
                {
                    if (mesas.Count >= MaxMesas) return null;
                    m = new Mesa { N = Enumerable.Range(1, MaxMesas).First(n => mesas.All(x => x.N != n)) }; mesas.Add(m);
                }
                if (m.motor != null) { m.motor = null; m.final = null; foreach (var x in m.sala) x.Listo = false; }   // se sienta alguien tras una partida: sala nueva
                j = new Jugador { Id = id, Nombre = nombre, Rol = rol, Personaje = PersonajeLibre(m, rol) };
                m.sala.Add(j);
                DifundirSala(m);
            }
            Enviar(j, Vista(m, j));
            DifundirMesas();
            return (j.Canal.Reader, j.Token);
        }
    }
    string PersonajeLibre(Mesa m, Rol rol)
    {
        var usados = m.sala.Select(x => x.Personaje).ToHashSet();
        var mio = D.Personajes.FirstOrDefault(p => p.Rol == rol.ToString() && !usados.Contains(p.Id));
        return (mio ?? D.Personajes.First(p => !usados.Contains(p.Id))).Id;
    }

    public void Salir(int id, Guid token) => _ = Task.Delay(TimeSpan.FromSeconds(8)).ContinueWith(_ =>
    {
        lock (l)
        {
            var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id && x.Token == token);
            if (m == null || j == null) return;
            if (m.Jugando) { j.Conectado = false; Todos(m, new { t = "seVa", j = m.sala.IndexOf(j) }); }   // en partida se le espera (el reloj pasa sus turnos)
            else Quitar(m, j);
        }
    });

    /// <summary>Botón «Salir»: en la sala, se levanta; en partida, abandona (sus campamentos se quedan).</summary>
    public void Irse(int id)
    {
        lock (l)
        {
            var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id); if (m == null || j == null) return;
            if (m.Jugando)
            {
                int i = m.sala.IndexOf(j); j.Conectado = false;
                m.motor!.Abandonar(i); m.historia.Add(Frase("seFue", ("quien", j.Nombre)));
                Procesar(m, null);
            }
            else Quitar(m, j);
        }
    }
    void Quitar(Mesa m, Jugador j)
    {
        m.sala.Remove(j); j.Canal.Writer.TryComplete();
        if (m.sala.Count == 0 || (m.motor != null && !m.Jugando && m.sala.All(x => !x.Conectado))) mesas.Remove(m);
        else DifundirSala(m);
        DifundirMesas();
    }
    /// <summary>Se cambia a otra mesa que espera (ninguna de las dos en partida y con sitio).</summary>
    public void Cambiar(int id, int n)
    {
        lock (l)
        {
            var de = MesaDe(id); var a = mesas.FirstOrDefault(x => x.N == n);
            if (de == null || a == null || de == a || de.Jugando || a.Jugando || a.sala.Count >= D.R.JugadoresMax) return;
            var j = de.sala.First(x => x.Id == id);
            de.sala.Remove(j); if (a.motor != null) { a.motor = null; a.final = null; foreach (var x in a.sala) x.Listo = false; }
            j.Listo = false; j.Personaje = PersonajeLibre(a, j.Rol); a.sala.Add(j);
            if (de.sala.Count == 0) mesas.Remove(de); else { if (de.motor != null) { de.motor = null; de.final = null; } DifundirSala(de); }
            DifundirSala(a); DifundirMesas();
        }
    }
    public void Latido(int id) { lock (l) { var j = MesaDe(id)?.sala.FirstOrDefault(x => x.Id == id); if (j != null) j.Visto = DateTime.UtcNow; } }

    void Limpiar()
    {
        foreach (var m in mesas.ToList())
        {
            foreach (var j in m.sala.ToList())
            {
                var muerto = DateTime.UtcNow - j.Visto > TimeSpan.FromSeconds(45);
                if (!muerto) continue;
                if (m.Jugando) { if (j.Conectado) { j.Conectado = false; Todos(m, new { t = "seVa", j = m.sala.IndexOf(j) }); } }
                else Quitar(m, j);
            }
            // partida acabada y todos idos, o todos desconectados mucho rato: la mesa desaparece
            if (mesas.Contains(m) && m.sala.All(x => !x.Conectado && DateTime.UtcNow - x.Visto > TimeSpan.FromMinutes(10))) { mesas.Remove(m); DifundirMesas(); }
        }
    }

    // ---------- Reloj (uno para todo) ----------
    void Tic()
    {
        try
        {
            lock (l)
            {
                Limpiar();
                foreach (var m in mesas.ToList())
                {
                    if (!m.Jugando) continue;
                    var mo = m.motor!;
                    if (m.oferta != null && DateTime.UtcNow > m.oferta.Hasta) { m.oferta = null; Todos(m, new { t = "ofertaFin", ok = false, txt = "La oferta se ha quedado sin respuesta." }); }
                    if (DateTime.UtcNow < m.turnoHasta) continue;
                    if (mo.Fase == "colocacion")
                    {
                        int q = mo.QuienColoca; if (q < 0) continue;
                        var libres = Enumerable.Range(0, D.Lugares.Length).Where(x => mo.CampEn[x] == -1).ToList();
                        mo.Colocar(q, libres[Random.Shared.Next(libres.Count)]);
                        Lento(m, q);
                    }
                    else if (mo.Fase == "turno")
                    {
                        int q = mo.Turno;
                        if (mo.BriskaPendiente) { var cand = Enumerable.Range(0, D.Lugares.Length).Where(x => x != mo.Briska && mo.CampEn[x] != q).ToList(); mo.MoverBriska(q, cand[Random.Shared.Next(cand.Count)]); }
                        m.oferta = null;
                        mo.Pasar(q);
                        Lento(m, q);
                    }
                    Procesar(m, null);
                }
            }
        }
        catch (Exception e) { log.LogWarning(e, "Ruta: error en el reloj"); }
    }
    void Lento(Mesa m, int q)
    {
        var j = m.sala[q]; j.Lentos++;
        var txt = Frase("turnoLento", ("quien", j.Nombre));
        m.motor!.Eventos.Add(new { t = "reloj", j = q, txt });
        if (!j.Conectado && j.Lentos >= 3 && m.motor.Fase != "fin") { m.motor.Abandonar(q); m.historia.Add(Frase("seFue", ("quien", j.Nombre))); }
    }

    // ---------- Mensajes ----------
    public async Task Recibir(int id, JsonObject msg)
    {
        var tipo = msg["tipo"]?.GetValue<string>() ?? "";
        Mesa? mesa; (int[] ids, int ganador)? guardar = null;
        lock (l)
        {
            mesa = MesaDe(id); var yo = mesa?.sala.FirstOrDefault(j => j.Id == id); if (mesa == null || yo == null) return;
            yo.Visto = DateTime.UtcNow; yo.Conectado = true; int i = mesa.sala.IndexOf(yo);
            int I(string k, int def = -1) => msg[k] is JsonValue v && v.TryGetValue<int>(out var n) ? n : def;
            int[]? V(string k) { if (msg[k] is not JsonArray a || a.Count != RutaDatos.NR) return null; var r = new int[RutaDatos.NR]; for (int x = 0; x < r.Length; x++) r[x] = Math.Clamp(a[x]?.GetValue<int>() ?? 0, 0, 20); return r; }
            string? err = null;
            if (mesa.motor == null || mesa.motor.Fase == "fin")
            {   // sala de espera
                switch (tipo)
                {
                    case "listo":
                        yo.Listo = msg["listo"]?.GetValue<bool>() ?? true;
                        if (mesa.sala.Count >= D.R.JugadoresMin && mesa.sala.All(j => j.Listo)) Empezar(mesa); else DifundirSala(mesa);
                        return;
                    case "personaje":
                    {
                        var pid = msg["id"]?.GetValue<string>() ?? "";
                        if (D.Personajes.All(p => p.Id != pid) || mesa.sala.Any(j => j.Personaje == pid)) return;
                        yo.Personaje = pid; yo.Listo = false; DifundirSala(mesa); return;
                    }
                    case "emoji": Emoji(mesa, i, msg); return;
                    default: return;
                }
            }
            var mo = mesa.motor;
            switch (tipo)
            {
                case "colocar": err = mo.Colocar(i, I("l")); break;
                case "briska": err = mo.MoverBriska(i, I("l")); break;
                case "senda": err = mo.Senda(i, I("s")); break;
                case "camp": err = mo.Campamento(i, I("l")); break;
                case "casa": err = mo.Casa(i, I("l")); break;
                case "mision": err = mo.Mision(i, I("m")); break;
                case "cambiar": err = mo.CambiarMision(i, I("m")); break;
                case "banco": err = mo.Banco(i, I("da"), I("recibe")); break;
                case "pasar": mesa.oferta = null; err = mo.Pasar(i); break;
                case "oferta":
                {
                    if (mo.Fase != "turno" || mo.Turno != i || mo.BriskaPendiente) { err = "Solo puedes ofrecer en tu turno."; break; }
                    var da = V("da"); var quiere = V("quiere"); int a = I("a");
                    if (da == null || quiere == null || da.Sum() == 0 || quiere.Sum() == 0) { err = "Di qué das y qué quieres."; break; }
                    if (!mo.Paga(i, da)) { err = "No tienes lo que ofreces."; break; }
                    if (a != -1 && (mesa.Asiento(a) == null || a == i || mo.J[a].Fuera)) { err = "¿A quién se lo ofreces?"; break; }
                    mesa.oferta = new Oferta { De = i, A = a, Da = da, Quiere = quiere, Hasta = DateTime.UtcNow.AddSeconds(30) };
                    mesa.turnoHasta = Max(mesa.turnoHasta, DateTime.UtcNow.AddSeconds(40));
                    Todos(mesa, new { t = "oferta", de = i, a, da, quiere, contra = false, seg = 30 });
                    return;
                }
                case "contra":
                {   // contraoferta de un destinatario: la ve el activo, que acepta o no
                    var o = mesa.oferta;
                    if (o == null || o.Contra || o.De == i || (o.A != -1 && o.A != i)) { err = "No hay ninguna oferta para ti."; break; }
                    var da = V("da"); var quiere = V("quiere");
                    if (da == null || quiere == null || da.Sum() == 0 || quiere.Sum() == 0 || !mo.Paga(i, da)) { err = "Di qué das y qué quieres (y que lo tengas)."; break; }
                    mesa.oferta = new Oferta { De = i, A = o.De, Da = da, Quiere = quiere, Contra = true, Hasta = DateTime.UtcNow.AddSeconds(30) };
                    mesa.turnoHasta = Max(mesa.turnoHasta, DateTime.UtcNow.AddSeconds(40));
                    Todos(mesa, new { t = "oferta", de = i, a = o.De, da, quiere, contra = true, seg = 30 });
                    return;
                }
                case "respuesta":
                {
                    var o = mesa.oferta;
                    if (o == null || o.De == i || (o.A != -1 && o.A != i)) { err = "Esa oferta ya no está."; break; }
                    if (!(msg["acepta"]?.GetValue<bool>() ?? false))
                    {
                        o.Rechazos.Add(i);
                        var destinos = o.A == -1 ? mesa.sala.Select((_, k) => k).Where(k => k != o.De && !mo.J[k].Fuera).ToList() : [o.A];
                        if (destinos.All(o.Rechazos.Contains)) { mesa.oferta = null; Todos(mesa, new { t = "ofertaFin", ok = false, txt = o.A == -1 ? "Nadie quiere el trato." : $"{mesa.sala[i].Nombre} no quiere el trato." }); }
                        else Todos(mesa, new { t = "rechaza", j = i });
                        return;
                    }
                    // Acepta: el trato siempre se ejecuta desde el activo (motor.Trato exige que a sea el activo)
                    err = o.Contra ? mo.Trato(i, o.De, o.Quiere, o.Da) : mo.Trato(o.De, i, o.Da, o.Quiere);
                    if (err == null) { mesa.oferta = null; mo.Eventos.Add(new { t = "ofertaFin", ok = true, txt = Frase("comercio", ("quien", mesa.sala[o.De].Nombre), ("otro", mesa.sala[i].Nombre)) }); }
                    else if (!o.Contra && i != o.De) err = "Ahora mismo no tienes lo que pide.";
                    break;
                }
                case "retirar": if (mesa.oferta != null && (mesa.oferta.De == i || mo.Turno == i)) { mesa.oferta = null; Todos(mesa, new { t = "ofertaFin", ok = false, txt = "Oferta retirada." }); } return;
                case "emoji": Emoji(mesa, i, msg); return;
                default: return;
            }
            if (err != null) { Enviar(yo, new { t = "error", txt = err }); return; }
            guardar = Procesar(mesa, i);
        }
        if (guardar is { } g) await Terminar(mesa, g.ids, g.ganador);
    }
    static DateTime Max(DateTime a, DateTime b) => a > b ? a : b;
    static void Emoji(Mesa m, int i, JsonObject msg) { var e = msg["e"]?.GetValue<string>() ?? ""; if (e.Length is > 0 and <= 4) foreach (var j in m.sala.Where((_, k) => k != i)) Enviar(j, new { t = "emoji", j = i, e }); }

    void Empezar(Mesa m)
    {
        m.partida++; m.final = null; m.historia.Clear(); m.oferta = null;
        foreach (var j in m.sala) { j.Lentos = 0; j.Listo = false; }
        var pers = m.sala.Select(j => Array.FindIndex(D.Personajes, p => p.Id == j.Personaje)).ToArray();
        // orden de asientos al azar (así el primero no es siempre quien entró antes)
        var orden = Enumerable.Range(0, m.sala.Count).OrderBy(_ => Random.Shared.Next()).ToList();
        var sala = orden.Select(k => m.sala[k]).ToList(); m.sala.Clear(); m.sala.AddRange(sala);
        pers = orden.Select(k => pers[k]).ToArray();
        m.motor = new RutaMotor(D, pers, Random.Shared.Next());
        m.historia.Add(Frase("inicio"));
        m.turnoHasta = DateTime.UtcNow.AddSeconds(D.R.RelojTurnoSeg);
        m.motor.TomarEventos();
        foreach (var j in m.sala) Enviar(j, Vista(m, j));
        DifundirMesas();
    }

    /// <summary>Reparte los eventos del motor (cada uno con lo suyo), actualiza el reloj y la historia; si ha acabado, devuelve a quién apuntar.</summary>
    (int[] ids, int ganador)? Procesar(Mesa m, int? actor)
    {
        var mo = m.motor!; var evs = mo.TomarEventos(); if (evs.Count == 0) return null;
        var porJugador = m.sala.Select(_ => new List<object>()).ToList();
        (int[] ids, int ganador)? fin = null;
        foreach (var e in evs)
        {
            var t = (string)e.GetType().GetProperty("t")!.GetValue(e)!;
            object? P(string k) => e.GetType().GetProperty(k)?.GetValue(e);
            string Nom(int j) => m.sala[j].Nombre;
            switch (t)
            {
                case "turno": case "colocar":
                    m.turnoHasta = DateTime.UtcNow.AddSeconds(D.R.RelojTurnoSeg);
                    if (t == "turno") { m.sala[(int)P("j")!].Lentos = actor == null ? m.sala[(int)P("j")!].Lentos : 0; }
                    Para(porJugador, e); break;
                case "dado":
                {   // a cada uno su producción; de los demás, solo cuántos
                    int j = (int)P("j")!; var d = (int[])P("d")!; var b = (string)P("b")!; var prod = (int[][])P("prod")!;
                    var tot = prod.Select(p => p.Sum()).ToArray();
                    for (int k = 0; k < porJugador.Count; k++) porJugador[k].Add(new { t, j, d, b, mio = prod[k], tot });
                    if (b == "duerme" && Random.Shared.Next(3) == 0) Para(porJugador, new { t = "narra", txt = Frase("briskaDuerme") });
                    if (b == "olfato") Para(porJugador, new { t = "narra", txt = Frase("olfato", ("quien", Nom(j))) });
                    break;
                }
                case "mano": porJugador[(int)P("j")!].Add(e); break;
                case "briska":
                {
                    int j = (int)P("j")!, lugar = (int)P("l")!, v = (int)P("v")!, r = (int)P("r")!; bool raquel = (bool)P("raquel")!;
                    var txt = Frase("briskaSale", ("lugar", D.Lugares[lugar].Nombre));
                    if (raquel) txt += " " + Frase("briskaRaquel");
                    else if (v >= 0) txt += " " + Frase("briskaCome", ("quien", Nom(v)), ("recurso", "1 " + D.Recursos[r].Emoji));
                    m.historia.Add(txt);
                    for (int k = 0; k < porJugador.Count; k++) porJugador[k].Add(new { t, j, l = lugar, v, r = k == v || raquel ? r : -1, raquel, txt });
                    break;
                }
                case "camp": case "casa":
                {
                    int j = (int)P("j")!, lugar = (int)P("l")!;
                    bool inicio = t == "camp" && (bool)P("inicio")!;
                    if (!inicio) m.historia.Add(Frase(t == "camp" ? "campamento" : "casa", ("quien", Nom(j)), ("lugar", D.Lugares[lugar].Nombre)));
                    Para(porJugador, e); break;
                }
                case "senda":
                {
                    int j = (int)P("j")!, s = (int)P("s")!; var (a, b2) = D.Sendas[s];
                    if (Random.Shared.Next(2) == 0) m.historia.Add(Frase("senda", ("quien", Nom(j)), ("a", D.Lugares[a].Nombre), ("b", D.Lugares[b2].Nombre)));
                    Para(porJugador, e); break;
                }
                case "mision":
                {
                    int j = (int)P("j")!, mi = (int)P("m")!, nueva = (int)P("nueva")!;
                    var txt = Frase("mision", ("quien", Nom(j)), ("mision", D.Misiones[mi].Titulo)); m.historia.Add(txt);
                    for (int k = 0; k < porJugador.Count; k++) porJugador[k].Add(new { t, j, m = mi, premio = P("premio"), nueva = k == j ? nueva : -1, mazo = P("mazo"), txt });
                    break;
                }
                case "cambio": { int j = (int)P("j")!; for (int k = 0; k < porJugador.Count; k++) porJugador[k].Add(k == j ? e : new { t, j }); break; }
                case "trato":
                {
                    int a = (int)P("a")!, b = (int)P("b")!; var daA = (int[])P("daA")!; var daB = (int[])P("daB")!;
                    m.historia.Add(Frase("comercio", ("quien", Nom(a)), ("otro", Nom(b))));
                    Para(porJugador, e); break;
                }
                case "banco": Para(porJugador, e); break;
                case "amigas": porJugador[(int)P("j")!].Add(e); break;
                case "fuera": Para(porJugador, e); break;
                case "fin":
                {
                    int g = (int)P("g")!;
                    if (g >= 0) { m.historia.Add(Frase("final", ("quien", Nom(g)), ("puntos", mo.Puntos(g).ToString()))); fin = (m.sala.Select(x => x.Id).ToArray(), m.sala[g].Id); }
                    else m.historia.Add("La partida se queda a medias: no queda con quién jugar.");
                    Para(porJugador, e); break;
                }
                default: Para(porJugador, e); break;
            }
        }
        var sync = Sync(m);
        for (int k = 0; k < porJugador.Count; k++) { porJugador[k].Add(sync); Enviar(m.sala[k], new { t = "evs", evs = porJugador[k] }); }
        if (mo.Fase == "fin") DifundirMesas();
        return fin;
    }
    static void Para(List<List<object>> por, object e) { foreach (var l in por) l.Add(e); }

    /// <summary>Lo mínimo que cambia en cada jugada y que todos pueden ver: puntos, totales, turno, Briska, reloj.</summary>
    object Sync(Mesa m)
    {
        var mo = m.motor!;
        return new
        {
            t = "sync", fase = mo.Fase, turno = mo.Turno, coloca = mo.QuienColoca, bp = mo.BriskaPendiente, briska = mo.Briska, ronda = mo.Ronda, mazo = mo.Mazo.Count,
            seg = Math.Max(0, (int)(m.turnoHasta - DateTime.UtcNow).TotalSeconds),
            j = mo.J.Select(p => new { pts = mo.Puntos(p.I), tot = p.Total, mis = p.Misiones.Count, fuera = p.Fuera }),
        };
    }

    /// <summary>La vista completa de un jugador: solo al conectar (o reconectar). Lo demás llega como eventos.</summary>
    object Vista(Mesa m, Jugador yo)
    {
        int i = m.sala.IndexOf(yo); var mo = m.motor;
        var resumen = mesas.OrderBy(x => x.N).Select(x => new { n = x.N, jugadores = x.sala.Select(j => new { id = j.Id, nombre = j.Nombre }), jugando = x.Jugando }).ToList();
        return new
        {
            t = "estado", fase = m.Fase, mesa = m.N, mesas = resumen, yo = i, partida = m.partida,
            jugadores = m.sala.Select((j, k) => new
            {
                id = j.Id, nombre = j.Nombre, personaje = j.Personaje, listo = j.Listo, conectado = j.Conectado,
                pts = mo?.Puntos(k) ?? 0, tot = mo?.J[k].Total ?? 0, mis = mo?.J[k].Misiones.Count ?? 0, fuera = mo?.J[k].Fuera ?? false,
                camps = mo?.J[k].Campamentos, casas = mo?.J[k].Casas, sendas = mo?.J[k].Sendas, hechas = mo?.J[k].Hechas,
            }),
            libres = mo == null || mo.Fase == "fin" ? D.Personajes.Where(p => m.sala.All(j => j.Personaje != p.Id)).Select(p => p.Id) : null,
            minimo = D.R.JugadoresMin, maximo = D.R.JugadoresMax,
            mano = mo == null ? null : new { r = mo.J[i].Recursos, m = mo.J[i].Misiones, olfato = mo.J[i].Olfato, gratis = mo.J[i].SendasGratis, poder = mo.J[i].PoderUsos },
            turno = mo?.Turno ?? -1, coloca = mo?.QuienColoca ?? -1, bp = mo?.BriskaPendiente ?? false, briska = mo?.Briska ?? -1, ronda = mo?.Ronda ?? 0,
            dado = mo == null ? null : new { d = new[] { mo.DadoBarrio, mo.DadoBarrio2 }, b = mo.DadoBriska },
            campEn = mo?.CampEn, sendaDe = mo?.SendaDe, mazo = mo?.Mazo.Count ?? 0, meta = mo?.R.Meta ?? D.R.Meta,
            seg = mo == null ? 0 : Math.Max(0, (int)(m.turnoHasta - DateTime.UtcNow).TotalSeconds),
            oferta = m.oferta == null ? null : new { de = m.oferta.De, a = m.oferta.A, da = m.oferta.Da, quiere = m.oferta.Quiere, contra = m.oferta.Contra, seg = Math.Max(0, (int)(m.oferta.Hasta - DateTime.UtcNow).TotalSeconds) },
            ganador = mo?.Ganador ?? -1, anulada = mo?.Anulada ?? false, historia = mo?.Fase == "fin" ? m.historia : null, final = m.final,
        };
    }
    /// <summary>La vista completa por HTTP (para resincronizar el cliente y para los bots de prueba).</summary>
    public object? VistaDe(int id) { lock (l) { var m = MesaDe(id); var j = m?.sala.FirstOrDefault(x => x.Id == id); return m == null || j == null ? null : Vista(m, j); } }
    void DifundirSala(Mesa m) { if (m.Jugando) return; foreach (var j in m.sala) Enviar(j, Vista(m, j)); }
    void DifundirMesas()
    {
        var resumen = mesas.OrderBy(x => x.N).Select(x => new { n = x.N, jugadores = x.sala.Select(j => new { id = j.Id, nombre = j.Nombre }), jugando = x.Jugando }).ToList();
        foreach (var m in mesas) Todos(m, new { t = "mesas", mesa = m.N, mesas = resumen });
    }

    // ---------- Final: histórico por grupo y dado ----------
    static string Clave(IEnumerable<int> ids) => "ruta:" + string.Join("-", ids.OrderBy(x => x));
    async Task Terminar(Mesa m, int[] ids, int ganador)
    {
        Dictionary<int, int> hist = new(); var dados = new Dictionary<int, object>();
        try
        {
            using var s = scopes.CreateScope();
            var db = s.ServiceProvider.GetRequiredService<AppDb>();
            var clave = Clave(ids); var c = await db.Configs.FindAsync(clave);
            hist = string.IsNullOrEmpty(c?.Valor) ? new() : JsonSerializer.Deserialize<Dictionary<int, int>>(c!.Valor) ?? new();
            foreach (var id in ids) hist.TryAdd(id, 0);
            hist[ganador]++;
            var valor = JsonSerializer.Serialize(hist);
            if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = valor }); else c.Valor = valor;
            await db.SaveChangesAsync();
            // victorias totales de cada uno (en todos los grupos) → récord «ruta»; el dado lo da Apuntar (ganar) o la constancia
            var todas = await db.Configs.Where(x => x.Clave.StartsWith("ruta:")).Select(x => x.Valor).ToListAsync();
            var total = new Dictionary<int, int>();
            foreach (var v in todas) foreach (var (k, n) in JsonSerializer.Deserialize<Dictionary<int, int>>(v) ?? new()) total[k] = total.GetValueOrDefault(k) + n;
            var marcas = s.ServiceProvider.GetRequiredService<Marcas>();
            foreach (var id in ids)
            {
                var (_, _, dado) = await marcas.Apuntar(id, "ruta", total.GetValueOrDefault(id), id == ganador);
                if (dado != null) dados[id] = dado;
            }
        }
        catch (Exception e) { log.LogWarning("Ruta: no se pudo guardar el final: {Msg}", e.Message); }
        lock (l)
        {
            m.final = new { victorias = hist.Select(kv => new { id = kv.Key, n = kv.Value }) };
            Todos(m, new { t = "final", final = m.final, historia = m.historia });
            foreach (var j in m.sala) if (dados.TryGetValue(j.Id, out var dado)) Enviar(j, new { t = "tirada", dado });
        }
    }
}
