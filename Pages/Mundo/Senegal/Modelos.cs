using Love.Pages.Adviento;
using Love.Services;

namespace Love.Pages.Mundo.Senegal;

// Las páginas de Senegal: la lógica es la de las de China (los modelos de Pages/Mundo) y aquí solo se dice qué país es.
// Cada una tiene su .cshtml con su texto. Ninguna existe hasta que Senegal abre ([SoloAbierto]).

[SoloAbierto("senegal")]
public class IndexModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PaisModel(mundo, briskas, marcas, env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class TourModel(IWebHostEnvironment env) : Mundo.TourModel(env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class PuzzlesModel(PuzzlesMundo puzzles, Briskas briskas, Marcas marcas) : Mundo.PuzzlesModel(puzzles, briskas, marcas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class CuentosModel(MundoBriska mundo, Briskas briskas) : Mundo.CuentosModel(mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class HistoriaModel(MundoBriska mundo, Briskas briskas) : Mundo.HistoriaModel(mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class MurdokusModel(MurdokusCasa casa, AdvientoService adv, ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
    : Mundo.MurdokusModel(casa, adv, cfg, marcas, mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}

[SoloAbierto("senegal")]
public class MusicaModel(IWebHostEnvironment env) : Mundo.MusicaModel(env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Senegal;
}
