namespace Love.Services;

/// <summary>Barco de un escenario de Hundir la flota. «Hundido»: lo que se cuenta cuando se va a pique.</summary>
public record TipoBarco(int Largo, string Nombre, string Emoji, string Hundido = "");

/// <summary>
/// Truco de un escenario (una vez por partida). Tipos:
///  olfato      cuenta las casillas de barco aún sin descubrir en un 3×3 y gasta el turno
///  fila        cuenta las casillas de barco aún sin descubrir en la fila entera y gasta el turno
///  bombardero  olfatea un 3×3 y, si hay barco, suelta una bomba sobre una de sus casillas (si acierta, repites)
///  cuadrado    bomba 2×2
///  cruz        bomba en cruz (la casilla y sus cuatro vecinas)
///  linea       cuatro casillas seguidas en horizontal
///  azar        tres disparos al azar sobre casillas aún sin descubrir (no hace falta apuntar)
/// Los de ataque siguen el turno si alguna bomba da en barco y lo pasan si todo es agua.
/// </summary>
public record Poder(string Id, string Nombre, string Emoji, string Tipo, string Desc);

/// <summary>
/// Un escenario de Hundir la flota: historia, flota y trucos propios. Las frases y los relatos de la partida salen de aquí
/// ({a} = quien dispara, {d} = quien recibe). Claves de Frases: aguaMio, aguaSuyo, tocadoMio, tocadoSuyo.
/// Claves de Relatos: inicio, primero, hundido1, mitad, ultimo.
/// </summary>
public record Escenario(string Id, string Nombre, string Emoji, string Lema, string[] Historia, string Colocar, TipoBarco[] Barcos, Poder[] Poderes,
    Dictionary<string, string[]> Frases, Dictionary<string, string[]> Relatos, string Gana, string Pierde);

/// <summary>Los escenarios. El primero es el de siempre (la flota navideña); los otros dos son de la familia (Javi, Raquel, las niñas, Marcos, Briska, Bripulgosa…).</summary>
public static class FlotaEscenarios
{
    public const string Defecto = "navidad";

    public static Escenario Buscar(string? id) => Todos.FirstOrDefault(e => e.Id == id) ?? Todos[0];

