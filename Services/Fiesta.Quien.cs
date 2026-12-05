using System.Text.Json;
using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// «¿Quién ha dicho qué?»: sale una pregunta, cada uno escribe su respuesta en secreto, luego se emparejan las respuestas
/// (barajadas y sin nombre) con quien se cree que las ha escrito, y se desvelan con suspense.
/// +100 por acierto, +50 al autor por cada uno que no le pilló, +100 «¡Te conozco!» si aciertas todas.
/// </summary>
public sealed partial class Fiesta
{
    public const int LargoRespuesta = 60;
    const int TPresenta = 6000, TPresentaPrimera = 9000, TEscribir = 75_000;
    const int TEmparejarBase = 30_000, TEmparejarPorRespuesta = 10_000, TEmparejarMax = 100_000;
    public const int TDesvelarPaso = 6500, TDesvelarFin = 2500;
    const int PAcierto = 100, PEngano = 50, PTeConozco = 100;

    record Pregunta(int Id, string Texto);

    class Ronda
    {
        public required int Num, Total;
        public required string Texto;       // ya con {alguien} cambiado
        public HashSet<int> Juegan = new(); // quién estaba al empezar a escribir
        public long Inicio;                 // ms en que empieza a escribirse
        public Dictionary<int, (string Texto, long Ms)> Respuestas = new();
        public List<(string K, int Autor)> Orden = new();          // respuestas barajadas (K: clave opaca)
        public Dictionary<int, Dictionary<string, int>> Votos = new();   // quién → (respuesta → autor que cree)
        public HashSet<int> Listos = new();
        public object? Resultado;           // lo que se desvela (calculado al cerrar el emparejado)
        public bool NoCuenta;               // menos de 2 respuestas: no hay nada que emparejar
    }

    Ronda? ronda;
    List<Pregunta>? preguntasQuien;

    void NuevaGalaQuien() => ronda = null;

    void EmpezarQuien(Prueba p)
    {
        ronda = new Ronda { Num = p.N, Total = p.De, Texto = ElegirPregunta() };
        Etapa("presenta", p.N == 1 ? TPresentaPrimera : TPresenta);
    }

    void AvanzarQuien()
    {
        var r = ronda!;
        switch (etapa)
        {
            case "presenta":
                r.Juegan = Conectados.Select(j => j.Id).ToHashSet();
                r.Inicio = Ahora;
                Etapa("escribir", TEscribir);
                break;
            case "escribir":
                r.Orden = r.Respuestas.Select(kv => (K: Convert.ToHexString(Guid.NewGuid().ToByteArray())[..8], Autor: kv.Key))
                    .OrderBy(_ => Random.Shared.Next()).ToList();
                r.NoCuenta = r.Orden.Count < 2;
                if (r.NoCuenta) CerrarRonda();
                else Etapa("emparejar", Math.Min(TEmparejarMax, TEmparejarBase + TEmparejarPorRespuesta * r.Orden.Count));
                break;
            case "emparejar": CerrarRonda(); break;
            case "desvelar": FinPrueba(); break;
        }
    }

    /// <summary>¿Han acabado todos los que siguen conectados? Entonces no hace falta esperar al reloj.</summary>
    void QuienComprobarTodos()
    {
        if (ronda == null) return;
        if (etapa == "escribir") AcortarSiTodos(ronda.Juegan.Where(j => J(j)?.Conectado == true).All(ronda.Respuestas.ContainsKey));
        else if (etapa == "emparejar") AcortarSiTodos(Conectados.All(j => ronda.Listos.Contains(j.Id) || ronda.Orden.All(o => o.Autor == j.Id)));
    }

    /// <summary>Corrige el emparejado, reparte puntos y prepara lo que se desvela.</summary>
    void CerrarRonda()
    {
        var r = ronda!;
        var delta = sala.ToDictionary(j => j.Id, _ => 0);
        var aciertosDe = sala.ToDictionary(j => j.Id, _ => 0);
        var desvelar = new List<object>();
        foreach (var (k, autor) in r.Orden)
        {
            var votos = new List<object>();
            int pillado = 0, engano = 0;
            foreach (var (quien, v) in r.Votos)
            {
                if (quien == autor || !v.TryGetValue(k, out var dijo)) continue;
                var bien = dijo == autor;
                votos.Add(new { de = quien, dijo, bien });
                if (bien) { pillado++; delta[quien] = delta.GetValueOrDefault(quien) + PAcierto; aciertosDe[quien] = aciertosDe.GetValueOrDefault(quien) + 1; }
                else engano++;
            }
            delta[autor] = delta.GetValueOrDefault(autor) + engano * PEngano;
            if (J(autor) is { } a) a.Enganos += engano;
            desvelar.Add(new { k, texto = r.Respuestas[autor].Texto, autor, votos, pillado, engano, puntosAutor = engano * PEngano });
        }
        // ¡Te conozco!: todas bien (si había al menos dos que emparejar)
        var conozco = new List<int>();
        foreach (var (quien, n) in aciertosDe)
        {
            var aEmparejar = r.Orden.Count(o => o.Autor != quien);
            if (aEmparejar >= 2 && n == aEmparejar) { delta[quien] += PTeConozco; conozco.Add(quien); }
        }
        foreach (var j in sala) { j.Puntos += delta.GetValueOrDefault(j.Id); j.Aciertos += aciertosDe.GetValueOrDefault(j.Id); }
        r.Resultado = new { respuestas = desvelar, conozco, delta };
        Etapa("desvelar", r.NoCuenta ? 3500 : TDesvelarFin + TDesvelarPaso * r.Orden.Count);
    }

