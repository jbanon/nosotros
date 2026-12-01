namespace Love.Pages.Shared;

/// <summary>Datos del parcial <c>_Bolas</c>: en la zona Juegos solo el usuario; en la casilla del adviento, la meta y si ya está resuelta.</summary>
public record BolasVista(string Uid, bool Adviento = false, int Meta = 0, bool Resuelta = false)
{
    /// <summary>Raquel lo estrena con la casilla 13 del adviento; antes sale con candado en Juegos.</summary>
    public static readonly DateOnly Estreno = new(2026, 12, 13);
}
