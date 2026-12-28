using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Love.Pages.Juegos;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// El Salón de la Fama (Javier, 2026-12-14): una sala por colección, de cada uno de la familia y visitable por los demás.
/// No guarda nada: cada sala se lee de donde ya está su colección. Para añadir otra, un método que devuelva la <see cref="Sala"/>
/// y una línea en <see cref="De"/>.
/// Qué salas salen depende de QUIÉN MIRA (no de quién es el salón): lo que uno no puede abrir no sale ni suma en los recuentos.
/// Los invitados solo ven el suyo, sin nada de la familia.
/// </summary>
public class Salon(AppDb db, Briskas briskas, Marcas marcas, Marrones marrones, PuzzleCasa casa, Borron borron, Cuescos cuescos)
{
    /// <param name="Img">dibujo (si no se tiene, sale su silueta); sin él, Emoji</param>
    /// <param name="Pista">cómo se consigue, para los huecos</param>
    /// <param name="Grupo">cajón dentro de la sala (las temporadas de los marrones)</param>
    public record Pieza(string Nombre, string? Frase, string? Img, string Emoji, bool Mia, string Pista, string? Dato = null, int Grupo = 0, bool Estrella = false, string? Audio = null);
    public record Sala(string Id, string Nombre, string Emoji, string Lema, string Url, string Boton, List<Pieza> Piezas, Dictionary<int, string>? Cajones = null)
    {
        public int Tiene => Piezas.Count(p => p.Mia);
    }
    /// <param name="Slug">null: invitado</param>
    public record Dueno(int Id, string Nombre, Rol Rol, string? Slug, string Color, string Cara);

    static int IdDe(ClaimsPrincipal u) => int.Parse(u.FindFirstValue(ClaimTypes.NameIdentifier)!);

    /// <summary>Los salones que puede visitar: los de toda la familia, el suyo el primero; un invitado, solo el suyo.</summary>
    public async Task<List<Dueno>> Visitables(ClaimsPrincipal mira)
    {
        var yo = IdDe(mira);
        var soloYo = mira.EsInvitado();
        var gente = await db.Usuarios.Where(u => soloYo ? u.Id == yo : u.Rol != Rol.Invitado).Select(u => new { u.Id, u.Nombre, u.Rol }).ToListAsync();
        var orden = Marrones.Gente.Select(g => g.Slug).ToList();
        return gente.Select(u => new Dueno(u.Id, u.Nombre, u.Rol, Marrones.SlugDe(u.Rol), Marcas.ColorDe(u.Rol), Marrones.SlugDe(u.Rol) is { } s ? marrones.UrlCara(s) : ""))
            .OrderBy(d => d.Id == yo ? -1 : orden.IndexOf(d.Slug ?? "")).ToList();
    }

    /// <summary>Las salas de alguien tal como las ve quien mira.</summary>
    public async Task<List<Sala>> De(ClaimsPrincipal mira, Dueno d)
    {
        var salas = new List<Sala> { await SalaBriskas(d, await cuescos.Puede(mira)) };
        foreach (var p in MundoBriska.Paises.Where(p => p.Abierto(mira))) salas.Add(await SalaMundo(d, p));
        if (d.Slug != null && await cuescos.Puede(mira)) salas.Add(await SalaCuescos(d));   // secreto hasta que Javi lo abra
        if (await marrones.Puede(mira) && d.Slug != null) salas.Add(await SalaMarrones(mira, d));
        salas.Add(await SalaPuzzles(mira, d));
        if (d.Slug != null) salas.Add(await SalaTiradores(d));
        salas.Add(await SalaBolsillo(d));
        return salas;
    }

    /// <summary>Las Briskas de un país de «Briska por el mundo»: cada una se gana con una prueba de su maestro.</summary>
    async Task<Sala> SalaMundo(Dueno d, MundoBriska.Pais p)
    {
        var mias = await briskas.Desbloqueadas(d.Id);
        var l = p.Briskas.Select(b => new Pieza(b.Nombre, b.Frase, briskas.Imagen(b), p.Emoji, mias.Contains(b.Id), b.Como ?? "")).ToList();
        return new(p.Id, $"Por el mundo · {p.Nombre}", p.Emoji, p.SalaTexto, p.Url, $"Ir a {p.Nombre}", l);
    }

