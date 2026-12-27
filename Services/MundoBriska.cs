using System.Net;
using System.Text;
using System.Text.RegularExpressions;

namespace Love.Services;

/// <summary>
/// «Briska por el mundo» (Javier, 2026-12-27): Briska viaja con el pasaporte de las mil huellas y cada país es un apartado entero.
/// Aquí viven el catálogo (paradas, apartados de cada país, lecturas) y lo que lleva hecho cada uno (Config «mundo:{id}», marcas
/// separadas por comas). Los textos están en Seed/mundo. Diseño y criterios: .arq/decisiones.md → «Briska por el mundo».
/// </summary>
public partial class MundoBriska(IWebHostEnvironment env, ConfigService cfg)
{
    /// <summary>Un apartado de un país. <paramref name="Sello"/> es el carácter de su sello; sin <paramref name="Url"/>, aún no está abierto.</summary>
    public record Apartado(string Id, string Sello, string Lectura, string Titulo, string Texto, string? Url = null, string? Prueba = null);

    /// <summary>Algo que se lee: la carta de la Hermandad o un capítulo del diario de Bripulgosa.</summary>
    public record Lectura(string Id, string Fichero, string Tipo, string Titulo, string Sobre, string Sello, string Boton, string Volver);

    public const string Visto = "visto", Carta = "carta", ChinaLlegada = "china-llegada";
    /// <summary>Prueba superada: «china-» + el id del apartado.</summary>
    public const string ChinaArcade = "china-arcade";

    public static readonly Lectura[] Lecturas =
    [
        new(Carta, "carta.md", "carta", "La carta de la Hermandad", "Llegó con lacre, con membrete y con un mordisco", "信", "Acepto la misión", "/Mundo"),
        new(ChinaLlegada, "china/llegada.md", "diario", "De cómo llegamos a China sin billete", "Diario de Bripulgosa · China, día 1", "到", "Hemos llegado", "/Mundo/China"),
        new(ChinaDespedida, "china/sello.md", "diario", "De cómo nos sellaron el pasaporte", "Diario de Bripulgosa · China, último día", "中国", "Sellado", "/Mundo"),
        // Los cuentos del maestro Shi (la prueba del oído): los cuenta él, los apunta Bripulgosa y Briska interrumpe
        Cuento("nian", "El monstruo de la última noche", "Por qué el Año Nuevo es rojo y hace tanto ruido"),
        Cuento("carrera", "La gran carrera", "Doce animales, un río y un perro que se entretuvo"),
        Cuento("mulan", "La balada de Mulan", "La canción de verdad: sin dragón y sin grillo"),
        Cuento("tejedora", "El pastor y la tejedora", "Dos estrellas, un río de plata y todas las urracas del mundo"),
        Cuento("serpiente", "La Serpiente Blanca", "Un paraguas prestado en el Lago del Oeste"),
        Cuento("reymono", "El Rey Mono", "De cómo un mono de piedra puso el cielo patas arriba"),

        // La historia de China en ocho ratos (la prueba de la memoria), con sus fotos y obras
        Historia("huesos", "Preguntas en un hueso", "Los reyes Shang, los adivinos y la escritura más antigua de China"),
        Historia("emperador", "El hombre que quiso durar para siempre", "El Primer Emperador y su ejército de barro"),
        Historia("seda", "El camino que nadie llamó así", "Zhang Qian, los camellos y la Ruta de la Seda"),
        Historia("inventos", "Cuatro inventos y un susto", "Papel, imprenta, brújula y pólvora"),
        Historia("muralla", "La muralla que son muchas", "Tres mentiras y una verdad sobre la Gran Muralla"),
        Historia("tang", "Cuando los funcionarios eran poetas", "La China de los Tang, Li Bai y Du Fu"),
        Historia("zhenghe", "Los barcos del tesoro", "El almirante Zheng He y una jirafa que pasó por otra cosa"),
        Historia("ciudad", "La casa del maestro Shi", "La Ciudad Prohibida, de Yongle al último emperador"),
    ];

