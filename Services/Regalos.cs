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
}
