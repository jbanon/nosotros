using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// Las Briskas del Salón de la Fama (<see cref="Salon"/>): colección fija de Briskas con el cuerpo de otra cosa, premios de la Aventura de Bloques.
/// Al completar la aventura se tira un dado (en el servidor): solo con la cara de Briska se desbloquea la siguiente de la colección
/// (por persona, en Config["briskas:{id}"]). La imagen es wwwroot/img/briska/premios/{Id}.webp o .png (las primeras las dibujó Claude, ver tools/briskas);
/// mientras no exista se enseña una silueta. Se pueden añadir más al final de la lista.
/// </summary>
public class Briskas(AppDb db, IWebHostEnvironment env)
{
    /// <param name="Como">lo que se lee en el salón si aún no se tiene</param>
    /// <param name="Fundadora">Ya está en el salón para todos desde el principio (sus imágenes son las de los juegos).</param>
    public record Briska(string Id, string Nombre, string Frase, bool Fundadora = false, string? Img = null, string? Como = null);

    /// <summary>Las de los juegos (BriskaBird del Arkanoid, Briskanguro del comecocos, Bripulgosa): en el salón de todos desde el principio.</summary>
    public static readonly Briska[] Fundadoras =
    [
        new("briskabird", "BriskaBird", "La original. Revolotea entre los bloques y suelta palabras… y alguna cosa más 💩", true, "/img/briska/briskabird.png"),
        new("briskanguro", "Briskanguro", "Salta por los pasillos del súper. Con zapatillas, porque tiene estilo.", true, "/img/briska/briskanguro.png"),
        // Regalo de domingo para todos (2026-12-06), con su juego en /Juegos/Bripulgosa
        new("bripulgosa", "Bripulgosa", "Se escapó del baño saltando por el lomo de Briska. ¿Champú antipulgas? Ni en pintura.", true, "/img/briska/premios/bripulgosa.webp"),
    ];

    /// <summary>Las que se ganan con el dado, en orden.</summary>
    public static readonly Briska[] Todas =
    [
        new("cachas", "Briska Cachas", "Levanta croquetas de veinte kilos. Sin calentar."),
        new("geko", "Briskageko", "Se pega a las paredes… y a cualquiera que tenga una croqueta en la mano."),
        new("filosofa", "Briskafilósofa", "Ladro, luego existo. Y si no me dais una croqueta, dudo."),
        new("leona", "Briskaleona", "Reina de la selva. Y del sofá. Sobre todo del sofá."),
        new("astronauta", "Briska Astronauta", "Un pequeño paso para una perra, un gran salto hacia la nevera."),
        new("sirena", "Briskasirena", "Canta en las rocas para atraer a los barcos… cargados de croquetas."),
        new("superheroina", "Súper Briska", "Su superpoder: aparecer en cuanto se abre un paquete de jamón."),
        new("axolote", "Briskaxolote", "Siempre sonriendo. Le vuelve a crecer todo lo que pierde… menos las croquetas, que esas no vuelven."),
        new("reno", "Briska Reno", "Guía el trineo con su nariz roja. Y encuentra el jamón a oscuras."),
        new("unicornio", "Briskacornio", "Mágica, brillante y con purpurina hasta en las orejas. Cuidado, que embiste a mimos."),
        new("chef", "Briska Chef", "Estrella Michelin en croquetas. Las prueba todas antes de servir, por si acaso."),
        new("pirata", "Briska Pirata", "Sabe dónde está el tesoro: lo enterró ella en el jardín. Es un hueso."),
        new("bailarina", "Briska Bailarina", "Domina El lago de los cisnes. Sobre todo la parte de perseguir a los patos."),
        // Hornada 3 del dado (2026-12-28), para que no se acaben en un mes
        new("bombera", "Briska Bombera", "Ha venido a apagar un incendio. El incendio era una bandeja de croquetas. Ya no queda ni el humo."),
        new("jardinera", "Briska Jardinera", "Planta huesos para que salga un árbol de jamón. Lleva tres primaveras. Sigue confiando."),
        new("dj", "DJ Briska", "Pincha hasta las tantas. Todos sus temas llevan un «guau» de fondo y ninguno tiene letra."),
        new("detective", "Briska Detective", "Ha resuelto el caso de la croqueta desaparecida. La culpable sigue en libertad. Y relamiéndose."),
        new("surfista", "Briska Surfista", "Coge la ola perfecta. Luego sale del agua y se sacude al lado de quien está más seco."),
        new("ninja", "Briska Ninja del Sofá", "Invisible, silenciosa, letal: sube al sofá sin que nadie la vea. La delatan los pelos."),
        new("abuelita", "Briska Abuelita", "Te está tejiendo una bufanda. Lleva seis metros y no piensa parar."),
        new("doctora", "Doctora Briska", "Receta: un paseo cada ocho horas y una croqueta en ayunas. Sin copago."),
        new("vaquera", "Briska Vaquera", "La más rápida del Oeste. Sobre todo si lo que suena es un paquete de salchichas."),
        new("maga", "Briska la Maga", "Hace desaparecer la cena ante tus ojos. El truco de devolverla todavía no se lo sabe."),
        new("cartera", "Briska Cartera", "Se ha hecho cartera para poder ladrarse a sí misma. Es el trabajo de sus sueños."),
        new("pintora", "Briska Pintora", "Toda su obra son retratos de croquetas. Dice que atraviesa su etapa rebozada."),
    ];

