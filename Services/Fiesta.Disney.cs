using System.Text.Json;
using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// Preguntas Disney con 4 opciones (más puntos cuanto antes: 100-200) y la gran final «Todo o nada»: antes de la
/// última pregunta cada uno apuesta hasta la mitad de sus puntos (mínimo 100); si acierta los gana y si falla los pierde.
/// Preguntas en Seed/fiesta-disney.json (la primera opción es la buena; aquí se barajan).
/// </summary>
public sealed partial class Fiesta
{
    const int TDisneyIntro = 6000, TDisney = 15_000, TDisneySol = 5500;
    const int TFinalIntro = 7500, TFinalApuesta = 20_000, TFinal = 20_000, TFinalSol = 9000;
    const int PDisneyMin = 100, PDisneyMax = 200, ApuestaMinima = 100;

    record PreguntaDisney(int Id, string Texto, string[] Opciones, int Dif);

    /// <summary>Una pregunta en juego: las opciones ya barajadas y cuál es la buena.</summary>
    class EnJuego
    {
        public required PreguntaDisney P;
        public required string[] Opciones;
        public required int Correcta;
        public long Inicio;
        public Dictionary<int, (int Op, long Ms)> Respuestas = new();
        public Dictionary<int, int> Puntos = new();
    }

    class Disney { public List<EnJuego> Preguntas = new(); public int I; }
    class Final { public required EnJuego Pregunta; public Dictionary<int, int> Apuestas = new(); public object? Resultado; }

    Disney? disney;
    Final? final;
    List<PreguntaDisney>? preguntasDisney;

    void NuevaGalaDisney() { disney = null; final = null; }

