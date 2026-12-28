using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Cruza, Briska», la prueba de los reflejos de Japón (Briska por el mundo): carriles sin fin (calles de Shibuya, vías del tren
/// bala, río de carpas, mercado de pescado) que Briska cruza salto a salto, con una ola que viene por detrás. El juego corre en el
/// móvil (js/mundo/cruza*.js); aquí se guarda lo que lleva cada uno (Config, ver <see cref="MundoBriska.Pais.Clave"/>) y se dan
/// los premios: <see cref="FilasPrueba"/> filas en una partida → prueba superada y Briska Karateka; <see cref="CroquetasSumo"/>
/// croquetas entre todas las partidas → Briska Sumo. El récord (puntos) va a Marcas, como los demás juegos.
/// </summary>
public class CruzaJapon(ConfigService cfg, MundoBriska mundo, Briskas briskas, Marcas marcas)
{
    public const string Juego = "cruza";
    public const int FilasPrueba = 40, CroquetasSumo = 40;
    /// <summary>Lo mismo que en js/mundo/cruza-motor.js (AJ.PUNTOS_FILA y AJ.PUNTOS_CROQUETA).</summary>
    public const int PuntosFila = 10, PuntosCroqueta = 25;

    /// <summary>Lo que lleva: mejor partida (filas y puntos), croquetas de todas las partidas y partidas jugadas.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int C { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, int Croquetas, bool Superada, List<Premio> Briskas, object? Dado);

    static MundoBriska.Pais Pais => MundoBriska.Japon;
    static string Clave(int u) => Pais.Clave(Juego, u);

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una partida terminada. Null si no cuadra: más filas de las que da tiempo a saltar (un salto dura 0,12 s) o más
    /// croquetas que filas (hay como mucho una por fila).
    /// </summary>
    public async Task<Resultado?> Fin(int u, int filas, int croquetas, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 3600 || filas < 1 || filas > 5000 || croquetas < 0 || croquetas > filas) return null;
        if (filas > 2 + seg * 8.4) return null;
        var puntos = filas * PuntosFila + croquetas * PuntosCroqueta;
        var f = await Leer(u);
        f.N++; f.C += croquetas; f.M = Math.Max(f.M, filas); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));

        var nuevas = new List<Premio>();
        async Task Dar(string id)
        {
            if (!await briskas.Desbloquear(u, id)) return;
            var b = Pais.Briska(id);
            nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
            await marcas.Anunciar(u, "briska:" + id, 0);
        }
        var superada = f.M >= FilasPrueba;
        if (superada) { await mundo.Marcar(u, Pais.Marca("arcade")); await Dar(Pais.Prueba("arcade").Premio!); }
        if (f.C >= CroquetasSumo) await Dar("sumo");
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, filas >= FilasPrueba);
        return new(puntos, record, mejor, f.C, superada, nuevas, dado);
    }
}
