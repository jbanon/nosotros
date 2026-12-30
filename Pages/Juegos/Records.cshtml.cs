using System.Globalization;
using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Juegos;

/// <summary>Récords de la casa: clasificación de cada juego, marcadores de los duelos, medallero (🥇3 🥈2 🥉1, 👑2 por
/// ir ganando un duelo), Briskas de cada uno y curiosidades. Aquí también apuntan sus partidas los juegos del móvil.</summary>
public class RecordsModel(AppDb db, Marcas marcas, Briskas briskas, Cuescos cuescos) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public int YoId => Yo;

    public record Persona(int Id, string Nombre, string Color);
    public record Tarjeta(Persona P, int Puntos, int Oros, int Platas, int Bronces, int Coronas, int NBriskas,
        List<(string Nombre, string? Img)> Galeria, int Partidas, int Racha, int RachaMax, string? Favorito, int Tiradas, int Murdokus = 0, string? Slug = null);
    public record Curiosidad(string Emoji, string Titulo, string Dato, string? Detalle = null);
    public record Ultima(Persona P, string Emoji, string Texto, string Hace);

    public Dictionary<int, Persona> Gente { get; set; } = new();
    public List<Tarjeta> Tabla { get; set; } = new();
    public List<string> SinEstrenar { get; set; } = new();
    public Dictionary<string, List<Marcas.Fila>> Clasif { get; set; } = new();
    public Dictionary<string, List<Marcas.Cara>> Duelos { get; set; } = new();
    public List<Curiosidad> Curiosidades { get; set; } = new();
    public List<Ultima> Ultimas { get; set; } = new();
    public record FilaFiesta(Persona P, int Galas, int Ganadas, int Mejor);
    /// <summary>La Gran Fiesta de Briska: galas jugadas y ganadas por cada uno.</summary>
    public List<FilaFiesta> Fiestas { get; set; } = new();
    public int TotalGalas { get; set; }
    public int TotalBriskas => Briskas.Fundadoras.Length + Briskas.Todas.Length + Briskas.DelMundo.Count() + Briskas.Especiales.Count(b => Briskas.Visible(b, verPedorra));
    bool verPedorra;

    public static string Valor(string formato, int v) => formato switch
    {
        "nivel" => $"nivel {v}",
        "seg" => v < 60 ? $"{v} s" : v < 3600 ? $"{v / 60}:{v % 60:00}" : $"{v / 3600} h {v % 3600 / 60:00} min",
        "aciertos" => $"{v} aciertos",
        "conjuros" => v == 1 ? "1 conjuro" : $"{v} conjuros",
        "victorias" => v == 1 ? "1 victoria" : $"{v} victorias",
        _ => $"{v} pts",
    };

    static string Hace(string f)
    {
        if (!DateTime.TryParseExact(f, "yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var t)) return "";
        var d = Reloj.Ahora - t;
        if (d.TotalMinutes < 2) return "ahora mismo";
        if (d.TotalMinutes < 60) return $"hace {(int)d.TotalMinutes} min";
        if (d.TotalHours < 24 && t.Date == Reloj.Ahora.Date) return $"hace {(int)d.TotalHours} h";
        var dias = (Reloj.Hoy.DayNumber - DateOnly.FromDateTime(t).DayNumber);
        return dias <= 1 ? "ayer" : $"hace {dias} días";
    }

    public async Task OnGet()
    {
        ViewData["Tema"] = "navidad";
        var usuarios = await db.Usuarios.OrderBy(u => u.Id).Select(u => new { u.Id, u.Nombre, u.Rol }).ToListAsync();
        var invitados = usuarios.Where(u => u.Rol == Rol.Invitado).Select(u => u.Id).ToHashSet();
        var todos = usuarios.ToDictionary(u => u.Id, u => new Persona(u.Id, u.Nombre, Marcas.ColorDe(u.Rol)));
        var roles = usuarios.ToDictionary(u => u.Id, u => u.Rol);
        Clasif = await marcas.Clasificaciones(todos.Keys);
        Duelos = await marcas.Marcadores();
        var galas = Fiesta.LeerGalas((await db.Configs.FindAsync(Fiesta.ClaveGalas))?.Valor);
        TotalGalas = galas.Count;
        Fiestas = galas.SelectMany(g => g.Ranking.Select(r => (r.Id, r.Puntos, Gana: g.Ganadores.Contains(r.Id))))
            .Where(x => todos.ContainsKey(x.Id)).GroupBy(x => x.Id)
            .Select(g => new FilaFiesta(todos[g.Key], g.Count(), g.Count(x => x.Gana), g.Max(x => x.Puntos)))
            .OrderByDescending(f => f.Ganadas).ThenByDescending(f => f.Mejor).ToList();

        // Medallas y coronas
        var pts = todos.Keys.ToDictionary(k => k, _ => new int[4]);   // oro, plata, bronce, corona
        foreach (var l in Clasif.Values)
            for (int i = 0; i < Math.Min(3, l.Count); i++) pts[l[i].U][i]++;
        foreach (var c in Duelos.Values.SelectMany(x => x))
            if (c.VA != c.VB && pts.ContainsKey(c.A) && pts.ContainsKey(c.B)) pts[c.VA > c.VB ? c.A : c.B][3]++;

        // Partidas y juego favorito: lo jugado en cada juego por persona
        var jugadas = await marcas.Jugadas(todos.Keys, Clasif, Duelos);

        // Murdokus resueltos por cada uno (casos de la casa y del calendario de Raquel): Config «murdoku:{usuario}:…» con Resuelta
        var murdokus = await marcas.Murdokus();

        string NombreJuego(string k) => Marcas.Buscar(k)?.Nombre ?? Marcas.Duelos.FirstOrDefault(d => d.Id == k)?.Nombre ?? k;
        int tiradasCasa = 0, seisesCasa = 0;
        verPedorra = await cuescos.Puede(User);   // la BriskaPedorra es secreta como «¡Elsa, detrás!»
        foreach (var (u, p) in todos)
        {
            var fi = await marcas.FichaDe(u);
            var da = await marcas.DadosDe(u);
            var mias = await briskas.Desbloqueadas(u);
            var gal = Briskas.Fundadoras.Concat(Briskas.Todas.Concat(Briskas.Especiales).Concat(Briskas.DelMundo).Where(b => mias.Contains(b.Id) && Briskas.Visible(b, verPedorra)))
                .Select(b => briskas.De(b, Love.Services.Marrones.SlugDe(roles[u]))).Select(b => (b.Nombre, briskas.Imagen(b))).ToList();
            var n = jugadas[u].Values.Sum();
            tiradasCasa += da.T; seisesCasa += da.S;
            var mm = murdokus.GetValueOrDefault(u);
            if (n == 0 && mm == 0 && mias.All(Regalos.EsDeRegalo)) { if (!invitados.Contains(u)) SinEstrenar.Add(p.Nombre); continue; }
            Gente[u] = p;
            var fav = jugadas[u].Where(x => x.Value > 0).OrderByDescending(x => x.Value).Select(x => NombreJuego(x.Key)).FirstOrDefault();
            var m = pts[u];
            Tabla.Add(new Tarjeta(p, m[0] * 3 + m[1] * 2 + m[2] + m[3] * 2, m[0], m[1], m[2], m[3], gal.Count, gal, n,
                fi.Ult == Reloj.Hoy.ToString("yyyy-MM-dd") || fi.Ult == Reloj.Hoy.AddDays(-1).ToString("yyyy-MM-dd") ? fi.Racha : 0, fi.RachaMax, fav, da.T, mm, Love.Services.Marrones.SlugDe(roles[u])));
        }
        Tabla = Tabla.OrderByDescending(t => t.Puntos).ThenByDescending(t => t.Oros).ThenByDescending(t => t.NBriskas).ThenByDescending(t => t.Partidas).ToList();
        foreach (var (u, p) in todos) Gente.TryAdd(u, p);   // los duelos y noticias pueden nombrar a cualquiera

        // Curiosidades
        var total = Tabla.Sum(t => t.Partidas) - Duelos.Values.SelectMany(x => x).Sum(c => c.VA + c.VB + c.Empates);   // cada duelo cuenta una vez
        if (total > 0) Curiosidades.Add(new("🎮", "Partidas en casa", total.ToString("N0", CultureInfo.GetCultureInfo("es-ES")), "contando todos los juegos y duelos"));
        var racha = Tabla.Where(t => t.RachaMax > 1).OrderByDescending(t => t.RachaMax).FirstOrDefault();
        if (racha != null) Curiosidades.Add(new("🔥", "Racha más larga", $"{racha.RachaMax} días", $"{racha.P.Nombre}, jugando sin fallar un día"));
        var esDuelo = Marcas.Duelos.Select(d => d.Id).ToHashSet();
        var porJuego = jugadas.Values.SelectMany(x => x).GroupBy(x => x.Key)
            .Select(g => (k: g.Key, n: esDuelo.Contains(g.Key) ? g.Sum(x => x.Value) / 2 : g.Sum(x => x.Value))).OrderByDescending(x => x.n).FirstOrDefault();   // cada duelo, una vez
        if (porJuego.n > 0) Curiosidades.Add(new(Marcas.Buscar(porJuego.k)?.Emoji ?? Marcas.Duelos.FirstOrDefault(d => d.Id == porJuego.k)?.Emoji ?? "🎲", "El juego de la casa", NombreJuego(porJuego.k), $"{porJuego.n} partidas"));
        var rapida = new[] { "globos", "arkanoid", "comecocos", "cifras" }.SelectMany(k => Clasif[k].Take(1).Select(f => (k, f))).OrderBy(x => x.f.Valor).FirstOrDefault();
        if (rapida.f != null) Curiosidades.Add(new("⚡", "Lo más rápido", Valor("seg", rapida.f.Valor), $"{todos[rapida.f.U].Nombre} en {NombreJuego(rapida.k)}"));
        var renido = Duelos.SelectMany(kv => kv.Value.Select(c => (k: kv.Key, c))).Where(x => x.c.VA + x.c.VB >= 2 && Math.Abs(x.c.VA - x.c.VB) <= 1)
            .OrderBy(x => Math.Abs(x.c.VA - x.c.VB)).ThenByDescending(x => x.c.VA + x.c.VB).FirstOrDefault();
        if (renido.c != null) Curiosidades.Add(new("⚔️", "Duelo más reñido", $"{renido.c.VA} – {renido.c.VB}", $"{todos[renido.c.A].Nombre} y {todos[renido.c.B].Nombre} en {NombreJuego(renido.k)}"));
        var paliza = Duelos.SelectMany(kv => kv.Value.Select(c => (k: kv.Key, c))).Where(x => Math.Abs(x.c.VA - x.c.VB) >= 3)
            .OrderByDescending(x => Math.Abs(x.c.VA - x.c.VB)).FirstOrDefault();
        if (paliza.c != null)
        {
            var (g, pe) = paliza.c.VA > paliza.c.VB ? (paliza.c.A, paliza.c.B) : (paliza.c.B, paliza.c.A);
            Curiosidades.Add(new("😈", "La paliza", $"{Math.Max(paliza.c.VA, paliza.c.VB)} – {Math.Min(paliza.c.VA, paliza.c.VB)}", $"{todos[g].Nombre} a {todos[pe].Nombre} en {NombreJuego(paliza.k)}"));
        }
        if (tiradasCasa > 0) Curiosidades.Add(new("🎲", "Dados tirados", tiradasCasa.ToString(), seisesCasa == 0 ? "y ni una Briska nueva… todavía" : seisesCasa == 1 ? "una Briska nueva" : $"{seisesCasa} Briskas nuevas"));
        var detective = Tabla.Where(t => t.Murdokus > 0).OrderByDescending(t => t.Murdokus).FirstOrDefault();
        if (detective != null) Curiosidades.Add(new("🔍", "Detective de la casa", $"{detective.Murdokus} {(detective.Murdokus == 1 ? "caso" : "casos")}", $"{detective.P.Nombre} va a la cabeza resolviendo murdokus"));
        var colec = Tabla.Where(t => t.NBriskas > Briskas.Fundadoras.Length).OrderByDescending(t => t.NBriskas).FirstOrDefault();
        if (colec != null) Curiosidades.Add(new("🐾", "Coleccionista", $"{colec.NBriskas} de {TotalBriskas}", $"{colec.P.Nombre} va a la cabeza en Briskas"));

        // Últimos récords y Briskas nuevas
        foreach (var no in (await marcas.Noticias()).Where(n => !Marcas.DePaisCerrado(n.J)).DistinctBy(n => (n.U, n.J)).Take(8))   // la última de cada uno en cada juego
        {
            if (!todos.TryGetValue(no.U, out var p)) continue;
            if (no.J.StartsWith("briska:"))
            {
                if (Regalos.Lista.FirstOrDefault(r => r.Briska == no.J[7..]) is { } rg)   // una sola noticia para toda la casa
                {
                    Ultimas.Add(new(p, "🎁", rg.Noticia, Hace(no.F)));
                    continue;
                }
                var b = Briskas.Todas.Concat(Briskas.DelMundo).FirstOrDefault(x => x.Id == no.J[7..]);
                if (b != null) Ultimas.Add(new(p, "🐾", $"¡Briska nueva! {b.Nombre}", Hace(no.F)));
                continue;
            }
            var j = Marcas.Buscar(no.J); if (j == null) continue;
            Ultimas.Add(new(p, j.Emoji, $"Récord en {j.Nombre}: {Valor(j.Formato, no.V)}", Hace(no.F)));
        }
    }

    // ---------- Lo que mandan los juegos ----------
    public async Task<IActionResult> OnPostApuntar([FromBody] JsonObject m)
    {
        if (m == null) return BadRequest();
        string juego; int valor; bool exito;
        try
        {
            juego = m["juego"]?.GetValue<string>() ?? "";
            valor = (int)Math.Round(m["valor"]?.GetValue<double>() ?? 0);
            exito = m["exito"]?.GetValue<bool>() ?? false;
        }
        catch (Exception e) when (e is InvalidOperationException or FormatException) { return BadRequest(); }
        if (juego is "borron" or QueMarca.Id or Sopa.Id or CroquetasChina.Juego or CruzaJapon.Juego or SerpienteIndia.Juego or AlfombraArabia.Juego or LeneraRusia.Juego or DrakkarNoruega.Juego or TrineoLaponia.Juego or OlimpiadasGrecia.Juego or AzulejosMarruecos.Juego or AwaleSenegal.Juego or PinatasMexico.Juego or LlamaPeru.Juego or HieloAntartida.Juego or LemurMadagascar.Juego or SafariSudafrica.Juego or CarreraKenia.Juego or CachorrosLondres.Juego or SambaBrasil.Juego or CafeEtiopia.Juego or PinballCarretera.Juego or CangurosAustralia.Juego or RallyItalia.Juego or PiramideEgipto.Juego1 or PiramideEgipto.Juego2 or PiramideEgipto.Juego3 or Solitario.Juego1 or Solitario.Juego3 || juego.StartsWith("bumpy")) return BadRequest();   // los apunta el servidor (al acabar el capítulo o la pantalla)
        var (record, mejor, dado) = await marcas.Apuntar(Yo, juego, valor, exito);
        return new JsonResult(new { record, mejor, dado });
    }

    /// <summary>La tirada del día (la tarjeta de Juegos).</summary>
    public async Task<IActionResult> OnPostDelDia() => new JsonResult(new { dado = await marcas.TirarDelDia(Yo) });

    /// <summary>Ha jugado un rato a algo (lo avisa dado.js, gane o pierda): cuenta el día y enciende la tirada del día.</summary>
    public async Task<IActionResult> OnPostJugado()
    {
        await marcas.Actividad(Yo, pieza: false);
        return new JsonResult(new { ok = true });
    }

    public async Task<IActionResult> OnPostImportar([FromBody] JsonObject m)
    {
        if (m == null) return BadRequest();
        int N(JsonNode? n) { try { return (int)Math.Round(n?.GetValue<double>() ?? 0); } catch { return 0; } }
        var d = new Dictionary<string, (int, int, int)>
        {
            ["secuencia"] = (Math.Min(99, N(m["secuencia"])), 0, 0),
            ["bolas"] = (Math.Min(60, N(m["bolas"])), 0, 0),
            ["tablas"] = (Math.Min(300, N(m["tablas"])), 0, 0),
            ["cifras"] = (Math.Min(45, N(m["cifras"]?["mejorSeg"])), N(m["cifras"]?["jugadas"]), N(m["cifras"]?["exactas"])),
        };
        await marcas.Importar(Yo, d);
        return new NoContentResult();
    }
}
