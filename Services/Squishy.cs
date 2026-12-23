using System.Security.Claims;
using System.Text.Json;
using Love.Models;

namespace Love.Services;

/// <summary>
/// «Squishy Mullidito®, edición Raquel» (Javier, 2026-12-23): una caja de juguete y una Raquel blandita que se deja apretar. Solo Raquel y Javi.
/// Todos los textos viven aquí (la página los pinta y el JS los recibe por JSON), así nadie más puede leerlos en wwwroot.
/// Config["squishy"] guarda lo de Raquel; lo de Javi no se guarda. Fuera de Récords y noticias.
/// </summary>
public class Squishy(ConfigService config, Marcas marcas)
{
    const string Clave = "squishy";
    /// <summary>Abierta = ya ha abierto la caja (quita el aviso de su portada). Dado = ya tuvo la tirada del primer combo legendario.</summary>
    public record Cuenta(bool Abierta = false, int N = 0, int Combos = 0, int Venganzas = 0, string[]? Logros = null, bool Dado = false);
    /// <summary>Lo que manda el móvil: totales, no incrementos (repetir un envío no suma dos veces).</summary>
    public record Peticion(int N, int Combos, int Venganzas, string[]? Logros);

    /// <summary>Raquel y Javi. Ni niños ni invitados.</summary>
    public static bool Puede(ClaimsPrincipal u) => u.EsAdmin() || u.IsInRole(nameof(Rol.Raquel));

    public async Task<Cuenta> Leer()
    {
        try { return JsonSerializer.Deserialize<Cuenta>(await config.Get(Clave, "{}")) ?? new(); } catch (JsonException) { return new(); }
    }
    Task Guardar(Cuenta c) => config.Set(Clave, JsonSerializer.Serialize(c));

    public async Task Abrir()
    {
        var c = await Leer();
        if (!c.Abierta) await Guardar(c with { Abierta = true });
    }

    /// <summary>Apunta los totales (nunca bajan). El primer combo legendario da una tirada del dado, una sola vez en la vida.</summary>
    public async Task<object?> Apuntar(int u, Peticion p)
    {
        var c = await Leer();
        var combo = p.Combos > c.Combos;
        c = c with
        {
            Abierta = true, N = Math.Max(c.N, Math.Min(p.N, c.N + 5000)), Combos = Math.Max(c.Combos, Math.Min(p.Combos, c.Combos + 100)),
            Venganzas = Math.Max(c.Venganzas, Math.Min(p.Venganzas, c.Venganzas + 5000)),
            Logros = (c.Logros ?? []).Union((p.Logros ?? []).Where(l => Logros.Any(x => x.Id == l))).ToArray(),
        };
        object? dado = null;
        if (combo && !c.Dado)
        {
            dado = await marcas.Tirar(u, Clave, "Por el combo legendario");
            // Si hoy ya no caben más Briskas, la tirada no se pierde: queda para el combo de otro día
            if (dado != null && dado.GetType().GetProperty("sinDado") == null) c = c with { Dado = true };
        }
        await Guardar(c);
        return dado;
    }

