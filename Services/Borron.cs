using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Love.Data;
using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Services;

/// <summary>
/// El Borrón (Javier, 2026-12-13; diseño en .arq/borradores/borron.md): una aventura en la que lo que se escribe, pasa.
/// Todo lo decide el servidor; el móvil solo pinta. Guardado en Config:
/// - borron:{usuario}: por dónde va, decisiones, piezas de su retrato.
/// - borron:reglas:{usuario}: lo que se le resiste (cajas de repaso 0-5 y últimas faltas). Solo lo ven Javi y Raquel.
/// - borron:texto:{usuario}: el texto libre que está leyendo el agente (ver <see cref="BorronLector"/>).
/// </summary>
public class Borron(BorronContenido contenido, ConfigService cfg, AppDb db, Marcas marcas, BorronLector lector)
{
    public const string ClaveNinos = "borron:ninos";
    public const int Cols = 4, Filas = 6, PiezasPorCapitulo = 3;
    /// <summary>Marca de hueco dentro de una frase: un carácter de uso privado por hueco (no se puede teclear).</summary>
    const int Marca0 = 0xE000, MarcaFin = 0xE0FF;
    static readonly int[] Espera = [0, 1, 3, 7, 15, 30];
    public const int CajaDominada = 4;
    static readonly JsonSerializerOptions Js = new(JsonSerializerDefaults.Web);
    static readonly ConcurrentDictionary<int, SemaphoreSlim> candados = new();
    public BorronContenido C => contenido;

    // ---------- Quién juega ----------
    public static bool Mayor(ClaimsPrincipal u) => u.EsAdmin() || u.IsInRole(nameof(Rol.Raquel));
    public async Task<bool> Abierto() => await cfg.Get(ClaveNinos, "0") == "1";
    public Task Abrir(bool si) => cfg.Set(ClaveNinos, si ? "1" : "0");
    /// <summary>Javi y Raquel siempre; los niños, cuando Javi lo abra (en «Qué se les resiste»). Los invitados no tienen retrato.</summary>
    public async Task<bool> Puede(ClaimsPrincipal u) =>
        u.Identity?.IsAuthenticated == true && (Mayor(u) || u.EsNina() && await Abierto());

    /// <summary>Nivel de salida: hasta 10 años, A; 11 y 12, B; el resto, C.</summary>
    public static string NivelDe(Nina? n) => n == null ? "C" : n.EdadEn(Reloj.Hoy) switch { <= 10 => "A", <= 12 => "B", _ => "C" };

    // ---------- Lo guardado ----------
    public class HuecoVivo : BorronContenido.Hueco
    {
        public int F { get; set; }                  // en qué frase va
        public int Fallos { get; set; }
        public int Otras { get; set; }              // respuestas que no son faltas
        public List<string> Falladas { get; set; } = [];
        public bool Soplada { get; set; }          // se le enseñó sin haber fallado: no cuenta a la primera
        public string? Gag { get; set; }
        public string? Pista { get; set; }
    }
    public class Paso
    {
        public string Escena { get; set; } = "";
        public string Nivel { get; set; } = "";
        public string Modo { get; set; } = "";       // "" (solo historia) · dibujo · runa · acertijo · voz · libre · mancha
        public bool Hecho { get; set; }
        public bool SinVoz { get; set; }
        public string? Dicta { get; set; }
        public int Otras { get; set; }
        public int Hueco { get; set; }
        public List<string> Frases { get; set; } = [];
        public List<HuecoVivo> Huecos { get; set; } = [];
        public List<int> Nuevas { get; set; } = [];  // piezas ganadas al llegar al final
    }
    public class Estado
    {
        public string? Cap { get; set; }
        public Paso? Paso { get; set; }
        public string? Forzado { get; set; }         // Javi y Raquel pueden probar otro nivel
        public Dictionary<string, string> Dec { get; set; } = [];
        public List<string> FaltasTexto { get; set; } = [];
        public Dictionary<string, int> Caps { get; set; } = [];   // capítulo → veces terminado
        public int Semilla { get; set; } = Random.Shared.Next(1, int.MaxValue);
        public List<int> Piezas { get; set; } = [];
        public List<int> Puestas { get; set; } = [];
        public List<string> Retratos { get; set; } = [];
    }
    public record Falta(string Texto, string Correcto, string Dia);
    public class Ficha
    {
        public int V { get; set; }
        public int B { get; set; }                   // bien a la primera
        public int C { get; set; }                   // corregidas
        public int Caja { get; set; }
        public string? Prox { get; set; }
        public List<Falta> Faltas { get; set; } = [];
    }

