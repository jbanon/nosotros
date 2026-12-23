using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Love.Pages.Amor;

public class IndexModel(MensajeService mensajes, ConfigService config, AppDb db, AdvientoService adv, VinetaService vinetas, ArteService arte, EfemeridesService efemerides, Love.Services.Misterio misterio, Love.Services.MurdokusCasa murdokus, Love.Services.CriptofrasesCasa criptos, Love.Services.Squishy squishy) : PageModel
{
    public DateOnly Fecha { get; set; }
    public MensajeDelDia Msg { get; set; } = null!;
    public Proximo? Proximo { get; set; }
    public int DiasJuntos { get; set; }
    public string Firma { get; set; } = "";
    public string Nombre { get; set; } = "";
    public string Declaracion { get; set; } = "";
    public Lectura? LecturaNueva { get; set; }
    public int NumLecturas { get; set; }
    public string Saludo { get; set; } = "";
    public bool Preview { get; set; }
    /// <summary>El caso de la estrella robada: texto del aviso (null = no se enseña) y si hay capítulo nuevo.</summary>
    public string? MisterioAviso { get; set; }
    public string? MisterioSub { get; set; }
    public bool MisterioNuevo { get; set; }
    /// <summary>Texto del aviso del calendario de adviento (null si no toca mostrarlo).</summary>
    public string? Adviento { get; set; }
    public string? AdvientoSub { get; set; }
    public bool AdvientoEnlace { get; set; }
    public VinetaDia? Vineta { get; set; }
    public int VinetasDescubiertas { get; set; }
    public int JuegosPendientes { get; set; }
    public Obra? ObraSemana { get; set; }
    /// <summary>Murdoku hecho solo para ella (campo «solo») y aún sin resolver: va en portada hasta que lo resuelva.</summary>
    public Love.Services.MurdokusCasa.Caso? MurdokuSuyo { get; set; }
    /// <summary>Criptofrases de la casa que le quedan por descifrar.</summary>
    public int CriptosPendientes { get; set; }
    /// <summary>La caja del «Squishy Mullidito®» (2026-12-23): en su portada hasta que la abra. Javi la ve en la vista previa.</summary>
    public bool SquishySinAbrir { get; set; }
    /// <summary>Capítulo de arte de esta semana, mientras Raquel no lo haya abierto.</summary>
    public Capitulo? CapituloSemana { get; set; }
    public int ObrasPublicadas { get; set; }
    /// <summary>Píldoras de francés publicadas y la última aún sin hacer por quien mira.</summary>
    public int NumPildoras { get; set; }
    public PildoraFrances? PildoraNueva { get; set; }
    /// <summary>Efemérides del día (tal día como hoy), para el esquema de la portada.</summary>
    public List<EfemeridesService.Item> Efemerides { get; set; } = new();
    /// <summary>Presentación del juego nuevo (Bloques/Arkanoid) en la portada hasta que empiece el adviento (Javier, 2026-11-21).</summary>
    public bool EstrenoBloques { get; set; }
    public bool BloquesHoyJugado { get; set; }

