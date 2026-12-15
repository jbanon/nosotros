using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>Calendario de adviento: casillas por año, apertura por fecha y lógica de los pasatiempos.</summary>
public class AdvientoService(AppDb db)
{
    static readonly JsonSerializerOptions JsonOpc = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    /// <summary>Año del calendario vigente: en enero sigue siendo el de diciembre pasado.</summary>
    public static int AnioDe(DateOnly hoy) => hoy.Month == 1 ? hoy.Year - 1 : hoy.Year;

    /// <summary>Entre el 1 de diciembre y el 6 de enero el calendario está "en temporada".</summary>
    public static bool EnTemporada(DateOnly hoy) => hoy.Month == 12 || (hoy.Month == 1 && hoy.Day <= 6);

    public static DateOnly FechaDe(AdvientoCasilla c) => new(c.Anio, 12, c.Dia);
    public static bool Abierta(AdvientoCasilla c, DateOnly hoy) => hoy >= FechaDe(c);

    public Task<List<AdvientoCasilla>> Casillas(int anio) => db.Adviento.Where(c => c.Anio == anio).OrderBy(c => c.Dia).ToListAsync();
    public Task<AdvientoCasilla?> Casilla(int anio, int dia) => db.Adviento.FirstOrDefaultAsync(c => c.Anio == anio && c.Dia == dia);

    /// <summary>Orden fijo pero "desordenado" en que se pintan las casillas, como en un calendario de verdad.</summary>
    public static readonly int[] OrdenVisual = [7, 19, 3, 12, 1, 16, 9, 21, 5, 14, 10, 2, 23, 8, 18, 4, 13, 20, 6, 11, 22, 15, 17, 24];

    public static readonly string[] MensajesCerrada =
    [
        "Paciencia, Amor, que te conozco 😏",
        "Todavía no. Briska vigila esta casilla 🐾",
        "Esta casilla está en la parra, como Naia 🎸",
        "Ni Elsa corriendo como un gamo llega antes 🏃‍♀️",
        "Las clones dicen que aún no toca 💃💃",
        "Aroa la está achuchando para que se abra antes, pero no 🧸",
        "Marcos dice que él la abriría ya. Marcos se equivoca 🏀",
        "Casi, casi… pero no. Vuelve ese día ♥",
    ];

    // ---------- Normalización y criptofrase (lógica compartida en Criptofrase) ----------
    public static string Normalizar(string s) => Criptofrase.Normalizar(s);
    public static bool Coincide(string? a, string? b) => Criptofrase.Coincide(a, b);
    static int Semilla(AdvientoCasilla c) => c.Anio * 1000 + c.Dia * 7 + 13;
    static string Frase(AdvientoCasilla c) => Json(c)["frase"]?.GetValue<string>() ?? "";

    public object VistaCripto(AdvientoCasilla c) => Criptofrase.Vista(Frase(c), Semilla(c), Json(c)["pista"]?.GetValue<string>());
    public bool ComprobarCripto(AdvientoCasilla c, Dictionary<string, string> asignacion) => Criptofrase.Comprobar(Frase(c), Semilla(c), asignacion);
    public object? PistaCripto(AdvientoCasilla c, Dictionary<string, string> asignacion) => Criptofrase.Pista(Frase(c), Semilla(c), asignacion);
    public string SolucionCripto(AdvientoCasilla c) => Frase(c);

    // ---------- Crucigrama ----------
    record Palabra(string Texto, string Dir, int Fila, int Col, string Pista);

    static List<Palabra> Palabras(AdvientoCasilla c) =>
        (Json(c)["palabras"] as JsonArray ?? new JsonArray()).Select(p => new Palabra(
            Normalizar(p!["palabra"]!.GetValue<string>()), p["dir"]!.GetValue<string>().ToUpperInvariant(),
            p["fila"]!.GetValue<int>(), p["col"]!.GetValue<int>(), p["pista"]?.GetValue<string>() ?? "")).ToList();