    async Task<Sala> SalaBriskas(Dueno d, bool pedorra)
    {
        var mias = await briskas.Desbloqueadas(d.Id);
        var como = mias.Contains(Briskas.Pedorra) ? (await db.Configs.FindAsync(Briskas.ClavePedorra(d.Id)))?.Valor ?? "" : "";
        Pieza P(Briskas.Briska b0, string pista)
        {
            var b = briskas.De(b0, d.Slug);
            var img = briskas.Imagen(b);
            var mia = b.Fundadora || mias.Contains(b.Id);
            return new(b.Nombre, mia && img == null ? "Javi la está dibujando… 🎨" : b.Frase, img, "🐾", mia, b.Como ?? pista, Estrella: b.Fundadora,
                Dato: b.Id == Briskas.Pedorra && mia ? como.StartsWith("escoba") ? "🧹 Ganada a escobazos" : "🎁 Regalada" : null);
        }
        var l = Briskas.Fundadoras.Concat(Briskas.Todas).Select(b => P(b, "Sale con la cara de Briska en el dado. Cada juego te da una tirada al día si cumples su reto 🎲"))
            .Concat(Briskas.Especiales.Where(b => Briskas.Visible(b, pedorra)).Select(b => P(b, "Es especial: no sale con el dado"))).ToList();
        return new("briskas", "Las Briskas", "🐾", "Todas son Briska. Ella lo niega.", "/Juegos/Records#dado", "Cómo se tira el dado", l);
    }

    static readonly Dictionary<string, string> Dibujos = new()
    {
        ["clasico"] = "💨", ["timido"] = "🫣", ["trompetilla"] = "🎺", ["croqueta"] = "🥖", ["pato"] = "🦆", ["globo"] = "🎈", ["hipo"] = "🐸", ["pregunta"] = "❓",
        ["moto"] = "🛵", ["puerta"] = "🚪", ["zapatilla"] = "👟", ["telegrama"] = "📨", ["tuba"] = "📯", ["abuela"] = "👵", ["portazo"] = "💥", ["jacuzzi"] = "🛁",
        ["metralleta"] = "🥁", ["motosierra"] = "🪚", ["elefante"] = "🐘", ["mosquito"] = "🦟", ["flauta"] = "🪈", ["tunel"] = "🚇", ["terremoto"] = "🌍", ["cohete"] = "🚀",
        ["villancico"] = "🎄", ["eterno"] = "♾️", ["volcan"] = "🌋", ["letal"] = "🤫",
    };

    /// <summary>Se pinta aparte (_SalonCuescos.cshtml, con su CSS y su JS dentro): nada de ella va en ficheros que pueda abrir cualquiera.</summary>
    async Task<Sala> SalaCuescos(Dueno d)
    {
        var suyos = await cuescos.De(d.Id);
        var l = Cuescos.Todos.Select(c => new Pieza(c.Nombre, c.Frase, null, Dibujos.GetValueOrDefault(c.Id, "💨"), suyos.Contains(c.Id), c.Pista ?? "", Audio: c.Audio)).ToList();
        return new("cuescos", "Los cuescos", "💨", "Tócalos. Aporréalos. Échale la culpa a Briska.", "/Juegos/Detras", "Jugar a «¡Elsa, detrás!»", l);
    }

    /// <summary>Solo qué cartas tiene: nada de respuestas, papeles ni charlas. El texto de una carta lo lee quien ya la tiene (como en el álbum).</summary>
    async Task<Sala> SalaMarrones(ClaimsPrincipal mira, Dueno d)
    {
        var suyas = (await marrones.De(d.Id)).Cartas.ToHashSet();
        var yo = IdDe(mira);
        var mias = yo == d.Id ? suyas : (await marrones.De(yo)).Cartas.ToHashSet();
        var explora = Marrones.Explora(mira);
        var l = marrones.C.Cartas.Values.Select(c =>
        {
            var leo = explora || mias.Contains(c.Id);
            var abre = Marrones.AbreTemporada(c.Temporada);
            return new Pieza(leo ? c.Nom : "Carta secreta", leo ? c.Txt : $"La tiene {d.Nombre}. Tú aún no: gánala para saber qué dice.", null, c.Emo, suyas.Contains(c.Id),
                abre > marrones.Hoy ? $"Está en la temporada {c.Temporada}, que se abre el {abre:d 'de' MMMM}" : $"Se gana en la temporada {c.Temporada} de «¿Tú qué harías?»", leo && c.Ej != "" ? c.Ej : null, c.Temporada);
        }).ToList();
        return new("marrones", "Las cartas de «¿Tú qué harías?»", "🃏", "Trucos para que no te la cuelen. Ni en casa.", "/Juegos/Marrones", "Ganar más cartas", l,
            marrones.C.Temporadas.ToDictionary(t => t.Numero, t => $"{t.Emoji} {t.Titulo}"));
    }

