using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «Serpiente golosa», la prueba de los reflejos de India (Briska por el mundo): una cobra suelta por el bazar come dulces y
/// crece, pantalla a pantalla, mientras Briska desafina con la flauta. El juego corre en el móvil (js/mundo/serpiente*.js); aquí
/// se guarda lo que lleva cada uno (Config, ver <see cref="MundoBriska.Pais.Clave"/>) y se dan los premios:
/// <see cref="PantallasPrueba"/> pantallas en una partida → prueba superada y Briska Yogui; <see cref="DulcesChai"/> dulces entre
/// todas las partidas → Briska del Chai. El récord (puntos) va a Marcas, como los demás juegos.
/// </summary>
public class SerpienteIndia(ConfigService cfg, MundoBriska mundo, Briskas briskas, Marcas marcas)
{
    public const string Juego = "serpiente";
    public const int PantallasPrueba = 5, DulcesChai = 150;
    /// <summary>Lo mismo que en js/mundo/serpiente-motor.js (AJ.PUNTOS_* y cuota).</summary>
    public const int PuntosLaddu = 10, PuntosJalebi = 30, PuntosPantalla = 50;
    public static int Cuota(int n) => Math.Min(5 + n, 12);

    /// <summary>Lo que lleva: mejor partida (pantallas y puntos), dulces de todas las partidas y partidas jugadas.</summary>
    public class Ficha { public int M { get; set; } public int P { get; set; } public int D { get; set; } public int N { get; set; } }
    public record Premio(string Nombre, string Frase, string? Img);
    public record Resultado(int Puntos, bool Record, int Mejor, int Dulces, bool Superada, List<Premio> Briskas, object? Dado);

    static MundoBriska.Pais Pais => MundoBriska.India;
    static string Clave(int u) => Pais.Clave(Juego, u);

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>
    /// Apunta una partida terminada. Null si no cuadra: los laddus tienen que ser los de las pantallas pasadas más los de la que
    /// estaba a medias; hay como mucho un jalebi por cada cuatro laddus; y nadie come más de dos dulces por segundo.
    /// </summary>
    public async Task<Resultado?> Fin(int u, int pantallas, int laddus, int jalebis, double seg)
    {
        if (double.IsNaN(seg) || seg < 1 || seg > 7200 || pantallas < 0 || pantallas > 300 || laddus < 1 || jalebis < 0) return null;
        var hechas = 0; for (var n = 1; n <= pantallas; n++) hechas += Cuota(n);
        if (laddus < hechas || laddus >= hechas + Cuota(pantallas + 1)) return null;
        if (jalebis > laddus / 4 || laddus + jalebis > 2 + seg * 2) return null;
        var puntos = laddus * PuntosLaddu + jalebis * PuntosJalebi + PuntosPantalla * pantallas * (pantallas + 1) / 2;
        var f = await Leer(u);
        f.N++; f.D += laddus + jalebis; f.M = Math.Max(f.M, pantallas); f.P = Math.Max(f.P, puntos);
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));

        var nuevas = new List<Premio>();
        async Task Dar(string id)
        {
            if (!await briskas.Desbloquear(u, id)) return;
            var b = Pais.Briska(id);
            nuevas.Add(new(b.Nombre, b.Frase, briskas.Imagen(b)));
            await marcas.Anunciar(u, "briska:" + id, 0);
        }
        var superada = f.M >= PantallasPrueba;
        if (superada) { await mundo.Marcar(u, Pais.Marca("arcade")); await Dar(Pais.Prueba("arcade").Premio!); }
        if (f.D >= DulcesChai) await Dar("chai");
        var (record, mejor, dado) = await marcas.Apuntar(u, Juego, puntos, pantallas >= PantallasPrueba);
        return new(puntos, record, mejor, f.D, superada, nuevas, dado);
    }
}
