namespace Love.Services;

/// <summary>
/// El comentarista de «¡Elsa, detrás!». {a} y {b}: quienes salen en la jugada; {e}: quien lleva la escoba; [o|a]: según sea {a}.
/// No se repite ninguna hasta que se gastan todas las de su grupo.
/// </summary>
public static class DetrasFrases
{
    public static readonly Dictionary<string, string[]> Todas = new()
    {
        ["ronda1"] = ["¡Señoras y señores, abran las ventanas! ¡Empieza el partido!", "¡Buenas noches desde el salón! El ambiente está… cargado.", "¡Rueda la escoba! {e} en el centro. El resto, con cara de no saber nada.", "Césped perfecto, público entregado y las persianas subidas. ¡Arrancamos!"],
        ["ronda2"] = ["¡Segunda parte! Nadie ha ventilado.", "¡Volvemos! El cuarto árbitro pide una mascarilla.", "¡Segunda ronda! Las cortinas ya no son del mismo color."],
        ["ronda3"] = ["¡Última ronda! Aquí se separan los gases de los gaseosos.", "¡La definitiva! Lo que no salga ahora, no sale ya.", "¡Tercera y última! El perro de los vecinos ha pedido el traslado."],
        ["aprieta"] = ["¡{a} aprieta… {A} APRIETAAA!", "Atención a la cara de {a}. Eso no es concentración.", "{a} ha dejado de respirar. Mala señal para los demás.", "¡Ojo a {a}, que se está poniendo color tomate!", "{a} mira al techo. Siempre miran al techo.", "¡Lo tiene, {a} lo tiene! ¿Lo aguantará?", "{a} cruza las piernas. Táctica clásica.", "Se le hincha la vena a {a}. ¡Y no es la de cantar!", "¡Cómo aguanta {a}! Eso es técnica, señores.", "{a} sonríe demasiado. Nadie sonríe así por nada.", "Silencio en el estadio. Solo se oye la tripa de {a}.", "¡{a} está al noventa por ciento! ¡Que alguien avise a los bomberos!"],
        ["cuela"] = ["¡GOOOL de {a}! ¡Por toda la escuadra!", "¡Dentro! {a} celebra con los brazos en alto. Mejor los brazos abajo, {a}.", "¡Qué calidad! {a} lo ha puesto donde duele.", "¡{e} no lo ha visto venir! Ahora ya lo está oliendo.", "{a} marca y se hace [el loco|la loca]. Escuela clásica.", "¡Tanto para {a}! La pinza cruje.", "¡Impecable! Tres jueces le dan un diez. El cuarto se ha ido.", "{a} pide perdón con la mirada. No cuela. Lo otro sí.", "¡Ha entrado! ¡Ha entrado! ¡Y no quiere salir!", "Pase al hueco de {a}. Nunca mejor dicho.", "¡Directo a la pinza! {a} está en estado de gracia. O de algo.", "{a} firma otro. Que alguien abra el balcón."],
        ["cuelaBrutal"] = ["¡¡PERO QUÉ HA HECHO {A}!! ¡Se han caído los cuadros!", "¡BARBARIDAD de {a}! Eso no estaba en el menú.", "¡Histórico! Lo de {a} se estudiará en los colegios.", "¡{A}! ¡{A}! ¡{A}! El público, de pie… y hacia la puerta.", "¡Madre mía, {a}! ¿Qué has cenado?", "¡Eso ha movido el sofá! ¡{a}, repórtate!"],
        ["cuelaMini"] = ["Uno chiquitín de {a}. Pero con mucha personalidad.", "{a} suelta uno de bolsillo. También cuenta.", "Visto y no visto. Olido, sí.", "Pizpireto, el de {a}."],
        ["letal"] = ["… ¿Alguien ha notado algo? {e}, sí.", "No se ha oído nada. {a} silba. Qué raro.", "Silencioso. Pero letal. {a} no ha dicho ni mu.", "¡Baja la pinza y nadie sabe por qué! {a} lee un libro.", "Nadie ha oído nada. Pero la planta se ha caído sola.", "{a} bosteza. Demasiada tranquilidad en esa cara.", "Un ángel ha pasado. Y ha salido corriendo."],
        ["sincro"] = ["¡¡SINCRONIZADO de {a} y {b}!! ¡Esto es natación artística!", "¡A la vez! ¡{a} y {b}, a la vez! ¡Lo han ensayado!", "¡Estéreo! ¡{a} por la izquierda, {b} por la derecha!", "¡Triple de {a} y {b}! ¡Briska, al suelo!", "¡Qué dúo, {a} y {b}! Ni en Eurovisión."],
        ["escobazo"] = ["¡ZASCA! {a} se va volando. Literalmente.", "¡Escobazo de {e}! {a} ya es una pegatina.", "¡Pillad[o|a] con las manos en la masa! Adiós, {a}.", "¡{e} no perdona! {a} aprende a volar.", "¡Plaf! Recojan a {a} del cristal, por favor.", "¡Qué reflejos, {e}! A {a} todavía le gira la cabeza.", "¡Limpieza general! Primero, {a}.", "¡{e}, {e}, {e}! {a} no ha visto ni la escoba.", "{a} despega sin permiso de la torre de control.", "¡Barrid[o|a]! {a} sale del partido un ratito.", "¡Toma! Y encima le confisca el cuesco.", "¡Escoba, dos puntos, {a}! Fin del comunicado."],
        ["escobazoLimite"] = ["¡¡IN EXTREMIS!! ¡{a} estaba a punto de reventar!", "¡{e} desactiva la bomba! Cable rojo, cable azul… ¡escoba!", "¡Lo tenía en la punta! {a} se queda con las ganas.", "¡Salvó al mundo {e}! {a} estaba al máximo."],
        ["racha"] = ["¡{e} lleva {n} seguidos! ¡Esto es un recital!", "¡{n} de {n}! ¿Quién le ha dado esa escoba a {e}?", "¡{n} seguidos! Las escobas del barrio ya piden su autógrafo."],
        ["amago"] = ["¡Le ha engañado! ¡{a} no estaba haciendo NADA!", "¡Teatro del bueno! {a} merece un Goya.", "¡Amago de {a} y {e} muerde el polvo! La escoba, atascada.", "{a} silba mirando al cielo. ¡Qué cara más dura!", "¡Picó! ¡{e} picó! {a} se parte de risa.", "¡Era mentira! ¡{a} solo estaba pensando!"],
        ["alAire"] = ["¡Escobazo a un inocente! {a} pide explicaciones.", "¡{e} le da al aire! La escoba se queda clavada.", "¡Fallo de {e}! ¡Ahora, ahora, ahora!", "¡Escoba atascada! ¡Corred, insensatos!"],
        ["noLlega"] = ["¡No llega! ¡{a} estaba en la otra punta!", "¡Corta, corta! {e} necesita una escoba más larga.", "¡Desde ahí no, {e}! {a} le saca la lengua.", "¡Le falta un palmo! {a} ni se ha despeinado."],
        ["escape"] = ["¡Se le ha escapado a {a}! ¡Hacia dentro!", "¡{a} se ha gaseado sol[o|a]! Minuto de silencio.", "¡Demasiada ambición, {a}! Color verde aceituna.", "¡Fuego amigo! {a} contra {a}. Gana {a}. Pierde {a}.", "¡Ay, {a}! Quien mucho aprieta…"],
        ["lentejada"] = ["¡¡LENTEJADAAA!! ¡{e} responde a todos a la vez!", "¡{e} ha comido lentejas! ¡Cuerpo a tierra!", "¡La venganza de {e}! ¡No queda nadie en pie!", "¡Contraataque nuclear de {e}! ¡Con chorizo!"],
        ["hayLentejas"] = ["¡{e} tiene la lentejada lista! Yo me iría yendo.", "Huele a lentejas… ¡{e} está cargada!"],
        ["devuelta"] = ["¡Devuelto al remitente! {a} se come lo suyo.", "¡Ventilador, y pa’ ti, {a}!", "¡Qué revés de {e}! {a} reconoce el aroma.", "¡Vuelve a casa! {a} no lo quería."],
        ["anuncia0"] = ["Huele a fabes…"], ["anuncia1"] = ["¿Nadie ha notado que la lámpara parpadea…?"], ["anuncia2"] = ["Alguien está enchufando algo…"],
        ["diez"] = ["¡Diez segundos! ¡El que tenga algo dentro, que lo suelte!", "¡Últimos diez! ¡Ahora o en el coche!", "¡Se acaba! ¡Diez segundos y a ventilar!"],
        ["ganaE"] = ["¡Aguantó la pinza! ¡Ronda para {e}!", "¡{e} sigue en pie! ¡Y respirando, que es lo raro!", "¡Final! {e} ni se ha despeinado. La escoba, sí."],
        ["pierdeE"] = ["¡¡SALTA LA PINZA!! ¡Ronda para los del gas!", "¡Cae {e}! ¡Las plantas del salón, también!", "¡Se acabó el aire! ¡La ronda es de la banda!"],
        ["calma"] = ["Nadie mueve un músculo. Eso es que los están moviendo todos.", "Qué calma. No me gusta.", "{e} mira. Los demás disimulan. Fatal, por cierto.", "Se masca la tragedia. Y otras cosas.", "Briska ha olido algo. Briska siempre huele algo.", "Nadie dice nada. Todos han sido."],
    };
    public static bool Chico(string slug) => slug is "javi" or "marcos";

    public static string Poner(string f, string a, bool aChico, string b, string e, int n) =>
        System.Text.RegularExpressions.Regex.Replace(f, @"\[([^|\]]*)\|([^\]]*)\]", m => m.Groups[aChico ? 1 : 2].Value)
            .Replace("{a}", a).Replace("{A}", a.ToUpperInvariant()).Replace("{b}", b).Replace("{e}", e).Replace("{n}", n.ToString());
}
