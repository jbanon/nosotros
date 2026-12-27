using System.Collections.Concurrent;

namespace Love.Services;

/// <summary>
/// Regalo de domingo (2026-12-06): Bripulgosa entra en el salón de todos (es «fundadora», ver <see cref="Briskas"/>)
/// y a cada uno le sale una vez el aviso del regalo al entrar en la app (durante dos semanas). Se apunta en
/// Config["regalo:bripulgosa:{id}"]; los ya vistos se recuerdan en memoria para no ir a la base en cada página.
/// </summary>
public class Regalos(ConfigService cfg, Briskas briskas, Marcas marcas, Cuescos cuescos)
{
    // ---------- Briskas de regalo para toda la casa ----------
    /// <summary>
    /// Un regalo: una Briska especial (de <see cref="Briskas.Especiales"/>) para cada uno de la familia. Sale un aviso al entrar,
    /// se abre y se desbloquea en el servidor, sin gastar tirada ni límite del día. Para añadir otro: la Briska en Especiales y
    /// una línea aquí (con su imagen). Config["regalo:{Id}:{usuario}"] = fecha al abrirlo, o «luego:{día}» si lo cierra sin abrir.
    /// </summary>
    public record Regalo(string Id, DateOnly Desde, DateOnly Hasta, string Briska, string Cinta, string Titulo, string Texto, string Noticia);
    public static readonly Regalo[] Lista =
    [
        new("noel", new(2026, 12, 14), new(2027, 1, 6), "noel", "🎁 Para toda la casa", "Han dejado un paquete con tu nombre",
            "Huele a croqueta. Alguien lo ha abierto un poquito por una esquina, y Briska mira para otro lado.",
            "¡Regalo para toda la casa! Cada uno tiene su Briska Noel"),
        // BriskaPedorra (Javier, 2026-12-18): el día después de la primera partida de Elsa en «¡Elsa, detrás!», para quien aún no la tenga.
        // «Desde» de verdad sale de Config[ClavePrimeraElsa] (ver DesdeDe); el de aquí no se usa.
        new(Briskas.Pedorra, DateOnly.MaxValue, new(2027, 1, 6), Briskas.Pedorra, "🎁 Para toda la casa", "Ha llegado un paquete… sospechoso",
            "Huele raro. Muy raro. Dentro hay una Briska con aureola que jura que ella no ha sido.",
            "¡Regalo para toda la casa! La BriskaPedorra"),
    ];
    /// <summary>Día (Madrid) de la primera partida de Elsa con la escoba: «yyyy-MM-dd». Lo apunta <see cref="Detras"/>.</summary>
    public const string ClavePrimeraElsa = "cuescos:primera-elsa";
    static string? primeraElsa;   // en memoria; "" = aún no ha jugado
    public static void PrimeraElsa(DateOnly d) => primeraElsa = d.ToString("yyyy-MM-dd");
    async Task<DateOnly> DesdeDe(Regalo r)
    {
        if (r.Id != Briskas.Pedorra) return r.Desde;
        if (!await cuescos.Abierto()) return DateOnly.MaxValue;
        primeraElsa ??= await cfg.Get(ClavePrimeraElsa);
        return DateOnly.TryParse(primeraElsa, out var d) ? d.AddDays(1) : DateOnly.MaxValue;
    }
    public static bool EsDeRegalo(string briska) => Lista.Any(r => r.Briska == briska);

    static readonly ConcurrentDictionary<(string, int), bool> hechos = new();
    static readonly SemaphoreSlim turno = new(1, 1);
    static string Clave(Regalo r, int u) => $"regalo:{r.Id}:{u}";
    async Task<bool> Vigente(Regalo r) => Reloj.Hoy >= await DesdeDe(r) && Reloj.Hoy <= r.Hasta;

    /// <summary>El primer regalo que le falta por abrir (si hoy no ha dicho ya «Luego»), o null.</summary>
    public async Task<Regalo?> PorAbrir(int u)
    {
        foreach (var r in Lista)
        {
            if (hechos.ContainsKey((r.Id, u)) || !await Vigente(r)) continue;
            if (r.Id == Briskas.Pedorra && (await briskas.Desbloqueadas(u)).Contains(r.Briska)) { hechos[(r.Id, u)] = true; continue; }   // ya la ganó con la escoba
            var v = await cfg.Get(Clave(r, u));
            if (v == "") return r;
            if (!v.StartsWith("luego:")) { hechos[(r.Id, u)] = true; continue; }
            if (v != $"luego:{Reloj.Hoy:yyyy-MM-dd}") return r;
        }
        return null;
    }

    /// <summary>Lo ha cerrado sin abrir: vuelve a salir otro día.</summary>
    public async Task Luego(string id, int u)
    {
        await turno.WaitAsync();
        try
        {
            if (Lista.FirstOrDefault(x => x.Id == id) is not { } r) return;
            var v = await cfg.Get(Clave(r, u));
            if (v == "" || v.StartsWith("luego:")) await cfg.Set(Clave(r, u), $"luego:{Reloj.Hoy:yyyy-MM-dd}");
        }
        finally { turno.Release(); }
    }