    // ---------- La caja ----------
    public static readonly string[] Instrucciones =
    [
        "Saque la Raquel de la caja. Si está dormida, baje la voz y pase directamente al paso 2.",
        "Abrácela. No es un paso opcional: es el paso.",
        "Dele un besito donde caiga. Todas las zonas son compatibles.",
        "Un mordisquito. Pequeño, solo para comprobar que es de verdad.",
        "Apriete las chichitas. Si hace «ñiii», está bien montada. Si se ríe, también.",
        "Repita desde el paso 2 hasta que haya que levantarse.",
    ];
    public static readonly string[] Advertencias =
    [
        "No apta para microondas, secadora ni lunes antes de las nueve.",
        "No centrifugar. Se marea y luego se ríe.",
        "Se recarga con siestas. No desenchufar a la mitad.",
        "Crea adicción desde el primer apretujón. El fabricante lo sabe y no piensa hacer nada.",
        "Puede contener restos de besos anteriores.",
        "Tras cada uso recupera su forma. El usuario, no: se queda así de tonto.",
    ];
    public static readonly (string Que, string Cuanto)[] Ficha =
    [
        ("Índice de mullidez", "11 sobre 10. Se rompió el aparato"),
        ("Composición", "50 % mimos, 40 % risa, 30 % chichitas. No suma cien porque se sale"),
        ("Sonido", "«Ñiii», de serie"),
        ("Zona premium", "Las chichitas. Van dos y no se venden por separado"),
        ("Temperatura", "Calentita. Bajo el edredón, de récord"),
        ("Alimentación", "Besos. Admite carga rápida"),
        ("Compatible con", "Javi (todas las versiones)"),
        ("Unidades fabricadas", "Una. Salió bien a la primera"),
        ("Garantía", "Para toda la vida. Nadie ha preguntado por las devoluciones"),
    ];
    /// <summary>Opiniones de clientes: todas de Javi, con disfraces cada vez peores.</summary>
    public static readonly (string Quien, string Texto)[] Opiniones =
    [
        ("Javi · compra verificada", "Vine a por un abrazo y sigo aquí desde el 20 de mayo de 2024."),
        ("Javi, otra vez", "En la caja pone «apretar con moderación». No he entendido la última palabra."),
        ("Usuario anónimo (es Javi)", "Le quité una estrella porque a veces se levanta de la cama. Se la he devuelto porque vuelve."),
        ("Crítico independiente (Javi con bigote postizo)", "Sin tener ninguna relación con el producto, opino que las chichitas deberían ser patrimonio de la humanidad. Pero sin visitas."),
        ("Señora de Cuenca (Javi con peluca)", "He probado otras almohadas. A ninguna le da la risa cuando la muerdes."),
        ("J.", "¿Se pueden poner seis estrellas? Pregunto por mí."),
    ];

    // ---------- El juego ----------
    /// <summary>Las frases de Javi de verdad son las de «Los mil besitos»: aquí salen esas mismas y ninguna más.</summary>
    public static readonly string[] FrasesJavi = ["Eres muy bonita", "Nenita nitchtipitchti", "Pequeña mimosia"];
    public const string FraseCombo = "El paraíso hecho chichitas";

    public record Logro(string Id, string Emoji, string Nombre, string Texto, string Pista);
    public static readonly Logro[] Logros =
    [
        new("primero", "🤏", "Precinto roto", "Primer apretujón. Ya no se admiten devoluciones.", "Aprieta. Donde sea."),
        new("cien", "🥖", "Manos de panadera", "Cien apretujones. La masa está lista.", "Cien apretujones"),
        new("mil", "👑", "Nivel Javi", "Mil apretujones. Él los hace antes de desayunar.", "Mil apretujones"),
        new("mofletes", "🐡", "Doble moflete", "Los dos a la vez. Así no hay quien discuta.", "Tiene dos mofletes. Tú, dos dedos."),
        new("nariz", "🔔", "¿Hay alguien?", "Cinco timbrazos en la nariz. Sí, hay alguien. Y está hasta la nariz.", "Llama al timbre. Insiste."),
        new("chicle", "🍬", "Chichita elástica", "Estirada hasta el límite. Ha vuelto sola y sin rencor.", "Coge una chichita y tira."),
        new("koala", "🐨", "Abrazo de koala", "Cinco segundos sin soltar. El manual recomienda ocho horas.", "Un abrazo que no se acabe"),
        new("combo", "💥", "Combo legendario", "Abrazo, besito, mordisquito y chichitas. La receta original.", "Está en las instrucciones, pasos 2 a 5"),
        new("triple", "🌟", "Receta de la casa", "Tres combos legendarios. Esto ya es una mañana de domingo.", "Tres combos legendarios"),
        new("quieta", "🧘", "Autocontrol", "Quince segundos sin apretar nada. Javi no lo ha conseguido nunca.", "No hagas nada. Es más difícil de lo que parece."),
        new("venganza", "😈", "La venganza es blandita", "Diez apretujones a Javi. Ya sabe lo que se siente. Le ha gustado.", "Hay otro muñeco en la caja"),
        new("orquesta", "🎺", "Orquesta Javi", "Le has hecho el combo completo a él. Ha sonado entero.", "El combo también funciona con el otro"),
    ];

