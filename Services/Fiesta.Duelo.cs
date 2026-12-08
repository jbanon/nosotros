using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// Duelos relámpago, por parejas o todos contra todos (Javier, 2026-12-08: normal = 1.º por parejas y 2.º todos; exprés = al azar;
/// con menos de 3 siempre parejas). En «todos» juegan todos el mismo reto y puntúa el podio: +300, +150, +50.
/// La ruleta elige el minijuego (y a veces un efecto sorpresa) y se hacen parejas al azar,
/// sin repetir pareja en la gala si se puede. Si sois impares, uno mira y apuesta quién gana cada duelo (+150 si acierta).
/// Los dos de cada pareja juegan EL MISMO reto a la vez (misma semilla en los dos móviles) y cada móvil manda su marca:
/// el servidor solo compara (así va bien con mala cobertura). Ganador +200, empate +100 cada uno.
/// Los minijuegos están en js/fiesta-duelos.js.
/// </summary>
public sealed partial class Fiesta
{
    static readonly int[] PTodos = [300, 150, 50];
    const int TRuleta = 9500, TCuenta = 3500, TDueloGracia = 2500, PDuelo = 200, PEmpate = 100, PApuesta = 150, PRobo = 100;

    /// <param name="Menos">menos es mejor (distancia, milisegundos)</param>
    /// <param name="Desempata">si a igual marca gana quien llegó antes</param>
    public record JuegoDuelo(string Id, string Nombre, string Emoji, string Reglas, int Segundos, bool Menos, bool Desempata, string Unidad, double Min, double MaxValor);

    public static readonly JuegoDuelo[] JuegosDuelo =
    [
        new("cifras", "Cifras relámpago", "🔢", "Los mismos 6 números y el mismo objetivo. Suma, resta, multiplica y divide: gana quien se quede más cerca (y, si empatáis, quien llegue antes).", 45, true, true, "de distancia", 0, 2000),
        new("globos", "Globos relámpago", "🎈", "Explota los corazones (+1) y los dorados (+3). ¡Cuidado con los negros (−2)! Los dos veis los mismos globos.", 30, false, false, "puntos", -100, 400),
        new("secuencia", "Secuencia a muerte", "🎄", "Mira y repite la secuencia de adornos. Cada vez, uno más. El que llegue más lejos, gana.", 60, false, true, "niveles", 0, 60),
        new("desenfunda", "¡Desenfunda!", "🤠", "Tres rondas: cuando la pantalla se ponga VERDE, ¡toca! Si tocas antes de tiempo, +1 segundo de castigo. Gana el más rápido.", 30, true, false, "ms", 0, 20000),
        new("briska", "¿Dónde está Briska?", "🐾", "Briska se esconde entre los adornos: encuéntrala y tócala. Cinco rondas, cada vez más difícil. Si fallas, te quedas un segundo congelado.", 40, false, true, "encontradas", 0, 5),
    ];

    static readonly (string Id, string Texto)[] Efectos =
    [
        ("dobles", "¡Duelo a puntos dobles! 💰"),
        ("robo", "¡Briska roba 100 puntos al líder y se los da al último! 🐾"),
        ("expres", "¡Duelo exprés: menos tiempo! ⏱️"),
    ];

    class Duelo
    {
        public required int Num, Total;
        public required JuegoDuelo Juego;
        public int Semilla;
        public object? Datos;                               // cifras: números y objetivo
        public string Modo = "parejas";                    // parejas | todos
        public List<int> Todos = new();                     // en «todos»: los que juegan
        public List<(int A, int B)> Parejas = new();
        public List<int> Miran = new();                     // los que no juegan este duelo (impares o recién llegados): apuestan
        public string? Efecto, EfectoTexto;
        public int MsJuego;                                 // cuánto dura el reto
        public long Inicio;                                 // ms en que empieza a jugarse (tras la cuenta atrás)
        public Dictionary<int, (double Valor, long Ms, bool Fin)> Marcas = new();
        public Dictionary<int, Dictionary<int, int>> Apuestas = new();   // quién → (pareja → por quién)
        public object? Resultado;
    }

