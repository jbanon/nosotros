using Love.Services;
// Simulador de «¡Elsa, detrás!»: cuántas partidas gana Elsa según los rivales. dotnet run -c Release
// con «ajusta [meta]», busca el aguante de la pinza que da ese % (58 si no se dice)
double Gana(int n, int N) { var g = 0; for (var s = 0; s < N; s++) { var m = new DetrasMotor(n, s * 37 + n) { ElsaBot = true }; foreach (var r in m.R) r.Bot = true; for (var k = 0; k < 3; k++) { m.EmpezarRonda(); while (m.EnJuego) m.Paso(50); m.Eventos.Clear(); } if (m.RondasElsa > m.RondasRivales) g++; } return 100.0 * g / N; }
var meta = args.Length > 1 && args[0] == "ajusta" ? double.Parse(args[1], System.Globalization.CultureInfo.InvariantCulture) : 58;
if (args.Contains("ajusta")) for (var n = 1; n <= 6; n++) { double a = .3, b = 120; for (var i = 0; i < 12; i++) { DetrasMotor.A[n - 1] = (a + b) / 2; if (Gana(n, 500) < meta) a = DetrasMotor.A[n - 1]; else b = DetrasMotor.A[n - 1]; } }
for (var n = 1; n <= 6; n++)
{
    int gana = 0, rondas = 0, N = 1500; double esc = 0, col = 0, ata = 0, sin = 0, pic = 0, lent = 0, escapes = 0, dur = 0, dev = 0;
    for (var s = 0; s < N; s++)
    {
        var m = new DetrasMotor(n, s * 31 + n) { ElsaBot = true }; foreach (var r in m.R) r.Bot = true;
        for (var k = 0; k < DetrasMotor.Rondas; k++) { m.EmpezarRonda(); var t0 = m.T; while (m.EnJuego) m.Paso(50); dur += m.T - t0; m.Eventos.Clear(); }
        if (m.RondasElsa > m.RondasRivales) gana++; rondas += m.RondasElsa; esc += m.TotalEscobazos; ata += m.AlAire; lent += m.Lentejadas; dev += m.Devueltas;
        col += m.R.Sum(r => r.Colados); sin += m.R.Sum(r => r.Sincros) / 2.0; pic += m.R.Sum(r => r.Picados); escapes += m.R.Sum(r => r.Escapes);
    }
    Console.WriteLine($"{n} rivales (aguante {DetrasMotor.A[n - 1]:0.0}): gana Elsa {100.0 * gana / N:0}% (rondas {100.0 * rondas / N / 3:0}%) · ronda {dur / N / 3000:0}s · por partida: escobazos {esc / N:0.0}, colados {col / N:0.0}, atascos {ata / N:0.0}, picados {pic / N:0.0}, sincros {sin / N:0.0}, lentejadas {lent / N:0.0}, escapes {escapes / N:0.0}, devueltas {dev / N:0.0}");
}