    async Task<T> Leer<T>(string clave) where T : new()
    {
        var v = await cfg.Get(clave);
        if (v == "") return new T();
        try { return JsonSerializer.Deserialize<T>(v, Js) ?? new T(); } catch (JsonException) { return new T(); }
    }
    public Task<Estado> De(int u) => Leer<Estado>($"borron:{u}");
    public Task<Dictionary<string, Ficha>> ReglasDe(int u) => Leer<Dictionary<string, Ficha>>($"borron:reglas:{u}");
    async Task Guardar(int u, Estado e, Dictionary<string, Ficha>? r = null)
    {
        if (r != null) await cfg.Set($"borron:reglas:{u}", JsonSerializer.Serialize(r, Js));
        await cfg.Set($"borron:{u}", JsonSerializer.Serialize(e, Js));
    }
    static async Task<T> Solo<T>(int u, Func<Task<T>> f)
    {
        var c = candados.GetOrAdd(u, _ => new(1, 1));
        await c.WaitAsync();
        try { return await f(); } finally { c.Release(); }
    }

    // ---------- Repaso espaciado ----------
    static string Dia(int mas = 0) => Reloj.Hoy.AddDays(mas).ToString("yyyy-MM-dd");
    static Ficha FichaDe(Dictionary<string, Ficha> r, string regla) => r.TryGetValue(regla, out var f) ? f : r[regla] = new();
    static bool Toca(Ficha f) => f.Prox == null || string.CompareOrdinal(f.Prox, Dia()) <= 0;

    /// <summary>A la primera. La caja solo sube si ya le tocaba repaso (acertarla cinco veces hoy no es dominarla).</summary>
    public static void ALaPrimera(Dictionary<string, Ficha> r, IEnumerable<string> reglas)
    {
        foreach (var id in reglas.Distinct())
        {
            var f = FichaDe(r, id);
            f.V++; f.B++;
            if (!Toca(f)) continue;
            f.Caja = Math.Min(5, f.Caja + 1);
            f.Prox = Dia(Espera[f.Caja]);
        }
    }
    static void Fallada(Dictionary<string, Ficha> r, string regla, string texto, string correcto)
    {
        var f = FichaDe(r, regla);
        f.V++; f.Caja = 0; f.Prox = Dia();
        f.Faltas.Insert(0, new(Corta(texto, 60), correcto, Dia()));
        if (f.Faltas.Count > 10) f.Faltas.RemoveRange(10, f.Faltas.Count - 10);
    }
    public static int Dominadas(Dictionary<string, Ficha> r) => r.Values.Count(f => f.Caja >= CajaDominada);
    static string Corta(string s, int n) => s.Length > n ? s[..n] + "…" : s;

    /// <summary>
    /// Qué variante de la escena le toca: ~60 % lo que le cuesta, 25 % nuevo, 15 % lo que domina; dentro de eso, la más
    /// cercana a su nivel. Se abre el nivel de arriba si lo borda y el de abajo si hay algo suyo que se le resiste.
    /// </summary>
    public static string ElegirNivel(JsonObject variantes, Dictionary<string, Ficha> r, string salida, Random? azar = null)
    {
        const string niveles = "ABC";
        azar ??= Random.Shared;
        int ini = niveles.IndexOf(salida[0]), tot = r.Values.Sum(f => f.V), bien = r.Values.Sum(f => f.B);
        var grupos = new[] { new List<int>(), new List<int>(), new List<int>() };   // cuesta · nuevo o en marcha · domina
        for (var i = Math.Max(0, ini - 1); i <= Math.Min(2, ini + 1); i++)
        {
            if (variantes[niveles[i].ToString()] is not JsonObject v) continue;
            var fs = ReglasDeVariante(v).Select(x => r.GetValueOrDefault(x)).ToList();
            var cuesta = fs.Any(f => f is { Caja: <= 1 } && f.V > f.B);
            if (i > ini && !(tot >= 12 && bien >= tot * .85)) continue;
            if (i < ini && !cuesta && !(tot >= 6 && bien < tot * .5)) continue;
            grupos[cuesta ? 0 : fs.Count > 0 && fs.All(f => f?.Caja >= CajaDominada) ? 2 : 1].Add(i);
        }
        int[] peso = [60, 25, 15];
        var total = grupos.Select((g, k) => g.Count > 0 ? peso[k] : 0).Sum();
        if (total == 0) return salida;
        var x = azar.Next(total);
        for (var k = 0; k < 3; k++)
        {
            if (grupos[k].Count == 0) continue;
            if ((x -= peso[k]) < 0) return niveles[grupos[k].OrderBy(i => Math.Abs(i - ini)).ThenByDescending(i => i).First()].ToString();
        }
        return salida;
    }
    static IEnumerable<string> ReglasDeVariante(JsonObject v) =>
        ((v["huecos"] as JsonArray)?.SelectMany(h => h!["reglas"]!.AsArray()) ?? (v["reglas"] as JsonObject)?.SelectMany(k => k.Value!.AsArray()) ?? [])
        .Select(x => x!.GetValue<string>()).Distinct();

