using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

public class GastoService(AppDb db, ConfigService config)
{
    /// <summary>Primer mes de la app: antes, todo en blanco (sin fijos automáticos).</summary>
    public static readonly DateOnly InicioApp = new(2026, 11, 1);

    /// <summary>Crea los fijos del mes la primera vez que se visita (solo meses entre el inicio de la app y el actual).</summary>
    public async Task AsegurarFijos(int anio, int mes)
    {
        var hoy = Reloj.Hoy;
        if (anio * 100 + mes > hoy.Year * 100 + hoy.Month) return;
        if (anio * 100 + mes < InicioApp.Year * 100 + InicioApp.Month) return;
        if (!await db.MesesInicializados.AnyAsync(m => m.Anio == anio && m.Mes == mes)) await CrearFijos(anio, mes);
    }

    /// <summary>Lo acordado que pone Javi cada mes: asistenta + hipoteca + objetivo de compra (300 + 900 + 350 = 1.550).</summary>
    public async Task<(decimal Veva, decimal Hipoteca, decimal Compra)> Acordado() =>
        (await config.GetDecimal(ConfigClaves.ImporteVeva, 300), await config.GetDecimal(ConfigClaves.ImporteHipoteca, 900),
         await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350));

    /// <summary>Un mes del balance: lo que ha puesto Javi (todos los movimientos) frente a lo acordado.</summary>
    public record SaldoMes(DateOnly Mes, decimal Puesto, decimal Acordado, bool EnCurso)
    {
        /// <summary>Positivo: a favor de Javi (puso de más); negativo: en contra.</summary>
        public decimal Diferencia => Puesto - Acordado;
    }

    /// <summary>
    /// Balance del año (Javier, 2026-12-03): lo que la compra suba o baje del objetivo se acumula y se liquida
    /// a final de año. Se calcula como lo puesto menos lo acordado de cada mes ya empezado, así cuadra aunque un
    /// fijo se haya editado (p. ej. la hipoteca de diciembre de 2026, que salió con el descuento antiguo).
    /// </summary>
    public async Task<List<SaldoMes>> Balance(int anio)
    {
        var (v, h, c) = await Acordado();
        var hoy = Reloj.Hoy; var mesHoy = new DateOnly(hoy.Year, hoy.Month, 1);
        var ini = new DateOnly(anio, 1, 1); var fin = ini.AddYears(1);
        var meses = await db.MesesInicializados.Where(m => m.Anio == anio).Select(m => m.Mes).ToListAsync();
        var mov = await db.Gastos.Where(g => g.Fecha >= ini && g.Fecha < fin).Select(g => new { g.Fecha.Month, g.Importe }).ToListAsync();
        return meses.Distinct().Select(m => new DateOnly(anio, m, 1)).Where(d => d >= InicioApp && d <= mesHoy).OrderBy(d => d)
            .Select(d => new SaldoMes(d, mov.Where(x => x.Month == d.Month).Sum(x => x.Importe), v + h + c, d == mesHoy)).ToList();
    }

    async Task CrearFijos(int anio, int mes)
    {
        var veva = await config.GetDecimal(ConfigClaves.ImporteVeva, 300);
        var hipo = await config.GetDecimal(ConfigClaves.ImporteHipoteca, 900);
        var f = new DateOnly(anio, mes, 1);
        db.Gastos.Add(new Gasto { Fecha = f, Tipo = TipoGasto.Veva, Importe = veva, EsFijo = true, Nota = "Fijo del mes" });
        db.Gastos.Add(new Gasto { Fecha = f, Tipo = TipoGasto.Hipoteca, Importe = hipo, EsFijo = true, Nota = "Fijo del mes" });
        db.MesesInicializados.Add(new MesInicializado { Anio = anio, Mes = mes });
        await db.SaveChangesAsync();
    }

    public record ResumenMes(int Anio, int Mes, decimal Compra, decimal Veva, decimal Hipoteca, int Movimientos)
    {
        public decimal Total => Compra + Veva + Hipoteca;
        public DateOnly Inicio => new(Anio, Mes, 1);
    }

    /// <summary>Un resumen por cada mes con movimientos, del más reciente al más antiguo.</summary>
    public async Task<List<ResumenMes>> Historico()
    {
        var todos = await db.Gastos.Select(g => new { g.Fecha.Year, g.Fecha.Month, g.Tipo, g.Importe }).ToListAsync();
        return todos.GroupBy(g => (g.Year, g.Month))
            .Select(gr => new ResumenMes(gr.Key.Year, gr.Key.Month,
                gr.Where(x => x.Tipo == TipoGasto.Compra).Sum(x => x.Importe),
                gr.Where(x => x.Tipo == TipoGasto.Veva).Sum(x => x.Importe),
                gr.Where(x => x.Tipo == TipoGasto.Hipoteca).Sum(x => x.Importe),
                gr.Count()))
            .OrderByDescending(r => r.Anio).ThenByDescending(r => r.Mes).ToList();
    }

    public Task<List<Gasto>> DelMes(int anio, int mes)
    {
        var ini = new DateOnly(anio, mes, 1);
        var fin = ini.AddMonths(1);
        return db.Gastos.Include(g => g.Lineas).Where(g => g.Fecha >= ini && g.Fecha < fin)
                        .OrderByDescending(g => g.Fecha).ThenByDescending(g => g.Creado).ToListAsync();
    }
}
