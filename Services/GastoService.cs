using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

public class GastoService(AppDb db, ConfigService config)
{
    /// <summary>Primer mes de la app: antes, todo en blanco (sin fijos automáticos).</summary>
    public static readonly DateOnly InicioApp = new(2026, 11, 1);

    /// <summary>Un mes de compra frente al objetivo (Javier, 2026-12-03: solo compra; lo que sube o baja de 350 se acumula).</summary>
    public record MesCompra(DateOnly Mes, decimal Compra, decimal Objetivo, bool EnCurso)
    {
        /// <summary>Positivo: Javi puso de más; negativo: de menos.</summary>
        public decimal Diferencia => Compra - Objetivo;
    }

    /// <summary>
    /// Meses del año desde el inicio de la app hasta el actual, con su compra. El cálculo se hace al CERRAR cada mes:
    /// el mes en curso sale con lo que lleva, pero no suma al acumulado. El acumulado empieza en 0 cada 1 de enero.
    /// </summary>
    public async Task<List<MesCompra>> MesesDelAnio(int anio)
    {
        var objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        var hoy = Reloj.Hoy; var mesHoy = new DateOnly(hoy.Year, hoy.Month, 1);
        var ini = new DateOnly(anio, 1, 1); var fin = ini.AddYears(1);
        var mov = await db.Gastos.Where(g => g.Tipo == TipoGasto.Compra && g.Fecha >= ini && g.Fecha < fin).Select(g => new { g.Fecha.Month, g.Importe }).ToListAsync();
        var r = new List<MesCompra>();
        for (var d = ini < InicioApp ? InicioApp : ini; d < fin && d <= mesHoy; d = d.AddMonths(1))
            r.Add(new(d, mov.Where(x => x.Month == d.Month).Sum(x => x.Importe), objetivo, d == mesHoy));
        return r;
    }

    /// <summary>Acumulado del año: la suma de las diferencias de los meses ya cerrados.</summary>
    public static decimal Acumulado(IEnumerable<MesCompra> meses) => meses.Where(m => !m.EnCurso).Sum(m => m.Diferencia);

    public record ResumenMes(int Anio, int Mes, decimal Compra, int Movimientos)
    {
        public DateOnly Inicio => new(Anio, Mes, 1);
    }

    /// <summary>Un resumen por cada mes con compras, del más reciente al más antiguo.</summary>
    public async Task<List<ResumenMes>> Historico()
    {
        var todos = await db.Gastos.Where(g => g.Tipo == TipoGasto.Compra).Select(g => new { g.Fecha.Year, g.Fecha.Month, g.Importe }).ToListAsync();
        return todos.GroupBy(g => (g.Year, g.Month))
            .Select(gr => new ResumenMes(gr.Key.Year, gr.Key.Month, gr.Sum(x => x.Importe), gr.Count()))
            .OrderByDescending(r => r.Anio).ThenByDescending(r => r.Mes).ToList();
    }

    public Task<List<Gasto>> DelMes(int anio, int mes)
    {
        var ini = new DateOnly(anio, mes, 1);
        var fin = ini.AddMonths(1);
        return db.Gastos.Include(g => g.Lineas).Where(g => g.Tipo == TipoGasto.Compra && g.Fecha >= ini && g.Fecha < fin)
                        .OrderByDescending(g => g.Fecha).ThenByDescending(g => g.Creado).ToListAsync();
    }
}