    public static readonly Escenario[] Todos =
    [
        new("navidad", "La Navidad de Briska", "🎄",
            "El mar de la sala, la noche de Nochebuena",
            [
                "Nochebuena. Papá Noel se ha perdido por el mar de la sala, el barco turronero va hasta arriba y alguien ha dejado un patito de goma dentro del belén.",
                "Dos capitanes, dos flotas y una sola mesa. Briska lo huele todo, pero solo una vez: guarda el olfato para cuando de verdad haga falta.",
            ],
            "Esconde tu flota entre las olas. Que nadie vea dónde está el trineo.",
            [
                new(5, "Trineo de Papá Noel", "🛷", "El trineo cruje, suelta un «¡jo, jo, jo!» muy bajito y se va al fondo con todos los regalos."),
                new(4, "Barco turronero", "🚢", "El barco turronero se deshace como un turrón en leche caliente. Dulce final."),
                new(3, "Lancha croqueta", "🚤", "La lancha croqueta se hunde… y Briska mira al mar con cara de pérdida irreparable."),
                new(3, "Submarino de Briska", "🐾", "El submarino de Briska sube a la superficie con la cola entre las patas."),
                new(2, "Patito de goma", "🦆", "El patito de goma flota, vuelve a flotar… y al final también se hunde. Cuac."),
            ],
            [
                new("olfato", "Olfato de Briska", "🐾", "olfato", "Briska olfatea una zona de 3×3 y te dice cuántas casillas de barco hay (gasta el turno)."),
            ],
            new()
            {
                ["aguaMio"] = ["¡Agua! Ni los peces se han enterado 🐟", "Plof. Al agua patos 🦆", "Agua… Briska dice que ahí solo hay algas", "Fallo. El mar es muy grande 🌊"],
                ["aguaSuyo"] = ["¡Agua! Uf, por los pelos 😅", "Ha dado en el agua. ¡Te toca!", "Fallo suyo 😏 ¡Te toca!"],
                ["tocadoMio"] = ["¡Tocado! 🔥 ¡Repites!", "¡Le has dado! Sigue, sigue 🎯", "¡Pum! Algo arde por ahí 🔥"],
                ["tocadoSuyo"] = ["¡Ay! Te han tocado 🔥", "Tocado… y repite 😬", "¡Te han dado!"],
            },
            new()
            {
                ["inicio"] = ["En la sala huele a mandarina y a pólvora. Briska se ha tumbado en el sofá a mirar: hoy, de árbitra."],
                ["primero"] = ["¡Primer tocado! Los villancicos bajan de volumen en toda la casa."],
                ["hundido1"] = ["Primer barco a pique. Briska aúlla un villancico muy triste."],
                ["mitad"] = ["A {d} se le hunde media flota. En el belén, hasta el buey se ha dado la vuelta para no mirar."],
                ["ultimo"] = ["Solo queda un barco a flote. Papá Noel se persigna (y eso que es de los que reparten)."],
            },
            "Flota enemiga en el fondo del mar. En Nochebuena, el mejor regalo es ganar… y que Briska se coma las croquetas del perdedor.",
            "Tu flota duerme con los peces. Pero es Nochebuena: hay turrón para todos, incluidos los hundidos."),

        new("bano", "La bañera de Bripulgosa", "🛁",
            "Sábado de baño: flotas de juguete contra una pulga prófuga",
            [
                "Sábado, día de baño. Briska lo sospecha desde que oyó el grifo; Bripulgosa, la pulga más lista de la casa, lleva una hora haciendo la maleta.",
                "Miranda ha echado medio bote de gel «para que huela a fiesta» y la bañera es ahora un mar de espuma lleno de flotas: el patito gigante, los barquitos de papel que Aroa no deja de doblar, la esponja pirata… Elsa ya ha calculado cuántos patitos caben (y le salen más de los que hay). Briska vigila desde la puerta, con cara de «a mí no me bañáis».",
                "Cada capitán esconde su flota entre la espuma. Quien hunda la del otro se queda con el último secreto: dónde se esconde Bripulgosa antes del champú antipulgas (que, ya se sabe, ni en pintura).",
            ],
            "Esconde tu flota entre la espuma. Que Briska no vea dónde está el patito.",
            [
                new(4, "Patito gigante de Miranda", "🦆", "El patito gigante hace «cuac» muy bajito y se va al fondo. Miranda jura que lo hizo adrede."),
                new(3, "Barco de papel de Aroa", "⛵", "El barco de papel se empapa y se deshace. Aroa ya está doblando el siguiente."),
                new(3, "Esponja pirata", "🧽", "La esponja pirata suelta todo lo que había absorbido. Mucho, y poco agradable."),
                new(2, "Jabonera submarina", "🧼", "La jabonera se escurre y desaparece. Como siempre: nadie sabe adónde van."),
                new(2, "Cepillo-canoa", "🪥", "La canoa de cepillo se parte por las cerdas. Fin del viaje, comienzo del enjuague."),
                new(1, "Burbuja de Bripulgosa", "🫧", "¡Plop! La burbuja revienta… y Bripulgosa sale volando hacia el albornoz."),
            ],
            [
                new("bombardero", "Olfato bombardero", "🐾", "bombardero", "Briska olfatea una zona de 3×3 y, si huele barco, le suelta una bomba de espuma a una de sus casillas. Si acierta, repites."),
                new("ducha", "Chorro de la ducha", "🚿", "linea", "Cuatro casillas seguidas en horizontal, empezando por la que toques. Si das en barco, repites."),
            ],
            new()
            {
                ["aguaMio"] = ["¡Plof! Solo espuma 🫧", "Ahí solo hay una burbuja… sin pulga", "Agua. Briska dice «guau» (que significa «nada»)", "Fallo. Aroa ya ha doblado un barco con ese papel 🗒️"],
                ["aguaSuyo"] = ["¡Plof! Ha caído en la espuma 🫧", "Fallo suyo. ¡Te toca!", "Agua. Briska suspira de alivio 🐾"],
                ["tocadoMio"] = ["¡Tocado! Alguien ha gritado «cuac» 🦆", "¡Le has dado! Salpica, salpica 💦", "¡Pum! La espuma tiembla 🫧"],
                ["tocadoSuyo"] = ["¡Ay! Te han mojado el barco 😬", "Tocado… y repite, qué mojada", "¡Te han dado entre la espuma!"],
            },
            new()
            {
                ["inicio"] = ["Se oye un chapoteo sospechoso. Briska ha ladeado la cabeza desde la puerta y ha decidido que hoy no se acerca."],
                ["primero"] = ["{a} ha tocado algo. En la espuma se oye un «¡cuac!» muy digno."],
                ["hundido1"] = ["Primer barco a pique. Aroa propone un minuto de silencio; Miranda, un minuto de salpicaduras."],
                ["mitad"] = ["A {d} se le va deshaciendo la flota. Elsa calcula que las opciones de {a} suben… y no le sale redonda."],
                ["ultimo"] = ["Solo queda un barco a flote. Bripulgosa asoma la patita por el borde de la bañera, nerviosa."],
            },
            "¡Flota enemiga hundida! Bripulgosa sale de su escondite con una toalla en la cabeza y confiesa: estaba detrás de la jabonera. El champú antipulgas, por supuesto, no ha funcionado ni en pintura.",
            "Te han hundido la flota. Bripulgosa se despide desde el albornoz del ganador: «Hasta el próximo sábado, bañistas». Briska, desde la puerta, te mira con la solidaridad de quien acaba de salvarse."),

        new("pelicula", "Le Capitaine Croissant", "🎬",
            "La película que Naia se inventó, ahora en versión naval",
            [
                "Naia no tenía excusa para explicar un 3 en Francés, así que tuvo una película. Se llama «Le Capitaine Croissant et la Mer de Fromage», se rueda hoy en el salón, sin presupuesto, y todavía no tiene final.",
                "El reparto, como todo en esta casa, ha salido solo: Marcos hace de marinero y, fiel a su palabra, prueba todo el cargamento. Elsa es la navegante, con calculadora. Miranda, la grumete intrépida que aparece donde no debe. Aroa, la nueva amiga que se ha colado en los créditos. Briska, la perra del capitán: olfatea el tesoro. Javi y Raquel, de productores (ponen las croquetas).",
                "Dos capitanes, dos flotas y un guion que se escribe sobre la marcha. Quien hunda la flota del otro se queda con el final. Y si no te gusta cómo acaba, siempre habrá segunda parte.",
            ],
            "Prepara el decorado: los barcos no pueden tocarse, que el productor lo ve todo.",
            [
                new(5, "La Baguette Royale", "🥖", "La Baguette Royale se parte en dos. Marcos, desde la orilla: «¡Pero si todavía estaba tierna!»"),
                new(3, "La Crêpe Corsaire", "🥞", "La crêpe se da la vuelta. Era el momento (y no es un chiste fácil)."),
                new(3, "Le Croissant Fantôme", "🥐", "El croissant fantasma se desvanece. Nadie lo vio venir, ni tampoco irse."),
                new(2, "Le Petit Escargot", "🐌", "El caracol se mete en su concha, que tampoco le salva. Iba despacito, pero iba."),
                new(2, "Le Macaron Mystère", "🧁", "El macarón misterioso sigue siendo un misterio: nadie sabe de qué era."),
                new(2, "Le Pain Perdu", "🍞", "Le Pain Perdu está, en efecto, perdido."),
            ],
            [
                new("probar", "¡Probarlo todo!", "🍴", "azar", "Marcos prometió probarlo todo y no se echa atrás: tres disparos al azar, sin apuntar. Si alguno toca, repites."),
                new("calculadora", "Calculadora de Elsa", "🧮", "fila", "Elsa suma en una fila entera todas las casillas de barco que aún no has descubierto (gasta el turno)."),
                new("cruasanes", "Explosión de cruasanes", "🥐", "cruz", "Una bomba de mantequilla en cruz: la casilla que toques y sus cuatro vecinas. Si das en barco, repites."),
            ],
            new()
            {
                ["aguaMio"] = ["¡Corten! Eso era agua. Naia lo apunta para la secuela 🎬", "Plot twist: no había nada 🌊", "Agua. En la película, ahí iba a haber un delfín", "Fallo. Elsa ya ha calculado que era el 100 % de agua 🧮"],
                ["aguaSuyo"] = ["¡Agua! La toma no vale 🎬", "Fallo suyo. ¡Te toca, capitán!", "Ha caído en el queso 🧀 ¡Te toca!"],
                ["tocadoMio"] = ["¡Tocado! La escena sale a la primera 🎬", "¡Pum! Marcos pregunta si se come 🍴", "¡Le has dado! Naia dice que era justo lo previsto"],
                ["tocadoSuyo"] = ["¡Ay! Giro de guion: te han tocado 😬", "Tocado… y repite, qué película", "¡Te han dado, capitán!"],
            },
            new()
            {
                ["inicio"] = ["Naia pone la claqueta: «Le Capitaine Croissant, escena 1, toma 1». Nadie sabe qué pasa en la escena 2, pero eso es un detalle."],
                ["primero"] = ["¡Primer tocado! {a} lo ha rodado a la primera. En la película, este era el giro de guion."],
                ["hundido1"] = ["Primer barco hundido. Elsa lo apunta en el acta; Marcos pregunta si se puede comer lo que flota."],
                ["mitad"] = ["La flota de {d} hace aguas. Naia anuncia un giro que no estaba en el guion. Aroa, la nueva amiga, aplaude desde el reparto."],
                ["ultimo"] = ["Último barco a flote. «Continuará…», susurra Naia, que sabe que ese final siempre funciona."],
            },
            "¡Corten y aprobado! La película ya tiene final, y es el tuyo. Naia lo apunta con letras de oro: «Magnifique, capitaine!». Francés, por una vez, no tiene nada que objetar.",
            "Fin de la película, con tu flota en el fondo del mar. Pero Naia tiene la moraleja: si el final no te gusta, siempre se puede hacer una segunda parte. Continuará…"),
    ];
}
