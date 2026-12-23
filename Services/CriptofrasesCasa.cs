using System.Security.Claims;
using System.Text.Json;
using Love.Models;

namespace Love.Services;

/// <summary>«Criptofrases de la casa» (Seed/criptofrases-casa.json): las que Javi le dice a Raquel. Solo ellos dos.
/// El progreso va en Config["cripto:{usuario}:{id}"].</summary>
public class CriptofrasesCasa(IWebHostEnvironment env)
{
    public record Item(string Id, string Titulo, string Dificultad, string Frase, string Pista, int Semilla);
    record Raiz(List<Item> Criptofrases);

    public static bool Puede(ClaimsPrincipal u) => u.EsAdmin() || u.IsInRole(nameof(Rol.Raquel));
    public static string Clave(int usuario, string id) => $"cripto:{usuario}:{id}";

    List<Item>? items;
    public IReadOnlyList<Item> Todas => items ??= Cargar();
    public Item? Buscar(string? id) => id == null ? null : Todas.FirstOrDefault(c => c.Id == id);

    List<Item> Cargar()
    {
        try
        {
            var ruta = Path.Combine(env.ContentRootPath, "Seed", "criptofrases-casa.json");
            return JsonSerializer.Deserialize<Raiz>(File.ReadAllText(ruta), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })?.Criptofrases ?? [];
        }
        catch { return []; }
    }

    /// <summary>Cuáles tiene ya resueltas.</summary>
    public async Task<HashSet<string>> Resueltas(ConfigService cfg, int usuario)
    {
        var hechas = new HashSet<string>();
        foreach (var c in Todas)
            if ((await cfg.Get(Clave(usuario, c.Id), "")).Contains("\"Resuelta\":true")) hechas.Add(c.Id);
        return hechas;
    }
}