    async Task<Sala> SalaPuzzles(ClaimsPrincipal mira, Dueno d)
    {
        var f = await marcas.FichaDe(d.Id);
        var l = new List<Pieza>();
        foreach (var (n, img, nombre, frase) in new[]
        {
            (16, PuzzleModel.Imagenes[1].Src, "El de 16", "Para calentar los dedos. Y para presumir, que también cuenta."),
            (36, PuzzleModel.Imagenes[1].Src, "El de 36", "Aquí ya hay que buscar las esquinas."),
            (64, PuzzleModel.Imagenes[0].Src, "El de 64", "Sesenta y cuatro piezas y ninguna debajo del sofá."),
        })
        {
            var m = f.J.GetValueOrDefault($"puzzle{n}");
            var hecho = m is { F: not null };
            l.Add(new(nombre, frase, img, "🧩", hecho, $"Termina un puzzle rápido de {n} piezas", hecho ? $"Mejor tiempo: {RecordsModel.Valor("seg", m!.M)}" : null));
        }
        var e = await casa.Ver();
        var puso = e.Puestas.Values.Count(x => x == d.Id);
        l.Add(new("El de toda la casa", "Lo terminasteis entre todos. Nadie reconoce haber perdido una pieza.", PuzzleCasa.Imagen, "🏠", e.Fin != null && e.Premiados.Contains(d.Id),
            e.Fin != null ? "Este ya está terminado" : $"Hay que acabarlo entre todos: van {e.Puestas.Count} de {PuzzleCasa.Total} piezas", puso > 0 ? $"Piezas puestas: {puso}" : null));
        // El retrato, solo si quien mira puede entrar en El Borrón y el dueño también
        if (d.Slug != null && await borron.Puede(mira) && (d.Rol is Rol.Admin or Rol.Raquel || await borron.Abierto()))
        {
            var b = await borron.De(d.Id);
            var cara = marrones.UrlCara(d.Slug);
            l.Add(new("El retrato recuperado", "Se lo quitó al Borrón pieza a pieza. Dice que sabía a pintura.", cara == "" ? null : cara, "🖋️", b.Retratos.Count > 0,
                $"Recupera las {Borron.Cols * Borron.Filas} piezas en El Borrón. Van {b.Puestas.Count}"));
        }
        return new("puzzles", "Los puzzles", "🧩", "Enmarcados, para que nadie los desmonte.", "/Juegos/Puzzle", "Hacer un puzzle", l);
    }

    async Task<Sala> SalaTiradores(Dueno d)
    {
        var f = await marcas.FichaDe(d.Id);
        var l = PelotazoModel.Tiradores.Select(t => new Pieza(t.Nombre, $"Su poder: {t.Poder.ToLowerInvariant()}.", PelotazoModel.UrlTirador(marrones, t.Id), "🎯",
            PelotazoModel.TieneTirador(t, f, d.Rol == Rol.Admin), $"Supera la pantalla {t.Superar} de Caos familiar")).ToList();
        return new("tiradores", "Los tiradores", "🎯", "Puntería regular. Entusiasmo, todo.", "/Juegos/Pelotazo", "Jugar a Caos familiar", l);
    }

    async Task<Sala> SalaBolsillo(Dueno d)
    {
        var criadas = BolsilloModel.Criadas((await db.Configs.AsNoTracking().FirstOrDefaultAsync(c => c.Clave == $"bolsillo:{d.Id}"))?.Valor);
        Pieza P(string id, string nombre, string frase, string pista)
        {
            var n = criadas.GetValueOrDefault(id);
            return new(nombre, frase, $"/img/briska/bolsillo/{id}.webp", "🥚", n > 0, pista, n > 1 ? $"Ya van {n}" : null);
        }
        return new("bolsillo", "Briskas de bolsillo", "🥚", "Criadas en casa, del huevo al sofá.", "/Juegos/Bolsillo", "Cuidar de mi Briska",
        [
            P("guia", "La perra guía", "Se graduó con honores y con media croqueta en la boca.", "Cuídala muy bien y edúcala: pocos descuidos y caprichos, los justos"),
            P("modelo", "La Briska modelo", "Posa hasta dormida.", "Cuídala bien, aunque se te escape algún descuido"),
            P("glotona", "La Briska glotona", "Contó las croquetas. Todas. Por dentro.", "Con muchos, muchos premios"),
            P("trasto", "La Briska trasto", "No fue ella. Nunca es ella.", "Sale sola si la descuidas. Tampoco hace falta correr"),
        ]);
    }
}
