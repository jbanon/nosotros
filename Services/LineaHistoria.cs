using System.Text.Json;
using System.Text.RegularExpressions;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// "Línea del tiempo de la historia": cada semana, 6 momentos históricos (Seed/linea-historia.json, imagen de dominio público
/// y un texto con guasa) que se colocan uno a uno en orden; acertar el año (entre 4) da un punto extra.
/// Mismas reglas que la del arte: una partida por semana (Javi y los niños, sin límite).
/// </summary>
public class LineaHistoria(AppDb db, IWebHostEnvironment env, FileStorage files, IHttpClientFactory http, ILogger<LineaHistoria> log)
{
    public const string Clave = "historia";
    public const int Cartas = 6;
    /// <summary>Puntos máximos: 5 colocaciones (el primero va solo) + 6 años.</summary>
    public const int Maximo = Cartas - 1 + Cartas;
    static readonly DateOnly Inicio = new(2026, 11, 23);

    public record Evento(string Titulo, int Anio, string Wiki, string Img, string Texto)
    {
        public string Id => Regex.Replace(Wiki.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
    }
    public record Carta(string Id, string Titulo, int Anio, string Fecha, string Texto, string[] Fechas);

    /// <summary>"1492", "490 a. C."</summary>
    public static string Fecha(int anio) => anio < 0 ? $"{-anio} a. C." : anio.ToString();

    static List<Evento>? catalogo;
    static readonly object cerrojo = new();

    public List<Evento> Catalogo()
    {
        lock (cerrojo)
        {
            if (catalogo != null) return catalogo;
            using var doc = JsonDocument.Parse(File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "linea-historia.json")));
            catalogo = doc.RootElement.GetProperty("eventos").EnumerateArray()
                .Select(o => new Evento(o.GetProperty("titulo").GetString()!, o.GetProperty("anio").GetInt32(), o.GetProperty("wiki").GetString()!,
                                        o.GetProperty("img").GetString()!, o.GetProperty("texto").GetString()!))
                .OrderBy(o => o.Anio).ToList();
            return catalogo;
        }
    }

    /// <summary>Los 6 de la semana, en el orden en que salen, con 4 años a elegir cada uno.</summary>
    public List<Carta> Semana(DateOnly lunes)
    {
        var cat = Catalogo();
        var semana = Math.Max(0, (lunes.DayNumber - Inicio.DayNumber) / 7);
        var baraja = Enumerable.Range(0, cat.Count).OrderBy(i => new Random(1789 * 1000 + i).Next()).ToList();
        var elegidos = new List<Evento>();
        for (int k = 0; elegidos.Count < Cartas && k < cat.Count * 2; k++)
        {
            var o = cat[baraja[(semana * Cartas + k) % cat.Count]];
            if (elegidos.Any(e => Math.Abs(e.Anio - o.Anio) < 4 || e.Id == o.Id)) continue;
            elegidos.Add(o);
        }
        var rnd = new Random(semana * 7919 + 31);
        return elegidos.Select(o => new Carta(o.Id, o.Titulo, o.Anio, Fecha(o.Anio), o.Texto,
            Senuelos(o.Anio, rnd).Append(o.Anio).OrderBy(_ => rnd.Next()).Select(Fecha).ToArray())).ToList();
    }

    /// <summary>
    /// Tres años falsos creíbles: más lejos cuanto más antiguo es (unos años en el s. XX, siglos en la Antigüedad)
    /// y redondeados como el de verdad, para que el redondo no delate al bueno.
    /// </summary>
    static IEnumerable<int> Senuelos(int anio, Random rnd)
    {
        var antiguedad = 2026 - anio;
        var d = Math.Max(6, (int)(antiguedad * 0.12));
        var unidad = new[] { 100, 50, 10, 5, 1 }.First(u => anio % u == 0 && u <= Math.Max(1, d / 2));
        var vistos = new HashSet<int> { anio };
        for (int intento = 0; vistos.Count < 4 && intento < 200; intento++)
        {
            var salto = rnd.Next(d / 2 + 1, d * 2 + 1) * (rnd.Next(2) == 0 ? -1 : 1);
            var x = (int)Math.Round((anio + salto) / (double)unidad) * unidad;
            if (x == 0 || x > 2025 || vistos.Any(v => Math.Abs(v - x) < Math.Max(2, d / 3))) continue;
            vistos.Add(x);
        }
        return vistos.Where(v => v != anio);
    }

    public Task<JuegoPartida?> DeSemana(int usuario, DateOnly lunes) =>
        db.JuegoPartidas.Where(p => p.UsuarioId == usuario && p.Juego == Clave && p.Fecha == lunes).OrderByDescending(p => p.Id).FirstOrDefaultAsync();

    /// <summary>Ruta local de la imagen de un evento; la descarga de Wikimedia la primera vez.</summary>
    public async Task<string?> Imagen(string id, CancellationToken ct)
    {
        var o = Catalogo().FirstOrDefault(x => x.Id == id);
        if (o == null) return null;
        var dir = Path.Combine(files.Raiz, "historia");
        var ruta = Path.Combine(dir, id + (o.Img.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ? ".png" : ".jpg"));
        if (File.Exists(ruta)) return ruta;
        try
        {
            Directory.CreateDirectory(dir);
            var cli = http.CreateClient(); cli.Timeout = TimeSpan.FromSeconds(30);
            cli.DefaultRequestHeaders.UserAgent.ParseAdd("NosotrosApp/1.0 (app familiar privada)");
            var bytes = await cli.GetByteArrayAsync(o.Img, ct);
            await File.WriteAllBytesAsync(ruta + ".tmp", bytes, ct);
            File.Move(ruta + ".tmp", ruta, true);
            return ruta;
        }
        catch (Exception e) { log.LogWarning("Línea de la historia: no se pudo bajar {Img}: {Msg}", o.Img, e.Message); return null; }
    }
}
