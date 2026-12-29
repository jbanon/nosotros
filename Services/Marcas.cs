using System.Text.Json;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// Récords de la casa (Juegos › Récords) y dado diario de la BriskaFama.
/// - Juegos que se juegan en el móvil (secuencia, bolas, aventura, cifras, tablas): el móvil manda cada partida y aquí se
///   guarda lo mejor de cada uno en Config["marcas:{id}"] (mejor, partidas, éxitos, fecha del mejor, racha de días).
/// - Las partidas diarias (globos, bloques, comecocos) y las semanales (línea, historia) salen de JuegoPartidas.
/// - Duelos: ping pong y flota en Config["pingpong:a-b"] / ["flota:a-b"]; duelo de cifras en DueloRondas.
/// Dado: cada juego da como mucho una tirada al día al cumplir su reto, y como mucho entra una Briska nueva al día
/// (Config["dados:{id}"]): con ~10 juegos, coleccionarlas todas lleva unas semanas.
/// </summary>
public class Marcas(AppDb db, Briskas briskas, PuzzleCasa puzzle)
{
    /// <param name="Formato">nivel · seg (menos es mejor) · aciertos · victorias (partidas ganadas) · pts (más puntos) · puntos (suma de todas las semanas)</param>
    /// <param name="Reto">Qué hay que hacer para ganar la tirada del día (null: no da dado).</param>
    public record Juego(string Id, string Nombre, string Emoji, string Formato, string? Reto, string Url);

