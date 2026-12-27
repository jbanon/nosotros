using System.Text.Json;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Formats.Jpeg;
using SixLabors.ImageSharp.Processing;

namespace Love.Services;

/// <summary>"Disfruta la vista": capítulos los domingos y obras sueltas, con recorrido de detalles, los miércoles. Sin caducar.</summary>
public class ArteService(AppDb db, FileStorage files, IWebHostEnvironment env, ILogger<ArteService> log)
{
    public const int LadoGrande = 4096;
    public const int LadoReducido = 1600;
    /// <summary>Primer domingo de publicación.</summary>
    public static readonly DateOnly Estreno = new(2026, 11, 15);

    public string CarpetaEntrada => Path.GetFullPath(Path.Combine(env.ContentRootPath, "App_Data", "entrada", "arte"));

    /// <summary>Imagen de entrada: la de App_Data/entrada/arte o, si no está, la que viene en el repo (Seed/arte-img, ya reducida a 4096).</summary>
    string? Entrada(string fichero)
    {
        foreach (var dir in new[] { CarpetaEntrada, Path.Combine(env.ContentRootPath, "Seed", "arte-img") })
        { var r = Path.Combine(dir, fichero); if (File.Exists(r)) return r; }
        return null;
    }

    public static DateOnly DomingoDe(DateOnly d) => d.AddDays(-(int)d.DayOfWeek);

    static DateOnly MiercolesDesde(DateOnly d) => d.AddDays((3 - (int)d.DayOfWeek + 7) % 7);

    /// <summary>Lo publicado en los últimos siete días (hoy incluido) es "lo de esta semana".</summary>
    public static bool DeEstaSemana(DateOnly fecha, DateOnly hoy) => fecha <= hoy && fecha > hoy.AddDays(-7);

