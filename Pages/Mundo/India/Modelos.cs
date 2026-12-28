using Love.Services;

namespace Love.Pages.Mundo.India;

// Las páginas de India: la lógica es la de las de China (los modelos de Pages/Mundo) y aquí solo se dice qué país es.
// Cada una tiene su .cshtml con su texto. Ninguna existe hasta que India abre ([SoloAbierto]).

[SoloAbierto("india")]
public class IndexModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PaisModel(mundo, briskas, marcas, env)
{
    public override MundoBriska.Pais Pais => MundoBriska.India;
}
