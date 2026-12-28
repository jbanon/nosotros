using Love.Models;
using Microsoft.EntityFrameworkCore;

namespace Love.Data;

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> o) : base(o) { }
    protected AppDb(DbContextOptions o) : base(o) { }

    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Mensaje> Mensajes => Set<Mensaje>();
    public DbSet<FechaEspecial> FechasEspeciales => Set<FechaEspecial>();
    public DbSet<Ingrediente> Ingredientes => Set<Ingrediente>();
    public DbSet<Receta> Recetas => Set<Receta>();
    public DbSet<RecetaIngrediente> RecetaIngredientes => Set<RecetaIngrediente>();
    public DbSet<Semana> Semanas => Set<Semana>();
    public DbSet<SemanaReceta> SemanaRecetas => Set<SemanaReceta>();
    public DbSet<ListaItem> ListaItems => Set<ListaItem>();
    public DbSet<Gasto> Gastos => Set<Gasto>();
    public DbSet<MesInicializado> MesesInicializados => Set<MesInicializado>();
    public DbSet<Config> Configs => Set<Config>();
    public DbSet<Idea> Ideas => Set<Idea>();
    public DbSet<Pelicula> Peliculas => Set<Pelicula>();
    public DbSet<TicketLinea> TicketLineas => Set<TicketLinea>();
    public DbSet<Lectura> Lecturas => Set<Lectura>();
    public DbSet<AdvientoCasilla> Adviento => Set<AdvientoCasilla>();
    public DbSet<TareaAgente> TareasAgente => Set<TareaAgente>();
    public DbSet<Vineta> Vinetas => Set<Vineta>();
    public DbSet<VinetaDia> VinetaDias => Set<VinetaDia>();
    public DbSet<Obra> Obras => Set<Obra>();
    public DbSet<ParadaObra> ParadasObra => Set<ParadaObra>();
    public DbSet<Capitulo> Capitulos => Set<Capitulo>();
    public DbSet<TemaArte> Temas => Set<TemaArte>();
    public DbSet<DueloRonda> DueloRondas => Set<DueloRonda>();
    public DbSet<CrucigramaPartida> CrucigramaPartidas => Set<CrucigramaPartida>();
    public DbSet<JuegoPartida> JuegoPartidas => Set<JuegoPartida>();
    public DbSet<PildoraFrances> Pildoras => Set<PildoraFrances>();
    public DbSet<PildoraEntrega> PildoraEntregas => Set<PildoraEntrega>();
    public DbSet<Efemeride> Efemerides => Set<Efemeride>();
    public DbSet<Lista> Listas => Set<Lista>();
    public DbSet<ListaElemento> ListaElementos => Set<ListaElemento>();

    /// <summary>
    /// Dos peticiones a la vez de la misma persona (dos pestañas, dos juegos) pueden crear la misma clave de Config: la segunda choca con
    /// la clave primaria. Aquí, para todos los que escriben Config, esa alta pasa a ser una actualización y se guarda otra vez.
    /// </summary>
    public override async Task<int> SaveChangesAsync(bool todo, CancellationToken ct = default)
    {
        for (var intento = 0; ; intento++)
        {
            try { return await base.SaveChangesAsync(todo, ct); }
            catch (DbUpdateException) when (intento < 3)
            {
                var repetidas = false;
                foreach (var e in ChangeTracker.Entries<Config>().Where(e => e.State == EntityState.Added).ToList())
                    if (await e.GetDatabaseValuesAsync(ct) != null) { e.State = EntityState.Modified; repetidas = true; }
                if (!repetidas) throw;   // el fallo era otro
            }
        }
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Mensaje>().HasIndex(m => new { m.Mes, m.Dia });
        b.Entity<AdvientoCasilla>().HasIndex(a => new { a.Anio, a.Dia }).IsUnique();
        b.Entity<Ingrediente>().HasIndex(i => i.Nombre).IsUnique();
        b.Entity<Semana>().HasIndex(s => s.LunesInicio).IsUnique();
        b.Entity<MesInicializado>().HasIndex(m => new { m.Anio, m.Mes }).IsUnique();
        b.Entity<Gasto>().HasIndex(g => g.Fecha);
        b.Entity<RecetaIngrediente>().HasOne(ri => ri.Receta).WithMany(r => r.Ingredientes).OnDelete(DeleteBehavior.Cascade);
        b.Entity<RecetaIngrediente>().HasOne(ri => ri.Ingrediente).WithMany(i => i.Recetas).OnDelete(DeleteBehavior.Cascade);
        b.Entity<SemanaReceta>().HasOne(sr => sr.Semana).WithMany(s => s.Recetas).OnDelete(DeleteBehavior.Cascade);
        b.Entity<SemanaReceta>().HasOne(sr => sr.Receta).WithMany().OnDelete(DeleteBehavior.Cascade);
        b.Entity<ListaItem>().HasOne(l => l.Semana).WithMany(s => s.Lista).OnDelete(DeleteBehavior.Cascade);
        b.Entity<TicketLinea>().HasOne(l => l.Gasto).WithMany(g => g.Lineas).OnDelete(DeleteBehavior.Cascade);
        b.Entity<TicketLinea>().HasIndex(l => l.Producto);
        b.Entity<TareaAgente>().HasIndex(t => t.Estado);
        b.Entity<VinetaDia>().HasIndex(v => v.Fecha).IsUnique();
        b.Entity<VinetaDia>().HasOne(v => v.Vineta).WithMany(x => x.Dias).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Vineta>().HasIndex(v => v.Origen);
        b.Entity<ParadaObra>().HasOne(p => p.Obra).WithMany(o => o.Paradas).OnDelete(DeleteBehavior.Cascade);
        b.Entity<Obra>().HasIndex(o => o.Origen);
        b.Entity<CrucigramaPartida>().HasIndex(p => p.Semilla).IsUnique();
        b.Entity<JuegoPartida>().HasIndex(p => new { p.UsuarioId, p.Juego, p.Fecha });
        b.Entity<JuegoPartida>().Property(p => p.Juego).HasMaxLength(20);
        b.Entity<Obra>().HasOne(o => o.Capitulo).WithMany(c => c.Obras).OnDelete(DeleteBehavior.SetNull);
        b.Entity<Capitulo>().HasIndex(c => c.Origen);
        b.Entity<Capitulo>().HasOne(c => c.Tema).WithMany(t => t.Capitulos).OnDelete(DeleteBehavior.SetNull);
        b.Entity<PildoraFrances>().HasIndex(p => p.Fecha);
        b.Entity<Efemeride>().HasIndex(e => new { e.Mes, e.Dia }).IsUnique();
        b.Entity<PildoraEntrega>().HasIndex(e => new { e.PildoraId, e.UsuarioId }).IsUnique();
        b.Entity<PildoraEntrega>().HasOne(e => e.Pildora).WithMany(p => p.Entregas).OnDelete(DeleteBehavior.Cascade);
        if (Database.IsSqlite())
        {
            // SQLite no ordena ni suma decimal: allí se guardaban como double. En PostgreSQL son numeric.
            b.Entity<Gasto>().Property(g => g.Importe).HasConversion<double>();
            b.Entity<TicketLinea>().Property(l => l.Importe).HasConversion<double?>();
            b.Entity<RecetaIngrediente>().Property(g => g.Cantidad).HasConversion<double?>();
            b.Entity<ListaItem>().Property(g => g.Cantidad).HasConversion<double?>();
            b.Entity<TareaAgente>().Property(t => t.CosteUsd).HasConversion<double>();
        }
        else
        {
            b.Entity<Gasto>().Property(g => g.Importe).HasPrecision(12, 2);
            b.Entity<TicketLinea>().Property(l => l.Importe).HasPrecision(12, 2);
            b.Entity<RecetaIngrediente>().Property(g => g.Cantidad).HasPrecision(12, 3);
            b.Entity<ListaItem>().Property(g => g.Cantidad).HasPrecision(12, 3);
            b.Entity<TareaAgente>().Property(t => t.CosteUsd).HasPrecision(12, 6);
        }
    }
}
