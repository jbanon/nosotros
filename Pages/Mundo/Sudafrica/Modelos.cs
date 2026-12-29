using Love.Pages.Adviento;
using Love.Services;

namespace Love.Pages.Mundo.Sudafrica;

// Las páginas de Sudáfrica: la lógica es la de las de China (los modelos de Pages/Mundo) y aquí solo se dice qué país es.
// Cada una tiene su .cshtml con su texto. Ninguna existe hasta que Sudáfrica abre ([SoloAbierto]).

[SoloAbierto("sudafrica")]
public class IndexModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PaisModel(mundo, briskas, marcas, env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class TourModel(IWebHostEnvironment env) : Mundo.TourModel(env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class PuzzlesModel(PuzzlesMundo puzzles, Briskas briskas, Marcas marcas) : Mundo.PuzzlesModel(puzzles, briskas, marcas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class CuentosModel(MundoBriska mundo, Briskas briskas) : Mundo.CuentosModel(mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class HistoriaModel(MundoBriska mundo, Briskas briskas) : Mundo.HistoriaModel(mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class MurdokusModel(MurdokusCasa casa, AdvientoService adv, ConfigService cfg, Marcas marcas, MundoBriska mundo, Briskas briskas)
    : Mundo.MurdokusModel(casa, adv, cfg, marcas, mundo, briskas)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}

[SoloAbierto("sudafrica")]
public class MusicaModel(IWebHostEnvironment env) : Mundo.MusicaModel(env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Sudafrica;
}