    public static readonly Juego[] Solos =
    [
        new("secuencia", "Secuencia navideña", "🎄", "nivel", "llegar al nivel 7", "/Juegos/Secuencia"),
        new("bolas", "Bolas de Navidad", "🔴", "nivel", "superar el nivel 4", "/Juegos/Bolas"),
        new("aventura", "Bloques: Aventura", "🗺️", "seg", "completar la aventura", "/Juegos/Bloques"),
        new("cifras", "Cifras", "🔢", "seg", "clavar un número", "/Juegos/Cifras"),
        new("ajedrez", "Problemas de ajedrez", "♟️", "aciertos", "resolver un problema", "/Juegos/Ajedrez"),
        new("tablas", "Tablas relámpago", "⚡", "aciertos", "20 aciertos en 60 s", "/Juegos/Tablas"),
        new("globos", "Globos", "🎈", "seg", "acertar la frase", "/Juegos/Partida/globos"),
        new("arkanoid", "Bloques del día", "🧱", "seg", "acertar la frase", "/Juegos/Partida/arkanoid"),
        new("comecocos", "Comecocos", "🦘", "seg", "acertar la frase", "/Juegos/Partida/comecocos"),
        new("pingpongbot", "Ping pong contra Briskabot", "🏓", "nivel", "vencer a Papá Noel en forma (el 5.º)", "/Juegos/PingPongBot"),
        new("bripulgosa", "Bripulgosa: el baño", "🫧", "seg", "llegar a la oreja", "/Juegos/Bripulgosa"),
        new("bripulgosa2", "Bripulgosa: la aspiradora", "🧹", "seg", "llegar al plato", "/Juegos/Bripulgosa#2"),
        new("bripulgosa3", "Bripulgosa: el paseo", "🌳", "seg", "llegar a la cabeza", "/Juegos/Bripulgosa#3"),
        new("pelotazo", "Caos familiar: pantalla 1", "💥", "pts", "tres estrellas en la pantalla 1", "/Juegos/Pelotazo"),
        new("pelotazo2", "Caos familiar: pantalla 2", "🧨", "pts", "tres estrellas en la pantalla 2", "/Juegos/Pelotazo"),
        new("pelotazo3", "Caos familiar: pantalla 3", "🎈", "pts", "tres estrellas en la pantalla 3", "/Juegos/Pelotazo"),
        new("pelotazo4", "Caos familiar: pantalla 4", "🪨", "pts", "tres estrellas en la pantalla 4", "/Juegos/Pelotazo"),
        new("pelotazo5", "Caos familiar: pantalla 5", "🏰", "pts", "tres estrellas en la pantalla 5", "/Juegos/Pelotazo"),
        new("pelotazo6", "Caos familiar: pantalla 6", "🎆", "pts", "tres estrellas en la pantalla 6", "/Juegos/Pelotazo"),
        new("pelotazo7", "Caos familiar: pantalla 7", "😴", "pts", "tres estrellas en la pantalla 7", "/Juegos/Pelotazo"),
        new("bumpy", "Briskabola: pantallas", "🏀", "nivel", "superar la última pantalla de un mundo completo", "/Juegos/Briskabola"),
        new("bumpy1", "Briskabola: mundo 1", "⏱️", "seg", null, "/Juegos/Briskabola"),
        new("bumpy2", "Briskabola: mundo 2", "⏱️", "seg", null, "/Juegos/Briskabola"),
        new("bumpy3", "Briskabola: mundo 3", "⏱️", "seg", null, "/Juegos/Briskabola"),
        new("cacas", "Cacas al cubo", "💩", "pts", $"hacer {Pages.Juegos.CacasModel.Reto} puntos", "/Juegos/Cacas"),
        new("croquetas", "Croquetas al vapor (China)", "🥟", "pts", "pasar una pantalla sin un croquetazo", "/Mundo/Croquetas"),
        new(CruzaJapon.Juego, "Cruza, Briska (Japón)", "🎏", "pts", "cruzar 40 filas de una sentada", "/Mundo/Japon/Cruza"),   // no se enseña hasta que abre Japón (Récords)
        new(Solitario.Juego1, "Solitario del café", "🃏", "seg", "ganar una partida", "/Juegos/Solitario"),
        new(Solitario.Juego3, "Solitario robando 3", "🥐", "seg", null, "/Juegos/Solitario"),
        new(SerpienteIndia.Juego, "Serpiente golosa (India)", "🐍", "pts", "pasar 5 pantallas de una sentada", "/Mundo/India/Serpiente"),   // ídem, hasta que abre India
        new(CangurosAustralia.Juego, "La batalla de los canguros", "🦘", "pts", "ganar 3 batallas de globos de agua", "/Juegos/Canguros"),   // no se enseña hasta su parada (DePaisCerrado)
        new(PinballCarretera.Juego, "El pinball de la carretera", "🛣️", "pts", "hacer 10.000 puntos en el pinball", "/Juegos/Pinball"),   // no se enseña hasta su parada (DePaisCerrado)
        new(CafeEtiopia.Juego, "La ceremonia del café", "☕", "pts", "superar 4 días del café", "/Juegos/Cafe"),   // no se enseña hasta su parada (DePaisCerrado)
        new(SambaBrasil.Juego, "Ritmo de samba", "🥁", "pts", "aprobar 2 temas de la samba", "/Juegos/Samba"),   // no se enseña hasta su parada (DePaisCerrado)
        new(RallyItalia.Juego, "Rally a lo loco", "🏎️", "pts", "ganar una carrera o acabar 3", "/Juegos/Rally"),   // no se enseña hasta su parada (DePaisCerrado)
        new(CachorrosLondres.Juego, "Los cachorros de Briska", "🐶", "pts", "superar 5 niveles de los cachorros", "/Juegos/Cachorros"),   // no se enseña hasta su parada (DePaisCerrado)
        new(CarreraKenia.Juego, "La carrera de Briska", "🐕", "pts", "correr 600 metros por la sabana", "/Juegos/Carrera"),   // no se enseña hasta su parada (DePaisCerrado)
        new(SafariSudafrica.Juego, "Safari de Briska", "📷", "pts", "sacar un álbum de 550 puntos en el safari", "/Juegos/Safari"),   // no se enseña hasta su parada (DePaisCerrado)
        new(LemurMadagascar.Juego, "El salto del lémur", "🐒", "pts", "subir 500 metros por el baobab", "/Juegos/Lemur"),   // no se enseña hasta su parada (DePaisCerrado)
        new(HieloAntartida.Juego, "Briska sobre hielo", "🐧", "pts", "resolver 8 pistas de hielo", "/Juegos/Hielo"),   // no se enseña hasta su parada (DePaisCerrado)
        new(LlamaPeru.Juego, "La llama de Briska", "🦙", "pts", "resolver 6 niveles con la llama", "/Juegos/Llama"),   // no se enseña hasta su parada (DePaisCerrado)
        new(PinatasMexico.Juego, "Las piñatas de Briska", "🪅", "pts", "limpiar 4 tandas de piñatas", "/Juegos/Pinatas"),   // no se enseña hasta su parada (DePaisCerrado)
        new(AwaleSenegal.Juego, "El awalé de Briska", "🌰", "pts", "ganar al awalé a Briska espabilada", "/Juegos/Awale"),   // no se enseña hasta su parada (DePaisCerrado)
        new(AzulejosMarruecos.Juego, "Los azulejos de Briska", "🧩", "pts", "recoger las tres mesas de azulejos", "/Juegos/Azulejos"),   // no se enseña hasta su parada (DePaisCerrado)
        new(OlimpiadasGrecia.Juego, "Las Olimpiadas de Briska", "🏅", "pts", "sumar 2.000 puntos en las tres pruebas", "/Juegos/Olimpiadas"),   // no se enseña hasta su parada (DePaisCerrado)
        new(TrineoLaponia.Juego, "El trineo de Briska", "🛷", "pts", "bajar 1.000 metros sin que te alcance la bola", "/Juegos/Trineo"),   // no se enseña hasta su parada (DePaisCerrado)
        new(DrakkarNoruega.Juego, "El drakkar de Briska", "🛶", "pts", "llegar al cuarto mar en una travesía", "/Juegos/Drakkar"),   // no se enseña hasta su parada (DePaisCerrado)
        new(LeneraRusia.Juego, "La leñera de Briska", "🪵", "pts", "quemar 25 filas en una partida", "/Juegos/Lenera"),   // no se enseña hasta su parada (DePaisCerrado)
        new(AlfombraArabia.Juego, "Alfombra voladora", "🧞", "pts", "volar 500 metros de un tirón", "/Juegos/Alfombra"),   // no se enseña hasta su parada (DePaisCerrado)
        new(PiramideEgipto.Juego1, "Pirámide: antecámara", "🏺", "seg", "salir de una cámara sin tropiezos", "/Juegos/Piramide"),   // no se enseñan hasta su parada (DePaisCerrado)
        new(PiramideEgipto.Juego2, "Pirámide: gran galería", "🏺", "seg", null, "/Juegos/Piramide"),
        new(PiramideEgipto.Juego3, "Pirámide: cámara del tesoro", "🏺", "seg", null, "/Juegos/Piramide"),
        new("ruta", "La Ruta de Briska", "🐾", "victorias", "ganar una partida", "/Juegos/Ruta"),
        new("puzzle16", "Puzzle de 16", "🧩", "seg", null, "/Juegos/Puzzle"),
        new("puzzle36", "Puzzle de 36", "🧩", "seg", "terminar un puzzle de 36", "/Juegos/Puzzle"),
        new("puzzle64", "Puzzle de 64", "🧩", "seg", "terminar un puzzle de 64", "/Juegos/Puzzle"),
        new("borron", "El Borrón", "🖋️", "conjuros", "terminar un capítulo", "/Juegos/Borron"),
        new("linea", "Línea del tiempo", "🖼️", "puntos", null, "/Juegos/Linea"),
        new("historia", "Historia con guasa", "🏛️", "puntos", null, "/Juegos/Historia"),
    ];

