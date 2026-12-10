using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// «🧠 ¿Te acuerdas…?» (Javier, 2026-12-10): antes de los marrones de una temporada nueva, 5 preguntas al azar de todo lo
/// ya hecho, sacadas del propio contenido: qué carta le cae a un mensaje del grupo, verdad/trola/depende de una ráfaga,
/// carta ↔ descripción y quién dijo una frase de la escena. Hay que acertar 4; si no, otra ronda sin castigo.
/// </summary>
public static class MarronesRepaso
{
    public const int Preguntas = 5, Minimo = 4;

    public record Opcion(string Id, string T);
    public record Pregunta(string Tipo, string Texto, string? Cita, List<Opcion> Opciones, string Ok, string? Por);

    static readonly string[] Nombres = ["javi", "raquel", "naia", "marcos", "elsa", "miranda", "aroa", "briska"];
    static string Nombre(string q) => q == "briska" ? "Briska" : Marrones.Gente.FirstOrDefault(g => g.Slug == q)?.Nombre ?? q;
    static string S(JsonNode? o, string k) => o?[k]?.GetValue<string>() ?? "";

    /// <summary>Cinco preguntas de los marrones dados (los ya hechos), lo más variadas posible.</summary>
    public static List<Pregunta> Generar(MarronesContenido c, IEnumerable<MarronesContenido.Marron> hechos, Random rng)
    {
        var lista = hechos.ToList();
        var cartas = lista.SelectMany(m => m.Cartas).Where(c.Cartas.ContainsKey).Select(k => c.Cartas[k]).ToList();
        if (cartas.Count < 4) cartas = c.Cartas.Values.Where(x => x.Temporada == 1).ToList();
        var pools = new Dictionary<string, List<Func<Pregunta?>>> { ["grupo"] = [], ["rafaga"] = [], ["carta"] = [], ["desc"] = [], ["quien"] = [] };

        List<MarronesContenido.Carta> Otras(string sin, int n) => cartas.Where(x => x.Id != sin).OrderBy(_ => rng.Next()).Take(n).ToList();
        List<Opcion> Mezcla(IEnumerable<Opcion> o) => o.OrderBy(_ => rng.Next()).ToList();

        foreach (var m in lista)
        {
            foreach (var p in (m.Json["pasos"] as JsonArray ?? []).OfType<JsonObject>())
            {
                var tipo = S(p, "tipo");
                if (tipo == "grupo")
                    foreach (var msg in (p["mensajes"] as JsonArray ?? []).OfType<JsonObject>())
                    {
                        var ok = S(msg, "ok");
                        if (ok != "legal" && !c.Cartas.ContainsKey(ok)) continue;
                        var q = S(msg, "q"); var t = S(msg, "t"); var por = S(msg, "por");
                        pools["grupo"].Add(() =>
                        {
                            var ops = Otras(ok, ok == "legal" ? 3 : 2).Select(x => new Opcion(x.Id, $"{x.Emo} {x.Nom}")).ToList();
                            if (ok != "legal") ops.Add(new(ok, $"{c.Cartas[ok].Emo} {c.Cartas[ok].Nom}"));
                            ops.Add(new("legal", "✅ Era legal"));
                            return new("grupo", $"¿Te acuerdas de cuando {Nombre(q)} soltó esto en el grupo? ¿Qué carta le cae?", t, Mezcla(ops), ok, por);
                        });
                    }
                else if (tipo == "rafaga")
                    foreach (var f in (p["frases"] as JsonArray ?? []).OfType<JsonObject>())
                    {
                        var ok = S(f, "ok"); var t = S(f, "t"); var por = S(f, "por");
                        if (ok is not ("verdad" or "trola" or "depende")) continue;
                        pools["rafaga"].Add(() => new("rafaga", $"Una de «{m.Titulo}»: ¿verdad, trola o depende?", t,
                            [new("verdad", "✅ Verdad"), new("trola", "🤥 Trola"), new("depende", "🤔 Depende")], ok, por));
                    }
                else if (tipo == "pillar")
                {
                    var lineas = (p["lineas"] as JsonArray ?? []).OfType<JsonObject>().Where(l => l["q"] != null && S(l, "t").Length >= 25).ToList();
                    var enEscena = lineas.Select(l => S(l, "q")).Distinct().ToList();
                    foreach (var l in lineas.Where(l => l["carta"] != null))
                    {
                        var q = S(l, "q"); var t = S(l, "t");
                        pools["quien"].Add(() =>
                        {
                            var otros = enEscena.Where(x => x != q).OrderBy(_ => rng.Next())
                                .Concat(Nombres.Where(x => x != q && !enEscena.Contains(x)).OrderBy(_ => rng.Next())).Take(3);
                            return new("quien", $"En «{m.Titulo}», ¿quién dijo esto?", t,
                                Mezcla(otros.Append(q).Select(x => new Opcion(x, Nombre(x)))), q, null);
                        });
                    }
                }
            }
        }
        foreach (var k in cartas)
        {
            pools["carta"].Add(() => new("carta", "Hay una carta que dice esto. ¿Cuál es?", k.Txt,
                Mezcla(Otras(k.Id, 3).Append(k).Select(x => new Opcion(x.Id, $"{x.Emo} {x.Nom}"))), k.Id, null));
            pools["desc"].Add(() => new("desc", $"¿Qué decía la carta {k.Emo} «{k.Nom}»?", null,
                Mezcla(Otras(k.Id, 2).Append(k).Select(x => new Opcion(x.Id, x.Txt))), k.Id, null));
        }

        // Tipos variados: se reparten por turnos entre los que tienen preguntas, empezando por uno al azar
        var tipos = pools.Where(kv => kv.Value.Count > 0).Select(kv => kv.Key).OrderBy(_ => rng.Next()).ToList();
        var salida = new List<Pregunta>();
        var usadas = new HashSet<string>();
        for (var i = 0; salida.Count < Preguntas && i < 60 && tipos.Count > 0; i++)
        {
            var pool = pools[tipos[i % tipos.Count]];
            if (pool.Count == 0) continue;
            var idx = rng.Next(pool.Count);
            var pr = pool[idx]();
            pool.RemoveAt(idx);
            if (pr == null || !usadas.Add((pr.Cita ?? pr.Texto) + pr.Ok)) continue;
            salida.Add(pr);
        }
        return salida;
    }
}
