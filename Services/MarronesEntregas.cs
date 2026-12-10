using System.Text.Json;
using Love.Data;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Lo que se entrega a los jueces en «Marrones de casa»: la foto de la misión de papel y el escrito de «Lía a los
/// jueces». Uno de cada por marrón y persona, en Config["marrones:entrega:{u}:{marrón}:{papel|escrito}"]; las fotos, en
/// adjuntos/pensar/papeles. Mientras no lo ha juzgado nadie se puede cambiar. Jueces: Javi y Raquel (1 a 3 ⭐ y un
/// comentario). Aprobado = algún juez con ⭐⭐ o más; «currado de verdad» = ⭐⭐⭐ de los dos.
/// </summary>
public class MarronesEntregas(AppDb db, ConfigService cfg, FileStorage files, Marrones mr)
{
    const string Prefijo = "marrones:entrega:";
    public static readonly string[] Jueces = ["javi", "raquel"];
    static readonly JsonSerializerOptions Js = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

    public class Voto
    {
        public int E { get; set; }
        public string? C { get; set; }
        public DateTime F { get; set; }
    }

    public class Tirada
    {
        public string Juez { get; set; } = "";
        public string C { get; set; } = "";
        public DateTime F { get; set; }
    }

    public class Entrega
    {
        public int U { get; set; }
        public string Q { get; set; } = "";
        public string M { get; set; } = "";
        public string Tipo { get; set; } = "";   // papel · escrito
        public DateTime F { get; set; }
        public string Dia { get; set; } = "";
        public string? Foto { get; set; }
        public string? Texto { get; set; }
        public Dictionary<string, Voto> Votos { get; set; } = [];
        /// <summary>Si un juez lo tiró a la papelera: quién, por qué y cuándo. Se borra al volver a entregarlo.</summary>
        public Tirada? Tirada { get; set; }
        /// <summary>Hay algo entregado (no está en la papelera esperando a que lo repita).</summary>
        [System.Text.Json.Serialization.JsonIgnore] public bool Viva => Foto != null || Texto != null;
        [System.Text.Json.Serialization.JsonIgnore] public bool Juzgada => Votos.Count > 0;
        [System.Text.Json.Serialization.JsonIgnore] public bool Aprobada => Votos.Values.Any(v => v.E >= 2);
        [System.Text.Json.Serialization.JsonIgnore] public bool Currada => Jueces.All(j => Votos.TryGetValue(j, out var v) && v.E == 3);
        [System.Text.Json.Serialization.JsonIgnore] public string Clave => $"{Prefijo}{U}:{M}:{Tipo}";
    }

    static Entrega? Leer(string? v)
    {
        if (string.IsNullOrWhiteSpace(v)) return null;
        try { return JsonSerializer.Deserialize<Entrega>(v, Js); } catch { return null; }
    }

    Task Guardar(Entrega e) => cfg.Set(e.Clave, JsonSerializer.Serialize(e, Js));

    public async Task<Entrega?> Una(int u, string m, string tipo) => Leer(await cfg.Get($"{Prefijo}{u}:{m}:{tipo}"));

    public async Task<List<Entrega>> Todas() =>
        (await db.Configs.AsNoTracking().Where(x => x.Clave.StartsWith(Prefijo)).Select(x => x.Valor).ToListAsync())
        .Select(Leer).OfType<Entrega>().ToList();

    public async Task<List<Entrega>> De(int u) =>
        (await db.Configs.AsNoTracking().Where(x => x.Clave.StartsWith($"{Prefijo}{u}:")).Select(x => x.Valor).ToListAsync())
        .Select(Leer).OfType<Entrega>().ToList();

    /// <summary>Lo que le falta por juzgar a este juez (lo suyo propio no cuenta).</summary>
    public async Task<List<Entrega>> PorJuzgar(string juez) =>
        (await Todas()).Where(e => e.Viva && e.Q != juez && !e.Votos.ContainsKey(juez)).OrderBy(e => e.F).ToList();

    public async Task<(Entrega? e, string? motivo)> SubirPapel(int u, string slug, string m, IFormFile foto)
    {
        if (foto.Length == 0 || foto.Length > 12 * 1024 * 1024) return (null, "La foto no ha llegado bien (¿muy grande?).");
        if (!foto.ContentType.StartsWith("image/")) return (null, "Eso no parece una foto.");
        var e = await Una(u, m, "papel");
        if (e?.Juzgada == true) return (e, "Este ya lo han juzgado: no se puede cambiar.");
        var (rel, _) = await files.Guardar(foto, Path.Combine("pensar", "papeles"));
        if (e?.Foto != null) files.Borrar(e.Foto);
        e ??= new Entrega { U = u, Q = slug, M = m, Tipo = "papel" };
        e.Foto = rel; e.Tirada = null; e.F = DateTime.UtcNow; e.Dia = mr.Hoy.ToString("yyyy-MM-dd");
        await Guardar(e);
        return (e, null);
    }