    // ---------- Escenas ----------
    static string S(JsonObject? o, string k) => BorronContenido.S(o, k);
    JsonObject? Cap(Estado e) => e.Cap == null ? null : contenido.Capitulo(e.Cap);
    JsonObject? EscenaDe(Estado e) => e.Paso != null && Cap(e) is { } c ? BorronContenido.Escena(c, e.Paso.Escena) : null;
    static JsonObject? Variante(JsonObject esc, Paso p) => esc["reto"]?["variantes"]?[p.Nivel] as JsonObject;

    static string Marcada(string frase) => Regex.Replace(frase, @"\{(\d+)\}", m => ((char)(Marca0 + int.Parse(m.Groups[1].Value))).ToString());
    static HuecoVivo Vivo(BorronContenido.Hueco h, int f) =>
        new() { Ok = h.Ok, Runa = h.Runa, Dibujo = h.Dibujo, Reglas = h.Reglas, Malas = h.Malas, Mayus = h.Mayus, Punt = h.Punt, F = f };
    static void PonFrase(Paso p, JsonObject v)
    {
        p.Frases = [Marcada(S(v, "frase"))];
        p.Huecos = v["huecos"]!.AsArray().Select(h => Vivo(BorronContenido.Leer<BorronContenido.Hueco>(h!), 0)).ToList();
        p.Hueco = 0;
    }

    /// <summary>Entra en una escena y la deja lista. Devuelve la tirada del dado si con ella se acaba el capítulo.</summary>
    async Task<object?> Entrar(int u, Estado e, Dictionary<string, Ficha> r, string salida, string id)
    {
        var esc = BorronContenido.Escena(Cap(e)!, id) ?? throw new InvalidOperationException($"Borrón: no existe la escena {id}");
        var p = e.Paso = new Paso { Escena = id, Nivel = e.Forzado ?? salida };
        if (esc["reto"] is JsonObject reto)
        {
            p.Modo = S(reto, "modo");
            if (reto["variantes"] is JsonObject vs)
            {
                if (e.Forzado == null) p.Nivel = ElegirNivel(vs, r, salida);
                var v = vs[p.Nivel]!.AsObject();
                if (p.Modo == "voz") p.Dicta = S(v, "dicta"); else PonFrase(p, v);
            }
            if (p.Modo == "mancha")
            {
                // Lo que falló en su texto y, después, lo que le toca repasar (lo que más se le resiste, primero)
                var ids = e.FaltasTexto.Concat(r.Where(x => x.Value.V > 0 && x.Value.Prox != null && Toca(x.Value)).OrderBy(x => x.Value.Caja).ThenByDescending(x => x.Value.V - x.Value.B).Select(x => x.Key))
                    .Distinct().Where(x => contenido.Banco(x).Count > 0).Take(2).ToList();
                if (ids.Count == 0) return await Entrar(u, e, r, salida, S(esc, "sigue"));
                foreach (var regla in ids)
                {
                    var b = contenido.Banco(regla);
                    var x = b[Random.Shared.Next(b.Count)];
                    p.Frases.Add(x.Frase.Replace("{0}", ((char)(Marca0 + p.Huecos.Count)).ToString()));
                    p.Huecos.Add(Vivo(x, p.Frases.Count - 1));
                }
            }
        }
        return esc["final"]?.GetValue<bool>() == true ? await Terminar(u, e, r) : null;
    }