    public record Duelo(string Id, string Nombre, string Emoji, string Url);
    public static readonly Duelo[] Duelos =
    [
        new("pingpong", "Ping pong", "🏓", "/Juegos/PingPong"),
        new("flota", "Hundir la flota", "⚓", "/Juegos/Flota"),
        new("duelo", "Duelo de Cifras", "⚔️", "/Juegos/Duelo"),
        new("jaque", "Ajedrez con reloj", "♟️", "/Juegos/Jaque"),
    ];
    /// <summary>Retos de los duelos (dado para quien gana).</summary>
    public static readonly Dictionary<string, (string Nombre, string Reto)> RetosDuelo = new()
    {
        ["pingpong"] = ("Ping pong", "ganar una partida"),
        ["flota"] = ("Hundir la flota", "ganar una batalla"),
        ["jaque"] = ("Ajedrez con reloj", "ganar una partida"),
    };

    /// <summary>Color de cada uno en Récords y en la Fiesta (invitados: dorado).</summary>
    public static readonly Dictionary<Rol, string> Colores = new()
    {
        [Rol.Admin] = "#4d96ff", [Rol.Raquel] = "#ff5d8f", [Rol.Miranda] = "#2fbf71", [Rol.Aroa] = "#a26bff",
        [Rol.Elsa] = "#f5a524", [Rol.Marcos] = "#ff7a45", [Rol.Naia] = "#1fb5c9",
    };
    public static string ColorDe(Rol r) => Colores.GetValueOrDefault(r, "#e8b84a");

    public static Juego? Buscar(string id) => Solos.FirstOrDefault(j => j.Id == id);
    public static bool MenosEsMejor(Juego j) => j.Formato == "seg";

