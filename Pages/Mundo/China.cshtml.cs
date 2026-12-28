using Love.Services;

namespace Love.Pages.Mundo;

/// <summary>Portada de China, primera parada de «Briska por el mundo»: el maestro Shi, el diario y los apartados del país. La lógica, en <see cref="PaisModel"/>.</summary>
public class ChinaModel(MundoBriska mundo, Briskas briskas, Marcas marcas, IWebHostEnvironment env) : PaisModel(mundo, briskas, marcas, env)
{
    public override MundoBriska.Pais Pais => MundoBriska.China;
}
