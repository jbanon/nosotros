using Love.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages;

public class LoginModel(PinAuth auth) : PageModel
{
    public string? Error { get; set; }
    /// <summary>Se ha metido el PIN de invitados: ahora toca escribir el nombre (el PIN viaja oculto en el formulario).</summary>
    public bool PedirNombre { get; set; }
    public string Pin { get; set; } = "";
    public List<string> Invitados { get; set; } = new();

    public IActionResult OnGet(bool salir = false)
    {
        if (salir) { HttpContext.SignOutAsync().Wait(); return Page(); }
        return Page();
    }

    public async Task<IActionResult> OnPost(string pin, string? nombre)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "?";
        if (PinAuth.Bloqueado(ip)) { Error = "Demasiados intentos. Espera un minuto."; return Page(); }
        var (u, invitado) = await auth.Validar(pin ?? "", ip);
        if (invitado)
        {
            Pin = pin!;
            if (nombre != null)
            {
                var (g, error) = await auth.Invitado(nombre);
                if (g != null) { await PinAuth.Entrar(HttpContext, g); return Redirect("/Juegos"); }
                Error = error;
            }
            PedirNombre = true;
            Invitados = await auth.Invitados();
            return Page();
        }
        if (u == null) { Error = "Ese PIN no es"; return Page(); }
        await PinAuth.Entrar(HttpContext, u);
        return Redirect(u.Rol == Models.Rol.Admin ? "/Gastos" : Ninas.De(u.Rol) != null ? "/Hola" : "/Amor");
    }
}