    // ---------- Lo guardado por persona ----------
    public class Marca
    {
        public int M { get; set; }          // mejor (en «seg», segundos)
        public int N { get; set; }          // partidas
        public int E { get; set; }          // éxitos (reto cumplido / exacta)
        public string? F { get; set; }      // fecha del mejor (yyyy-MM-dd HH:mm)
    }
    public class Ficha
    {
        public Dictionary<string, Marca> J { get; set; } = new();
        public string? Ult { get; set; }    // último día con partida
        public int Dias { get; set; }       // días distintos jugando
        public int Racha { get; set; }
        public int RachaMax { get; set; }
    }
    public class Dados
    {
        public string? D { get; set; }          // día de las tiradas de abajo
        public List<string> J { get; set; } = new();   // juegos que ya han dado su tirada ese día
        public List<string> P { get; set; } = new();   // juegos distintos a los que ha jugado ese día (para el dado de constancia)
        public bool Nueva { get; set; }         // (antiguo) ese día ya entró una Briska nueva
        public int N { get; set; }              // Briskas nuevas ese día (máximo Briskas.MaxAlDia)
        public int T { get; set; }              // tiradas en total
        public int S { get; set; }              // Briskas nuevas en esas tiradas (se llamaba «seises»)
    }
    public record Noticia(int U, string J, int V, string F);

    static readonly JsonSerializerOptions Opc = new(JsonSerializerDefaults.Web);
    async Task<T> Leer<T>(string clave) where T : new()
    {
        var v = (await db.Configs.FindAsync(clave))?.Valor;
        if (string.IsNullOrEmpty(v)) return new T();
        try { return JsonSerializer.Deserialize<T>(v, Opc) ?? new T(); } catch { return new T(); }
    }
    async Task Escribir(string clave, object o)
    {
        var v = JsonSerializer.Serialize(o, Opc);
        var c = await db.Configs.FindAsync(clave);
        if (c == null) db.Configs.Add(new Config { Clave = clave, Valor = v }); else c.Valor = v;
        await db.SaveChangesAsync();
    }
    public Task<Ficha> FichaDe(int u) => Leer<Ficha>($"marcas:{u}");
    public Task<Dados> DadosDe(int u) => Leer<Dados>($"dados:{u}");
    public Task<List<Noticia>> Noticias() => Leer<List<Noticia>>("marcas:noticias");

    static void Dia(Ficha f)
    {
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        if (f.Ult == hoy) return;
        f.Racha = f.Ult == Reloj.Hoy.AddDays(-1).ToString("yyyy-MM-dd") ? f.Racha + 1 : 1;
        f.RachaMax = Math.Max(f.RachaMax, f.Racha);
        f.Dias++; f.Ult = hoy;
    }

    /// <summary>Dado de constancia: quien juega hoy a tres juegos distintos (gane o pierda) tiene una tirada extra del día. Se llama al acabar
    /// cualquier partida; devuelve la tirada (o null si aún no toca o ya se dio hoy). Pensado para quien lo tiene más difícil con algunos juegos.</summary>
    public async Task<object?> Constancia(int u, string juego)
    {
        var d = await DadosDe(u);
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        if (d.D != hoy) { d.D = hoy; d.J = new(); d.P = new(); d.Nueva = false; d.N = 0; }
        if (!d.P.Contains(juego)) { d.P.Add(juego); await Escribir($"dados:{u}", d); }
        if (d.P.Count < 3 || d.J.Contains("constancia")) return null;
        return await Tirar(u, "constancia", "Por jugar a tres juegos distintos hoy");
    }

    /// <summary>Cuenta el día para la racha (partidas que no pasan por Apuntar: diarias, duelos).</summary>
    /// <param name="pieza">si cuenta como partida terminada: da una pieza del puzzle de la casa (no para cuidar la Briska de bolsillo)</param>
    public async Task Actividad(int u, bool pieza = true)
    {
        if (pieza) await puzzle.Ganar(u);
        var f = await FichaDe(u);
        if (f.Ult == Reloj.Hoy.ToString("yyyy-MM-dd")) return;
        Dia(f); await Escribir($"marcas:{u}", f);
    }

