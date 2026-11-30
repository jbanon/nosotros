using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Admin;

/// <summary>
/// Subir material desde el móvil (vídeo, audio o foto) a App_Data/entrada/movil, para trabajarlo después
/// (montajes, portadas…). Por trozos de 8 MB, como el vídeo del adviento (límite de nginx: 30 MB por petición).
/// </summary>
[RequestSizeLimit(32 * 1024 * 1024)]
public class SubirModel(IWebHostEnvironment env) : PageModel
{
    public const long Max = 2L << 30;
    static readonly HashSet<string> Ext = [".mp4", ".m4v", ".mov", ".webm", ".3gp", ".mkv", ".mp3", ".m4a", ".aac", ".wav", ".ogg", ".opus", ".amr", ".flac", ".jpg", ".jpeg", ".png", ".heic", ".webp", ".gif"];
    string Carpeta => Path.GetFullPath(Path.Combine(env.ContentRootPath, "App_Data", "entrada", "movil"));
    public List<(string Nombre, long Bytes, DateTime Fecha)> Subidos { get; set; } = new();

    public void OnGet()
    {
        if (Directory.Exists(Carpeta))
            Subidos = new DirectoryInfo(Carpeta).GetFiles().Where(f => f.Extension != ".part")
                .OrderByDescending(f => f.LastWriteTimeUtc).Take(20).Select(f => (f.Name, f.Length, f.LastWriteTime)).ToList();
    }

    public async Task<IActionResult> OnPostTrozo(string subida, long desde, long total, string nombre, IFormFile? trozo)
    {
        var ext = Path.GetExtension(nombre ?? "").ToLowerInvariant();
        if (!Guid.TryParseExact(subida, "N", out _) || trozo == null || desde < 0) return BadRequest(new { error = "Petición no válida" });
        if (!Ext.Contains(ext)) return BadRequest(new { error = $"Formato no admitido ({ext})" });
        if (total <= 0 || total > Max) return BadRequest(new { error = "Pasa de 2 GB" });
        Directory.CreateDirectory(Carpeta);
        var tmp = Path.Combine(Carpeta, subida + ".part");
        long largo;
        await using (var fs = new FileStream(tmp, FileMode.OpenOrCreate, FileAccess.Write))
        {
            if (fs.Length < desde) return new ConflictObjectResult(new { recibido = fs.Length });
            fs.SetLength(desde);
            fs.Position = desde;
            await trozo.CopyToAsync(fs);
            largo = fs.Length;
        }
        if (largo > total) { System.IO.File.Delete(tmp); return BadRequest(new { error = "Llegó con un tamaño distinto; vuelve a subirlo" }); }
        if (largo < total) return new JsonResult(new { recibido = largo });
        var limpio = Regex.Replace(Path.GetFileNameWithoutExtension(nombre!), @"[^\w\-]+", "-").Trim('-');
        var final = Path.Combine(Carpeta, $"{DateTime.Now:yyyyMMdd-HHmmss}-{(limpio.Length > 0 ? limpio[..Math.Min(60, limpio.Length)] : "fichero")}{ext}");
        System.IO.File.Move(tmp, final);
        return new JsonResult(new { recibido = largo, listo = true, nombre = Path.GetFileName(final) });
    }
}
