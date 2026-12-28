using Love.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Love.Pages.Mundo;

/// <summary>
/// Para las páginas de un país con fecha de apertura: hasta que llega su hora (la del servidor, en Madrid) no existen para nadie
/// salvo para el administrador, que las revisa antes. Quien entra antes de tiempo vuelve al mapa. Ver <see cref="MundoBriska.Pais.Abierto"/>.
/// </summary>
[AttributeUsage(AttributeTargets.Class)]
public class SoloAbiertoAttribute(string pais) : Attribute, IAsyncPageFilter
{
    public Task OnPageHandlerSelectionAsync(PageHandlerSelectedContext context) => Task.CompletedTask;

    public async Task OnPageHandlerExecutionAsync(PageHandlerExecutingContext context, PageHandlerExecutionDelegate next)
    {
        if (MundoBriska.PaisDe(pais) is { } p && p.Abierto(context.HttpContext.User)) await next();
        else context.Result = new RedirectResult("/Mundo");
    }
}
