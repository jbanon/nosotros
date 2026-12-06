using System.Security.Claims;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Hundir la flota para dos móviles (ver <see cref="Services.Flota"/> y js/flota.js).</summary>
public class FlotaModel(Services.Flota flota) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Nombre => User.FindFirstValue(ClaimTypes.Name) ?? "Alguien";
    public int MiId => Yo;

    public string? Ocupada { get; set; }
    public void OnGet() { ViewData["Tema"] = "navidad"; Ocupada = flota.Ocupada(Yo); }

    /// <summary>Canal SSE con la vista de la partida (igual que el del ping pong).</summary>
    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        int yo = Yo;
        var r = flota.Entrar(yo, Nombre);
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
                    await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); flota.Latido(yo); continue;
                }
                if (!hay) break;
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { flota.Salir(yo, token); }
        return new EmptyResult();
    }

    public async Task<IActionResult> OnPostEnviar([FromBody] JsonObject m)
    {
        if (m == null || m.ToJsonString().Length > 4000) return BadRequest();
        await flota.Recibir(Yo, m);
        return new NoContentResult();
    }

    public IActionResult OnPostIrse() { flota.Irse(Yo); return new NoContentResult(); }
    public IActionResult OnPostCambiar(int mesa) { flota.Cambiar(Yo, mesa); return new NoContentResult(); }
}