    /// <summary>Las que no salen con el dado: se ganan con algo concreto (la socorrista, terminando un puzzle).</summary>
    public static readonly Briska[] Especiales =
    [
        new("socorrista", "Briska Socorrista", "Vigila la piscina con el flotador al hombro… y el bocadillo de quien se baña. Se gana terminando un puzzle 🧩", false, "/img/briska/premios/socorrista.webp", "Se gana terminando un puzzle 🧩"),
        // Regalo para toda la casa (2026-12-14, ver Regalos.Lista): la misma para todos, pero cada uno con su cara (ver De)
        new("noel", "Briska Noel", FraseNoel, Como: "Es un regalo: te espera al entrar en la app 🎁"),
        // Premio de «¡Elsa, detrás!» (Javier, 2026-12-18): secreta como el juego (ver Visible). Imagen en Seed/detras, servida solo a quien puede verlo.
        new(Pedorra, "BriskaPedorra", "Ella no ha sido. Lo jura con aureola y todo. La nube verde que la sigue a todas partes opina otra cosa.",
            Img: "/Juegos/Detras?handler=Fichero&f=pedorra.webp&v=1", Como: "Se gana llevando la escoba en «¡Elsa, detrás!» y ganando la partida 🧹"),
    ];
    /// <summary>
    /// Las de «Briska por el mundo · China» (Javier, 2026-12-27): tampoco salen con el dado; cada una se gana con una de las pruebas del
    /// maestro Shi (ver MundoBriska). En el Salón tienen su sala, «Por el mundo · China». Dibujadas con tools/briskas/taller.js.
    /// </summary>
    public static readonly Briska[] China =
    [
        new("kungfu", "Briska Kung Fu", "Postura de la grulla, mirada de tigre y reflejos de croqueta: desaparece antes de que la veas.", Como: "Se gana pasando las cinco primeras pantallas de la prueba de los reflejos"),
        new("dragon", "Briskadragón", "Baila la danza del dragón de Año Nuevo. La cabeza va por un lado y la cola, por donde le da la gana.", Como: "Se gana reuniendo 12 estrellas en la prueba de los reflejos"),
        new("terracota", "Briska de Terracota", "La guerrera número 8.001. Es la única que se mueve cuando nadie mira. Sobre todo si huele a merienda.", Como: "Se gana montando los seis puzzles de la prueba de la paciencia"),
        new("opera", "Briska de la Ópera", "Plumas de faisán, mangas de agua y muchísimo drama. Sobre todo si el cuenco está vacío.", Como: "Se gana resolviendo los casos de la prueba del olfato"),
        new("panda", "Briskapanda", "Come bambú catorce horas al día. Dice que no es una croqueta, pero que cruje.", Como: "Se gana escuchando los cuentos del maestro Shi"),
        new("reymono", "Briska Rey Mono", "Setenta y dos transformaciones y una nube voltereta. Las usa todas para llegar antes a la cocina.", Como: "Se gana leyendo la historia de China"),
        new("emperatriz", "Briska Emperatriz", "Se ha sentado en el Trono del Dragón y no hay quien la baje. Ha decretado merienda perpetua.", Como: "Se gana con el sello de China en el pasaporte"),
    ];
    /// <summary>Las de «Briska por el mundo · Japón» (Javier, 2026-12-28): cada una se gana con una prueba del maestro Baozi.</summary>
    public static readonly Briska[] Japon =
    [
        new("karateka", "Briska Karateka", "Cinturón negro de nacimiento. Parte tablas con la cola, casi siempre sin querer.", Como: "Se gana cruzando 40 filas de una sentada en «Cruza, Briska» (Japón)"),
        new("sumo", "Briska Sumo", "Categoría: peso croqueta. Nadie la ha movido del sofá desde que empezó el torneo.", Como: "Se gana reuniendo 40 croquetas en «Cruza, Briska» (Japón)"),
        new("maiko", "Briska Maiko", "Sombrilla, kimono y pasitos cortos. Tarda tres horas en arreglarse y dos segundos en revolcarse.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Japón"),
        new("kabuki", "Briska Kabuki", "Maquillaje de guerrero furioso y pose congelada. Lleva así desde que oyó abrirse la nevera.", Como: "Se gana resolviendo los casos de la prueba del olfato de Japón"),
        new("haiku", "Briska Poeta", "«Cuenco vacío. / El otoño es muy largo. / ¿Hay más croquetas?»", Como: "Se gana escuchando los cuentos del maestro Baozi"),
        new("samurai", "Briska Samurái", "Las siete virtudes del guerrero y una octava que ha añadido ella: la siesta. La katana es de madera, por si acaso.", Como: "Se gana leyendo la historia de Japón"),
        new("shogun", "Briska Shogun", "Manda en todo Japón desde un cojín. Primera ley: nadie se levanta de la mesa dejando comida en el plato.", Como: "Se gana con el sello de Japón en el pasaporte"),
    ];
    /// <summary>Las de «Briska por el mundo · India» (Javier, 2026-12-28): cada una se gana con una prueba de la maestra Moti.</summary>
    public static readonly Briska[] India =
    [
        new("yogui", "Briska Yogui", "Hace la postura del perro boca abajo mejor que nadie. Lleva toda la vida ensayándola.", Como: "Se gana pasando 5 pantallas de una sentada en «Serpiente golosa» (India)"),
        new("chai", "Briska del Chai", "Sirve el té desde muy alto, como en los puestos de la calle. Acierta en el vaso una de cada tres.", Como: "Se gana reuniendo 150 dulces en «Serpiente golosa» (India)"),
        new("holi", "Briska de Holi", "Salió a la fiesta de los colores de negro y volvió de todos los demás. Dice que el rosa le favorece.", Como: "Se gana montando los puzzles de la prueba de la paciencia de India"),
        new("kathakali", "Briska Kathakali", "Corona enorme, falda enorme y dos horas de maquillaje para contar un cuento entero sin decir ni guau.", Como: "Se gana resolviendo los casos de la prueba del olfato de India"),
        new("bollywood", "Briska de Bollywood", "En su película hay seis canciones, tres bodas y un baile con cuarenta figurantes. Todos son ella.", Como: "Se gana escuchando los cuentos de la maestra Moti"),
        new("criquet", "Briska de Críquet", "Batea, corre y lanza. Lo que no hace es devolver la pelota: la pelota es suya.", Como: "Se gana leyendo la historia de India"),
        new("maharani", "Briska Maharaní", "Collar de perlas, un rubí del tamaño de una croqueta y un trono con cojín. Ha mandado abanicar el cuenco.", Como: "Se gana con el sello de India en el pasaporte"),
    ];
    /// <summary>Las de cada país de «Briska por el mundo» (el id del país es el de MundoBriska.Pais).</summary>
    /// <summary>Las de «Briska por el mundo · Arabia»: cada una se gana con una prueba de la maestra Yamila.</summary>
    public static readonly Briska[] Arabia =
    [
        new("genio", "Briska Genio", "Sale de la lámpara si la frotas. Concede tres deseos, siempre que los tres sean croquetas.", Como: "Se gana volando 500 metros de un tirón en «Alfombra voladora» (Arabia)"),
        new("mercader", "Briska del Zoco", "Vende especias al peso y regatea como nadie: empieza pidiendo diez croquetas y acaba aceptando once.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Arabia"),
        new("halconera", "Briska Halconera", "Guante de cuero y un halcón en el puño. El halcón vuelve siempre que lo llama. Ella, cuando oye la nevera.", Como: "Se gana resolviendo los casos de la prueba del olfato de Arabia"),
        new("simbad", "Briska Marinera", "Siete viajes, siete naufragios, y las siete veces ha vuelto a casa a la hora de cenar.", Como: "Se gana escuchando los cuentos de la maestra Yamila"),
        new("astronoma", "Briska Astrónoma", "Se sabe el nombre de todas las estrellas. A la más brillante la ha llamado Croqueta, y no admite discusión.", Como: "Se gana leyendo la historia de Arabia"),
        new("caravana", "Briska de la Caravana", "Va la primera, con el pañuelo al viento y las estrellas de mapa. Si hay un oasis, lo huele a tres días de camino.", Como: "Se gana con el sello de Arabia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Egipto»: cada una se gana con una prueba de la maestra Nefer.</summary>
    public static readonly Briska[] Egipto =
    [
        new("momia", "Briska Momia", "Se vendó ella sola y se le acabó la venda a medias. El rabo va por fuera: dice que así ventila.", Como: "Se gana saliendo de una cámara de «Las trampas de la pirámide» sin tropiezos ni pistas (Egipto)"),
        new("escriba", "Briska Escriba", "Cálamo detrás de la oreja y papiro en las patas. Lo apunta todo, y todo lo que apunta es la lista de la compra.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Egipto"),
        new("arqueologa", "Briska Arqueóloga", "Brocha, lupa y sombrero. Excava con muchísimo cuidado. Lo que encuentra siempre es un hueso, y siempre es suyo.", Como: "Se gana resolviendo los casos de la prueba del olfato de Egipto"),
        new("barquera", "Briska Barquera", "Lleva su faluca Nilo arriba con la vela blanca. Para en todas las orillas donde huele a comida, que son todas.", Como: "Se gana escuchando los cuentos de la maestra Nefer"),
        new("arquitecta", "Briska Arquitecta", "Plomada, escuadra y un plano enorme. Su pirámide tiene una sola cámara: la despensa.", Como: "Se gana leyendo la historia de Egipto"),
        new("faraona", "Briska Faraona", "Tocado de rayas, collar ancho y cara de mandar. Su primer decreto: la siesta es obligatoria. El segundo no lo ha firmado, se durmió.", Como: "Se gana con el sello de Egipto en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Rusia»: cada una se gana con una prueba de las maestras Matriona.</summary>
    public static readonly Briska[] Rusia =
    [
        new("lenadora", "Briska Leñadora", "Gorro de orejeras, hacha al hombro y la leña en fila. La estufa no se le apaga: duerme pegada a ella, por vigilar.", Como: "Se gana quemando 25 filas en una partida de «La leñera de Briska», o 60 entre todas (Rusia)"),
        new("cisne", "Briska Cisne", "Tutú, plumas en la cabeza y cuatro patas para un solo cisne. El salto le sale. El aterrizaje se oye en el piso de abajo.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Rusia"),
        new("ajedrecista", "Briska Ajedrecista", "Mira el tablero veinte minutos sin pestañear y luego se come un peón. Dice que es una apertura.", Como: "Se gana resolviendo los casos de la prueba del olfato de Rusia"),
        new("babushka", "Briska Babushka", "Pañuelo de flores anudado bajo el hocico y el té siempre caliente. Te pregunta si has comido aunque te vea comiendo.", Como: "Se gana escuchando los cuentos de las maestras Matriona"),
        new("cosmonauta", "Briska Cosmonauta", "Casco, traje naranja y la cola por fuera. Ha pedido ventanilla y que en la órbita sirvan merienda.", Como: "Se gana leyendo la historia de Rusia"),
        new("matrioshka", "Briska Matrioshka", "Dentro de esta Briska hay otra Briska, y dentro otra, y dentro otra. La más pequeña es la que ladra más fuerte.", Como: "Se gana con el sello de Rusia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Laponia»: cada una se gana con una prueba de la maestra Aila.</summary>
    public static readonly Briska[] Laponia =
    [
        new("musher", "Briska Musher", "Gorro con pompón, gafas de ventisca y las riendas en la boca. Dirige el trineo. El trineo no lo sabe.", Como: "Se gana bajando 1.000 metros en una bajada de «El trineo de Briska», o 3.000 entre todas (Laponia)"),
        new("aurora", "Briska Aurora", "Capa verde que cambia sola y estrellas en las orejas. Se enciende de noche, sin avisar. De día no hay quien la encuentre.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Laponia"),
        new("pastora", "Briska Pastora", "Cencerro al cuello y cayado en la pata. Le han encargado doscientos renos. Lleva contados tres, y uno era un arbusto.", Como: "Se gana resolviendo los casos de la prueba del olfato de Laponia"),
        new("sauna", "Briska de Sauna", "Toalla en la cabeza, cubo de madera y un ramo de abedul. Aguanta ochenta grados. Lo del agujero en el hielo lo está pensando.", Como: "Se gana escuchando los cuentos de la maestra Aila"),
        new("exploradora", "Briska Exploradora", "Capucha de pelo, raquetas de nieve y una brújula que marca la nevera. Ha llegado al norte. Pregunta qué hay de cena en el norte.", Como: "Se gana leyendo la historia de Laponia"),
        new("rena", "Briska Rena", "Cuernos puestos y cascabeles. Le han explicado que en invierno solo los llevan ellas. Dice que ya lo sabía, que por eso.", Como: "Se gana con el sello de Laponia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Noruega»: cada una se gana con una prueba del maestro Gunnar.</summary>
    public static readonly Briska[] Noruega =
    [
        new("vikinga", "Briska Vikinga", "Casco, escudo redondo y trenzas. El casco no lleva cuernos: se lo han explicado dos veces y sigue buscándolos por detrás.", Como: "Se gana llegando al mar 4 en una travesía de «El drakkar de Briska», o navegando 12 mares entre todas (Noruega)"),
        new("pescadora", "Briska Pescadora", "Impermeable amarillo, gorro de lluvia y un bacalao más grande que ella. Lo ha pescado. Lo dice ella.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Noruega"),
        new("farera", "Briska Farera", "Jersey de rayas, gorra y un farol encendido. Vigila el mar toda la noche. De día vigila la despensa.", Como: "Se gana resolviendo los casos de la prueba del olfato de Noruega"),
        new("trol", "Briska Trol", "Pelo de musgo, un abeto que le ha salido en la cabeza y un rabo con mechón. Vive debajo de un puente. Cobra el paso en croquetas.", Como: "Se gana escuchando los cuentos del maestro Gunnar"),
        new("jersey", "Briska de Jersey", "Jersey de lana con copos, gorro a juego y manoplas en las cuatro patas. Pica un poco. No se lo piensa quitar hasta mayo.", Como: "Se gana leyendo la historia de Noruega"),
        new("gaviota", "Briska Gaviota", "Alas grises, pico amarillo y un bocadillo que hace un momento era tuyo. Grita «¡mío!» en noruego. Se entiende igual.", Como: "Se gana con el sello de Noruega en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Reino Unido»: cada una se gana con una prueba de la maestra Gwen.</summary>
    public static readonly Briska[] ReinoUnido =
    [
        new("paraguas", "Briska del Paraguas", "Impermeable, botas de agua y un paraguas que el viento ya ha vuelto del revés dos veces. Dice que no llueve tanto. Lo dice chorreando.", Como: "Se gana resolviendo 5 niveles de «Los cachorros de Briska» (Reino Unido)"),
        new("guardia", "Briska de la Guardia", "Casaca roja y un gorro de pelo más alto que ella. No se mueve, no parpadea, no sonríe. Aguanta así hasta que alguien abre una bolsa de patatas.", Como: "Se gana montando los puzzles de la prueba de la paciencia del Reino Unido"),
        new("bobby", "Briska Guardia de Barrio", "Casco alto, capa azul y un silbato. Dirige el tráfico con mucha autoridad. Los coches no le hacen caso, pero los patos sí.", Como: "Se gana resolviendo los casos de la prueba del olfato del Reino Unido"),
        new("tetera", "Briska de la Hora del Té", "Delantal, tetera y una torre de pastas de tres pisos. A las cinco en punto se para el mundo. A las cinco y dos ya no queda torre.", Como: "Se gana escuchando los cuentos de la maestra Gwen"),
        new("gaitera", "Briska Gaitera", "Falda de cuadros, boina con pompón y una gaita. Ha conseguido que suene. Nadie le había pedido que sonara.", Como: "Se gana leyendo la historia del Reino Unido"),
        new("corgi", "Briska Corgi", "Orejas enormes de punta y el pecho blanco. Lo de las patas cortas no ha podido ser: anda agachada y dice que es lo mismo.", Como: "Se gana con el sello del Reino Unido en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Francia»: cada una se gana con una prueba de la maestra Colette.</summary>
    public static readonly Briska[] Francia =
    [
        new("camarera", "Briska Camarera", "Chaleco negro, pajarita y una bandeja con un café. Lleva el pedido a la mesa sin derramar una gota. El azucarillo no llega nunca.", Como: "Se gana sacando un solitario del café (Francia)"),
        new("mimo", "Briska Mimo", "Cara blanca, camiseta de rayas y guantes. Está atrapada en una caja invisible. No ladra: lo explica todo con las cejas.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Francia"),
        new("perfumista", "Briska Perfumista", "Bata blanca y un frasco con pera de goma. Ha creado un perfume. Huele a calcetín mojado. Dice que es su obra maestra.", Como: "Se gana resolviendo los casos de la prueba del olfato de Francia"),
        new("botas", "Briska con Botas", "Sombrero de pluma, capa y unas botas altas. Las botas le encantan. Que el cuento sea de un gato, bastante menos.", Como: "Se gana escuchando los cuentos de la maestra Colette"),
        new("ciclista", "Briska Ciclista", "Maillot amarillo, gorra pequeña y la lengua fuera. Ha subido el puerto la primera. Iba detrás de una furgoneta de bocadillos.", Como: "Se gana leyendo la historia de Francia"),
        new("trufera", "Briska Trufera", "Hocico rosa, orejas de cerdita y una trufa entre las patas. La ha encontrado ella sola. No se la ha comido. Está temblando.", Como: "Se gana con el sello de Francia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Italia»: cada una se gana con una prueba de la maestra Lupa.</summary>
    public static readonly Briska[] Italia =
    [
        new("piloto", "Briska Piloto", "Casco, gafas de carreras y un volante en las patas. Toma las curvas con las orejas hacia atrás. El coche va detrás, intentando seguirla.", Como: "Se gana con la prueba de los reflejos de Italia"),
        new("gondolera", "Briska Gondolera", "Sombrero de paja con cinta, camiseta de rayas y un remo larguísimo. Rema muy seria por el canal. Canta. Los vecinos han cerrado las ventanas.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Italia"),
        new("heladera", "Briska Heladera", "Gorrito, delantal y un cucurucho de tres bolas. Tiene veinte sabores y los ha probado todos, por responsabilidad. Quedan diecisiete.", Como: "Se gana resolviendo los casos de la prueba del olfato de Italia"),
        new("marioneta", "Briska de Madera", "Gorro de pico, traje de papel de flores y una nariz de madera que no deja de crecer. Dice que ella no se ha comido nada. La nariz ya llega a la puerta.", Como: "Se gana escuchando los cuentos de la maestra Lupa"),
        new("gladiadora", "Briska Gladiadora", "Casco con cresta, escudo y una espada de madera. Sale a la arena, saluda y se tumba panza arriba. El público pide que la rasquen.", Como: "Se gana leyendo la historia de Italia"),
        new("loba", "Briska Loba", "Capucha gris de loba, delantal de cuadros y un cucharón. Aúlla «mangia» a la luna. La luna no tiene hambre, pero se lo come todo.", Como: "Se gana con el sello de Italia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Grecia»: cada una se gana con una prueba de la maestra Jelona.</summary>
    public static readonly Briska[] Grecia =
    [
        new("olimpica", "Briska Olímpica", "Corona de olivo, dorsal con el número uno y una cinta en la frente. Sale antes del silbato, llega la primera y da otra vuelta por si acaso. La corona se la ha comido.", Como: "Se gana con la prueba de las patas de Grecia"),
        new("capitana", "Briska Capitana", "Gorra de capitán, jersey de rayas y un catalejo. Manda un barco de pesca entre las islas. Ha gritado «tierra» seis veces. Era la misma isla.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Grecia"),
        new("aceitunera", "Briska Aceitunera", "Pañuelo en la cabeza, delantal y una cesta de aceitunas. Las cuenta cada noche. Siempre faltan. Ella no se lo explica.", Como: "Se gana resolviendo los casos de la prueba del olfato de Grecia"),
        new("liebre", "Briska Liebre", "Orejas largas de liebre, dorsal y una almohada. Va ganando la carrera por tanto que se ha echado a dormir. La tortuga acaba de pasar. No hagáis ruido.", Como: "Se gana escuchando los cuentos de la maestra Jelona"),
        new("buzo", "Briska Buzo", "Escafandra de latón, botas de plomo y una esponja. Baja al fondo del mar a buscar tesoros. Ha subido con una rueda llena de dientes y no piensa soltarla.", Como: "Se gana leyendo la historia de Grecia"),
        new("tortuga", "Briska Tortuga", "Caparazón a la espalda, silbato al cuello y un cronómetro que no mira. Va despacio por primera vez en su vida. Dice «sigá, sigá» y, de momento, se lo cree.", Como: "Se gana con el sello de Grecia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Marruecos»: cada una se gana con una prueba del maestro Laqlaq.</summary>
    public static readonly Briska[] Marruecos =
    [
        new("azulejera", "Briska Azulejera", "Mandil de cuero, martillo de cortar azulejos y una estrella de ocho puntas recién hecha. Le han salido nueve. Dice que la suya es mejor.", Como: "Se gana con la prueba de la vista de Marruecos"),
        new("tintorera", "Briska Tintorera", "Delantal largo y una pata de cada color: azul, amarillo, rojo y verde. Se ha metido en las cuatro cubas. Solo tenía que mirar.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Marruecos"),
        new("hierbabuena", "Briska del Té a la Menta", "Bandeja, vasos pequeños y una tetera de plata. Sirve desde muy alto, que es como se hace. El té todavía va por el aire.", Como: "Se gana resolviendo los casos de la prueba del olfato de Marruecos"),
        new("cuentista", "Briska Cuentacuentos", "Capa de lana, un farol y un bastón para señalar. Cuenta en la plaza con la gente en corro. Se sabe un solo cuento, el de la croqueta, y lo alarga.", Como: "Se gana escuchando los cuentos del maestro Laqlaq"),
        new("viajera", "Briska Viajera", "Sombrero de paja de ala ancha, alforjas y un mapa enrollado. Salió a dar una vuelta hace treinta años. Lo va apuntando todo, por si le preguntan al volver.", Como: "Se gana leyendo la historia de Marruecos"),
        new("ciguena", "Briska Cigüeña", "Alas blancas y negras, pico rojo de quita y pon y un nido de ramas. Se sostiene sobre una pata casi un segundo. Desde arriba ya lo ve todo. Bajar es otro tema.", Como: "Se gana con el sello de Marruecos en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Senegal»: cada una se gana con una prueba de la maestra Golo.</summary>
    public static readonly Briska[] Senegal =
    [
        new("semillera", "Briska del Awalé", "Tablero debajo del brazo, un collar de semillas y los carrillos hinchados. Dice que no se ha comido ninguna. Faltan cuatro.", Como: "Se gana con la prueba de las cuentas de Senegal"),
        new("piraguera", "Briska Piragüera", "Gorro de lana, un remo y una piragua pintada de todos los colores. Ha salido a pescar al amanecer. Ha vuelto con un zapato y muy contenta.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Senegal"),
        new("tambor", "Briska del Tambor", "Un tambor entre las patas, una baqueta y la otra pata libre, que es como se toca aquí. Lleva el ritmo con el rabo. El rabo va por su cuenta.", Como: "Se gana resolviendo los casos de la prueba del olfato de Senegal"),
        new("hiena", "Briska Hiena", "Disfraz de hiena con manchas, orejas redondas y una servilleta al cuello. En los cuentos es la tragona, la que siempre pierde. Ella dice que es un papel.", Como: "Se gana escuchando los cuentos de la maestra Golo"),
        new("griot", "Briska Griot", "Túnica larga, gorro y una kora, que es un arpa hecha con media calabaza. Canta la historia entera de su familia. De momento va por la merienda del martes.", Como: "Se gana leyendo la historia de Senegal"),
        new("mona", "Briska Mona", "Disfraz de mona rojiza, orejas redondas, cola larga y un puñado de semillas. Las cuenta sin mirar. Le salen de más, de menos y, una vez, justas.", Como: "Se gana con el sello de Senegal en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Estados Unidos»: cada una se gana con una prueba del maestro Rusty.</summary>
    public static readonly Briska[] Eeuu =
    [
        new("pinball", "Briska del Pinball", "Gorra de camionera con las gafas de sol encima, chaleco vaquero y una bola de acero debajo de la pata. Dice que la tiene controlada. La bola opina otra cosa.", Como: "Se gana con la prueba del pulso de Estados Unidos"),
        new("guardabosques", "Briska Guardabosques", "Sombrero de ala ancha, prismáticos y un cartel de «no dar de comer a los osos». Lo ha leído tres veces, buscando dónde dice algo de los perros.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Estados Unidos"),
        new("sheriff", "Briska Sheriff", "Sombrero, pañuelo al cuello y una estrella de hojalata. La lleva torcida y dice que es a propósito. Interroga a todo el mundo menos a sí misma.", Como: "Se gana resolviendo los casos de la prueba del olfato de Estados Unidos"),
        new("bueyazul", "Briska Buey Azul", "Disfraz de buey azul, con cuernos y todo. El del cuento era tan grande que sus huellas se llenaron de agua y hoy son lagos. Las suyas, de momento, son charcos.", Como: "Se gana escuchando los cuentos del maestro Rusty"),
        new("aviadora", "Briska Aviadora", "Gorro de cuero, gafas de aviadora y bufanda al viento. Su primer vuelo ha durado bastante menos de doce segundos. Despegó desde una silla.", Como: "Se gana leyendo la historia de Estados Unidos"),
        new("mapache", "Briska Mapache", "Capucha gris con orejas, cola a rayas y una llave inglesa. Lo arregla todo. Lo que no estaba roto, también.", Como: "Se gana con el sello de Estados Unidos en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · México»: cada una se gana con una prueba del maestro Tacho.</summary>
    public static readonly Briska[] Mexico =
    [
        new("pinatera", "Briska Piñatera", "Un pañuelo en la frente, un palo forrado de papel y confeti hasta en las orejas. Dice que le dio a la primera. Le dio a la cuarta, y a un farol.", Como: "Se gana con la prueba del tino de México"),
        new("trajinera", "Briska Trajinera", "Sombrero de paja con flores, una pértiga larga y una barca pintada. Empuja de pie, como se hace aquí, que remar no se rema. La barca da vueltas. Ella dice que es el paseo largo.", Como: "Se gana montando los puzzles de la prueba de la paciencia de México"),
        new("tamalera", "Briska Tamalera", "Delantal, una olla que echa vapor y un cesto de tamales envueltos en su hoja. Los vende a pares. De cada par, uno no llega al cliente.", Como: "Se gana resolviendo los casos de la prueba del olfato de México"),
        new("coyote", "Briska Coyote", "Disfraz de coyote, con las orejas en punta y el hocico largo. En el cuento, el coyote se cree todo lo que le dice el conejo. Ella, de momento, también.", Como: "Se gana escuchando los cuentos del maestro Tacho"),
        new("mazorca", "Briska Mazorca", "Disfraz de mazorca de maíz, con sus hojas verdes y los granos en fila. Dice que no es comida, que es cultura. Se ha mordido una manga, por comprobar.", Como: "Se gana leyendo la historia de México"),
        new("ajolote", "Briska Ajolote", "Capucha oscura con tres plumeros a cada lado y una sonrisa de oreja a oreja. Ha probado a respirar debajo del agua. Ha durado lo que dura un estornudo.", Como: "Se gana con el sello de México en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Perú»: cada una se gana con una prueba de la maestra Sumaq.</summary>
    public static readonly Briska[] Peru =
    [
        new("pedrera", "Briska Pedrera", "Un gorro de lana con orejeras, un poncho y una piedra cuadrada más grande que ella. La ha empujado hasta su sitio. Antes la empujó a otros tres que no eran.", Como: "Se gana con la prueba de la cabeza de Perú"),
        new("tejedora", "Briska Tejedora", "Una manta de rayas de colores a medio tejer y un ovillo en cada pata. El dibujo le ha salido torcido. Dice que es una montaña vista desde un lado.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Perú"),
        new("chasqui", "Briska Chasqui", "Una cinta en la frente, un morral cruzado y un recado dentro. Los chasquis corrían por los caminos de la montaña llevando noticias. El suyo llega seguro. Tarde, pero seguro.", Como: "Se gana resolviendo los casos de la prueba del olfato de Perú"),
        new("condor", "Briska Cóndor", "Disfraz de cóndor: alas negras enormes y un collar blanco de plumas. Ha intentado despegar desde un muro. Ha aterrizado en el mismo muro, por el otro lado.", Como: "Se gana escuchando los cuentos de la maestra Sumaq"),
        new("quipu", "Briska del Quipu", "Un manojo de cuerdas de colores, con un nudo por cada croqueta que le deben. Lleva la cuenta al día. Las cuerdas ya le llegan al suelo.", Como: "Se gana leyendo la historia de Perú"),
        new("llama", "Briska Llama", "Capucha de lana blanca con las orejas tiesas y el cuello muy estirado. Mastica despacio, mirando a lo lejos. Lo de escupir lo ha probado. Le ha caído encima.", Como: "Se gana con el sello de Perú en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Brasil»: cada una se gana con una prueba del maestro Tatu.</summary>
    public static readonly Briska[] Brasil =
    [
        new("surdo", "Briska del Surdo", "Un tambor enorme colgado delante y una maza en cada pata. El surdo es el que marca el paso de todos. Ella da el golpe a tiempo. El de antes y el de después, también.", Como: "Se gana con la prueba del compás de Brasil"),
        new("tucana", "Briska Tucana", "Disfraz de tucán: plumas negras, pechera blanca y un pico amarillo más largo que su hocico. Ha intentado coger una croqueta con él. Lleva así desde ayer.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Brasil"),
        new("capibara", "Briska Capibara", "Disfraz de capibara: pelo pardo, orejas pequeñas y cara de no tener prisa ninguna. Las capibaras se llevan bien con todo el mundo. Ella lo está intentando con un gato.", Como: "Se gana resolviendo los casos de la prueba del olfato de Brasil"),
        new("jabuti", "Briska Jabutí", "Un caparazón de tortuga a la espalda y una flauta de caña. El jabutí de los cuentos es lento y gana siempre. Ella ha entendido la segunda parte.", Como: "Se gana escuchando los cuentos del maestro Tatu"),
        new("canoera", "Briska Canoera", "Un sombrero de paja, un remo y una canoa en un río tan ancho que no se ve la otra orilla. Rema con mucha fuerza por un solo lado. Lleva un rato dando vueltas.", Como: "Se gana leyendo la historia de Brasil"),
        new("tatu", "Briska Tatu", "Disfraz de armadillo: un caparazón de tres bandas y las orejitas tiesas. Ha aprendido a hacerse una bola. A deshacerse, todavía no.", Como: "Se gana con el sello de Brasil en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Antártida»: cada una se gana con una prueba del maestro Siete.</summary>
    public static readonly Briska[] Antartida =
    [
        new("patinadora", "Briska Patinadora", "Gorro con pompón, bufanda y cuatro patas que van cada una a un sitio. En el hielo no se anda: se resbala hasta que algo te para. A ella la para siempre lo mismo: un pingüino.", Como: "Se gana con la prueba del equilibrio de la Antártida"),
        new("foca", "Briska Foca", "Disfraz de foca: gris, redonda y con bigotes. Las focas duermen encima del hielo sin enterarse de nada. Es el disfraz que mejor le ha salido.", Como: "Se gana montando los puzzles de la prueba de la paciencia de la Antártida"),
        new("cientifica", "Briska Científica", "Anorak rojo, gafas de ventisca y un termómetro. Ha medido la temperatura de la nieve, del aire y de una galleta. La galleta ya no está.", Como: "Se gana resolviendo los casos de la prueba del olfato de la Antártida"),
        new("huevo", "Briska del Huevo", "Un huevo encima de las patas, tapado con la barriga, como hacen los emperadores. No se puede mover hasta que nazca. El huevo es de madera, pero nadie se lo ha dicho.", Como: "Se gana escuchando las historias del maestro Siete"),
        new("polar", "Briska Polar", "Capucha de piel, gafas de ventisca y un trineo detrás. Así iban los que cruzaban el hielo hace más de cien años. En el trineo lleva lo imprescindible: croquetas.", Como: "Se gana leyendo la historia de la Antártida"),
        new("emperadora", "Briska Emperadora", "Disfraz de pingüino emperador: frac negro, pechera blanca y una mancha amarilla en el cuello. Anda sin doblar las rodillas. Ya le han dejado sitio en el corro.", Como: "Se gana con el sello de la Antártida en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Australia»: cada una se gana con una prueba de la maestra Ru.</summary>
    public static readonly Briska[] Australia =
    [
        new("globera", "Briska de los Globos", "Un globo de agua en cada pata y otro en la boca, por si acaso. Dice que ella no empezó la guerra. Mojó primero, pero fue sin querer.", Como: "Se gana con la prueba de la puntería de Australia"),
        new("koala", "Briska Koala", "Disfraz de koala: orejas redondas, nariz grande y abrazada a un tronco. Los koalas duermen veinte horas al día. Ella dice que eso lo hace sin disfraz.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Australia"),
        new("cucaburra", "Briska Cucaburra", "Disfraz de cucaburra, el pájaro que se ríe a carcajadas al amanecer. Ha ensayado la risa toda la noche. Los vecinos no se han reído.", Como: "Se gana resolviendo los casos de la prueba del olfato de Australia"),
        new("corchos", "Briska del Sombrero", "Sombrero de ala ancha con corchos colgando, que se mueven y espantan las moscas. Ella persigue los corchos. Las moscas, tan tranquilas.", Como: "Se gana escuchando los cuentos de la maestra Ru"),
        new("ornitorrinca", "Briska Ornitorrinca", "Pico de pato, cola de castor y pies de nadar. Cuando vieron el primer ornitorrinco, los sabios creyeron que era una broma. A ella le pasa a menudo.", Como: "Se gana leyendo la historia de Australia"),
        new("cangura", "Briska Cangura", "Disfraz de cangura, con su bolsa delante. En la bolsa no lleva una cría: lleva croquetas, una pulga y sitio para más croquetas. Antes de saltar, mira.", Como: "Se gana con el sello de Australia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Madagascar»: cada una se gana con una prueba de la maestra Maki.</summary>
    public static readonly Briska[] Madagascar =
    [
        new("mango", "Briska del Mango", "Abrazada a un mango más grande que su cabeza. Subió a por él montada en un lémur. El lémur dice que subió él. Ella dice que ayudó pesando.", Como: "Se gana con la prueba del salto de Madagascar"),
        new("camaleona", "Briska Camaleona", "Disfraz de camaleón: verde, con la cola enroscada y un ojo para cada lado. Dice que así vigila dos croquetas a la vez. Anda tan despacio que todavía no ha llegado a ninguna.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Madagascar"),
        new("ayeaye", "Briska Aye-aye", "Disfraz de aye-aye: orejas enormes y un dedo larguísimo. El aye-aye da golpecitos en los troncos y escucha qué hay dentro. Ella da golpecitos en la nevera.", Como: "Se gana resolviendo los casos de la prueba del olfato de Madagascar"),
        new("baobab", "Briska Baobab", "Disfraz de baobab: un tronco gordísimo y cuatro ramitas arriba, como raíces. Lleva toda la mañana quieta. Nadie la ha encontrado. Nadie la estaba buscando.", Como: "Se gana escuchando los cuentos de la maestra Maki"),
        new("piragua", "Briska de la Piragua", "Un remo, un sombrero de paja y una piragua con un flotador al lado, para no volcar. Así llegó la gente a la isla, desde muy lejos. Ella rema hacia donde huele a comida.", Como: "Se gana leyendo la historia de Madagascar"),
        new("maki", "Briska Maki", "Disfraz de lémur de cola anillada: antifaz negro y una cola larguísima a rayas, bien alta. Así no se pierde nadie. De vez en cuando se vuelve a mirar si la siguen.", Como: "Se gana con el sello de Madagascar en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Sudáfrica»: cada una se gana con una prueba del maestro Meerkat.</summary>
    public static readonly Briska[] Sudafrica =
    [
        new("fotografa", "Briska Fotógrafa", "Chaleco de muchos bolsillos, sombrero y una cámara colgada. Tiene un carrete entero revelado: veinticuatro fotos de su propia oreja. Dice que es una serie.", Como: "Se gana con la prueba de la vista de Sudáfrica"),
        new("pinguina", "Briska Pingüina de Playa", "Disfraz de pingüino africano: blanco y negro, con una raya negra en el pecho y una mancha rosa encima del ojo. Estos pingüinos viven en una playa, al sol. Ella ha preguntado dónde está el hielo.", Como: "Se gana montando los puzzles de la prueba de la paciencia de Sudáfrica"),
        new("chacal", "Briska Chacal", "Orejas grandes de punta, lomo oscuro y una cola con mucho pelo. El chacal de los cuentos es el más listo de la sabana. Ella lleva el disfraz. Lo otro, ya se verá.", Como: "Se gana resolviendo los casos de la prueba del olfato de Sudáfrica"),
        new("protea", "Briska Protea", "Disfraz de protea, la flor del país: una corona enorme de pétalos rosas alrededor de la cabeza. Es una flor que aguanta el fuego y vuelve a salir. Ella aguanta cinco minutos sin rascarse.", Como: "Se gana escuchando los cuentos del maestro Meerkat"),
        new("celacanta", "Briska Celacanta", "Disfraz de celacanto: un pez azul con lunares blancos y muchas aletas, que todo el mundo daba por desaparecido hasta que alguien se fijó. A ella también la dan por perdida a veces. Suele estar en la cocina.", Como: "Se gana leyendo la historia de Sudáfrica"),
        new("centinela", "Briska Centinela", "Disfraz de suricata: de pie, derecha, con antifaz y las patas recogidas delante. Mientras los demás comen, ella vigila. Quieta. Mirando. Es la primera vez que le pasa.", Como: "Se gana con el sello de Sudáfrica en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Kenia»: cada una se gana con una prueba del maestro Nyumbu.</summary>
    public static readonly Briska[] Kenia =
    [
        new("corredora", "Briska Corredora de Fondo", "Camiseta de tirantes, pantalón corto y un dorsal con el número 1, que eligió ella. Sale siempre la primera. Llegar es otra cosa, y en eso está.", Como: "Se gana con la prueba del fondo de Kenia"),
        new("flamencarosa", "Briska Flamenca Rosa", "Disfraz de flamenco: rosa de arriba abajo, con el cuello largo y el pico curvo. En los lagos del valle del Rift se juntan a miles y aguantan horas sobre una pata. Ella aguanta sobre tres.", Como: "Se gana montando los puzzles de la prueba de la vista de Kenia"),
        new("cebra", "Briska Cebra", "Rayas blancas y negras de la cabeza a la cola. No hay dos cebras con las mismas rayas. A ella se la reconoce sin mirarlas: es la que viene corriendo.", Como: "Se gana resolviendo los casos de la prueba del olfato de Kenia"),
        new("tejedor", "Briska Pájaro Tejedor", "Disfraz de pájaro tejedor: amarillo, con antifaz negro y un nido de hierba colgando, hecho nudo a nudo. El pájaro tarda días. Ella ha hecho medio nudo y dice que ya se ve la idea.", Como: "Se gana escuchando los cuentos del maestro Nyumbu"),
        new("plantadora", "Briska Plantadora", "Sombrero de paja, una regadera y un árbol recién plantado, del tamaño de un lápiz. Plantarlo es un momento. Lo largo es regar y esperar. Ella ya ha ido cuatro veces a ver si ha crecido.", Como: "Se gana leyendo la historia de Kenia"),
        new("gnu", "Briska Ñu", "Disfraz de ñu: cuernos curvos, barba clara y crin. Los ñus saben correr muchísimo, pero casi nunca lo hacen: van al trote, y así cruzan medio país. Ella ya sabe ir al trote. Le dura un rato, y cada día el rato es más largo.", Como: "Se gana con el sello de Kenia en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · Etiopía»: cada una se gana con una prueba de la maestra Kebero.</summary>
    public static readonly Briska[] Etiopia =
    [
        new("jebena", "Briska de la Jebena", "Delantal blanco con una cenefa de colores y, entre las patas, la jebena: la cafetera de barro negro, de cuello largo, con la que aquí se sirve el café. Ha servido tres rondas sin derramar. La cuarta no existe, pero ella la ha servido igual.", Como: "Se gana con la prueba del café de Etiopía"),
        new("gelada", "Briska Gelada", "Disfraz de gelada, un mono que solo vive en las montañas de Etiopía: melena larga y una mancha roja en el pecho. Los geladas se pasan el día sentados, comiendo hierba y charlando. Ella lo ha probado. Lo de charlar le sale.", Como: "Se gana montando los puzzles de la prueba de la vista de Etiopía"),
        new("palomitas", "Briska de las Palomitas", "Un cuenco enorme de palomitas, que aquí se sirven con el café, y una en la punta de la nariz. Las lleva para los invitados. Faltan unas cuantas. Ella no sabe nada.", Como: "Se gana resolviendo los casos de la prueba del olfato de Etiopía"),
        new("ibice", "Briska Íbice", "Disfraz de íbice de las montañas Simien: dos cuernos enormes, curvados hacia atrás, y barbita. Trepa por paredes donde no cabe una pata. Ella se ha subido a una silla y pide que la bajen.", Como: "Se gana escuchando los cuentos de la maestra Kebero"),
        new("buscahuesos", "Briska Buscahuesos", "Sombrero, pincel y un hueso recién desenterrado, de los de hace millones de años. Hay que limpiarlo despacio, pelo a pelo, sin morderlo. Sin morderlo. Ya van dos veces que se lo dicen.", Como: "Se gana leyendo la historia de Etiopía"),
        new("lobaroja", "Briska Loba Roja", "Disfraz de lobo etíope: pelo rojo, pecho blanco, patas largas y la punta de la cola negra. Quedan muy pocos, y solo aquí. Son primos lejanos suyos. Ella ya ha preguntado a qué hora se come en esa casa.", Como: "Se gana con el sello de Etiopía en el pasaporte"),
    ];

    /// <summary>Las de «Briska por el mundo · España», la vuelta a casa: cuatro salen del torneo y las demás, de las pruebas.</summary>
    public static readonly Briska[] Espana =
    [
        new("maleta", "Briska de la Maleta", "Una maleta más grande que ella, llena de pegatinas de veinticuatro países. Dentro lleva un cuenco, una correa y, según la aduana, nada más. Según el olor, algo más.", Como: "Se gana sellando 6 casillas del torneo de la vuelta a casa"),
        new("medallas", "Briska de las Medallas", "Tantas medallas al cuello que suena al andar. Las ha ganado todas. Alguna la ha mordido, por si era de chocolate. Una lo era.", Como: "Se gana sellando 12 casillas del torneo de la vuelta a casa"),
        new("copa", "Briska de la Copa", "Una copa dorada, enorme, del torneo de la vuelta a casa. La usa de cuenco. Dice que para eso tiene asas.", Como: "Se gana sellando 18 casillas del torneo de la vuelta a casa"),
        new("invicta", "Briska Invicta", "Corona de laurel, capa y todas las casillas selladas, una por país. No queda juego del viaje que no haya ganado. Ha preguntado si hay más mundo.", Como: "Se gana sellando todas las casillas del torneo de la vuelta a casa"),
        new("botijo", "Briska del Botijo", "Un botijo de barro, de los que tienen el agua fresca sin enchufarlos a nada. Se bebe a chorro, sin tocar el pitorro. Ella lo ha conseguido a la tercera. Las dos primeras se ha duchado.", Como: "Se gana montando los puzzles de la prueba de la vista de España"),
        new("tortilla", "Briska de la Tortilla", "Una tortilla de patatas en un plato y un problema: no sabe si lleva cebolla. Ha decidido probarla para salir de dudas. Ya no hay tortilla. Sigue con la duda.", Como: "Se gana resolviendo los casos de la prueba del olfato de España"),
        new("quijota", "Briska Quijota", "Una bacía de barbero por casco, una lanza y un molino al fondo. Ha visto gigantes. Eran molinos. Luego ha visto croquetas, y esas sí que eran.", Como: "Se gana escuchando los cuentos de la maestra Briska"),
        new("bisonte", "Briska del Bisonte", "Las patas rojas de pintura y un bisonte en el techo, como los que alguien pintó en una cueva hace miles de años. El suyo tiene una croqueta al lado. Dice que es el sol.", Como: "Se gana leyendo la historia de España"),
        new("milhuellas", "Briska de las Mil Huellas", "El pasaporte lleno, abierto por la última hoja, y al cuello un pañuelo con una mancha de cada sitio. Salió de casa siendo aspirante. La Hermandad dice que ya no lo es. Ella dice que lo sabía desde China.", Como: "Se gana con el sello de España en el pasaporte"),
    ];

    public static readonly Dictionary<string, Briska[]> Mundo = new() { ["china"] = China, ["japon"] = Japon, ["india"] = India, ["arabia"] = Arabia, ["egipto"] = Egipto, ["rusia"] = Rusia, ["laponia"] = Laponia, ["noruega"] = Noruega, ["reinounido"] = ReinoUnido, ["francia"] = Francia, ["italia"] = Italia, ["grecia"] = Grecia, ["marruecos"] = Marruecos, ["senegal"] = Senegal, ["eeuu"] = Eeuu, ["mexico"] = Mexico, ["peru"] = Peru, ["brasil"] = Brasil, ["antartida"] = Antartida, ["australia"] = Australia, ["madagascar"] = Madagascar, ["sudafrica"] = Sudafrica, ["kenia"] = Kenia, ["etiopia"] = Etiopia, ["espana"] = Espana };
    /// <summary>Las de los países que ya están abiertos: las de un país con fecha no cuentan ni se enseñan hasta que llega.</summary>
    public static IEnumerable<Briska> DelMundo => MundoBriska.Paises.Where(p => p.YaAbierto).SelectMany(p => p.Briskas);
    public const string Pedorra = "pedorra";
    /// <summary>La BriskaPedorra no existe para nadie hasta que Javi abra «¡Elsa, detrás!» (ni para los invitados, nunca).</summary>
    public static bool Visible(Briska b, bool puedeCuescos) => b.Id != Pedorra || puedeCuescos;
    /// <summary>Cómo la consiguió: «escoba» (ganando con la escoba) o «regalo», y cuándo. Config["briskas:pedorra:{id}"] = «escoba;2026-12-18».</summary>
    public static string ClavePedorra(int u) => $"briskas:pedorra:{u}";

    /// <summary>Cuántas hay en el salón, contándolas todas.</summary>
    public static int Total => Fundadoras.Length + Todas.Length + Especiales.Length + DelMundo.Count() - (Cuescos.AbiertoYa ? 0 : 1);

    const string FraseNoel = "Reparte regalos en una noche. Las croquetas, en cambio, no han llegado a ninguna casa.";
    static readonly Dictionary<string, (string Nombre, string Frase)> Noel = new()
    {
        ["javi"] = ("Briska Javi Noel", FraseNoel),
        ["raquel"] = ("Briska Raquel Noel", "La más bonita del trineo. Reparte los regalos entre todos… y las croquetas, entre ella y ella."),
        ["naia"] = ("Briska Naia Noel", "Toca villancicos con la guitarra de puerta en puerta. Le pagan en croquetas y le parece justo."),
        ["marcos"] = ("Briska Marcos Noel", "Encesta los regalos por la chimenea desde la acera. Las croquetas, también: en la boca."),
        ["elsa"] = ("Briska Elsa Noel", "Reparte todos los regalos en una carrera. Nadie la pilla, y menos con el saco de croquetas."),
        ["miranda"] = ("Briska Miranda Noel", "Baja por la chimenea bailando. Las croquetas se perdieron en la coreografía, dice."),
        ["aroa"] = ("Briska Aroa Noel", "Le da un abrazo a cada regalo antes de dejarlo. Y a cada croqueta, antes de comérsela."),
    };
    string RutaNoel(string slug) => Path.Combine(env.ContentRootPath, "Seed", "pensar", "img", $"noel-{slug}.webp");
    /// <summary>Fichero de la Briska Noel de alguien de la casa, o null. Lleva su cara: se sirve solo con sesión (RegaloCasa), nunca desde wwwroot.</summary>
    public string? FicheroNoel(string slug) => Noel.ContainsKey(slug) && File.Exists(RutaNoel(slug)) ? RutaNoel(slug) : null;

    /// <summary>La Briska tal como la tiene su dueño: casi todas son iguales para todos; la Noel lleva su nombre, su frase y su cara.</summary>
    public Briska De(Briska b, string? slug) =>
        b.Id == "noel" && slug != null && Noel.TryGetValue(slug, out var n)
            ? b with { Nombre = n.Nombre, Frase = n.Frase, Img = FicheroNoel(slug) is { } f ? $"/Juegos/RegaloCasa?handler=Imagen&slug={slug}&v={File.GetLastWriteTimeUtc(f).Ticks:x}" : null }
            : b;

    static string Clave(int usuario) => $"briskas:{usuario}";

    /// <summary>Ruta web de su imagen (.webp o .png), o null si aún no está.</summary>
    public string? Imagen(Briska b)
    {
        if (b.Img != null) return b.Img;
        var ext = new[] { ".webp", ".png" }.FirstOrDefault(e => File.Exists(Path.Combine(env.WebRootPath, "img", "briska", "premios", b.Id + e)));
        return ext == null ? null : $"/img/briska/premios/{b.Id}{ext}";
    }

    public async Task<List<string>> Desbloqueadas(int usuario) =>
        ((await db.Configs.FindAsync(Clave(usuario)))?.Valor ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries).ToList();

    /// <summary>Da una Briska especial (si no la tenía). Devuelve true si es nueva.</summary>
    public async Task<bool> Desbloquear(int usuario, string id)
    {
        var ya = await Desbloqueadas(usuario);
        if (ya.Contains(id)) return false;
        ya.Add(id);
        var c = await db.Configs.FindAsync(Clave(usuario));
        if (c == null) db.Configs.Add(new Config { Clave = Clave(usuario), Valor = string.Join(",", ya) }); else c.Valor = string.Join(",", ya);
        await db.SaveChangesAsync();
        return true;
    }

    /// <summary>Las seis caras del dado (dibujos en dado.js). Las dos de Briska ganan; las demás tienen cada una su guasa.</summary>
    public static readonly string[] Caras = ["briska", "briska", "caca", "caca", "croqueta", "calcetin"];
    public const string CaraPremio = "briska";
    /// <summary>Hasta tres Briskas nuevas al día, cada una más difícil.</summary>
    public const int MaxAlDia = 3;

    public record Prueba(string Id, bool Ok);

    /// <summary>Las pruebas extra de la escalera y cuántas veces de cuántas salen bien.</summary>
    static readonly (string Id, int Bien, int De)[] Escollos = [("mordisco", 3, 4), ("cartero", 4, 5)];

    /// <summary>
    /// La escalera de Briska: la 1ª Briska del día sale con la cara de Briska (1 de 3). Para la 2ª, además, Briska no se
    /// tiene que comer el dado (se libra 3 de cada 4: 1 de 4). Para la 3ª, además, no puede llamar el cartero, que Briska
    /// sale a ladrar y la nueva se escapa (no llama 4 de cada 5: 1 de 5). Las pruebas van en orden y en cuanto una falla
    /// ya no se sigue.
    /// </summary>
    public static (string Cara, List<Prueba> Pruebas, bool Gana) Tirada(int nivel)
    {
        var pruebas = new List<Prueba>();
        var cara = Caras[Random.Shared.Next(Caras.Length)];
        if (cara != CaraPremio) return (cara, pruebas, false);
        foreach (var (id, bien, de) in Escollos.Take(Math.Clamp(nivel, 0, 2)))
        {
            var ok = Random.Shared.Next(de) < bien;
            pruebas.Add(new(id, ok));
            if (!ok) return (cara, pruebas, false);
        }
        return (cara, pruebas, true);
    }

    /// <summary>Tira y, si gana, desbloquea la siguiente de la colección. Si ya las tiene todas, no se tira.</summary>
    public async Task<(string Cara, Briska? B, bool Nueva, bool Todas, List<Prueba> Pruebas)> TirarDado(int usuario, int nivel = 0)
    {
        var ya = await Desbloqueadas(usuario);
        var sig = Todas.FirstOrDefault(b => !ya.Contains(b.Id));
        if (sig == null) return ("", null, false, true, []);
        var (cara, pruebas, gana) = Tirada(nivel);
        if (!gana) return (cara, null, false, false, pruebas);
        ya.Add(sig.Id);
        var c = await db.Configs.FindAsync(Clave(usuario));
        if (c == null) db.Configs.Add(new Config { Clave = Clave(usuario), Valor = string.Join(",", ya) }); else c.Valor = string.Join(",", ya);
        await db.SaveChangesAsync();
        return (cara, sig, true, false, pruebas);
    }
}