    // ---------- Preguntas ----------
    List<Pregunta> PreguntasQuien()
    {
        if (preguntasQuien != null) return preguntasQuien;
        try
        {
            using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(seed, "fiesta-quien.json")));
            preguntasQuien = doc.RootElement.EnumerateArray().Select(e => new Pregunta(e.GetProperty("id").GetInt32(), e.GetProperty("t").GetString()!)).ToList();
        }
        catch (Exception e) { log.LogError(e, "Fiesta: no se pudieron leer las preguntas"); preguntasQuien = [new(0, "¿Qué es lo primero que harías si fueras invisible un día?")]; }
        return preguntasQuien;
    }

    /// <summary>Una pregunta que no haya salido hace poco; {alguien} es uno de los que están jugando.</summary>
    string ElegirPregunta()
    {
        var todas = PreguntasQuien();
        var id = ElegirSinRepetir("quien", todas.Select(p => p.Id).ToList(), 1).FirstOrDefault();
        var p = todas.FirstOrDefault(x => x.Id == id) ?? todas[0];
        var nombres = Conectados.Select(j => j.Nombre).ToList();
        return p.Texto.Replace("{alguien}", nombres.Count > 0 ? nombres[Random.Shared.Next(nombres.Count)] : "Briska");
    }

    // ---------- Mensajes ----------
    bool RecibirQuien(Jugador yo, string tipo, JsonObject m)
    {
        var r = ronda;
        if (r == null) return false;
        var id = yo.Id;
        if (tipo == "respuesta")
        {
            if (etapa != "escribir" || !r.Juegan.Contains(id)) return false;
            var t = Limpia(m["texto"]?.GetValue<string>());
            if (t.Length == 0) { r.Respuestas.Remove(id); return true; }
            var primera = !r.Respuestas.ContainsKey(id);
            var ms = Ahora - r.Inicio;
            r.Respuestas[id] = (t, primera ? ms : r.Respuestas[id].Ms);
            if (primera) { yo.Respondidas++; yo.MsEscribir += ms; }
            QuienComprobarTodos();
            return true;
        }
        if (tipo == "emparejar")
        {
            if (etapa != "emparejar") return false;
            var votos = new Dictionary<string, int>();
            var autores = r.Orden.Where(o => o.Autor != id).ToDictionary(o => o.K, o => o.Autor);
            var usados = new HashSet<int>();
            if (m["votos"] is JsonObject vs)
                foreach (var (k, v) in vs)
                {
                    if (!autores.ContainsKey(k) || v == null || !int.TryParse(v.ToString(), out var quien)) continue;
                    if (quien == id || !autores.ContainsValue(quien) || !usados.Add(quien)) continue;
                    votos[k] = quien;
                }
            r.Votos[id] = votos;
            if (m["listo"]?.GetValue<bool>() == true) r.Listos.Add(id); else r.Listos.Remove(id);
            QuienComprobarTodos();
            return true;
        }
        return false;
    }

    static string Limpia(string? t, int largo = LargoRespuesta)
    {
        t = new string((t ?? "").Where(c => !char.IsControl(c)).ToArray());
        t = System.Text.RegularExpressions.Regex.Replace(t, @"\s+", " ").Trim();
        return t.Length > largo ? t[..largo].TrimEnd() : t;
    }

    object? VistaQuien(Jugador yo)
    {
        var r = ronda;
        if (r == null || etapa is not ("presenta" or "escribir" or "emparejar" or "desvelar")) return null;
        return etapa switch
        {
            "presenta" => new { num = r.Num, total = r.Total, pregunta = r.Texto },
            "escribir" => new
            {
                num = r.Num, total = r.Total, pregunta = r.Texto, juego = r.Juegan.Contains(yo.Id),
                mia = r.Respuestas.TryGetValue(yo.Id, out var mia) ? mia.Texto : null,
                hechos = r.Respuestas.Keys, juegan = r.Juegan,
            },
            "emparejar" => new
            {
                num = r.Num, total = r.Total, pregunta = r.Texto,
                mia = r.Respuestas.TryGetValue(yo.Id, out var mia2) ? mia2.Texto : null,
                respuestas = r.Orden.Where(o => o.Autor != yo.Id).Select(o => new { k = o.K, texto = r.Respuestas[o.Autor].Texto }),
                candidatos = r.Orden.Where(o => o.Autor != yo.Id).Select(o => o.Autor).OrderBy(x => x),
                misVotos = r.Votos.GetValueOrDefault(yo.Id) ?? new(),
                listos = r.Listos,
                // los que tienen algo que emparejar (para la lista de «ya está»)
                emparejan = sala.Where(j => j.Conectado && r.Orden.Any(o => o.Autor != j.Id)).Select(j => j.Id),
            },
            _ => new { num = r.Num, total = r.Total, pregunta = r.Texto, noCuenta = r.NoCuenta, paso = TDesvelarPaso, fin = TDesvelarFin, resultado = r.Resultado },
        };
    }
}