    async Task<object?> Terminar(int u, Estado e, Dictionary<string, Ficha> r)
    {
        var primera = e.Caps.GetValueOrDefault(e.Cap!) == 0;
        e.Caps[e.Cap!] = e.Caps.GetValueOrDefault(e.Cap!) + 1;
        if (primera)
        {
            var libres = Enumerable.Range(0, Cols * Filas).Except(e.Piezas).ToArray();
            Random.Shared.Shuffle(libres);
            e.Paso!.Nuevas = libres.Take(PiezasPorCapitulo).ToList();
            e.Piezas.AddRange(e.Paso.Nuevas);
        }
        e.FaltasTexto = [];
        await Guardar(u, e, r);   // antes del dado: si algo falla detrás, el capítulo ya está terminado
        var (_, _, dado) = await marcas.Apuntar(u, "borron", Dominadas(r), true);
        return dado;
    }

    public Task<object> Empezar(int u, string salida, string cap, string? forzado) => Solo(u, async () =>
    {
        var e = await De(u);
        if (contenido.Capitulo(cap) is not { } c) return Vista(e);
        e.Cap = cap; e.Dec = []; e.FaltasTexto = []; e.Forzado = forzado is "A" or "B" or "C" ? forzado : null;
        var r = await ReglasDe(u);
        await Entrar(u, e, r, salida, S(c, "inicio"));
        await Guardar(u, e);
        return Vista(e);
    });

    /// <summary>Pasa a la escena siguiente (si la de ahora está hecha). Repetir la petición no avanza dos veces.</summary>
    public Task<object> Seguir(int u, string salida, string escena, string? opcion) => Solo(u, async () =>
    {
        var e = await De(u);
        if (EscenaDe(e) is not { } esc || e.Paso!.Escena != escena || e.Paso.Modo != "" && !e.Paso.Hecho) return Vista(e);
        var sigue = S(esc, "sigue");
        if (esc["decision"] is JsonObject d)
        {
            if (d["opciones"]!.AsArray().OfType<JsonObject>().FirstOrDefault(o => S(o, "id") == opcion) is not { } op) return Vista(e);
            e.Dec[S(d, "clave")] = opcion!;
            sigue = S(op, "sigue");
        }
        if (sigue == "") { e.Paso = null; e.Cap = null; await Guardar(u, e); return Vista(e); }
        var r = await ReglasDe(u);
        var dado = await Entrar(u, e, r, salida, sigue);
        await Guardar(u, e);
        return Vista(e, dado);
    });

    // ---------- Escribir ----------
    public record Respuesta(string Res, object Juego, string? Gag = null, string? Pista = null, int[]? Zona = null, int Letras = 0,
                            string? Solucion = null, string? Decir = null, string? Bueno = null);

    static readonly string[] Casis = ["Se te ha escapado un dedo. Mira bien las letras y vuelve.", "La pluma ha tropezado. Otra vez, sin prisa.", "Casi. Yo creo que ha sido la baba."];
    static readonly string[] Otras = ["La tinta se lo piensa… y dice que no es eso.", "Mmm. Bonita palabra, pero no abre nada.", "No ha pasado nada. Ni un triste «puf». Prueba con otra."];
    static string Azar(string[] a) => a[Random.Shared.Next(a.Length)];

    public Task<Respuesta> Escribir(int u, string escena, string texto, bool voz) => Solo(u, async () =>
    {
        texto = Limpio(texto, 300);
        var e = await De(u);
        if (EscenaDe(e) is not { } esc || e.Paso!.Escena != escena || e.Paso.Hecho || e.Paso.Modo == "") return new Respuesta("nada", Vista(e));
        var p = e.Paso;
        var r = await ReglasDe(u);
        Respuesta res;
        if (p.Modo == "voz" && p.Huecos.Count == 0) res = Frase(e, esc, r, texto);
        else if (p.Huecos.Count == 0) return new Respuesta("nada", Vista(e));   // texto libre: va por Libre()
        else res = UnHueco(e, esc, r, texto, voz);
        await Guardar(u, e, r);
        return res with { Juego = Vista(e) };
    });

