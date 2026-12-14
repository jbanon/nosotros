using System.Text.Json;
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
    public async Task<List<MesCompra>> MesesDelAnio(int anio, DateOnly? dia = null)
    {
        var objetivo = await config.GetDecimal(ConfigClaves.ObjetivoCompra, 350);
        var hoy = dia ?? Reloj.Hoy; var mesHoy = new DateOnly(hoy.Year, hoy.Month, 1);
        var ini = new DateOnly(anio, 1, 1); var fin = ini.AddYears(1);
        var mov = await db.Gastos.Where(g => g.Tipo == TipoGasto.Compra && g.Fecha >= ini && g.Fecha < fin).Select(g => new { g.Fecha.Month, g.Importe }).ToListAsync();
        var r = new List<MesCompra>();
        for (var d = ini < InicioApp ? InicioApp : ini; d < fin && d <= mesHoy; d = d.AddMonths(1))
            r.Add(new(d, mov.Where(x => x.Month == d.Month).Sum(x => x.Importe), objetivo, d == mesHoy));
        return r;
    }

    /// <summary>Acumulado del año: la suma de las diferencias de los meses ya cerrados, menos lo que ya se ha saldado.</summary>
    public static decimal Acumulado(IEnumerable<MesCompra> meses, IEnumerable<Saldo> saldos) =>
        Math.Round(meses.Where(m => !m.EnCurso).Sum(m => m.Diferencia) - saldos.Sum(s => s.Importe), 2);

    // ---------- Saldar (Javier, 2026-12-14). Config `gastos:saldos:{año}`: la lista, del más antiguo al más nuevo ----------

    /// <summary>Importe con el signo del acumulado: positivo, Raquel se lo da a Javi; negativo, al revés.</summary>
    public record Saldo(string Id, DateOnly Fecha, decimal Importe, int Quien);

    /// <summary>De uno en uno: un doble toque encuentra el acumulado ya a cero.</summary>
    static readonly SemaphoreSlim candado = new(1, 1);
    static string ClaveSaldos(int anio) => $"gastos:saldos:{anio}";
    static string ClaveAporte(DateOnly mes) => $"gastos:aporte:{mes:yyyy-MM}";

    public async Task<List<Saldo>> Saldos(int anio) => Lee<List<Saldo>>(await config.Get(ClaveSaldos(anio))) ?? new();
    static T? Lee<T>(string json) => json == "" ? default : JsonSerializer.Deserialize<T>(json);

    /// <summary>Deja a cero el acumulado del año. El importe se calcula aquí; `visto` es el que se confirmó en pantalla:
    /// si entre tanto ha cambiado (o ya se saldó), no se apunta nada y devuelve false.</summary>
    public async Task<bool> Saldar(int anio, decimal visto, int quien, DateOnly? dia = null)
    {
        var hoy = dia ?? Reloj.Hoy;
        if (anio < InicioApp.Year || anio > hoy.Year) return false;
        await candado.WaitAsync();
        try
        {
            var saldos = await Saldos(anio);
            var acu = Acumulado(await MesesDelAnio(anio, hoy), saldos);
            if (acu == 0 || acu != visto) return false;
            saldos.Add(new(Guid.NewGuid().ToString("N"), hoy, acu, quien));
            await config.Set(ClaveSaldos(anio), JsonSerializer.Serialize(saldos));
            return true;
        }
        finally { candado.Release(); }
    }

    /// <summary>Quita el último saldo del año, y solo si es el que se veía (un doble toque no quita dos).</summary>
    public async Task<bool> DeshacerSaldo(int anio, string id)
    {
        await candado.WaitAsync();
        try
        {
            var saldos = await Saldos(anio);
            if (saldos.Count == 0 || saldos[^1].Id != id) return false;
            saldos.RemoveAt(saldos.Count - 1);
            await config.Set(ClaveSaldos(anio), JsonSerializer.Serialize(saldos));
            return true;
        }
        finally { candado.Release(); }
    }

    // ---------- Los 1.200 de cada mes: solo una anotación, fuera de todas las cuentas. Config `gastos:aporte:{aaaa-mm}` ----------

    public record Aporte(DateOnly Fecha, decimal Importe);

    public async Task<Aporte?> AporteDe(DateOnly mes) => Lee<Aporte>(await config.Get(ClaveAporte(mes)));
    public async Task<decimal> ImporteAporte() =>
        await config.GetDecimal(ConfigClaves.ImporteVeva, 300) + await config.GetDecimal(ConfigClaves.ImporteHipoteca, 900);
    /// <summary>Se apunta desde el inicio de la app hasta el mes actual.</summary>
    public static bool PuedeAporte(DateOnly mes, DateOnly hoy) => mes >= InicioApp && mes <= hoy;

    /// <summary>Uno por mes: si ya está, se queda como estaba.</summary>
    public async Task Apuntar(DateOnly mes, DateOnly? dia = null)
    {
        var hoy = dia ?? Reloj.Hoy;
        if (!PuedeAporte(mes, hoy)) return;
        await candado.WaitAsync();
        try
        {
            if (await AporteDe(mes) == null) await config.Set(ClaveAporte(mes), JsonSerializer.Serialize(new Aporte(hoy, await ImporteAporte())));
        }
        finally { candado.Release(); }
    }

    public async Task DeshacerAporte(DateOnly mes)
    {
        await candado.WaitAsync();
        try { if (await AporteDe(mes) != null) await config.Set(ClaveAporte(mes), ""); }
        finally { candado.Release(); }
    }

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