    Duelo? duelo;
    readonly HashSet<string> juegosUsados = new();
    readonly HashSet<(int, int)> parejasHechas = new();

    void NuevaGalaDuelo() { duelo = null; juegosUsados.Clear(); parejasHechas.Clear(); }

    void EmpezarDuelo(Prueba p)
    {
        var libres = JuegosDuelo.Where(j => !juegosUsados.Contains(j.Id)).ToList();
        if (libres.Count == 0) { juegosUsados.Clear(); libres = JuegosDuelo.ToList(); }
        var juego = libres[Random.Shared.Next(libres.Count)];
        juegosUsados.Add(juego.Id);
        var d = new Duelo { Num = p.N, Total = p.De, Juego = juego, Semilla = Random.Shared.Next(1, int.MaxValue) };
        if (juego.Id == "cifras")
        {
            var bolsa = Enumerable.Range(1, 10).Concat(Enumerable.Range(1, 10)).Concat([25, 50, 75, 100]).ToList();
            var nums = new int[6];
            for (int i = 0; i < 6; i++) { var k = Random.Shared.Next(bolsa.Count); nums[i] = bolsa[k]; bolsa.RemoveAt(k); }
            d.Datos = new { numeros = nums, objetivo = Random.Shared.Next(101, 1000) };
        }
        var gente = Conectados.Count();
        d.Modo = gente < 3 ? "parejas" : p.De == 1 ? (Random.Shared.Next(2) == 0 ? "todos" : "parejas") : p.N == p.De ? "todos" : "parejas";
        if (d.Modo == "todos") { d.Todos = Conectados.Select(j => j.Id).ToList(); d.Miran = sala.Where(j => !j.Conectado).Select(j => j.Id).ToList(); }
        else Emparejar(d);
        // Efecto sorpresa (a veces)
        if (Random.Shared.NextDouble() < 0.35)
        {
            var (id, texto) = Efectos[Random.Shared.Next(Efectos.Length)];
            if (id == "robo")
            {
                var orden = Conectados.OrderByDescending(j => j.Puntos).ToList();
                var unicoLider = orden.Count >= 2 && orden[0].Puntos > orden[1].Puntos && orden[0].Puntos >= PRobo;
                var unicoUltimo = orden.Count >= 2 && orden[^1].Puntos < orden[^2].Puntos;
                if (unicoLider && unicoUltimo)
                {
                    orden[0].Puntos -= PRobo; orden[^1].Puntos += PRobo;
                    d.Efecto = id; d.EfectoTexto = $"¡Briska roba {PRobo} puntos a {orden[0].Nombre} y se los da a {orden[^1].Nombre}! 🐾";
                    // el marcador de después cuenta desde aquí (el robo se ve en la ruleta)
                    puntosAntes[orden[0].Id] = puntosAntes.GetValueOrDefault(orden[0].Id) - PRobo;
                    puntosAntes[orden[^1].Id] = puntosAntes.GetValueOrDefault(orden[^1].Id) + PRobo;
                }
            }
            else { d.Efecto = id; d.EfectoTexto = texto; }
        }
        d.MsJuego = (int)(juego.Segundos * 1000 * (d.Efecto == "expres" && juego.Id != "desenfunda" ? 0.6 : 1));
        duelo = d;
        Etapa("ruleta", TRuleta);
    }

    /// <summary>Parejas al azar entre los conectados, intentando no repetir; si son impares, mira quien menos ha mirado.</summary>
    void Emparejar(Duelo d)
    {
        var gente = Conectados.ToList();
        d.Miran = sala.Where(j => !j.Conectado).Select(j => j.Id).ToList();
        if (gente.Count % 2 == 1)
        {
            var minimo = gente.Min(j => j.Esperas);
            var candidatos = gente.Where(j => j.Esperas == minimo).ToList();
            var mira = candidatos[Random.Shared.Next(candidatos.Count)];
            mira.Esperas++;
            gente.Remove(mira);
            d.Miran.Insert(0, mira.Id);
        }
        List<(int, int)>? mejor = null; var menosRepes = int.MaxValue;
        for (int intento = 0; intento < 200 && menosRepes > 0; intento++)
        {
            var b = gente.OrderBy(_ => Random.Shared.Next()).ToList();
            var ps = Enumerable.Range(0, b.Count / 2).Select(i => (b[2 * i].Id, b[2 * i + 1].Id)).ToList();
            var repes = ps.Count(p => parejasHechas.Contains(Clave(p)));
            if (repes < menosRepes) { menosRepes = repes; mejor = ps; }
        }
        d.Parejas = mejor ?? new();
        foreach (var p in d.Parejas) parejasHechas.Add(Clave(p));
        static (int, int) Clave((int A, int B) p) => (Math.Min(p.A, p.B), Math.Max(p.A, p.B));
    }

