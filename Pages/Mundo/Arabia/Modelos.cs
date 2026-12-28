using Love.Services;

namespace Love.Pages.Mundo.Arabia;

// Las páginas de Arabia: la lógica es la de las de China (los modelos de Pages/Mundo) y aquí solo se dice qué país es.
// Cada una tiene su .cshtml con su texto. Ninguna existe hasta que Arabia abre ([SoloAbierto]).

[SoloAbierto("arabia")]
public class IndexModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PaisModel(mundo, briskas, marcas, env)
{
    public override MundoBriska.Pais Pais => MundoBriska.Arabia;
}
