using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Services;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Ping pong navideño para dos móviles (ver <see cref="Services.PingPong"/> y js/pingpong.js).</summary>
public class PingPongModel(Services.PingPong pp) : PageModel
{
    Services.PingPong.Jugador Yo => new(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), User.FindFirstValue(ClaimTypes.Name) ?? "Alguien");
    public int MiId => Yo.Id;

    public string? Ocupada { get; set; }
    public void OnGet() { ViewData["Tema"] = "navidad"; Ocupada = pp.Ocupada(Yo.Id); }

    /// <summary>Canal SSE: lo que manda el otro jugador y los avisos de la sala. Latido cada 15 s para que nginx no lo corte.</summary>
    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        var yo = Yo;
        var r = pp.Entrar(yo);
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
                    await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); pp.Latido(yo.Id); continue;
                }
                if (!hay) break;   // canal cerrado: ha entrado otra conexión suya
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { pp.Salir(yo.Id, token); }
        return new EmptyResult();
    }

    public async Task<IActionResult> OnPostEnviar([FromBody] JsonObject m)
    {
        if (m == null || m.ToJsonString().Length > 2000) return BadRequest();
        await pp.Recibir(Yo.Id, m);
        return new NoContentResult();
    }

    public IActionResult OnPostIrse() { pp.Irse(Yo.Id); return new NoContentResult(); }
    public IActionResult OnPostCambiar(int mesa) { pp.Cambiar(Yo.Id, mesa); return new NoContentResult(); }

    public async Task<IActionResult> OnGetHistorico(int otro) => new JsonResult(await pp.Historico(Yo.Id, otro));
}
