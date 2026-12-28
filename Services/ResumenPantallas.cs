using Love.Models;
using Love.Pages.Juegos;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Las pantallas de «Nuestro 2026» de una persona: hasta doce uvas (diez suyas y dos de toda la casa), entre la portada y el cierre. Cada una sale
/// solo si hay datos. En las de la casa no hay clasificación: solo totales y un premio para cada uno (Javier: nada de comparaciones que piquen).
/// </summary>
public class ResumenPantallas(Love.Data.AppDb db, Briskas briskas, Marrones marrones, ResumenAnual resumen, MundoBriska mundo)
{
    public const int Uvas = 12;
    /// <param name="Tipo">cómo se pinta: cifra · barras · lista · briskas · adviento · cuadros · caras · casa · podio</param>
    /// <param name="Tono">colores de la pantalla (ver css/resumen.css)</param>
    public record Pantalla(string Tipo, string Tono, string Sobre, string Titulo, string? Texto = null, int Cifra = 0, string? Unidad = null)
    {
        public List<Linea> Lineas { get; init; } = [];
        public List<int> Numeros { get; init; } = [];
    }
    /// <param name="Pct">largo de la barra (0-100) o tamaño</param>
    public record Linea(string Titulo, string Dato, string? Emoji = null, string? Img = null, string? Color = null, string? Nota = null, int Pct = 0, bool Oro = false);
    public record Historia(string Nombre, string Slug, string Cara, List<Pantalla> Pantallas, int Comidas, bool Congelado, bool EnChina);

    record Persona(int Id, string Nombre, Rol Rol);
    async Task<List<Persona>> Familia()
    {
        var orden = Marrones.Gente.Select((g, i) => (g.Slug, i)).ToDictionary(x => x.Slug, x => x.i);
        return (await db.Usuarios.AsNoTracking().Where(u => u.Rol != Rol.Invitado).ToListAsync())
            .Select(u => new Persona(u.Id, u.Nombre, u.Rol)).OrderBy(u => orden.GetValueOrDefault(Marrones.SlugDe(u.Rol) ?? "", 99)).ToList();
    }

    static string P(int n, string uno, string varios) => n == 1 ? $"1 {uno}" : $"{n:N0} {varios}";
    static string Unir(IReadOnlyList<string> l) => l.Count switch { 0 => "", 1 => l[0], _ => string.Join(", ", l.Take(l.Count - 1)) + " y " + l[^1] };
    static string Dia(string? f) => DateTime.TryParse(f, out var d) ? d.ToString("d 'de' MMMM") : "";