    public const string ChinaHistoria = "china-historia";
    static Lectura Historia(string id, string titulo, string sobre) => new("china-historia-" + id, $"china/historia/{id}.md", "historia", titulo, sobre, "史", "Me lo sé", "/Mundo/Historia");
    public static IEnumerable<Lectura> Capitulos => Lecturas.Where(l => l.Tipo == "historia");
    /// <summary>Las tandas de lecturas que son una prueba: tipo → (marca de prueba superada, Briska que dan).</summary>
    public static (string Marca, string Premio)? Tanda(string tipo) => tipo switch { "cuento" => (ChinaCuentos, "panda"), "historia" => (ChinaHistoria, "reymono"), _ => null };

    public const string ChinaCuentos = "china-cuentos";
    /// <summary>Las cinco pruebas superadas: sello de China en el pasaporte (y la Briska Emperatriz). La despedida solo se lee con el sello.</summary>
    public const string ChinaSello = "china-sello", ChinaDespedida = "china-despedida";
    public static bool CincoPruebas(HashSet<string> hecho) => China.Where(a => a.Prueba != null).All(a => hecho.Contains("china-" + a.Id));
    static Lectura Cuento(string id, string titulo, string sobre) => new("china-cuento-" + id, $"china/cuentos/{id}.md", "cuento", titulo, sobre, "书", "Lo he escuchado", "/Mundo/Cuentos");
    public static IEnumerable<Lectura> Cuentos => Lecturas.Where(l => l.Tipo == "cuento");

    /// <summary>Las cinco pruebas del maestro Shi y lo demás que lleva China. Se irán abriendo entrega a entrega.</summary>
    public static readonly Apartado[] China =
    [
        new("arcade", "玩", "wán · jugar", "La prueba de los reflejos", "Croquetas al vapor: un palillo, cinco pantallas y demasiadas cosas botando.", "/Mundo/Croquetas", "Reflejos"),
        new("puzzles", "拼", "pīn · juntar", "La prueba de la paciencia", "La Gran Muralla, los guerreros de terracota… pieza a pieza, que así se hicieron.", "/Mundo/Puzzles", "Paciencia"),
        new("murdokus", "案", "àn · caso", "La prueba del olfato", "Alguien ha roto el jarrón Ming. Todos dicen que ya estaba así.", "/Mundo/Murdokus", "Olfato"),
        new("cuentos", "书", "shū · libro", "La prueba del oído", "El Rey Mono, la Serpiente Blanca, Mulan… cuentos de los que no se duerme nadie.", "/Mundo/Cuentos", "Oído"),
        new("historia", "史", "shǐ · historia", "La prueba de la memoria", "Cuatro mil años de emperadores, inventos y murallas, a cinco minutos el capítulo.", "/Mundo/Historia", "Memoria"),
    ];

    public static readonly Apartado[] ChinaExtras =
    [
        new("musica", "乐", "yuè · música", "La música del patio", "Erhu, gaohu y guqin: seis piezas de las de siempre para acompañar el viaje.", "/Mundo/Musica"),
    ];

    static string Clave(int usuario) => $"mundo:{usuario}";

    public async Task<HashSet<string>> Hecho(int usuario) =>
        (await cfg.Get(Clave(usuario))).Split(',', StringSplitOptions.RemoveEmptyEntries).ToHashSet();

    /// <summary>Apunta una marca (haber entrado, haber leído algo). Devuelve si era nueva.</summary>
    public async Task<bool> Marcar(int usuario, string marca)
    {
        // Leer, añadir y guardar de uno en uno por persona: dos envíos casi a la vez no se pisan la lista
        var cerrojo = Cerrojos.GetOrAdd(usuario, _ => new SemaphoreSlim(1, 1));
        await cerrojo.WaitAsync();
        try
        {
            var h = await Hecho(usuario);
            if (!h.Add(marca)) return false;
            await cfg.Set(Clave(usuario), string.Join(',', h));
            return true;
        }
        finally { cerrojo.Release(); }
    }
    static readonly System.Collections.Concurrent.ConcurrentDictionary<int, SemaphoreSlim> Cerrojos = new();

