using System.Collections.Concurrent;

namespace Love.Services;

/// <summary>
/// Regalo de domingo (2026-12-06): Bripulgosa entra en el salón de todos (es «fundadora», ver <see cref="Briskas"/>)
/// y a cada uno le sale una vez el aviso del regalo al entrar en la app (durante dos semanas). Se apunta en
/// Config["regalo:bripulgosa:{id}"]; los ya vistos se recuerdan en memoria para no ir a la base en cada página.
/// </summary>
public class Regalos(ConfigService cfg)
{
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
    // «Ha tirado el dado un montón de veces y ni un 6»: 5 tiradas extra, por guapa y por ser el amor de la familia.
    // Trucadas: salen 3 seises (3 Briskas nuevas). En Config["regalo:tiradas:{id}"] = «usadas;id1,id2» (sin clave = sin abrir).

    /// <summary>Lo que sale en cada tirada, en orden.</summary>
    public static readonly int[] DadosRaquel = [3, 6, 5, 6, 6];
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