    /// <summary>Lo que dice la muñeca según dónde y cómo la tocan.</summary>
    public static readonly Dictionary<string, string[]> Dice = new()
    {
        ["hola"] = ["¡Por fin! Ahí dentro no me apretaba nadie."],
        ["vuelve"] = ["¿Otra vez tú? Bien.", "Ya me estaba quedando de adorno."],
        ["cuerpo"] = ["Ñiii", "Blop", "Otra vez, que no me he enterado", "Sí, soy así de blandita. De fábrica"],
        ["moflete"] = ["Afí no fe puede hablaf", "Fuelta ef moflete", "¿Qué quieref que diga?"],
        ["mofletes"] = ["¡Fof dof a fa vef no!"],
        ["nariz"] = ["¡Bip!", "Es una nariz, no un timbre", "¡Bip, bip! ¿Quién es?", "No está. Ha salido"],
        ["pelo"] = ["El pelo no es squishy. Bueno, un poco", "Despeinada de serie"],
        ["pies"] = ["¡Cosquillas no, que doy patadas!", "Los pies van aparte"],
        ["barriguita"] = ["¡Jajaja, ahí hay cosquillas!", "Botón de reírse, localizado", "Suave, que está recién mimada"],
        ["chichita"] = ["¡ÑIIIII!", "¡La chichita! Sabía que acabarías ahí", "Esa es una. La otra lo ha oído todo", "Zona premium. Siga, siga", "¡Oye! …Y la otra, ¿qué?"],
        ["estira"] = ["Eeeeeh, que se va…", "¡Que no es un chicle!"],
        ["suelta"] = ["¡Boing!", "¿Ves? Vuelve sola"],
        ["beso"] = ["Muac recibido", "Ese ha dejado marca. Bien", "Otro, que ese ha sido corto", "Carga rápida activada"],
        ["mordisco"] = ["¡Eh, que soy edición única!", "¡Jajaja! ¿A qué sabe?", "Falta un trocito. Ah, no, ya ha vuelto"],
        ["abrazo"] = ["Mmmmm…", "No sueltes, que pierdo la forma", "Aquí se está de maravilla"],
        ["casi"] = ["Casi. Las chichitas están a los lados", "Templado, templado… A los lados"],
        ["quieta"] = ["¿Hola? Sigo mullidita, ¿eh?", "Nadie me aprieta. Lo voy a poner en una reseña", "Me estoy quedando tiesa…"],
        ["pista"] = ["Psst… abrazo, besito, mordisquito y chichitas. En ese orden pasa algo"],
        ["combo"] = ["¡COMBO LEGENDARIO!"],
        ["sinRed"] = ["Lo que hagas ahora no se guarda, pero se nota igual"],
    };

    /// <summary>El Javi de juguete no habla: solo hace ruidos ridículos. Lo demás lo cuenta la etiqueta.</summary>
    public static readonly (string Son, string Ruido)[] Ruidos =
        [("bocina", "¡MEEEC!"), ("pato", "¡CUA!"), ("silbato", "¡FIUUUU!"), ("trompeta", "¡TUTURUTÚ!"), ("muelle", "¡BOING!"), ("puerta", "¡ÑIIIGO, ÑIIIGO!"), ("globo", "¡PFFFRRRT!")];
    public static readonly Dictionary<string, string[]> Etiqueta = new()
    {
        ["hola"] = ["Edición Javi: venía de regalo en la caja."],
        ["cuerpo"] = ["Por contrato, no puede defenderse.", "Suena así de fábrica. Se ha intentado arreglar y es peor.", "Nadie sabe de dónde le sale ese ruido.", "Está fingiendo que no le gusta."],
        ["beso"] = ["Se ha derretido. Espere dos segundos.", "Con esto ya tiene para todo el día."],
        ["mordisco"] = ["Mucho morder, pero mira cómo chilla.", "Donde las dan, las toman."],
        ["abrazo"] = ["Tu squishy también te tiene de squishy.", "No lo suelte de golpe, que se queda triste."],
        ["combo"] = ["¡VENGANZA COMPLETA!"],
    };
}
