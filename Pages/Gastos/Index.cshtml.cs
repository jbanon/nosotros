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
    /// <summary>Meses del año hasta el que se ve, con su compra frente al objetivo.</summary>
    public List<GastoService.MesCompra> Meses { get; set; } = new();
    public decimal Acumulado => GastoService.Acumulado(Meses);
    /// <summary>El mes que se ve ya está cerrado (cuenta en el acumulado).</summary>
    public bool Cerrado => Meses.Any(m => m.Mes == Inicio && !m.EnCurso);
    /// <summary>Nota (Javier, 2026-12-03): además de la compra, Javi da 1.200 al mes (asistenta 300 + hipoteca 900). No entra en el cálculo.</summary>
    public decimal Asistenta { get; set; }
    public decimal Hipoteca { get; set; }

    public async Task OnGet(int? anio, int? mes)
    {
        var hoy = Reloj.Hoy;
        Anio = anio ?? hoy.Year; Mes = mes ?? hoy.Month;
        Lista = await gastos.DelMes(Anio, Mes);
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        Meses = (await gastos.MesesDelAnio(Anio)).Where(m => m.Mes <= Inicio).ToList();
        Asistenta = await config.GetDecimal(ConfigClaves.ImporteVeva, 300);
        Hipoteca = await config.GetDecimal(ConfigClaves.ImporteHipoteca, 900);
    }
}
