using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Gastos;

public class IndexModel(GastoService gastos, ConfigService config) : PageModel
{
    public int Anio { get; set; }
    public int Mes { get; set; }
    public List<Gasto> Lista { get; set; } = new();
    public decimal Objetivo { get; set; }
    public decimal Compra => Lista.Where(g => g.Tipo == TipoGasto.Compra).Sum(g => g.Importe);
    public decimal Veva => Lista.Where(g => g.Tipo == TipoGasto.Veva).Sum(g => g.Importe) + (Prevision ? VevaPrev : 0);
    public decimal Hipoteca => Lista.Where(g => g.Tipo == TipoGasto.Hipoteca).Sum(g => g.Importe) + (Prevision ? HipotecaPrev : 0);
    /// <summary>Vista de contable (Javier, 2026-12-03): costes y pagos con su total; Javi lo paga todo.</summary>
    public decimal TotalCostes => Veva + Hipoteca + Compra;
    /// <summary>Lo acordado de Javi: asistenta + hipoteca + objetivo de compra.</summary>
    public decimal Acordado { get; set; }
    public decimal AcordadoVeva { get; set; }
    public decimal AcordadoHipoteca { get; set; }
    /// <summary>Balance del año hasta el mes que se ve (lo que la compra sube o baja de 350 se acumula).</summary>
    public List<GastoService.SaldoMes> Balance { get; set; } = new();
    /// <summary>Mes que aún no ha empezado: los fijos se muestran como previsión (se apuntan el día 1).</summary>
    public bool Prevision { get; set; }
    public decimal VevaPrev { get; set; }
    public decimal HipotecaPrev { get; set; }
    public DateOnly Inicio => new(Anio, Mes, 1);

    // ---------- Contabilidad (Javier, 2026-12-03: «como contabilidad pura y dura de una empresa») ----------
    // La casa es la empresa. El día 1 se devenga la aportación acordada de Javi (cargo en la 551 contra la 118) y lo que
    // Javi paga por cuenta de la casa se abona en la 551. Saldo de la 551 = balance del año: acreedor = a favor de Javi.
    public const string CtaAsistenta = "629 Servicio doméstico (asistenta)";
    public const string CtaHipoteca = "170 Préstamo hipotecario (cuota)";
    public const string CtaCompras = "600 Compras (súper)";
    public const string CtaJavi = "551 Cuenta corriente con Javi";
    public const string CtaAportacion = "118 Aportaciones de socios";
    public record Linea(string Cuenta, decimal Debe, decimal Haber);
    public record Asiento(int N, DateOnly Fecha, string Concepto, List<Linea> Lineas);
    /// <summary>Libro diario del mes: el devengo de la aportación acordada (día 1) y un asiento por movimiento.</summary>
    public List<Asiento> Diario { get; } = new();

    void Asentar()
    {
        int n = 0;
        if (Balance.Any(b => b.Mes == Inicio))
            Diario.Add(new(++n, Inicio, "Aportación acordada de Javi", [new(CtaJavi, Acordado, 0), new(CtaAportacion, 0, Acordado)]));
        foreach (var g in Lista.OrderBy(g => g.Fecha).ThenBy(g => g.Tipo != TipoGasto.Veva).ThenBy(g => g.Id))
        {
            var (cta, concepto) = g.Tipo switch
            {
                TipoGasto.Veva => (CtaAsistenta, "Asistenta"),
                TipoGasto.Hipoteca => (CtaHipoteca, "Cuota de la hipoteca"),
                _ => (CtaCompras, string.IsNullOrWhiteSpace(g.Nota) ? "Compra" : $"Compra · {g.Nota}"),
            };
            Diario.Add(new(++n, g.Fecha, concepto, [new(cta, g.Importe, 0), new(CtaJavi, 0, g.Importe)]));
        }
    }

    public async Task OnGet(int? anio, int? mes)
    {
        var hoy = Reloj.Hoy;
        Anio = anio ?? hoy.Year; Mes = mes ?? hoy.Month;
        await gastos.AsegurarFijos(Anio, Mes);
        Lista = await gastos.DelMes(Anio, Mes);
        Objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        var (v, h, c) = await gastos.Acordado();
        Acordado = v + h + c; AcordadoVeva = v; AcordadoHipoteca = h;
        Balance = (await gastos.Balance(Anio)).Where(b => b.Mes <= Inicio).ToList();
        if (!Lista.Any(g => g.EsFijo) && Inicio == new DateOnly(hoy.Year, hoy.Month, 1).AddMonths(1) && Inicio >= GastoService.InicioApp)
        {
            Prevision = true; VevaPrev = v; HipotecaPrev = h;
        }
        Asentar();
    }
}