    void AvanzarDuelo()
    {
        var d = duelo!;
        switch (etapa)
        {
            case "ruleta":
                d.Inicio = Ahora + TCuenta;
                Etapa("duelo", TCuenta + d.MsJuego + TDueloGracia);
                break;
            case "duelo": CerrarDuelo(); break;
            case "resultado": FinPrueba(); break;
        }
    }

    IEnumerable<int> Duelistas(Duelo d) => d.Modo == "todos" ? d.Todos : d.Parejas.SelectMany(p => new[] { p.A, p.B });

    void DueloComprobarTodos()
    {
        var d = duelo;
        if (d == null || etapa != "duelo") return;
        AcortarSiTodos(Duelistas(d).Where(id => J(id)?.Conectado == true).All(id => d.Marcas.TryGetValue(id, out var m) && m.Fin), 1500);
    }

    /// <summary>¿Quién gana? 1 = A, -1 = B, 0 = empate.</summary>
    static int Comparar(JuegoDuelo j, (double Valor, long Ms, bool Fin)? a, (double Valor, long Ms, bool Fin)? b)
    {
        if (a == null && b == null) return 0;
        if (a == null) return -1;
        if (b == null) return 1;
        var (va, vb) = (a.Value.Valor, b.Value.Valor);
        if (Math.Abs(va - vb) > 1e-9) return (j.Menos ? va < vb : va > vb) ? 1 : -1;
        if (j.Desempata && Math.Abs(a.Value.Ms - b.Value.Ms) > 50) return a.Value.Ms < b.Value.Ms ? 1 : -1;
        return 0;
    }

    void CerrarDuelo()
    {
        var d = duelo!;
        var mult = d.Efecto == "dobles" ? 2 : 1;
        var delta = sala.ToDictionary(j => j.Id, _ => 0);
        if (d.Modo == "todos")
        {
            var marca = d.Todos.ToDictionary(id => id, id => d.Marcas.TryGetValue(id, out var x) ? x : ((double, long, bool)?)null);
            var filas = d.Todos
                .Select(id => (id, pos: 1 + d.Todos.Count(o => o != id && Comparar(d.Juego, marca[o], marca[id]) > 0)))
                .OrderBy(x => x.pos)
                .Select(x =>
                {
                    var pts = marca[x.id] != null && x.pos <= PTodos.Length ? PTodos[x.pos - 1] * mult : 0;
                    delta[x.id] = delta.GetValueOrDefault(x.id) + pts;
                    if (x.pos == 1 && marca[x.id] != null && J(x.id) is { } jg) jg.DuelosGanados++;
                    return new { x.id, x.pos, v = marca[x.id]?.Item1, pts };
                }).ToList();
            foreach (var (id, pt) in delta) Sumar(id, pt);
            d.Resultado = new { modo = "todos", ranking = filas, parejas = Array.Empty<object>(), apuestas = Array.Empty<object>(), delta, mult };
            Etapa("resultado", Math.Max(7000, 3500 + 1100 * filas.Count));
            return;
        }
        var parejas = new List<object>();
        for (int i = 0; i < d.Parejas.Count; i++)
        {
            var (a, b) = d.Parejas[i];
            (double, long, bool)? ma = d.Marcas.TryGetValue(a, out var x) ? x : null, mb = d.Marcas.TryGetValue(b, out var y) ? y : null;
            var c = Comparar(d.Juego, ma, mb);
            int? ganador = c > 0 ? a : c < 0 ? b : null;
            if (ganador is int g) { delta[g] += PDuelo * mult; if (J(g) is { } jg) jg.DuelosGanados++; }
            else { delta[a] += PEmpate * mult; delta[b] += PEmpate * mult; }
            parejas.Add(new { a, b, va = ma?.Item1, vb = mb?.Item1, msa = ma?.Item2, msb = mb?.Item2, ganador });
            foreach (var (quien, ap) in d.Apuestas)
                if (ap.TryGetValue(i, out var por) && ganador == por) delta[quien] = delta.GetValueOrDefault(quien) + PApuesta;
        }
        var apuestas = d.Apuestas.SelectMany(kv => kv.Value.Select(p => new { de = kv.Key, pareja = p.Key, por = p.Value })).ToList();
        foreach (var (id, p) in delta) Sumar(id, p);
        d.Resultado = new { modo = "parejas", parejas, apuestas, delta, mult };
        Etapa("resultado", Math.Max(7000, 3000 + 2800 * d.Parejas.Count));
    }