    Respuesta UnHueco(Estado e, JsonObject esc, Dictionary<string, Ficha> r, string texto, bool voz)
    {
        var p = e.Paso!;
        var h = p.Huecos[p.Hueco];
        BorronLengua.Veredicto v;
        if (h.Punt)
        {
            var t = texto.Trim();
            v = h.Ok.Contains(t) ? new(BorronLengua.Tipo.Bien) : new(t.All(c => ",.;:¿?¡!".Contains(c)) && t != "" ? BorronLengua.Tipo.Falta : BorronLengua.Tipo.Otra, h.Reglas[0]);
        }
        else v = BorronLengua.Juzgar(texto, h.Ok, h.Reglas, h.Malas, h.Mayus);
        var bueno = h.Ok[0];
        switch (v.Tipo)
        {
            case BorronLengua.Tipo.Bien:
                foreach (var id in h.Falladas) FichaDe(r, id).C++;
                if (h.Falladas.Count == 0 && !h.Soplada) ALaPrimera(r, h.Reglas);
                if (++p.Hueco >= p.Huecos.Count) p.Hecho = true;
                // Lo que ha escrito, si valía otra forma
                return new("bien", 0, Bueno: h.Ok.First(o => h.Punt ? o == texto.Trim() : BorronLengua.Norma(o) == BorronLengua.Norma(texto)));
            case BorronLengua.Tipo.Falta:
                h.Fallos++;
                if (!h.Falladas.Contains(v.Regla!)) { h.Falladas.Add(v.Regla!); Fallada(r, v.Regla!, texto, bueno); }
                var regla = contenido.Buscar(v.Regla);
                h.Gag = v.Mala?.Gag ?? (S(esc, "gag") is { Length: > 0 } g ? g : "borronazo");
                h.Pista = h.Fallos == 1 ? v.Mala?.Pista ?? regla?.Pista : regla?.Truco;
                return new("mal", 0, h.Gag, h.Pista, h.Fallos >= 2 ? BorronLengua.Zona(texto, bueno) : null, bueno.Length, h.Fallos >= 3 ? bueno : null);
            default:
                h.Otras++;
                var msg = v.Tipo == BorronLengua.Tipo.Casi ? Azar(Casis) : S(esc["reto"] as JsonObject, "otra") is { Length: > 0 } o2 ? o2 : Azar(Otras);
                // Al tercer intento, alguien lo dice en voz alta. Si no hay voz (o ni por esas), sale en tinta dorada.
                var ensena = h.Otras >= 5 || h.Otras >= 3 && !voz;
                if (h.Otras >= 3) h.Soplada = true;
                return new("otra", 0, Pista: msg, Letras: bueno.Length, Solucion: ensena ? bueno : null, Decir: h.Otras >= 3 && !ensena ? bueno : null);
        }
    }

    const string Signos = "¡!¿?.,;:";
    /// <summary>La frase dictada, entera: lo que está bien se queda en el papel y lo demás vuelve a ser hueco.</summary>
    Respuesta Frase(Estado e, JsonObject esc, Dictionary<string, Ficha> r, string texto)
    {
        var p = e.Paso!;
        var v = Variante(esc, p)!;
        var unidades = p.Dicta!.Split(' ').Select(x => x.Replace('_', ' ')).ToList();
        var (trozos, coste) = BorronLengua.Alinear(unidades, texto);
        if (coste / unidades.Count > .5)
        {
            p.Otras++;
            if (p.Otras >= 3) { PonSinVoz(p, v); return new("otra", 0, Pista: "Vamos por partes, que este actor habla muy deprisa."); }
            return new("otra", 0, Pista: "Eso no es lo que ha dicho. Escúchalo otra vez, con paciencia.");
        }
        var malas = (v["malas"] as JsonArray)?.Select(m => BorronContenido.Leer<BorronLengua.Mala>(m!)).ToList() ?? [];
        var reglas = v["reglas"] as JsonObject;
        var frase = new List<string>();
        HuecoVivo? primero = null;
        var propio = false;
        foreach (var t in trozos)
        {
            var entero = string.Join(' ', unidades.Skip(t.Desde).Take(t.Hasta - t.Desde));
            var bueno = entero.Trim(Signos.ToCharArray());
            var ini = entero.IndexOf(bueno, StringComparison.Ordinal);
            string clave = BorronLengua.Norma(bueno);
            string[] rs = reglas?[clave]?.AsArray().Select(x => x!.GetValue<string>()).ToArray() ?? [];
            if (BorronLengua.Norma(t.Escrito) == clave) { frase.Add(entero); ALaPrimera(r, rs); continue; }
            var mias = malas.Where(m => BorronLengua.Norma(m.En) == clave).ToList();
            var h = new HuecoVivo { Ok = [bueno], Reglas = rs, Malas = mias };
            var j = BorronLengua.Juzgar(t.Escrito, h.Ok, rs, mias);
            if (j.Tipo == BorronLengua.Tipo.Falta)
            {
                h.Fallos = 1; h.Falladas = [j.Regla!];
                h.Gag = j.Mala?.Gag ?? (S(esc, "gag") is { Length: > 0 } g ? g : "borronazo");
                h.Pista = j.Mala?.Pista ?? contenido.Buscar(j.Regla)?.Pista;
                Fallada(r, j.Regla!, t.Escrito, bueno);
                if (primero == null || !propio && j.Mala?.Gag != null) { primero = h; propio = j.Mala?.Gag != null; }   // mejor, una con su propia broma
            }
            else h.Soplada = true;   // se la saltó o se le fue el dedo: se repite sin apuntarlo
            frase.Add(entero[..ini] + (char)(Marca0 + p.Huecos.Count) + entero[(ini + bueno.Length)..]);
            p.Huecos.Add(h);
        }
        p.Frases = [string.Join(' ', frase)];
        p.Hueco = 0;
        if (p.Huecos.Count == 0) { p.Hecho = true; return new("bien", 0, Bueno: p.Frases[0]); }
        return primero == null ? new("otra", 0, Pista: Azar(Casis)) : new("mal", 0, primero.Gag, p.Huecos[0].Pista ?? primero.Pista);
    }

