using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Gastos;

public class HistoricoModel(GastoService gastos, ConfigService config) : PageModel
{
    public List<GastoService.ResumenMes> Meses { get; set; } = new();
    public decimal Objetivo { get; set; }
    /// <summary>Por mes: lo que pone Raquel en la hipoteca (compra de más del mes anterior), para enseñar costes de verdad.</summary>
    public Dictionary<(int, int), decimal> PagoRaquel { get; } = new();
    public decimal Costes(GastoService.ResumenMes m) => m.Total + PagoRaquel.GetValueOrDefault((m.Anio, m.Mes));
    public decimal CosteHipoteca(GastoService.ResumenMes m) => m.Hipoteca + PagoRaquel.GetValueOrDefault((m.Anio, m.Mes));

    public async Task OnGet()
    {
        var hoy = Reloj.Hoy;
        await gastos.AsegurarFijos(hoy.Year, hoy.Month);
        Meses = await gastos.Historico();
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        var hipo = await config.GetDecimal(ConfigClaves.ImporteHipoteca, 900);
        foreach (var m in Meses.Where(m => m.Inicio >= GastoService.InicioApp))
        {
            var ant = m.Inicio.AddMonths(-1);
            var prev = Meses.FirstOrDefault(x => x.Anio == ant.Year && x.Mes == ant.Month);
            if (prev != null && prev.Compra > Objetivo) PagoRaquel[(m.Anio, m.Mes)] = Math.Min(hipo, prev.Compra - Objetivo);
        }
    }
}
