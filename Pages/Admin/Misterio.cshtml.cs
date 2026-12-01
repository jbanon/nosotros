using System.Text.Json.Nodes;
using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Admin;

/// <summary>Admin del misterio: la carta que se abre al resolverlo, el progreso de Raquel y reiniciar.</summary>
public class MisterioModel(AppDb db, Love.Services.Misterio misterio) : PageModel
{
    [BindProperty] public string Carta { get; set; } = "";
    public JsonObject Estado { get; set; } = new();
    public Love.Services.Misterio.Caso Caso => misterio.Datos();
    public string? Aviso { get; set; }

    public async Task OnGet(string? ok)
    {
        Carta = await misterio.Carta();
        Estado = await misterio.Estado();
        Aviso = ok == "carta" ? "Carta guardada." : ok == "reinicio" ? "Progreso de Raquel borrado: el caso empieza de cero." : null;
    }

    public async Task<IActionResult> OnPostCarta()
    {
        var c = await db.Configs.FindAsync(Love.Services.Misterio.ClaveCarta);
        var texto = (Carta ?? "").Replace("\r", "").Trim();
        if (c == null) db.Configs.Add(new Config { Clave = Love.Services.Misterio.ClaveCarta, Valor = texto }); else c.Valor = texto;
        await db.SaveChangesAsync();
        return RedirectToPage(new { ok = "carta" });
    }

    public async Task<IActionResult> OnPostReiniciar()
    {
        var c = await db.Configs.FindAsync(Love.Services.Misterio.ClaveEstado);
        if (c != null) { db.Configs.Remove(c); await db.SaveChangesAsync(); }
        return RedirectToPage(new { ok = "reinicio" });
    }
}
