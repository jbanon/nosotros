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

    /// <summary>Usuarios con PIN propio (los invitados no tienen: entran con el botón «Invitado» y su nombre).</summary>
    Task<List<Usuario>> ConPin() => db.Usuarios.Where(u => u.PinHash != "").ToListAsync();

    public async Task<Usuario?> Validar(string pin, string ip)
    {
        if (Bloqueado(ip)) return null;
        foreach (var u in await ConPin())
            if (BCrypt.Net.BCrypt.Verify(pin, u.PinHash))
            {
                Bloqueos.TryRemove(ip, out _);
                return u;
            }
        Bloqueos.AddOrUpdate(ip, (1, DateTime.UtcNow.AddMinutes(1)),
            (_, b) => b.hasta < DateTime.UtcNow ? (1, DateTime.UtcNow.AddMinutes(1)) : (b.fallos + 1, DateTime.UtcNow.AddMinutes(1)));
        return null;
    }

    // Invitados nuevos por IP y hora (sin PIN, cualquiera con el enlace puede crearlos: que no sea a chorro).
    static readonly ConcurrentDictionary<string, (int n, DateTime hasta)> Altas = new();
    const int AltasPorHora = 8;
    public const string CookieInvitado = "love-inv";
    /// <summary>¿Se puede entrar como invitado? Reabierto (Javier, 2026-12-08) para que los niños jueguen con sus amigos.
    /// Con false: sin botón en el Login, sin altas y con las sesiones de invitado ya abiertas cerradas.</summary>
    public static bool InvitadosAbiertos => true;
    /// <summary>Los invitados se llaman siempre «I-Nombre»: así nunca coinciden con nadie de la casa.</summary>
    public const string PrefijoInvitado = "I-";
    public static string NombreInvitado(string nombre) => nombre.StartsWith(PrefijoInvitado, StringComparison.OrdinalIgnoreCase) ? PrefijoInvitado + nombre[PrefijoInvitado.Length..] : PrefijoInvitado + nombre;
    static string Huella(string token) => Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(token)));

    /// <summary>
    /// Entrar como invitado con un nombre que nadie tenga (ni de la casa ni otro invitado). La excepción: el mismo
    /// móvil que lo creó (lleva su contraseña en una cookie) vuelve a entrar con él y conserva sus récords.
    /// Devuelve el usuario y, si es nuevo, la contraseña del móvil para guardarla.
    /// </summary>
    public async Task<(Usuario? U, string? Token, string? Error)> Invitado(string? nombre, string? tokenMovil, string ip)
    {
        nombre = System.Text.RegularExpressions.Regex.Replace(nombre ?? "", @"\s+", " ").Trim();
        if (nombre.Length < 2 || nombre.Length > 20 || !nombre.All(c => char.IsLetter(c) || c is ' ' or '-' or '\''))
            return (null, null, "Escribe tu nombre (de 2 a 20 letras)");
        if (nombre.StartsWith(PrefijoInvitado, StringComparison.OrdinalIgnoreCase)) nombre = nombre[PrefijoInvitado.Length..].Trim();
        if (nombre.Length < 2) return (null, null, "Escribe tu nombre (de 2 a 20 letras)");
        nombre = NombreInvitado(char.ToUpper(nombre[0]) + nombre[1..]);
        var es = System.Globalization.CultureInfo.GetCultureInfo("es-ES");
        var igual = (await db.Usuarios.ToListAsync())
            .FirstOrDefault(u => string.Compare(u.Nombre, nombre, es, System.Globalization.CompareOptions.IgnoreCase | System.Globalization.CompareOptions.IgnoreNonSpace) == 0);
        if (igual != null)
        {
            if (igual.Rol == Rol.Invitado && tokenMovil is { Length: > 0 }
                && (await db.Configs.FindAsync($"invitado:{igual.Id}"))?.Valor == Huella(tokenMovil))
                return (igual, null, null);
            return (null, null, igual.Rol == Rol.Invitado ? "Ese nombre ya está cogido. Prueba con otro (o añade tu apellido)" : "Ese nombre es de alguien de la casa. Prueba con otro (o añade tu apellido)");
        }
        var ahora = DateTime.UtcNow;
        var alta = Altas.AddOrUpdate(ip, (1, ahora.AddHours(1)), (_, x) => x.hasta < ahora ? (1, ahora.AddHours(1)) : (x.n + 1, x.hasta));
        if (alta.n > AltasPorHora) return (null, null, "Demasiados invitados nuevos desde aquí. Prueba dentro de un rato");
        var nuevo = new Usuario { Nombre = nombre, Rol = Rol.Invitado, PinHash = "" };
        db.Usuarios.Add(nuevo);
        await db.SaveChangesAsync();
        var token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(24));
        db.Configs.Add(new Config { Clave = $"invitado:{nuevo.Id}", Valor = Huella(token) });
        await db.SaveChangesAsync();
        return (nuevo, token, null);
    }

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
        (await ConPin()).Any(x => x.Rol != rol && BCrypt.Net.BCrypt.Verify(pin, x.PinHash));

    public async Task CambiarPin(Rol rol, string nuevoPin)
    {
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
    /// <summary>Invitado: entra sin PIN, con el botón «Invitado» y un nombre que nadie tenga; solo Juegos (también los duelos) y sus récords.</summary>
    public static bool EsInvitado(this ClaimsPrincipal u) => u.IsInRole(nameof(Rol.Invitado));
    /// <summary>Juegan sin las esperas del calendario ni el límite semanal (todos menos Raquel).</summary>
    public static bool SinLimite(this ClaimsPrincipal u) => u.EsAdmin() || u.EsNina() || u.EsInvitado();
    /// <summary>Página de inicio de cada uno.</summary>
    public static string Inicio(this ClaimsPrincipal u) => u.EsAdmin() ? "/Gastos" : u.EsNina() ? "/Hola" : u.EsInvitado() ? "/Juegos" : "/Amor";
    public static bool PermitidoInvitado(string ruta) =>
        ruta == "/" || new[] { "/Juegos", "/Mundo", "/Login" }.Any(p => ruta.Equals(p, StringComparison.OrdinalIgnoreCase) || ruta.StartsWith(p + "/", StringComparison.OrdinalIgnoreCase));
    /// <summary>Lo único que pueden abrir las niñas (además de los ficheros estáticos): su página y todos los juegos.</summary>
    public static bool PermitidoNina(string ruta) =>
        (ruta == "/" || new[] { "/Hola", "/Juegos", "/Mundo", "/Login" }.Any(p => ruta.Equals(p, StringComparison.OrdinalIgnoreCase) || ruta.StartsWith(p + "/", StringComparison.OrdinalIgnoreCase)));
}