    /// <summary>Rejilla de solución: letra por celda.</summary>
    static Dictionary<(int f, int c), char> Rejilla(List<Palabra> ps)
    {
        var g = new Dictionary<(int, int), char>();
        foreach (var p in ps)
            for (int i = 0; i < p.Texto.Length; i++)
                g[p.Dir == "V" ? (p.Fila + i, p.Col) : (p.Fila, p.Col + i)] = p.Texto[i];
        return g;
    }

    public object VistaCruci(AdvientoCasilla c)
    {
        var ps = Palabras(c);
        var g = Rejilla(ps);
        int filas = g.Keys.Max(k => k.f) + 1, cols = g.Keys.Max(k => k.c) + 1;
        // numeración por orden de lectura de los inicios
        var inicios = ps.Select(p => (p.Fila, p.Col)).Distinct().OrderBy(x => x.Fila).ThenBy(x => x.Col).Select((x, i) => (x, n: i + 1)).ToDictionary(x => x.x, x => x.n);
        var celdas = Enumerable.Range(0, filas).Select(f => Enumerable.Range(0, cols).Select(col =>
            g.ContainsKey((f, col)) ? (object)new { num = inicios.TryGetValue((f, col), out var n) ? n : (int?)null } : null!).ToArray()).ToArray();
        var definiciones = ps.Select(p => new { num = inicios[(p.Fila, p.Col)], dir = p.Dir, fila = p.Fila, col = p.Col, largo = p.Texto.Length, pista = p.Pista })
            .OrderBy(d => d.dir).ThenBy(d => d.num).ToArray();
        var letra = Json(c)["letra"];
        return new { filas, cols, celdas, definiciones, sombreada = letra == null ? null : new { fila = letra["fila"]!.GetValue<int>(), col = letra["col"]!.GetValue<int>() } };
    }

    /// <summary>Comprueba el contenido: dict "f,c" → letra.</summary>
    public bool ComprobarCruci(AdvientoCasilla c, Dictionary<string, string> celdas)
    {
        var g = Rejilla(Palabras(c));
        foreach (var (k, v) in g)
            if (!celdas.TryGetValue($"{k.f},{k.c}", out var l) || Normalizar(l) != v.ToString()) return false;
        return true;
    }

    public object? PistaCruci(AdvientoCasilla c, Dictionary<string, string> celdas)
    {
        var g = Rejilla(Palabras(c));
        var rnd = new Random();
        var mal = g.Where(kv => !celdas.TryGetValue($"{kv.Key.f},{kv.Key.c}", out var l) || Normalizar(l) != kv.Value.ToString()).ToList();
        if (mal.Count == 0) return null;
        var e = mal[rnd.Next(mal.Count)];
        return new { fila = e.Key.f, col = e.Key.c, letra = e.Value.ToString() };
    }

    public object SolucionCruci(AdvientoCasilla c) => Rejilla(Palabras(c)).Select(kv => new { fila = kv.Key.f, col = kv.Key.c, letra = kv.Value.ToString() }).ToArray();

    // ---------- Murdoku ----------
    public object VistaMurdoku(AdvientoCasilla c)
    {
        var j = Json(c);
        return new
        {
            caso = j["caso"]?.GetValue<string>(),
            categorias = j["categorias"],
            pistas = j["pistas"],
            remate = j["remate"]?.GetValue<string>(),
        };
    }

    /// <summary>La acusación: índice elegido en cada categoría.</summary>
    public bool ComprobarMurdoku(AdvientoCasilla c, int[] eleccion)
    {
        var sol = (Json(c)["solucion"] as JsonArray)?.Select(x => x!.GetValue<int>()).ToArray() ?? [];
        return sol.Length == eleccion.Length && sol.Zip(eleccion).All(x => x.First == x.Second);
    }

    public object? PistaMurdoku(AdvientoCasilla c, int[] eleccion)
    {
        var j = Json(c);
        var sol = (j["solucion"] as JsonArray)?.Select(x => x!.GetValue<int>()).ToArray() ?? [];
        var cats = j["categorias"] as JsonArray ?? new JsonArray();
        for (int i = 0; i < sol.Length; i++)
            if (i >= eleccion.Length || eleccion[i] != sol[i])
                return new { categoria = i, indice = sol[i], texto = $"{cats[i]!["nombre"]}: {cats[i]!["items"]![sol[i]]}" };
        return null;
    }

