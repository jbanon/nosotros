using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Rally a lo loco», el juego de la parada de Italia (encargo de Javier): campeonato de siete circuitos con dinero y taller.
/// Las reglas de la carrera están en js/mundo/rally-motor.js (tools/mundo/rally-sim.js); aquí se guarda lo que lleva cada
/// cual (tabla Config, sin migraciones). La carrera la cuenta el móvil: es un juego de casa y solo se acotan las cifras.
/// Prueba de los reflejos de Italia: ganar una carrera, o acabar tres en el puesto que sea (nadie se queda fuera).
/// </summary>
public class RallyItalia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "rally";
    public const int Circuitos = 7, Niveles = 3, CarrerasPrueba = 3;
    public static readonly int[] Precios = [400, 900, 1600], Premios = [500, 300, 180, 100];   // los mismos que en rally-motor.js
    public static readonly string[] Piezas = ["motor", "ruedas", "blindaje", "armas"];
    static MundoBriska.Pais Pais => MundoBriska.Italia;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    public class Ficha
    {
        public int Dinero { get; set; }
        public Dictionary<string, int> Mejoras { get; set; } = [];
        /// <summary>Mejor puesto en cada circuito acabado (por número).</summary>
        public Dictionary<int, int> Mejor { get; set; } = [];
        public int Carreras { get; set; }
        public int Victorias { get; set; }
    }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(Ficha Ficha, int Ganado, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"rally:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }
    Task Guarda(int u, Ficha f) => cfg.Set(Clave(u), JsonSerializer.Serialize(f));

    /// <summary>Apunta una carrera acabada. Null si el circuito aún no toca o las cifras no cuadran.</summary>
    public async Task<Resultado?> Fin(int u, int circuito, int puesto, int recogido)
    {
        if (circuito < 0 || circuito >= Circuitos || puesto is < 1 or > 4) return null;
        var f = await Leer(u);
        if (circuito > 0 && !f.Mejor.ContainsKey(circuito - 1)) return null;   // se abren de uno en uno
        var ganado = Premios[puesto - 1] + Math.Clamp(recogido, 0, 1500);
        f.Dinero = Math.Min(f.Dinero + ganado, 999_999);
        f.Mejor[circuito] = Math.Min(puesto, f.Mejor.GetValueOrDefault(circuito, 4));
        f.Carreras++; if (puesto == 1) f.Victorias++;
        await Guarda(u, f);
        var prueba = f.Victorias > 0 || f.Carreras >= CarrerasPrueba;
        var nuevas = new List<Premio>();
        if (prueba)
        {
            await mundo.Marcar(u, Pais.Marca("arcade"));
            var id = Pais.Prueba("arcade").Premio!;
            if (await briskas.Desbloquear(u, id))
            {
                var b = Pais.Briska(id);
                nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
                await marcas.Anunciar(u, "briska:" + id, 0);
            }
        }
        var puntos = f.Mejor.Values.Sum(p => (5 - p) * 100);
        var (_, _, dado) = await marcas.Apuntar(u, Juego, puntos, prueba);
        return new(f, ganado, prueba, nuevas, dado);
    }

    /// <summary>Sube un nivel de una pieza si hay dinero. Null si no se puede.</summary>
    public async Task<Ficha?> Comprar(int u, string pieza)
    {
        if (!Piezas.Contains(pieza)) return null;
        var f = await Leer(u);
        var n = f.Mejoras.GetValueOrDefault(pieza);
        if (n >= Niveles || f.Dinero < Precios[n]) return null;
        f.Dinero -= Precios[n]; f.Mejoras[pieza] = n + 1;
        await Guarda(u, f);
        return f;
    }
}