    public async Task<Historia?> De(Rol rol)
    {
        var gente = await Familia();
        if (gente.FirstOrDefault(g => g.Rol == rol) is not { } yo || Marrones.SlugDe(rol) is not { } slug) return null;
        var foto = await resumen.Ver();
        var d = foto.Gente.GetValueOrDefault(yo.Id) ?? new();
        var pedorra = await resumen.VerPedorra();
        var mias = Briskas.Todas.Concat(Briskas.Especiales).Concat(Briskas.DelMundo).Where(b => d.Briskas.Contains(b.Id) && Briskas.Visible(b, pedorra)).ToList();

        var l = new List<Pantalla>();
        void Si(bool hay, Func<Pantalla> p) { if (hay) l.Add(p()); }

        Si(d.Partidas > 0, () => new("cifra", "uva", "Has jugado", d.Partidas switch
        {
            1 => "Una. Pero qué una.", < 20 => "Calentando los dedos.", < 100 => "Y alguna más que no cuenta porque «esa era de prueba».",
            < 400 => "Briska llevaba la cuenta con las patas. Se quedó sin patas.", _ => "El móvil ha pedido vacaciones por escrito.",
        }, string.Join(" ", new[] { d.Juegos.Count > 1 && d.Dias > 1 ? $"A {d.Juegos.Count} juegos distintos, en {d.Dias} días." : d.Dias > 1 ? $"En {d.Dias} días." : "",
                d.Racha > 2 ? $"Tu racha más larga: {d.Racha} días seguidos." : "" }.Where(x => x != "")), d.Partidas, d.Partidas == 1 ? "partida" : "partidas"));

        Si(d.Juegos.Count > 1, () => new("barras", "cava", "Tu juego del año", d.Juegos[0].Juego, d.Juegos[0].N > 20 ? "Si se gastara de tanto abrirlo, ya iría por el tercero." : "Lo tuyo ha sido un flechazo.")
        {
            Lineas = d.Juegos.Take(5).Select(j => new Linea(j.Juego, P(j.N, "vez", "veces"), j.Emoji, Pct: Math.Max(8, 100 * j.N / d.Juegos[0].N))).ToList(),
        });

        var marcasMias = d.Records.Where(r => Marcas.Buscar(r.Juego) != null).Take(4).ToList();
        Si(marcasMias.Count > 0, () => new("lista", "coral", "Tus mejores marcas", marcasMias.Count == 1 ? "Queda escrito" : "Quedan escritas",
            marcasMias.Any(r => r.DeLaCasa) ? "Las de la corona son el récord de la casa. Se puede presumir un rato." : "Que conste en acta, por si alguien pregunta.")
        {
            Lineas = marcasMias.Select(r => { var j = Marcas.Buscar(r.Juego)!; return new Linea(j.Nombre, RecordsModel.Valor(j.Formato, r.Valor), j.Emoji, Nota: Dia(r.Fecha), Oro: r.DeLaCasa); }).ToList(),
        });

        var cabeza = new List<Linea>();
        if (d.Murdokus > 0) cabeza.Add(new(d.Murdokus == 1 ? "murdoku resuelto" : "murdokus resueltos", $"{d.Murdokus}", "🔍"));
        if (d.Criptofrases > 0) cabeza.Add(new(d.Criptofrases == 1 ? "criptofrase descifrada" : "criptofrases descifradas", $"{d.Criptofrases}", "🔐"));
        if (d.Ajedrez > 0) cabeza.Add(new(d.Ajedrez == 1 ? "problema de ajedrez" : "problemas de ajedrez", $"{d.Ajedrez}", "♟️"));
        if (d.LetrasCrucigrama > 0) cabeza.Add(new(d.LetrasCrucigrama == 1 ? "letra en los crucigramas" : "letras en los crucigramas", $"{d.LetrasCrucigrama:N0}", "✏️"));
        if (d.Marrones > 0) cabeza.Add(new(d.Marrones == 1 ? "marrón de casa pensado" : "marrones de casa pensados", $"{d.Marrones}", "🤔", Nota: d.Cartas > 0 ? P(d.Cartas, "carta ganada", "cartas ganadas") : null));
        if (d.CapitulosBorron > 0) cabeza.Add(new(d.CapitulosBorron == 1 ? "capítulo de El Borrón" : "capítulos de El Borrón", $"{d.CapitulosBorron}", "🖋️"));
        if (d.Pildoras > 0) cabeza.Add(new(d.Pildoras == 1 ? "píldora de francés" : "píldoras de francés", $"{d.Pildoras}", "🥐"));
        Si(cabeza.Count > 0, () => new("lista", "azul", "De cabeza", d.Murdokus > 0 ? "Caso cerrado" : "Con lo bien que se está sin pensar",
            d.Murdokus > 0 ? "Briska era sospechosa en casi todos. Tenía migas en el bigote." : "Y aun así, mira.") { Lineas = cabeza.Take(5).ToList() });

        Si(d.Casillas.Count > 0, () => new("adviento", "vino", "Diciembre, de casilla en casilla", d.Casillas.Count >= 24 ? "Las veinticuatro" : $"{d.Casillas.Count} de 24",
            Unir([.. new[] { d.CasillasResueltas > 0 ? P(d.CasillasResueltas, "casilla resuelta", "casillas resueltas") : "", d.Corazones > 0 ? P(d.Corazones, "corazón ganado con las viñetas", "corazones ganados con las viñetas") : "" }.Where(x => x != "")]) is { Length: > 0 } t ? t + "." : null)
            { Numeros = d.Casillas });
        Si(d.CasillasPreparadas > 0 || d.ObrasColgadas > 0, () => new("lista", "vino", "Entre bambalinas", "Lo que has preparado", "Todo eso no sale solo. Bueno, ahora un poco sí.")
        {
            Lineas = new[]
            {
                (N: d.CasillasPreparadas, T: "casillas de adviento", E: "🎄"), (N: d.ObrasColgadas, T: "obras colgadas en Arte", E: "🖼️"),
                (N: d.CapitulosColgados, T: "capítulos de Arte", E: "📖"), (N: d.FrasesVinetas, T: "viñetas con tu frase", E: "💬"),
            }.Where(x => x.N > 1).Select(x => new Linea(x.T, $"{x.N}", x.E)).ToList(),
        });

        Si(d.Tiradas > 0 || mias.Count > 0, () =>
        {
            var faltan = Briskas.Total - Briskas.Fundadoras.Length - mias.Count;   // cuántas, sin decir cuáles
            return new("briskas", "menta", d.Tiradas > 0 ? $"{P(d.Tiradas, "tirada", "tiradas")} de dado{(d.Seises > 0 ? " · " + P(d.Seises, "premio", "premios") : "")}" : "Tu colección",
                mias.Count == 0 ? "La cara de Briska se resiste" : P(mias.Count, "Briska nueva", "Briskas nuevas"),
                mias.Count == 0 ? "Está mirando desde debajo del sofá. En 2027 sale, que hay jamón."
                    : faltan > 0 ? $"{(faltan == 1 ? "Queda 1" : $"Quedan {faltan}")} por descubrir. No vamos a decir cuáles." : "Las tienes todas. Se ha llamado a la prensa.")
            {
                Lineas = mias.Select(b => briskas.De(b, slug)).Select(b => new Linea(b.Nombre, "", Img: briskas.Imagen(b))).Where(b => b.Img != null).Take(12).ToList(),   // más de doce no caben
            };
        });

        var manos = new List<Linea>();
        if (d.PantallasBola > 0) manos.Add(new(d.PantallasBola == 1 ? "pantalla de Briskabola" : "pantallas de Briskabola", $"{d.PantallasBola}", "🏀"));
        if (d.PantallasCaos > 0) manos.Add(new(d.PantallasCaos == 1 ? "pantalla de Caos familiar" : "pantallas de Caos familiar", $"{d.PantallasCaos}", "💥"));
        if (d.Puzzles > 0) manos.Add(new(d.Puzzles == 1 ? "puzzle terminado" : "puzzles terminados", $"{d.Puzzles}", "🧩"));
        if (d.PiezasCasa > 0) manos.Add(new(d.PiezasCasa == 1 ? "pieza en el puzzle de la casa" : "piezas en el puzzle de la casa", $"{d.PiezasCasa}", "🖐️"));
        if (d.CriasBolsillo > 0) manos.Add(new(d.CriasBolsillo == 1 ? "Briska de bolsillo criada" : "Briskas de bolsillo criadas", $"{d.CriasBolsillo}", "🥚"));
        Si(manos.Count > 0, () => new("lista", "cava", "Con las manos", "Pasito a pasito", "Y ni una pieza debajo del sofá. Que sepamos.") { Lineas = manos });

        Si(d.Obras + d.Capitulos > 0, () => new("cuadros", "coral", "Disfruta la vista", d.Obras > 0 ? P(d.Obras, "obra mirada de cerca", "obras miradas de cerca") : P(d.Capitulos, "capítulo", "capítulos"),
            d.Obras > 0 && d.Capitulos > 0 ? $"Y {P(d.Capitulos, "capítulo leído", "capítulos leídos")}. Sin colas, sin audioguía y en zapatillas." : "Sin colas, sin audioguía y en zapatillas.") { Numeros = d.Cuadros });

        var rivales = d.CaraACara.Where(x => gente.Any(g => g.Id == x.Key)).OrderByDescending(x => x.Value).ToList();
        var juntos = rivales.Sum(x => x.Value);
        Si(juntos + d.Galas > 0, () => new("caras", "uva", "Cara a cara", juntos > 0 ? P(juntos, "partida contra alguien de casa", "partidas contra gente de casa") : P(d.Galas, "Gran Fiesta", "Grandes Fiestas"),
            Unir([.. new[] { d.DuelosGanados > 0 ? P(d.DuelosGanados, "victoria", "victorias") : "", juntos > 0 && d.Galas > 0 ? P(d.Galas, "Gran Fiesta de Briska", "Grandes Fiestas de Briska") : "" }.Where(x => x != "")]) is { Length: > 0 } t
                ? t + ". Y la cena, después, tan amigos." : "Y la cena, después, tan amigos.")
        {
            Lineas = rivales.Select(x => gente.First(g => g.Id == x.Key) is var g ? new Linea(g.Nombre, P(x.Value, "vez", "veces"), Img: Cara(g.Rol), Color: Marcas.ColorDe(g.Rol), Pct: 60 + 40 * x.Value / rivales[0].Value) : null!).ToList(),
        });

        var hogar = new List<Linea>();
        if (d.Recetas > 0) hogar.Add(new(d.Recetas == 1 ? "receta en el menú" : "recetas distintas en el menú", $"{d.Recetas}", "🍲"));
        if (d.Pelis > 0) hogar.Add(new(d.Pelis == 1 ? "película vista" : "películas vistas", $"{d.Pelis}", "🎬"));
        if (d.Lecturas > 0) hogar.Add(new(d.Lecturas == 1 ? "lectura terminada" : "lecturas terminadas", $"{d.Lecturas}", "📖"));
        if (d.IdeasPedidas > 0) hogar.Add(new(d.IdeasPedidas == 1 ? "idea apuntada" : "ideas apuntadas", $"{d.IdeasPedidas}", "✨"));
        if (d.IdeasHechas > 0) hogar.Add(new(d.IdeasHechas == 1 ? "idea hecha realidad" : "ideas hechas realidad", $"{d.IdeasHechas}", "🛠️"));
        Si(hogar.Count > 0, () => new("lista", "azul", "Y entre partida y partida", "La vida en casa", "Lo de decidir qué se cena no sale aquí. No había sitio.") { Lineas = hogar });

        l = l.Take(Uvas - 2).ToList();
        var total = foto.Gente.Values;
        var bris = total.Sum(x => x.Briskas.Count(b => b != Briskas.Pedorra || pedorra));
        var nuestro = new List<Linea>();
        void Suma(int n, string uno, string varios, string emoji) { if (n > 0) nuestro.Add(new(n == 1 ? uno : varios, $"{n:N0}", emoji)); }
        // En la cuenta de la casa, cada duelo y cada gala una sola vez
        Suma(total.Sum(x => x.Partidas) - total.Sum(x => x.CaraACara.Values.Sum()) / 2 - total.Sum(x => x.Galas) + foto.Galas, "partida", "partidas", "🎮");
        Suma(total.Sum(x => x.Tiradas), "dado tirado", "dados tirados", "🎲");
        Suma(bris, "Briska conseguida", "Briskas conseguidas", "🐾");
        Suma(total.Sum(x => x.Murdokus), "murdoku resuelto", "murdokus resueltos", "🔍");
        Suma(foto.PiezasCasa, "pieza del puzzle de todos", "piezas del puzzle de todos", "🧩");
        Suma(foto.Galas, "Gran Fiesta", "Grandes Fiestas", "🎉");
        Si(nuestro.Count > 0, () => new("casa", "vino", "Entre todos", "Nuestra casa en números", foto.PuzzleCasa ? $"Y el puzzle de la casa, terminado. A {EnLetra(2 * gente.Count)} manos y ninguna pata." : $"A {EnLetra(2 * gente.Count)} manos y cuatro patas.")
        {
            Lineas = nuestro, Numeros = [],
        });
        l.Add(new("podio", "cava", "Un podio como es debido", $"{Mayuscula(EnLetra(gente.Count))} primeros puestos", "Se ha medido con un metro de costura. Todos a la misma altura.") { Lineas = Premios(gente, foto) });

        return new(yo.Nombre, slug, marrones.UrlCara(slug), l, Uvas - l.Count, foto.Fecha != null, (await mundo.Hecho(yo.Id)).Contains(MundoBriska.China.Llegada));
    }

