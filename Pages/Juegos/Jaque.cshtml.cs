using System.Security.Claims;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>Ajedrez con reloj entre dos móviles (ver <see cref="Services.Jaque"/> y js/jaque.js).</summary>
public class JaqueModel(Services.Jaque jaque) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Nombre => User.FindFirstValue(ClaimTypes.Name) ?? "Alguien";
    public int MiId => Yo;

    public string? Ocupada { get; set; }
    public void OnGet() { Ocupada = jaque.Ocupada(Yo); }

    /// <summary>Canal SSE con la vista de la partida (igual que el de la flota).</summary>
    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        int yo = Yo;
        var r = jaque.Entrar(yo, Nombre);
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
                    await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); jaque.Latido(yo); continue;
                }
                if (!hay) break;
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { jaque.Salir(yo, token); }
        return new EmptyResult();
    }

    public IActionResult OnPostEnviar([FromBody] JsonObject m)
    {
        if (m == null || m.ToJsonString().Length > 4000) return BadRequest();
        jaque.Recibir(Yo, m);
        return new NoContentResult();
    }

    public IActionResult OnPostIrse() { jaque.Irse(Yo); return new NoContentResult(); }
    public IActionResult OnPostCambiar(int mesa) { jaque.Cambiar(Yo, mesa); return new NoContentResult(); }
}