    public string ExplicacionMurdoku(AdvientoCasilla c) => Json(c)["explicacion"]?.GetValue<string>() ?? "";

    // ---------- Foto ----------
    public bool ComprobarFoto(AdvientoCasilla c, string respuesta) => Coincide(c.Respuesta, respuesta);
    public object? PistaFoto(AdvientoCasilla c)
    {
        var r = Criptofrase.SoloLetras(c.Respuesta);
        return r.Length == 0 ? null : new { texto = $"Empieza por {r[0]} y tiene {r.Length} letras" };
    }

    // ---------- Globos ----------
    public const string FraseGlobosDefecto = "Eres el amor de mi vida, no puedo vivir sin ti";
    public static string FraseGlobos(AdvientoCasilla c) => Json(c)["frase"]?.GetValue<string>() is { Length: > 0 } f ? f : FraseGlobosDefecto;
    public bool ComprobarGlobos(AdvientoCasilla c, string respuesta) => Coincide(FraseGlobos(c), respuesta);

    // ---------- Arkanoid (misma mecánica de frase que los globos) ----------
    public const string FraseArkanoidDefecto = "Quien fuera tu ombligo para estar a la sombra de tus tetas";
    public static string FraseArkanoid(AdvientoCasilla c) => Json(c)["frase"]?.GetValue<string>() is { Length: > 0 } f ? f : FraseArkanoidDefecto;
    public bool ComprobarArkanoid(AdvientoCasilla c, string respuesta) => Coincide(FraseArkanoid(c), respuesta);

    // ---------- Comecocos (misma mecánica de frase) ----------
    public const string FraseComecocosDefecto = "Contigo hasta hacer la compra parece una cita. Te quiero";
    public static string FraseComecocos(AdvientoCasilla c) => Json(c)["frase"]?.GetValue<string>() is { Length: > 0 } f ? f : FraseComecocosDefecto;
    public bool ComprobarComecocos(AdvientoCasilla c, string respuesta) => Coincide(FraseComecocos(c), respuesta);

    // ---------- Frase final ----------
    /// <summary>Palabras de la frase final con sus letras: las ganadas en su sitio y huecos en las demás.</summary>
    public static List<List<(string? letra, int dia)>> FraseFinal(string frase, List<AdvientoCasilla> casillas)
    {
        var conLetra = casillas.Where(c => c.DaLetra).OrderBy(c => c.Dia).ToList();
        var res = new List<List<(string?, int)>>();
        int i = 0;
        foreach (var palabra in frase.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var p = new List<(string?, int)>();
            foreach (var ch in palabra.Where(char.IsLetter))
            {
                var cas = i < conLetra.Count ? conLetra[i] : null;
                p.Add((cas != null && cas.Resuelta ? cas.Letra!.ToUpperInvariant() : null, cas?.Dia ?? 0));
                i++;
            }
            res.Add(p);
        }
        return res;
    }

    // ---------- Bolas de Navidad: Datos {"meta": N} = superar N niveles da la letra ----------
    public const int MetaBolasDefecto = 5;
    public static int MetaBolas(AdvientoCasilla c) => Json(c)["meta"] is JsonValue v && v.TryGetValue<int>(out var n) && n > 0 ? n : MetaBolasDefecto;
    public bool ComprobarBolas(AdvientoCasilla c, string respuesta) => int.TryParse(respuesta, out var n) && n >= MetaBolas(c);