    /// <summary>Lo abre: la Briska es suya (abrirlo dos veces da lo mismo). La noticia sale una vez para toda la casa.</summary>
    public async Task<Briskas.Briska?> Abrir(string id, int u)
    {
        await turno.WaitAsync();
        try
        {
            if (Lista.FirstOrDefault(x => x.Id == id) is not { } r) return null;
            var ya = await briskas.Desbloqueadas(u);
            if (!await Vigente(r) && !ya.Contains(r.Briska)) return null;
            if (await briskas.Desbloquear(u, r.Briska) && r.Id == Briskas.Pedorra) await cfg.Set(Briskas.ClavePedorra(u), $"regalo;{Reloj.Hoy:yyyy-MM-dd}");
            var v = await cfg.Get(Clave(r, u));
            if (v == "" || v.StartsWith("luego:")) await cfg.Set(Clave(r, u), Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"));
            hechos[(r.Id, u)] = true;
            if (r.Id != Briskas.Pedorra && await cfg.Get($"regalo:{r.Id}:noticia") == "")   // la de la Pedorra no: los invitados ven las noticias
            {
                await cfg.Set($"regalo:{r.Id}:noticia", Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"));
                await marcas.Anunciar(u, "briska:" + r.Briska, 0);
            }
            return Briskas.Especiales.First(b => b.Id == r.Briska);
        }
        finally { turno.Release(); }
    }

    /// <summary>Los avisos de regalo no salen encima de un juego, del calendario ni de una lectura: solo en las páginas de entrar.</summary>
    public static bool PaginaConAvisos(string ruta) =>
        !ruta.StartsWith("/Adviento", StringComparison.OrdinalIgnoreCase)
        && (!ruta.StartsWith("/Juegos/", StringComparison.OrdinalIgnoreCase) || ruta.TrimEnd('/').Equals("/Juegos", StringComparison.OrdinalIgnoreCase)
            || ruta.StartsWith("/Juegos/Records", StringComparison.OrdinalIgnoreCase));

    // ---------- Bripulgosa (regalo de domingo, 2026-12-06) ----------
    public static readonly DateOnly Desde = new(2026, 12, 6), Hasta = new(2026, 12, 20);
    static readonly ConcurrentDictionary<int, bool> vistos = new();
    static string Clave(int u) => $"regalo:bripulgosa:{u}";

    public async Task<bool> Pendiente(int u)
    {
        var hoy = Reloj.Hoy;
        if (hoy < Desde || hoy > Hasta || vistos.ContainsKey(u)) return false;
        if (await cfg.Get(Clave(u)) != "") { vistos[u] = true; return false; }
        return true;
    }

    public async Task Visto(int u)
    {
        if (vistos.ContainsKey(u)) return;
        await cfg.Set(Clave(u), Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"));
        vistos[u] = true;
    }

    // ---------- Tiradas de regalo para Raquel (Javier, 2026-12-10) ----------
    // «Ha tirado el dado un montón de veces y ni una vez ha ganado»: 5 tiradas extra, por guapa y por ser el amor de la familia.
    // Trucadas: sale 3 veces la cara de Briska (3 Briskas nuevas). En Config["regalo:tiradas:{id}"] = «usadas;id1,id2» (sin clave = sin abrir).

    /// <summary>Lo que sale en cada tirada, en orden.</summary>
    public static readonly string[] DadosRaquel = ["caca", "briska", "calcetin", "briska", "briska"];
    static readonly ConcurrentDictionary<int, bool> abiertos = new();
    static string ClaveTiradas(int u) => $"regalo:tiradas:{u}";

    public record Tiradas(int Usadas, List<string> Ganadas);

    /// <summary>Null si aún no ha abierto el regalo.</summary>
    public async Task<Tiradas?> TiradasDe(int u)
    {
        var v = await cfg.Get(ClaveTiradas(u));
        if (v == "") return null;
        var p = v.Split(';');
        return new(int.TryParse(p[0], out var n) ? n : 0, p.Length > 1 ? p[1].Split(',', StringSplitOptions.RemoveEmptyEntries).ToList() : []);
    }

    public Task GuardarTiradas(int u, Tiradas t)
    {
        abiertos[u] = true;
        return cfg.Set(ClaveTiradas(u), $"{t.Usadas};{string.Join(",", t.Ganadas)}");
    }

    /// <summary>Raquel aún no ha abierto el regalo (para enseñarle el aviso al entrar).</summary>
    public async Task<bool> TiradasPendientes(int u)
    {
        if (abiertos.ContainsKey(u)) return false;
        if (await TiradasDe(u) != null) { abiertos[u] = true; return false; }
        return true;
    }
}
