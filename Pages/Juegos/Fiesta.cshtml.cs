using System.Security.Claims;
using System.Text.Json.Nodes;
using Love.Models;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>La Gran Fiesta de Briska (ver <see cref="Services.Fiesta"/> y js/fiesta.js).</summary>
public class FiestaModel(Services.Fiesta fiesta) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    string Nombre => User.FindFirstValue(ClaimTypes.Name) ?? "Alguien";
    Rol MiRol => Enum.TryParse<Rol>(User.FindFirstValue(ClaimTypes.Role), out var r) ? r : Rol.Invitado;
    public int MiId => Yo;
    public string? Completa { get; set; }

    public void OnGet() { ViewData["SinNav"] = true; Completa = fiesta.NoCabe(Yo); }

    /// <summary>Canal SSE con la vista de la fiesta (como el de Flota).</summary>
    public async Task<IActionResult> OnGetCanal(CancellationToken ct)
    {
        int yo = Yo;
        var r = fiesta.Entrar(yo, Nombre, MiRol);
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
                    await Response.WriteAsync(": latido\n\n", ct); await Response.Body.FlushAsync(ct); fiesta.Latido(yo); continue;
                }
                if (!hay) break;
                while (lector.TryRead(out var m)) await Response.WriteAsync("data: " + m + "\n\n", ct);
                await Response.Body.FlushAsync(ct);
            }
        }
        catch (OperationCanceledException) { }
        catch (IOException) { }
        finally { fiesta.Salir(yo, token); }
        return new EmptyResult();
    }

    public IActionResult OnPostEnviar([FromBody] JsonObject m)
    {
        if (m == null || m.ToJsonString().Length > 4000) return BadRequest();
        fiesta.Recibir(Yo, m);
        return new NoContentResult();
    }

    public IActionResult OnPostIrse() { fiesta.Irse(Yo); return new NoContentResult(); }
}
