namespace Love.Services;

public static class Texto
{
    /// <summary>Primera letra en mayúscula («domingo 6 de diciembre» → «Domingo 6 de diciembre»).</summary>
    public static string Capitaliza(string s) => string.IsNullOrEmpty(s) ? s : char.ToUpper(s[0]) + s[1..];
}
