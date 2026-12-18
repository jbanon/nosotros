using System.Collections.Concurrent;
using System.Security.Claims;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// La colección de cuescos de «¡Elsa, detrás!» (2026-12-14). SECRETO hasta que Javi abra el juego: mientras tanto solo los ve él, y para
/// los demás todo lo de aquí no existe (404). Los de cada uno, en Config["cuescos:{id}"]; abierto o no, en Config["cuescos:abierto"].
/// Los audios están en Seed/cuescos (fuera de wwwroot; fuentes y licencias en LICENCIAS.md).
/// </summary>
public class Cuescos(AppDb db, IWebHostEnvironment env)
{
    /// <param name="Pista">cómo se consigue; null si se tiene desde el principio</param>
    public record Cuesco(string Id, string Nombre, string Frase, string? Pista)
    {
        /// <summary>URL del audio (MP3). Solo responde a quien <see cref="Puede"/>.</summary>
        public string Audio => $"/Juegos/Cuescos?id={Id}&v={Version}";
    }
    /// <summary>Cambiar al tocar los audios, para que el móvil no use los que tenga guardados.</summary>
    const int Version = 2;

    /// <summary>De más fácil a más difícil de conseguir; los que no tienen pista son los de salida.</summary>
    public static readonly Cuesco[] Todos =
    [
        new("clasico", "El de toda la vida", "Sin florituras. Como los hacía el abuelo.", null),
        new("timido", "El tímido", "Pidió permiso antes de salir. Nadie contestó.", null),
        new("trompetilla", "La trompetilla", "Alegre, aguda y con ganas de fiesta.", null),
        new("croqueta", "El crujiente", "Por fuera, dorado. Por dentro, mejor no preguntar.", "Juega tu primera partida"),
        new("pato", "El pato", "Cuac. No mires debajo del sofá, no hay ningún pato.", "Cuela tu primer cuesco"),
        new("globo", "El globo", "Se ha soltado y ya nadie sabe adónde va.", "Cuela 3 en una partida"),
        new("hipo", "El del hipo", "Viene de tres en tres y pilla desprevenido a su dueño.", "Que se te escape uno"),
        new("pregunta", "El preguntón", "Termina hacia arriba, como si esperase respuesta.", "Haz un amago"),
        new("moto", "La moto que no arranca", "Una, dos, tres… ¡y a la cuarta, a la calle!", "Juega 3 partidas"),
        new("puerta", "La puerta vieja", "Pide aceite desde 1984.", "Aguanta apretando casi hasta el límite y cuélalo"),
        new("zapatilla", "La zapatilla mojada", "Chof. Chof. Vuelve a casa, anda.", "Llévate 3 escobazos"),
        new("telegrama", "El telegrama", "Tres cortos, tres largos, tres cortos. Pide ayuda, y con razón.", "Haz un cuesco sincronizado"),
        new("tuba", "La tuba", "Primera silla de la orquesta. Las de al lado se han cambiado.", "Cuela 10 en total"),
        new("abuela", "El de la abuela", "Finito, con dos pausas y un «uy, perdón» que no se cree nadie.", "Cuela uno sin que Elsa te haya dado en toda la ronda"),
        new("portazo", "El portazo", "Breve. Definitivo. Se acabó la conversación.", "Cuela uno con un toque rapidísimo"),
        new("jacuzzi", "El jacuzzi", "Relajante para uno. Solo para uno.", "Haz 2 sincronizados en una partida"),
        new("metralleta", "La metralleta", "Diecisiete en segundo y medio. Alguien los ha contado.", "Cuela 5 en una partida"),
        new("motosierra", "La motosierra", "En el bosque ya no queda nadie.", "Haz que Elsa pegue a uno de tus amagos"),
        new("elefante", "El elefante", "Ha levantado la trompa. Creemos que era la trompa.", "Gana una partida con los de alrededor"),
        new("mosquito", "El mosquito", "Solo lo oyes tú, a las tres de la mañana.", "Que Elsa pegue a 3 amagos tuyos en total"),
        new("flauta", "El flautista", "Años de conservatorio para esto.", "Haz 5 sincronizados en total"),
        new("tunel", "El del túnel", "Entró hace un rato. Todavía se le oye.", "Juega 6 partidas"),
        new("terremoto", "El terremoto", "Los vasos del armario ya lo sabían.", "Cuela 3 cargados casi al límite en una partida"),
        new("cohete", "El cohete", "Cinco, cuatro, tres… Houston, tenéis un problema.", "Cuela 25 en total"),
        new("villancico", "El villancico", "Navidad, Navidad, dulce Navidad.", "Queda el mejor de los de alrededor"),
        new("eterno", "El que no se acaba", "Parecía que sí. Pues no.", "Juega 10 partidas"),
        new("volcan", "El volcán", "Llevaba dormido desde la fabada.", "Consigue otros 20"),
        new("letal", "Silencioso pero letal", "No lo has oído. Ya es tarde.", "Consigue otros 23"),
    ];
    public static readonly string[] DeSalida = [.. Todos.Where(c => c.Pista == null).Select(c => c.Id)];
    public static bool Existe(string? id) => id != null && Todos.Any(c => c.Id == id);