    static void PonSinVoz(Paso p, JsonObject v) { p.SinVoz = true; PonFrase(p, v["sinVoz"]!.AsObject()); }

    /// <summary>No hay voz en español (o no se puede oír): la misma frase, con huecos y piedras.</summary>
    public Task<object> SinVoz(int u, string escena) => Solo(u, async () =>
    {
        var e = await De(u);
        if (EscenaDe(e) is { } esc && e.Paso is { Modo: "voz", Hecho: false, SinVoz: false } p && p.Escena == escena)
        {
            PonSinVoz(p, Variante(esc, p)!);
            await Guardar(u, e);
        }
        return Vista(e);
    });

    // ---------- Texto libre (lo lee el agente) ----------
    static string Limpio(string? s, int max)
    {
        s = new string((s ?? "").Where(c => c < Marca0 || c > 0xF8FF).Select(c => char.IsControl(c) ? ' ' : c).ToArray()).Trim();
        return s.Length > max ? s[..max] : s;
    }
    static string PorDecision(Estado e, JsonNode? n) =>
        n is JsonObject o ? e.Dec.Values.Select(d => S(o, d)).FirstOrDefault(x => x != "") ?? "" : n?.GetValue<string>() ?? "";
    static int Minimo(JsonObject esc, Paso p) => esc["reto"]?["min"]?[p.Nivel]?.GetValue<int>() ?? 1;
    static bool EsLibre(Paso? p, string escena) => p is { Modo: "libre", Hecho: false } && p.Escena == escena && p.Huecos.Count == 0;

    public Task<object> Libre(int u, string escena, string texto) => Solo<object>(u, async () =>
    {
        texto = Limpio(texto, 600);
        var e = await De(u);
        if (EscenaDe(e) is not { } esc || !EsLibre(e.Paso, escena)) return new { juego = Vista(e) };
        var faltan = Minimo(esc, e.Paso!) - BorronLengua.Palabras(texto).Length;
        if (faltan > 0) return new { corto = faltan };
        var reto = esc["reto"]!.AsObject();
        var r = await ReglasDe(u);
        var cuestan = r.Where(x => x.Value.V > x.Value.B).OrderBy(x => x.Value.Caja).Take(6).Select(x => x.Key).ToArray();
        await lector.Encargar(u, escena, texto, PorDecision(e, reto["situacion"]), e.Paso!.Nivel, cuestan);
        return new { leyendo = true };
    });