    string? Cara(Rol r) => Marrones.SlugDe(r) is { } s && marrones.UrlCara(s) is { Length: > 0 } u ? u : null;

    /// <summary>Los premios: cada uno con su dato de verdad (y con un mínimo, que «curiosidad sin freno» por un juego sonaría a guasa). Se reparten empezando por lo que más distingue a cada cual; nadie repite y nadie se queda sin el suyo.</summary>
    // Sin premios de Arte ni de nada que sea solo de Javi y Raquel: el podio lo ven también los niños
    static readonly (string Titulo, string Emoji, Func<ResumenAnual.Datos, int> Valor, string Uno, string Varios, int Minimo)[] Catalogo =
    [
        ("Olfato de detective", "🔍", d => d.Murdokus, "murdoku", "murdokus", 2),
        ("Muñeca de oro", "🎲", d => d.Tiradas, "tirada de dado", "tiradas de dado", 4),
        ("Imán de Briskas", "🐾", d => d.Briskas.Count(b => b != Briskas.Pedorra && !Regalos.EsDeRegalo(b)), "Briska", "Briskas", 1),
        ("Paciencia infinita", "🧩", d => d.Puzzles, "puzzle", "puzzles", 1),
        ("Bote perfecto", "🏀", d => d.PantallasBola, "pantalla de Briskabola", "pantallas de Briskabola", 2),
        ("Puntería con goma", "💥", d => d.PantallasCaos, "pantalla de Caos familiar", "pantallas de Caos familiar", 1),
        ("Cabeza bien amueblada", "🤔", d => d.Marrones, "marrón pensado", "marrones pensados", 2),
        ("Alma de la fiesta", "🎉", d => d.CaraACara.Values.Sum() + d.Galas, "partida en compañía", "partidas en compañía", 3),
        ("Jaque y merienda", "♟️", d => d.Ajedrez, "problema de ajedrez", "problemas de ajedrez", 3),
        ("Curiosidad sin freno", "🧭", d => d.Juegos.Count, "juego probado", "juegos probados", 4),
        ("Reloj suizo", "📅", d => d.Dias, "día de juego", "días de juego", 4),
        ("Motor incansable", "🎮", d => d.Partidas, "partida", "partidas", 10),
        ("Letra a letra", "✏️", d => d.LetrasCrucigrama, "letra de crucigrama", "letras de crucigrama", 15),
        ("Mano para las cachorras", "🥚", d => d.CriasBolsillo, "Briska de bolsillo", "Briskas de bolsillo", 1),
    ];

