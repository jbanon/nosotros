using Love.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages;

public class LoginModel(PinAuth auth) : PageModel
{
    public string? Error { get; set; }
    /// <summary>Ha tocado «Entrar como invitado»: se le pide el nombre (sin PIN).</summary>
    public bool PedirNombre { get; set; }
    public string? Nombre { get; set; }

    public async Task<IActionResult> OnGet(bool salir = false, bool invitado = false)
    {
        if (salir) { await HttpContext.SignOutAsync(); return Page(); }
        PedirNombre = invitado && PinAuth.InvitadosAbiertos;
        if (invitado && !PinAuth.InvitadosAbiertos) Error = "Los invitados están cerrados de momento";
        return Page();
    }

    public async Task<IActionResult> OnPost(string pin)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "?";
        if (PinAuth.Bloqueado(ip)) { Error = "Demasiados intentos. Espera un minuto."; return Page(); }
        var u = await auth.Validar(pin ?? "", ip);
        if (u == null) { Error = "Ese PIN no es"; return Page(); }
        await PinAuth.Entrar(HttpContext, u);
        return Redirect(u.Rol == Models.Rol.Admin ? "/Gastos" : Ninas.De(u.Rol) != null ? "/Hola" : "/Amor");
    }

    /// <summary>Invitado: solo el nombre. Nombre repetido no vale (salvo el mismo móvil que lo creó, que recupera el suyo).</summary>
    public async Task<IActionResult> OnPostInvitado(string? nombre)
    {
        if (!PinAuth.InvitadosAbiertos) { Error = "Los invitados están cerrados de momento"; return Page(); }
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "?";
        var (g, token, error) = await auth.Invitado(nombre, Request.Cookies[PinAuth.CookieInvitado], ip);
        if (g == null) { PedirNombre = true; Nombre = nombre; Error = error; return Page(); }
        if (token != null)
            Response.Cookies.Append(PinAuth.CookieInvitado, token, new CookieOptions
            { HttpOnly = true, Secure = Request.IsHttps, SameSite = SameSiteMode.Lax, IsEssential = true, Expires = DateTimeOffset.UtcNow.AddYears(2) });
        await PinAuth.Entrar(HttpContext, g);
        return Redirect("/Juegos");
    }
}
