using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Gastos;

/// <summary>Histórico de la compra: por año, cada mes con su diferencia frente al objetivo y el acumulado (Javier, 2026-12-03).</summary>
public class HistoricoModel(GastoService gastos, ConfigService config) : PageModel
{
    public decimal Objetivo { get; set; }
    /// <summary>Años con sus meses, del más reciente al más antiguo.</summary>
    public List<(int Anio, List<GastoService.MesCompra> Meses)> Anios { get; } = new();

    public async Task OnGet()
    {
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        for (var a = Reloj.Hoy.Year; a >= GastoService.InicioApp.Year; a--) Anios.Add((a, await gastos.MesesDelAnio(a)));
    }
}
