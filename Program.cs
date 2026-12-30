using Microsoft.AspNetCore.Authentication;
using System.Globalization;
using Love.Data;
using Love.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Localization;
using Microsoft.EntityFrameworkCore;

// Las paradas cerradas son sorpresa: en desarrollo no arranca si a un juego le falta su país (dotnet run -- --sorpresas solo lo comprueba)
if (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development" || args.Contains("--sorpresas"))
{
    var fallos = Sorpresas.Fallos();
    if (args.Contains("--sorpresas")) { Console.WriteLine(fallos.Count == 0 ? Sorpresas.Lista() : string.Join('\n', fallos)); return fallos.Count == 0 ? 0 : 1; }
    if (fallos.Count > 0) throw new InvalidOperationException("Sorpresas de «Briska por el mundo»:\n" + string.Join('\n', fallos));
}

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: false);

var cultura = new CultureInfo("es-ES");
CultureInfo.DefaultThreadCurrentCulture = cultura;
CultureInfo.DefaultThreadCurrentUICulture = cultura;

builder.Services.AddRazorPages(o =>
{
    o.Conventions.AuthorizeFolder("/");
    o.Conventions.AllowAnonymousToPage("/Login");
    o.Conventions.AuthorizeFolder("/Admin", "Admin");
    o.Conventions.AddPageRoute("/Juegos/Murdoku", "Juegos/Murdoku/casa/{id}");   // «Casos de la casa» (además de /Juegos/Murdoku/{dia})
});

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
{
    o.LoginPath = "/Login";
    o.AccessDeniedPath = "/";
    o.ExpireTimeSpan = TimeSpan.FromDays(90);
    o.SlidingExpiration = true;
    o.Cookie.Name = "love.sesion";
    o.Cookie.HttpOnly = true;
    o.Cookie.SameSite = SameSiteMode.Lax;
});
builder.Services.AddAuthorizationBuilder().AddPolicy("Admin", p => p.RequireRole("Admin"));

var fs = new FileStorage(builder.Environment, builder.Configuration);
Directory.CreateDirectory(Path.GetDirectoryName(fs.RutaDb)!);
Directory.CreateDirectory(fs.Raiz);
builder.Services.AddSingleton(fs);
// Base de datos: PostgreSQL. La cadena va fuera del repo (/etc/love.env o appsettings.Local.json).
// Si App_Data/love.db (la base SQLite de antes) existe y Postgres está vacío, SeedService la importa al arrancar.
var cadena = builder.Configuration.GetConnectionString("Love");
if (string.IsNullOrWhiteSpace(cadena))
    throw new InvalidOperationException("Falta la cadena de PostgreSQL: ConnectionStrings__Love=Host=localhost;Database=love;Username=love;Password=... " +
                                        "en /etc/love.env (sudo ./deploy/instalar-postgres.sh la crea) o ConnectionStrings:Love en appsettings.Local.json.");
// DateTime se guarda tal cual (timestamp sin zona), como hacía SQLite: los valores ya son UTC donde toca.
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);
builder.Services.AddDbContext<AppDb>(o => o.UseNpgsql(cadena));

