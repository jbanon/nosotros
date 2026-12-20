using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using Love.Models;

namespace Love.Services;

/// <summary>
/// «Casos de la casa»: murdokus propios de la familia (Seed/murdokus-casa.json), para todos menos los invitados
/// (son detalles privados). Cada caso se envuelve en una AdvientoCasilla transitoria para reutilizar el motor del adviento
/// (AdvientoService.VistaMurdoku/ComprobarMurdoku/PistaMurdoku y js/adviento.js). Se comprueban con tools/murdokus.
/// </summary>
public class MurdokusCasa(IWebHostEnvironment env)
{
    /// <summary>Coleccion: "casa" (casos de la familia), "raquel" (la saga de Raquel y San Antonio) o "cine" (casos de películas y cuentos); cada una tiene su propia escalera.</summary>
    public record Caso(string Id, string Titulo, string Dificultad, string[] Protagonistas, string Datos, string Coleccion = "casa")
    {
        public AdvientoCasilla Casilla => new() { Tipo = TipoCasilla.Murdoku, Titulo = Titulo, Datos = Datos };
    }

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
                c["coleccion"]?.GetValue<string>() ?? "casa")).ToList();
        }
        catch { return new(); }
    }
}
