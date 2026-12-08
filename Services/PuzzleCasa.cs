using System.Text.Json;

namespace Love.Services;

/// <summary>
/// El puzzle de la casa (Javier, 2026-12-08: «algo complicado que se tarde días… que fuésemos ganando piezas»).
/// Uno grande y compartido (la Briska Socorrista tumbada, 14×9 = 126 piezas). Cada partida terminada de cualquier juego
/// da una pieza al azar de las que quedan (como mucho <see cref="MaxAlDia"/> al día por persona); cada uno coloca las suyas
/// en el tablero de todos. Al poner la última, todos los que han puesto alguna ganan la Briska Socorrista.
/// Estado en Config["puzzle:casa"]; un candado para que dos piezas a la vez no se pisen.
/// </summary>
public class PuzzleCasa(ConfigService cfg, Briskas briskas)
{
    public const int Cols = 14, Filas = 9, MaxAlDia = 5;
    public const string Imagen = "/img/briska/puzzle/tumbada.webp";
    public static int Total => Cols * Filas;
    const string Clave = "puzzle:casa";
    static readonly SemaphoreSlim candado = new(1, 1);

    public class Estado
    {
        public int Semilla { get; set; } = Random.Shared.Next(1, int.MaxValue);
        public Dictionary<int, int> Puestas { get; set; } = new();            // pieza → quién la puso
        public Dictionary<int, List<int>> Bandejas { get; set; } = new();     // quién → piezas que tiene sin poner
        public Dictionary<int, string> Dia { get; set; } = new();             // quién → "yyyy-MM-dd|n" (piezas ganadas hoy)
        public string? Fin { get; set; }
        public List<int> Premiados { get; set; } = new();
    }

    async Task<Estado> Leer()
    {
        var v = await cfg.Get(Clave);
        try { return v == "" ? new Estado() : JsonSerializer.Deserialize<Estado>(v) ?? new Estado(); } catch { return new Estado(); }
    }
    Task Guardar(Estado e) => cfg.Set(Clave, JsonSerializer.Serialize(e));

    public async Task<Estado> Ver() => await Leer();

    /// <summary>Una partida terminada: una pieza más para su bandeja (si quedan y no ha llegado al tope de hoy). Devuelve la pieza o null.</summary>
    public async Task<int?> Ganar(int u)
    {
        await candado.WaitAsync();
        try
        {
            var e = await Leer();
            if (e.Fin != null) return null;
            var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
            var n = e.Dia.TryGetValue(u, out var d) && d.StartsWith(hoy + "|") ? int.Parse(d[(hoy.Length + 1)..]) : 0;
            if (n >= MaxAlDia) return null;
            var repartidas = e.Puestas.Keys.Concat(e.Bandejas.Values.SelectMany(x => x)).ToHashSet();
            var libres = Enumerable.Range(0, Total).Where(i => !repartidas.Contains(i)).ToList();
            if (libres.Count == 0) return null;
            var pieza = libres[Random.Shared.Next(libres.Count)];
            if (!e.Bandejas.TryGetValue(u, out var b)) e.Bandejas[u] = b = new();
            b.Add(pieza);
            e.Dia[u] = $"{hoy}|{n + 1}";
            await Guardar(e);
            return pieza;
        }
        finally { candado.Release(); }
    }

    /// <summary>Coloca una pieza de su bandeja (el sitio lo comprueba el móvil: solo se manda si encaja). Devuelve si con ella se ha terminado.</summary>
    public async Task<(bool Ok, bool Terminado, Estado E)> Colocar(int u, int pieza)
    {
        await candado.WaitAsync();
        try
        {
            var e = await Leer();
            if (!e.Bandejas.TryGetValue(u, out var b) || !b.Remove(pieza) || e.Puestas.ContainsKey(pieza)) return (false, false, e);
            e.Puestas[pieza] = u;
            var terminado = false;
            if (e.Puestas.Count == Total && e.Fin == null)
            {
                e.Fin = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm");
                e.Premiados = e.Puestas.Values.Distinct().ToList();
                foreach (var q in e.Premiados) await briskas.Desbloquear(q, "socorrista");
                terminado = true;
            }
            await Guardar(e);
            return (true, terminado, e);
        }
        finally { candado.Release(); }
    }

    /// <summary>Cuántas piezas tiene sin poner (para el aviso en Juegos).</summary>
    public async Task<int> PorPoner(int u) => (await Leer()).Bandejas.GetValueOrDefault(u)?.Count ?? 0;
}
