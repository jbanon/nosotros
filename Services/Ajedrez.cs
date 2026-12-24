using System.Text.Json;
using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// Problemas de ajedrez en cinco niveles (mate en 1, en 2 y en 3, ganar material y combinaciones largas), y los conceptos de «Aprende» (Seed/ajedrez-aprende.json), de la base de datos pública de Lichess (CC0), en Seed/ajedrez.json.
/// «Jugadas»: la primera es del rival (la que deja la posición del problema) y después van, alternadas, las del que resuelve y las respuestas.
/// El tablero y las reglas viven en el navegador (js/ajedrez.js); aquí solo se sirven los datos y se apunta lo resuelto por cada uno.
/// </summary>
public class Ajedrez(IWebHostEnvironment env)
{
    public record Nivel(int Id, string Nombre, string Emoji, string Desc);
    public record Problema(string Id, int Nivel, int N, string Fen, string[] Jugadas, int Rating, string[] Temas, string Tipo, int Mates)
    {
        /// <summary>Quién resuelve: el contrario de quien mueve en la posición inicial (porque la primera jugada es del rival).</summary>
        public bool JuegaBlancas => Fen.Split(' ')[1] == "b";
        public bool EsMate => Tipo == "mate";
        public string Titulo => EsMate ? $"Mate en {Mates}" : "Gana material";
    }

    /// <summary>Un concepto de táctica o estrategia, con su posición de ejemplo. «Tema»: el de los problemas donde probarlo.</summary>
    public record Concepto(string Id, string Grupo, string Nombre, string Emoji, string Texto, string Fen, string[][] Flechas, string[] Casillas, string? Tema);
    record Conceptos_(List<Concepto> Conceptos);
    List<Concepto>? conceptos;
    public IReadOnlyList<Concepto> Conceptos => conceptos ??= CargarConceptos();
    List<Concepto> CargarConceptos()
    {
        try
        {
            var json = File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "ajedrez-aprende.json"));
            return JsonSerializer.Deserialize<Conceptos_>(json, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })?.Conceptos ?? [];
        }
        catch { return []; }
    }

    public const string Fuente = "Problemas de la base de datos pública de Lichess (dominio público, CC0).";
    List<Nivel>? niveles; List<Problema>? problemas;
    public IReadOnlyList<Nivel> Niveles { get { Cargar(); return niveles!; } }
    public IReadOnlyList<Problema> Problemas { get { Cargar(); return problemas!; } }
    public Problema? Buscar(string? id) => id == null ? null : Problemas.FirstOrDefault(p => p.Id == id);

    void Cargar()
    {
        if (problemas != null) return;
        try
        {
            var raiz = JsonNode.Parse(File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "ajedrez.json")))!;
            niveles = raiz["niveles"]!.AsArray().Select(n => new Nivel(n!["id"]!.GetValue<int>(), n["nombre"]!.GetValue<string>(), n["emoji"]!.GetValue<string>(), n["desc"]!.GetValue<string>())).ToList();
            problemas = raiz["problemas"]!.AsArray().Select(p => new Problema(p!["id"]!.GetValue<string>(), p["nivel"]!.GetValue<int>(), p["n"]!.GetValue<int>(), p["fen"]!.GetValue<string>(),
                p["jugadas"]!.AsArray().Select(j => j!.GetValue<string>()).ToArray(), p["rating"]!.GetValue<int>(), p["temas"]!.AsArray().Select(t => t!.GetValue<string>()).ToArray(),
                p["tipo"]?.GetValue<string>() ?? "mate", p["mates"]?.GetValue<int>() ?? p["nivel"]!.GetValue<int>())).ToList();
        }
        catch { niveles = new(); problemas = new(); }
    }

    /// <summary>Siguiente problema sin resolver (empezando por el que sigue a «despues»), o null si ya están todos.</summary>
    public Problema? Siguiente(ISet<string> resueltos, string? despues)
    {
        var l = Problemas.ToList(); var i = Math.Max(0, l.FindIndex(p => p.Id == despues) + 1);
        return l.Skip(i).Concat(l.Take(i)).FirstOrDefault(p => !resueltos.Contains(p.Id));
    }
}
