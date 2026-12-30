using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>«¿Qué marca es?» (Services/QueMarca.cs). Aquí el récord lo apunta el servidor, con las respuestas en la mano.</summary>
public class MarcasModel(MedallasService medallas, Love.Services.Marcas records) : PageModel
{
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync() => Datos = JsonSerializer.Serialize(new
    {
        marcas = QueMarca.Todas, bloque = QueMarca.Bloque, deBloque = QueMarca.AciertosDeBloque, medallas = (await medallas.Leer(Yo)).Total,
    }, new JsonSerializerOptions(JsonSerializerDefaults.Web));

    public async Task<IActionResult> OnPostFinAsync([FromBody] List<QueMarca.Respuesta>? respuestas)
    {
        var r = QueMarca.Puntuar(respuestas);
        if (r == null) return BadRequest();
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        var ganadas = 0;
        for (var b = 0; b < r.PorBloque.Length; b++)
            if (r.PorBloque[b] >= QueMarca.AciertosDeBloque) ganadas += await medallas.Cobrar(Yo, QueMarca.Id, $"{hoy}:bloque{b + 1}", 1);
        if (r.Aciertos == QueMarca.Todas.Length) ganadas += await medallas.Cobrar(Yo, QueMarca.Id, $"{hoy}:pleno", 1);
        var (record, mejor, dado) = (false, 0, (object?)null);
        if (!User.EsInvitado()) (record, mejor, dado) = await records.Apuntar(Yo, QueMarca.Id, r.Puntos, r.Puntos >= QueMarca.Reto);   // Récords: solo la familia
        return new JsonResult(new { r.Puntos, r.Aciertos, r.PorBloque, ganadas, total = (await medallas.Leer(Yo)).Total, record, mejor, dado });
    }
}
