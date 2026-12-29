using System.Security.Claims;
using System.Text.Json;
using Love.Data;
using Love.Models;
using Love.Pages.Juegos;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// «Nuestro 2026» (Javier, 2026-12-27): el resumen del año de cada uno, en historias animadas (/Juegos/Resumen). Aquí se cuentan los datos,
/// siempre de lo que la app ha guardado de verdad: lo que no hay, no sale. Como los récords no llevan año, al empezar 2027 se guarda una foto
/// de toda la casa en Config["resumen:2026"] (<see cref="ResumenProgramador"/>) y desde entonces manda esa foto.
/// Los textos y las pantallas están en <see cref="ResumenPantallas"/>.
/// </summary>
public class ResumenAnual(AppDb db, ConfigService cfg, Marcas marcas, Briskas briskas, PuzzleCasa puzzle, Briskabola bola, CriptofrasesCasa criptos,
    Marrones marrones, Borron borron, Cuescos cuescos, ILogger<ResumenAnual> log)
{
    public const int Anio = 2026;
    /// <summary>Se abre a todos el 31 y la tarjeta está en las portadas hasta el 15 de enero; luego se queda en Juegos y en Récords.</summary>
    public static readonly DateOnly Desde = new(2026, 12, 31), PortadaHasta = new(2027, 1, 15);
    static readonly DateTime Cierre = new(Anio + 1, 1, 1);
    public const string Clave = "resumen:2026";

    public static bool EnPortada(DateOnly dia) => dia >= Desde && dia <= PortadaHasta;
    /// <summary>¿Lo tiene ya esta persona? Javi, siempre (vista previa); los invitados, nunca.</summary>
    public static bool Puede(ClaimsPrincipal u) => u.Identity?.IsAuthenticated == true && !u.EsInvitado() && (u.EsAdmin() || Reloj.Hoy >= Desde);

    // ---------- Lo que se guarda ----------
    public record Jugado(string Juego, string Emoji, int N);
    public record Record(string Juego, int Valor, string? Fecha, bool DeLaCasa);
    public class Datos
    {
        public int Partidas { get; set; }
        public List<Jugado> Juegos { get; set; } = [];
        public int Dias { get; set; }
        public int Racha { get; set; }
        public List<Record> Records { get; set; } = [];
        public int Murdokus { get; set; }
        public int Criptofrases { get; set; }
        public int Ajedrez { get; set; }
        public int LetrasCrucigrama { get; set; }
        public int Marrones { get; set; }
        public int Cartas { get; set; }
        public int CapitulosBorron { get; set; }
        public int Tiradas { get; set; }
        public int Seises { get; set; }
        public List<string> Briskas { get; set; } = [];
        public int Puzzles { get; set; }
        public int PiezasCasa { get; set; }
        public int PantallasBola { get; set; }
        public int PantallasCaos { get; set; }
        public int CriasBolsillo { get; set; }
        public Dictionary<int, int> CaraACara { get; set; } = [];   // con quién → partidas
        public int DuelosGanados { get; set; }
        public int Galas { get; set; }
        public int GalasGanadas { get; set; }
        public int Pildoras { get; set; }
        // Solo Raquel
        public int Obras { get; set; }
        public int Capitulos { get; set; }
        public List<int> Cuadros { get; set; } = [];                // ids de obras vistas, las favoritas primero
        public List<int> Casillas { get; set; } = [];               // días del adviento abiertos
        public int CasillasResueltas { get; set; }
        public int Corazones { get; set; }
        // Solo Javi
        public int ObrasColgadas { get; set; }
        public int CapitulosColgados { get; set; }
        public int CasillasPreparadas { get; set; }
        public int FrasesVinetas { get; set; }
        // Los dos
        public int IdeasPedidas { get; set; }
        public int IdeasHechas { get; set; }
        public int Pelis { get; set; }
        public int Lecturas { get; set; }
        public int Recetas { get; set; }
    }
    public class Foto
    {
        public string? Fecha { get; set; }                          // null: aún se cuenta en vivo
        public Dictionary<int, Datos> Gente { get; set; } = [];
        public int PiezasCasa { get; set; }
        public bool PuzzleCasa { get; set; }
        public int Galas { get; set; }
        public int CaraACara { get; set; }
    }

    static readonly SemaphoreSlim turno = new(1, 1);
    static Foto? fija;   // la foto ya guardada no cambia

    /// <summary>La casa entera: la foto guardada o, hasta que acabe el año, la cuenta en vivo.</summary>
    public async Task<Foto> Ver()
    {
        if (fija != null) return fija;
        await turno.WaitAsync();
        try
        {
            if (fija != null) return fija;
            Foto? f = null; var rota = false;
            if (await cfg.Get(Clave) is { Length: > 0 } v)
                try { f = JsonSerializer.Deserialize<Foto>(v); }
                catch (JsonException e) { rota = true; log.LogError(e, "Nuestro 2026: no se puede leer la foto guardada en {Clave}; se cuenta en vivo", Clave); }
            if (f != null) return fija = f;
            f = await Contar();
            if (rota || Reloj.Ahora < Cierre) return f;   // la rota no se pisa: quizá se pueda recuperar a mano
            f.Fecha = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm");
            await cfg.Set(Clave, JsonSerializer.Serialize(f));
            return fija = f;
        }
        finally { turno.Release(); }
    }

    /// <summary>Falta para la foto (cero o menos: ya toca).</summary>
    public static TimeSpan Falta => Cierre - Reloj.Ahora;

    // ---------- La cuenta ----------
    /// <summary>Los juegos con varias marcas (cada baño de Bripulgosa, cada tamaño de puzzle…) cuentan como uno. Null: no es una partida, sino un tiempo de mundo.</summary>
    static (string Nombre, string Emoji)? Familia(string k) => k switch
    {
        "bumpy1" or "bumpy2" or "bumpy3" => null,
        "bumpy" => ("Briskabola", "🏀"),
        _ when k.StartsWith("bripulgosa") => ("Bripulgosa", "🫧"),
        _ when k.StartsWith("pelotazo") => ("Caos familiar", "💥"),
        _ when k.StartsWith("puzzle") => ("Puzzle", "🧩"),
        _ => Marcas.Buscar(k) is { } j ? (j.Nombre, j.Emoji) : Marcas.Duelos.FirstOrDefault(d => d.Id == k) is { } d ? (d.Nombre, d.Emoji) : null,
    };

    async Task<Foto> Contar()
    {
        DateTime ini = new(Anio, 1, 1, 0, 0, 0, DateTimeKind.Utc), fin = ini.AddYears(1);
        DateOnly d0 = new(Anio, 1, 1), d1 = new(Anio, 12, 31);
        var gente = await db.Usuarios.AsNoTracking().Where(u => u.Rol != Rol.Invitado).ToListAsync();
        var ids = gente.Select(u => u.Id).ToHashSet();
        var foto = new Foto();
        var clasif = await marcas.Clasificaciones(ids);
        var duelos = await marcas.Marcadores();
        var jugadas = await marcas.Jugadas(ids, clasif, duelos);
        var murdokus = await marcas.Murdokus();
        var casa = await puzzle.Ver();
        var galas = Fiesta.LeerGalas(await cfg.Get(Fiesta.ClaveGalas)).Where(g => g.Fecha.Year == Anio).ToList();
        var mundos = bola.Mundos().SelectMany(m => m.Pantallas).Select(p => p.Id).ToHashSet();
        var letras = await Letras(ini, fin);
        foto.PiezasCasa = casa.Puestas.Count; foto.PuzzleCasa = casa.Fin != null; foto.Galas = galas.Count;

        foreach (var u in gente)
        {
            var d = foto.Gente[u.Id] = new Datos();
            var f = await marcas.FichaDe(u.Id); var da = await marcas.DadosDe(u.Id);
            foreach (var g in galas) { if (g.Ranking.Any(r => r.Id == u.Id)) d.Galas++; if (g.Ganadores.Contains(u.Id)) d.GalasGanadas++; }
            d.Juegos = jugadas[u.Id].Where(x => x.Value > 0).Select(x => (F: Familia(x.Key), N: x.Value)).Where(x => x.F != null)
                .Append((F: ("La Gran Fiesta", "🎉"), N: d.Galas)).Where(x => x.N > 0).GroupBy(x => x.F!.Value)
                .Select(g => new Jugado(g.Key.Nombre, g.Key.Emoji, g.Sum(x => x.N))).OrderByDescending(x => x.N).ThenBy(x => x.Juego).ToList();
            d.Partidas = d.Juegos.Sum(x => x.N); d.Dias = f.Dias; d.Racha = f.RachaMax;
            d.Records = clasif.Where(x => x.Key != "ruta").SelectMany(x => x.Value.Select((fila, i) => (x.Key, fila, Primero: i == 0 && x.Value.Count > 1)))
                .Where(x => x.fila.U == u.Id).OrderByDescending(x => x.Primero).ThenByDescending(x => x.fila.Partidas).Take(8)
                .Select(x => new Record(x.Key, x.fila.Valor, x.fila.Fecha, x.Primero)).ToList();
            d.Murdokus = murdokus.GetValueOrDefault(u.Id);
            d.Ajedrez = await Ajedrez(u.Id);
            d.LetrasCrucigrama = letras.GetValueOrDefault(u.Id);
            var mr = await marrones.De(u.Id); d.Marrones = mr.Hechos.Count; d.Cartas = mr.Cartas.Count;
            d.CapitulosBorron = (await borron.De(u.Id)).Caps.Count;
            d.Tiradas = da.T; d.Seises = da.S;
            d.Briskas = (await briskas.Desbloqueadas(u.Id)).Distinct().Where(b => !MundoBriska.Cerrado("briska:" + b)).ToList();   // las de una parada cerrada son sorpresa
            d.Puzzles = new[] { "puzzle16", "puzzle36", "puzzle64" }.Sum(k => f.J.GetValueOrDefault(k)?.E ?? 0);
            d.PiezasCasa = casa.Puestas.Values.Count(x => x == u.Id);
            d.PantallasBola = (await bola.Progreso(u.Id)).Keys.Count(mundos.Contains);
            d.PantallasCaos = f.J.Count(x => x.Key.StartsWith("pelotazo") && x.Value.F != null);
            d.CriasBolsillo = BolsilloModel.Criadas(await cfg.Get($"bolsillo:{u.Id}")).Values.Sum();
            d.Pildoras = await db.PildoraEntregas.CountAsync(e => e.UsuarioId == u.Id && e.Creada >= ini && e.Creada < fin);
            if (u.Rol is Rol.Admin or Rol.Raquel) await DeLosDos(u, d, ini, fin, d0, d1);
        }
        foreach (var c in duelos.Values.SelectMany(x => x))
        {
            var n = c.VA + c.VB + c.Empates; if (ids.Contains(c.A) || ids.Contains(c.B)) foto.CaraACara += n;
            foreach (var (yo, otro, v) in new[] { (c.A, c.B, c.VA), (c.B, c.A, c.VB) })
                if (foto.Gente.TryGetValue(yo, out var d)) { d.DuelosGanados += v; if (ids.Contains(otro)) d.CaraACara[otro] = d.CaraACara.GetValueOrDefault(otro) + n; }
        }
        return foto;
    }

    /// <summary>Lo de Javi y Raquel: arte, adviento, viñetas y las cosas de casa. Lo de Arte, adviento y viñetas solo se marca como visto cuando entra Raquel.</summary>
    async Task DeLosDos(Usuario u, Datos d, DateTime ini, DateTime fin, DateOnly d0, DateOnly d1)
    {
        d.Criptofrases = (await criptos.Resueltas(cfg, u.Id)).Count;
        var adviento = await db.Adviento.AsNoTracking().Where(c => c.Anio == Anio).ToListAsync();
        var hoy = Reloj.Hoy < d1 ? Reloj.Hoy : d1;
        if (u.Rol == Rol.Raquel)
        {
            var vistas = await db.Obras.AsNoTracking().Where(o => o.VistaEl >= ini && o.VistaEl < fin).OrderByDescending(o => o.Favorita).ThenByDescending(o => o.VistaEl)
                .Select(o => new { o.Id, ConImagen = o.ReducidaPath != null || o.ImagenPath != null }).ToListAsync();
            d.Obras = vistas.Count; d.Cuadros = vistas.Where(o => o.ConImagen).Take(6).Select(o => o.Id).ToList();
            d.Capitulos = await db.Capitulos.CountAsync(c => c.VistoEl >= ini && c.VistoEl < fin);
            d.Casillas = adviento.Where(c => c.AbiertaEl != null).Select(c => c.Dia).Order().ToList(); d.CasillasResueltas = adviento.Count(c => c.Resuelta);
            d.Murdokus += adviento.Count(c => c.Tipo == TipoCasilla.Murdoku && c.Resuelta);
            d.Criptofrases += adviento.Count(c => c.Tipo == TipoCasilla.Criptofrase && c.Resuelta);
            d.Corazones = await db.VinetaDias.Where(v => v.Fecha >= d0 && v.Fecha <= d1).SumAsync(v => v.Corazones);
            d.Lecturas = await db.Lecturas.CountAsync(l => l.LeidaEl >= ini && l.LeidaEl < fin);
        }
        else
        {
            d.ObrasColgadas = await db.Obras.CountAsync(o => o.Activa && o.Publicacion >= d0 && o.Publicacion <= hoy);
            d.CapitulosColgados = await db.Capitulos.CountAsync(c => c.Activo && c.Publicacion >= d0 && c.Publicacion <= hoy);
            d.CasillasPreparadas = adviento.Count;
            d.FrasesVinetas = await db.Vinetas.CountAsync(v => v.FraseMia != null && v.FraseMia != "");
        }
        d.IdeasPedidas = await db.Ideas.CountAsync(i => i.Autor == u.Nombre && i.Creada >= ini && i.Creada < fin);
        d.IdeasHechas = await db.Ideas.CountAsync(i => i.HechaEl >= ini && i.HechaEl < fin);
        d.Pelis = await db.Peliculas.CountAsync(p => p.VistaEl >= ini && p.VistaEl < fin);
        d.Recetas = await db.SemanaRecetas.Where(s => s.Semana.LunesInicio >= d0 && s.Semana.LunesInicio <= hoy).Select(s => s.RecetaId).Distinct().CountAsync();
    }

    async Task<int> Ajedrez(int u)
    {
        try { return JsonSerializer.Deserialize<List<string>>(await cfg.Get($"ajedrez:{u}", "[]"))?.Distinct().Count() ?? 0; } catch (JsonException) { return 0; }
    }

    /// <summary>Letras que ha puesto cada uno en los crucigramas compartidos.</summary>
    async Task<Dictionary<int, int>> Letras(DateTime ini, DateTime fin)
    {
        var r = new Dictionary<int, int>();
        foreach (var estado in await db.CrucigramaPartidas.Where(c => c.Actualizado >= ini && c.Actualizado < fin).Select(c => c.Estado).ToListAsync())
            try
            {
                using var j = JsonDocument.Parse(estado);
                if (j.RootElement.TryGetProperty("letras", out var l) && l.ValueKind == JsonValueKind.Object)
                    foreach (var x in l.EnumerateObject()) { var q = x.Value[1].GetInt32(); r[q] = r.GetValueOrDefault(q) + 1; }
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException or IndexOutOfRangeException) { }   // un estado raro no rompe el resumen
        return r;
    }

    /// <summary>La BriskaPedorra es secreta mientras Javi no abra su juego.</summary>
    public Task<bool> VerPedorra() => cuescos.Abierto();
}

/// <summary>Al dar las doce guarda la foto de 2026 (o al arrancar, si entonces la app estaba parada).</summary>
public class ResumenProgramador(IServiceScopeFactory scopes, ILogger<ResumenProgramador> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(4), ct);
            while (true)
            {
                var falta = ResumenAnual.Falta;
                if (falta <= TimeSpan.Zero)
                {
                    try
                    {
                        using var s = scopes.CreateScope();
                        var f = await s.ServiceProvider.GetRequiredService<ResumenAnual>().Ver();
                        if (f.Fecha != null) log.LogInformation("Nuestro 2026: foto guardada el {Fecha}", f.Fecha);
                        return;
                    }
                    catch (Exception e) { log.LogError(e, "No se pudo guardar la foto de 2026"); falta = TimeSpan.FromMinutes(1); }
                }
                await Task.Delay(falta < TimeSpan.FromHours(1) ? falta : TimeSpan.FromHours(1), ct);
            }
        }
        catch (OperationCanceledException) { }
    }
}