    const string ClaveAbierto = "cuescos:abierto";
    static string Clave(int u) => $"cuescos:{u}";
    static bool? abierto;   // en memoria: se pregunta en muchas páginas
    /// <summary>Lo que se sabe ya en memoria (sin ir a la base): para lo que no puede esperar, como contar Briskas.</summary>
    public static bool AbiertoYa => abierto == true;
    static readonly ConcurrentDictionary<int, SemaphoreSlim> turnos = new();

    /// <summary>Los que tiene alguien (los de salida, siempre).</summary>
    public async Task<HashSet<string>> De(int usuario) =>
        [.. DeSalida, .. ((await db.Configs.AsNoTracking().FirstOrDefaultAsync(c => c.Clave == Clave(usuario)))?.Valor ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries).Where(id => Todos.Any(c => c.Id == id))];

    /// <summary>Se lo da. True si no lo tenía.</summary>
    public async Task<bool> Desbloquear(int usuario, string id)
    {
        if (Todos.All(c => c.Id != id)) return false;
        var turno = turnos.GetOrAdd(usuario, _ => new(1, 1));
        await turno.WaitAsync();
        try
        {
            var ya = await De(usuario);
            if (!ya.Add(id)) return false;
            var valor = string.Join(",", Todos.Where(c => c.Pista != null && ya.Contains(c.Id)).Select(c => c.Id));
            var c = await db.Configs.FirstOrDefaultAsync(x => x.Clave == Clave(usuario));
            if (c == null) db.Configs.Add(new Config { Clave = Clave(usuario), Valor = valor }); else c.Valor = valor;
            await db.SaveChangesAsync();
            return true;
        }
        finally { turno.Release(); }
    }

    /// <summary>¿Ha abierto Javi el juego?</summary>
    public async Task<bool> Abierto() =>
        abierto ??= (await db.Configs.AsNoTracking().FirstOrDefaultAsync(c => c.Clave == ClaveAbierto))?.Valor == "1";

    public async Task Abrir(bool si)
    {
        var c = await db.Configs.FirstOrDefaultAsync(x => x.Clave == ClaveAbierto);
        if (c == null) db.Configs.Add(new Config { Clave = ClaveAbierto, Valor = si ? "1" : "0" }); else c.Valor = si ? "1" : "0";
        await db.SaveChangesAsync();
        abierto = si;
    }

    /// <summary>¿Puede saber que esto existe? Javi, siempre; la familia, cuando esté abierto; invitados, nunca.</summary>
    public async Task<bool> Puede(ClaimsPrincipal u) =>
        u.Identity?.IsAuthenticated == true && (u.EsAdmin() || !u.EsInvitado() && await Abierto());

    public const string FraseInicial = "Un regalo silencioso… pero letal.", ClaveFrase = "cuescos:frase", ClaveRegalo = "cuescos:regalo";
    /// <summary>La frase del paquete si quien mira es Elsa, el juego está abierto y aún no lo ha abierto; si no, null.</summary>
    public async Task<string?> PaquetePara(ClaimsPrincipal u)
    {
        if (!u.IsInRole(nameof(Rol.Elsa)) || !await Abierto()) return null;
        var c = await db.Configs.AsNoTracking().Where(x => x.Clave == ClaveFrase || x.Clave == ClaveRegalo).ToDictionaryAsync(x => x.Clave, x => x.Valor);
        return c.GetValueOrDefault(ClaveRegalo, "") != "" ? null : c.GetValueOrDefault(ClaveFrase, FraseInicial);
    }