    /// <summary>¿Es de un país de «Briska por el mundo» que aún no ha abierto? (su juego o una de sus Briskas)</summary>
    public static bool DePaisCerrado(string juego) => (juego == CangurosAustralia.Juego && !CangurosAustralia.YaAbierto) || (juego == PinballCarretera.Juego && !PinballCarretera.YaAbierto) || (juego == CafeEtiopia.Juego && !CafeEtiopia.YaAbierto) || (juego == SambaBrasil.Juego && !SambaBrasil.YaAbierto) || (juego == CachorrosLondres.Juego && !CachorrosLondres.YaAbierto) || (juego == CarreraKenia.Juego && !CarreraKenia.YaAbierto) || (juego == SafariSudafrica.Juego && !SafariSudafrica.YaAbierto) || (juego == LemurMadagascar.Juego && !LemurMadagascar.YaAbierto) || (juego == HieloAntartida.Juego && !HieloAntartida.YaAbierto) || (juego == LlamaPeru.Juego && !LlamaPeru.YaAbierto) || (juego == PinatasMexico.Juego && !PinatasMexico.YaAbierto) || (juego == AwaleSenegal.Juego && !AwaleSenegal.YaAbierto) || (juego == AzulejosMarruecos.Juego && !AzulejosMarruecos.YaAbierto) || (juego == OlimpiadasGrecia.Juego && !OlimpiadasGrecia.YaAbierto) || (juego == TrineoLaponia.Juego && !TrineoLaponia.YaAbierto) || (juego == DrakkarNoruega.Juego && !DrakkarNoruega.YaAbierto) || (juego == LeneraRusia.Juego && !LeneraRusia.YaAbierto) || (juego == AlfombraArabia.Juego && !AlfombraArabia.YaAbierto) || (PiramideEgipto.EsSuyo(juego) && !PiramideEgipto.YaAbierto) || MundoBriska.Paises.Any(p => !p.YaAbierto &&
        ((p == MundoBriska.Japon && juego == CruzaJapon.Juego) || (p == MundoBriska.India && juego == SerpienteIndia.Juego) || (p == MundoBriska.Italia && juego == RallyItalia.Juego) || (juego.StartsWith("briska:") && p.Briskas.Any(b => b.Id == juego[7..]))));

    public async Task Anunciar(int u, string juego, int valor)
    {
        if (DePaisCerrado(juego)) return;   // quien entra antes de hora (el administrador) no da la noticia: es sorpresa
        var l = await Noticias();
        l.Insert(0, new Noticia(u, juego, valor, Reloj.Ahora.ToString("yyyy-MM-dd HH:mm")));
        await Escribir("marcas:noticias", l.Take(15).ToList());
    }

    static bool Mejor(Juego j, int v, Marca m) => m.N == 0 || m.F == null ? true : MenosEsMejor(j) ? v < m.M : v > m.M;

    /// <summary>¿Cumple el reto del dado?</summary>
    static bool Exito(string juego, int valor, bool exito) => juego switch
    {
        "secuencia" => valor >= 7,
        "bolas" => valor >= 4,
        "tablas" => valor >= 20,
        "pingpongbot" => valor >= 5,
        "cacas" => valor >= Pages.Juegos.CacasModel.Reto,
        _ => exito,
    };

