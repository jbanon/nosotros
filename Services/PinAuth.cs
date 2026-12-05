using System.Collections.Concurrent;
using System.Security.Claims;
using Love.Data;
using Love.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

public class PinAuth(AppDb db)
{
    static readonly ConcurrentDictionary<string, (int fallos, DateTime hasta)> Bloqueos = new();

    public static bool Bloqueado(string ip) =>
        Bloqueos.TryGetValue(ip, out var b) && b.fallos >= 5 && b.hasta > DateTime.UtcNow;

    /// <summary>Usuarios con PIN propio (los invitados no tienen: entran con el PIN común de invitados).</summary>
    Task<List<Usuario>> ConPin() => db.Usuarios.Where(u => u.PinHash != "").ToListAsync();

    async Task<bool> EsPinInvitado(string pin) =>
        (await db.Configs.FindAsync(ConfigClaves.PinInvitado))?.Valor is { Length: > 0 } h && BCrypt.Net.BCrypt.Verify(pin, h);

    /// <summary>¿De quién es el PIN? Una persona de la casa, el PIN de invitados (Invitado = true) o nadie.</summary>
    public async Task<(Usuario? U, bool Invitado)> Validar(string pin, string ip)
    {
        if (Bloqueado(ip)) return (null, false);
        foreach (var u in await ConPin())
            if (BCrypt.Net.BCrypt.Verify(pin, u.PinHash))
            {
                Bloqueos.TryRemove(ip, out _);
                return (u, false);
            }
        if (await EsPinInvitado(pin)) { Bloqueos.TryRemove(ip, out _); return (null, true); }
        Bloqueos.AddOrUpdate(ip, (1, DateTime.UtcNow.AddMinutes(1)),
            (_, b) => b.hasta < DateTime.UtcNow ? (1, DateTime.UtcNow.AddMinutes(1)) : (b.fallos + 1, DateTime.UtcNow.AddMinutes(1)));
        return (null, false);
    }

    /// <summary>El invitado con ese nombre (si ya jugó, el mismo: conserva sus récords) o uno nuevo. No vale el nombre de alguien de la casa.</summary>
    public async Task<(Usuario? U, string? Error)> Invitado(string? nombre)
    {
        nombre = System.Text.RegularExpressions.Regex.Replace(nombre ?? "", @"\s+", " ").Trim();
        if (nombre.Length < 2 || nombre.Length > 20 || !nombre.All(c => char.IsLetter(c) || c is ' ' or '-' or '\''))
            return (null, "Escribe tu nombre (de 2 a 20 letras)");
        nombre = char.ToUpper(nombre[0]) + nombre[1..];
        var igual = (await db.Usuarios.ToListAsync())
            .FirstOrDefault(u => string.Compare(u.Nombre, nombre, System.Globalization.CultureInfo.GetCultureInfo("es-ES"), System.Globalization.CompareOptions.IgnoreCase | System.Globalization.CompareOptions.IgnoreNonSpace) == 0);
        if (igual != null) return igual.Rol == Rol.Invitado ? (igual, null) : (null, "Ese nombre ya es de alguien de la casa. Prueba con otro (o añade tu apellido)");
        var nuevo = new Usuario { Nombre = nombre, Rol = Rol.Invitado, PinHash = "" };
        db.Usuarios.Add(nuevo);
        await db.SaveChangesAsync();
        return (nuevo, null);
    }

    /// <summary>Nombres de los invitados que ya han jugado (los últimos primero), para entrar con un toque.</summary>
    public Task<List<string>> Invitados() =>
        db.Usuarios.Where(u => u.Rol == Rol.Invitado).OrderByDescending(u => u.Id).Select(u => u.Nombre).Take(12).ToListAsync();

    public static async Task Entrar(HttpContext ctx, Usuario u)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, u.Id.ToString()),
            new(ClaimTypes.Name, u.Nombre),
            new(ClaimTypes.Role, u.Rol.ToString())
        };
        var id = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await ctx.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(id),
            new AuthenticationProperties { IsPersistent = true, ExpiresUtc = DateTimeOffset.UtcNow.AddDays(90) });
    }

    /// <summary>¿Ese PIN ya es de otra persona? (el PIN es lo único que distingue a quién entra)</summary>
    public async Task<bool> EnUso(Rol rol, string pin) =>
        (await ConPin()).Any(x => x.Rol != rol && BCrypt.Net.BCrypt.Verify(pin, x.PinHash)) || (rol != Rol.Invitado && await EsPinInvitado(pin));

    public async Task CambiarPin(Rol rol, string nuevoPin)
    {
        if (rol == Rol.Invitado)
        {
            var c = await db.Configs.FindAsync(ConfigClaves.PinInvitado);
            var h = BCrypt.Net.BCrypt.HashPassword(nuevoPin);
            if (c == null) db.Configs.Add(new Config { Clave = ConfigClaves.PinInvitado, Valor = h }); else c.Valor = h;
            await db.SaveChangesAsync();
            return;
        }
        var u = await db.Usuarios.FirstAsync(x => x.Rol == rol);
        u.PinHash = BCrypt.Net.BCrypt.HashPassword(nuevoPin);
        await db.SaveChangesAsync();
    }
}

public static class UserExt
{
    public static bool EsAdmin(this ClaimsPrincipal u) => u.IsInRole("Admin");
    /// <summary>Miranda, Aroa o Elsa: su versión de la app (solo su página y los Juegos).</summary>
    public static bool EsNina(this ClaimsPrincipal u) => Ninas.De(u) != null;
    /// <summary>Invitado: entra con el PIN común y su nombre; solo Juegos (también los duelos) y sus récords.</summary>
    public static bool EsInvitado(this ClaimsPrincipal u) => u.IsInRole(nameof(Rol.Invitado));
    /// <summary>Juegan sin las esperas del calendario ni el límite semanal (todos menos Raquel).</summary>
    public static bool SinLimite(this ClaimsPrincipal u) => u.EsAdmin() || u.EsNina() || u.EsInvitado();
    /// <summary>Página de inicio de cada uno.</summary>
    public static string Inicio(this ClaimsPrincipal u) => u.EsAdmin() ? "/Gastos" : u.EsNina() ? "/Hola" : u.EsInvitado() ? "/Juegos" : "/Amor";
    public static bool PermitidoInvitado(string ruta) =>
        ruta == "/" || new[] { "/Juegos", "/Login" }.Any(p => ruta.Equals(p, StringComparison.OrdinalIgnoreCase) || ruta.StartsWith(p + "/", StringComparison.OrdinalIgnoreCase));
    /// <summary>Lo único que pueden abrir las niñas (además de los ficheros estáticos): su página y todos los juegos.</summary>
    public static bool PermitidoNina(string ruta) =>
        (ruta == "/" || new[] { "/Hola", "/Juegos", "/Login" }.Any(p => ruta.Equals(p, StringComparison.OrdinalIgnoreCase) || ruta.StartsWith(p + "/", StringComparison.OrdinalIgnoreCase)));
}
