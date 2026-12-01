namespace Love.Pages.Shared;

/// <summary>Datos del parcial <c>_Secuencia</c>: sin Url es la zona Juegos (récord en el móvil); con Url, la casilla del adviento.</summary>
public record SecuenciaVista(string Uid, string? Url = null, int Meta = 0, int Record = 0, int Batidos = 0, bool Admin = false, int Dia = 0)
{
    /// <summary>Raquel lo estrena con la casilla 5 del adviento; antes sale con candado en Juegos.</summary>
    public static readonly DateOnly Estreno = new(2026, 12, 5);
}