    /// <summary>
    /// Fecha de publicación efectiva de las obras sueltas (las de un capítulo salen con él): la fijada, o el siguiente
    /// miércoles libre, de hoy en adelante, siguiendo el orden de la cola. Al llegar su día la fecha se guarda en la obra:
    /// lo publicado ya no se mueve aunque cambie la cola.
    /// </summary>
    public async Task<Dictionary<int, DateOnly>> Calendario()
    {
        var hoy = Reloj.Hoy;
        var obras = await db.Obras.AsNoTracking().Where(o => o.Activa && o.CapituloId == null).OrderBy(o => o.Orden).ThenBy(o => o.Id)
                                  .Select(o => new { o.Id, o.Publicacion, o.Creada }).ToListAsync();
        var res = obras.Where(o => o.Publicacion != null).ToDictionary(o => o.Id, o => o.Publicacion!.Value);
        var ocupados = res.Values.ToHashSet();
        var primero = MiercolesDesde(hoy < Estreno ? Estreno : hoy);
        foreach (var o in obras.Where(o => o.Publicacion == null))
        {
            // Una obra añadida hoy no sale hoy mismo: da tiempo a terminarla.
            var creada = DateOnly.FromDateTime(Reloj.Local(o.Creada));
            var d = primero;
            while (ocupados.Contains(d) || d <= creada) d = d.AddDays(7);
            res[o.Id] = d; ocupados.Add(d);
            if (d <= hoy) await db.Obras.Where(x => x.Id == o.Id && x.Publicacion == null).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publicacion, d));
        }
        return res;
    }

    /// <summary>
    /// Una sola vez (13/12/2026), al pasar las obras sueltas de los domingos a los miércoles: calcula el calendario como
    /// hasta entonces y deja fijada la fecha de lo ya publicado, para que no cambie ni desaparezca. Las fechas puestas a
    /// mano se guardan en su domingo, que es cuando salían.
    /// </summary>
    public async Task FijarPublicadas()
    {
        var hoy = Reloj.Hoy;
        var obras = await db.Obras.Where(o => o.Activa && o.CapituloId == null).OrderBy(o => o.Orden).ThenBy(o => o.Id).ToListAsync();
        foreach (var o in obras.Where(o => o.Publicacion != null)) o.Publicacion = DomingoDe(o.Publicacion!.Value);
        var ocupados = obras.Where(o => o.Publicacion != null).Select(o => o.Publicacion!.Value).Concat((await CalendarioCapitulos()).Values).ToHashSet();
        var d = Estreno;
        foreach (var o in obras.Where(o => o.Publicacion == null))
        {
            while (ocupados.Contains(d)) d = d.AddDays(7);
            if (d > hoy) break;
            o.Publicacion = d; d = d.AddDays(7);
        }
        await db.SaveChangesAsync();
    }

    // ---------- Calendario de capítulos ----------
    /// <summary>Existe desde que se estrenó el calendario automático (valor: el día del estreno).</summary>
    const string ClaveAuto = "arte:calendario-auto";
    /// <summary>Claves del seed ya importadas alguna vez (los capítulos, con «cap:»). Lo que falte y esté aquí es que se borró a mano.</summary>
    const string ClaveSeed = "arte:seed";

    /// <summary>
    /// Domingo de cada capítulo activo: el fijado o, si no tiene y ya están todas sus obras, el siguiente domingo libre en el
    /// orden de Seed/arte.json (uno por domingo, sin pisar fechas a mano). Al llegar su día la fecha se guarda en el capítulo.
    /// Los capítulos hechos a mano en Admin no entran en la cola: sin fecha siguen en preparación.
    /// </summary>
    public async Task<Dictionary<int, DateOnly>> CalendarioCapitulos()
    {
        var res = (await db.Capitulos.Where(c => c.Activo && c.Publicacion != null).Select(c => new { c.Id, c.Publicacion }).ToListAsync())
            .ToDictionary(c => c.Id, c => DomingoDe(c.Publicacion!.Value));
        if (!await db.Configs.AnyAsync(c => c.Clave == ClaveAuto)) return res;
        var cola = await ColaCapitulos();
        if (cola.Count == 0) return res;
        var hoy = Reloj.Hoy;
        var ocupados = res.Values.Concat(await FechasSueltas()).ToHashSet();
        var primero = DomingoDe(hoy.AddDays(6));   // hoy mismo si es domingo
        // Domingo que pasó sin que nadie lo guardara (servidor parado, nadie entró): es de la cola, desde el último publicado.
        // Si no, el capítulo anunciado saltaba una semana y ese domingo se quedaba vacío.
        var ultimo = (await db.Capitulos.Where(c => c.Publicacion != null && c.Publicacion <= hoy).Select(c => c.Publicacion).ToListAsync()).Max();
        if (ultimo is DateOnly u && DomingoDe(u).AddDays(7) < primero) primero = DomingoDe(u).AddDays(7);
        if (primero < Estreno) primero = Estreno;
        foreach (var (id, creado) in cola)
        {
            // Un capítulo añadido hoy no sale hoy mismo: da tiempo a repasarlo.
            var d = primero;
            while (ocupados.Contains(d) || d <= creado) d = d.AddDays(7);
            res[id] = d; ocupados.Add(d);
            if (d <= hoy) await db.Capitulos.Where(x => x.Id == id && x.Publicacion == null).ExecuteUpdateAsync(s => s.SetProperty(x => x.Publicacion, d));
        }
        return res;
    }

    /// <summary>Días fijados de las obras sueltas (las de la cola salen en miércoles: no estorban a los capítulos).</summary>
    Task<List<DateOnly>> FechasSueltas() =>
        db.Obras.Where(o => o.Activa && o.CapituloId == null && o.Publicacion != null).Select(o => o.Publicacion!.Value).ToListAsync();

    /// <summary>Capítulos del seed activos, sin fecha y con todas sus obras ya importadas, en el orden del seed.</summary>
    async Task<List<(int id, DateOnly creado)>> ColaCapitulos()
    {
        var sin = await db.Capitulos.AsNoTracking().Where(c => c.Activo && c.Publicacion == null && c.Origen != null && c.Obras.Any(o => o.Activa))
                                    .Select(c => new { c.Id, c.Origen, c.Creado }).ToListAsync();
        if (sin.Count == 0) return new();
        var seed = CapitulosSeed(); var conocidas = await ConocidasSeed();
        return sin.Where(c => seed.TryGetValue(c.Origen!, out var s) && s.obras.All(conocidas.Contains))
                  .OrderBy(c => seed[c.Origen!].orden).Select(c => (c.Id, DateOnly.FromDateTime(Reloj.Local(c.Creado)))).ToList();
    }

    /// <summary>
    /// Una sola vez, al estrenar el calendario automático (Javier, 25/12/2026): el primer capítulo pendiente sale ya, en el
    /// último domingo libre, y los demás esperan su turno. Mientras falten obras por importar, lo reintenta el programador.
    /// </summary>
    public async Task EstrenarCalendario()
    {
        if (await db.Configs.AnyAsync(c => c.Clave == ClaveAuto)) return;
        var cola = await ColaCapitulos();
        if (cola.Count == 0 && await db.Capitulos.AnyAsync(c => c.Activo && c.Publicacion == null && c.Origen != null)) return;
        var hoy = Reloj.Hoy;
        if (cola.Count > 0 && hoy >= Estreno)
        {
            var caps = (await CalendarioCapitulos()).Values.ToHashSet(); var sueltas = await FechasSueltas();
            var domingos = new List<DateOnly>();
            for (var x = DomingoDe(hoy); x >= Estreno; x = x.AddDays(-7)) domingos.Add(x);
            var libres = domingos.Where(x => !caps.Contains(x)).ToList();
            var d = libres.Where(x => !sueltas.Contains(x)).Concat(libres).Concat(domingos).First();
            await db.Capitulos.Where(c => c.Id == cola[0].id && c.Publicacion == null).ExecuteUpdateAsync(s => s.SetProperty(c => c.Publicacion, d));
            log.LogInformation("Calendario de capítulos estrenado: el {Id} sale con fecha {Fecha}", cola[0].id, d);
        }
        db.Configs.Add(new Config { Clave = ClaveAuto, Valor = hoy.ToString("yyyy-MM-dd") });
        await db.SaveChangesAsync();
    }

    /// <summary>Adelanta (-1) o retrasa (1) un capítulo aún por salir: cambia su domingo por el del vecino y deja fijados los dos.</summary>
    public async Task MoverCapitulo(int id, int dir)
    {
        var hoy = Reloj.Hoy;
        var futuros = (await CalendarioCapitulos()).Where(kv => kv.Value > hoy).OrderBy(kv => kv.Value).ThenBy(kv => kv.Key).ToList();
        var i = futuros.FindIndex(kv => kv.Key == id); var j = i + Math.Sign(dir);
        if (i < 0 || j < 0 || j >= futuros.Count || i == j) return;
        var a = await db.Capitulos.FindAsync(futuros[i].Key); var b = await db.Capitulos.FindAsync(futuros[j].Key);
        if (a == null || b == null) return;
        (a.Publicacion, b.Publicacion) = (futuros[j].Value, futuros[i].Value);
        await db.SaveChangesAsync();
    }

    /// <summary>Todos los capítulos activos en el orden del índice: por tema y, en cada uno, primero su tour. Sin fecha = en preparación.</summary>
    public async Task<List<(Capitulo cap, DateOnly? fecha)>> Coleccion()
    {
        var cal = await CalendarioCapitulos();
        var caps = await db.Capitulos.AsNoTracking().Include(c => c.Tema).Include(c => c.Obras.Where(o => o.Activa)).ThenInclude(o => o.Paradas).Where(c => c.Activo).ToListAsync();
        return caps.Select(c => (cap: c, fecha: cal.TryGetValue(c.Id, out var f) ? f : (DateOnly?)null))
            .OrderBy(x => x.cap.TemaId == null).ThenBy(x => x.cap.Tema?.Orden).ThenBy(x => x.cap.TemaId).ThenByDescending(x => x.cap.Tipo)
            .ThenBy(x => x.fecha ?? DateOnly.MaxValue).ThenBy(x => x.cap.Id).ToList();
    }

    /// <summary>Imagen de portada de un capítulo: la elegida, la primera obra con paseo o la primera.</summary>
    public static Obra? PortadaDe(Capitulo c) => c.Obras.FirstOrDefault(o => o.Id == c.PortadaObraId) ?? EnOrden(c.Obras).FirstOrDefault();

    /// <summary>Las obras de un capítulo como se enseñan: primero las que tienen paseo.</summary>
    public static List<Obra> EnOrden(IEnumerable<Obra> obras) => obras.OrderBy(o => o.Paradas.Count == 0).ThenBy(o => o.Orden).ThenBy(o => o.Id).ToList();

    /// <summary>Obras sueltas ya publicadas a fecha <paramref name="hoy"/>, de la más reciente a la más antigua.</summary>
    public async Task<List<(Obra obra, DateOnly fecha)>> Publicadas(DateOnly hoy)
    {
        var cal = await Calendario();
        var ids = cal.Where(kv => kv.Value <= hoy).Select(kv => kv.Key).ToList();
        var obras = await db.Obras.Include(o => o.Paradas).Where(o => ids.Contains(o.Id)).ToListAsync();
        return obras.Select(o => (o, cal[o.Id])).OrderByDescending(x => x.Item2).ToList();
    }

    /// <summary>Capítulos ya publicados, del más reciente al más antiguo, con sus obras y paradas.</summary>
    public async Task<List<(Capitulo cap, DateOnly fecha)>> CapitulosPublicados(DateOnly hoy)
    {
        var cal = (await CalendarioCapitulos()).Where(kv => kv.Value <= hoy).ToDictionary();
        var ids = cal.Keys.ToList();
        var caps = await db.Capitulos.Include(c => c.Tema).Include(c => c.Obras.Where(o => o.Activa)).ThenInclude(o => o.Paradas).Where(c => ids.Contains(c.Id)).ToListAsync();
        return caps.Select(c => (c, cal[c.Id])).OrderByDescending(x => x.Item2).ToList();
    }

    /// <summary>Una obra suelta se ve desde su día; la de un capítulo, desde el del capítulo.</summary>
    public async Task<bool> PuedeVer(int obraId, DateOnly hoy, bool admin)
    {
        if (admin) return true;
        var capId = await db.Obras.Where(o => o.Id == obraId).Select(o => o.CapituloId).FirstOrDefaultAsync();
        if (capId is int c) return await PuedeVerCapitulo(c, hoy, false);
        return (await Calendario()).TryGetValue(obraId, out var f) && f <= hoy;
    }

    public async Task<bool> PuedeVerCapitulo(int capId, DateOnly hoy, bool admin) =>
        admin || await db.Capitulos.AnyAsync(c => c.Id == capId && c.Activo && c.Publicacion <= hoy)
              || (await CalendarioCapitulos()).TryGetValue(capId, out var f) && f <= hoy;

    /// <summary>Primer domingo futuro sin capítulo ni obra suelta con ese día fijado a mano.</summary>
    public async Task<DateOnly> ProximoDomingoLibre(DateOnly hoy, int? excepto = null)
    {
        var fijos = (await FechasSueltas()).Concat((await CalendarioCapitulos()).Where(kv => kv.Key != excepto).Select(kv => kv.Value)).ToHashSet();
        var d = DomingoDe(hoy).AddDays(7);
        if (d < Estreno) d = Estreno;
        while (fijos.Contains(d)) d = d.AddDays(7);
        return d;
    }

    /// <summary>Una línea a HTML seguro, con sus **negritas** y *cursivas*.</summary>
    public static string Cursivas(string t)
    {
        var h = System.Net.WebUtility.HtmlEncode(t.Trim());
        h = System.Text.RegularExpressions.Regex.Replace(h, @"\*\*(.+?)\*\*", "<strong>$1</strong>");
        return System.Text.RegularExpressions.Regex.Replace(h, @"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])", "<em>$1</em>");
    }

    /// <summary>Texto de un capítulo a HTML: "## " sección (con ancla), "### " subtítulo, "- " lista, **negrita**, *cursiva*.</summary>
    public static string TextoHtml(string texto, out List<(string id, string titulo)> secciones)
    {
        secciones = new();
        var sb = new System.Text.StringBuilder();
        static string Inline(string t) => Cursivas(t);
        var bloques = new Queue<string>(texto.Replace("\r", "").Split("\n\n", StringSplitOptions.RemoveEmptyEntries));
        while (bloques.Count > 0)
        {
            var b = bloques.Dequeue().Trim('\n');
            if (string.IsNullOrWhiteSpace(b)) continue;
            if (b.StartsWith("## "))
            {
                // "## Título" ocupa solo su línea; lo que siga sin línea en blanco es otro bloque
                var nl = b.IndexOf('\n');
                var t = (nl < 0 ? b[3..] : b[3..nl]).Trim(); var id = "s" + (secciones.Count + 1);
                secciones.Add((id, t));
                sb.Append($"<h2 id=\"{id}\">").Append(Inline(t)).Append("</h2>");
                if (nl >= 0) { var resto = new Queue<string>(); resto.Enqueue(b[(nl + 1)..]); foreach (var x in bloques) resto.Enqueue(x); bloques = resto; }
            }
            else if (b.StartsWith("### "))
            {
                // "### Título" y, si sigue en la línea de abajo sin línea en blanco, su párrafo
                var nl = b.IndexOf('\n');
                sb.Append("<h3>").Append(Inline(nl < 0 ? b[4..] : b[4..nl])).Append("</h3>");
                if (nl >= 0) sb.Append("<p>").Append(Inline(b[(nl + 1)..].Replace('\n', ' '))).Append("</p>");
            }
            else if (b.StartsWith("- "))
            {
                sb.Append("<ul>");
                foreach (var item in System.Text.RegularExpressions.Regex.Split(b, @"(?:^|\n)- ").Where(x => !string.IsNullOrWhiteSpace(x)))
                    sb.Append("<li>").Append(Inline(item.Replace('\n', ' '))).Append("</li>");
                sb.Append("</ul>");
            }
            else if (b.StartsWith("> ")) sb.Append("<blockquote>").Append(Inline(string.Join(' ', b.Split('\n').Select(l => l.TrimStart('>', ' '))))).Append("</blockquote>");
            else sb.Append("<p>").Append(Inline(b.Replace('\n', ' '))).Append("</p>");
        }
        return sb.ToString();
    }

    // ---------- Imágenes ----------
    /// <summary>Guarda la imagen en dos tamaños (máx. 4096 y 1600 px por el lado largo). Devuelve rutas y dimensiones de la grande.</summary>
    public async Task<(string grande, string reducida, int ancho, int alto)> GuardarImagen(Stream origen)
    {
        using var img = await Image.LoadAsync(origen);
        img.Mutate(x => x.AutoOrient());
        Directory.CreateDirectory(Path.Combine(files.Raiz, "arte"));
        var id = Guid.NewGuid().ToString("N");
        string Guardar(int lado, string sufijo, int calidad)
        {
            using var copia = img.Clone(x => { if (Math.Max(img.Width, img.Height) > lado) x.Resize(new ResizeOptions { Mode = ResizeMode.Max, Size = new Size(lado, lado), Sampler = KnownResamplers.Lanczos3 }); });
            var rel = $"arte/{id}-{sufijo}.jpg";
            copia.SaveAsJpeg(Path.Combine(files.Raiz, rel), new JpegEncoder { Quality = calidad });
            return rel;
        }
        var g = Guardar(LadoGrande, "g", 86);
        var r = Guardar(LadoReducido, "r", 82);
        var escala = Math.Min(1.0, (double)LadoGrande / Math.Max(img.Width, img.Height));
        return (g, r, (int)Math.Round(img.Width * escala), (int)Math.Round(img.Height * escala));
    }

    // ---------- Seed ----------
    static (DateTime t, Dictionary<string, (int orden, List<string> obras)> caps)? cacheSeed;
    /// <summary>Capítulos de Seed/arte.json: su orden y las claves de sus obras.</summary>
    Dictionary<string, (int orden, List<string> obras)> CapitulosSeed()
    {
        var t = File.GetLastWriteTimeUtc(Path.Combine(env.ContentRootPath, "Seed", "arte.json"));
        if (cacheSeed is { } c && c.t == t) return c.caps;
        var caps = new Dictionary<string, (int, List<string>)>();
        using var doc = LeerSeed();
        if (doc != null && doc.RootElement.TryGetProperty("capitulos", out var jc))
            foreach (var x in jc.EnumerateArray())
                caps[x.GetProperty("clave").GetString()!] = (caps.Count, x.GetProperty("obras").EnumerateArray().Select(o => o.GetProperty("clave").GetString()!).ToList());
        cacheSeed = (t, caps);
        return caps;
    }

    async Task<HashSet<string>> ConocidasSeed() =>
        ((await db.Configs.AsNoTracking().FirstOrDefaultAsync(c => c.Clave == ClaveSeed))?.Valor ?? "").Split('\n', StringSplitOptions.RemoveEmptyEntries).ToHashSet();

    async Task ApuntarConocidas(HashSet<string> antes)
    {
        var todas = antes.Concat(await db.Obras.Where(o => o.Origen != null).Select(o => o.Origen!).ToListAsync())
                         .Concat(await db.Capitulos.Where(c => c.Origen != null).Select(c => "cap:" + c.Origen).ToListAsync()).ToHashSet();
        if (todas.Count == antes.Count) return;
        var valor = string.Join('\n', todas.Order(StringComparer.Ordinal));
        if (await db.Configs.FindAsync(ClaveSeed) is { } c) c.Valor = valor; else db.Configs.Add(new Config { Clave = ClaveSeed, Valor = valor });
        await db.SaveChangesAsync();
    }

    public record ObraSeed(string Clave, string Fichero, bool Existe, bool Importada);

    JsonDocument? LeerSeed()
    {
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "arte.json");
        return File.Exists(ruta) ? JsonDocument.Parse(File.ReadAllText(ruta)) : null;
    }

    /// <summary>Obras del seed: las sueltas y las de cada capítulo (con la clave del capítulo).</summary>
    static IEnumerable<(JsonElement obra, string? capitulo)> ObrasSeed(JsonDocument doc)
    {
        if (doc.RootElement.TryGetProperty("obras", out var sueltas))
            foreach (var o in sueltas.EnumerateArray()) yield return (o, null);
        if (doc.RootElement.TryGetProperty("capitulos", out var caps))
            foreach (var c in caps.EnumerateArray())
                foreach (var o in c.GetProperty("obras").EnumerateArray()) yield return (o, c.GetProperty("clave").GetString());
    }

    public async Task<List<ObraSeed>> EstadoSeed()
    {
        using var doc = LeerSeed();
        if (doc == null) return new();
        var importadas = (await db.Obras.Where(o => o.Origen != null).Select(o => o.Origen!).ToListAsync()).ToHashSet();
        return ObrasSeed(doc).Select(x =>
        {
            var clave = x.obra.GetProperty("clave").GetString()!; var fichero = x.obra.GetProperty("fichero").GetString()!;
            return new ObraSeed(clave, fichero, Entrada(fichero) != null, importadas.Contains(clave));
        }).ToList();
    }

    static string? S(JsonElement e, string k) => e.TryGetProperty(k, out var x) && x.ValueKind == JsonValueKind.String ? x.GetString() : null;

    static TipoCapitulo TipoDe(JsonElement c) => S(c, "tipo") == "tour" ? TipoCapitulo.Tour : TipoCapitulo.Autor;
    static int? TemaDe(JsonElement c, Dictionary<string, TemaArte> temas) => S(c, "tema") is string k && temas.TryGetValue(k, out var t) ? t.Id : null;

    /// <summary>Crea los temas de Seed/arte.json que falten y los devuelve por su clave.</summary>
    async Task<Dictionary<string, TemaArte>> AsegurarTemas(JsonDocument doc)
    {
        var temas = await db.Temas.Where(t => t.Origen != null).ToDictionaryAsync(t => t.Origen!);
        if (!doc.RootElement.TryGetProperty("temas", out var jt)) return temas;
        var orden = 0;
        foreach (var t in jt.EnumerateArray())
        {
            var clave = t.GetProperty("clave").GetString()!; orden++;
            if (!temas.ContainsKey(clave)) db.Temas.Add(temas[clave] = new TemaArte { Origen = clave, Nombre = S(t, "nombre") ?? clave, Orden = orden });
        }
        await db.SaveChangesAsync();
        return temas;
    }

    /// <summary>Una sola vez, al estrenar los temas: los crea y coloca en el suyo los capítulos que ya estaban importados.</summary>
    public async Task EstrenarTemas()
    {
        using var doc = LeerSeed();
        if (doc == null) return;
        var temas = await AsegurarTemas(doc);
        if (!doc.RootElement.TryGetProperty("capitulos", out var jc)) return;
        var caps = await db.Capitulos.Where(c => c.Origen != null && c.TemaId == null).ToDictionaryAsync(c => c.Origen!);
        foreach (var c in jc.EnumerateArray())
            if (caps.TryGetValue(c.GetProperty("clave").GetString()!, out var cap)) { cap.Tipo = TipoDe(c); cap.TemaId = TemaDe(c, temas); }
        await db.SaveChangesAsync();
    }

    /// <summary>
    /// Importa de Seed/arte.json los capítulos que no existan aún y las obras (sueltas o de capítulo) cuya imagen esté
    /// en App_Data/entrada/arte o en Seed/arte-img. Se puede repetir: lo ya importado se salta (por su clave).
    /// Con <paramref name="auto"/> (al arrancar y cada hora) tampoco vuelve a traer lo que Javi haya borrado; el botón de Admin, sí.
    /// </summary>
    public async Task<int> ImportarSeed(bool auto = false)
    {
        await importando.WaitAsync();   // de una en una: dos a la vez duplicarían obras
        try
        {
            var conocidas = await ConocidasSeed();
            var n = await Importar(auto ? conocidas : new());
            await ApuntarConocidas(conocidas);
            return n;
        }
        finally { importando.Release(); }
    }

    static readonly SemaphoreSlim importando = new(1, 1);
    public static bool Importando => importando.CurrentCount == 0;

    async Task<int> Importar(HashSet<string> saltar)
    {
        using var doc = LeerSeed();
        if (doc == null) return 0;
        var temas = await AsegurarTemas(doc);
        // Capítulos (sin fecha: toman su domingo solos, ver CalendarioCapitulos)
        var caps = await db.Capitulos.Where(c => c.Origen != null).ToDictionaryAsync(c => c.Origen!);
        if (doc.RootElement.TryGetProperty("capitulos", out var jc))
            foreach (var c in jc.EnumerateArray())
            {
                var clave = c.GetProperty("clave").GetString()!;
                if (caps.ContainsKey(clave) || saltar.Contains("cap:" + clave)) continue;
                var texto = S(c, "texto");
                if (S(c, "textoFichero") is string tf && File.Exists(Path.Combine(env.ContentRootPath, "Seed", tf)))
                    texto = await File.ReadAllTextAsync(Path.Combine(env.ContentRootPath, "Seed", tf));
                var cap = new Capitulo { Origen = clave, Artista = S(c, "artista") ?? clave, Titulo = S(c, "titulo") ?? S(c, "artista") ?? clave,
                                         Fechas = S(c, "fechas"), Entradilla = S(c, "entradilla"), Texto = texto ?? "",
                                         Tipo = TipoDe(c), TemaId = TemaDe(c, temas) };
                db.Capitulos.Add(cap); await db.SaveChangesAsync();
                caps[clave] = cap;
                log.LogInformation("Capítulo importado: {Titulo}", cap.Titulo);
            }

        var importadas = (await db.Obras.Where(o => o.Origen != null).Select(o => o.Origen!).ToListAsync()).ToHashSet();
        var nuevas = new HashSet<string>();
        int orden = (await db.Obras.MaxAsync(o => (int?)o.Orden) ?? 0), n = 0;
        foreach (var (e, capClave) in ObrasSeed(doc))
        {
            var clave = e.GetProperty("clave").GetString()!;
            var ruta = Entrada(e.GetProperty("fichero").GetString()!);
            if (importadas.Contains(clave) || saltar.Contains(clave) || ruta == null || capClave != null && !caps.ContainsKey(capClave)) continue;
            string g, r; int w, h;
            try { await using var fs = File.OpenRead(ruta); (g, r, w, h) = await GuardarImagen(fs); }
            catch (Exception ex) { log.LogError(ex, "No se pudo importar la imagen {Ruta}", ruta); continue; }
            var o = new Obra
            {
                Origen = clave, Titulo = S(e, "titulo") ?? clave, Autor = S(e, "autor"), Anio = S(e, "anio"), Museo = S(e, "museo"),
                FuenteUrl = S(e, "fuente"), Licencia = S(e, "licencia"), Intro = S(e, "intro"), FraseMia = S(e, "frase"),
                ImagenPath = g, ReducidaPath = r, Ancho = w, Alto = h, Orden = ++orden,
                Publicacion = capClave == null && DateOnly.TryParse(S(e, "publicacion"), out var pub) ? pub : null,
                CapituloId = capClave != null && caps.TryGetValue(capClave, out var cp) ? cp.Id : null,
            };
            int i = 0;
            if (e.TryGetProperty("paradas", out var ps))
                foreach (var p in ps.EnumerateArray())
                    o.Paradas.Add(new ParadaObra
                    {
                        Orden = i++, X = p.GetProperty("x").GetDouble(), Y = p.GetProperty("y").GetDouble(),
                        Zoom = p.TryGetProperty("zoom", out var z) ? z.GetDouble() : 3,
                        Titulo = p.GetProperty("titulo").GetString() ?? "", Texto = p.GetProperty("texto").GetString() ?? "",
                    });
            db.Obras.Add(o);
            await db.SaveChangesAsync();
            n++; nuevas.Add(clave);
            log.LogInformation("Obra importada: {Titulo} ({W}x{H}, {N} paradas)", o.Titulo, w, h, o.Paradas.Count);
        }
        // Portadas: la obra indicada en el seed, recién importada (después manda lo que elija Javi)
        if (doc.RootElement.TryGetProperty("capitulos", out var jc2))
            foreach (var c in jc2.EnumerateArray())
                if (S(c, "portada") is string pc && nuevas.Contains(pc) && caps.TryGetValue(c.GetProperty("clave").GetString()!, out var cap) && cap.PortadaObraId == null)
                    cap.PortadaObraId = await db.Obras.Where(o => o.Origen == pc).Select(o => (int?)o.Id).FirstOrDefaultAsync();
        await db.SaveChangesAsync();
        return n;
    }
}

/// <summary>Al arrancar y cada hora: importa lo que falte de Seed/arte.json y fija la fecha de lo que sale hoy, aunque no entre nadie.</summary>
public class ArteProgramador(IServiceScopeFactory scopes, ILogger<ArteProgramador> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try { await Task.Delay(TimeSpan.FromSeconds(5), ct); } catch (OperationCanceledException) { return; }
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                var arte = scope.ServiceProvider.GetRequiredService<ArteService>();
                var n = await arte.ImportarSeed(auto: true);
                if (n > 0) log.LogInformation("Arte: {N} obras importadas solas", n);
                await arte.EstrenarCalendario();
                await arte.Calendario();
                await arte.CalendarioCapitulos();
            }
            catch (Exception e) { log.LogError(e, "No se pudo poner al día el arte"); }
        }
        while (await timer.WaitForNextTickAsync(ct).ConfigureAwait(false));
    }
}