    List<PreguntaDisney> PreguntasDisney()
    {
        if (preguntasDisney != null) return preguntasDisney;
        try
        {
            using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(seed, "fiesta-disney.json")));
            preguntasDisney = doc.RootElement.EnumerateArray().Select(e => new PreguntaDisney(
                e.GetProperty("id").GetInt32(), e.GetProperty("p").GetString()!,
                e.GetProperty("o").EnumerateArray().Select(o => o.GetString()!).ToArray(),
                e.TryGetProperty("d", out var d) ? d.GetInt32() : 1)).Where(p => p.Opciones.Length == 4).ToList();
        }
        catch (Exception e) { log.LogError(e, "Fiesta: no se pudieron leer las preguntas Disney"); preguntasDisney = [new(0, "¿Cómo se llama el muñeco de nieve de Frozen?", ["Olaf", "Sven", "Kristoff", "Hans"], 1)]; }
        return preguntasDisney;
    }

    EnJuego Barajar(PreguntaDisney p)
    {
        var orden = Enumerable.Range(0, 4).OrderBy(_ => Random.Shared.Next()).ToArray();
        return new EnJuego { P = p, Opciones = orden.Select(i => p.Opciones[i]).ToArray(), Correcta = Array.IndexOf(orden, 0) };
    }

    void EmpezarDisney()
    {
        var todas = PreguntasDisney();
        var n = duracion == "expres" ? 4 : 6;
        // las fáciles y medias para la ronda; las difíciles se guardan para la final
        var ids = ElegirSinRepetir("disney", todas.Select(p => p.Id).ToList(), n, id => todas.First(p => p.Id == id).Dif <= 2);
        disney = new Disney { Preguntas = ids.Select(id => Barajar(todas.First(p => p.Id == id))).OrderBy(x => x.P.Dif).ToList() };
        cartel = "Disney";
        Etapa("disney-intro", TDisneyIntro);
    }

    void EmpezarFinal()
    {
        var todas = PreguntasDisney();
        var id = ElegirSinRepetir("disney", todas.Select(p => p.Id).ToList(), 1, i => todas.First(p => p.Id == i).Dif >= 2).FirstOrDefault();
        final = new Final { Pregunta = Barajar(todas.FirstOrDefault(p => p.Id == id) ?? todas[0]) };
        Etapa("final-intro", TFinalIntro);
    }

    int MaxApuesta(Jugador j) => Math.Max(ApuestaMinima, j.Puntos / 2);

    void AvanzarDisney()
    {
        switch (etapa)
        {
            case "disney-intro": SiguienteDisney(); break;
            case "disney": CorregirDisney(); break;
            case "disney-sol":
                disney!.I++;
                if (disney.I < disney.Preguntas.Count) SiguienteDisney(); else FinPrueba();
                break;
            case "final-intro": Etapa("final-apuesta", TFinalApuesta); break;
            case "final-apuesta":
                final!.Pregunta.Inicio = Ahora;
                Etapa("final", TFinal);
                break;
            case "final": CorregirFinal(); break;
            case "final-sol": FinPrueba(); break;
        }
    }

    void SiguienteDisney()
    {
        var d = disney!;
        cartel = $"Disney {d.I + 1}/{d.Preguntas.Count}";
        d.Preguntas[d.I].Inicio = Ahora;
        Etapa("disney", TDisney);
    }

    /// <summary>100-200 puntos si aciertas: cuanto antes, más (redondeado a 10).</summary>
    static int PuntosDisney(long ms) => (int)Math.Round((PDisneyMin + (PDisneyMax - PDisneyMin) * Math.Clamp(1 - ms / (double)TDisney, 0, 1)) / 10) * 10;

    void CorregirDisney()
    {
        var q = disney!.Preguntas[disney.I];
        foreach (var (id, (op, ms)) in q.Respuestas)
        {
            if (op != q.Correcta) { q.Puntos[id] = 0; continue; }
            var p = PuntosDisney(ms);
            q.Puntos[id] = p; Sumar(id, p);
            if (J(id) is { } j) j.Disney++;
        }
        Etapa("disney-sol", TDisneySol);
    }

    void CorregirFinal()
    {
        var f = final!; var q = f.Pregunta;
        var res = new List<object>();
        foreach (var j in sala)
        {
            var ap = f.Apuestas.GetValueOrDefault(j.Id);
            int? op = q.Respuestas.TryGetValue(j.Id, out var r) ? r.Op : null;
            var bien = op == q.Correcta;
            var antes = j.Puntos;
            if (bien) { j.Puntos += ap; j.Disney++; } else j.Puntos = Math.Max(0, j.Puntos - ap);
            res.Add(new { id = j.Id, apuesta = ap, op, bien, delta = j.Puntos - antes, puntos = j.Puntos });
        }
        f.Resultado = res;
        Etapa("final-sol", TFinalSol);
    }

    void DisneyComprobarTodos()
    {
        var conectados = Conectados.Select(j => j.Id).ToList();
        if (etapa == "disney" && disney != null) AcortarSiTodos(conectados.All(disney.Preguntas[disney.I].Respuestas.ContainsKey), 900);
        else if (etapa == "final" && final != null) AcortarSiTodos(conectados.All(final.Pregunta.Respuestas.ContainsKey), 900);
        else if (etapa == "final-apuesta" && final != null) AcortarSiTodos(conectados.All(final.Apuestas.ContainsKey), 900);
    }

    bool RecibirDisney(Jugador yo, string tipo, JsonObject m)
    {
        if (tipo == "disney")
        {
            var q = etapa == "disney" ? disney?.Preguntas[disney.I] : etapa == "final" ? final?.Pregunta : null;
            if (q == null || q.Respuestas.ContainsKey(yo.Id)) return false;   // la primera respuesta es la que vale
            var op = m["op"]?.GetValue<int>() ?? -1;
            if (op < 0 || op > 3) return false;
            q.Respuestas[yo.Id] = (op, Math.Max(0, Ahora - q.Inicio));
            DisneyComprobarTodos();
            return true;
        }
        if (tipo == "apuesta-final")
        {
            if (etapa != "final-apuesta" || final == null) return false;
            var v = m["valor"]?.GetValue<int>() ?? 0;
            final.Apuestas[yo.Id] = Math.Clamp(v, 0, MaxApuesta(yo));
            DisneyComprobarTodos();
            return true;
        }
        return false;
    }

    object? VistaDisney(Jugador yo)
    {
        switch (etapa)
        {
            case "disney-intro": return new { intro = true, total = disney?.Preguntas.Count ?? 0 };
            case "disney" or "disney-sol":
            {
                var d = disney!; var q = d.Preguntas[d.I]; var sol = etapa == "disney-sol";
                return new
                {
                    num = d.I + 1, total = d.Preguntas.Count, pregunta = q.P.Texto, opciones = q.Opciones, inicio = q.Inicio, ms = TDisney,
                    mia = q.Respuestas.TryGetValue(yo.Id, out var r) ? r.Op : (int?)null,
                    respondidos = q.Respuestas.Keys,
                    correcta = sol ? q.Correcta : (int?)null,
                    respuestas = sol ? q.Respuestas.ToDictionary(kv => kv.Key.ToString(), kv => new { op = kv.Value.Op, pts = q.Puntos.GetValueOrDefault(kv.Key) }) : null,
                };
            }
            case "final-intro": return new { final = true, intro = true };
            case "final-apuesta":
                return new { final = true, apuesta = true, maximo = MaxApuesta(yo), minimo = 0, mia = final!.Apuestas.TryGetValue(yo.Id, out var a) ? a : (int?)null, apostados = final.Apuestas.Keys };
            case "final" or "final-sol":
            {
                var f = final!; var q = f.Pregunta; var sol = etapa == "final-sol";
                return new
                {
                    final = true, pregunta = q.P.Texto, opciones = q.Opciones, inicio = q.Inicio, ms = TFinal,
                    mia = q.Respuestas.TryGetValue(yo.Id, out var r) ? r.Op : (int?)null,
                    miApuesta = f.Apuestas.GetValueOrDefault(yo.Id),
                    respondidos = q.Respuestas.Keys,
                    correcta = sol ? q.Correcta : (int?)null,
                    resultado = sol ? f.Resultado : null,
                };
            }
        }
        return null;
    }
}
