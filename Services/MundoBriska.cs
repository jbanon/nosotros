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
    /// <summary>
    /// Un apartado de un país. <paramref name="Sello"/> es el carácter de su sello; sin <paramref name="Url"/>, aún no está abierto.
    /// Con <paramref name="Prueba"/> es una de las pruebas del maestro y <paramref name="Premio"/> es la Briska que da superarla.
    /// </summary>
    public record Apartado(string Id, string Sello, string Lectura, string Titulo, string Texto, string? Url = null, string? Prueba = null, string? Premio = null)
    {
        /// <summary>Tiene página, pero aún no se enseña como abierto (le falta el contenido): en la portada sale «muy pronto».</summary>
        public bool Pronto { get; init; }
    }

    /// <summary>Algo que se lee: la carta de la Hermandad, un capítulo del diario de Bripulgosa o un cuento o capítulo de historia de un país (<paramref name="Pais"/>).</summary>
    public record Lectura(string Id, string Fichero, string Tipo, string Titulo, string Sobre, string Sello, string Boton, string Volver, string? Pais = null);

    /// <summary>
    /// Una parada del viaje. Todo lo que cambia de un país a otro y no es texto de una página está aquí: sus pruebas, sus Briskas,
    /// sus marcas («{id}-llegada», «{id}-{apartado}», «{id}-sello») y su carpeta (Seed/mundo/{id}).
    /// </summary>
    public record Pais(string Id, string Nombre, string Sello, string Lengua, string Url)
    {
        /// <summary>«Primera parada», «Segunda parada»…</summary>
        public required string Parada { get; init; }
        /// <summary>Lo que dice su tarjeta en el mapa.</summary>
        public required string Resumen { get; init; }
        /// <summary>El símbolo de _Simbolos que adorna su tarjeta.</summary>
        public required string Icono { get; init; }
        public required string Maestro { get; init; }
        /// <summary>Cuándo se abre, en hora de Madrid. Sin fecha, abierto desde siempre.</summary>
        public DateTime? Abre { get; init; }
        /// <summary>¿Ha llegado su hora? (La del servidor, en Europe/Madrid: no depende del móvil.)</summary>
        public bool YaAbierto => Abre == null || Reloj.Ahora >= Abre || AbiertoEnPruebas;
        /// <summary>¿Puede entrar? Todos cuando llega su hora; el administrador, antes, para revisarlo.</summary>
        public bool Abierto(System.Security.Claims.ClaimsPrincipal u) => YaAbierto || u.EsAdmin();
        // Solo en desarrollo: MUNDO_ABIERTO=1 abre lo que aún no ha llegado, para probarlo sin ser administrador
        static readonly bool AbiertoEnPruebas = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development" && Environment.GetEnvironmentVariable("MUNDO_ABIERTO") == "1";
        /// <summary>«del maestro Shi», «de la maestra Moti».</summary>
        public string DelMaestro => Maestro.StartsWith("El ") ? "del " + Maestro[3..] : "de " + char.ToLowerInvariant(Maestro[0]) + Maestro[1..];
        /// <summary>En el mapa, el nombre va debajo del punto (cuando arriba pisaría el de la parada de al lado).</summary>
        public bool RotuloAbajo { get; init; }
        /// <summary>El rótulo del mapa va a la izquierda del punto (cuando el vecino de la derecha lo pisa).</summary>
        public bool RotuloIzquierda { get; init; }
        /// <summary>El rótulo del mapa, a la derecha del punto (Francia: debajo le pisa «Casa»).</summary>
        public bool RotuloDerecha { get; init; }
        /// <summary>Nombre corto para el mapa, si el entero no cabe.</summary>
        public string? RotuloMapa { get; init; }
        /// <summary>Dónde cae en el mapa.</summary>
        public required double Lon { get; init; }
        public required double Lat { get; init; }
        /// <summary>Su sala en el Salón de la Fama.</summary>
        public required string Emoji { get; init; }
        public required string SalaTexto { get; init; }
        /// <summary>La Briska que llega con el sello.</summary>
        public required string BriskaSello { get; init; }
        /// <summary>El número de su corto (Seed/mundo/{id}/episodio{n}.mp4).</summary>
        public required int Episodio { get; init; }
        /// <summary>
        /// Los ids de sus juegos en <see cref="Marcas.Solos"/>. Mientras el país esté cerrado no salen en Récords, noticias, cómic ni «Nuestro 2026».
        /// Obligatorio, para que nadie lo olvide; vacío solo si aún no tiene juego (<see cref="Sorpresas"/> lo repasa al arrancar en desarrollo).
        /// </summary>
        public required string[] Juegos { get; init; }
        /// <summary>Juegos de su parada que se abrieron antes a propósito (el Solitario).</summary>
        public string[] JuegosYaAbiertos { get; init; } = [];
        public required Apartado[] Pruebas { get; init; }
        public Apartado[] Extras { get; init; } = [];

        public string Llegada => Id + "-llegada";
        /// <summary>Todas las pruebas superadas: sello en el pasaporte. La despedida solo se lee con el sello.</summary>
        public string MarcaSello => Id + "-sello";
        public string Despedida => Id + "-despedida";
        /// <summary>Prueba superada: «{país}-» + el id del apartado.</summary>
        public string Marca(string apartado) => $"{Id}-{apartado}";
        public Apartado Prueba(string apartado) => Pruebas.First(a => a.Id == apartado);
        public bool Superado(HashSet<string> hecho) => Pruebas.Where(a => a.Prueba != null).All(a => hecho.Contains(Marca(a.Id)));
        public Briskas.Briska[] Briskas => Love.Services.Briskas.Mundo[Id];
        public Briskas.Briska Briska(string id) => Briskas.First(b => b.Id == id);
        /// <summary>
        /// La clave de Config de lo que lleva alguien en un juego de este país. Las de China son de antes de que hubiera más paradas
        /// y no llevan el país («mundo-puzzles:{u}»); las demás, sí («mundo-puzzles-japon:{u}»).
        /// </summary>
        public string Clave(string juego, int usuario) => Id == "china" ? $"mundo-{juego}:{usuario}" : $"mundo-{juego}-{Id}:{usuario}";
        public string Carpeta(IWebHostEnvironment env) => Path.Combine(env.ContentRootPath, "Seed", "mundo", Id);
    }

    public const string Visto = "visto", Carta = "carta";

    /// <summary>China: las cinco pruebas del maestro Shi y lo demás que lleva.</summary>
    public static readonly Pais China = new("china", "China", "中国", "zh", "/Mundo/China")
    {
        Juegos = [CroquetasChina.Juego],
        Parada = "Primera parada", Icono = "mu-farol", Maestro = "El maestro Shi", Lon = 116.4, Lat = 39.9, Episodio = 1,
        Resumen = "El maestro Shi, cinco pruebas, siete Briskas y una discusión sobre quién inventó la croqueta.",
        Emoji = "🏮", SalaTexto = "Siete disfraces que Briska jura que le quedan «naturales».", BriskaSello = "emperatriz",
        Pruebas =
        [
            new("arcade", "玩", "wán · jugar", "La prueba de los reflejos", "Croquetas al vapor: un palillo, diez pantallas y demasiadas cosas botando.", "/Mundo/Croquetas", "Reflejos", "kungfu"),
            new("puzzles", "拼", "pīn · juntar", "La prueba de la paciencia", "La Gran Muralla, los guerreros de terracota… pieza a pieza, que así se hicieron.", "/Mundo/Puzzles", "Paciencia", "terracota"),
            new("murdokus", "案", "àn · caso", "La prueba del olfato", "Alguien ha roto el jarrón Ming. Todos dicen que ya estaba así.", "/Mundo/Murdokus", "Olfato", "opera"),
            new("cuentos", "书", "shū · libro", "La prueba del oído", "El Rey Mono, la Serpiente Blanca, Mulan… cuentos de los que no se duerme nadie.", "/Mundo/Cuentos", "Oído", "panda"),
            new("historia", "史", "shǐ · historia", "La prueba de la memoria", "Cuatro mil años de emperadores, inventos y murallas, a cinco minutos el capítulo.", "/Mundo/Historia", "Memoria", "reymono"),
        ],
        Extras =
        [
            new("musica", "乐", "yuè · música", "La música del patio", "Guqin y erhu: seis piezas de las de siempre para acompañar el viaje.", "/Mundo/Musica"),
        ],
    };

    /// <summary>
    /// Japón (Javier, 2026-12-28): se abre el 31-12-2026 a las 16:00. El maestro Baozi es un panda de intercambio, maestro de kung-fu
    /// chino que ha venido a aprender (sobre todo, a comer). Los apartados con <c>Pronto</c> esperan a que llegue su contenido.
    /// </summary>
    public static readonly Pais Japon = new("japon", "Japón", "日本", "ja", "/Mundo/Japon")
    {
        Juegos = [CruzaJapon.Juego],
        Parada = "Segunda parada", Icono = "mu-torii", Maestro = "El maestro Baozi", Lon = 139.7, Lat = 35.7, Episodio = 2,
        Abre = new DateTime(2026, 12, 31, 16, 0, 0),
        Resumen = "El maestro Baozi, un panda de intercambio; cinco pruebas, siete Briskas y un cruce con muchísima gente.",
        Emoji = "🎏", SalaTexto = "Siete disfraces más. Briska dice que el de sumo no es un disfraz.", BriskaSello = "shogun",
        Pruebas =
        [
            new("arcade", "遊", "asobu · jugar", "La prueba de los reflejos", "Cruza, Briska: calles, vías y ríos de carpas, salto a salto y sin pararse a oler.", "/Mundo/Japon/Cruza", "Reflejos", "karateka"),
            new("puzzles", "絵", "e · estampa", "La prueba de la paciencia", "La gran ola, el monte Fuji, un castillo blanco… pieza a pieza.", "/Mundo/Japon/Puzzles", "Paciencia", "maiko"),
            new("murdokus", "謎", "nazo · misterio", "La prueba del olfato", "Alguien ha podado el bonsái de más. Tenía ochenta años y ahora tiene flequillo.", "/Mundo/Japon/Murdokus", "Olfato", "kabuki"),
            new("cuentos", "話", "hanashi · cuento", "La prueba del oído", "Un niño que salió de un melocotón, una princesa de la luna y un pescador que llegó tarde.", "/Mundo/Japon/Cuentos", "Oído", "haiku"),
            new("historia", "史", "shi · historia", "La prueba de la memoria", "Samuráis, un país cerrado con llave y unas estampas que dieron la vuelta al mundo.", "/Mundo/Japon/Historia", "Memoria", "samurai"),
        ],
        Extras =
        [
            new("musica", "音", "oto · sonido", "La música de la escalera", "Shakuhachi y koto: dos piezas para subir sin prisa.", "/Mundo/Japon/Musica"),
        ],
    };

    /// <summary>
    /// India (Javier, 2026-12-28): se abre el jueves 7-1-2027 a las 16:00. La maestra Moti es una elefanta que no olvida nada.
    /// Primera «parada estándar» (ver .arq/borradores/ruta-mundo.md): más pequeña que China y Japón, con un paseo por el país.
    /// </summary>
    public static readonly Pais India = new("india", "India", "भारत", "hi", "/Mundo/India")
    {
        Juegos = [SerpienteIndia.Juego],
        Parada = "Tercera parada", Icono = "mu-cupula", Maestro = "La maestra Moti", Lon = 75.8, Lat = 26.9, Episodio = 3,   // Jaipur
        Abre = new DateTime(2027, 1, 7, 16, 0, 0),
        Resumen = "La maestra Moti, una elefanta que se acuerda de todo; cinco pruebas, siete Briskas y una cobra muy golosa.",
        Emoji = "🐘", SalaTexto = "Siete disfraces más. El de yogui lo traía ensayado de casa.", BriskaSello = "maharani",
        Pruebas =
        [
            new("arcade", "खेल", "khel · juego", "La prueba de los reflejos", "Serpiente golosa: una cobra con hambre, un bazar lleno de dulces y ningún freno.", "/Mundo/India/Serpiente", "Reflejos", "yogui"),
            new("puzzles", "चित्र", "chitra · imagen", "La prueba de la paciencia", "Un palacio de mármol, otro con casi mil ventanas y un pozo con más escaleras que agua.", "/Mundo/India/Puzzles", "Paciencia", "holi"),
            new("murdokus", "खोज", "khoj · búsqueda", "La prueba del olfato", "Faltan dulces de la boda. Y hay migas en más de un bigote.", "/Mundo/India/Murdokus", "Olfato", "kathakali"),
            new("cuentos", "कथा", "kathā · cuento", "La prueba del oído", "Cuentos de hace dos mil años, con animales que hablan y casi siempre tienen razón.", "/Mundo/India/Cuentos", "Oído", "bollywood"),
            new("historia", "याद", "yād · memoria", "La prueba de la memoria", "De dónde salió el cero y quién levantó el edificio más bonito del mundo. La maestra no regala nada.", "/Mundo/India/Historia", "Memoria", "criquet"),
        ],
        Extras =
        [
            new("tour", "सैर", "sair · paseo", "Un paseo por India", "De las montañas al mar, con la maestra Moti delante abriendo paso.", "/Mundo/India/Tour"),
            new("musica", "सुर", "sur · nota", "La música del atardecer", "Sitar y tabla: una pieza corta y un concierto entero.", "/Mundo/India/Musica"),
        ],
    };

    /// <summary>
    /// Arabia (ruta de Javier, 2026-12-28): se abre el jueves 14-1-2027 a las 16:00. La maestra Yamila es una dromedaria que guía una
    /// caravana y no tiene prisa. «Arabia» es la península y el mundo árabe clásico (desierto, oasis, zoco, puerto), sin lugares de culto.
    /// El juego es «Alfombra voladora» (Sonnet), que vive en /Juegos/Alfombra y aquí es la prueba de los reflejos.
    /// </summary>
    public static readonly Pais Arabia = new("arabia", "Arabia", "بلاد العرب", "ar", "/Mundo/Arabia")
    {
        Juegos = [AlfombraArabia.Juego],
        Parada = "Cuarta parada", Icono = "mu-palmera", Maestro = "La maestra Yamila", Lon = 58.6, Lat = 23.6, RotuloAbajo = true, Episodio = 4,   // Mascate, puerto de dhows
        Abre = new DateTime(2027, 1, 14, 16, 0, 0),
        Resumen = "La maestra Yamila, una dromedaria sin ninguna prisa; cinco pruebas, seis Briskas y una alfombra que no se deja sacudir.",
        Emoji = "🐪", SalaTexto = "Seis disfraces más. El de genio le queda justo: la lámpara es de talla única.", BriskaSello = "caravana",
        Pruebas =
        [
            new("arcade", "لعب", "laʿib · juego", "La prueba de los reflejos", "Alfombra voladora: el dedo apoyado sube, al soltarlo baja. Entre torres, faroles y halcones.", "/Juegos/Alfombra", "Reflejos", "genio"),
            new("puzzles", "صورة", "ṣūra · imagen", "La prueba de la paciencia", "Una ciudad tallada en la roca, dos barcos de vela y un astrolabio de hace ochocientos años.", "/Mundo/Arabia/Puzzles", "Paciencia", "mercader"),
            new("murdokus", "لغز", "lughz · enigma", "La prueba del olfato", "Alguien ha frotado la lámpara del zoco. Y en la caravana falta un dátil.", "/Mundo/Arabia/Murdokus", "Olfato", "halconera"),
            new("cuentos", "حكاية", "ḥikāya · cuento", "La prueba del oído", "Un marino con muy mala suerte y muy buena memoria, y un pescador que sacó del mar lo que no esperaba.", "/Mundo/Arabia/Cuentos", "Oído", "simbad"),
            new("historia", "ذاكرة", "dhākira · memoria", "La prueba de la memoria", "La casa donde se guardaba todo lo que se sabía, y quién les puso nombre a las estrellas.", "/Mundo/Arabia/Historia", "Memoria", "astronoma"),
        ],
        Extras =
        [
            new("tour", "سفر", "safar · viaje", "Un paseo por Arabia", "De las dunas al mar, al paso de la maestra Yamila. Sin prisa ninguna.", "/Mundo/Arabia/Tour"),
            new("musica", "نغم", "nagham · melodía", "La música de la hoguera", "Un laúd y una cítara de setenta y tantas cuerdas, para cuando la caravana para.", "/Mundo/Arabia/Musica"),
        ],
    };

    /// <summary>Las paradas, en el orden del viaje. Las que tienen fecha no existen para nadie (salvo el administrador) hasta que llega: ver <see cref="Pais.Abierto"/>.</summary>
    /// <summary>
    /// Egipto (ruta de Javier, 2026-12-28): se abre el jueves 21-1-2027 a las 16:00. La maestra Nefer es una gata callejera de El Cairo
    /// que no mira a nadie y lo sabe todo. Templos y tumbas, como monumentos e historia; nada de creencias. Los sellos, en árabe (la
    /// lengua de hoy), con las mismas palabras que en Arabia.
    /// </summary>
    public static readonly Pais Egipto = new("egipto", "Egipto", "مصر", "ar", "/Mundo/Egipto")
    {
        Juegos = [PiramideEgipto.Juego1, PiramideEgipto.Juego2, PiramideEgipto.Juego3],
        Parada = "Quinta parada", Icono = "mu-piramide", Maestro = "La maestra Nefer", Lon = 31.2, Lat = 30.0, Episodio = 5,   // El Cairo
        Abre = new DateTime(2027, 1, 21, 16, 0, 0),
        Resumen = "La maestra Nefer, una gata que no mira a nadie; cinco pruebas, seis Briskas y una pirámide con el suelo lleno de trampas.",
        Emoji = "🐈", SalaTexto = "Seis disfraces más. El de momia se lo puso sola y se le acabó la venda a medias.", BriskaSello = "faraona",
        Pruebas =
        [
            new("arcade", "لعب", "laʿib · juego", "La prueba de los reflejos", "Las trampas de la pirámide: tres cámaras, un suelo con sorpresas y ni una pizca de suerte. Todo se deduce.", "/Juegos/Piramide", "Reflejos", "momia"),
            new("puzzles", "صورة", "ṣūra · imagen", "La prueba de la paciencia", "Las pirámides, un templo que se mudó de sitio y un gato de hace tres mil años. Rotos en trozos. Ella no ha sido.", "/Mundo/Egipto/Puzzles", "Paciencia", "escriba"),
            new("murdokus", "لغز", "lughz · enigma", "La prueba del olfato", "En El Cairo siempre falta algo de algún puesto. Y siempre hay una gata que lo ha visto.", "/Mundo/Egipto/Murdokus", "Olfato", "arqueologa"),
            new("cuentos", "حكاية", "ḥikāya · cuento", "La prueba del oído", "Cuentos de un país viejísimo, contados desde una azotea.", "/Mundo/Egipto/Cuentos", "Oído", "barquera"),
            new("historia", "ذاكرة", "dhākira · memoria", "La prueba de la memoria", "Cómo se levanta una pirámide y cómo se aprende a leer lo que nadie sabía leer.", "/Mundo/Egipto/Historia", "Memoria", "arquitecta"),
        ],
        Extras =
        [
            new("tour", "سفر", "safar · viaje", "Un paseo por Egipto", "Nilo arriba, con la maestra Nefer delante. No espera a nadie.", "/Mundo/Egipto/Tour"),
            new("musica", "نغم", "nagham · melodía", "La música de la radio", "Dos discos de hace cien años, con su ruido de aguja. Hasán no pone otros.", "/Mundo/Egipto/Musica"),
        ],
    };

    /// <summary>
    /// Rusia (ruta de Javier, 2026-12-28): se abre el jueves 28-1-2027 a las 16:00. La maestra es una matrioshka, Matriona, que son
    /// cinco: una dentro de otra, cada una más pequeña y más estricta, y cada una pone una prueba. Los sellos, en ruso (cirílico).
    /// </summary>
    public static readonly Pais Rusia = new("rusia", "Rusia", "Россия", "ru", "/Mundo/Rusia")
    {
        Juegos = [LeneraRusia.Juego],
        Parada = "Sexta parada", Icono = "mu-matrioshka", Maestro = "La maestra Matriona", Lon = 37.6, Lat = 55.75, Episodio = 6,   // Moscú
        Abre = new DateTime(2027, 1, 28, 16, 0, 0),
        Resumen = "La maestra Matriona, que por dentro son cinco; cinco pruebas, seis Briskas y una estufa que no se puede apagar.",
        Emoji = "🪆", SalaTexto = "Seis disfraces más. El de matrioshka lleva dentro otro, y dentro otro: no ha terminado de abrirlos.", BriskaSello = "matrioshka",
        Pruebas =
        [
            new("arcade", "игра", "igrá · juego", "La prueba de los reflejos", "La leñera de Briska: del altillo cae leña de todos los tamaños y cada fila entera va a la estufa. Que no se apague.", "/Juegos/Lenera", "Reflejos", "lenadora"),
            new("puzzles", "вид", "vid · vista", "La prueba de la paciencia", "Cinco muñecas que son una, un lago que cruje y un palacio bajo tierra. Caben, pero hay que colocarlos.", "/Mundo/Rusia/Puzzles", "Paciencia", "cisne"),
            new("murdokus", "след", "sled · rastro", "La prueba del olfato", "En un taller de muñecas siempre falta una. Normalmente está dentro de otra. Hoy no.", "/Mundo/Rusia/Murdokus", "Olfato", "ajedrecista"),
            new("cuentos", "сказ", "skaz · relato", "La prueba del oído", "Cuentos de invierno, de los que se cuentan pegados a la estufa.", "/Mundo/Rusia/Cuentos", "Oído", "babushka"),
            new("historia", "быль", "byl · lo que pasó de verdad", "La prueba de la memoria", "El tren más largo del mundo y los primeros que vieron la Tierra desde fuera.", "/Mundo/Rusia/Historia", "Memoria", "cosmonauta"),
        ],
        Extras =
        [
            new("tour", "круг", "krug · vuelta", "Un paseo por Rusia", "De Moscú al lago más hondo del mundo, sin bajarse del tren.", "/Mundo/Rusia/Tour"),
            new("musica", "звук", "zvuk · sonido", "La música del taller", "Un gusli de veinticinco cuerdas y un disco de 1927 que se acelera solo.", "/Mundo/Rusia/Musica"),
        ],
    };

    /// <summary>
    /// Laponia (ruta de Javier, 2026-12-28): se abre el jueves 4-2-2027 a las 16:00. Parada especial (con corto). Centrada en la
    /// Laponia finlandesa; los sellos, en finés. La maestra es Aila, una rena: en invierno solo ellas llevan cuernos. Toma a Briska
    /// por un perro pastor de renos («la nueva»). El «cliente del norte» de la caja de juguetes no se nombra nunca (Arq).
    /// </summary>
    public static readonly Pais Laponia = new("laponia", "Laponia", "Lappi", "fi", "/Mundo/Laponia")
    {
        Juegos = [TrineoLaponia.Juego],
        Parada = "Séptima parada", Icono = "mu-reno", Maestro = "La maestra Aila", Lon = 25.7, Lat = 66.5, Episodio = 7,   // Rovaniemi, en el círculo polar
        Abre = new DateTime(2027, 2, 4, 16, 0, 0),
        Resumen = "La maestra Aila, una rena con cuernos de invierno; cinco pruebas, seis Briskas y un cielo que se enciende solo.",
        Emoji = "🦌", SalaTexto = "Seis disfraces más. El de rena lleva cuernos: en febrero, solo ellas.", BriskaSello = "rena",
        Pruebas =
        [
            new("arcade", "leikki", "leikki · juego", "La prueba de los reflejos", "El trineo de Briska: monte abajo, con una bola de nieve que engorda detrás. Frenar no es una opción.", "/Juegos/Trineo", "Reflejos", "musher"),
            new("puzzles", "kuva", "kuva · imagen", "La prueba de la paciencia", "Tres fotos de un sitio donde el cielo se enciende solo.", "/Mundo/Laponia/Puzzles", "Paciencia", "aurora"),
            new("murdokus", "jälki", "jälki · huella", "La prueba del olfato", "En la nieve queda todo escrito. Solo hay que leerlo antes de que nieve encima.", "/Mundo/Laponia/Murdokus", "Olfato", "pastora"),
            new("cuentos", "satu", "satu · cuento", "La prueba del oído", "Cuentos para una noche que dura semanas. Sin prisa.", "/Mundo/Laponia/Cuentos", "Oído", "sauna"),
            new("historia", "muisto", "muisto · recuerdo", "La prueba de la memoria", "La gente de los renos y por qué se enciende el cielo.", "/Mundo/Laponia/Historia", "Memoria", "exploradora"),
        ],
        Extras =
        [
            new("tour", "retki", "retki · excursión", "Un paseo por Laponia", "Del círculo polar hacia arriba, pisando donde pisa la maestra.", "/Mundo/Laponia/Tour"),
            new("musica", "ääni", "ääni · sonido", "La música del baile", "Un vals viejo y una jenkka, a violín solo, grabados en 1957.", "/Mundo/Laponia/Musica"),
        ],
    };

    /// <summary>
    /// Noruega (ruta de Javier, 2026-12-28): se abre el jueves 11-2-2027 a las 16:00. Llegamos a las Lofoten en plena temporada del
    /// bacalao y bajamos por la costa. Sellos en bokmål. El maestro es Gunnar, una gaviota del puerto que cobra peaje en comida:
    /// el primero con más hambre que Briska. La llama «grumete». La patrona del barco es Ingrid.
    /// </summary>
    public static readonly Pais Noruega = new("noruega", "Noruega", "Norge", "nb", "/Mundo/Noruega")
    {
        Juegos = [DrakkarNoruega.Juego],
        Parada = "Octava parada", Icono = "mu-gaviota", Maestro = "El maestro Gunnar", Lon = 14.5, Lat = 68.2, Episodio = 8, RotuloIzquierda = true,   // las Lofoten
        Abre = new DateTime(2027, 2, 11, 16, 0, 0),
        Resumen = "El maestro Gunnar, una gaviota que cobra peaje en pescado; cinco pruebas, seis Briskas y mil bacalaos sin vigilar.",
        Emoji = "🐟", SalaTexto = "Seis disfraces más. El de vikinga no lleva cuernos en el casco: nunca los llevaron.", BriskaSello = "gaviota",
        Pruebas =
        [
            new("arcade", "lek", "lek · juego", "La prueba de los reflejos", "El drakkar de Briska: témpanos, dos hachas que vuelven y algo muy largo debajo del agua.", "/Juegos/Drakkar", "Reflejos", "vikinga"),
            new("puzzles", "bilde", "bilde · imagen", "La prueba de la paciencia", "Tres fotos de un país que es casi todo orilla.", "/Mundo/Noruega/Puzzles", "Paciencia", "pescadora"),
            new("murdokus", "spor", "spor · rastro", "La prueba del olfato", "En un puerto siempre falta un pescado. El maestro dice que él no ha sido. Lo dice mucho.", "/Mundo/Noruega/Murdokus", "Olfato", "farera"),
            new("cuentos", "saga", "saga · relato", "La prueba del oído", "Cuentos de troles, contados a gritos y con interrupciones para comer.", "/Mundo/Noruega/Cuentos", "Oído", "trol"),
            new("historia", "minne", "minne · recuerdo", "La prueba de la memoria", "Los vikingos de verdad y un pescado que dio la vuelta al mundo.", "/Mundo/Noruega/Historia", "Memoria", "jersey"),
        ],
        Extras =
        [
            new("tour", "tur", "tur · paseo", "Un paseo por Noruega", "Costa abajo en el barco correo, de las islas del norte a la capital.", "/Mundo/Noruega/Tour"),
            new("musica", "lyd", "lyd · sonido", "La música del puerto", "Una orquesta que corre detrás de un señor y un baile de tirar sombreros a patadas.", "/Mundo/Noruega/Musica"),
        ],
    };

    /// <summary>
    /// Reino Unido (ruta de Javier, 2026-12-28): se abre el jueves 18-2-2027 a las 16:00. La caja de pescado de Noruega llega de
    /// madrugada al mercado de pescado de Londres. Sellos en inglés. La maestra es Gwen, una corgi galesa que mide un palmo y manda
    /// en todo sin levantar la voz: pide perdón antes de cada orden y a las cinco para el mundo para el té. Llama a Briska
    /// «querida». Los cachorros del juego son sus alumnos, no de Briska. La del puesto de pescado frito es Maggie.
    /// </summary>
    public static readonly Pais ReinoUnido = new("reinounido", "Reino Unido", "Britain", "en", "/Mundo/ReinoUnido")
    {
        Juegos = [CachorrosLondres.Juego],
        Parada = "Novena parada", Icono = "mu-paraguas", Maestro = "La maestra Gwen", Lon = -0.1, Lat = 51.5, Episodio = 9, RotuloIzquierda = true, RotuloMapa = "R. Unido",   // Londres
        Abre = new DateTime(2027, 2, 18, 16, 0, 0),
        Resumen = "La maestra Gwen, una corgi que manda en todo pidiendo perdón; cinco pruebas, seis Briskas y una fila de cachorros bajo la lluvia.",
        Emoji = "☂️", SalaTexto = "Seis disfraces más. El de guardia no se mueve ni parpadea. Casi nunca.", BriskaSello = "corgi",
        Pruebas =
        [
            new("arcade", "play", "play · juego", "La prueba de los reflejos", "Los cachorros de Briska: una fila de cachorros que andan solos y no miran por dónde. Hay que abrirles camino.", "/Juegos/Cachorros", "Reflejos", "paraguas"),
            new("puzzles", "picture", "picture · imagen", "La prueba de la paciencia", "Tres fotos de una isla donde hasta las piedras hacen fila.", "/Mundo/ReinoUnido/Puzzles", "Paciencia", "guardia"),
            new("murdokus", "clue", "clue · pista", "La prueba del olfato", "Aquí los misterios pasan a la hora del té, y nadie levanta la voz.", "/Mundo/ReinoUnido/Murdokus", "Olfato", "bobby"),
            new("cuentos", "tale", "tale · cuento", "La prueba del oído", "Cuentos con gigantes, gatos y alcaldes, contados con muy buenos modales.", "/Mundo/ReinoUnido/Cuentos", "Oído", "tetera"),
            new("historia", "memory", "memory · memoria", "La prueba de la memoria", "Una niña que encontró un monstruo en una piedra, y los primeros perros que guiaron a alguien.", "/Mundo/ReinoUnido/Historia", "Memoria", "gaitera"),
        ],
        Extras =
        [
            new("tour", "tour", "tour · paseo", "Un paseo por el Reino Unido", "De las montañas del norte al río de Londres, con paraguas.", "/Mundo/ReinoUnido/Tour"),
            new("musica", "sound", "sound · sonido", "La música de la isla", "Una banda de gaitas que no sabe tocar bajito y una canción de hace cuatrocientos años.", "/Mundo/ReinoUnido/Musica"),
        ],
    };

    /// <summary>La décima parada. Solo existe para los demás a partir de <c>Abre</c>. La primera prueba es el solitario del café.</summary>
    public static readonly Pais Francia = new("francia", "Francia", "France", "fr", "/Mundo/Francia")
    {
        Juegos = [], JuegosYaAbiertos = [Solitario.Juego1, Solitario.Juego3],
        Parada = "Décima parada", Icono = "mu-cruasan", Maestro = "La maestra Colette", Lon = 2.35, Lat = 48.86, Episodio = 10, RotuloDerecha = true,   // París
        Abre = new DateTime(2027, 2, 25, 16, 0, 0),
        Resumen = "La maestra Colette, una cerda trufera con la mejor nariz de Francia; cinco pruebas, seis Briskas y una lección: oler sin comer.",
        Emoji = "🥐", SalaTexto = "Seis disfraces más. El de mimo lleva atrapado en una caja invisible desde el martes.", BriskaSello = "trufera",
        Pruebas =
        [
            new("arcade", "jeu", "jeu · juego", "La prueba de la calma", "El solitario del café: siete montones, una baraja y ninguna prisa. Hay que sacar uno entero.", "/Juegos/Solitario?de=mundo", "Calma", "camarera"),
            new("puzzles", "image", "image · imagen", "La prueba de la paciencia", "Tres fotos de un país que se mira despacio, desde una silla.", "/Mundo/Francia/Puzzles", "Paciencia", "mimo"),
            new("murdokus", "indice", "indice · pista", "La prueba del olfato", "Misterios de panadería y de museo. La nariz es para saber, no para comer.", "/Mundo/Francia/Murdokus", "Olfato", "perfumista"),
            new("cuentos", "conte", "conte · cuento", "La prueba del oído", "Cuentos con gatos que mandan, botas que corren y ogros que duermen la siesta.", "/Mundo/Francia/Cuentos", "Oído", "botas"),
            new("historia", "mémoire", "mémoire · memoria", "La prueba de la memoria", "Unos chicos que encontraron una cueva pintada y otro que inventó cómo leer con los dedos.", "/Mundo/Francia/Historia", "Memoria", "ciclista"),
        ],
        Extras =
        [
            new("tour", "balade", "balade · paseo", "Un paseo por Francia", "De los acantilados del norte a la lavanda del sur, sin correr.", "/Mundo/Francia/Tour"),
            new("musica", "son", "son · sonido", "La música del café", "Un elefante que baila un vals y un piano que suena a luna.", "/Mundo/Francia/Musica"),
        ],
    };

    /// <summary>La undécima parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (un rally por Roma) lo hace Sonnet.</summary>
    public static readonly Pais Italia = new("italia", "Italia", "Italia", "it", "/Mundo/Italia")
    {
        Juegos = [RallyItalia.Juego],
        Parada = "Undécima parada", Icono = "mu-pizza", Maestro = "La maestra Lupa", Lon = 12.5, Lat = 41.9, Episodio = 11, RotuloAbajo = true,   // Roma
        Abre = new DateTime(2027, 3, 4, 16, 0, 0),
        Resumen = "La maestra Lupa, una loba de Roma que no deja a nadie levantarse con hambre; cinco pruebas, seis Briskas y un coche amarillo que no frena.",
        Emoji = "🍕", SalaTexto = "Seis disfraces más. La gladiadora lleva espada de madera y bocadillo, por si la pelea se alarga.", BriskaSello = "loba",
        Pruebas =
        [
            new("arcade", "gioco", "gioco · juego", "La prueba de los reflejos", "Cruzar Roma en un coche amarillo que no frena. Aquí el semáforo es una opinión.", "/Juegos/Rally?de=mundo", "Reflejos", "piloto"),
            new("puzzles", "immagine", "immagine · imagen", "La prueba de la paciencia", "Tres fotos de un país que se monta como la lasaña: capa por capa.", "/Mundo/Italia/Puzzles", "Paciencia", "gondolera"),
            new("murdokus", "indizio", "indizio · pista", "La prueba del olfato", "En el barrio ha pasado algo, y todos lo cuentan a la vez y a gritos.", "/Mundo/Italia/Murdokus", "Olfato", "heladera"),
            new("cuentos", "fiaba", "fiaba · cuento", "La prueba del oído", "Un muñeco de madera que no hace caso a nadie y, por fin, un cuento con una pulga.", "/Mundo/Italia/Cuentos", "Oído", "marioneta"),
            new("historia", "memoria", "memoria · memoria", "La prueba de la memoria", "Una ciudad que se quedó parada con el pan en el horno, y un señor que lo dibujaba todo.", "/Mundo/Italia/Historia", "Memoria", "gladiadora"),
        ],
        Extras =
        [
            new("tour", "giro", "giro · paseo", "Un paseo por Italia", "De la nieve del norte al volcán del sur, con bocadillo.", "/Mundo/Italia/Tour"),
            new("musica", "suono", "suono · sonido", "La radio de la cocina", "Una canción que vendía billetes de tren y un baile que no deja parar.", "/Mundo/Italia/Musica"),
        ],
    };

    /// <summary>La duodécima parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (unas olimpiadas) es de Sonnet.</summary>
    public static readonly Pais Grecia = new("grecia", "Grecia", "ΕΛΛΑΔΑ", "el", "/Mundo/Grecia")
    {
        Juegos = [OlimpiadasGrecia.Juego],
        Parada = "Duodécima parada", Icono = "mu-olivo", Maestro = "La maestra Jelona", Lon = 21.6, Lat = 37.6, Episodio = 12, RotuloDerecha = true,   // Olimpia
        Abre = new DateTime(2027, 3, 11, 16, 0, 0),
        Resumen = "La maestra Jelona, una tortuga de Olimpia que entrena corredores sin haber corrido nunca; cinco pruebas, seis Briskas y ninguna prisa.",
        Emoji = "🫒", SalaTexto = "Seis disfraces más. La liebre va ganando la carrera por tanto que se ha echado a dormir.", BriskaSello = "tortuga",
        Pruebas =
        [
            new("arcade", "ΠΑΙΧΝΙΔΙ", "pechnídi · juego", "La prueba de las patas", "Carrera, salto y disco contra una cabra, una gata y una tortuga. La entrenadora es otra tortuga, y tiene opiniones.", "/Juegos/Olimpiadas?de=mundo", "Patas", "olimpica"),
            new("puzzles", "ΕΙΚΟΝΑ", "ikóna · imagen", "La prueba de la paciencia", "Tres fotos de un país hecho de islas, que ya viene en trozos de fábrica.", "/Mundo/Grecia/Puzzles", "Paciencia", "capitana"),
            new("murdokus", "ΙΧΝΟΣ", "íjnos · rastro", "La prueba del olfato", "En el pueblo ha pasado algo, y aquí todo se discute en la plaza, con calma y durante horas.", "/Mundo/Grecia/Murdokus", "Olfato", "aceitunera"),
            new("cuentos", "ΜΥΘΟΣ", "mýthos · fábula", "La prueba del oído", "Animales que hablan desde hace dos mil quinientos años y un marinero que tardó diez en volver a casa.", "/Mundo/Grecia/Cuentos", "Oído", "liebre"),
            new("historia", "ΜΝΗΜΗ", "mními · memoria", "La prueba de la memoria", "Unas carreras que paraban las guerras y una máquina que durmió dos mil años en el fondo del mar.", "/Mundo/Grecia/Historia", "Memoria", "buzo"),
        ],
        Extras =
        [
            new("tour", "ΒΟΛΤΑ", "vólta · paseo", "Un paseo por Grecia", "De las montañas del norte a las islas del sur, sin correr.", "/Mundo/Grecia/Tour"),
            new("musica", "ΗΧΟΣ", "íjos · sonido", "La música del autobús", "La canción más antigua que se conserva y un disco de 1912 que Stavros canta entero.", "/Mundo/Grecia/Musica"),
        ],
    };

    /// <summary>La decimotercera parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (los azulejos) lo hace Sonnet.</summary>
    public static readonly Pais Marruecos = new("marruecos", "Marruecos", "المغرب", "ar", "/Mundo/Marruecos")
    {
        Juegos = [AzulejosMarruecos.Juego],
        Parada = "Decimotercera parada", Icono = "mu-zellige", Maestro = "El maestro Laqlaq", Lon = -5.0, Lat = 34.0, Episodio = 13, RotuloAbajo = true,   // Fez
        Abre = new DateTime(2027, 3, 18, 16, 0, 0),
        Resumen = "El maestro Laqlaq, una cigüeña de Fez que lo ve todo desde su azotea; cinco pruebas, seis Briskas y nueve mil callejones para perderse.",
        Emoji = "🫖", SalaTexto = "Seis disfraces más. La del té lo sirve desde tan alto que todavía no ha llegado al vaso.", BriskaSello = "ciguena",
        Pruebas =
        [
            new("arcade", "لعب", "laʿib · juego", "La prueba de la vista", "Un mercader ha dejado sus azulejos amontonados y hay que recogerlos por parejas. Encima duerme una gata.", "/Juegos/Azulejos?de=mundo", "Vista", "azulejera"),
            new("puzzles", "صورة", "ṣūra · imagen", "La prueba de la paciencia", "Tres fotos en trozos, en un país donde hasta los suelos se hacen a trocitos.", "/Mundo/Marruecos/Puzzles", "Paciencia", "tintorera"),
            new("murdokus", "لغز", "lughz · enigma", "La prueba del olfato", "En la medina ha pasado algo, y allí todo huele a todo. Esta vez la nariz no basta.", "/Mundo/Marruecos/Murdokus", "Olfato", "hierbabuena"),
            new("cuentos", "حكاية", "ḥikāya · cuento", "La prueba del oído", "Un erizo que gana sin correr y una ogresa a la que no dejan dormir.", "/Mundo/Marruecos/Cuentos", "Oído", "cuentista"),
            new("historia", "ذاكرة", "dhākira · memoria", "La prueba de la memoria", "Un chico que salió de casa y tardó treinta años en volver, y una escuela que lleva más de mil abierta.", "/Mundo/Marruecos/Historia", "Memoria", "viajera"),
        ],
        Extras =
        [
            new("tour", "سفر", "safar · viaje", "Un paseo por Marruecos", "De la ciudad azul del norte a las dunas del sur, con el maestro por arriba.", "/Mundo/Marruecos/Tour"),
            new("musica", "نغم", "nagham · melodía", "La radio de la azotea", "Una canción de Casablanca de las de ahora y un disco de 1929 con una voz de las de antes.", "/Mundo/Marruecos/Musica"),
        ],
    };

    /// <summary>La decimocuarta parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (el awalé) lo hace Sonnet.
    /// Los sellos van en wólof con letras latinas (palabras comprobadas); «énigme» y «balade», en francés, por no confirmadas.</summary>
    public static readonly Pais Senegal = new("senegal", "Senegal", "Senegaal", "wo", "/Mundo/Senegal")
    {
        Juegos = [AwaleSenegal.Juego],
        Parada = "Decimocuarta parada", Icono = "mu-baobab", Maestro = "La maestra Golo", Lon = -16.4, Lat = 14.1, Episodio = 14, RotuloAbajo = true,   // el Sine-Saloum
        Abre = new DateTime(2027, 3, 25, 16, 0, 0),
        Resumen = "La maestra Golo, una mona de la sabana que juega al awalé debajo de un baobab y no pierde nunca; cinco pruebas, seis Briskas y un plato para todos.",
        Emoji = "🌳", SalaTexto = "Seis disfraces más. La hiena dice que solo ha venido a mirar la comida.", BriskaSello = "mona",
        Pruebas =
        [
            new("arcade", "fo", "fo · jugar", "La prueba de las cuentas", "El awalé: doce hoyos, cuarenta y ocho semillas y una regla que a Briska no le entra en la cabeza.", "/Juegos/Awale?de=mundo", "Cuentas", "semillera"),
            new("puzzles", "nataal", "nataal · imagen", "La prueba de la paciencia", "Tres fotos en trozos. Las piezas, como todo aquí, se reparten.", "/Mundo/Senegal/Puzzles", "Paciencia", "piraguera"),
            new("murdokus", "énigme", "énigme · enigma", "La prueba del olfato", "En el pueblo ha pasado algo. Todo el mundo lo sabe y nadie lo dice el primero.", "/Mundo/Senegal/Murdokus", "Olfato", "tambor"),
            new("cuentos", "léeb", "léeb · cuento", "La prueba del oído", "Una liebre lista, una hiena tragona y un árbol que está plantado del revés.", "/Mundo/Senegal/Cuentos", "Oído", "hiena"),
            new("historia", "cosaan", "cosaan · historia", "La prueba de la memoria", "Gente cuyo oficio es acordarse de todo y cantarlo, y un árbol que lleva aquí más que nadie.", "/Mundo/Senegal/Historia", "Memoria", "griot"),
        ],
        Extras =
        [
            new("tour", "balade", "balade · paseo", "Un paseo por Senegal", "Del puente de hierro del norte a los manglares del sur, con la maestra por las ramas.", "/Mundo/Senegal/Tour"),
            new("musica", "woy", "woy · canción", "La música del árbol", "Poquito, pero de verdad: veinte segundos de kora y doce de tambor.", "/Mundo/Senegal/Musica"),
        ],
    };

    /// <summary>La decimoquinta parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (el pinball) lo hace Sonnet.
    /// Los sellos van en inglés, con la letra del Reino Unido.</summary>
    public static readonly Pais Eeuu = new("eeuu", "Estados Unidos", "USA", "en", "/Mundo/EstadosUnidos")
    {
        Juegos = [PinballCarretera.Juego],
        Parada = "Decimoquinta parada", Icono = "mu-escudo66", Maestro = "El maestro Rusty", Lon = -111.6, Lat = 35.2, Episodio = 15,   // la Ruta 66 a su paso por Arizona
        Abre = new DateTime(2027, 4, 1, 16, 0, 0),
        Resumen = "El maestro Rusty, un mapache mecánico de una gasolinera de la Ruta 66 que lo arregla todo con lo que otros tiran; cinco pruebas, seis Briskas y una máquina que se traga las monedas.",
        Emoji = "🛣️", SalaTexto = "Seis disfraces más. La sheriff dice que aquí no ha pasado nada.", BriskaSello = "mapache",
        Pruebas =
        [
            new("arcade", "play", "play · juego", "La prueba del pulso", "El pinball de la carretera: una bola, dos palas y una regla que a Briska le cuesta: en la bola no mandas.", "/Juegos/Pinball?de=mundo", "Pulso", "pinball"),
            new("puzzles", "picture", "picture · imagen", "La prueba de la paciencia", "Tres fotos en trozos. Primero se miran todas las piezas; luego se monta.", "/Mundo/EstadosUnidos/Puzzles", "Paciencia", "guardabosques"),
            new("murdokus", "clue", "clue · pista", "La prueba del olfato", "En la gasolinera para todo el mundo y no se queda nadie. Algo ha pasado entre un camión y el siguiente.", "/Mundo/EstadosUnidos/Murdokus", "Olfato", "sheriff"),
            new("cuentos", "tale", "tale · cuento", "La prueba del oído", "Un cuento de mucho antes que la carretera y otro de un leñador tan grande que su buey era azul.", "/Mundo/EstadosUnidos/Cuentos", "Oído", "bueyazul"),
            new("historia", "memory", "memory · memoria", "La prueba de la memoria", "Dos hermanos que arreglaban bicicletas y un hombre que inventó él solo una manera de escribir.", "/Mundo/EstadosUnidos/Historia", "Memoria", "aviadora"),
        ],
        Extras =
        [
            new("tour", "tour", "tour · paseo", "Un paseo por Estados Unidos", "De costa a costa, sin preguntar cuánto falta.", "/Mundo/EstadosUnidos/Tour"),
            new("musica", "sound", "sound · sonido", "La gramola de la cafetería", "Dos discos muy viejos: una banda de 1906 y un violín de 1922 con mucha prisa.", "/Mundo/EstadosUnidos/Musica"),
        ],
    };

    /// <summary>La decimosexta parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (las piñatas) lo hace Sonnet.
    /// Los sellos van en español (lengua «es-MX» para que usen la letra de los sellos latinos).</summary>
    public static readonly Pais Mexico = new("mexico", "México", "México", "es-MX", "/Mundo/Mexico")
    {
        Juegos = [PinatasMexico.Juego],
        Parada = "Decimosexta parada", Icono = "mu-pinata", Maestro = "El maestro Tacho", Lon = -99.1, Lat = 19.3, Episodio = 16, RotuloAbajo = true,   // Xochimilco
        Abre = new DateTime(2027, 4, 8, 16, 0, 0),
        Resumen = "El maestro Tacho, un ajolote de los canales de Xochimilco que no sale del agua y sonríe por oficio; cinco pruebas, seis Briskas y una piñata que se rompe con los ojos tapados.",
        Emoji = "🪅", SalaTexto = "Seis disfraces más. La mazorca dice que ella no es comida, que es cultura.", BriskaSello = "ajolote",
        Pruebas =
        [
            new("arcade", "juego", "juego · a jugar", "La prueba del tino", "Las piñatas de Briska: bajan balanceándose y hay que romperlas antes de que toquen el suelo.", "/Juegos/Pinatas?de=mundo", "Tino", "pinatera"),
            new("puzzles", "foto", "foto · imagen", "La prueba de la paciencia", "Tres fotos en trozos. Al maestro, si pierde una pata, le sale otra; a las fotos no.", "/Mundo/Mexico/Puzzles", "Paciencia", "trajinera"),
            new("murdokus", "pista", "pista · enigma", "La prueba del olfato", "Ha pasado algo en el embarcadero. El maestro estaba debajo y solo ha oído pasos.", "/Mundo/Mexico/Murdokus", "Olfato", "tamalera"),
            new("cuentos", "cuento", "cuento · relato", "La prueba del oído", "Un conejo, un coyote y un sinvergüenza muy simpático. El maestro habla bajito: hay que acercarse.", "/Mundo/Mexico/Cuentos", "Oído", "coyote"),
            new("historia", "memoria", "memoria · historia", "La prueba de la memoria", "Tres cosas de comer que salieron de aquí, y una gente que miraba el cielo y contaba mejor que nadie.", "/Mundo/Mexico/Historia", "Memoria", "mazorca"),
        ],
        Extras =
        [
            new("tour", "paseo", "paseo · vuelta", "Un paseo por México", "El maestro lo cuenta desde el agua. Tú ve y vuelve.", "/Mundo/Mexico/Tour"),
            new("musica", "son", "son · música", "La música de la otra barca", "Un son de Veracruz, de los que se cantan en familia, y un vals que dio la vuelta al mundo.", "/Mundo/Mexico/Musica"),
        ],
    };

    /// <summary>La decimoséptima parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (la llama) lo hace Sonnet.
    /// Los sellos van en quechua con letras latinas, cada palabra comprobada en el glosario básico de quechua de la Dirección
    /// de Cultura de Cusco (ver Seed/mundo/peru/CREDITOS.md).</summary>
    public static readonly Pais Peru = new("peru", "Perú", "Perú", "qu", "/Mundo/Peru")
    {
        Juegos = [LlamaPeru.Juego],
        Parada = "Decimoséptima parada", Icono = "mu-llama", Maestro = "La maestra Sumaq", Lon = -72.5, Lat = -13.2, Episodio = 17, RotuloAbajo = true,   // Machu Picchu
        Abre = new DateTime(2027, 4, 15, 16, 0, 0),
        Resumen = "La maestra Sumaq, una llama de las terrazas que mastica mientras piensa y escupe solo si le meten prisa; cinco pruebas, seis Briskas y unas piedras que, una vez empujadas, no vuelven.",
        Emoji = "🦙", SalaTexto = "Seis disfraces más. La del cóndor ha intentado despegar desde un muro.", BriskaSello = "llama",
        Pruebas =
        [
            new("arcade", "rumi", "rumi · piedra", "La prueba de la cabeza", "La llama de Briska: empujar piedras a su sitio. Se empujan, no se traen de vuelta. Y en medio está tumbada la sobrina de la maestra.", "/Juegos/Llama?de=mundo", "Cabeza", "pedrera"),
            new("puzzles", "maskay", "maskay · buscar", "La prueba de la paciencia", "Tres fotos en trozos. Los muros de aquí encajan con piedras de veinte esquinas; lo tuyo son cuadraditos.", "/Mundo/Peru/Puzzles", "Paciencia", "tejedora"),
            new("murdokus", "watuchi", "watuchi · acertijo", "La prueba del olfato", "Ha pasado algo en las terrazas. La maestra estaba comiendo y no ha levantado la cabeza.", "/Mundo/Peru/Murdokus", "Olfato", "chasqui"),
            new("cuentos", "uyariy", "uyariy · escuchar", "La prueba del oído", "Dos cuentos con zorro, que aquí es el de siempre. La maestra los cuenta masticando, así que van despacio.", "/Mundo/Peru/Cuentos", "Oído", "condor"),
            new("historia", "yuyay", "yuyay · recordar", "La prueba de la memoria", "Unos caminos que cruzaban las montañas, y una gente que guardaba las cuentas en cuerdas con nudos.", "/Mundo/Peru/Historia", "Memoria", "quipu"),
        ],
        Extras =
        [
            new("tour", "puriy", "puriy · caminar", "Un paseo por Perú", "Unas paradas están muy arriba y otras muy abajo. A las de arriba, despacio.", "/Mundo/Peru/Tour"),
            new("musica", "taki", "taki · canción", "Los discos de la costa", "Dos discos de 1913: un tondero tocado por una banda y una marinera, que se baila con pañuelo.", "/Mundo/Peru/Musica"),
        ],
    };

    /// <summary>La decimoctava parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (ritmo de samba) lo hace
    /// Sonnet. Los sellos van en portugués, cada palabra comprobada en el Wikcionario en portugués (ver
    /// Seed/mundo/brasil/CREDITOS.md).</summary>
    public static readonly Pais Brasil = new("brasil", "Brasil", "Brasil", "pt-BR", "/Mundo/Brasil")
    {
        Juegos = [SambaBrasil.Juego],
        Parada = "Decimoctava parada", Icono = "mu-surdo", Maestro = "El maestro Tatu", Lon = -43.2, Lat = -22.9, Episodio = 18, RotuloAbajo = true,   // Río de Janeiro
        Abre = new DateTime(2027, 4, 22, 16, 0, 0),
        Resumen = "El maestro Tatu, un armadillo de bola que lleva el tambor grande y se enrosca si alguien entra a destiempo; cinco pruebas, seis Briskas y un golpe que no hay que dar.",
        Emoji = "🥁", SalaTexto = "Seis disfraces más. La del surdo no ve por dónde va: el tambor es más grande que ella.", BriskaSello = "tatu",
        Pruebas =
        [
            new("arcade", "samba", "samba · samba", "La prueba del compás", "Ritmo de samba: tres tambores y una calle entera que va detrás. Cada golpe, cuando llega; ni antes ni después.", "/Juegos/Samba?de=mundo", "Compás", "surdo"),
            new("puzzles", "olhar", "olhar · mirar", "La prueba de la paciencia", "Tres fotos en trozos. Cada pieza entra cuando le toca, no cuando tú quieres.", "/Mundo/Brasil/Puzzles", "Paciencia", "tucana"),
            new("murdokus", "faro", "faro · olfato", "La prueba del olfato", "Ha pasado algo en el ensayo. El maestro estaba detrás del tambor, y desde ahí no se ve nada.", "/Mundo/Brasil/Murdokus", "Olfato", "capibara"),
            new("cuentos", "ouvir", "ouvir · oír", "La prueba del oído", "Un mono que perdió el rabo y una tortuga con una flauta. El maestro los cuenta al compás: no te adelantes.", "/Mundo/Brasil/Cuentos", "Oído", "jabuti"),
            new("historia", "lembrar", "lembrar · recordar", "La prueba de la memoria", "Un señor bajito con sombrero que voló delante de todo París, y un río tan grande que no tiene ni un puente.", "/Mundo/Brasil/Historia", "Memoria", "canoera"),
        ],
        Extras =
        [
            new("tour", "passeio", "passeio · paseo", "Un paseo por Brasil", "Es muy grande: no corras, que no se acaba antes.", "/Mundo/Brasil/Tour"),
            new("musica", "choro", "choro · música", "Antes del samba", "Dos discos de hace más de cien años: Nazareth tocando su «Odeon» y el «Corta-jaca» de Chiquinha Gonzaga.", "/Mundo/Brasil/Musica"),
        ],
    };

    /// <summary>La decimonovena parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (Briska sobre hielo) lo
    /// hace Sonnet. Aquí no hay lengua del lugar: los sellos van en español (lengua «es-AQ», para darles su tamaño en mundo.css). En el mapa cae por debajo del borde de
    /// tierra.svg (60° S): Pages/Mundo/Index.cshtml alarga el mapa y pinta una franja de hielo cuando esta parada se ve.</summary>
    public static readonly Pais Antartida = new("antartida", "Antártida", "Antártida", "es-AQ", "/Mundo/Antartida")
    {
        Juegos = [HieloAntartida.Juego],
        Parada = "Decimonovena parada", Icono = "mu-pinguino", Maestro = "El maestro Siete", Lon = -60, Lat = -58.5, Episodio = 19,   // la punta de la península, subida al borde del mapa
        Abre = new DateTime(2027, 4, 29, 16, 0, 0),
        Resumen = "El maestro Siete, un pingüino emperador con una anilla en la aleta que habla lo justo; cinco pruebas, seis Briskas y un corro donde el calor se reparte por turnos.",
        Emoji = "🐧", SalaTexto = "Seis disfraces más. La del huevo lleva desde el desayuno sin mover los pies.", BriskaSello = "emperadora",
        Pruebas =
        [
            new("arcade", "patinar", "patinar · resbalar", "La prueba del equilibrio", "Briska sobre hielo: aquí no se anda, se resbala hasta que algo te para. Hay que recoger los peces y llegar a la base.", "/Juegos/Hielo?de=mundo", "Equilibrio", "patinadora"),
            new("puzzles", "calma", "calma · paciencia", "La prueba de la paciencia", "Tres fotos en trozos. Júntalos: aquí, lo que no se junta se enfría.", "/Mundo/Antartida/Puzzles", "Paciencia", "foca"),
            new("murdokus", "rastro", "rastro · pista", "La prueba del olfato", "Ha pasado algo en la base. El maestro estaba en el corro, de espaldas.", "/Mundo/Antartida/Murdokus", "Olfato", "cientifica"),
            new("cuentos", "escucha", "escucha · oído", "La prueba del oído", "Aquí no hay cuentos de siempre. Hay dos historias de verdad, y una es la del maestro.", "/Mundo/Antartida/Cuentos", "Oído", "huevo"),
            new("historia", "diario", "diario · memoria", "La prueba de la memoria", "Un barco atrapado en el hielo del que volvieron todos, y por qué este sitio no es de nadie.", "/Mundo/Antartida/Historia", "Memoria", "polar"),
        ],
        Extras =
        [
            new("tour", "vuelta", "vuelta · paseo", "Un paseo por la Antártida", "Abrígate. Y no corras, que resbala.", "/Mundo/Antartida/Tour"),
            new("musica", "voces", "voces · discos", "Dos cosas de entonces", "La voz de Shackleton contando su viaje, en un cilindro de 1910, y una canción de gramófono de 1905.", "/Mundo/Antartida/Musica"),
        ],
    };

    /// <summary>La vigésima parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (La batalla de los canguros)
    /// lo hace Sonnet. Sellos en inglés, comprobados en Wikcionario (Seed/mundo/australia/CREDITOS.md).</summary>
    public static readonly Pais Australia = new("australia", "Australia", "Australia", "en-AU", "/Mundo/Australia")
    {
        Juegos = [CangurosAustralia.Juego],
        Parada = "Vigésima parada", Icono = "mu-canguro", Maestro = "La maestra Ru", Lon = 133.8, Lat = -23.7, Episodio = 20,   // el centro rojo
        Abre = new DateTime(2027, 5, 6, 16, 0, 0),
        Resumen = "La maestra Ru, una cangura roja que habla a saltos, y su cría, que opina desde la bolsa; cinco pruebas, seis Briskas y un salto que hay que mirar antes.",
        Emoji = "🦘", SalaTexto = "Seis disfraces más. La de la bolsa lleva dentro algo que no es una cría.", BriskaSello = "cangura",
        Pruebas =
        [
            new("arcade", "splash", "splash · chapuzón", "La prueba de la puntería", "La batalla de los canguros: globos de agua por turnos en la tierra roja. Briska mojó primero, pero fue sin querer.", "/Juegos/Canguros?de=mundo", "Puntería", "globera"),
            new("puzzles", "look", "look · mirar", "La prueba de la paciencia", "Tres fotos en trozos. Primero se mira el hueco y luego se pone la pieza.", "/Mundo/Australia/Puzzles", "Paciencia", "koala"),
            new("murdokus", "sniff", "sniff · olfato", "La prueba del olfato", "Ha pasado algo en el campamento. La maestra estaba lejos, a la sombra.", "/Mundo/Australia/Murdokus", "Olfato", "cucaburra"),
            new("cuentos", "listen", "listen · oír", "La prueba del oído", "Dos cuentos de los que se cuentan aquí junto al fuego. Son de risa.", "/Mundo/Australia/Cuentos", "Oído", "corchos"),
            new("historia", "recall", "recall · recordar", "La prueba de la memoria", "La gente que lleva aquí más tiempo que nadie, y un animal que nadie se creyó.", "/Mundo/Australia/Historia", "Memoria", "ornitorrinca"),
        ],
        Extras =
        [
            new("tour", "wander", "wander · paseo", "Un paseo por Australia", "Es grande. Con este sol, andando y por la sombra.", "/Mundo/Australia/Tour"),
            new("musica", "voices", "voices · voces", "Dos voces de aquí", "La risa de la cucaburra, el pájaro que despierta al campo, y Nellie Melba, de Melbourne, en un disco de 1910.", "/Mundo/Australia/Musica"),
        ],
    };

    /// <summary>La vigesimoprimera parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (El salto del lémur)
    /// lo hace Sonnet. Sellos en malgache, comprobados en Wikcionario (Seed/mundo/madagascar/CREDITOS.md).</summary>
    public static readonly Pais Madagascar = new("madagascar", "Madagascar", "Madagasikara", "mg", "/Mundo/Madagascar")
    {
        Juegos = [LemurMadagascar.Juego],
        Parada = "Vigesimoprimera parada", Icono = "mu-lemur", Maestro = "La maestra Maki", Lon = 46, Lat = -23.5, Episodio = 21,   // el sur, donde viven los de cola anillada
        Abre = new DateTime(2027, 5, 13, 16, 0, 0),
        Resumen = "La maestra Maki, una lémur de cola anillada que va delante y habla en plural; cinco pruebas, seis Briskas y una fila en la que nadie se pierde.",
        Emoji = "🌴", SalaTexto = "Seis disfraces más. La del árbol lleva toda la mañana sin que nadie la encuentre.", BriskaSello = "maki",
        Pruebas =
        [
            new("arcade", "ambony", "ambony · arriba", "La prueba del salto", "El salto del lémur: subir a saltos por un baobab, a por los mangos, con Briska de paquete. Los metros de todas las subidas se suman.", "/Juegos/Lemur?de=mundo", "Salto", "mango"),
            new("puzzles", "mijery", "mijery · mirar", "La prueba de la paciencia", "Tres fotos en trozos. Una pieza sola no es nada.", "/Mundo/Madagascar/Puzzles", "Paciencia", "camaleona"),
            new("murdokus", "fofona", "fofona · olor", "La prueba del olfato", "Ha pasado algo en el bosque. La maestra iba delante, mirando al frente.", "/Mundo/Madagascar/Murdokus", "Olfato", "ayeaye"),
            new("cuentos", "angano", "angano · cuento", "La prueba del oído", "Dos cuentos de los que se cuentan aquí cuando cae el sol: unos pájaros que buscan rey y dos discusiones.", "/Mundo/Madagascar/Cuentos", "Oído", "baobab"),
            new("historia", "tadidy", "tadidy · recuerdo", "La prueba de la memoria", "Cómo llegó la gente en piraguas desde muy lejos, y cómo la isla se quedó sola.", "/Mundo/Madagascar/Historia", "Memoria", "piragua"),
        ],
        Extras =
        [
            new("tour", "dia", "dia · viaje", "Un paseo por Madagascar", "Vamos todas. Al llegar se cuentan las colas.", "/Mundo/Madagascar/Tour"),
            new("musica", "hira", "hira · música", "Dos cantos de aquí", "El canto del indri, el lémur que canta por las mañanas, y una compañía de teatro de la capital en un disco de 1929.", "/Mundo/Madagascar/Musica"),
        ],
    };

    /// <summary>La vigesimosegunda parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (Safari de Briska) lo hace
    /// Sonnet. El país tiene doce lenguas oficiales: cada sello va en una distinta (criterio de Arq), todas comprobadas en
    /// Wikcionario (Seed/mundo/sudafrica/CREDITOS.md).</summary>
    public static readonly Pais Sudafrica = new("sudafrica", "Sudáfrica", "South Africa", "en-ZA", "/Mundo/Sudafrica")
    {
        Juegos = [SafariSudafrica.Juego],
        Parada = "Vigesimosegunda parada", Icono = "mu-suricata", Maestro = "El maestro Meerkat", Lon = 21, Lat = -27, Episodio = 22,   // el Kalahari
        Abre = new DateTime(2027, 5, 20, 16, 0, 0),
        Resumen = "El maestro Meerkat, un suricata centinela que habla bajo y no se vuelve; cinco pruebas, seis Briskas y una perra que sale movida en todas las fotos.",
        Emoji = "📷", SalaTexto = "Seis disfraces más. La de la cámara tiene un carrete entero de fotos de su propia oreja.", BriskaSello = "centinela",
        Pruebas =
        [
            new("arcade", "bona", "bona · ver, en sotho", "La prueba de la vista", "Safari de Briska: fotos desde el todoterreno, con un carrete de 24. Los puntos de todos los paseos se suman.", "/Juegos/Safari?de=mundo", "Vista", "fotografa"),
            new("puzzles", "linda", "linda · esperar, en zulú", "La prueba de la paciencia", "Tres fotos en trozos. Se mira la pieza, se espera, y ella sola dice dónde va.", "/Mundo/Sudafrica/Puzzles", "Paciencia", "pinguina"),
            new("murdokus", "ruik", "ruik · oler, en afrikáans", "La prueba del olfato", "Ha pasado algo en la madriguera. El maestro estaba de guardia, mirando hacia fuera.", "/Mundo/Sudafrica/Murdokus", "Olfato", "chacal"),
            new("cuentos", "mamela", "mamela · escuchar, en xhosa", "La prueba del oído", "Dos cuentos muy viejos: un chacal que es listo y lo sabe, y un babuino que hace de juez.", "/Mundo/Sudafrica/Cuentos", "Oído", "protea"),
            new("historia", "khumbula", "khumbula · recordar, en suazi", "La prueba de la memoria", "Un pez que todo el mundo daba por desaparecido, y un día en que un país entero hizo cola.", "/Mundo/Sudafrica/Historia", "Memoria", "celacanta"),
        ],
        Extras =
        [
            new("tour", "hamba", "hamba · andar, en zulú", "Un paseo por Sudáfrica", "En cada parada, te paras. Luego miras. En ese orden.", "/Mundo/Sudafrica/Tour"),
            new("musica", "ingoma", "ingoma · canción, en xhosa", "Una canción, dos veces", "«Nkosi Sikelel' iAfrika», que hoy es parte del himno del país: como sonó en 1994 y como la cantó Sol Plaatje en 1923.", "/Mundo/Sudafrica/Musica"),
        ],
    };

    /// <summary>La vigesimotercera parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (La carrera de Briska) lo
    /// hace Sonnet. Sellos en suajili, comprobados en Wikcionario (Seed/mundo/kenia/CREDITOS.md).</summary>
    public static readonly Pais Kenia = new("kenia", "Kenia", "Kenya", "sw", "/Mundo/Kenia")
    {
        Juegos = [CarreraKenia.Juego],
        Parada = "Vigesimotercera parada", Icono = "mu-nu", Maestro = "El maestro Nyumbu", Lon = 35.2, Lat = -1.4, Episodio = 23,   // el Mara
        Abre = new DateTime(2027, 5, 27, 16, 0, 0),
        Resumen = "El maestro Nyumbu, un ñu que va siempre al trote; cinco pruebas, seis Briskas y una perra que gana siempre los primeros doscientos metros.",
        Emoji = "🏃", SalaTexto = "Seis disfraces más. La del dorsal ha salido tan deprisa que el dorsal se ha quedado atrás.", BriskaSello = "gnu",
        Pruebas =
        [
            new("arcade", "kimbia", "kimbia · correr", "La prueba del fondo", "La carrera de Briska: correr por la sabana sin parar. Los metros de todas las carreras se suman.", "/Juegos/Carrera?de=mundo", "Fondo", "corredora"),
            new("puzzles", "tazama", "tazama · mirar", "La prueba de la vista", "Tres fotos en trozos. No se cuentan las piezas: se pone la que hay delante y, luego, la siguiente.", "/Mundo/Kenia/Puzzles", "Vista", "flamencarosa"),
            new("murdokus", "nusa", "nusa · oler", "La prueba del olfato", "Ha pasado algo en la manada. El maestro iba al trote, mirando hacia delante.", "/Mundo/Kenia/Murdokus", "Olfato", "cebra"),
            new("cuentos", "sikiliza", "sikiliza · escuchar", "La prueba del oído", "Dos cuentos de los que se cuentan aquí desde hace mucho. El final llega solo.", "/Mundo/Kenia/Cuentos", "Oído", "tejedor"),
            new("historia", "kumbuka", "kumbuka · recordar", "La prueba de la memoria", "Una mujer que plantó un árbol, y otro, y otro; y un corredor de estas tierras altas que ganó en México.", "/Mundo/Kenia/Historia", "Memoria", "plantadora"),
        ],
        Extras =
        [
            new("tour", "twende", "twende · vamos", "Un paseo por Kenia", "Nueve paradas, sin correr. El país no se va.", "/Mundo/Kenia/Tour"),
            new("musica", "wimbo", "wimbo · canción", "Dos músicas de Kenia", "El himno del país, tocado por una banda, y un hombre que canta en una grabación de 1911.", "/Mundo/Kenia/Musica"),
        ],
    };

    /// <summary>La vigesimocuarta parada. Solo existe para los demás a partir de <c>Abre</c>. El juego (La ceremonia del café) no es
    /// de Fable. Sellos en amárico, con su escritura, comprobados en Wikcionario (Seed/mundo/etiopia/CREDITOS.md).</summary>
    public static readonly Pais Etiopia = new("etiopia", "Etiopía", "ኢትዮጵያ", "am", "/Mundo/Etiopia")
    {
        Juegos = [CafeEtiopia.Juego],
        Parada = "Vigesimocuarta parada", Icono = "mu-loba", Maestro = "La maestra Kebero", Lon = 39.7, Lat = 7, Episodio = 24,   // las montañas de Bale
        Abre = new DateTime(2027, 6, 3, 16, 0, 0),
        Resumen = "La maestra Kebero, una loba roja que es prima lejana de Briska; cinco pruebas, seis Briskas y un café que no se puede tomar con prisa.",
        Emoji = "☕", SalaTexto = "Seis disfraces más. La de la cafetera ha servido tres rondas y no ha probado ninguna. Dice que con el olor le vale. No le vale.", BriskaSello = "lobaroja",
        Pruebas =
        [
            new("arcade", "ቡና", "ቡና · buna, café", "La prueba del café", "La ceremonia del café: tostar, moler y servir las rondas sin que nadie se vaya. Con dos días superados, vale.", "/Juegos/Cafe?de=mundo", "Café", "jebena"),
            new("puzzles", "ዓይን", "ዓይን · ayn, ojo", "La prueba de la vista", "Tres fotos en trozos. Primero las esquinas, luego los bordes, luego lo demás.", "/Mundo/Etiopia/Puzzles", "Vista", "gelada"),
            new("murdokus", "አፍንጫ", "አፍንጫ · afincha, nariz", "La prueba del olfato", "Ha pasado algo durante el café. La maestra estaba sentada, esperando su taza.", "/Mundo/Etiopia/Murdokus", "Olfato", "palomitas"),
            new("cuentos", "ጆሮ", "ጆሮ · joro, oreja", "La prueba del oído", "Dos cuentos de los que se cuentan mientras se hace el café, que da tiempo.", "/Mundo/Etiopia/Cuentos", "Oído", "ibice"),
            new("historia", "ታሪክ", "ታሪክ · tarik, historia", "La prueba de la memoria", "Unos huesos de hace más de tres millones de años, y una fruta roja que acabó en las tazas de medio mundo.", "/Mundo/Etiopia/Historia", "Memoria", "buscahuesos"),
        ],
        Extras =
        [
            new("tour", "ጉዞ", "ጉዞ · guzo, viaje", "Un paseo por Etiopía", "Nueve paradas, por orden. La cuarta va después de la tercera.", "/Mundo/Etiopia/Tour"),
        ],
    };

    /// <summary>La última parada: la vuelta a casa (Arq, 2026-12-29). No hay maestro nuevo: la maestra es Briska y las pruebas las traen los
    /// maestros del viaje. La de reflejos es el torneo (<see cref="TorneoEspana"/>): no es un juego de <see cref="Marcas.Solos"/>, así que
    /// <c>Juegos</c> va vacío. «Casa» no se sitúa en ningún pueblo. Sellos en castellano.</summary>
    public static readonly Pais Espana = new("espana", "España", "España", "es-ES", "/Mundo/Espana")
    {
        Juegos = [],
        Parada = "Última parada", Icono = "mu-casa", Maestro = "La maestra Briska", Lon = -3.7, Lat = 40.4, Episodio = 25,   // el punto «Casa» del mapa
        Abre = new DateTime(2027, 6, 10, 16, 0, 0),
        Resumen = "La vuelta a casa: la maestra es Briska, los maestros del viaje han venido todos y queda una hoja por sellar. Cinco pruebas, nueve Briskas y el torneo de todo el viaje.",
        Emoji = "🏠", SalaTexto = "Nueve disfraces más, los últimos. La de la maleta todavía no la ha deshecho. Dice que por si acaso.", BriskaSello = "milhuellas",
        Pruebas =
        [
            new("arcade", "jugar", "jugar · a todo, otra vez", "La prueba del torneo", $"El torneo de la vuelta a casa: una casilla por cada país del viaje. Con {TorneoEspana.CasillasPrueba} selladas, vale.", "/Mundo/Espana/Torneo", "Torneo", "medallas"),
            new("puzzles", "mirar", "mirar · lo de cerca", "La prueba de la vista", "Tres fotos de aquí al lado, en trozos.", "/Mundo/Espana/Puzzles", "Vista", "botijo"),
            new("murdokus", "oler", "oler · en casa", "La prueba del olfato", "Ha pasado algo en casa, con la casa llena de maestros. Por una vez, Briska tiene coartada.", "/Mundo/Espana/Murdokus", "Olfato", "tortilla"),
            new("cuentos", "oír", "oír · hasta el final", "La prueba del oído", "Dos cuentos de aquí. Hoy los cuenta ella.", "/Mundo/Espana/Cuentos", "Oído", "quijota"),
            new("historia", "recordar", "recordar · lo de aquí", "La prueba de la memoria", "Dos capítulos del país de casa, que era el que menos se sabía.", "/Mundo/Espana/Historia", "Memoria", "bisonte"),
        ],
        Extras =
        [
            new("tour", "paseo", "paseo · por aquí cerca", "Un paseo por España", "Nueve paradas que estaban a la vuelta de la esquina.", "/Mundo/Espana/Tour"),
            new("musica", "música", "música · de aquí", "Dos guitarras", "Una danza de Granados tocada en un concierto y un «Capricho árabe» de Tárrega en un disco de 1928.", "/Mundo/Espana/Musica"),
        ],
    };

    public static readonly Pais[] Paises = [China, Japon, India, Arabia, Egipto, Rusia, Laponia, Noruega, ReinoUnido, Francia, Italia, Grecia, Marruecos, Senegal, Eeuu, Mexico, Peru, Brasil, Antartida, Australia, Madagascar, Sudafrica, Kenia, Etiopia, Espana];
    /// <summary>
    /// Las que se enseñan en el mapa y en el pasaporte: las que ya puede abrir y, cerrada, solo la siguiente («próximamente»).
    /// De las de más allá no se dice ni el nombre: el destino es sorpresa.
    /// </summary>
    public static IEnumerable<Pais> Visibles(System.Security.Claims.ClaimsPrincipal u)
    {
        var anunciada = false;
        foreach (var p in Paises)
        {
            if (p.Abierto(u)) { yield return p; continue; }
            if (anunciada) yield break;
            anunciada = true; yield return p;
        }
    }

    /// <summary>Juegos hechos antes que su país (todavía no está en <see cref="Paises"/>), con su fecha. Al añadir el país pasan a sus <see cref="Pais.Juegos"/>.</summary>
    public static readonly (string Juego, DateTime Abre)[] JuegosSinPais =
        [];

    /// <summary>¿Es de una parada que aún no ha abierto? Vale para el id de un juego y para «briska:{id}». Lo de una parada cerrada es sorpresa: no se
    /// enseña en ningún sitio común, aunque el administrador ya lo haya jugado.</summary>
    public static bool Cerrado(string juego) =>
        Paises.Any(p => !p.YaAbierto && (p.Juegos.Contains(juego) || juego.StartsWith("briska:") && p.Briskas.Any(b => b.Id == juego[7..])))
        || JuegosSinPais.Any(j => j.Juego == juego && Reloj.Ahora < j.Abre);

    public static Pais? PaisDe(string? id) => Paises.FirstOrDefault(p => p.Id == id);

    public static readonly Lectura[] Lecturas =
    [
        new(Carta, "carta.md", "carta", "La carta de la Hermandad", "Llegó con lacre, con membrete y con un mordisco", "信", "Acepto la misión", "/Mundo"),
        new(China.Llegada, "china/llegada.md", "diario", "De cómo llegamos a China sin billete", "Diario de Bripulgosa · China, día 1", "到", "Hemos llegado", "/Mundo/China", "china"),
        new(China.Despedida, "china/sello.md", "diario", "De cómo nos sellaron el pasaporte", "Diario de Bripulgosa · China, último día", "中国", "Sellado", "/Mundo", "china"),
        new(Japon.Llegada, "japon/llegada.md", "diario", "De cómo llegamos a Japón en la misma caja", "Diario de Bripulgosa · Japón, día 1", "着", "Hemos llegado", "/Mundo/Japon", "japon"),
        new(India.Llegada, "india/llegada.md", "diario", "De cómo llegamos a India por urgente", "Diario de Bripulgosa · India, día 1", "यात्रा", "Hemos llegado", "/Mundo/India", "india"),
        new(Arabia.Llegada, "arabia/llegada.md", "diario", "De cómo llegamos a Arabia por mar", "Diario de Bripulgosa · Arabia, día 1", "رحلة", "Leído", "/Mundo/Arabia", "arabia"),
        new(India.Despedida, "india/sello.md", "diario", "De cómo nos sellaron a la primera", "Diario de Bripulgosa · India, último día", "भारत", "Sellado", "/Mundo", "india"),
        new(Egipto.Llegada, "egipto/llegada.md", "diario", "De cómo llegamos a Egipto río arriba", "Diario de Bripulgosa · Egipto, día 1", "رحلة", "Leído", "/Mundo/Egipto", "egipto"),
        new(Rusia.Llegada, "rusia/llegada.md", "diario", "De cómo llegamos a Rusia envueltas en algodón", "Diario de Bripulgosa · Rusia, día 1", "путь", "Leído", "/Mundo/Rusia", "rusia"),
        new(Arabia.Despedida, "arabia/sello.md", "diario", "De cómo nos sellaron bajo las estrellas", "Diario de Bripulgosa · Arabia, última noche", "بلاد العرب", "Sellado", "/Mundo", "arabia"),
        new(Laponia.Llegada, "laponia/llegada.md", "diario", "De cómo llegamos a Laponia con un oso que toca el tambor", "Diario de Bripulgosa · Laponia, día 1", "matka", "Leído", "/Mundo/Laponia", "laponia"),
        new(Noruega.Llegada, "noruega/llegada.md", "diario", "De cómo llegamos a Noruega y nos cobraron la entrada", "Diario de Bripulgosa · Noruega, día 1", "reise", "Leído", "/Mundo/Noruega", "noruega"),
        new(ReinoUnido.Llegada, "reinounido/llegada.md", "diario", "De cómo llegamos a Londres oliendo a pescado", "Diario de Bripulgosa · Reino Unido, día 1", "diary", "Leído", "/Mundo/ReinoUnido", "reinounido"),
        new(Francia.Llegada, "francia/llegada.md", "diario", "De cómo llegamos a París dentro de una cesta", "Diario de Bripulgosa · Francia, día 1", "journal", "Leído", "/Mundo/Francia", "francia"),
        new(Italia.Llegada, "italia/llegada.md", "diario", "De cómo llegamos a Roma sin frenar", "Diario de Bripulgosa · Italia, día 1", "diario", "Leído", "/Mundo/Italia", "italia"),
        new(Grecia.Llegada, "grecia/llegada.md", "diario", "De cómo llegamos a Grecia en un barco de noche", "Diario de Bripulgosa · Grecia, día 1", "ΤΕΤΡΑΔΙΟ", "Leído", "/Mundo/Grecia", "grecia"),
        new(Marruecos.Llegada, "marruecos/llegada.md", "diario", "De cómo llegamos a Marruecos y nos perdimos enseguida", "Diario de Bripulgosa · Marruecos, día 1", "رحلة", "Leído", "/Mundo/Marruecos", "marruecos"),
        new(Grecia.Despedida, "grecia/sello.md", "diario", "De cómo nos sellaron despacio", "Diario de Bripulgosa · Grecia, último día", "ΕΛΛΑΔΑ", "Sellado", "/Mundo", "grecia"),
        new(Senegal.Llegada, "senegal/llegada.md", "diario", "De cómo llegamos a Senegal y Briska se comió el juego", "Diario de Bripulgosa · Senegal, día 1", "tukki", "Leído", "/Mundo/Senegal", "senegal"),
        new(Eeuu.Llegada, "eeuu/llegada.md", "diario", "De cómo llegamos a Estados Unidos y Briska quiso mandar en la bola", "Diario de Bripulgosa · Estados Unidos, día 1", "trip", "Leído", "/Mundo/EstadosUnidos", "eeuu"),
        new(Espana.Llegada, "espana/llegada.md", "diario", "De cómo volvimos a casa y la casa se llenó de maestros", "Diario de Bripulgosa · España, día 1", "hola", "Leído", "/Mundo/Espana", "espana"),
        new(Etiopia.Llegada, "etiopia/llegada.md", "diario", "De cómo llegamos a Etiopía y Briska encontró una prima", "Diario de Bripulgosa · Etiopía, día 1", "ሰላም", "Leído", "/Mundo/Etiopia", "etiopia"),
        new(Kenia.Llegada, "kenia/llegada.md", "diario", "De cómo llegamos a Kenia y Briska ganó los primeros doscientos metros", "Diario de Bripulgosa · Kenia, día 1", "jambo", "Leído", "/Mundo/Kenia", "kenia"),
        new(Sudafrica.Llegada, "sudafrica/llegada.md", "diario", "De cómo llegamos a Sudáfrica y Briska salió movida", "Diario de Bripulgosa · Sudáfrica, día 1", "dumela", "Leído", "/Mundo/Sudafrica", "sudafrica"),
        new(Madagascar.Llegada, "madagascar/llegada.md", "diario", "De cómo llegamos a Madagascar y Briska llegó la primera a ninguna parte", "Diario de Bripulgosa · Madagascar, día 1", "salama", "Leído", "/Mundo/Madagascar", "madagascar"),
        new(Australia.Llegada, "australia/llegada.md", "diario", "De cómo llegamos a Australia y Briska saltó sin mirar", "Diario de Bripulgosa · Australia, día 1", "g'day", "Leído", "/Mundo/Australia", "australia"),
        new(Antartida.Llegada, "antartida/llegada.md", "diario", "De cómo llegamos a la Antártida y Briska no supo parar", "Diario de Bripulgosa · Antártida, día 1", "hielo", "Leído", "/Mundo/Antartida", "antartida"),
        new(Brasil.Llegada, "brasil/llegada.md", "diario", "De cómo llegamos a Brasil y Briska ladró donde no tocaba", "Diario de Bripulgosa · Brasil, día 1", "viagem", "Leído", "/Mundo/Brasil", "brasil"),
        new(Peru.Llegada, "peru/llegada.md", "diario", "De cómo llegamos a Perú y Briska metió una piedra en un rincón", "Diario de Bripulgosa · Perú, día 1", "ñan", "Leído", "/Mundo/Peru", "peru"),
        new(Mexico.Llegada, "mexico/llegada.md", "diario", "De cómo llegamos a México y Briska le dio a todo menos a la piñata", "Diario de Bripulgosa · México, día 1", "viaje", "Leído", "/Mundo/Mexico", "mexico"),
        new(Marruecos.Despedida, "marruecos/sello.md", "diario", "De cómo nos sellaron con una estrella", "Diario de Bripulgosa · Marruecos, último día", "المغرب", "Sellado", "/Mundo", "marruecos"),
        new(Senegal.Despedida, "senegal/sello.md", "diario", "De cómo nos sellaron con cuatro semillas", "Diario de Bripulgosa · Senegal, último día", "Senegaal", "Sellado", "/Mundo", "senegal"),
        new(Espana.Despedida, "espana/sello.md", "diario", "De cómo se llenó el pasaporte", "Diario de Bripulgosa · España, último día", "España", "Sellado", "/Mundo", "espana"),
        new(Etiopia.Despedida, "etiopia/sello.md", "diario", "De cómo nos sellaron a la tercera taza", "Diario de Bripulgosa · Etiopía, último día", "ኢትዮጵያ", "Sellado", "/Mundo", "etiopia"),
        new(Kenia.Despedida, "kenia/sello.md", "diario", "De cómo nos sellaron sin parar", "Diario de Bripulgosa · Kenia, último día", "Kenya", "Sellado", "/Mundo", "kenia"),
        new(Sudafrica.Despedida, "sudafrica/sello.md", "diario", "De cómo nos sellaron sin movernos del sitio", "Diario de Bripulgosa · Sudáfrica, último día", "South Africa", "Sellado", "/Mundo", "sudafrica"),
        new(Madagascar.Despedida, "madagascar/sello.md", "diario", "De cómo nos sellaron mirando hacia atrás", "Diario de Bripulgosa · Madagascar, último día", "Madagasikara", "Sellado", "/Mundo", "madagascar"),
        new(Australia.Despedida, "australia/sello.md", "diario", "De cómo nos sellaron con los pies quietos", "Diario de Bripulgosa · Australia, último día", "Australia", "Sellado", "/Mundo", "australia"),
        new(Antartida.Despedida, "antartida/sello.md", "diario", "De cómo nos sellaron de espaldas al viento", "Diario de Bripulgosa · Antártida, último día", "Antártida", "Sellado", "/Mundo", "antartida"),
        new(Brasil.Despedida, "brasil/sello.md", "diario", "De cómo nos sellaron sin hacer ni un ruido", "Diario de Bripulgosa · Brasil, último día", "Brasil", "Sellado", "/Mundo", "brasil"),
        new(Peru.Despedida, "peru/sello.md", "diario", "De cómo nos sellaron sin empujar ni una piedra de más", "Diario de Bripulgosa · Perú, último día", "Perú", "Sellado", "/Mundo", "peru"),
        new(Mexico.Despedida, "mexico/sello.md", "diario", "De cómo nos sellaron con los ojos tapados", "Diario de Bripulgosa · México, último día", "México", "Sellado", "/Mundo", "mexico"),
        new(Eeuu.Despedida, "eeuu/sello.md", "diario", "De cómo nos sellaron con una llave inglesa", "Diario de Bripulgosa · Estados Unidos, último día", "USA", "Sellado", "/Mundo", "eeuu"),
        new(Italia.Despedida, "italia/sello.md", "diario", "De cómo nos sellaron con tomate", "Diario de Bripulgosa · Italia, último día", "Italia", "Sellado", "/Mundo", "italia"),
        new(Francia.Despedida, "francia/sello.md", "diario", "De cómo nos sellaron con una trufa", "Diario de Bripulgosa · Francia, último día", "France", "Sellado", "/Mundo", "francia"),
        new(ReinoUnido.Despedida, "reinounido/sello.md", "diario", "De cómo nos sellaron a las cinco en punto", "Diario de Bripulgosa · Reino Unido, último día", "Britain", "Sellado", "/Mundo", "reinounido"),
        new(Noruega.Despedida, "noruega/sello.md", "diario", "De cómo nos sellaron con una pata mojada", "Diario de Bripulgosa · Noruega, último día", "Norge", "Sellado", "/Mundo", "noruega"),
        new(Laponia.Despedida, "laponia/sello.md", "diario", "De cómo nos selló una señora con cuernos", "Diario de Bripulgosa · Laponia, último día", "Lappi", "Sellado", "/Mundo", "laponia"),
        new(Rusia.Despedida, "rusia/sello.md", "diario", "De cómo nos sellaron cinco veces", "Diario de Bripulgosa · Rusia, último día", "Россия", "Sellado", "/Mundo", "rusia"),
        new(Egipto.Despedida, "egipto/sello.md", "diario", "De cómo nos selló una gata sin mirar", "Diario de Bripulgosa · Egipto, último día", "مصر", "Sellado", "/Mundo", "egipto"),
        new(Japon.Despedida, "japon/sello.md", "diario", "De cómo el maestro encontró el sello", "Diario de Bripulgosa · Japón, último día", "日本", "Sellado", "/Mundo", "japon"),
        // Los cuentos del maestro Shi (la prueba del oído): los cuenta él, los apunta Bripulgosa y Briska interrumpe
        Cuento(China, "nian", "El monstruo de la última noche", "Por qué el Año Nuevo es rojo y hace tanto ruido"),
        Cuento(China, "carrera", "La gran carrera", "Doce animales, un río y un perro que se entretuvo"),
        Cuento(China, "mulan", "La balada de Mulan", "La canción de verdad: sin dragón y sin grillo"),
        Cuento(China, "tejedora", "El pastor y la tejedora", "Dos estrellas, un río de plata y todas las urracas del mundo"),
        Cuento(China, "serpiente", "La Serpiente Blanca", "Un paraguas prestado en el Lago del Oeste"),
        Cuento(China, "reymono", "El Rey Mono", "De cómo un mono de piedra puso el cielo patas arriba"),

        // La historia de China en ocho ratos (la prueba de la memoria), con sus fotos y obras
        Historia(China, "huesos", "Preguntas en un hueso", "Los reyes Shang, los adivinos y la escritura más antigua de China"),
        Historia(China, "emperador", "El hombre que quiso durar para siempre", "El Primer Emperador y su ejército de barro"),
        Historia(China, "seda", "El camino que nadie llamó así", "Zhang Qian, los camellos y la Ruta de la Seda"),
        Historia(China, "inventos", "Cuatro inventos y un susto", "Papel, imprenta, brújula y pólvora"),
        Historia(China, "muralla", "La muralla que son muchas", "Tres mentiras y una verdad sobre la Gran Muralla"),
        Historia(China, "tang", "Cuando los funcionarios eran poetas", "La China de los Tang, Li Bai y Du Fu"),
        Historia(China, "zhenghe", "Los barcos del tesoro", "El almirante Zheng He y una jirafa que pasó por otra cosa"),
        Historia(China, "ciudad", "La casa del maestro Shi", "La Ciudad Prohibida, de Yongle al último emperador"),

        // Japón (textos de Atlas): los cuentos y los capítulos del maestro Baozi
        Cuento(Japon, "momotaro", "El niño del melocotón", "Momotarō, tres bolitas de mijo y un perro que se apuntó el primero"),
        Cuento(Japon, "kaguya", "La princesa de la luna", "El cuento más antiguo de Japón: una caña que brilla, cinco pretendientes y un monte que echa humo"),

        Cuento(Japon, "urashima", "El pescador que llegó tarde", "Urashima Tarō, una tortuga agradecida y una caja que no había que abrir"),

        Historia(Japon, "samurais", "Los que sirven", "Los samuráis, el shōgun y un viento que llegó dos veces a tiempo"),
        Historia(Japon, "cerrado", "El país cerrado con llave", "Dos siglos y medio de paz, una isla con forma de abanico y cuatro barcos negros"),
        Historia(Japon, "flotante", "El mundo flotante", "Estampas al precio de un cuenco de fideos, una ola con garras y un viejo loco por el dibujo"),

        // India (textos de Atlas): dos cuentos y dos capítulos de la maestra Moti
        Cuento(India, "mono", "El mono y el cocodrilo", "Un cuento de hace dos mil años, un río muy ancho y un corazón guardado en una rama"),
        Cuento(India, "birbal", "Las ocurrencias de Birbal", "Un emperador, noventa y cinco mil cuervos y un arroz que no se hacía"),
        Historia(India, "cero", "El número que no es nada", "De cómo la India le puso reglas al cero y medio mundo tardó en fiarse"),
        Historia(India, "taj", "El edificio que se hizo para mirarlo", "Los mogoles, Shah Jahan y veinte años de mármol blanco"),

        // Arabia (textos de Atlas): los cuentos de las noches de caravana y los dos capítulos de la maestra Yamila
        Cuento(Arabia, "simbad", "Simbad el Marino", "Las mil y una noches, una isla que se movía y un valle de diamantes con mala vecindad"),
        Cuento(Arabia, "genio", "El pescador y el genio", "Cuatro veces la red, una vasija de cobre y alguien que llevaba demasiado tiempo esperando"),

        Historia(Arabia, "sabiduria", "La Casa de la Sabiduría", "Bagdad, el papel, los traductores y un señor que dio nombre al álgebra y al algoritmo"),
        Historia(Arabia, "estrellas", "Los nombres de las estrellas", "Por qué el cielo se dice en árabe, una errata de ochocientos años y una nubecilla"),

        // Egipto (textos de Atlas): los cuentos de la azotea y los dos capítulos de la maestra Nefer
        Cuento(Egipto, "naufrago", "El náufrago", "Un cuento de hace cuatro mil años: una ola, una isla donde no falta de nada y una serpiente con barba"),
        Cuento(Egipto, "goha", "Las ocurrencias de Goha", "Diez burros que son nueve, un olor que se paga con ruido y una olla que tuvo una hija"),

        Historia(Egipto, "piramide", "Cómo se levanta una pirámide", "Dos millones de piedras, el pueblo de los obreros, el diario de Merer y un truco con agua"),
        Historia(Egipto, "rosetta", "La piedra que hablaba tres veces", "Mil cuatrocientos años sin saber leer, un decreto aburridísimo y un francés que se desmayó"),

        // Rusia (textos de Atlas): los cuentos de la cuarta, pegada a la estufa, y los dos capítulos de la pequeña
        Cuento(Rusia, "nabo", "El nabo gigante y La manopla", "Dos cuentos de ir sumando: uno para sacar, otro para caber, y en los dos hay perro"),
        Cuento(Rusia, "masha", "Masha y el oso", "Una niña, una cesta de empanadillas y un oso que no mira hacia atrás"),

        Historia(Rusia, "transiberiano", "El tren más largo del mundo", "Veinticinco años de pico y pala, una ciudad que salió de un puente y raíles sobre un lago helado"),
        Historia(Rusia, "espacio", "Los primeros que salieron", "Una bola que pita, una perra de la calle, un «¡vámonos!» y una gaviota"),

        // Laponia (textos de Atlas): Aila cuenta en la puerta del cobertizo, rumiando, con pausas largas
        Cuento(Laponia, "rabo", "Por qué el oso tiene el rabo corto", "Un zorro con hambre, un agujero en el hielo y un oso que aguanta toda la noche"),
        Cuento(Laponia, "zorro", "Los fuegos del zorro", "Un zorro que corre por los montes, un rabo que saca chispas y una luz a la que no se le silba"),

        Historia(Laponia, "sami", "Sápmi, el país sin rayas", "Los que estaban antes de las fronteras: ocho estaciones, nueve lenguas y decenas de palabras para la nieve"),
        Historia(Laponia, "aurora", "Qué es una aurora", "Un sol que sopla, una Tierra que es un imán y un noruego que encendió el cielo dentro de una caja"),

        // Noruega (textos de Atlas): Gunnar cuenta a gritos; los cuentos, en el muelle, y la historia, desde lo alto del mástil
        Cuento(Noruega, "cabritos", "Los tres cabritos Gruff", "Un puente, un trol que cobra por pasar y tres hermanos que se llaman igual"),
        Cuento(Noruega, "comilon", "El que se midió con el trol comiendo", "Un queso, una olla de gachas y un trol que no miró la puerta"),

        Historia(Noruega, "vikingos", "Los vikingos de verdad", "Sin cuernos y con peine: un barco que se doblaba, monedas de Bagdad y América quinientos años antes"),
        Historia(Noruega, "bacalao", "El bacalao que dio la vuelta al mundo", "Un pez que camina, se cuelga y se embarca, un náufrago de Venecia y un guiso noruego con nombre español"),
        // Reino Unido (textos de Atlas): Gwen cuenta bajito; los cuentos, a las cinco con el té, y la historia, andando en fila
        Cuento(ReinoUnido, "whittington", "Dick Whittington y su gato", "Un chico sin zapatos, unas campanas que dicen que vuelva y una gata que vale un tesoro"),
        Cuento(ReinoUnido, "habichuelas", "Jack y las habichuelas mágicas", "Una vaca por cinco habichuelas, una mata hasta las nubes y un ogro que rima mal"),
        Historia(ReinoUnido, "anning", "La niña que encontró un monstruo", "Mary Anning, un acantilado que se cae a trozos y un pez lagarto de cinco metros"),
        Historia(ReinoUnido, "guias", "Los primeros perros guía", "Un médico, un artículo, una carta, una calle de Nueva York y cuatro perras en un garaje"),
        // Francia (textos de Atlas): Colette cuenta desde el banco del fondo del café, con sus siete montones de cartas
        Cuento(Francia, "gato", "El gato con botas", "Un molino, un burro y un gato; un marqués que no existe y un ogro que cabe en una bota"),
        Cuento(Francia, "pulgarcito", "Pulgarcito", "Piedrecitas blancas, unas migas mal pensadas y las botas de siete leguas (no sale ninguna pulga)"),
        Historia(Francia, "lascaux", "Los que pintaban a oscuras", "Cuatro chicos, un perro que se llamaba Robot y seiscientos animales de hace diecisiete mil años"),
        Historia(Francia, "braille", "El invento de los seis puntos", "Louis Braille, un taller, un capitán con doce puntos y un chico de quince años que lo arregló"),
        Cuento(Italia, "pinocho", "Pinocho", "Un leño que habla, una chaqueta vendida en invierno, una nariz y un país donde siempre es jueves"),
        Cuento(Italia, "pulga", "La pulga", "Un rey, una pulga grande como un cordero, un abrigo y un ogro con buena nariz (este sí va de pulgas)"),
        Historia(Italia, "pompeya", "La ciudad con el pan en el horno", "Pompeya un día cualquiera: ochenta y un panes, bares con mostrador, once mil letreros y un perro negro"),
        Historia(Italia, "leonardo", "El hombre que lo apuntaba todo", "Leonardo da Vinci: siete mil páginas escritas al revés, un paracaídas, unas alas y un asador"),
        Cuento(Grecia, "esopo", "Tres fábulas de Esopo", "Una zorra que no llega, un ratón que roe despacio y una carrera que la maestra conoce de familia"),
        Cuento(Grecia, "ciclope", "Ulises y el cíclope", "Una cueva llena de quesos, un gigante de un solo ojo y un hombre que dijo llamarse Nadie"),
        Historia(Grecia, "juegos", "La carrera de los mil años", "Olimpia: un cocinero con corona de olivo, una tregua, una princesa con caballos y la vuelta en 1896"),
        Historia(Grecia, "anticitera", "La máquina del fondo del mar", "Unos buscadores de esponjas, un pedazo de bronce verde y treinta ruedas que sabían dónde estaba la Luna"),
        Cuento(Marruecos, "erizo", "El erizo y el chacal", "Un campo a medias, cebollas, trigo y un pozo con dos cubos: un cuento amazig donde gana el pequeño"),
        Cuento(Marruecos, "hdidan", "Hdidán y la ogresa", "Siete hermanos, una casa de hierro y una ogresa con muy mal despertar"),
        Historia(Marruecos, "battuta", "El chico que no volvía por el mismo camino", "Ibn Battuta, de Tánger: un burro, veintinueve años, ciento veinte mil kilómetros y ningún cuaderno"),
        Historia(Marruecos, "fatima", "La escuela del tejado verde", "Fátima al Fihri y Al Qarawiyyin: dos hermanas, un corro en cada columna y una puerta con cuatro llaves"),
        Cuento(Senegal, "leuk", "Leuk la liebre y Buki la hiena", "Una cuerda muy larga, un granero con un agujero y dos primos: la lista y la tragona"),
        Cuento(Senegal, "alreves", "El árbol plantado del revés", "Por qué el baobab tiene las raíces arriba, contado de dos maneras, para elegir"),
        Historia(Senegal, "griots", "La gente que se acuerda de todo", "Los griots, la kora de veintiuna cuerdas y Sunyata, el niño que no andaba y fundó un imperio"),
        Historia(Senegal, "baobab", "El vecino más viejo del pueblo", "El baobab: mil años sin llevar la cuenta, agua en el tronco, pan de mono y una flor que dura una noche"),
        Cuento(Eeuu, "ardilla", "Por qué la ardilla tiene rayas", "Un oso que lo podía todo, una ardilla que esperó toda la noche y lo estropeó al final: un cuento de los pueblos haudenosaunee"),
        Cuento(Eeuu, "bunyan", "Paul Bunyan y el buey azul", "Un cuento de exagerar de los leñadores: un gigante, un buey azul y diez mil lagos que son pisadas"),
        Historia(Eeuu, "wright", "Doce segundos", "Wilbur y Orville Wright, mecánicos de bicicletas: mil caídas en una playa y el primer vuelo, en 1903"),
        Historia(Eeuu, "sequoyah", "El hombre que inventó las letras él solo", "Sequoyah, platero cheroqui que no sabía leer: doce años, ochenta y cinco signos y una hija de seis años"),
        Cuento(Mexico, "conejo", "El conejo y el coyote", "Una peña que no se caía, un queso en una laguna y una escalera hasta la luna: un cuento de los zapotecos de Oaxaca"),
        Cuento(Mexico, "urdemalas", "Pedro de Urdemalas y la olla que hervía sola", "Un pícaro que llegó en barco hace quinientos años, una olla sin lumbre y un árbol que daba monedas"),
        Historia(Mexico, "maiz", "La merienda que salió de aquí", "El maíz, que antes fue una hierba; el chocolate, que era amargo y era dinero; y el tomate, que estuvo doscientos años de adorno"),
        Historia(Mexico, "mayas", "El cero, otra vez", "Los mayas contaban de veinte en veinte, miraban el cielo sin un cristal e inventaron el cero por su cuenta, al otro lado del mundo"),
        Cuento(Peru, "condor", "El zorro que subió a las nubes", "Un zorro con prisa, un cóndor con paciencia y una fiesta de la que cayeron el maíz y las papas: un cuento de los quechuas de los Andes"),
        Cuento(Peru, "sapo", "La carrera del sapo y el zorro", "Un cerro muy alto, un zorro que corre sin guardar nada y un sapo con muchísimos primos"),
        Historia(Peru, "caminos", "El camino grande", "Treinta mil kilómetros sin una rueda, unos muchachos que corrían por turnos y un puente de hierba que se hace nuevo cada año"),
        Historia(Peru, "quipus", "Las cuentas con nudos", "Un país enorme sin letras que lo apuntaba todo en cuerdas: los quipus, sus guardianes y los que aún no sabemos leer"),
        Cuento(Brasil, "mono", "El mono que perdió el rabo", "Un rabo, una navaja, una sardina, un saco de harina y una guitarra: un cuento popular de Brasil que se va cantando"),
        Cuento(Brasil, "jabuti", "El jabutí y la flauta", "Una tortuga que toca, una caja que no había que abrir y una piedra pintada: un cuento de los pueblos tupíes de la Amazonia"),
        Historia(Brasil, "dumont", "El señor que aparcaba en el cielo", "Santos-Dumont, su dirigible atado a la puerta de un café, los doscientos veinte metros del 14-bis y la discusión de quién voló primero"),
        Historia(Brasil, "rio", "El río sin otra orilla", "El Amazonas: de un hilo de agua en el Perú a un mar dulce, el viaje sin vuelta de Orellana, un delfín rosa y una ola que dura media hora"),
        Cuento(Antartida, "emperador", "El año del emperador", "Cien kilómetros andando, un solo huevo, dos meses de pie a oscuras y una voz entre miles: lo cuenta el maestro, que lo ha hecho tres veces"),
        Cuento(Antartida, "huevo", "El peor viaje del mundo", "Una historia verdadera de 1911: tres hombres, cinco huevos, sesenta grados bajo cero y una tienda que se llevó el viento"),
        Historia(Antartida, "endurance", "El barco que se llamaba Aguante", "Shackleton y el Endurance: un barco atrapado en el hielo, un bote de siete metros, un banjo y veintiocho hombres que volvieron todos"),
        Historia(Antartida, "tratado", "El sitio que no es de nadie", "El Tratado Antártico: siete porciones de tarta en un cajón, catorce reglas, y para qué sirve el hielo de hace ochocientos mil años"),
        Cuento(Australia, "bicicleta", "La bicicleta de Mulga Bill", "El mejor jinete de Walgett al mar se compra una máquina de dos ruedas y la monta sin mirarla: un poema de Banjo Paterson, de 1896, contado junto al fuego"),
        Cuento(Australia, "bicho", "El triantiwontigongolope", "Ni araña ni mosca, come bocadillos de jabón y ronronea si lo llamas bien: un poema de C. J. Dennis, de 1921, con notas de una pulga que de bichos entiende"),
        Historia(Australia, "anguilas", "Los canales de las anguilas", "Budj Bim: un volcán, un pez que viene de tres mil kilómetros y las obras de piedra del pueblo gunditjmara, más viejas que las pirámides"),
        Historia(Australia, "ornitorrinco", "El animal que nadie se creyó", "Una piel que llegó a Londres en 1799, un sabio con tijeras buscando las costuras y un telegrama de cuatro palabras, ochenta y cinco años después"),
        Cuento(Madagascar, "rey", "Los pájaros que querían un rey", "Todos los pájaros se reúnen para elegir rey: el búho no va, el halcón se presenta y gana uno negro, con cresta, que canta como todos. Un cuento malgache."),
        Cuento(Madagascar, "discusiones", "Dos discusiones", "Una avispa y un saltamontes se dicen lo feos que son, y unos patos se ríen de unas palomas desde su charca. Un cuento betsileo y otro antambahoaka."),
        Historia(Madagascar, "piraguas", "Los que llegaron en piragua", "Por qué en Madagascar se cuenta casi igual que en Hawái: seis mil kilómetros de océano, un río de Borneo y lo que venía en el barco."),
        Historia(Madagascar, "sola", "La isla que se quedó sola", "Una isla que se soltó de todo, una balsa con lémures, un dedo que hace de pájaro carpintero y un pájaro de tres metros que ya no está."),
        Cuento(Sudafrica, "carnero", "El leopardo y el carnero", "Un leopardo que nunca ha visto un carnero, un chacal que se ata a él con una correa y un corderito que llora a tiempo. Un cuento nama."),
        Cuento(Sudafrica, "juicio", "El juicio del babuino", "Al sastre le han roto la ropa y nadie ha sido: el ratón dice que el gato, el gato que el perro, y así hasta la hormiga. Un cuento nama en cadena."),
        Historia(Sudafrica, "celacanto", "El pez que no estaba muerto", "En 1938, la señora de un museo ve en el puerto un pez que todos los sabios daban por desaparecido hacía 66 millones de años."),
        Historia(Sudafrica, "colas", "El día que un país hizo cola", "Qué era el apartheid, los veintisiete años de Nelson Mandela y los días de abril de 1994 en que todos votaron por primera vez."),
        Cuento(Kenia, "tapkos", "El pájaro tapkos", "Un pájaro le dice a una niña que deje el campo y lo siga. Ella lo sigue, leguas y leguas, hasta una llanura donde ya no hay pájaro. Un cuento nandi."),
        Cuento(Kenia, "voces", "Lo que dicen los animales", "La gallina de Guinea avisa de la siembra, el gato montés dice que es grande y la rata cambia de idea en la trampa. Lo que los nandi oyen en cada voz."),
        Historia(Kenia, "maathai", "La mujer que plantó siete árboles", "Wangari Maathai vio que faltaban la leña, el agua y la tierra buena, y empezó por lo más pequeño. De siete árboles a cincuenta y un millones, y un Nobel de la Paz."),
        Historia(Kenia, "keino", "El corredor que llegó corriendo a su carrera", "México, 1968: Kip Keino está enfermo, su autobús se queda en un atasco y delante tiene al del récord del mundo. Y por qué en Iten se corre al amanecer."),
        Cuento(Etiopia, "ratones", "El hijo del rey de los ratones", "El rey de los ratones busca para su hijo la novia más grande del mundo: pregunta a la niebla, al viento y a la montaña. Un cuento en escalera, contado en Oromía."),
        Cuento(Etiopia, "arboles", "Los árboles y el hacha", "Todos los árboles del mundo se reúnen para librarse del hacha, y un eucalipto levanta una rama. Un cuento corto, contado en la región de Amhara."),
        Historia(Etiopia, "lucy", "Lucy, la que andaba de pie", "Una mañana de 1974, en un barranco de Hadar, asoma un trocito de hueso. Tres semanas después hay un esqueleto de 3,2 millones de años, con nombre de canción."),
        Historia(Etiopia, "cafe", "La fruta roja", "Un arbusto de los bosques de Etiopía, la leyenda de un pastor y sus cabras, un puerto que se llamaba Moca y cómo dos semillas acabaron en las tazas de medio mundo."),
        Cuento(Espana, "cigarron", "Juan Cigarrón", "Un adivino que no adivina nada, un rey sin plata, tres días de encierro y un saltamontes en una mano cerrada. Lo cuenta Briska, de principio a fin."),
        Cuento(Espana, "deseos", "Los deseos", "Un hada baja por la chimenea y regala tres deseos a dos viejos. El primero se gasta en una morcilla. Lo cuenta Briska, y eso tiene mérito."),
        Historia(Espana, "altamira", "La niña que miró al techo", "Un perro atrapado entre unas rocas, una cueva cerrada trece mil años y una niña de ocho que mira hacia arriba y ve bisontes. Altamira, 1879."),
        Historia(Espana, "vuelta", "Dieciocho", "Cinco barcos salen de Sevilla en 1519 a buscar unas islas. Tres años después vuelve uno, con dieciocho hombres y un día de menos: la primera vuelta al mundo."),
    ];

    // Las tandas de lecturas que son una prueba: el tipo de lectura y el apartado del país al que pertenecen
    static readonly Dictionary<string, string> Tandas = new() { ["cuento"] = "cuentos", ["historia"] = "historia" };
    static Lectura Cuento(Pais p, string id, string titulo, string sobre) =>
        new($"{p.Id}-cuento-{id}", $"{p.Id}/cuentos/{id}.md", "cuento", titulo, sobre, p.Prueba("cuentos").Sello, "Lo he escuchado", p.Prueba("cuentos").Url!, p.Id);
    static Lectura Historia(Pais p, string id, string titulo, string sobre) =>
        new($"{p.Id}-historia-{id}", $"{p.Id}/historia/{id}.md", "historia", titulo, sobre, p.Prueba("historia").Sello, "Me lo sé", p.Prueba("historia").Url!, p.Id);
    /// <summary>Las lecturas de un tipo («cuento», «historia») de un país, en su orden.</summary>
    public static IEnumerable<Lectura> De(Pais p, string tipo) => Lecturas.Where(l => l.Pais == p.Id && l.Tipo == tipo);
    /// <summary>Si la lectura es de una tanda que es prueba: sus compañeras, la marca de prueba superada y la Briska que da.</summary>
    public static (Lectura[] Todas, string Marca, string? Premio)? Tanda(Lectura l) =>
        PaisDe(l.Pais) is { } p && Tandas.TryGetValue(l.Tipo, out var apartado) ? (De(p, l.Tipo).ToArray(), p.Marca(apartado), p.Prueba(apartado).Premio) : null;
    /// <summary>El país del que esta lectura es la despedida (solo se lee con el sello), si lo es.</summary>
    public static Pais? DespedidaDe(Lectura l) => Paises.FirstOrDefault(p => p.Despedida == l.Id);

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
