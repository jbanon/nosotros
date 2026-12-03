using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Gastos;

public class HistoricoModel(GastoService gastos, ConfigService config) : PageModel
{
    public List<GastoService.ResumenMes> Meses { get; set; } = new();
    public decimal Objetivo { get; set; }
    /// <summary>Balance de cada año (lo puesto menos lo acordado, mes a mes), por año.</summary>
    public Dictionary<int, List<GastoService.SaldoMes>> Balance { get; } = new();
    public GastoService.SaldoMes? SaldoDe(GastoService.ResumenMes m) => Balance.GetValueOrDefault(m.Anio)?.FirstOrDefault(b => b.Mes == m.Inicio);

    public async Task OnGet()
    {
        var hoy = Reloj.Hoy;
        await gastos.AsegurarFijos(hoy.Year, hoy.Month);
        Meses = await gastos.Historico();
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        foreach (var a in Meses.Select(m => m.Anio).Distinct()) Balance[a] = await gastos.Balance(a);
    }
}