    /// <summary>Para quien casi no ha jugado: promesas, no ceros.</summary>
    static readonly (string T, string E, string D)[] Reserva =
    [
        ("Carta en la manga", "🃏", "se la guarda para 2027"), ("Factor sorpresa", "🎩", "nadie lo ve venir"), ("Calma de campeonato", "🛋️", "sin prisa y con manta"), ("Jugada maestra", "🗝️", "la prepara en secreto"),
    ];

    static readonly string[] Letras = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis"];
    static string EnLetra(int n) => n < Letras.Length ? Letras[n] : $"{n}";
    static string Mayuscula(string t) => char.ToUpper(t[0]) + t[1..];

    List<Linea> Premios(List<Persona> gente, ResumenAnual.Foto foto)
    {
        var dado = new Dictionary<int, (string T, string E, string D)>(); var usados = new HashSet<string>();
        var pares = (from c in Catalogo let max = foto.Gente.Values.Select(c.Valor).DefaultIfEmpty(0).Max() where max > 0
                     from g in gente let v = c.Valor(foto.Gente.GetValueOrDefault(g.Id) ?? new()) where v >= c.Minimo
                     select (c, g, v, p: (double)v / max)).OrderByDescending(x => x.p).ToList();
        // Primero quien menos opciones tiene, para que nadie se quede sin premio porque otro se llevó el único suyo
        foreach (var g in gente.OrderBy(g => pares.Count(x => x.g.Id == g.Id)))
            foreach (var x in pares.Where(x => x.g.Id == g.Id && !usados.Contains(x.c.Titulo)).Take(1))
            { dado[g.Id] = (x.c.Titulo, x.c.Emoji, P(x.v, x.c.Uno, x.c.Varios)); usados.Add(x.c.Titulo); }
        var k = 0;
        return gente.Select(g => dado.TryGetValue(g.Id, out var p)
            ? new Linea(g.Nombre, p.T, p.E, Cara(g.Rol), Marcas.ColorDe(g.Rol), p.D)
            : new Linea(g.Nombre, Reserva[k % Reserva.Length].T, Reserva[k % Reserva.Length].E, Cara(g.Rol), Marcas.ColorDe(g.Rol), Reserva[k++ % Reserva.Length].D)).ToList();
    }
}