    /// <summary>¿Ha terminado de leer? Si el agente no llega (caído o más de 25 s), contesta la frase de reserva y se sigue.</summary>
    public Task<object> Lectura(int u, string escena) => Solo<object>(u, async () =>
    {
        var e = await De(u);
        if (EscenaDe(e) is not { } esc || !EsLibre(e.Paso, escena)) return new { juego = Vista(e) };
        var t = await lector.De(u);
        if (t == null || t.Escena != escena || t.Aplicado) return new { juego = Vista(e) };
        if (t.Pensando && !t.Caducado) return new { leyendo = true };
        var reto = esc["reto"]!.AsObject();
        var p = e.Paso!;
        Dictionary<string, Ficha>? r = null;
        var respuesta = t.Pensando || string.IsNullOrWhiteSpace(t.Respuesta) ? PorDecision(e, reto["reserva"]) : t.Respuesta;
        if (!t.Pensando && !t.Alerta && t.Faltas.Count > 0)
        {
            r = await ReglasDe(u);
            PonArreglos(p, t.Cuerpo, t.Faltas);
            foreach (var h in p.Huecos)
            {
                Fallada(r, h.Falladas[0], h.Gag!, h.Ok[0]);
                h.Gag = null;
                if (!e.FaltasTexto.Contains(h.Falladas[0])) e.FaltasTexto.Add(h.Falladas[0]);
            }
        }
        if (p.Huecos.Count == 0) p.Hecho = true;
        t.Aplicado = true; t.Pensando = false;
        await lector.Guardar(u, t);
        await Guardar(u, e, r);
        return new { respuesta, arreglo = p.Huecos.Count > 0 ? PorDecision(e, reto["arreglo"]) : null, juego = Vista(e) };
    });

    /// <summary>Cada falta de su texto, un hueco en su propia frase (recortada alrededor). En Gag va, de paso, lo que escribió.</summary>
    static void PonArreglos(Paso p, string texto, List<BorronLector.FaltaTexto> faltas)
    {
        var sitios = faltas.Select(f => (f, m: BorronLector.Buscar(texto, f.Fragmento))).Where(x => x.m != null).OrderBy(x => x.m!.Index).ToList();
        var tpl = texto;
        for (var i = sitios.Count - 1; i >= 0; i--)
            tpl = tpl[..sitios[i].m!.Index] + (char)(Marca0 + i) + tpl[(sitios[i].m!.Index + sitios[i].m!.Length)..];
        for (var i = 0; i < sitios.Count; i++)
        {
            var f = sitios[i].f;
            p.Frases.Add(Recorte(tpl, tpl.IndexOf((char)(Marca0 + i)), 42));
            p.Huecos.Add(new() { Ok = [f.Correcto], Reglas = [f.Regla], F = i, Fallos = 1, Falladas = [f.Regla], Pista = f.Pista, Gag = f.Fragmento, Mayus = f.Regla == "mayus" });
        }
    }
    static string Recorte(string s, int en, int lado)
    {
        int a = Math.Max(0, en - lado), b = Math.Min(s.Length, en + lado);
        if (a > 0) { var k = s.IndexOf(' ', a); if (k >= 0 && k < en) a = k + 1; }
        if (b < s.Length) { var k = s.LastIndexOf(' ', b - 1); if (k > en) b = k; }
        return (a > 0 ? "…" : "") + s[a..b] + (b < s.Length ? "…" : "");
    }

    // ---------- Su retrato ----------
    /// <summary>Coloca una pieza suya (el sitio lo comprueba el móvil, como en el puzzle de la casa).</summary>
    public Task<bool> Pieza(int u, int id) => Solo(u, async () =>
    {
        var e = await De(u);
        if (!e.Piezas.Contains(id) || e.Puestas.Contains(id)) return false;
        e.Puestas.Add(id);
        if (e.Puestas.Count == Cols * Filas && !e.Retratos.Contains("r1")) e.Retratos.Add("r1");
        await Guardar(u, e);
        return true;
    });

