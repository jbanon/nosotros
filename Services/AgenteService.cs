using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Agente de la casa: lanza <c>claude -p</c> en segundo plano para crear fichas de películas y recetas
/// (a partir de un nombre o de una foto), con rondas de cambios pedidas por el usuario.
/// Cola en memoria; las tareas pendientes se retoman al arrancar.
/// </summary>
public class AgenteService(IServiceScopeFactory scopes, IConfiguration cfg, FileStorage files, IHttpClientFactory http, ILogger<AgenteService> log) : BackgroundService
{
    readonly Channel<int> cola = Channel.CreateUnbounded<int>();
    static readonly JsonSerializerOptions JsonOpc = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase, WriteIndented = false };

    public string? RutaClaude { get; } = BuscarClaude(cfg["Agente:Claude"]);
    public bool Disponible => RutaClaude != null;
    public string Modelo => cfg["Agente:Modelo"] ?? "sonnet";
    public string Esfuerzo => cfg["Agente:Esfuerzo"] ?? "medium";
    int MaxTurnos => int.TryParse(cfg["Agente:MaxTurnos"], out var n) ? n : 10;
    int TimeoutSeg => int.TryParse(cfg["Agente:TimeoutSegundos"], out var n) ? n : 240;

    static string? BuscarClaude(string? configurado)
    {
        if (!string.IsNullOrWhiteSpace(configurado)) return File.Exists(configurado) ? configurado : null;
        var home = Environment.GetEnvironmentVariable("HOME") ?? "";
        var candidatos = new List<string> { Path.Combine(home, ".local/bin/claude"), "/usr/local/bin/claude", "/usr/bin/claude", "/opt/love/bin/claude" };
        foreach (var dir in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(':', StringSplitOptions.RemoveEmptyEntries))
            candidatos.Add(Path.Combine(dir, "claude"));
        return candidatos.FirstOrDefault(File.Exists);
    }

    // ---------- API para las páginas ----------
    public async Task<TareaAgente> Encolar(AppDb db, TareaAgente t)
    {
        db.TareasAgente.Add(t);
        await db.SaveChangesAsync();
        cola.Writer.TryWrite(t.Id);
        return t;
    }

    /// <summary>Nueva ronda: el usuario pide un cambio sobre la propuesta actual.</summary>
    public async Task Cambiar(AppDb db, TareaAgente t, string texto)
    {
        var h = Historial(t);
        h.Add(new JsonObject { ["rol"] = "usuario", ["texto"] = texto.Trim(), ["fecha"] = DateTime.UtcNow });
        t.Historial = h.ToJsonString(JsonOpc);
        t.Estado = EstadoTarea.Pendiente; t.Error = null;
        await db.SaveChangesAsync();
        cola.Writer.TryWrite(t.Id);
    }

    public async Task Reintentar(AppDb db, TareaAgente t)
    {
        t.Estado = EstadoTarea.Pendiente; t.Error = null;
        await db.SaveChangesAsync();
        cola.Writer.TryWrite(t.Id);
    }

    public static JsonArray Historial(TareaAgente t)
    {
        try { return JsonNode.Parse(string.IsNullOrWhiteSpace(t.Historial) ? "[]" : t.Historial) as JsonArray ?? new JsonArray(); }
        catch { return new JsonArray(); }
    }

    public static JsonObject? Propuesta(TareaAgente t)
    {
        try { return string.IsNullOrWhiteSpace(t.Propuesta) ? null : JsonNode.Parse(t.Propuesta) as JsonObject; }
        catch { return null; }
    }

    // ---------- Bucle de fondo ----------
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!Disponible) { log.LogWarning("Agente desactivado: no se encuentra el binario claude (Agente:Claude)"); }
        try
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDb>();
            foreach (var id in await db.TareasAgente.Where(t => t.Estado == EstadoTarea.Pendiente || t.Estado == EstadoTarea.EnCurso).Select(t => t.Id).ToListAsync(ct))
                cola.Writer.TryWrite(id);
        }
        catch (Exception e) { log.LogError(e, "No se pudieron recuperar las tareas pendientes del agente"); }

        await foreach (var id in cola.Reader.ReadAllAsync(ct))
        {
            try { await Procesar(id, ct); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception e) { log.LogError(e, "Fallo procesando la tarea {Id} del agente", id); }
        }
    }

    async Task Procesar(int id, CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDb>();
        var t = await db.TareasAgente.FindAsync([id], ct);
        if (t == null || t.Estado == EstadoTarea.Lista) return;
        if (!Disponible) { t.Estado = EstadoTarea.Error; t.Error = "El agente no está configurado en este servidor (falta el binario claude)."; await db.SaveChangesAsync(ct); return; }

        t.Estado = EstadoTarea.EnCurso; t.Error = null;
        await db.SaveChangesAsync(ct);

        var raciones = int.TryParse((await db.Configs.FindAsync([ConfigClaves.RacionesLista], ct))?.Valor, out var r) ? r : 12;
        var maestro = await db.Ingredientes.OrderBy(i => i.Nombre).Select(i => i.Nombre).ToListAsync(ct);
        var (prompt, esquema, herramientas, dirExtra) = t.Tipo switch
        {
            TipoTareaAgente.FichaPelicula => (PromptPelicula(t), EsquemaPelicula, "WebSearch,WebFetch", (string?)null),
            TipoTareaAgente.Receta => (PromptReceta(t, raciones, maestro, null), EsquemaReceta, "", null),
            TipoTareaAgente.RecetaFoto => (PromptReceta(t, raciones, maestro, files.RutaAbsoluta(t.FotoPath!)), EsquemaReceta, "Read", Path.GetDirectoryName(files.RutaAbsoluta(t.FotoPath!))),
            TipoTareaAgente.Vineta => await PreparaVineta(db, t, ct),
            TipoTareaAgente.Pildora => await PreparaPildora(db, t, ct),
            TipoTareaAgente.PildoraCorreccion => await PreparaCorreccion(db, t, ct),
            TipoTareaAgente.Efemerides => (PromptEfemerides(t), EsquemaEfemerides, "WebSearch,WebFetch", (string?)null),
            TipoTareaAgente.FrasesNina => await PreparaFrasesNina(db, t, ct),
            TipoTareaAgente.PildoraTraduccion => await PreparaTraduccion(db, t, ct),
            _ => throw new InvalidOperationException()
        };

        var sw = Stopwatch.StartNew();
        // Las píldoras pueden buscar noticias: más margen
        var res = await Ejecutar(prompt, esquema, herramientas, dirExtra, ct, t.Tipo is TipoTareaAgente.Pildora or TipoTareaAgente.Efemerides ? Math.Max(TimeoutSeg, 480) : TimeoutSeg);
        sw.Stop();
        t.DuracionMs += (int)sw.ElapsedMilliseconds; t.CosteUsd += res.Coste; t.Rondas++;
        if (res.Error != null || res.Salida == null)
        {
            t.Estado = EstadoTarea.Error; t.Error = res.Error ?? "El agente no devolvió una respuesta válida."; t.Terminada = DateTime.UtcNow;
            if (t.Tipo == TipoTareaAgente.PildoraCorreccion && await db.PildoraEntregas.FindAsync([t.EntregaId ?? 0], ct) is { } en) en.Estado = EstadoEntrega.Error;
            await db.SaveChangesAsync(ct);
            log.LogWarning("Agente: tarea {Id} con error: {Error}", t.Id, t.Error);
            return;
        }

        t.Propuesta = res.Salida.ToJsonString(JsonOpc);
        var h = Historial(t);
        var mensaje = res.Salida["mensaje"]?.GetValue<string>();
        if (!string.IsNullOrWhiteSpace(mensaje)) h.Add(new JsonObject { ["rol"] = "agente", ["texto"] = mensaje, ["fecha"] = DateTime.UtcNow });
        t.Historial = h.ToJsonString(JsonOpc);
        t.Estado = EstadoTarea.Lista; t.Terminada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        if (t.Tipo == TipoTareaAgente.FichaPelicula && t.PeliculaId != null)
            await AplicarFicha(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.Vineta && t.VinetaId != null)
            await AplicarVineta(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.Pildora)
            await AplicarPildora(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.PildoraCorreccion)
            await AplicarCorreccion(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.Efemerides)
            await AplicarEfemerides(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.FrasesNina)
            await AplicarFrasesNina(db, t, res.Salida, ct);
        if (t.Tipo == TipoTareaAgente.PildoraTraduccion)
            await AplicarTraduccion(db, t, res.Salida, ct);
        log.LogInformation("Agente: tarea {Id} ({Tipo}) lista en {Ms} ms", t.Id, t.Tipo, sw.ElapsedMilliseconds);
    }

    /// <summary>La ficha de película se aplica directamente (el usuario puede pedir cambios después).</summary>
    async Task AplicarFicha(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var p = await db.Peliculas.FindAsync([t.PeliculaId!.Value], ct);
        if (p == null) return;
        string? S(string k) => f[k]?.GetValue<string>() is { } v && !string.IsNullOrWhiteSpace(v) ? v.Trim() : null;
        int? I(string k) => f[k] is JsonValue v && v.TryGetValue<int>(out var n) && n > 0 ? n : null;
        var titulo = S("titulo");
        if (titulo != null) p.Titulo = titulo;
        p.TituloOriginal = S("tituloOriginal"); p.Anio = I("anio"); p.Director = S("director"); p.Reparto = S("reparto");
        p.Genero = S("genero"); p.Duracion = I("duracionMin"); p.Sinopsis = S("sinopsis"); p.Curiosidad = S("curiosidad");
        p.FichaEl = DateTime.UtcNow;
        // Póster: primero el que proponga el agente; si no, lo buscamos en Wikipedia (en, luego es).
        var candidatos = new List<string>();
        if (S("posterUrl") is { } u) candidatos.Add(u);
        var busqueda = $"{p.TituloOriginal ?? p.Titulo} {p.Anio}";
        foreach (var idioma in new[] { "en", "es" })
            if (await PosterWikipedia(idioma, busqueda + (idioma == "en" ? " film" : " película"), ct) is { } w) candidatos.Add(w);
        foreach (var url in candidatos.Distinct())
        {
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http")) continue;
            var rel = await DescargarImagen(uri, "posters", ct);
            if (rel != null) { files.Borrar(p.PosterPath); p.PosterPath = rel; break; }
        }
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    HttpClient Cliente()
    {
        var cli = http.CreateClient();
        cli.Timeout = TimeSpan.FromSeconds(20);
        cli.DefaultRequestHeaders.UserAgent.ParseAdd("NosotrosApp/1.0 (app familiar privada)");
        return cli;
    }

    async Task<string?> PosterWikipedia(string idioma, string busqueda, CancellationToken ct)
    {
        try
        {
            var url = $"https://{idioma}.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=600&pilicense=any&generator=search&gsrlimit=1&gsrsearch={Uri.EscapeDataString(busqueda)}";
            using var doc = JsonDocument.Parse(await Cliente().GetStringAsync(url, ct));
            if (!doc.RootElement.TryGetProperty("query", out var q) || !q.TryGetProperty("pages", out var pages)) return null;
            foreach (var pg in pages.EnumerateObject())
                if (pg.Value.TryGetProperty("thumbnail", out var th) && th.TryGetProperty("source", out var src)) return src.GetString();
        }
        catch (Exception e) { log.LogInformation("Wikipedia ({Idioma}) sin póster para {Busqueda}: {Msg}", idioma, busqueda, e.Message); }
        return null;
    }

    async Task<string?> DescargarImagen(Uri uri, string subcarpeta, CancellationToken ct)
    {
        try
        {
            using var resp = await Cliente().GetAsync(uri, ct);
            var mime = resp.Content.Headers.ContentType?.MediaType ?? "";
            if (!resp.IsSuccessStatusCode || !mime.StartsWith("image/") || resp.Content.Headers.ContentLength is > 8_000_000) return null;
            var ext = mime switch { "image/png" => ".png", "image/webp" => ".webp", _ => ".jpg" };
            var rel = subcarpeta + "/" + Guid.NewGuid().ToString("N") + ext;
            Directory.CreateDirectory(Path.Combine(files.Raiz, subcarpeta));
            await using var fs = File.Create(Path.Combine(files.Raiz, rel));
            await resp.Content.CopyToAsync(fs, ct);
            return rel;
        }
        catch (Exception e) { log.LogInformation("Imagen no descargada ({Url}): {Msg}", uri, e.Message); return null; }
    }

    // ---------- Viñetas: leer la ilustración y catalogarla ----------
    async Task<(string, string, string, string?)> PreparaVineta(AppDb db, TareaAgente t, CancellationToken ct)
    {
        var v = await db.Vinetas.FindAsync([t.VinetaId!.Value], ct) ?? throw new InvalidOperationException("Viñeta no encontrada");
        var ruta = files.RutaAbsoluta(v.Path);
        var prompt = $"{Contexto}\n\nLee la imagen {ruta} con la herramienta Read. Es una viñeta ilustrada (autor: {v.Autor}{(string.IsNullOrWhiteSpace(v.Libro) ? "" : $", libro «{v.Libro}»")}) que Javi usará en la app para decirle algo a Raquel. " +
            "Devuelve: fraseAutor (el texto que lleva la propia ilustración, transcrito tal cual, con bocadillos unidos por punto; vacío si no hay texto); " +
            $"intenciones (de 1 a 3 valores de esta lista, la primera la principal: {string.Join(", ", VinetaService.Taxonomia)}); tono (dos o tres palabras); " +
            "momentos (de 1 a 4 momentos concretos de pareja en que encajaría enviarla: «después de una discusión», «día gris», «aniversario», «antes de un viaje»…); " +
            "juegoSugerido (Rompecabezas si el dibujo tiene detalle y colores; Parejas si es sencillo y reconocible en miniatura; Revelar si tiene un elemento sorpresa; Criptofrase si la frase del autor es buena para cifrar; OrdenaFrase si la frase tiene al menos 6 palabras; Ninguno si no encaja); " +
            "espacioFrase (true si la imagen deja una zona limpia y amplia donde superponer una frase corta); descripcion (una frase objetiva de lo que se ve); mensaje (una frase para Javi).";
        return (prompt, EsquemaVineta, "Read", Path.GetDirectoryName(ruta));
    }

    async Task AplicarVineta(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var v = await db.Vinetas.FindAsync([t.VinetaId!.Value], ct);
        if (v == null) return;
        string? S(string k) => f[k]?.GetValue<string>() is { } x && !string.IsNullOrWhiteSpace(x) ? x.Trim() : null;
        string? L(string k) => f[k] is JsonArray a && a.Count > 0 ? string.Join(", ", a.Select(x => x?.GetValue<string>()).Where(x => !string.IsNullOrWhiteSpace(x))) : null;
        if (string.IsNullOrWhiteSpace(v.FraseAutor)) v.FraseAutor = S("fraseAutor");
        v.Intenciones = L("intenciones") ?? v.Intenciones; v.Tono = S("tono") ?? v.Tono; v.Momentos = L("momentos") ?? v.Momentos;
        v.Descripcion = S("descripcion") ?? v.Descripcion;
        if (Enum.TryParse<JuegoVineta>(S("juegoSugerido"), true, out var j)) v.JuegoSugerido = j;
        if (f["espacioFrase"] is JsonValue ef && ef.TryGetValue<bool>(out var b)) v.EspacioFrase = b;
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public const string EsquemaVineta = """
        {"type":"object","additionalProperties":false,
         "properties":{"fraseAutor":{"type":"string"},"intenciones":{"type":"array","items":{"type":"string"}},"tono":{"type":"string"},
                       "momentos":{"type":"array","items":{"type":"string"}},
                       "juegoSugerido":{"type":"string","enum":["Ninguno","Rompecabezas","Parejas","Revelar","Criptofrase","OrdenaFrase"]},
                       "espacioFrase":{"type":"boolean"},"descripcion":{"type":"string"},"mensaje":{"type":"string"}},
         "required":["fraseAutor","intenciones","tono","momentos","juegoSugerido","espacioFrase","descripcion","mensaje"]}
        """;

    // ---------- Píldoras de francés: escribirlas y corregirlas ----------
    const string ContextoFrances = "Eres el profesor de francés de Raquel dentro de «Nosotros», la app privada que le ha hecho su marido Javi. " +
        "Raquel es española, tiene un nivel B2-C1, cinco hijos, una perra llamada Briska y muy poco tiempo libre: cada píldora tiene que ser un rato de risa, no una clase. " +
        "Tu estilo: ingenioso, con ironía amable, juegos de palabras y finales inesperados; nunca escolar ni moralizante. Devuelve únicamente el JSON pedido.";

    async Task<(string, string, string, string?)> PreparaPildora(AppDb db, TareaAgente t, CancellationToken ct)
    {
        var partes = (t.Notas ?? "").Split('|', 2);
        var tema = FrancesService.Tema(partes[0]);
        var idea = partes.Length > 1 ? partes[1] : null;
        var anteriores = await db.Pildoras.OrderByDescending(p => p.Id).Take(30).Select(p => p.Titulo).ToListAsync(ct);
        var prompt = $"{ContextoFrances}\n\nEscribe una píldora de francés. Tema de hoy: {tema.Encargo}." +
            (string.IsNullOrWhiteSpace(idea) ? "" : $" Idea de Javi para esta: «{idea}».") +
            (anteriores.Count > 0 ? $" No repitas asuntos ya tratados: {string.Join(" · ", anteriores)}." : "") +
            "\n\nLo importante es que sea DIVERTIDA: que Raquel sonría al menos dos veces. Francés auténtico y actual (registro de nivel B2-C1, con alguna expresión coloquial que merezca la pena aprender), sin traducir dentro del texto. " +
            "De vez en cuando (no siempre) puedes guiñar a su vida: la casa llena de niños, la perra Briska, la compra, el marido que cocina. Si el tema es una noticia, usa WebSearch para encontrar una real y reciente y pon en «fuente» el medio y la fecha; si no, deja «fuente» vacía. " +
            "Campos (todo en francés salvo lo que se indica): titulo (corto y con gracia); emoji (uno solo); tema (" + tema.Clave + "); entradilla (una frase de gancho, graciosa); " +
            "texto (entre 180 y 280 palabras, párrafos separados por una línea en blanco); " +
            "traduccion (EN CASTELLANO: traducción fiel y natural de la entradilla y del texto, con los mismos párrafos separados por una línea en blanco; Raquel solo la ve si la pide); " +
            "glosario (de 6 a 9 entradas: fr = la palabra o expresión EXACTAMENTE como aparece en el texto, es = su traducción o explicación breve en castellano); " +
            "imagen (dos o tres palabras en francés para buscar una foto ilustrativa en Wikipedia, como «croissant» o «Tour Eiffel»; vacía si no tiene sentido); " +
            "preguntas (2 o 3 preguntas abiertas, de comprensión con trampa o de opinión con humor, que se contesten en 1-3 frases); " +
            "huecos (4 frases NUEVAS, no copiadas del texto, con «___» donde falta una palabra o expresión del texto o del glosario; solucion = lo que falta; pista = una pista breve en castellano); " +
            "vocabulario (3 preguntas tipo test sobre falsos amigos, expresiones o matices; opciones = 3 o 4, divertidas; correcta = índice desde 0; explicacion = en castellano, breve y con gracia); " +
            "comentario (EN FRANCÉS, una consigna para que Raquel escriba 3-5 líneas, juguetona: «convence a Briska de que…», «escribe la queja oficial de…»); " +
            "fuente; mensaje (una frase en castellano para Javi sobre la píldora).";
        return (prompt, EsquemaPildora, "WebSearch,WebFetch", null);
    }

    async Task AplicarPildora(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var fecha = DateOnly.TryParse(t.Entrada, CultureInfo.InvariantCulture, out var d) ? d : Reloj.Hoy;
        string S(string k) => f[k] is JsonValue v && v.TryGetValue<string>(out var x) ? x.Trim() : "";
        var p = new PildoraFrances
        {
            Fecha = fecha, Tema = FrancesService.Tema(S("tema") is { Length: > 0 } tm ? tm : (t.Notas ?? "").Split('|')[0]).Clave,
            Titulo = S("titulo") is { Length: > 0 } ti ? ti : "Petite pilule", Emoji = S("emoji") is { Length: > 0 and <= 8 } em ? em : "🥐",
            Contenido = f.ToJsonString(JsonOpc),
        };
        if (S("imagen") is { Length: > 0 } busca)
        {
            var url = await ImagenWikipediaLibre("fr", busca, ct) ?? await ImagenWikipediaLibre("en", busca, ct);
            if (url != null && Uri.TryCreate(url, UriKind.Absolute, out var uri)) p.ImagenPath = await DescargarImagen(uri, "frances", ct);
        }
        db.Pildoras.Add(p);
        await db.SaveChangesAsync(ct);
        t.PildoraId = p.Id; t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Foto de la página de Wikipedia más parecida, solo si su licencia es libre.</summary>
    async Task<string?> ImagenWikipediaLibre(string idioma, string busqueda, CancellationToken ct)
    {
        try
        {
            var url = $"https://{idioma}.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=800&pilicense=free&generator=search&gsrlimit=1&gsrsearch={Uri.EscapeDataString(busqueda)}";
            using var doc = JsonDocument.Parse(await Cliente().GetStringAsync(url, ct));
            if (!doc.RootElement.TryGetProperty("query", out var q) || !q.TryGetProperty("pages", out var pages)) return null;
            foreach (var pg in pages.EnumerateObject())
                if (pg.Value.TryGetProperty("thumbnail", out var th) && th.TryGetProperty("source", out var src)) return src.GetString();
        }
        catch (Exception e) { log.LogInformation("Wikipedia ({Idioma}) sin imagen para {Busqueda}: {Msg}", idioma, busqueda, e.Message); }
        return null;
    }

    // Traducción al castellano de una píldora ya publicada (las anteriores a 2026-11-25 no la traían)
    async Task<(string, string, string, string?)> PreparaTraduccion(AppDb db, TareaAgente t, CancellationToken ct)
    {
        var p = await db.Pildoras.FindAsync([t.PildoraId ?? 0], ct) ?? throw new InvalidOperationException("La píldora ya no existe.");
        var c = FrancesService.Json(p.Contenido);
        var prompt = "Traduce al castellano de España este texto francés de una app familiar (nivel B2-C1, con humor). Traducción fiel y natural, " +
            "que conserve los chistes y juegos de palabras (si uno no tiene equivalente, adáptalo con gracia) y los mismos párrafos separados por una línea en blanco. " +
            "Devuelve únicamente el JSON pedido, con la entradilla traducida como primer párrafo.\n\n" +
            $"Entradilla: {FrancesService.Txt(c, "entradilla")}\n\nTexto:\n{FrancesService.Txt(c, "texto")}";
        return (prompt, EsquemaTraduccion, "", null);
    }

    async Task AplicarTraduccion(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var p = await db.Pildoras.FindAsync([t.PildoraId ?? 0], ct);
        if (p == null || f["traduccion"] is not JsonValue v || !v.TryGetValue<string>(out var tr) || string.IsNullOrWhiteSpace(tr)) return;
        var c = FrancesService.Json(p.Contenido);
        c["traduccion"] = tr.Trim();
        p.Contenido = c.ToJsonString(JsonOpc);
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public const string EsquemaTraduccion = """
        {"type":"object","additionalProperties":false,"properties":{"traduccion":{"type":"string"}},"required":["traduccion"]}
        """;

    async Task<(string, string, string, string?)> PreparaCorreccion(AppDb db, TareaAgente t, CancellationToken ct)
    {
        var e = await db.PildoraEntregas.Include(x => x.Pildora).FirstOrDefaultAsync(x => x.Id == t.EntregaId, ct) ?? throw new InvalidOperationException("Entrega no encontrada");
        var c = FrancesService.Json(e.Pildora.Contenido); var r = FrancesService.Json(e.Respuestas);
        var preg = FrancesService.Textos(c, "preguntas"); var rp = FrancesService.Textos(r, "preguntas");
        var huecos = FrancesService.Lista(c, "huecos"); var rh = FrancesService.Textos(r, "huecos");
        string Resp(List<string> l, int i) => i < l.Count && !string.IsNullOrWhiteSpace(l[i]) ? l[i].Trim() : "(sin responder)";
        var sb = new System.Text.StringBuilder();
        sb.Append($"Texto de la píldora «{e.Pildora.Titulo}»:\n{FrancesService.Txt(c, "texto")}\n\nPreguntas y respuestas de Raquel:\n");
        for (int i = 0; i < preg.Count; i++) sb.Append($"{i + 1}. {preg[i]}\n   Raquel: {Resp(rp, i)}\n");
        sb.Append("\nFrases con hueco (solución esperada) y lo que puso Raquel:\n");
        for (int i = 0; i < huecos.Count; i++) sb.Append($"{i + 1}. {FrancesService.Txt(huecos[i], "frase")} (solución: {FrancesService.Txt(huecos[i], "solucion")})\n   Raquel: {Resp(rh, i)}\n");
        sb.Append($"\nConsigna de escritura: {FrancesService.Txt(c, "comentario")}\nTexto de Raquel:\n{(string.IsNullOrWhiteSpace(FrancesService.Txt(r, "comentario")) ? "(sin escribir)" : FrancesService.Txt(r, "comentario"))}\n");
        var prompt = $"{ContextoFrances}\n\nCorrige lo que ha hecho Raquel en esta píldora. Corrige con cariño y con humor, como un profesor encantador que se lo pasa bien leyéndola; sé exigente con el francés (nivel C1) pero nunca pedante, y celebra los aciertos y las frases ingeniosas.\n\n{sb}\n" +
            $"Campos: titular (en francés, 2-6 palabras con gracia, tipo «Magnifique, madame !»); resumen (en castellano, 2-3 frases cariñosas y divertidas sobre cómo lo ha hecho); " +
            $"preguntas (exactamente {preg.Count} elementos, en orden: nivel = bien, casi o mal; comentario = en castellano, breve; si hay errores de francés, cita la forma correcta); " +
            $"huecos (exactamente {huecos.Count} elementos, en orden: nivel; comentario breve en castellano; acepta sinónimos o formas válidas aunque no sean la solución esperada); " +
            "escritura (corregido = su texto con los errores corregidos, igual si está perfecto, vacío si no escribió nada; explicacion = los fallos explicados en castellano, uno por línea empezando por «• », vacía si no hay); " +
            "consejo (un truco o una expresión para la próxima vez, en francés con la traducción entre paréntesis); mensaje (una frase para Javi).";
        return (prompt, EsquemaCorreccion, "", null);
    }

    async Task AplicarCorreccion(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var e = await db.PildoraEntregas.FindAsync([t.EntregaId ?? 0], ct);
        if (e == null) return;
        e.Correccion = f.ToJsonString(JsonOpc); e.Estado = EstadoEntrega.Corregida; e.CorregidaEl = DateTime.UtcNow;
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public const string EsquemaPildora = """
        {"type":"object","additionalProperties":false,
         "properties":{"titulo":{"type":"string"},"emoji":{"type":"string"},"tema":{"type":"string"},"entradilla":{"type":"string"},"texto":{"type":"string"},"traduccion":{"type":"string"},
                       "glosario":{"type":"array","items":{"type":"object","additionalProperties":false,"properties":{"fr":{"type":"string"},"es":{"type":"string"}},"required":["fr","es"]}},
                       "imagen":{"type":"string"},"preguntas":{"type":"array","items":{"type":"string"}},
                       "huecos":{"type":"array","items":{"type":"object","additionalProperties":false,"properties":{"frase":{"type":"string"},"solucion":{"type":"string"},"pista":{"type":"string"}},"required":["frase","solucion","pista"]}},
                       "vocabulario":{"type":"array","items":{"type":"object","additionalProperties":false,"properties":{"pregunta":{"type":"string"},"opciones":{"type":"array","items":{"type":"string"}},"correcta":{"type":"integer"},"explicacion":{"type":"string"}},"required":["pregunta","opciones","correcta","explicacion"]}},
                       "comentario":{"type":"string"},"fuente":{"type":"string"},"mensaje":{"type":"string"}},
         "required":["titulo","emoji","tema","entradilla","texto","traduccion","glosario","imagen","preguntas","huecos","vocabulario","comentario","fuente","mensaje"]}
        """;

    public const string EsquemaCorreccion = """
        {"type":"object","additionalProperties":false,
         "properties":{"titular":{"type":"string"},"resumen":{"type":"string"},
                       "preguntas":{"type":"array","items":{"type":"object","additionalProperties":false,"properties":{"nivel":{"type":"string","enum":["bien","casi","mal"]},"comentario":{"type":"string"}},"required":["nivel","comentario"]}},
                       "huecos":{"type":"array","items":{"type":"object","additionalProperties":false,"properties":{"nivel":{"type":"string","enum":["bien","casi","mal"]},"comentario":{"type":"string"}},"required":["nivel","comentario"]}},
                       "escritura":{"type":"object","additionalProperties":false,"properties":{"corregido":{"type":"string"},"explicacion":{"type":"string"}},"required":["corregido","explicacion"]},
                       "consejo":{"type":"string"},"mensaje":{"type":"string"}},
         "required":["titular","resumen","preguntas","huecos","escritura","consejo","mensaje"]}
        """;

    // ---------- Efemérides del día ----------
    static readonly string[] MesesEs = { "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre" };

    static string PromptEfemerides(TareaAgente t)
    {
        var p = t.Entrada.Split('-');
        var (mes, dia) = (int.Parse(p[0]), int.Parse(p[1]));
        return $"Escribes la sección «Tal día como hoy» de «Nosotros», la app privada que Javi le ha hecho a su mujer, Raquel " +
            "(española, cinco hijos, una perra llamada Briska, culta y con mucho sentido del humor). Devuelve únicamente el JSON pedido.\n\n" +
            $"Devuelve CUATRO items. Los tres primeros: tres efemérides del {dia} de {MesesEs[mes - 1]} (de cualquier año salvo 1980 y de cualquier lugar del mundo) que sean graciosas, absurdas, sorprendentes o muy llamativas: " +
            "inventos con historia rara, récords disparatados, meteduras de pata históricas, anécdotas de famosos, curiosidades científicas o culturales, primeras veces memorables. " +
            "Evita las típicas de manual (batallas, tratados, coronaciones) salvo que tengan una anécdota jugosa, y nada de política dura. " +
            "Varía épocas y temas entre esas tres. VERIFICA con WebSearch que cada hecho ocurrió exactamente ese día y mes; si no puedes confirmarlo, elige otro. " +
            "Tono: con humor e ironía amable siempre que el hecho lo permita; si es un asunto serio o con víctimas, cuéntalo con respeto y sin chistes. Nunca inventes datos. " +
            "La lectora es Raquel: no hables de ella en tercera persona; si alguna vez haces un guiño a su vida (no siempre), que sea de tú. " +
            $"El cuarto item, el último de la lista (además de los tres anteriores, no en lugar de uno), es del {dia} de {MesesEs[mes - 1]} de 1980, el año en que nació Raquel (el 3 de septiembre de 1980): en la app sale con la etiqueta «El año que naciste». " +
            "Algo curioso, entrañable o llamativo de ese día (un estreno, un disco, un invento, un récord, una noticia simpática, algo de España o del mundo); verifícalo igual con WebSearch. " +
            "Si ese día exacto de 1980 no tiene nada que merezca la pena, vale algo de esa misma semana de 1980, diciendo en el artículo la fecha real. Su anio debe ser exactamente «1980». " +
            "En esa puedes hacerle un guiño de tú (si es antes del 3 de septiembre, aún estaba en camino; si es después, tenía días, semanas o meses de vida), sin repetir siempre la misma fórmula. " +
            "Campos de cada item: anio (el año, como texto; «a. C.» si hace falta); emoji (uno solo); titular (máximo 8 palabras, con gancho); " +
            "resumen (una línea de 10 a 18 palabras para la portada); articulo (entre 110 y 170 palabras, en castellano, en 2 o 3 párrafos separados por una línea en blanco, " +
            "con un remate final ingenioso); fuente (el medio o la web donde lo has comprobado). Y mensaje: una frase para Javi sobre la selección.";
    }

    async Task AplicarEfemerides(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var p = t.Entrada.Split('-');
        var (mes, dia) = (int.Parse(p[0]), int.Parse(p[1]));
        if (f["items"] is not JsonArray a || a.Count == 0)
        {
            t.Estado = EstadoTarea.Error; t.Error = "El agente no devolvió ninguna efeméride.";
            await db.SaveChangesAsync(ct); return;
        }
        var e = await db.Efemerides.FirstOrDefaultAsync(x => x.Mes == mes && x.Dia == dia, ct);
        if (e == null) db.Efemerides.Add(e = new Efemeride { Mes = mes, Dia = dia });
        e.Contenido = new JsonObject { ["items"] = a.DeepClone() }.ToJsonString(JsonOpc); e.Creada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public const string EsquemaEfemerides = """
        {"type":"object","additionalProperties":false,
         "properties":{"items":{"type":"array","items":{"type":"object","additionalProperties":false,
                         "properties":{"anio":{"type":"string"},"emoji":{"type":"string"},"titular":{"type":"string"},"resumen":{"type":"string"},"articulo":{"type":"string"},"fuente":{"type":"string"}},
                         "required":["anio","emoji","titular","resumen","articulo","fuente"]}},
                       "mensaje":{"type":"string"}},
         "required":["items","mensaje"]}
        """;

    // ---------- Frases del día de los niños (Miranda, Aroa, Elsa, Marcos) ----------
    async Task<(string, string, string, string?)> PreparaFrasesNina(AppDb db, TareaAgente t, CancellationToken ct)
    {
        var desde = DateOnly.ParseExact(t.Entrada, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        var (nina, n) = NinasService.LeerNotas(t.Notas);
        n = Math.Clamp(n, 1, 31);
        var cultura = CultureInfo.GetCultureInfo("es-ES");
        var dias = string.Join("; ", Enumerable.Range(0, n).Select(i => desde.AddDays(i)).Select(d => d.ToString("dddd d 'de' MMMM", cultura)));
        var anteriores = await NinasService.Anteriores(db, nina, 60, ct);
        var cumple = nina.Nacimiento is DateOnly nac ? $" Si alguno de los días es {nac.Day} de {MesesEs[nac.Month - 1]}, esa es la de su cumpleaños." : "";
        var prompt = $"Escribes la «frase del día» de {nina.Nombre} en «Nosotros», una app familiar privada. Devuelve únicamente el JSON pedido.\n\n" +
            $"{nina.Perfil} Ahora tiene {nina.EdadEn(desde)} años." +
            $"\n\nEscribe {n} frases, una para cada uno de estos días, en este orden: {dias}. " +
            "Cada frase la lee nada más abrir la app: tiene que hacerle gracia de verdad a alguien de su edad. Humor absurdo, observaciones con giro inesperado, " +
            "datos falsos muy serios, retos tontos para el día, preguntas imposibles, exageraciones. Que NO sean obvias ni cursis: nada de «eres la mejor», «brilla», «cree en ti», " +
            "ni moralejas, ni frases de taza, ni consejos de adulto. Castellano de España, de tú, sin palabrotas. Entre 10 y 30 palabras cada una, con algún emoji como mucho. " +
            "Los guiños a sus cosas, de vez en cuando y muy repartidos: no metas lo mismo dos días seguidos y no todas tienen que hablar de ella. " +
            "Aprovecha el día de la semana si da juego (lunes, viernes…)." + cumple +
            $" No menciones a nadie más que a Briska y a quien firma. Firma: no hace falta, ya pone «{nina.Firma}» debajo." +
            (anteriores.Count > 0 ? "\n\nNo repitas ideas ni chistes de estas, que ya ha leído:\n- " + string.Join("\n- ", anteriores) : "") +
            "\n\nCampos: frases (exactamente " + n + ", en el orden de los días); mensaje (una frase para Javi sobre la tanda).";
        return (prompt, EsquemaFrasesNina, "", null);
    }

    async Task AplicarFrasesNina(AppDb db, TareaAgente t, JsonObject f, CancellationToken ct)
    {
        var desde = DateOnly.ParseExact(t.Entrada, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        var (nina, _) = NinasService.LeerNotas(t.Notas);
        var frases = f["frases"] is JsonArray a ? a.Select(x => x is JsonValue v && v.TryGetValue<string>(out var s) ? s.Trim() : "").ToList() : new();
        if (frases.Count(s => s != "") == 0)
        {
            t.Estado = EstadoTarea.Error; t.Error = "El agente no devolvió ninguna frase.";
            await db.SaveChangesAsync(ct); return;
        }
        for (int i = 0; i < frases.Count; i++)
        {
            if (frases[i] == "") continue;
            var k = NinasService.Clave(nina, desde.AddDays(i));
            if (await db.Configs.FindAsync([k], ct) == null) db.Configs.Add(new Config { Clave = k, Valor = frases[i] });
        }
        t.Aplicada = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public const string EsquemaFrasesNina = """
        {"type":"object","additionalProperties":false,
         "properties":{"frases":{"type":"array","items":{"type":"string"}},"mensaje":{"type":"string"}},
         "required":["frases","mensaje"]}
        """;

    // ---------- Ejecución de claude -p ----------
    public record Resultado(JsonObject? Salida, decimal Coste, string? Error);

    // ---------- Charlas rápidas (el Liante de «Marrones de casa») ----------
    // Sin cola: un chat no puede esperar detrás de una ficha de película. Como mucho 3 a la vez.
    static readonly SemaphoreSlim charlas = new(3);
    public string LianteModelo => cfg["Agente:LianteModelo"] ?? "sonnet";
    public string LianteEsfuerzo => cfg["Agente:LianteEsfuerzo"] ?? "low";

    /// <summary>
    /// Un turno de charla: instrucciones de sistema propias, sin herramientas ni MCP ni ajustes de usuario (lo más
    /// ligero posible) y salida JSON con el esquema. Con Sonnet y esfuerzo bajo tarda ~2,7 s (medido el 2026-12-10).
    /// </summary>
    public async Task<Resultado> Charla(string sistema, string prompt, string esquema, CancellationToken ct, int timeoutSeg = 60,
                                        string? modelo = null, string? esfuerzo = null, string? foto = null)
    {
        if (!Disponible) return new(null, 0, "El agente no está configurado en este servidor.");
        await charlas.WaitAsync(ct);
        string? caja = null;
        try
        {
            if (foto == null) return await Ejecutar(prompt, esquema, "", null, ct, timeoutSeg, modelo ?? LianteModelo, esfuerzo ?? LianteEsfuerzo, sistema);
            // Con foto: una carpeta nueva con solo una copia de la imagen como directorio de trabajo, y la herramienta
            // Read como única disponible (permitida solo para ese fichero). Fuera del directorio de trabajo Read se
            // deniega (modo dontAsk; comprobado el 2026-12-10), y dentro no hay nada más que leer.
            caja = Path.Combine(files.Raiz, "agente", "caja", Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(caja);
            caja = RutaReal(caja);   // sin enlaces simbólicos: si no, la regla de Read no casa con la ruta que resuelve claude
            var copia = Path.Combine(caja, "foto" + Path.GetExtension(foto).ToLowerInvariant());
            File.Copy(foto, copia);
            return await Ejecutar(prompt.Replace("{FOTO}", copia), esquema, "", null, ct, timeoutSeg, modelo ?? LianteModelo, esfuerzo ?? LianteEsfuerzo, sistema,
                                  cwd: caja, leer: copia);
        }
        finally
        {
            charlas.Release();
            if (caja != null) try { Directory.Delete(caja, true); } catch { }
        }
    }

    /// <summary>La ruta sin enlaces simbólicos (como realpath).</summary>
    static string RutaReal(string ruta)
    {
        var real = Path.GetPathRoot(ruta)!;
        foreach (var parte in Path.GetRelativePath(real, ruta).Split(Path.DirectorySeparatorChar, StringSplitOptions.RemoveEmptyEntries))
        {
            var p = Path.Combine(real, parte);
            var info = new DirectoryInfo(p);
            real = info.LinkTarget != null ? RutaReal(Path.GetFullPath(info.LinkTarget, real)) : p;
        }
        return real;
    }

    async Task<Resultado> Ejecutar(string prompt, string esquema, string herramientas, string? dirExtra, CancellationToken ct, int timeoutSeg,
                                   string? modelo = null, string? esfuerzo = null, string? sistema = null, string? cwd = null, string? leer = null)
    {
        var psi = new ProcessStartInfo(RutaClaude!)
        {
            RedirectStandardOutput = true, RedirectStandardError = true, RedirectStandardInput = true, UseShellExecute = false,
            WorkingDirectory = cwd ?? Path.Combine(files.Raiz, "agente"),
        };
        Directory.CreateDirectory(psi.WorkingDirectory);
        foreach (var a in new[] { "-p", prompt, "--model", modelo ?? Modelo, "--effort", esfuerzo ?? Esfuerzo, "--output-format", "json", "--json-schema", esquema,
                                  "--no-session-persistence", "--max-turns", (sistema != null ? (leer != null ? 4 : 3) : MaxTurnos).ToString(), "--permission-mode", "dontAsk" })
            psi.ArgumentList.Add(a);
        if (sistema != null)
        {
            foreach (var a in new[] { "--system-prompt", sistema, "--tools", leer != null ? "Read" : "", "--strict-mcp-config", "--setting-sources", "" })
                psi.ArgumentList.Add(a);
            if (leer != null) { psi.ArgumentList.Add("--allowedTools"); psi.ArgumentList.Add($"Read({leer})"); }
        }
        else if (!string.IsNullOrEmpty(herramientas)) { psi.ArgumentList.Add("--allowedTools"); psi.ArgumentList.Add(herramientas); }
        else { psi.ArgumentList.Add("--disallowedTools"); psi.ArgumentList.Add("Bash,Edit,Write,Read,WebSearch,WebFetch,Agent"); }
        if (dirExtra != null) { psi.ArgumentList.Add("--add-dir"); psi.ArgumentList.Add(dirExtra); }
        // Si la app se lanzó desde una sesión de Claude Code, estas variables confunden al CLI hijo.
        psi.Environment.Remove("CLAUDECODE"); psi.Environment.Remove("CLAUDE_CODE_ENTRYPOINT");
        // Siempre con la suscripción de Javier (sesión / token de `claude setup-token`), nunca con la API de pago.
        psi.Environment.Remove("ANTHROPIC_API_KEY"); psi.Environment.Remove("ANTHROPIC_AUTH_TOKEN");
        var token = cfg["Agente:Token"];
        if (!string.IsNullOrWhiteSpace(token)) psi.Environment["CLAUDE_CODE_OAUTH_TOKEN"] = token;

        using var proc = new Process { StartInfo = psi };
        try { proc.Start(); }
        catch (Exception e) { return new(null, 0, "No se pudo lanzar claude: " + e.Message); }
        proc.StandardInput.Close();
        var salida = proc.StandardOutput.ReadToEndAsync(ct);
        var error = proc.StandardError.ReadToEndAsync(ct);
        using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        cts.CancelAfter(TimeSpan.FromSeconds(timeoutSeg));
        try { await proc.WaitForExitAsync(cts.Token); }
        catch (OperationCanceledException)
        {
            try { proc.Kill(true); } catch { }
            return new(null, 0, ct.IsCancellationRequested ? "Cancelado" : $"El agente tardó más de {timeoutSeg} s y se canceló.");
        }
        var txt = await salida; var err = await error;
        if (string.IsNullOrWhiteSpace(txt))
            return new(null, 0, "claude no devolvió nada" + (string.IsNullOrWhiteSpace(err) ? "" : ": " + Recortar(err)));
        JsonObject? raiz;
        try { raiz = JsonNode.Parse(txt) as JsonObject; }
        catch { return new(null, 0, "Respuesta no es JSON: " + Recortar(txt)); }
        if (raiz == null) return new(null, 0, "Respuesta vacía");
        if (raiz["permission_denials"] is JsonArray den && den.Count > 0)
            log.LogWarning("Agente: permisos denegados {Den}", Recortar(den.ToJsonString()));
        decimal coste = raiz["total_cost_usd"] is JsonValue c && c.TryGetValue<double>(out var d) ? (decimal)d : 0;
        if (raiz["is_error"]?.GetValue<bool>() == true)
            return new(null, coste, "Error del agente: " + Recortar(raiz["result"]?.ToString() ?? raiz["subtype"]?.ToString() ?? err));
        var so = raiz["structured_output"] as JsonObject;
        if (so == null && raiz["result"]?.GetValue<string>() is { } res)
        {
            try { so = JsonNode.Parse(res) as JsonObject; } catch { }
        }
        if (so == null) return new(null, coste, "El agente no devolvió la ficha estructurada" + (raiz["subtype"] is { } st ? $" ({st})" : "") + ".");
        // Copia independiente (el nodo no puede tener dos padres)
        return new(JsonNode.Parse(so.ToJsonString()) as JsonObject, coste, null);
    }

    static string Recortar(string s) => s.Length > 300 ? s[..300] + "…" : s;

    // ---------- Prompts y esquemas ----------
    const string Contexto = "Eres el asistente de «Nosotros», una app privada de una familia española de siete (Javi, Raquel y cinco hijos) y su perra. Escribe siempre en castellano de España, con tono cercano y breve. Devuelve únicamente el JSON pedido.";

    static string Conversacion(TareaAgente t)
    {
        var h = Historial(t);
        if (h.Count == 0) return "";
        var lineas = h.Select(m => $"- {(m!["rol"]?.GetValue<string>() == "usuario" ? "Usuario" : "Tú")}: {m["texto"]}");
        return "\n\nConversación hasta ahora:\n" + string.Join("\n", lineas);
    }

    static string Ronda(TareaAgente t, string queEs)
    {
        if (string.IsNullOrWhiteSpace(t.Propuesta)) return "";
        var ultimo = Historial(t).LastOrDefault(m => m!["rol"]?.GetValue<string>() == "usuario")?["texto"]?.GetValue<string>() ?? "";
        return $"\n\nYa propusiste {queEs} (JSON):\n{t.Propuesta}{Conversacion(t)}\n\nEl usuario pide ahora: «{ultimo}». Devuelve {queEs} COMPLETA actualizada con el mismo esquema, aplicando solo los cambios pedidos y manteniendo el resto, y explica en «mensaje» qué has cambiado (una o dos frases).";
    }

    static string PromptPelicula(TareaAgente t) =>
        $"{Contexto}\n\nCrea una mini ficha de la película «{t.Entrada}»{(string.IsNullOrWhiteSpace(t.Notas) ? "" : $" (nota del usuario: {t.Notas})")}. " +
        "Si no estás seguro de los datos o hay varias películas con ese título, usa WebSearch para confirmarlos. Campos: titulo (título con el que se estrenó en España), tituloOriginal, anio, director, reparto (3 o 4 nombres separados por comas), genero (dos o tres palabras), duracionMin, sinopsis (3 o 4 frases, sin destripar el final), curiosidad (una frase curiosa sobre la película), posterUrl (déjala vacía salvo que ya conozcas una URL directa a la imagen del póster; la app lo busca por su cuenta), mensaje (una frase para el usuario sobre lo que has encontrado)." +
        (string.IsNullOrWhiteSpace(t.Propuesta) ? "" : Ronda(t, "la ficha"));

    static string PromptReceta(TareaAgente t, int raciones, List<string> maestro, string? rutaFoto)
    {
        var origen = rutaFoto == null
            ? $"Escribe la receta «{t.Entrada}»{(string.IsNullOrWhiteSpace(t.Notas) ? "" : $". Indicaciones del usuario: {t.Notas}")}."
            : $"Lee la imagen {rutaFoto} con la herramienta Read. Contiene una receta (puede estar en inglés u otro idioma, en una página de libro, una captura o una nota a mano). Transcríbela fielmente y adáptala al castellano: traduce nombres de ingredientes a los usados en España, convierte unidades imperiales a métricas (cups, oz, lb, °F → g, ml, °C) y redondea con sentido. Si la imagen no contiene una receta legible, deja «nombre» vacío y explica en «mensaje» qué ves.{(string.IsNullOrWhiteSpace(t.Notas) ? "" : $" Indicaciones del usuario: {t.Notas}.")}";
        return $"{Contexto}\n\n{origen}\n\n" +
            $"La receta es para {raciones} raciones (somos una familia grande): escala las cantidades a {raciones} raciones salvo que el usuario diga otra cosa, y pon ese número en «raciones». " +
            "Campos: nombre; descripcion (una frase apetecible); raciones; etiquetas (dos a cuatro palabras separadas por comas, por ejemplo: comida, cena, rápido, legumbres, pescado, pasta, arroz, horno, postre); " +
            "ingredientes: lista con nombre (singular, sencillo, sin cantidades ni adjetivos innecesarios: «cebolla», «pechuga de pollo», «aceite de oliva»), cantidad (número o null si es «al gusto»), unidad (g, kg, ml, l, ud, cucharada, cucharadita, diente, hoja, pizca, rama, lata, manojo…; vacía si no aplica), zona de compra (Fruteria: fruta, verdura y hortalizas frescas; Charcuteria: embutidos, quesos y fiambres; Carniceria: carnes y aves; Pescaderia: pescado y marisco; Otros: despensa, lácteos, huevos, pan, congelados, bebidas) y nota (opcional, por ejemplo «picada» o «sin piel»; vacía si no hace falta); " +
            "preparacion (pasos numerados «1. …», uno por línea, claros y completos); mensaje (una frase para el usuario). " +
            (maestro.Count > 0 ? $"Cuando un ingrediente ya exista en la despensa de la app, usa exactamente ese nombre. Nombres que ya existen: {string.Join(", ", maestro)}." : "") +
            (string.IsNullOrWhiteSpace(t.Propuesta) ? "" : Ronda(t, "la receta"));
    }

    public const string EsquemaPelicula = """
        {"type":"object","additionalProperties":false,
         "properties":{"titulo":{"type":"string"},"tituloOriginal":{"type":"string"},"anio":{"type":"integer"},"director":{"type":"string"},
                       "reparto":{"type":"string"},"genero":{"type":"string"},"duracionMin":{"type":"integer"},"sinopsis":{"type":"string"},
                       "curiosidad":{"type":"string"},"posterUrl":{"type":"string"},"mensaje":{"type":"string"}},
         "required":["titulo","tituloOriginal","anio","director","reparto","genero","duracionMin","sinopsis","curiosidad","posterUrl","mensaje"]}
        """;

    public const string EsquemaReceta = """
        {"type":"object","additionalProperties":false,
         "properties":{"nombre":{"type":"string"},"descripcion":{"type":"string"},"raciones":{"type":"integer"},"etiquetas":{"type":"string"},
                       "ingredientes":{"type":"array","items":{"type":"object","additionalProperties":false,
                           "properties":{"nombre":{"type":"string"},"cantidad":{"type":["number","null"]},"unidad":{"type":"string"},
                                         "zona":{"type":"string","enum":["Fruteria","Charcuteria","Carniceria","Pescaderia","Otros"]},"nota":{"type":"string"}},
                           "required":["nombre","cantidad","unidad","zona","nota"]}},
                       "preparacion":{"type":"string"},"mensaje":{"type":"string"}},
         "required":["nombre","descripcion","raciones","etiquetas","ingredientes","preparacion","mensaje"]}
        """;

    /// <summary>Convierte la propuesta del agente en una receta de la app (reutilizando ingredientes existentes).</summary>
    public static async Task<Receta> CrearReceta(AppDb db, JsonObject p)
    {
        var maestro = await db.Ingredientes.ToListAsync();
        var r = new Receta
        {
            Nombre = (p["nombre"]?.GetValue<string>() ?? "Receta").Trim(),
            Descripcion = p["descripcion"]?.GetValue<string>()?.Trim(),
            Raciones = p["raciones"] is JsonValue rv && rv.TryGetValue<int>(out var n) && n > 0 ? n : 12,
            Etiquetas = p["etiquetas"]?.GetValue<string>()?.Trim(),
            Preparacion = p["preparacion"]?.GetValue<string>()?.Trim(),
        };
        int orden = 0;
        foreach (var i in p["ingredientes"] as JsonArray ?? new JsonArray())
        {
            var nombre = i?["nombre"]?.GetValue<string>()?.Trim();
            if (string.IsNullOrWhiteSpace(nombre)) continue;
            var zona = Enum.TryParse<Zona>(i!["zona"]?.GetValue<string>(), true, out var z) ? z : Zona.Otros;
            var ing = maestro.FirstOrDefault(x => string.Equals(x.Nombre, nombre, StringComparison.OrdinalIgnoreCase));
            if (ing == null) { ing = new Ingrediente { Nombre = nombre, Zona = zona }; db.Ingredientes.Add(ing); maestro.Add(ing); }
            decimal? cant = i["cantidad"] is JsonValue cv && cv.TryGetValue<double>(out var d) ? (decimal)Math.Round(d, 2) : null;
            var unidad = i["unidad"]?.GetValue<string>()?.Trim(); var nota = i["nota"]?.GetValue<string>()?.Trim();
            r.Ingredientes.Add(new RecetaIngrediente { Ingrediente = ing, Cantidad = cant, Unidad = string.IsNullOrEmpty(unidad) ? null : unidad, Nota = string.IsNullOrEmpty(nota) ? null : nota, Orden = orden++ });
        }
        db.Recetas.Add(r);
        await db.SaveChangesAsync();
        return r;
    }
}
