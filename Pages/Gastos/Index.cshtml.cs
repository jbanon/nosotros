using System.Globalization;
using System.Security.Claims;
using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Gastos;

/// <summary>Gastos = solo la compra (Javier, 2026-12-03). Objetivo 350 al mes; lo que sube o baja se acumula en el año
/// y se calcula al cerrar cada mes.</summary>
public class IndexModel(GastoService gastos, ConfigService config) : PageModel
{
    public int Anio { get; set; }
    public int Mes { get; set; }
    public List<Gasto> Lista { get; set; } = new();
    public decimal Objetivo { get; set; }
    public decimal Compra => Lista.Sum(g => g.Importe);
    public DateOnly Inicio => new(Anio, Mes, 1);
    /// <summary>Todos los meses del año que se ve (hasta el actual), con su compra frente al objetivo.</summary>
    public List<GastoService.MesCompra> Meses { get; set; } = new();
    public decimal Acumulado => GastoService.Acumulado(Meses, Saldos);
    public List<GastoService.Saldo> Saldos { get; set; } = new();
    /// <summary>El mes que se ve ya está cerrado (cuenta en el acumulado).</summary>
    public bool Cerrado => Meses.Any(m => m.Mes == Inicio && !m.EnCurso);
    /// <summary>Además de la compra, Javi da 1.200 al mes (asistenta + hipoteca). Solo se apunta que se han dado: no entra en el cálculo.</summary>
    public GastoService.Aporte? Aporte { get; set; }
    public decimal ImporteAporte { get; set; }
    public bool PuedeAporte => GastoService.PuedeAporte(Inicio, Reloj.Hoy);

    public async Task OnGet(int? anio, int? mes)
    {
        var hoy = Reloj.Hoy;
        Anio = anio ?? hoy.Year; Mes = mes ?? hoy.Month;
        Lista = await gastos.DelMes(Anio, Mes);
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        Meses = Inicio < GastoService.InicioApp ? new() : await gastos.MesesDelAnio(Anio);
        Saldos = await gastos.Saldos(Anio);
        Aporte = await gastos.AporteDe(Inicio);
        ImporteAporte = await gastos.ImporteAporte();
    }

    // Gastos es de Javi y Raquel (el resto ya no pasa del filtro de Program.cs)
    bool Puede => User.EsAdmin() || User.IsInRole(nameof(Rol.Raquel));
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    static bool Vale(int anio, int mes) => anio is >= 2000 and <= 2100 && mes is >= 1 and <= 12;
    IActionResult Volver(int anio, int mes) => Redirect($"/Gastos?anio={anio}&mes={mes}#cuentas");

    public async Task<IActionResult> OnPostSaldar(int anio, int mes, string? visto)
    {
        if (!Puede) return Forbid();
        if (!Vale(anio, mes) || !decimal.TryParse(visto, NumberStyles.Number, CultureInfo.InvariantCulture, out var v)) return BadRequest();
        if (!await gastos.Saldar(anio, v, Yo) && GastoService.Acumulado(await gastos.MesesDelAnio(anio), await gastos.Saldos(anio)) != 0)
            TempData["Gastos"] = "El acumulado ha cambiado mientras lo mirabas. No se ha saldado nada: revisa el importe.";
        return Volver(anio, mes);
    }

    public async Task<IActionResult> OnPostDeshacerSaldo(int anio, int mes, string? id)
    {
        if (!Puede) return Forbid();
        if (!Vale(anio, mes)) return BadRequest();
        await gastos.DeshacerSaldo(anio, id ?? "");
        return Volver(anio, mes);
    }

    public async Task<IActionResult> OnPostAporte(int anio, int mes, bool quitar)
    {
        if (!Puede) return Forbid();
        if (!Vale(anio, mes)) return BadRequest();
        var m = new DateOnly(anio, mes, 1);
        if (quitar) await gastos.DeshacerAporte(m); else await gastos.Apuntar(m);
        return Volver(anio, mes);
    }
}
