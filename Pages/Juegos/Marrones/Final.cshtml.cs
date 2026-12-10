using System.Security.Claims;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using MR = Love.Services.Marrones;

namespace Love.Pages.Juegos.Marrones;

/// <summary>La revelación (Seed/pensar/final.json): al completar los 32 marrones; Javi y Raquel, cuando quieran.
/// Es el único sitio donde salen la palabra «filosofía» y los nombres de los disfrazados.</summary>
public class FinalModel(MR mr) : PageModel
{
    public JsonObject F => mr.C.Final;

    public async Task<IActionResult> OnGet()
    {
        if (!await mr.Puede(User)) return Redirect("/Juegos");
        if (!MR.Explora(User) && !mr.TodoHecho(await mr.De(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!))))
            return Redirect("/Juegos/Marrones");
        return Page();
    }

    public static string S(JsonNode? o, string k) => o?[k]?.GetValue<string>() ?? "";
}