    /// <summary>¿Hay que enseñarle el aviso de novedad? Solo hasta que entra por primera vez.</summary>
    public async Task<bool> Nuevo(int usuario) => !(await Hecho(usuario)).Contains(Visto);

    public static Lectura? LecturaDe(string? id) => Lecturas.FirstOrDefault(l => l.Id == id);

    /// <summary>El texto de una lectura, ya en HTML, y los minutos que lleva leerla.</summary>
    public (string Html, int Minutos) Texto(Lectura l)
    {
        var ruta = Path.Combine(env.ContentRootPath, "Seed", "mundo", l.Fichero.Replace('/', Path.DirectorySeparatorChar));
        var texto = File.Exists(ruta) ? File.ReadAllText(ruta) : "";
        var palabras = texto.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length;
        return (Html(texto), Math.Max(1, (int)Math.Round(palabras / 190.0)));
    }

    /// <summary>
    /// Texto de Seed/mundo → HTML seguro. Bloques separados por una línea en blanco: «## » título, «&gt; » nota al margen de Bripulgosa,
    /// «---» adorno, «![pie | crédito](/img/…)» foto, líneas que empiezan por «—» diálogo; dentro, *cursiva* y **negrita**.
    /// </summary>
    public static string Html(string texto)
    {
        var sb = new StringBuilder();
        foreach (var crudo in texto.Replace("\r", "").Split("\n\n", StringSplitOptions.RemoveEmptyEntries))
        {
            var b = crudo.Trim('\n', ' ');
            if (b.Length == 0) continue;
            if (Foto().Match(b) is { Success: true } f)
            {
                sb.Append("<figure class=\"mu-foto\"><img src=\"").Append(WebUtility.HtmlEncode(f.Groups[3].Value)).Append("\" alt=\"\" loading=\"lazy\" /><figcaption>")
                  .Append(EnLinea(f.Groups[1].Value));
                if (f.Groups[2].Success) sb.Append("<small>").Append(WebUtility.HtmlEncode(f.Groups[2].Value.Trim())).Append("</small>");
                sb.Append("</figcaption></figure>");
            }
            else if (b == "---") sb.Append("<div class=\"mu-orn\" aria-hidden=\"true\"><i></i></div>");
            else if (b.StartsWith("## ")) sb.Append("<h2>").Append(EnLinea(b[3..])).Append("</h2>");
            else if (b.StartsWith("> ")) sb.Append("<aside class=\"mu-nota\">").Append(EnLinea(string.Join(' ', b.Split('\n').Select(l => l.TrimStart('>', ' '))))).Append("</aside>");
            else sb.Append(b.StartsWith('—') ? "<p class=\"mu-dice\">" : "<p>").Append(EnLinea(string.Join(' ', b.Split('\n').Select(l => l.Trim())))).Append("</p>");
        }
        return sb.ToString();
    }

    static string EnLinea(string s) => Cursiva().Replace(Negrita().Replace(WebUtility.HtmlEncode(s.Trim()), "<b>$1</b>"), "<i>$1</i>");

    /// <summary>«![pie de foto | autor y licencia](/img/…)»: una foto con su pie y su crédito.</summary>
    [GeneratedRegex(@"^!\[([^|\]]+)(?:\|([^\]]+))?\]\((/img/[\w/.\-]+)\)$")] private static partial Regex Foto();
    [GeneratedRegex(@"\*\*(.+?)\*\*")] private static partial Regex Negrita();
    [GeneratedRegex(@"\*(.+?)\*")] private static partial Regex Cursiva();
}
