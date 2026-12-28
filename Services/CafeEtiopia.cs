using System.Security.Claims;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// «La ceremonia del café», el juego de la parada de Etiopía (Briska por el mundo): tostar, moler, poner la jebena y servir las
/// tres rondas (abol, tona y bereka) sin que nadie se vaya, con Briska rondando las palomitas. Los días, en Seed/cafe-dias.json
/// (la curva se comprueba con tools/mundo/cafe-sim.js). El juego corre en el móvil; aquí se descarta lo imposible y se apunta.
/// Hasta que abre su parada solo lo ve el administrador: el destino es sorpresa.
/// </summary>
public class CafeEtiopia(ConfigService cfg, Marcas marcas, IWebHostEnvironment env)
{
    public const string Juego = "cafe";
    public const int DiasPrueba = 4;
    public static readonly DateTime Abre = new(2027, 6, 3, 16, 0, 0);
    public static bool YaAbierto => Reloj.Ahora >= Abre;
    public static bool Abierto(ClaimsPrincipal u) => YaAbierto || u.EsAdmin();

    public record Dia(string Nombre, int Invitados, int Rondas, double Cada, int Paciencia, bool Palomitas, bool Briska, int Meta)
    {
        public int Tope => Invitados * (Rondas * 30 + (Rondas == 3 ? 40 : 0) + (Palomitas ? 20 : 0)) + (Briska ? 100 : 0);
    }
    /// <summary>Lo que lleva: los mejores puntos de cada día superado (por número).</summary>
    public class Ficha { public Dictionary<int, int> D { get; set; } = []; }
    public record Resultado(int Puntos, int Total, bool Record, bool Superada, object? Dado);

    static string Clave(int u) => $"cafe:{u}";
    static List<Dia>? _dias;
    public List<Dia> Dias => _dias ??= JsonSerializer.Deserialize<List<Dia>>(
        File.ReadAllText(Path.Combine(env.ContentRootPath, "Seed", "cafe-dias.json")), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;

    public async Task<Ficha> Leer(int u)
    {
        var v = await cfg.Get(Clave(u));
        try { return v.Length == 0 ? new() : JsonSerializer.Deserialize<Ficha>(v) ?? new(); }
        catch (JsonException) { return new(); }
    }

    /// <summary>Apunta un día superado. Null si no llega a la meta, no es posible o el día todavía no toca.</summary>
    public async Task<Resultado?> Fin(int u, int dia, int puntos, int segundos)
    {
        if (dia < 0 || dia >= Dias.Count) return null;
        var d = Dias[dia];
        if (puntos < d.Meta || puntos > d.Tope || segundos < (d.Invitados - 1) * d.Cada || segundos > 3600) return null;
        var f = await Leer(u);
        if (dia > 0 && !f.D.ContainsKey(dia - 1)) return null;   // se abren de uno en uno
        f.D[dia] = Math.Max(puntos, f.D.GetValueOrDefault(dia));
        await cfg.Set(Clave(u), JsonSerializer.Serialize(f));
        var total = f.D.Values.Sum(); var prueba = f.D.Count >= DiasPrueba;
        var (record, _, dado) = await marcas.Apuntar(u, Juego, total, prueba);
        return new(puntos, total, record, prueba, dado);
    }
}
