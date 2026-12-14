using System.Security.Claims;
using System.Text.Json;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// «Los mil besitos» (Javier, 2026-12-14): el juego del vale del 15 de diciembre. Config["besitos"] guarda lo de Raquel:
/// la mañana a medias (N), cuántas mañanas lleva (Vez) y todos los besos de siempre (Total). Lo de Javi no se guarda.
/// </summary>
public class Besitos(AppDb db, ConfigService config)
{
    public const int Meta = 1000, Dia = 15, Anio = 2026;
    const string Clave = "besitos";
    public record Cuenta(int N, int Vez, long Total);
    /// <summary>Lo que manda el móvil: besos de esta mañana (no los nuevos, así repetir un envío no suma dos veces).</summary>
    public record Peticion(int N, int Vez);

    /// <summary>Las frases de Javi, tal cual las dice él. No se corrigen ni se añaden otras.</summary>
    public static readonly (int A, string Frase)[] Frases =
        [(200, "Eres muy bonita"), (400, "Nenita nitchtipitchti"), (600, "El paraíso hecho chichitas"), (800, "Pequeña mimosia")];
    public const string FraseMordisco = "Mordisquitos del amor", GritoMordisco = "¡Mordisquito en la chichita!";

    public async Task<Cuenta> Leer()
    {
        try { return JsonSerializer.Deserialize<Cuenta>(await config.Get(Clave, "{}")) ?? new(0, 0, 0); } catch (JsonException) { return new(0, 0, 0); }
    }

    /// <summary>Apunta por dónde va. Al llegar a mil, la mañana se cierra y la siguiente empieza de cero; el total nunca baja.</summary>
    public async Task<Cuenta> Apuntar(Peticion p)
    {
        var c = await Leer();
        if (p.Vez != c.Vez || p.N <= c.N) return c;   // de una mañana ya cerrada, o ya apuntado
        var n = Math.Min(p.N, Meta);
        c = new(n >= Meta ? 0 : n, n >= Meta ? c.Vez + 1 : c.Vez, c.Total + n - c.N);
        await config.Set(Clave, JsonSerializer.Serialize(c));
        return c;
    }

    /// <summary>Javi, siempre; Raquel, desde que gana el vale (antes es sorpresa). Nadie más.</summary>
    public async Task<bool> Puede(ClaimsPrincipal u)
    {
        if (u.EsAdmin()) return true;
        if (!u.IsInRole(nameof(Rol.Raquel))) return false;
        var c = await db.Adviento.AsNoTracking().FirstOrDefaultAsync(x => x.Anio == Anio && x.Dia == Dia);
        return c != null && c.AbiertaEl != null && AdvientoService.MetaBesos(c) > 0 && AdvientoService.ValeGanado(c);
    }
}

/// <summary>Datos del parcial <c>_Besitos</c>. Vale = título del vale si se juega en la casilla; null en Juegos.</summary>
public record BesitosVista(string Url, Besitos.Cuenta Cuenta, bool Admin, string? Vale = null, int Casilla = 0, string? Fecha = null);
