using System.Reflection;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace Love.Services;

/// <summary>
/// Repaso de que ninguna parada de «Briska por el mundo» asome antes de su día (Arq, 2026-12-29: el Rally se había quedado fuera de la lista).
/// Recorre <see cref="MundoBriska.Paises"/> y <see cref="MundoBriska.JuegosSinPais"/> y, por el otro lado, busca en el código todos los juegos
/// de parada (las clases con una constante «Juego…»), así que un juego nuevo sin país salta solo. Se pasa al arrancar en desarrollo y con
/// <c>dotnet run -- --sorpresas</c>; lo que ve de verdad la familia lo mira tools/mundo/sorpresas.js.
/// </summary>
public static class Sorpresas
{
    /// <summary>Lo que no cuadra; vacía si todo está bien.</summary>
    public static List<string> Fallos()
    {
        var l = new List<string>();
        var dePais = MundoBriska.Paises.SelectMany(p => p.Juegos.Select(j => (Juego: j, p.Abre, p.YaAbierto, De: p.Nombre)))
            .Concat(MundoBriska.JuegosSinPais.Select(j => (j.Juego, Abre: (DateTime?)j.Abre, YaAbierto: Reloj.Ahora >= j.Abre, De: "JuegosSinPais"))).ToList();
        var aProposito = MundoBriska.Paises.SelectMany(p => p.JuegosYaAbiertos).ToHashSet();

        // 1. Todo juego de parada que hay en el código tiene dueño
        foreach (var t in typeof(MundoBriska).Assembly.GetTypes().Where(t => t.Namespace == typeof(MundoBriska).Namespace))
            foreach (var f in t.GetFields(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static).Where(f => f.IsLiteral && f.FieldType == typeof(string) && f.Name.StartsWith("Juego")))
            {
                var id = (string)f.GetRawConstantValue()!;
                if (aProposito.Contains(id)) continue;
                if (dePais.All(j => j.Juego != id)) { l.Add($"{t.Name}: el juego «{id}» no está en los Juegos de ningún país (MundoBriska)"); continue; }
                // la puerta de su página y la de la lista tienen que abrir a la vez
                var pais = t.GetProperty("Pais", BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Static)?.GetValue(null) as MundoBriska.Pais;
                var abre = pais != null ? pais.Abre : t.GetField("Abre", BindingFlags.Public | BindingFlags.Static)?.GetValue(null) as DateTime?;
                foreach (var j in dePais.Where(j => j.Juego == id && j.Abre != abre)) l.Add($"{t.Name}: «{id}» abre el {abre:d-M-yyyy H:mm} en su página y el {j.Abre:d-M-yyyy H:mm} en {j.De}");
            }
        // 2. Cada uno, una vez, con su ficha en Récords y tapado hasta su hora
        foreach (var g in dePais.GroupBy(j => j.Juego).Where(g => g.Count() > 1)) l.Add($"«{g.Key}» está en más de un sitio: {string.Join(", ", g.Select(j => j.De))}");
        foreach (var j in dePais)
        {
            if (Marcas.Buscar(j.Juego) == null) l.Add($"{j.De}: «{j.Juego}» no está en Marcas.Solos");
            if (Marcas.DePaisCerrado(j.Juego) == j.YaAbierto) l.Add($"{j.De}: «{j.Juego}» debería estar {(j.YaAbierto ? "abierto" : "tapado")}");
        }
        // 3. Las Briskas de cada país, igual
        foreach (var p in MundoBriska.Paises)
        {
            if (!Briskas.Mundo.TryGetValue(p.Id, out var suyas)) { l.Add($"{p.Nombre}: sin Briskas en Briskas.Mundo"); continue; }
            foreach (var b in suyas) if (Marcas.DePaisCerrado("briska:" + b.Id) == p.YaAbierto || Briskas.DelMundo.Any(x => x.Id == b.Id) != p.YaAbierto) l.Add($"{p.Nombre}: la {b.Nombre} debería estar {(p.YaAbierto ? "a la vista" : "tapada")}");
        }
        foreach (var id in Briskas.Mundo.Keys.Where(k => MundoBriska.PaisDe(k) == null)) l.Add($"Briskas.Mundo: «{id}» no es ningún país");
        return l;
    }

    /// <summary>Lo que hoy tiene que estar tapado, en JSON, para tools/mundo/sorpresas.js.</summary>
    public static string Lista()
    {
        var juegos = Marcas.Solos.Where(j => Marcas.DePaisCerrado(j.Id)).Select(j => new { id = j.Id, nombre = j.Nombre, url = j.Url });
        var siguiente = MundoBriska.Paises.FirstOrDefault(p => !p.YaAbierto)?.Id;   // del siguiente destino sí se dice el nombre, en el mapa
        var paises = MundoBriska.Paises.Where(p => !p.YaAbierto).Select(p => new { id = p.Id, nombre = p.Nombre, url = p.Url, maestro = p.Maestro, anunciado = p.Id == siguiente, briskas = p.Briskas.Select(b => new { id = b.Id, nombre = b.Nombre }) });
        return JsonSerializer.Serialize(new { juegos, paises }, new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
    }
}