    /// <summary>Apunta una partida de un juego del móvil. «valor»: nivel, aciertos o segundos (cifras/aventura, solo si «exito»).
    /// Devuelve si es récord personal y, si cumple el reto, la tirada del dado (o por qué no la hay).</summary>
    public async Task<(bool Record, int Mejor, object? Dado)> Apuntar(int u, string juego, int valor, bool exito)
    {
        var j = Buscar(juego);
        if (j != null) await puzzle.Ganar(u);   // cada partida terminada, una pieza del puzzle de la casa
        if (j == null || j.Formato is "puntos" || juego is "globos" or "arkanoid" or "comecocos") return (false, 0, null);
        var max = juego switch { "secuencia" => 99, "bolas" => 60, "pingpongbot" => 10, "tablas" => 300, "ruta" => 9999, "cacas" => 9999, "croquetas" => 49999, "cruza" => 99999, "serpiente" => 999999, "alfombra" => 999999, "lenera" => 9999999, "drakkar" => 9999999, "trineo" => 9999999, "olimpiadas" => 3600, "azulejos" => 22000, "awale" => 4400, "pinatas" => 999999, "llama" => 6000, "hielo" => 7500, "lemur" => 999999, "safari" => 880, "carrera" => 999999, "cachorros" => 12000, "rally" => 2800, "samba" => 130000, "cafe" => 9000, "pinball" => 5000000, "canguros" => 13000, "borron" => 99, "bumpy" => 999, _ => 24 * 3600 };
        valor = Math.Clamp(valor, 0, max);
        var cuenta = j.Formato != "seg" || exito;   // en los de tiempo solo cuentan las ganadas
        exito = Exito(juego, valor, exito);
        var f = await FichaDe(u);
        var m = f.J.TryGetValue(juego, out var x) ? x : f.J[juego] = new Marca();
        var record = cuenta && valor > 0 && Mejor(j, valor, m);
        m.N++; if (exito) m.E++;
        if (record) { m.M = valor; m.F = Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"); }
        Dia(f);
        await Escribir($"marcas:{u}", f);
        if (record) await Anunciar(u, juego, valor);
        var dado = exito && j.Reto != null ? await Tirar(u, juego, $"Por {j.Reto} en {j.Nombre}") : null;
        dado ??= await Constancia(u, juego);
        return (record, m.M, dado);
    }

    /// <summary>Récords que ya había en el móvil (antes de guardarlos aquí): se quedan los mejores. No da dado ni noticia.</summary>
    public async Task Importar(int u, Dictionary<string, (int Mejor, int Partidas, int Exitos)> datos)
    {
        var f = await FichaDe(u); var cambia = false;
        foreach (var (juego, d) in datos)
        {
            var j = Buscar(juego); if (j == null || d.Mejor <= 0) continue;
            var m = f.J.TryGetValue(juego, out var x) ? x : f.J[juego] = new Marca();
            if (Mejor(j, d.Mejor, m)) { m.M = d.Mejor; m.F ??= Reloj.Ahora.ToString("yyyy-MM-dd HH:mm"); cambia = true; }
            if (d.Partidas > m.N) { m.N = d.Partidas; cambia = true; }
            if (d.Exitos > m.E) { m.E = d.Exitos; cambia = true; }
        }
        if (cambia) await Escribir($"marcas:{u}", f);
    }

    // ---------- Dado de la BriskaFama ----------
    /// <summary>Tirada del día de un juego. Null si ese juego ya dio su tirada hoy; {sinDado} si hoy ya entraron las
    /// tres Briskas del día o ya están todas (para poder decirlo). La escalera de Briska: cada Briska del día cuesta más
    /// (ver <see cref="Briskas.TirarDado"/>).</summary>
    public async Task<object?> Tirar(int u, string juego, string motivo)
    {
        await turnoDado.WaitAsync();
        try { return await TirarSinTurno(u, juego, motivo); }
        finally { turnoDado.Release(); }
    }

    async Task<object?> TirarSinTurno(int u, string juego, string motivo)
    {
        var ya = await briskas.Desbloqueadas(u);
        var total = Briskas.Total;
        var d = await DadosDe(u);
        var hoy = Reloj.Hoy.ToString("yyyy-MM-dd");
        if (d.D != hoy) { d.D = hoy; d.J = new(); d.P = new(); d.Nueva = false; d.N = 0; }
        if (d.Nueva && d.N == 0) d.N = 1;   // días guardados con la regla de antes (una al día)
        if (d.J.Contains(juego)) return null;   // la tirada de este juego ya se dio hoy (o ya se avisó de por qué no)
        d.J.Add(juego);
        string? sin = Briskas.Todas.All(b => ya.Contains(b.Id)) ? "todas" : d.N >= Briskas.MaxAlDia ? "hoy" : null;
        if (sin != null) { await Escribir($"dados:{u}", d); return new { sinDado = sin, motivo, hoy = d.N }; }
        d.T++;
        var nivel = d.N;
        var (cara, b, nueva, _, pruebas) = await briskas.TirarDado(u, nivel);
        if (nueva) { d.N++; d.Nueva = true; d.S++; }
        await Escribir($"dados:{u}", d);
        if (nueva && b != null) await Anunciar(u, "briska:" + b.Id, 0);
        var tengo = Briskas.Fundadoras.Length + ya.Count + (nueva ? 1 : 0);
        return new
        {
            cara, nueva, motivo, tengo, total, nivel, hoy = d.N, max = Briskas.MaxAlDia,
            pruebas = pruebas.Select(x => new { id = x.Id, ok = x.Ok }),
            briska = b == null ? null : new { id = b.Id, nombre = b.Nombre, frase = b.Frase, img = briskas.Imagen(b) },
        };
    }

    // ---------- La tirada del día (Javier, 2026-12-28: «tienen que tocar más Briskas») ----------
    /// <summary>No: ya la ha usado, o ya no caben más Briskas. Jugar: la tendrá en cuanto juegue una partida. Lista: a tirar.</summary>
    public enum DelDia { No, Jugar, Lista }
    const string ClaveDia = "dia";
    static readonly SemaphoreSlim turnoDado = new(1, 1);   // todas las tiradas, de una en una: dos a la vez se pisaban

    public async Task<DelDia> TiradaDelDia(int u)
    {
        var hoy = Reloj.Hoy;
        var d = await DadosDe(u);
        var esHoy = d.D == hoy.ToString("yyyy-MM-dd");
        if (esHoy && (d.J.Contains(ClaveDia) || d.N >= Briskas.MaxAlDia)) return DelDia.No;
        var ya = await briskas.Desbloqueadas(u);
        if (Briskas.Todas.All(b => ya.Contains(b.Id))) return DelDia.No;
        if (esHoy && (d.J.Count > 0 || d.P.Count > 0)) return DelDia.Lista;
        if ((await FichaDe(u)).Ult == hoy.ToString("yyyy-MM-dd")) return DelDia.Lista;
        // Línea del tiempo e Historia solo dejan su partida en la base de datos
        var desde = DateTime.UtcNow.AddDays(-2);
        var fines = await db.JuegoPartidas.Where(p => p.UsuarioId == u && p.Fin > desde).Select(p => p.Fin!.Value).ToListAsync();
        return fines.Any(f => DateOnly.FromDateTime(Reloj.Local(f)) == hoy) ? DelDia.Lista : DelDia.Jugar;
    }

    /// <summary>Gasta la tirada del día. Null si no la tiene. De una en una: un doble toque no tira dos veces.</summary>
    public async Task<object?> TirarDelDia(int u)
    {
        await turnoDado.WaitAsync();
        try { return await TiradaDelDia(u) == DelDia.Lista ? await TirarSinTurno(u, ClaveDia, "La tirada del día, por haber jugado hoy") : null; }
        finally { turnoDado.Release(); }
    }

    /// <summary>Dado para quien gana un duelo (desde los servicios singleton, con su propio scope).</summary>
    public static async Task<object?> DadoDuelo(IServiceScopeFactory scopes, int ganador, int perdedor, string duelo)
    {
        using var s = scopes.CreateScope();
        var m = s.ServiceProvider.GetRequiredService<Marcas>();
        await m.Actividad(ganador); await m.Actividad(perdedor);
        var (nombre, reto) = RetosDuelo[duelo];
        return await m.Tirar(ganador, duelo, $"Por {reto} en {nombre}");
    }

    // ---------- Lectura para la pantalla de récords ----------
    public record Fila(int U, int Valor, int Partidas, string? Fecha);

    /// <summary>Clasificación de cada juego (mejor primero).</summary>
    public async Task<Dictionary<string, List<Fila>>> Clasificaciones(IEnumerable<int> usuarios)
    {
        var res = Solos.ToDictionary(j => j.Id, _ => new List<Fila>());
        foreach (var u in usuarios)
        {
            var f = await FichaDe(u);
            foreach (var (k, m) in f.J)
                if (res.ContainsKey(k) && m.M > 0 && !DePaisCerrado(k)) res[k].Add(new Fila(u, m.M, m.N, m.F));
        }
        // Partidas diarias y semanales (en la base de datos)
        var claves = new[] { "globos", "arkanoid", "comecocos", "linea", "historia" };
        var filas = await db.JuegoPartidas.Where(p => claves.Contains(p.Juego) && p.Fin != null)
            .Select(p => new { p.UsuarioId, p.Juego, p.Gano, p.Inicio, p.Fin, p.Palabras }).ToListAsync();
        foreach (var g in filas.GroupBy(p => (p.UsuarioId, p.Juego)))
        {
            var (u, k) = g.Key;
            if (k is "linea" or "historia")
            {
                var suma = g.Sum(p => p.Palabras);
                if (suma > 0) res[k].Add(new Fila(u, suma, g.Count(), null));
                continue;
            }
            var ganadas = g.Where(p => p.Gano).Select(p => new { Seg = (int)Math.Max(1, (p.Fin!.Value - p.Inicio).TotalSeconds), p.Fin }).OrderBy(p => p.Seg).ToList();
            if (ganadas.Count > 0) res[k].Add(new Fila(u, ganadas[0].Seg, g.Count(), Reloj.Local(ganadas[0].Fin!.Value).ToString("yyyy-MM-dd HH:mm")));
        }
        foreach (var j in Solos)
            res[j.Id] = (MenosEsMejor(j) ? res[j.Id].OrderBy(f => f.Valor) : res[j.Id].OrderByDescending(f => f.Valor))
                .ThenBy(f => f.Fecha ?? "9").ToList();
        return res;
    }

    public record Cara(int A, int B, int VA, int VB, int Empates);

    /// <summary>Marcadores de cada duelo por pareja.</summary>
    public async Task<Dictionary<string, List<Cara>>> Marcadores()
    {
        var res = Duelos.ToDictionary(d => d.Id, _ => new List<Cara>());
        var cfg = await db.Configs.Where(c => c.Clave.StartsWith("pingpong:") || c.Clave.StartsWith("flota:") || c.Clave.StartsWith("jaque:")).ToListAsync();
        foreach (var c in cfg)
        {
            var p = c.Clave.Split(':'); var ids = p[1].Split('-');
            if (ids.Length != 2 || !int.TryParse(ids[0], out var a) || !int.TryParse(ids[1], out var b)) continue;
            var v = c.Valor.Split(',').Select(x => int.TryParse(x, out var n) ? n : 0).ToArray();
            if (v.Sum() > 0) res[p[0]].Add(new Cara(a, b, v.ElementAtOrDefault(0), v.ElementAtOrDefault(1), v.ElementAtOrDefault(2)));
        }
        var rondas = await db.DueloRondas.Select(r => new { r.AId, r.BId, r.GanadorId }).ToListAsync();
        foreach (var g in rondas.GroupBy(r => (Math.Min(r.AId, r.BId), Math.Max(r.AId, r.BId))))
        {
            var (a, b) = g.Key;
            if (a == b) continue;
            res["duelo"].Add(new Cara(a, b, g.Count(r => r.GanadorId == a), g.Count(r => r.GanadorId == b), g.Count(r => r.GanadorId == null)));
        }
        foreach (var k in res.Keys) res[k] = res[k].OrderByDescending(c => c.VA + c.VB + c.Empates).ToList();
        return res;
    }

    /// <summary>Cuántas partidas ha jugado cada uno a cada juego (también las que no dieron récord, las diarias y los duelos).</summary>
    public async Task<Dictionary<int, Dictionary<string, int>>> Jugadas(IReadOnlyCollection<int> usuarios, Dictionary<string, List<Fila>> clasif, Dictionary<string, List<Cara>> duelos)
    {
        var jugadas = usuarios.ToDictionary(k => k, _ => new Dictionary<string, int>());
        foreach (var (k, l) in clasif) foreach (var f in l) if (jugadas.ContainsKey(f.U)) jugadas[f.U][k] = f.Partidas;
        foreach (var u in usuarios)
            foreach (var (k, m) in (await FichaDe(u)).J) if (!DePaisCerrado(k) && m.N > jugadas[u].GetValueOrDefault(k)) jugadas[u][k] = m.N;   // también las partidas sin récord
        var diarias = await db.JuegoPartidas.Where(p => p.Fin != null).GroupBy(p => new { p.UsuarioId, p.Juego }).Select(g => new { g.Key.UsuarioId, g.Key.Juego, N = g.Count() }).ToListAsync();
        foreach (var d in diarias) if (jugadas.ContainsKey(d.UsuarioId) && Buscar(d.Juego) != null) jugadas[d.UsuarioId][d.Juego] = d.N;
        foreach (var (k, l) in duelos) foreach (var c in l)
            foreach (var u in new[] { c.A, c.B }) if (jugadas.ContainsKey(u)) jugadas[u][k] = jugadas[u].GetValueOrDefault(k) + c.VA + c.VB + c.Empates;
        return jugadas;
    }

    /// <summary>Murdokus resueltos por cada uno (casos de la casa, del calendario y los de Mundo): Config «murdoku:{usuario}:…» con Resuelta.</summary>
    public async Task<Dictionary<int, int>> Murdokus()
    {
        var r = new Dictionary<int, int>();
        foreach (var clave in await db.Configs.Where(c => c.Clave.StartsWith("murdoku:") && c.Valor.Contains("\"Resuelta\":true")).Select(c => c.Clave).ToListAsync())
            if (int.TryParse(clave.Split(':')[1], out var u)) r[u] = r.GetValueOrDefault(u) + 1;
        return r;
    }
}