    public async Task<(Entrega? e, string? motivo)> Escribir(int u, string slug, string m, string texto)
    {
        texto = (texto ?? "").Replace("\r", "").Trim();
        if (texto.Length < 10) return (null, "Un poco más, que los jueces se aburren con tan poco.");
        if (texto.Length > 700) texto = texto[..700];
        var e = await Una(u, m, "escrito");
        if (e?.Juzgada == true) return (e, "Este ya lo han juzgado: no se puede cambiar.");
        e ??= new Entrega { U = u, Q = slug, M = m, Tipo = "escrito" };
        e.Texto = texto; e.Tirada = null; e.F = DateTime.UtcNow; e.Dia = mr.Hoy.ToString("yyyy-MM-dd");
        await Guardar(e);
        return (e, null);
    }

    public async Task<Entrega?> Votar(int u, string m, string tipo, string juez, int estrellas, string? comentario)
    {
        if (!Jueces.Contains(juez)) return null;
        var e = await Una(u, m, tipo);
        if (e == null || !e.Viva || e.Q == juez) return null;
        e.Votos[juez] = new Voto { E = Math.Clamp(estrellas, 1, 3), C = string.IsNullOrWhiteSpace(comentario) ? null : comentario.Trim()[..Math.Min(300, comentario.Trim().Length)], F = DateTime.UtcNow };
        await Guardar(e);
        return e;
    }

    /// <summary>
    /// Un juez lo tira a la papelera: se borra la foto o el texto y los votos, y queda el motivo para que lo repita.
    /// Sin castigo: no toca cocos ni progreso. Nadie tira lo suyo.
    /// </summary>
    public async Task<Entrega?> Papelera(int u, string m, string tipo, string juez, string comentario)
    {
        comentario = (comentario ?? "").Trim();
        if (!Jueces.Contains(juez) || comentario.Length == 0) return null;
        var e = await Una(u, m, tipo);
        if (e == null || !e.Viva || e.Q == juez) return null;
        if (e.Foto != null) files.Borrar(e.Foto);
        e.Foto = null; e.Texto = null; e.Votos = [];
        e.Tirada = new Tirada { Juez = juez, C = comentario[..Math.Min(300, comentario.Length)], F = DateTime.UtcNow };
        await Guardar(e);
        return e;
    }

    /// <summary>Qué se pedía en esa entrega y con qué rúbrica mirarlo.</summary>
    public static (string titulo, string consigna, Dictionary<string, string> rubrica) Pedido(MarronesContenido.Marron? m, string tipo)
    {
        if (tipo == "papel")
            return ("📝 Misión de papel", m?.Json["papel"]?.GetValue<string>() ?? "",
                new() { ["1"] = "Lo ha hecho y se entiende.", ["2"] = "Bien hecho: se nota que ha pensado.", ["3"] = "Lo ha currado de verdad: ingenio, detalle o una idea propia que sorprende." });
        var lj = m?.Json["lia_jueces"];
        return ("✍️ Lía a los jueces", lj?["consigna"]?.GetValue<string>() ?? "",
            new() { ["1"] = lj?["rubrica"]?["1"]?.GetValue<string>() ?? "", ["2"] = lj?["rubrica"]?["2"]?.GetValue<string>() ?? "", ["3"] = lj?["rubrica"]?["3"]?.GetValue<string>() ?? "" });
    }

    public string? RutaFoto(Entrega e) => e.Foto == null ? null : files.RutaAbsoluta(e.Foto);

    /// <summary>Lo que ve quien lo entregó (y la pantalla del marrón).</summary>
    public static object? Vista(Entrega? e) => e == null ? null : new
    {
        tipo = e.Tipo, texto = e.Texto, foto = e.Foto != null ? $"/Juegos/Marrones/Jugar/{e.M}?handler=Foto&u={e.U}&v={e.F.Ticks}" : null,
        tirada = e.Tirada == null ? null : new { juez = e.Tirada.Juez == "javi" ? "Javi" : "Raquel", c = e.Tirada.C },
        juzgada = e.Juzgada, aprobada = e.Aprobada, currada = e.Currada,
        votos = Jueces.Where(e.Votos.ContainsKey).Select(j => new { juez = j == "javi" ? "Javi" : "Raquel", e = e.Votos[j].E, c = e.Votos[j].C }),
    };
}
