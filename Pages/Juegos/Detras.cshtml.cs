using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>
/// «¡Elsa, detrás!» (ver <see cref="Services.Detras"/>). SECRETO hasta que Javi lo abra: para los demás, la página, el canal y los ficheros
/// (js, css y dibujos, en Seed/detras y no en wwwroot) no existen.
/// </summary>
public class DetrasModel(Detras detras, Cuescos cuescos, ConfigService cfg, IWebHostEnvironment env) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string? Slug => Services.Marrones.SlugDe(Enum.Parse<Rol>(User.FindFirstValue(ClaimTypes.Role)!));
    public bool Abierto { get; set; }
    public string Frase { get; set; } = "";
    public string Datos { get; set; } = "{}";

    string Ruta(string f) => Path.Combine(env.ContentRootPath, "Seed", "detras", f);
    static readonly Dictionary<string, string> Tipos = new() { [".js"] = "text/javascript; charset=utf-8", [".css"] = "text/css; charset=utf-8", [".webp"] = "image/webp", [".jpg"] = "image/jpeg" };
    public string Url(string f) => $"/Juegos/Detras?handler=Fichero&f={f}&v={System.IO.File.GetLastWriteTimeUtc(Ruta(f)).Ticks:x}";

    public async Task<IActionResult> OnGet()
    {
        if (!await cuescos.Puede(User)) return NotFound();
        Abierto = await cuescos.Abierto(); Frase = await cfg.Get(Cuescos.ClaveFrase, Cuescos.FraseInicial);
        Response.Headers.CacheControl = "no-store";
        Datos = JsonSerializer.Serialize(new
        {
            yo = Yo, admin = User.EsAdmin(), slug = Slug,
            sonido = await cuescos.Sonidos(), reales = cuescos.Reales(), pedos = Url("pedos.js"),
            caras = Services.Marrones.Gente.ToDictionary(g => g.Slug, g => new { n = g.Nombre, c = g.Color, u = Url($"cara-{g.Slug}.jpg") }),
            cuescos = Cuescos.Todos.Select(c => new { id = c.Id, n = c.Nombre, f = c.Frase, u = c.Audio }), tripa = Cuescos.Todos[0].Audio.Replace("id=clasico", "id=_tripa"), desmayo = Url("desmayo.webp"), pedorra = Url("pedorra.webp"), arbitra = Url("arbitra.webp"),
        });
        return Page();
    }

    public async Task<IActionResult> OnGetFichero(string? f)
    {
        if (!await cuescos.Puede(User) || f == null || f != Path.GetFileName(f) || !Tipos.TryGetValue(Path.GetExtension(f), out var tipo) || !System.IO.File.Exists(Ruta(f))) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        return PhysicalFile(Ruta(f), tipo);
    }

    /// <summary>Canal SSE. Latido cada 10 s para que nginx no lo corte.</summary>
    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        if (!await cuescos.Puede(User) || Slug is not { } slug) return NotFound();
        var yo = Yo; var r = await detras.Entrar(yo, Services.Marrones.Gente.First(g => g.Slug == slug).Nombre, slug, User.EsAdmin());
        if (r is not { } e) return StatusCode(409);
        var (lector, token) = e;
        Response.Headers.ContentType = "text/event-stream"; Response.Headers.CacheControl = "no-cache, no-transform"; Response.Headers["X-Accel-Buffering"] = "no";
        HttpContext.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();
        try
        {
            await Response.WriteAsync("retry: 800\n: hola\n\n", ct); await Response.Body.FlushAsync(ct);
            while (!ct.IsCancellationRequested)
            {
                using var espera = CancellationTokenSource.CreateLinkedTokenSource(ct); espera.CancelAfter(10_000);
                bool hay;
                try { hay = await lector.WaitToReadAsync(espera.Token); }
                catch (OperationCanceledException) when (!ct.IsCancellationRequested) { await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); detras.Latido(yo); continue; }
                if (!hay) break;
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { detras.Salir(yo, token); }
        return new EmptyResult();
    }

    public async Task<IActionResult> OnPostEnviar([FromBody] JsonObject m)
    {
        if (!await cuescos.Puede(User)) return NotFound();
        if (m == null || m.Count > 8) return BadRequest();
        await detras.Recibir(Yo, m);
        return new NoContentResult();
    }
    public async Task<IActionResult> OnPostIrse() { if (!await cuescos.Puede(User)) return NotFound(); detras.Irse(Yo); return new NoContentResult(); }

    /// <summary>Elsa abre su paquete (una vez).</summary>
    public async Task<IActionResult> OnPostRegalo()
    {
        if (!await cuescos.Puede(User) || Slug != "elsa") return NotFound();
        if (await cfg.Get(Cuescos.ClaveRegalo) == "") await cfg.Set(Cuescos.ClaveRegalo, Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"));
        return new NoContentResult();
    }

    // ---------- Panel de Javi ----------
    public async Task<IActionResult> OnPostAbrir(bool si)
    {
        if (!User.EsAdmin()) return NotFound();
        await cuescos.Abrir(si); if (!si) detras.Cerrar();
        return Redirect("/Juegos/Detras");
    }
    /// <summary>Javi elige con qué se queda cada cuesco: grabación, sintetizador o los dos.</summary>
    public async Task<IActionResult> OnPostSonido(string id, string modo)
    {
        if (!User.EsAdmin()) return NotFound();
        await cuescos.Sonido(id, modo);
        return new NoContentResult();
    }

    public async Task<IActionResult> OnPostFrase(string? frase)
    {
        if (!User.EsAdmin()) return NotFound();
        await cfg.Set(Cuescos.ClaveFrase, string.IsNullOrWhiteSpace(frase) ? Cuescos.FraseInicial : frase.Trim()[..Math.Min(140, frase.Trim().Length)]);
        return Redirect("/Juegos/Detras");
    }
}
