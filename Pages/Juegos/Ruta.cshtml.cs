using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Models;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>La Ruta de Briska para 2-4 móviles (ver <see cref="Services.Ruta"/> y js/ruta.js). Mismo canal SSE + POST que la flota.</summary>
public class RutaModel(Services.Ruta ruta) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Nombre => User.FindFirstValue(ClaimTypes.Name) ?? "Alguien";
    Rol MiRol => Enum.TryParse<Rol>(User.FindFirstValue(ClaimTypes.Role), out var r) ? r : Rol.Invitado;
    public int MiId => Yo;
    public string Datos => ruta.Datos.JsonOriginal;
    public string? Ocupada { get; set; }

    public void OnGet() { Ocupada = ruta.Ocupada(Yo); }

    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        int yo = Yo;
        var r = ruta.Entrar(yo, Nombre, MiRol);
        if (r == null) return StatusCode(409);
        var (lector, token) = r.Value;
        Response.Headers.ContentType = "text/event-stream";
        Response.Headers.CacheControl = "no-cache, no-transform";
        Response.Headers["X-Accel-Buffering"] = "no";
        HttpContext.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();
        try
        {
            await Response.WriteAsync("retry: 1500\n: hola\n\n", ct);
            await Response.Body.FlushAsync(ct);
            while (!ct.IsCancellationRequested)
            {
                using var espera = CancellationTokenSource.CreateLinkedTokenSource(ct);
                espera.CancelAfter(TimeSpan.FromSeconds(15));
                bool hay;
                try { hay = await lector.WaitToReadAsync(espera.Token); }
                catch (OperationCanceledException) when (!ct.IsCancellationRequested)
                {
                    await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); ruta.Latido(yo); continue;
                }
                if (!hay) break;
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { ruta.Salir(yo, token); }
        return new EmptyResult();
    }

    public async Task<IActionResult> OnPostEnviar([FromBody] JsonObject m)
    {
        if (m == null || m.ToJsonString().Length > 2000) return BadRequest();
        await ruta.Recibir(Yo, m);
        return new NoContentResult();
    }

    public IActionResult OnGetVista() => ruta.VistaDe(Yo) is { } v ? new JsonResult(v) : NotFound();
    public IActionResult OnPostCambiar(int mesa) { ruta.Cambiar(Yo, mesa); return new NoContentResult(); }
    public IActionResult OnPostIrse() { ruta.Irse(Yo); return new NoContentResult(); }
}
