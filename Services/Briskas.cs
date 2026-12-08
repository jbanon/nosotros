using Love.Data;
using Love.Models;

namespace Love.Services;

/// <summary>
/// Salón de la BriskaFama: colección fija de Briskas con el cuerpo de otra cosa, premios de la Aventura de Bloques.
/// Al completar la aventura se tira un dado (en el servidor): solo con un 6 se desbloquea la siguiente de la colección
/// (por persona, en Config["briskas:{id}"]). La imagen es wwwroot/img/briska/premios/{Id}.webp o .png (las primeras las dibujó Claude, ver tools/briskas);
/// mientras no exista se enseña una silueta. Se pueden añadir más al final de la lista.
/// </summary>
public class Briskas(AppDb db, IWebHostEnvironment env)
{
    /// <param name="Fundadora">Ya está en el salón para todos desde el principio (sus imágenes son las de los juegos).</param>
    public record Briska(string Id, string Nombre, string Frase, bool Fundadora = false, string? Img = null);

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
    ];

    /// <summary>Las que no salen con el dado: se ganan con algo concreto (la socorrista, terminando un puzzle).</summary>
    public static readonly Briska[] Especiales =
    [
        new("socorrista", "Briska Socorrista", "Vigila la piscina con el flotador al hombro… y el bocadillo de quien se baña. Se gana terminando un puzzle 🧩", false, "/img/briska/premios/socorrista.webp"),
    ];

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

    public const int CaraPremio = 6;
    /// <summary>Hasta tres Briskas nuevas al día, cada una más difícil.</summary>
    public const int MaxAlDia = 3;

    public record Prueba(string Id, bool Ok);

    /// <summary>
    /// La escalera de Briska: la 1ª Briska del día sale con un 6 (1 de 6). Para la 2ª, además, Briska no se tiene que
    /// comer el dado (1 de 12). Para la 3ª, además, no puede llamar el cartero, que Briska sale a ladrar y la nueva se
    /// escapa (1 de 24). Las pruebas se hacen en orden y en cuanto una falla ya no se sigue.
    /// Si ya las tiene todas, no se tira.
    /// </summary>
    public async Task<(int Dado, Briska? B, bool Nueva, bool Todas, List<Prueba> Pruebas)> TirarDado(int usuario, int nivel = 0)
    {
        var ya = await Desbloqueadas(usuario);
        var pruebas = new List<Prueba>();
        var sig = Todas.FirstOrDefault(b => !ya.Contains(b.Id));
        if (sig == null) return (0, null, false, true, pruebas);
        var dado = Random.Shared.Next(1, 7);
        if (dado != CaraPremio) return (dado, null, false, false, pruebas);
        foreach (var id in new[] { "mordisco", "cartero" }.Take(Math.Clamp(nivel, 0, 2)))
        {
            var ok = Random.Shared.Next(2) == 0;
            pruebas.Add(new(id, ok));
            if (!ok) return (dado, null, false, false, pruebas);
        }
        ya.Add(sig.Id);
        var c = await db.Configs.FindAsync(Clave(usuario));
        if (c == null) db.Configs.Add(new Config { Clave = Clave(usuario), Valor = string.Join(",", ya) }); else c.Valor = string.Join(",", ya);
        await db.SaveChangesAsync();
        return (dado, sig, true, false, pruebas);
    }
}