    /// <summary>Historial de cada uno, de más a menos cuescos colados en una partida (para Récords).</summary>
    public async Task<List<(int U, Detras.Historial H)>> Records() =>
        (await db.Configs.AsNoTracking().Where(c => c.Clave.StartsWith("cuescos:historial:")).ToListAsync())
            .Select(c => (int.TryParse(c.Clave.Split(':')[^1], out var u) ? u : 0, Detras.LeerHistorial(c.Valor))).OrderByDescending(x => x.Item2.MejorColados + x.Item2.MejorEscobazos).ToList();

    // ---------- Grabación o sintetizador (Javier, 2026-12-17) ----------
    /// <summary>Cómo suena cada uno: «v» la grabación, «n» el sintetizador (Seed/detras/pedos.js), «m» los dos a la vez, «r» el pedo real
    /// (Seed/cuescos/r-{id}.mp3, solo los que lo tienen; Javier, 2026-12-17). Por defecto, «r» si lo hay y si no «n».</summary>
    public const string ClaveSonido = "cuescos:sonido";
    public async Task<Dictionary<string, string>> Sonidos()
    {
        var v = (await db.Configs.AsNoTracking().FirstOrDefaultAsync(c => c.Clave == ClaveSonido))?.Valor;
        Dictionary<string, string> d;
        try { d = string.IsNullOrEmpty(v) ? [] : System.Text.Json.JsonSerializer.Deserialize<Dictionary<string, string>>(v) ?? []; } catch (System.Text.Json.JsonException) { d = []; }
        var r = Reales();
        return Todos.ToDictionary(c => c.Id, c => d.GetValueOrDefault(c.Id) is "v" or "m" or "n" || d.GetValueOrDefault(c.Id) == "r" && r.Contains(c.Id) ? d[c.Id] : r.Contains(c.Id) ? "r" : "n");
    }
    public async Task Sonido(string id, string modo)
    {
        if (Todos.All(c => c.Id != id) || modo is not ("v" or "n" or "m" or "r") || modo == "r" && !Reales().Contains(id)) return;
        var d = await Sonidos(); d[id] = modo;
        var c = await db.Configs.FirstOrDefaultAsync(x => x.Clave == ClaveSonido); var j = System.Text.Json.JsonSerializer.Serialize(d);
        if (c == null) db.Configs.Add(new Config { Clave = ClaveSonido, Valor = j }); else c.Valor = j;
        await db.SaveChangesAsync();
    }

    /// <summary>Los cuescos que tienen pedo real (Seed/cuescos/r-{id}.mp3).</summary>
    public HashSet<string> Reales() => Todos.Where(c => File.Exists(Path.Combine(env.ContentRootPath, "Seed", "cuescos", $"r-{c.Id}.mp3"))).Select(c => c.Id).ToHashSet();

    /// <summary>Fichero del audio de un cuesco (o de «_tripa», el retortijón), o null. Con «vieja» se da siempre la grabación y con «real», el
    /// pedo real; si no, la versión elegida (las del sintetizador están ya pasadas a MP3 en Seed/cuescos/n-{id}.mp3, para el Salón).</summary>
    public async Task<string?> Fichero(string? id, bool vieja = false, bool real = false)
    {
        if (id != "_tripa" && Todos.All(c => c.Id != id)) return null;
        var dir = Path.Combine(env.ContentRootPath, "Seed", "cuescos");
        string? Si(string n) => File.Exists(Path.Combine(dir, n)) ? Path.Combine(dir, n) : null;
        if (id == "_tripa" || vieja) return Si(id + ".mp3");
        if (real) return Si($"r-{id}.mp3");
        return (await Sonidos())[id!] switch { "n" => Si($"n-{id}.mp3"), "r" => Si($"r-{id}.mp3"), _ => null } ?? Si(id + ".mp3");
    }
}
