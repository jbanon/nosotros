using System.Security.Claims;
using Love.Models;
using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Love.Pages.Juegos;

/// <summary>
/// Regalo para Raquel (Javier, 2026-12-10): 5 tiradas extra del dado de la BriskaFama «por guapa y por ser el amor de la
/// familia», trucadas para que salga 3 veces la cara de Briska (<see cref="Regalos.DadosRaquel"/>). No cuentan para el límite del día.
/// Javi lo ve en vista previa: tira sin que se guarde nada.
/// </summary>
public class RegaloModel(Regalos regalos, Briskas briskas, Marcas marcas) : PageModel
{
    int Yo => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    bool EsRaquel => User.IsInRole(nameof(Rol.Raquel));
    public bool Simulado => !EsRaquel;
    public int Usadas { get; private set; }
    public int Total => Regalos.DadosRaquel.Length;
    public List<object> Ganadas { get; } = [];

    public async Task<IActionResult> OnGet()
    {
        if (!EsRaquel && !User.EsAdmin()) return Redirect("/Juegos");
        ViewData["Tema"] = "navidad";
        if (EsRaquel)
        {
            var t = await regalos.TiradasDe(Yo) ?? new(0, []);
            await regalos.GuardarTiradas(Yo, t);   // abierto: ya no sale el aviso
            Usadas = t.Usadas;
            foreach (var id in t.Ganadas)
                if (Briskas.Todas.FirstOrDefault(b => b.Id == id) is { } b) Ganadas.Add(Json(b));
        }
        return Page();
    }

    object Json(Briskas.Briska b) => new { id = b.Id, nombre = b.Nombre, frase = b.Frase, img = briskas.Imagen(b) };

    /// <summary>Una tirada. En vista previa (Javi) el cliente dice cuál toca y no se guarda nada.</summary>
    public async Task<IActionResult> OnPostTirar(int n)
    {
        if (!EsRaquel && !User.EsAdmin()) return Forbid();
        var ya = await briskas.Desbloqueadas(Yo);
        if (Simulado)
        {
            if (n < 0 || n >= Total) return BadRequest();
            var dadoS = Regalos.DadosRaquel[n];
            var vistas = Regalos.DadosRaquel.Take(n).Count(d => d == Briskas.CaraPremio);   // las que ya «ganó» en la simulación
            var bS = dadoS == Briskas.CaraPremio ? Briskas.Todas.Where(b => !ya.Contains(b.Id)).Skip(vistas).FirstOrDefault() : null;
            return new JsonResult(new { n = n + 1, cara = dadoS, briska = bS == null ? null : Json(bS), todas = dadoS == Briskas.CaraPremio && bS == null });
        }
        var t = await regalos.TiradasDe(Yo) ?? new(0, []);
        if (t.Usadas >= Total) return new JsonResult(new { fin = true });
        var dado = Regalos.DadosRaquel[t.Usadas];
        Briskas.Briska? nueva = null;
        if (dado == Briskas.CaraPremio)
        {
            nueva = Briskas.Todas.FirstOrDefault(b => !ya.Contains(b.Id));
            if (nueva != null && await briskas.Desbloquear(Yo, nueva.Id))
            {
                t.Ganadas.Add(nueva.Id);
                await marcas.Anunciar(Yo, "briska:" + nueva.Id, 0);
            }
        }
        t = t with { Usadas = t.Usadas + 1 };
        await regalos.GuardarTiradas(Yo, t);
        return new JsonResult(new { n = t.Usadas, cara = dado, briska = nueva == null ? null : Json(nueva), todas = dado == Briskas.CaraPremio && nueva == null });
    }
}
