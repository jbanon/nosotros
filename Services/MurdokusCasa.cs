using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Models;

namespace Love.Services;

/// <summary>
/// «Casos de la casa»: murdokus propios de la familia (Seed/murdokus-casa.json), para todos menos los invitados (salvo que el caso diga «solo»)
/// (son detalles privados). Cada caso se envuelve en una AdvientoCasilla transitoria para reutilizar el motor del adviento
/// (AdvientoService.VistaMurdoku/ComprobarMurdoku/PistaMurdoku y js/adviento.js). Se comprueban con tools/murdokus.
/// </summary>
public class MurdokusCasa(IWebHostEnvironment env)
{
    /// <summary>Coleccion: "casa" (casos de la familia), "raquel" (la saga de Raquel y San Antonio), "bournemouth", "cine" (casos de películas y cuentos) o "china" (la prueba del olfato de Briska por el mundo); cada una tiene su propia escalera.</summary>
    public record Caso(string Id, string Titulo, string Dificultad, string[] Protagonistas, string Datos, string Coleccion = "casa", string[]? Solo = null, Foto[]? Fotos = null)
    {
        public AdvientoCasilla Casilla => new() { Tipo = TipoCasilla.Murdoku, Titulo = Titulo, Datos = Datos };
        /// <summary>«solo» en el JSON (nombres de rol): el caso no existe para los demás.</summary>
        public bool Ve(ClaimsPrincipal u) => MundoBriska.PaisDe(Coleccion) == null && Puede(u) && (Solo == null || Solo.Any(u.IsInRole));
    }

    /// <summary>Los casos de los países de Briska por el mundo (la colección es el id del país: «china», «japon») no son de la casa: se juegan en su página de Mundo y también entran los invitados.</summary>
    public const string China = "china";

    /// <summary>«fotos» en el JSON: archivo de Seed/murdokus-img y pie.</summary>
    public record Foto(string Archivo, string Pie);
    public string? RutaFoto(Foto f) => Path.Combine(env.ContentRootPath, "Seed", "murdokus-img", Path.GetFileName(f.Archivo)) is var r && File.Exists(r) ? r : null;

    public static bool Puede(ClaimsPrincipal u) => u.Identity?.IsAuthenticated == true && !u.EsInvitado();

    List<Caso>? casos;
    public IReadOnlyList<Caso> Casos => casos ??= Cargar();
    public Caso? Buscar(string? id) => id == null ? null : Casos.FirstOrDefault(c => c.Id == id);

    List<Caso> Cargar()
    {
        try
        {
            var ruta = Path.Combine(env.ContentRootPath, "Seed", "murdokus-casa.json");
            var raiz = JsonNode.Parse(File.ReadAllText(ruta))?["casos"] as JsonArray ?? new JsonArray();
            return raiz.OfType<JsonObject>().Select(c => new Caso(
                c["id"]!.GetValue<string>(), c["titulo"]!.GetValue<string>(), c["dificultad"]?.GetValue<string>() ?? "media",
                (c["protagonistas"] as JsonArray)?.Select(p => p!.GetValue<string>()).ToArray() ?? [],
                c.ToJsonString(new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping }),
                c["coleccion"]?.GetValue<string>() ?? "casa",
                (c["solo"] as JsonArray)?.Select(r => r!.GetValue<string>()).ToArray(),
                (c["fotos"] as JsonArray)?.OfType<JsonObject>().Select(f => new Foto(f["archivo"]!.GetValue<string>(), f["pie"]?.GetValue<string>() ?? "")).ToArray())).ToList();
        }
        catch { return new(); }
    }
}