    public async Task OnGet(DateOnly? fecha)
    {
        Fecha = fecha is DateOnly f && User.EsAdmin() ? f : Reloj.Hoy;
        Preview = fecha != null && User.EsAdmin();
        Msg = await mensajes.Para(Fecha);
        if (int.TryParse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value, out var yoM))
            foreach (var k in murdokus.Casos.Where(k => k.Solo != null && k.Ve(User)))
            {
                var v = await config.Get($"murdoku:{yoM}:casa-{k.Id}", "");
                if (!v.Contains("\"Resuelta\":true")) { MurdokuSuyo = k; break; }
            }
        if (yoM > 0 && Love.Services.CriptofrasesCasa.Puede(User)) CriptosPendientes = criptos.Todas.Count - (await criptos.Resueltas(config, yoM)).Count;
        SquishySinAbrir = (User.IsInRole(nameof(Rol.Raquel)) || Preview) && !(await squishy.Leer()).Abierta;
        Proximo = await mensajes.Proxima(Fecha);
        Firma = await config.Get(ConfigClaves.Firma, "Javier");
        Nombre = await config.Get(ConfigClaves.NombreElla, "Raquel");
        Declaracion = await config.Get(ConfigClaves.Declaracion, ConfigClaves.DeclaracionPorDefecto);
        NumLecturas = await db.Lecturas.CountAsync(l => l.Publicada);
        var yo = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);
        NumPildoras = await db.Pildoras.CountAsync(p => p.Fecha <= Fecha);
        PildoraNueva = await db.Pildoras.Where(p => p.Fecha <= Fecha && p.Fecha >= Fecha.AddDays(-7) && !p.Entregas.Any(e => e.UsuarioId == yo))
            .OrderByDescending(p => p.Fecha).ThenByDescending(p => p.Id).FirstOrDefaultAsync();
        Efemerides = await efemerides.Del(Fecha);
        EstrenoBloques = Fecha.Month == 11;
        if (EstrenoBloques) { var f0 = Fecha; BloquesHoyJugado = await db.JuegoPartidas.AnyAsync(p => p.UsuarioId == yo && p.Juego == "arkanoid" && p.Fecha == f0); }
        LecturaNueva = await db.Lecturas.Where(l => l.Publicada && !l.Leida).OrderByDescending(l => l.Creada).FirstOrDefaultAsync();

        var aniversario = await db.FechasEspeciales.Where(x => x.AnioOrigen != null && x.Tema == "aniversario").FirstOrDefaultAsync();
        if (aniversario != null)
            DiasJuntos = Fecha.DayNumber - new DateOnly(aniversario.AnioOrigen!.Value, aniversario.Mes, aniversario.Dia).DayNumber;

        await CargarAdviento();
        await CargarMisterio();
        if (!Preview) await vinetas.Completar(Fecha);
        Vineta = await vinetas.DelDia(Fecha, persistir: !Preview);
        VinetasDescubiertas = (await vinetas.Desveladas(Fecha)).Count;
        JuegosPendientes = (await vinetas.Pendientes(Fecha)).Count(d => d.Fecha != Fecha);
        var publicadas = await arte.Publicadas(Fecha);
        ObrasPublicadas = publicadas.Count;
        ObraSemana = publicadas.Where(p => ArteService.DeEstaSemana(p.fecha, Fecha) && p.obra.VistaEl == null).Select(p => p.obra).FirstOrDefault();
        var capitulos = await arte.CapitulosPublicados(Fecha);
        ObrasPublicadas += capitulos.Count;
        CapituloSemana = capitulos.Where(p => ArteService.DeEstaSemana(p.fecha, Fecha) && p.cap.VistoEl == null).Select(p => p.cap).FirstOrDefault();

        var h = Reloj.Ahora.Hour;
        Saludo = h < 6 ? "Buenas noches" : h < 13 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
        ViewData["Tema"] = Msg.Tema.Clave;
    }

    /// <summary>Aviso del misterio: capítulo nuevo sin hacer; si no, el cuaderno mientras dure el caso; y la carta, 15 días tras resolverlo.
    /// Javi (admin) lo ve como lo vería Raquel, pero en la vista previa empieza de cero.</summary>
    async Task CargarMisterio()
    {
        var pub = misterio.Publicados(Fecha);
        if (pub.Count == 0) return;
        var e = User.EsAdmin() ? new System.Text.Json.Nodes.JsonObject() : await misterio.Estado();
        var pendiente = pub.FirstOrDefault(c => !Love.Services.Misterio.Hecho(e, c));
        if (pendiente != null)
        {
            MisterioNuevo = Love.Services.Misterio.Op(e, pendiente.N) == null;
            MisterioAviso = MisterioNuevo ? (pendiente.N == 1 ? "Ha pasado algo en casa…" : "Nuevo rasca: el caso sigue") : "Tienes un rasca a medias";
            MisterioSub = $"El caso de la estrella robada · capítulo {pendiente.N}: {pendiente.Titulo}";
            return;
        }
        if (e["resuelto"]?.GetValue<string>() is { } r && DateTime.TryParse(r, null, System.Globalization.DateTimeStyles.RoundtripKind, out var cuando))
        {
            if (cuando.ToUniversalTime() < DateTime.UtcNow.AddDays(-15)) return;
            MisterioAviso = "Caso resuelto, inspectora"; MisterioSub = "Relee tu expediente y la carta 💌";
            return;
        }
        var sig = misterio.Siguiente(Fecha);
        MisterioAviso = "Tu cuaderno de detective";
        MisterioSub = sig != null ? $"El caso de la estrella robada · próximo capítulo el {sig.Fecha:d 'de' MMMM}" : "El caso de la estrella robada";
    }

    async Task CargarAdviento()
    {
        var anio = AdvientoService.AnioDe(Fecha);
        var casillas = await adv.Casillas(anio);
        if (casillas.Count == 0) return;
        var inicio = new DateOnly(anio, 12, 1);
        int faltan = inicio.DayNumber - Fecha.DayNumber;
        if (faltan > 0 && faltan <= 7) { Adviento = "Algo se está preparando…"; AdvientoSub = faltan == 1 ? "Mañana se abre la primera casilla" : $"Faltan {faltan} días para el 1 de diciembre"; return; }
        if (!AdvientoService.EnTemporada(Fecha) && faltan > 0) return;
        AdvientoEnlace = true;
        int total = casillas.Count(c => c.DaLetra), letras = casillas.Count(c => c.DaLetra && c.Resuelta);
        var hoy = casillas.FirstOrDefault(c => AdvientoService.FechaDe(c) == Fecha);
        var pendientes = casillas.Where(c => AdvientoService.Abierta(c, Fecha) && c.AbiertaEl == null).Select(c => c.Dia).ToList();
        if (hoy != null && hoy.AbiertaEl == null) { Adviento = $"Hoy toca abrir la casilla {hoy.Dia}"; AdvientoSub = $"Calendario de adviento · {letras} de {total} letras"; }
        else if (pendientes.Count > 0) { Adviento = $"Tienes {pendientes.Count} casilla{(pendientes.Count == 1 ? "" : "s")} sin abrir"; AdvientoSub = $"Calendario de adviento · {letras} de {total} letras"; }
        else { Adviento = "Calendario de adviento"; AdvientoSub = letras == total ? "¡Todas las letras conseguidas!" : $"{letras} de {total} letras · las abiertas siguen ahí"; }
    }

    public static string NombreJuego(JuegoVineta j) => j switch
    {
        JuegoVineta.Rompecabezas => "Un rompecabezas", JuegoVineta.Parejas => "Encuentra las parejas", JuegoVineta.Revelar => "Algo que revelar",
        JuegoVineta.Criptofrase => "Una criptofrase", JuegoVineta.OrdenaFrase => "Ordena la frase", _ => "Un juego"
    };
}
