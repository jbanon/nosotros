namespace Love.Services;

/// <summary>
/// «¿Qué marca es?» (idea de Aroa): 14 rondas con 4 opciones y 3 pistas que se van destapando. No hay logotipos, ni originales ni
/// redibujados: el emblema de cada ronda es una composición propia (js/quemarca.js) que solo sugiere la marca por sus colores.
/// Las respuestas las puntúa el servidor; medallas: +1 por cada bloque de 7 con 5 o más aciertos y +1 por las 14, una vez al día cada una.
/// </summary>
public static class QueMarca
{
    // «Id» y no «Juego»: las constantes «Juego…» de Services son de las paradas del viaje (Sorpresas)
    public const string Id = "quemarca";
    public const int Bloque = 7, AciertosDeBloque = 5, Reto = 25, Maximo = 42;

    public record Marca(string Id, string Nombre, string[] Otras, string[] Pistas);

    /// <summary>De la pista más difícil a la más fácil.</summary>
    public static readonly Marca[] Todas =
    [
        new("netflix", "Netflix", ["Prime Video", "HBO", "Filmin"], ["Empezó mandando DVD por correo.", "Al arrancar suena un «tu-dum».", "Si ves muchos capítulos seguidos, te pregunta si sigues ahí."]),
        new("disney", "Disney", ["Pixar", "DreamWorks", "Nickelodeon"], ["Empezó en 1923 como un estudio de dibujos de dos hermanos.", "Tiene parques con un castillo.", "Su ratón más famoso lleva pantalón rojo."]),
        new("xbox", "Xbox", ["PlayStation", "Nintendo", "Steam"], ["La hace la misma empresa que Windows.", "En su mando están los botones A, B, X e Y.", "Con la primera salió el juego «Halo»."]),
        new("youtube", "YouTube", ["Twitch", "TikTok", "Vimeo"], ["El primer vídeo que se subió está grabado en un zoo.", "Antes de muchos vídeos salen anuncios que se pueden saltar.", "Los que publican piden: «suscríbete y dale a la campanita»."]),
        new("pringles", "Pringles", ["Ruffles", "Doritos", "Cheetos"], ["Son todas iguales, con forma de silla de montar.", "Van apiladas en un tubo.", "En el tubo sale una cara con bigote."]),
        new("lays", "Lay's", ["San Carlos", "Ruffles", "Doritos"], ["En el Reino Unido casi las mismas se llaman Walkers.", "Son patatas fritas de bolsa, muy finas.", "En España las hay «campesinas» y «al punto de sal»."]),
        new("gta", "GTA", ["Need for Speed", "Watch Dogs", "Mafia"], ["Pasa en ciudades inventadas como Los Santos o Vice City.", "Es una saga de videojuegos para mayores de 18.", "Sus tres letras vienen de un nombre en inglés sobre robar coches."]),
        new("burgerking", "Burger King", ["Goiko", "Five Guys", "Foster's Hollywood"], ["En Australia se llama Hungry Jack's.", "Presume de hacer la carne a la parrilla.", "Su hamburguesa estrella es el Whopper."]),
        new("mcdonalds", "McDonald's", ["KFC", "Five Guys", "Taco Bell"], ["Su mascota es un payaso.", "Su menú infantil se llama Happy Meal.", "De ahí es el Big Mac."]),
        new("dominos", "Domino's", ["Pizza Hut", "Papa John's", "La Tagliatella"], ["Nació en Estados Unidos en 1960.", "Reparte pizzas a domicilio.", "Su nombre es también el de un juego de fichas."]),
        new("telepizza", "Telepizza", ["Pizza Hut", "Papa John's", "La Sureña"], ["Nació en Madrid en los años ochenta.", "Lleva la comida a casa.", "Su nombre junta «a distancia» y lo que reparte."]),
        new("fortnite", "Fortnite", ["Minecraft", "Valorant", "Among Us"], ["Lo hace Epic Games.", "Cien jugadores saltan desde un autobús que vuela.", "Es famoso por sus bailes y por levantar paredes."]),
        new("duolingo", "Duolingo", ["Babbel", "Kahoot", "Busuu"], ["La fundó en 2011 uno de los inventores de los «captcha».", "Su mascota es un búho verde que insiste mucho.", "Enseña idiomas con lecciones cortas."]),
        new("roblox", "Roblox", ["Minecraft", "Fall Guys", "Among Us"], ["Dentro hay millones de juegos creados por los propios jugadores.", "Sus personajes parecen muñecos hechos de bloques.", "Su moneda se llama Robux."]),
    ];

    /// <param name="R">La marca de la ronda.</param>
    /// <param name="E">Lo que se ha elegido.</param>
    /// <param name="P">Cuántas pistas estaban destapadas (1 a 3).</param>
    public record Respuesta(string R, string E, int P);
    public record Resultado(int Puntos, int Aciertos, int[] PorBloque);

    /// <summary>Null si no es una partida entera: las 14 marcas, una vez cada una, en el orden en que se han jugado.</summary>
    public static Resultado? Puntuar(IReadOnlyList<Respuesta>? r)
    {
        if (r == null || r.Count != Todas.Length || r.Any(x => x == null || x.P is < 1 or > 3) || r.Select(x => x.R).Distinct().Count() != r.Count) return null;
        int puntos = 0, aciertos = 0;
        var bloques = new int[2];
        for (var i = 0; i < r.Count; i++)
        {
            var m = Todas.FirstOrDefault(x => x.Id == r[i].R);
            if (m == null) return null;
            if (m.Nombre != r[i].E) continue;
            puntos += 4 - r[i].P; aciertos++; bloques[i / Bloque]++;
        }
        return new(puntos, aciertos, bloques);
    }
}
