using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«Aprende»: conceptos de táctica y estrategia con su posición de ejemplo (ver <see cref="Services.Ajedrez.Concepto"/>).</summary>
public class AjedrezAprendeModel(Services.Ajedrez aj, ConfigService cfg) : PageModel
{
    public IReadOnlyList<Services.Ajedrez.Concepto> Conceptos => aj.Conceptos;
    HashSet<string> resueltos = new();

    public async Task OnGet()
    {
        var v = await cfg.Get($"ajedrez:{User.FindFirstValue(ClaimTypes.NameIdentifier)}");
        try { resueltos = v == "" ? new() : JsonSerializer.Deserialize<HashSet<string>>(v) ?? new(); } catch (JsonException) { }
    }

    /// <summary>Un problema de ese tema: el primero sin resolver y, si ya están todos, el primero.</summary>
    public Services.Ajedrez.Problema? Problema(string? tema)
    {
        var l = aj.Problemas.Where(p => tema != null && p.Temas.Contains(tema)).ToList();
        return l.FirstOrDefault(p => !resueltos.Contains(p.Id)) ?? l.FirstOrDefault();
    }
}