builder.Services.AddScoped<ConfigService>();
builder.Services.AddScoped<MensajeService>();
builder.Services.AddScoped<ListaCompraService>();
builder.Services.AddScoped<ZonaAuto>();
builder.Services.AddSingleton<CrucigramaGenerador>();
builder.Services.AddSingleton<DueloCifras>();
builder.Services.AddSingleton<RetoVivo>();
builder.Services.AddSingleton<PingPong>();
builder.Services.AddSingleton<Flota>();
builder.Services.AddSingleton<Jaque>();
builder.Services.AddSingleton<Ruta>();
builder.Services.AddSingleton<Detras>();
builder.Services.AddSingleton<Fiesta>();
builder.Services.AddScoped<Regalos>();
builder.Services.AddSingleton<CruciCompartido>();
builder.Services.AddScoped<GastoService>();
builder.Services.AddScoped<SugerenciaService>();
builder.Services.AddScoped<RecurrenteService>();
builder.Services.AddScoped<PinAuth>();
builder.Services.AddScoped<SeedService>();
builder.Services.AddScoped<AdvientoService>();
builder.Services.AddScoped<Besitos>();
builder.Services.AddScoped<Squishy>();
builder.Services.AddScoped<Briskabola>();
builder.Services.AddScoped<MundoBriska>();
builder.Services.AddScoped<Comic>();
builder.Services.AddScoped<Calcetin>();
builder.Services.AddScoped<CroquetasChina>();
builder.Services.AddScoped<PuzzlesMundo>();
builder.Services.AddScoped<CruzaJapon>();
builder.Services.AddScoped<Solitario>();
builder.Services.AddScoped<AlfombraArabia>();
builder.Services.AddScoped<LeneraRusia>();
builder.Services.AddScoped<DrakkarNoruega>();
builder.Services.AddScoped<TrineoLaponia>();
builder.Services.AddScoped<OlimpiadasGrecia>();
builder.Services.AddScoped<AzulejosMarruecos>();
builder.Services.AddScoped<AwaleSenegal>();
builder.Services.AddScoped<PinatasMexico>();
builder.Services.AddScoped<LlamaPeru>();
builder.Services.AddScoped<HieloAntartida>();
builder.Services.AddScoped<LemurMadagascar>();
builder.Services.AddScoped<SafariSudafrica>();
builder.Services.AddScoped<CarreraKenia>();
builder.Services.AddScoped<CachorrosLondres>();
builder.Services.AddScoped<SambaBrasil>();
builder.Services.AddScoped<CafeEtiopia>();
builder.Services.AddScoped<MaquillajeService>();
builder.Services.AddScoped<MedallasService>();
builder.Services.AddScoped<Sopa>();
builder.Services.AddScoped<PinballCarretera>();
builder.Services.AddScoped<CangurosAustralia>();
builder.Services.AddScoped<RallyItalia>();
builder.Services.AddScoped<PiramideEgipto>();
builder.Services.AddScoped<SerpienteIndia>();
builder.Services.AddScoped<Cuescos>();
builder.Services.AddScoped<JuegosDiarios>();
builder.Services.AddSingleton<BriskaImagenes>();
builder.Services.AddSingleton<MurdokusCasa>();
builder.Services.AddSingleton<CriptofrasesCasa>();
builder.Services.AddSingleton<MarronesContenido>();
builder.Services.AddScoped<Marrones>();
builder.Services.AddScoped<MarronesLiante>();
builder.Services.AddScoped<MarronesEntregas>();
builder.Services.AddScoped<MarronesPremios>();
builder.Services.AddScoped<MarronesJuezIA>();
builder.Services.AddSingleton<BorronContenido>();
builder.Services.AddScoped<Borron>();
builder.Services.AddScoped<BorronLector>();
builder.Services.AddSingleton<Ajedrez>();
builder.Services.AddScoped<VinetaService>();
builder.Services.AddScoped<ArteService>();
builder.Services.AddHttpClient();
builder.Services.AddSingleton<AgenteService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<AgenteService>());
builder.Services.AddScoped<FrancesService>();
builder.Services.AddScoped<EfemeridesService>();
builder.Services.AddScoped<NinasService>();
builder.Services.AddScoped<LineaArte>();
builder.Services.AddScoped<LineaHistoria>();
builder.Services.AddScoped<Misterio>();
builder.Services.AddScoped<Briskas>();
builder.Services.AddScoped<TorneoEspana>();
builder.Services.AddScoped<Marcas>();
builder.Services.AddScoped<PuzzleCasa>();
builder.Services.AddScoped<ResumenAnual>();
builder.Services.AddScoped<ResumenPantallas>();
builder.Services.AddScoped<Salon>();
builder.Services.AddHostedService<FrancesProgramador>();
builder.Services.AddHostedService<EfemeridesProgramador>();
builder.Services.AddHostedService<ArteProgramador>();
builder.Services.AddHostedService<ResumenProgramador>();
builder.Services.AddHostedService<ComicProgramador>();
builder.Services.AddHostedService<NinasProgramador>();
builder.Services.AddAntiforgery(o => o.HeaderName = "RequestVerificationToken");

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    await scope.ServiceProvider.GetRequiredService<SeedService>().Ejecutar();

if (!app.Environment.IsDevelopment())
    app.UseExceptionHandler("/Login");

app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(cultura),
    SupportedCultures = [cultura],
    SupportedUICultures = [cultura]
});
app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();
// Las niñas solo ven su página y los Juegos, y los invitados solo los Juegos: cualquier otra ruta los manda a su inicio
app.Use(async (ctx, next) =>
{
    var ruta = ctx.Request.Path.Value ?? "/";
    // Invitados cerrados de momento: se les cierra la sesión que tuvieran abierta
    if (ctx.User.EsInvitado() && !PinAuth.InvitadosAbiertos)
    {
        await ctx.SignOutAsync();
        if (HttpMethods.IsGet(ctx.Request.Method)) ctx.Response.Redirect("/Login?invitado=true"); else ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }
    var fuera = ctx.User.EsNina() ? !UserExt.PermitidoNina(ruta) : ctx.User.EsInvitado() && !UserExt.PermitidoInvitado(ruta);
    if (fuera)
    {
        if (HttpMethods.IsGet(ctx.Request.Method)) ctx.Response.Redirect(ctx.User.Inicio());
        else ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }
    await next();
});
app.MapRazorPages();

app.Run();
return 0;
