using System.Security.Claims;
using System.Text.Json;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

public class MaquillajeModel(MaquillajeService maquillaje, IWebHostEnvironment env) : PageModel
{
    public MaquillajeService.Ficha Ficha { get; private set; } = new();
    public string Datos { get; private set; } = "{}";
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public async Task OnGetAsync()
    {
        Ficha = await maquillaje.Leer(Yo);
        // Los dibujos de las niñas: lo que haya en wwwroot/img/maquillaje sustituye al dibujo de código, sin tocar nada más.
        var carpeta = Path.Combine(env.WebRootPath, "img", "maquillaje");
        var sprites = Directory.Exists(carpeta)
            ? Directory.GetFiles(carpeta, "*.png").ToDictionary(Path.GetFileNameWithoutExtension!, p => $"/img/maquillaje/{Path.GetFileName(p)}?v={System.IO.File.GetLastWriteTimeUtc(p).Ticks}")
            : new Dictionary<string, string>();
        Datos = JsonSerializer.Serialize(new
        {
            sprites, meta = MaquillajeService.Meta, quedan = MaquillajeService.TiradasAlDia - Ficha.Tiradas,
            segundos = MaquillajeService.SegundosMinimos, premios = MaquillajeService.Premios,
            puntos = Ficha.Puntos, ganadas = Ficha.Ganadas, historial = Ficha.Historial,
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
    }

    public async Task<IActionResult> OnPostEmpezarAsync() { await maquillaje.Empezar(Yo); return new JsonResult(new { ok = true }); }

    public async Task<IActionResult> OnPostMetaAsync()
    {
        var r = await maquillaje.Ganar(Yo);
        return r == null ? BadRequest() : new JsonResult(r);
    }

    public async Task<IActionResult> OnPostBorrarAsync() { await maquillaje.BorrarHistorial(Yo); return new JsonResult(new { ok = true }); }
}
