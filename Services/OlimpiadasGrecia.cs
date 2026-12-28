using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Las Olimpiadas de Briska», el juego de la parada de Grecia (Briska por el mundo). Corre en el móvil
/// (js/mundo/olimpiadas*.js); aquí se guarda lo que lleva cada uno (Config) y el récord va a Marcas. Hasta que abre su parada
/// solo lo ve el administrador: el destino es sorpresa. Es la prueba del juego de Grecia: se supera con 2.000 puntos en unos juegos o,
/// para que nadie se quede fuera, al acabar cinco juegos; entonces da la marca y la Briska Olímpica.
/// </summary>
public class OlimpiadasGrecia(ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
{
    public const string Juego = "olimpiadas";
    public const int PuntosPrueba = 2000, JuegosPrueba = 5;
    static MundoBriska.Pais Pais => MundoBriska.Grecia;
    public static bool YaAbierto => Pais.YaAbierto;
    public static bool Abierto(ClaimsPrincipal u) => Pais.Abierto(u);

    /// <summary>Lo que lleva: mejor puntuación, medallas de oro, plata y bronce de todas las veces y veces jugadas.</summary>
    public class Ficha { public int P { get; set; } public int O { get; set; } public int A { get; set; } public int B { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, bool Superada, List<Premio> Briskas, object? Dado);

    static string Clave(int u) => $"olimpiadas:{u}";

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta unos juegos completos. Null si no cuadra: tres pruebas no dan más de 3.600 puntos ni tres medallas
    /// de más, ni se hacen en menos de diez segundos.</summary>
    public async Task<Resultado?> Fin(int u, int puntos, int oros, int platas, int bronces, double seg)
    {
        if (double.IsNaN(seg) || seg < 10 || seg > 3600 || puntos < 1 || puntos > 3600) return null;
        if (oros < 0 || platas < 0 || bronces < 0 || oros + platas + bronces > 3) return null;
        var f = await Leer(u);
        f.N++; f.O += oros; f.A += platas; f.B += bronces; f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var prueba = f.P >= PuntosPrueba || f.N >= JuegosPrueba;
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
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, puntos >= PuntosPrueba);
        return new(puntos, record, mejor, prueba, nuevas, dado);
    }
}
