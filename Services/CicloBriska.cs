using System.Text.Json.Nodes;

namespace Love.Services;

/// <summary>
/// Calendario de la Briska de bolsillo (Javier, 2026-12-14): nace el lunes a las 17:00 y se despide el domingo a las 19:00,
/// hora de Madrid. Todo en milisegundos Unix: el móvil solo compara números, no mira ni su reloj ni su zona.
/// </summary>
public static class CicloBriska
{
    /// <summary>Versión del estado (y del JS) del ciclo semanal. La 1 es la de las Briskas de 11 días.</summary>
    public const int Version = 2;
    /// <summary>Lunes de la hornada 1. La 2 es la del 14 de diciembre de 2026.</summary>
    static readonly DateOnly Lunes1 = new(2026, 12, 7);
    static readonly TimeZoneInfo Tz = TimeZoneInfo.FindSystemTimeZoneById("Europe/Madrid");

    /// <param name="N">hornada</param>
    /// <param name="Nace">lunes a las 17:00</param>
    /// <param name="Dias">martes, miércoles, jueves, viernes, sábado y domingo a las 8:00</param>
    /// <param name="Tope">jueves a las 0:00: desde ahí ya no nace ninguna hasta el lunes siguiente</param>
    /// <param name="Fin">domingo a las 19:00</param>
    public record Semana(int N, long Nace, long[] Dias, long Tope, long Fin);

    static long Ms(DateTime local) => new DateTimeOffset(local, Tz.GetUtcOffset(local)).ToUnixTimeMilliseconds();

    static Semana De(DateOnly lunes)
    {
        long En(int dia, int hora) => Ms(lunes.AddDays(dia).ToDateTime(new TimeOnly(hora, 0)));
        return new((lunes.DayNumber - Lunes1.DayNumber) / 7 + 1, En(0, 17), [.. Enumerable.Range(1, 6).Select(d => En(d, 8))], En(3, 0), En(6, 19));
    }

    public static DateTime Madrid(long ms) => TimeZoneInfo.ConvertTimeFromUtc(DateTimeOffset.FromUnixTimeMilliseconds(ms).UtcDateTime, Tz);

    /// <summary>La semana (lunes a domingo, hora de Madrid) en la que cae un instante.</summary>
    public static Semana En(long ms) => De(Reloj.Lunes(DateOnly.FromDateTime(Madrid(ms))));

    /// <summary>Hasta cuándo viven, como mucho, las Briskas de 11 días que quedaban al cambiar: domingo 20 a las 19:00.</summary>
    public static readonly Semana Estreno = De(Lunes1.AddDays(7));

    /// <summary>Lo que necesita el móvil: la hora, esta semana y las siguientes, y los cambios de hora oficial (desde, diferencia con UTC).</summary>
    public static object ParaMovil(long ahora)
    {
        var lunes = Reloj.Lunes(DateOnly.FromDateTime(Madrid(ahora)));
        var husos = new List<long[]>();
        for (var y = lunes.Year - 1; y <= lunes.Year + 1; y++)
            foreach (var mes in new[] { 3, 10 })
            {
                var d = new DateTime(y, mes, 31, 1, 0, 0, DateTimeKind.Utc);
                d = d.AddDays(-(int)d.DayOfWeek);   // último domingo, 1:00 UTC
                husos.Add([new DateTimeOffset(d).ToUnixTimeMilliseconds(), (long)Tz.GetUtcOffset(d).TotalMilliseconds]);
            }
        return new
        {
            ahora, husos, estreno = Movil(Estreno),
            semanas = Enumerable.Range(0, 9).Select(i => Movil(De(lunes.AddDays(7 * i)))),
        };
    }
    static object Movil(Semana s) => new { n = s.N, nace = s.Nace, dias = s.Dias, tope = s.Tope, fin = s.Fin };

    /// <summary>Para la tarjeta de Juegos: «nacer», «despide», «llama» o null.</summary>
    public static string? Aviso(JsonNode? e, long ahora)
    {
        if (e == null) return null;
        var fase = (string?)e["fase"];
        var nueva = ((int?)e["v"] ?? 1) >= Version;
        if (fase is "huevo" or "fin")
        {
            var s = En(ahora);
            if (ahora < s.Nace || ahora >= s.Tope) return null;
            if (fase == "huevo" && nueva && ((long?)e["nace"] ?? 0) > ahora) return null;
            // una de las de antes que se despidió ya empezada la semana del estreno: su huevo es para el lunes siguiente
            if (fase == "fin" && !nueva && s.N == Estreno.N && (string?)e["fin"]?["m"] != "abuela" && ((long?)e["fin"]?["t"] ?? 0) >= Estreno.Nace) return null;
            return "nacer";
        }
        var fin = nueva ? (long?)e["cal"]?["fin"] ?? 0 : Math.Min(((long?)e["nace"] ?? 0) + 11 * 86_400_000L, Estreno.Fin);
        if (fin > 0 && ahora >= fin) return "despide";
        var prox = (long?)e["prox"] ?? 0;
        return prox > 0 && prox <= ahora ? "llama" : null;
    }

    /// <summary>
    /// Un móvil con el JS de antes (abierto desde antes del cambio) solo puede seguir cuidando a la misma Briska de 11 días
    /// que ya estaba viva; ni abrir huevos con las reglas viejas ni pisar una de las nuevas.
    /// </summary>
    public static bool ViejoPuedeGuardar(JsonNode? guardado, JsonNode? nuevo)
    {
        static bool Viva(JsonNode? e) => (string?)e?["fase"] is not (null or "huevo" or "fin");
        return Viva(guardado) && ((int?)guardado!["v"] ?? 1) < Version && ((int?)nuevo?["v"] ?? 1) < Version
            && (string?)nuevo?["fase"] is not (null or "huevo")
            && ((int?)guardado["gen"] ?? 1) == ((int?)nuevo!["gen"] ?? 1);
    }

    /// <summary>Lo que ve ese móvil si no puede guardar: un huevo tranquilo, hasta que se recargue la página.</summary>
    public static object HuevoDeEspera(JsonNode? guardado, long ahora) => new
    {
        v = 1, gen = (int?)guardado?["gen"] ?? 1, hist = guardado?["hist"]?.DeepClone() ?? new JsonArray(),
        fase = "huevo", creado = ahora, t = ahora, nace = ahora + 30 * 86_400_000L, seed = 1, calor = ahora,
    };
}
