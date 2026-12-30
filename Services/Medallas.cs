using System.Text.Json;

namespace Love.Services;

/// <summary>
/// Las medallas de los juegos de Aroa (sopa de letras y «¿Qué marca es?»): un contador por persona en Config["medallas:{u}"],
/// con todo lo cobrado por (juego, clave) para no cobrar dos veces lo mismo. No son dinero, ni Briskas, ni Puntos Compactos.
/// </summary>
public class MedallasService(ConfigService cfg)
{
    public record Cobro(string Juego, string Clave, int N, string F);
    public class Ficha
    {
        public int Total { get; set; }
        /// <summary>Lo más nuevo primero. No se recorta: es lo que impide cobrar dos veces.</summary>
        public List<Cobro> Cobros { get; set; } = new();
        public bool Cobrado(string juego, string clave) => Cobros.Any(c => c.Juego == juego && c.Clave == clave);
    }

    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    static readonly SemaphoreSlim turno = new(1, 1);

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get($"medallas:{u}");
        try { return v == "" ? new() : JsonSerializer.Deserialize<Ficha>(v, Opc) ?? new(); } catch (JsonException) { return new(); }
    }

    /// <summary>Abona <paramref name="n"/> medallas por (juego, clave). Devuelve lo abonado: 0 si eso ya estaba cobrado.</summary>
    /// <param name="clave">Qué se ha ganado: «nivel-2». Si algo se puede volver a cobrar cada día, la fecha va en la clave.</param>
    public async Task<int> Cobrar(int u, string juego, string clave, int n)
    {
        if (n <= 0) return 0;
        await turno.WaitAsync();
        try
        {
            var f = await Leer(u);
            if (f.Cobrado(juego, clave)) return 0;
            f.Total += n;
            f.Cobros.Insert(0, new Cobro(juego, clave, n, Reloj.Ahora.ToString("yyyy-MM-dd HH:mm")));
            await cfg.Set($"medallas:{u}", JsonSerializer.Serialize(f, Opc));
            return n;
        }
        finally { turno.Release(); }
    }
}