    // ---------- Vale con juego de secuencia: Datos {"secuencia": N} = batir el récord N veces; Estado {"record","batidos"} ----------
    public static int MetaSecuencia(AdvientoCasilla c) => c.Tipo == TipoCasilla.Vale && Json(c)["secuencia"] is JsonValue v && v.TryGetValue<int>(out var n) ? n : 0;
    public static (int Record, int Batidos) ProgresoSecuencia(AdvientoCasilla c)
    {
        try
        {
            var e = JsonNode.Parse(string.IsNullOrWhiteSpace(c.Estado) ? "{}" : c.Estado);
            return (e?["record"]?.GetValue<int>() ?? 0, e?["batidos"]?.GetValue<int>() ?? 0);
        }
        catch { return (0, 0); }
    }
    // ---------- Vale con «Los mil besitos» (día 15): Datos {"besos": 1000}; Estado {"ganado": true} ----------
    public static int MetaBesos(AdvientoCasilla c) => c.Tipo == TipoCasilla.Vale && Json(c)["besos"] is JsonValue v && v.TryGetValue<int>(out var n) ? n : 0;
    static bool BesosGanados(AdvientoCasilla c)
    {
        try { return JsonNode.Parse(string.IsNullOrWhiteSpace(c.Estado) ? "{}" : c.Estado)?["ganado"]?.GetValue<bool>() ?? false; }
        catch { return false; }
    }
    public static void GanarBesos(AdvientoCasilla c) => c.Estado = Serializar(new { ganado = true });

    /// <summary>Vale ya ganado (o sin juego).</summary>
    public static bool ValeGanado(AdvientoCasilla c) { if (MetaBesos(c) > 0) return c.CanjeadoEl != null || BesosGanados(c); var m = MetaSecuencia(c); return m == 0 || ProgresoSecuencia(c).Batidos >= m; }
    /// <summary>Apunta una partida: si supera el récord, cuenta como récord batido. Devuelve el progreso.</summary>
    public static (int Record, int Batidos) ApuntarSecuencia(AdvientoCasilla c, int nivel)
    {
        var (r, b) = ProgresoSecuencia(c);
        if (nivel > r && nivel <= 99) { r = nivel; b++; c.Estado = Serializar(new { record = r, batidos = b }); }
        return (r, b);
    }

    // ---------- Vales que no se olvidan: Datos {"recordar": true} (Javier, 2026-12-15; de momento, el 15) ----------
    // Ganado y sin canjear: a Raquel le sale a pantalla completa la primera vez que entra cada día, hasta que lo canjea o pide
    // que se lo recuerden mañana (Config["vale:recordar:{id}"] = el día en que lo pospuso).
    public static bool Recordar(AdvientoCasilla c) => c.Tipo == TipoCasilla.Vale && Json(c)["recordar"] is JsonValue v && v.TryGetValue<bool>(out var b) && b;
    static string ClaveRecordar(AdvientoCasilla c) => $"vale:recordar:{c.Id}";

    /// <summary>El primer vale ganado, sin canjear y con «recordar» que hoy aún no ha pospuesto, o null.</summary>
    public async Task<AdvientoCasilla?> ValePorRecordar(DateOnly hoy)
    {
        var anio = AnioDe(hoy);
        var l = await db.Adviento.AsNoTracking().Where(x => x.Anio == anio && x.Tipo == TipoCasilla.Vale && x.CanjeadoEl == null && x.Datos.Contains("recordar")).OrderBy(x => x.Dia).ToListAsync();
        foreach (var c in l.Where(c => Recordar(c) && ValeGanado(c)))
            if ((await db.Configs.AsNoTracking().FirstOrDefaultAsync(x => x.Clave == ClaveRecordar(c)))?.Valor != hoy.ToString("yyyy-MM-dd")) return c;
        return null;
    }

    /// <summary>«Todavía no, recuérdamelo»: hasta mañana.</summary>
    public async Task Posponer(AdvientoCasilla c, DateOnly hoy)
    {
        var k = ClaveRecordar(c);
        var x = await db.Configs.FindAsync(k);
        if (x == null) db.Configs.Add(new Config { Clave = k, Valor = hoy.ToString("yyyy-MM-dd") }); else x.Valor = hoy.ToString("yyyy-MM-dd");
        await db.SaveChangesAsync();
    }

    public static JsonNode Json(AdvientoCasilla c)
    {
        try { return JsonNode.Parse(string.IsNullOrWhiteSpace(c.Datos) ? "{}" : c.Datos) ?? new JsonObject(); }
        catch { return new JsonObject(); }
    }

    public static string Serializar(object o) => JsonSerializer.Serialize(o, JsonOpc);
}