    bool RecibirDuelo(Jugador yo, string tipo, JsonObject m)
    {
        var d = duelo;
        if (d == null) return false;
        var id = yo.Id;
        switch (tipo)
        {
            case "progreso" or "marca":
            {
                if (etapa != "duelo" || !Duelistas(d).Contains(id)) return false;
                if (d.Marcas.TryGetValue(id, out var ya) && ya.Fin) return false;   // ya acabó
                var v = m["valor"]?.GetValue<double>() ?? 0;
                if (double.IsNaN(v) || double.IsInfinity(v)) return false;
                v = Math.Clamp(v, d.Juego.Min, d.Juego.MaxValor);
                var ms = Math.Clamp(m["ms"]?.GetValue<long>() ?? (Ahora - d.Inicio), 0, d.MsJuego + 5000);
                var fin = tipo == "marca";
                d.Marcas[id] = (v, ms, fin);
                if (!fin) { Evento(new { tipo = "progreso", id, valor = v }); return false; }
                DueloComprobarTodos();
                return true;
            }
            case "apuesta":
            {
                if (etapa is not ("ruleta" or "duelo") || !d.Miran.Contains(id)) return false;
                var i = m["pareja"]?.GetValue<int>() ?? -1;
                var por = m["por"]?.GetValue<int>() ?? 0;
                if (i < 0 || i >= d.Parejas.Count || (d.Parejas[i].A != por && d.Parejas[i].B != por)) return false;
                if (!d.Apuestas.TryGetValue(id, out var ap)) d.Apuestas[id] = ap = new();
                ap[i] = por;
                return true;
            }
        }
        return false;
    }

    object? VistaDuelo(Jugador yo)
    {
        var d = duelo;
        if (d == null || etapa is not ("ruleta" or "duelo" or "resultado")) return null;
        var j = d.Juego;
        return new
        {
            num = d.Num, total = d.Total,
            juego = new { id = j.Id, nombre = j.Nombre, emoji = j.Emoji, reglas = j.Reglas, menos = j.Menos, unidad = j.Unidad },
            opciones = JuegosDuelo.Select(x => new { id = x.Id, nombre = x.Nombre, emoji = x.Emoji }),
            modo = d.Modo, todos = d.Todos, premiosTodos = PTodos,
            parejas = d.Parejas.Select(p => new[] { p.A, p.B }),
            miran = d.Miran,
            efecto = d.Efecto, efectoTexto = d.EfectoTexto,
            semilla = d.Semilla, datos = d.Datos,
            inicio = d.Inicio, ms = d.MsJuego,
            misApuestas = d.Apuestas.GetValueOrDefault(yo.Id) ?? new(),
            // marcas de todos (en directo): lo que llevan y si han acabado
            marcas = d.Marcas.ToDictionary(kv => kv.Key.ToString(), kv => new { v = kv.Value.Valor, fin = kv.Value.Fin }),
            resultado = etapa == "resultado" ? d.Resultado : null,
        };
    }
}