    // ---------- Lo que ve el móvil ----------
    /// <summary>Sin soluciones: solo la escena de ahora (la voz, claro, tiene que saber qué decir).</summary>
    public object Vista(Estado e, object? dado = null)
    {
        var puzzle = new { cols = Cols, filas = Filas, semilla = e.Semilla, puestas = e.Puestas, mias = e.Piezas.Except(e.Puestas) };
        var caps = contenido.Capitulos.Select(c => new { id = S(c, "id"), n = c["n"]!.GetValue<int>(), titulo = S(c, "titulo"), veces = e.Caps.GetValueOrDefault(S(c, "id")) });
        if (EscenaDe(e) is not { } esc) return new { caps, puzzle };
        var p = e.Paso!;
        object[] Textos(string k) => (esc[k] as JsonArray)?.OfType<JsonObject>().Where(t => Cumple(e, S(t, "si")))
            .Select(t => (object)new { q = S(t, "q"), t = S(t, "t"), ev = S(t, "ev") }).ToArray() ?? [];
        var d = esc["decision"] as JsonObject;
        return new
        {
            caps, puzzle, dado,
            escena = new
            {
                id = p.Escena, cap = S(Cap(e), "titulo"), fondo = S(esc, "fondo"), actores = esc["actores"], antes = Textos("antes"), despues = Textos("despues"),
                hecho = p.Hecho || p.Modo == "", empezada = p.Hueco > 0 || p.Huecos.Any(h => h.Fallos > 0), reto = Reto(e, esc), final = esc["final"]?.GetValue<bool>() == true,
                decision = d?["opciones"]!.AsArray().OfType<JsonObject>().Select(o => new { id = S(o, "id"), t = S(o, "t"), ico = S(o, "ico") }),
                nuevas = p.Nuevas.Count,
            },
            gags = Cap(e)!["gags"],
        };
    }

    static bool Cumple(Estado e, string si)
    {
        if (si == "") return true;
        if (si == "piezas") return e.Paso!.Nuevas.Count > 0;
        if (si == "repetido") return e.Paso!.Nuevas.Count == 0;
        var k = si.Split('=');
        return e.Dec.GetValueOrDefault(k[0]) == k[1];
    }

    object? Reto(Estado e, JsonObject esc)
    {
        var p = e.Paso!;
        if (p.Modo == "" || esc["reto"] is not JsonObject reto) return null;
        if (p.Modo == "libre" && p.Huecos.Count == 0)
            return new { modo = "libre", min = Minimo(esc, p), invita = PorDecision(e, reto["invita"]) };
        var dicta = p.Modo == "voz" && !p.SinVoz ? p.Dicta!.Replace('_', ' ') : null;
        if (p.Huecos.Count == 0) return new { modo = "voz", dicta, quien = S(reto, "voz"), encoge = reto["encoge"] != null };
        var i = Math.Min(p.Hueco, p.Huecos.Count - 1);
        var h = p.Huecos[i];
        return new
        {
            modo = p.Modo == "libre" ? "arreglo" : p.SinVoz ? "runa" : p.Modo, dicta, quien = S(reto, "voz"), encoge = reto["encoge"] != null,
            enunciado = S(Variante(esc, p), "enunciado"), frase = Segmentos(p, h.F), i, total = p.Huecos.Count,
            runa = p.Modo == "voz" && !p.SinVoz ? null : h.Runa,
            // En el acertijo, la silueta es una ayuda: solo si se atasca
            dibujo = p.Modo == "acertijo" && h.Otras < 2 && h.Fallos < 2 ? null : h.Dibujo,
            fallos = h.Fallos, pista = h.Fallos > 0 ? h.Pista : null, punt = h.Punt,
        };
    }

    /// <summary>La frase en trozos: {t} es texto; {h} es un hueco (con {t} si ya está resuelto).</summary>
    static List<object> Segmentos(Paso p, int f)
    {
        var r = new List<object>();
        var s = p.Frases[f];
        var ini = 0;
        for (var i = 0; i <= s.Length; i++)
        {
            if (i < s.Length && (s[i] < Marca0 || s[i] > MarcaFin)) continue;
            if (i > ini) r.Add(new { t = s[ini..i] });
            if (i < s.Length)
            {
                var k = s[i] - Marca0;
                var hecho = p.Hecho || k < p.Hueco;
                r.Add(new { h = k, t = hecho ? p.Huecos[k].Ok[0] : null, ahora = !hecho && k == p.Hueco });
            }
            ini = i + 1;
        }
        return r;
    }

    // ---------- Para Javi y Raquel ----------
    public record Resumen(int U, string Nombre, string Slug, string Nivel, Estado E, Dictionary<string, Ficha> R);
    public async Task<List<Resumen>> DeTodos()
    {
        var us = await db.Usuarios.Where(x => x.Rol != Rol.Invitado).Select(x => new { x.Id, x.Rol }).ToListAsync();
        var l = new List<Resumen>();
        foreach (var g in Marrones.Gente)
            if (us.FirstOrDefault(x => Marrones.SlugDe(x.Rol) == g.Slug) is { } x)
                l.Add(new(x.Id, g.Nombre, g.Slug, NivelDe(Ninas.De(x.Rol)), await De(x.Id), await ReglasDe(x.Id)));
        return l;
    }
}
