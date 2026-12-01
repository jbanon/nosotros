using Love.Data;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Adviento;

public class IndexModel(AdvientoService adv, ConfigService config, BriskaImagenes briska, IWebHostEnvironment env) : PageModel
{
    public List<AdvientoCasilla> Casillas { get; set; } = new();
    public DateOnly Hoy { get; set; }
    public int Anio { get; set; }
    public bool Preview { get; set; }
    public int Letras { get; set; }
    public int Total { get; set; }
    public int DiasParaEmpezar { get; set; }
    public string Nombre { get; set; } = "";
    public string BriskaJson => briska.Json();
    /// <summary>
    /// Portada del calendario (vídeo de Javi + pase con el villancico + frase final). Los ficheros viven en
    /// App_Data/portada, fuera del repo (es un vídeo familiar), y se sirven con OnGetPortada.
    /// </summary>
    public bool HayPortada { get; set; }
    /// <summary>
    /// Sale sola la primera vez desde el 1 de diciembre (a Raquel). Javi la ve con ?portada=1 o en la vista previa
    /// (?fecha=) de un día desde el 1, una vez por sesión del navegador.
    /// </summary>
    public bool PortadaSola { get; set; }

    public async Task<IActionResult> OnGet(DateOnly? fecha)
    {
        Preview = fecha != null && User.EsAdmin();
        Hoy = Preview ? fecha!.Value : Reloj.Hoy;
        Anio = AdvientoService.AnioDe(Hoy);
        Casillas = await adv.Casillas(Anio);
        if (Casillas.Count == 0) return User.EsAdmin() ? Redirect("/Admin/Adviento") : Redirect("/Amor");
        Nombre = await config.Get(ConfigClaves.NombreElla, "Raquel");
        Total = Casillas.Count(c => c.DaLetra);
        Letras = Casillas.Count(c => c.DaLetra && c.Resuelta);
        var inicio = new DateOnly(Anio, 12, 1);
        DiasParaEmpezar = Math.Max(0, inicio.DayNumber - Hoy.DayNumber);
        HayPortada = System.IO.File.Exists(Path.Combine(CarpetaPortada, "intro.mp4"));
        PortadaSola = HayPortada && (User.EsAdmin() ? Request.Query.ContainsKey("portada") || (Preview && DiasParaEmpezar == 0) : DiasParaEmpezar == 0);
        ViewData["Tema"] = "navidad";
        return Page();
    }

    string CarpetaPortada => Path.GetFullPath(Path.Combine(env.ContentRootPath, "App_Data", "portada"));

    /// <summary>Ficheros de la portada (vídeo con rangos para poder saltar, audio y cuadros).</summary>
    public IActionResult OnGetPortada(string f)
    {
        if (string.IsNullOrEmpty(f) || !System.Text.RegularExpressions.Regex.IsMatch(f, @"^[a-z0-9]+\.(mp4|m4a|jpg)$")) return NotFound();
        var ruta = Path.Combine(CarpetaPortada, f);
        if (!System.IO.File.Exists(ruta)) return NotFound();
        Response.Headers.CacheControl = "private, max-age=604800";
        var tipo = Path.GetExtension(f) switch { ".mp4" => "video/mp4", ".m4a" => "audio/mp4", _ => "image/jpeg" };
        return new PhysicalFileResult(ruta, tipo) { EnableRangeProcessing = true };
    }

    public bool Abierta(AdvientoCasilla c) => AdvientoService.Abierta(c, Hoy);
    public bool EsHoy(AdvientoCasilla c) => AdvientoService.FechaDe(c) == Hoy;
    public static string Icono(AdvientoCasilla c) => c.Tipo switch
    {
        TipoCasilla.Foto => c.VideoPath != null ? "🎬" : "📷", TipoCasilla.Criptofrase => "🔡", TipoCasilla.Murdoku => "🔍",
        TipoCasilla.Crucigrama => "✏️", TipoCasilla.Vale => "🎟️", TipoCasilla.Globos => "🎈", TipoCasilla.Arkanoid => "🧱", TipoCasilla.Comecocos => "🛒", TipoCasilla.Bolas => "🔴", _ => "💌"
    };
}
