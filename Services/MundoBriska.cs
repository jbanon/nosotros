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
    ];

    /// <summary>Las cinco pruebas del maestro Shi y lo demás que lleva China. Se irán abriendo entrega a entrega.</summary>
    public static readonly Apartado[] China =
    [
        new("arcade", "玩", "wán · jugar", "La prueba de los reflejos", "Croquetas al vapor: un palillo, cinco pantallas y demasiadas cosas botando.", "/Mundo/Croquetas", "Reflejos"),
        new("puzzles", "拼", "pīn · juntar", "La prueba de la paciencia", "La Gran Muralla, los guerreros de terracota… pieza a pieza, que así se hicieron.", "/Mundo/Puzzles", "Paciencia"),
        new("murdokus", "案", "àn · caso", "La prueba del olfato", "Alguien ha roto el jarrón Ming. Todos dicen que ya estaba así.", "/Mundo/Murdokus", "Olfato"),
        new("cuentos", "书", "shū · libro", "La prueba del oído", "El Rey Mono, la Serpiente Blanca, Mulan… cuentos de los que no se duerme nadie.", Prueba: "Oído"),
        new("historia", "史", "shǐ · historia", "La prueba de la memoria", "Cuatro mil años de emperadores, inventos y murallas, a cinco minutos el capítulo.", Prueba: "Memoria"),
    ];

    public static readonly Apartado[] ChinaExtras =
    [
        new("musica", "乐", "yuè · música", "La música del patio", "Guzheng, erhu y flauta de bambú para acompañar el viaje."),
    ];

    static string Clave(int usuario) => $"mundo:{usuario}";

    public async Task<HashSet<string>> Hecho(int usuario) =>
        (await cfg.Get(Clave(usuario))).Split(',', StringSplitOptions.RemoveEmptyEntries).ToHashSet();

    /// <summary>Apunta una marca (haber entrado, haber leído algo). Devuelve si era nueva.</summary>
    public async Task<bool> Marcar(int usuario, string marca)
    {
        var h = await Hecho(usuario);
        if (!h.Add(marca)) return false;
        await cfg.Set(Clave(usuario), string.Join(',', h));
        return true;
    }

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
    /// «---» adorno, líneas que empiezan por «—» diálogo; dentro, *cursiva* y **negrita**.
    /// </summary>
    public static string Html(string texto)
    {
        var sb = new StringBuilder();
        foreach (var crudo in texto.Replace("\r", "").Split("\n\n", StringSplitOptions.RemoveEmptyEntries))
        {
            var b = crudo.Trim('\n', ' ');
            if (b.Length == 0) continue;
            if (b == "---") sb.Append("<div class=\"mu-orn\" aria-hidden=\"true\"><i></i></div>");
            else if (b.StartsWith("## ")) sb.Append("<h2>").Append(EnLinea(b[3..])).Append("</h2>");
            else if (b.StartsWith("> ")) sb.Append("<aside class=\"mu-nota\">").Append(EnLinea(string.Join(' ', b.Split('\n').Select(l => l.TrimStart('>', ' '))))).Append("</aside>");
            else sb.Append(b.StartsWith('—') ? "<p class=\"mu-dice\">" : "<p>").Append(EnLinea(string.Join(' ', b.Split('\n').Select(l => l.Trim())))).Append("</p>");
        }
        return sb.ToString();
    }

    static string EnLinea(string s) => Cursiva().Replace(Negrita().Replace(WebUtility.HtmlEncode(s.Trim()), "<b>$1</b>"), "<i>$1</i>");

    [GeneratedRegex(@"\*\*(.+?)\*\*")] private static partial Regex Negrita();
    [GeneratedRegex(@"\*(.+?)\*")] private static partial Regex Cursiva();
}
