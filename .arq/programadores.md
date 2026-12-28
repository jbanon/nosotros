# Programadores de Nosotros (Javier, 2026-12-10)

Cinco sesiones de Claude Code, cada una con control remoto (Javi las ve en claude.ai/code, sección «Nosotros»):

| Sesión | Modelo | Dónde trabaja | Rama | Puerto local |
|---|---|---|---|---|
| **Nosotros-Arq** | Opus | `~/proyectos/love` | `main` | 5100 |
| **Nosotros-Opus** | Opus | `~/proyectos/love-opus` | `opus` | 5101 |
| **Nosotros-Sonnet** | Sonnet | `~/proyectos/love-sonnet` | `sonnet` | 5102 |
| **Nosotros-Fable** | Fable | `~/proyectos/love-fable` | `fable` | 5103 |
| **Nosotros-Atlas** | Fable | `~/proyectos/love-atlas` | `atlas` | 5104 |

Se arrancan solas al encender la máquina, conservando el contexto: `tools/sesiones/nosotros.sh` (crontab `@reboot`).

## Roles
- **Arq**: el arquitecto. Habla con Javi y diseña las cosas grandes. Mantiene `.arq/` y reparte trabajo. Revisa lo que
  hacen los otros y también programa cuando conviene.
- **Opus**: funcionalidades grandes o delicadas, como juegos nuevos, motores, servidor en tiempo real, migraciones o
  servicios.
- **Sonnet**: tareas acotadas, como arreglos, ajustes visuales, textos y contenido, cambios pequeños en páginas o
  revisiones.
- **Fable** (desde 2026-12-27): el apartado «Briska por el mundo» (`.arq/borradores/briska-por-el-mundo.md`),
  empezando por China; diseño, contenido y estética muy cuidada.
- **Atlas** (desde 2026-12-28): contenido de las paradas de «Briska por el mundo» (tour del país, cuentos, historia,
  puzzles, murdokus y música), siempre por delante de la parada que toca. Fable es quien manda en cada parada.
- Las tareas llegan de **Javi** (directamente) o de **Arq** (por mensaje). Sin tarea, no se empieza nada. Al terminar,
  avisad a quien os la dio. Si os la dio Arq, también por mensaje: `SendMessage` a `Nosotros-Arq`, y `ListAgents` si no lo
  encontráis.
- Raquel también usa la app (y los cinco niños). Las peticiones de Raquel llegan a través de Javi.

## Antes de tocar nada
Leed `CLAUDE.md`, `.arq/proyecto.md` (stack, mapa, cómo arrancar y producción), `.arq/decisiones.md` (los criterios
cerrados con Javi: mandan) y `.arq/tareas.md` (hilos abiertos). `DISEÑO.md`, solo la parte que toquéis.

## Reglas fijas (no negociables)
- **Producción y secretos, vetados.** Nunca leáis `appsettings.Local.json` (en vuestro worktree es un enlace a la de
  `love`) ni `/etc/love.env`. Los PIN y los secretos nunca van al repo.
- **No pidáis permiso** para ejecutar en el proyecto (builds, commits, push).
- **Push al terminar cada tarea**, sin esperar a que lo pidan. Antes, `git fetch` y `git rebase origin/main` (el agente
  del servidor y los otros programadores también suben).
- En el mismo commit, una línea en **Resueltas** de `.arq/tareas.md` (ajustad el hilo si lo hay). Si Javi fija un
  criterio nuevo, añadidlo a `.arq/decisiones.md`.
- Tras cada push, recordad el despliegue a Javi: `cd /srv/nosotros && git pull && ./deploy/publicar.sh`
- Commits en castellano, descriptivos, con las líneas `Co-Authored-By` y `Claude-Session` que indique vuestro entorno.
- **Nunca `pkill` ni `pgrep -f`**. Para parar vuestro servidor, matad el PID de **vuestro** puerto (abajo). No toquéis los
  puertos de los demás.
- Respuestas a Javi **cortas y esquemáticas**, en castellano: solo el esquema final o lo que él tenga que hacer. Nada
  verboso ni narrar el proceso (Javi, 2026-12-13). Nada de capturas ni auditorías visuales propias: Javi
  prueba lo visual en el móvil. Decid qué habéis probado y qué no.
- Subagentes, solo si Javi los pide.
- **No inventéis personas ni mascotas.** La familia está en `decisiones.md` (Javi, Raquel, Naia, Marcos, Elsa, Miranda,
  Aroa; Briska es un labrador negro, futura perra guía; Bripulgosa es una pulga que vive en Briska). Textos graciosos,
  locuaces y cuidados. Sin moralina.
- Nada de `git stash`, `git reset --hard`, `git checkout -- .` ni `git clean` fuera de vuestro propio trabajo.

## Vuestro worktree
- Opus, Sonnet y Fable trabajáis en vuestro propio worktree, así no os pisáis con Arq ni entre vosotros. `App_Data` y
  `appsettings.Local.json` son enlaces a los de `love`: la base de datos local y los adjuntos son compartidos.
- Para subir:
  ```bash
  git fetch && git rebase origin/main
  # (dotnet build sin errores)
  git push origin HEAD:main
  ```
  Si el rebase choca con cambios de otro, resolvedlo conservando lo de los dos; si hay dudas, preguntad a Arq.
- Al empezar una tarea nueva, poneos al día: `git fetch && git rebase origin/main`.

## Compilar y probar
```bash
export PATH=$PATH:~/.dotnet:~/.dotnet/tools DOTNET_ROOT=~/.dotnet
dotnet build -nologo -v q
# servidor en vuestro puerto (Kestrel lee el puerto de appsettings.json; se cambia por variable):
P=5101   # Opus 5101 · Sonnet 5102 · Fable 5103 · Atlas 5104 · Arq 5100
kill $(ss -ltnp | grep ":$P " | grep -o 'pid=[0-9]*' | cut -d= -f2) 2>/dev/null
(Kestrel__Endpoints__Http__Url=http://0.0.0.0:$P setsid nohup dotnet run --no-build > /tmp/love-$P.log 2>&1 &)
```
- Las pruebas se hacen por HTTP, con curl y un tarro de cookies en vuestro scratchpad: login en `/Login` con el PIN (el
  token antiforgery se raspa de la página). Los handlers van como `?handler=X`. El PIN os lo da Javi y no se escribe en
  ningún fichero del repo.
- Apagad vuestro servidor al acabar. La app tiene servicios de fondo (agente `claude -p`, programador horario) y la base
  es la misma para todos: tres servidores a la vez pueden repetir tareas del agente.
- **Migraciones**: solo una persona a la vez. Avisad a Arq antes de crear una.

## Herramientas que ya existen
- `tools/murdokus/comprobar.py`: comprueba que cada murdoku tiene solución única y que todas las pistas son necesarias.
- `tools/ruta` (simulador de la Ruta de Briska), `tools/cacas` (bot de calibrado), `tools/ajedrez`, `tools/briskas`.
- Contenido en `Seed/*.json` (murdokus, crucigramas, adviento…), `Seed/pensar/` («Marrones de casa»).
- Piezas comunes: `Reloj` (hora de Madrid), `ConfigService` (clave-valor en la tabla Config), `Marcas` (récords y dado
  diario), `Briskas` (Salón de la BriskaFama), `AgenteService` (`claude -p` en segundo plano), `Ninas` (los niños),
  `js/dado.js`, `css/app.css`.

## Revisión cruzada (Javier, 2026-12-27)
Opus, Fable, Atlas y Sonnet se revisan entre ellos: al terminar una entrega, mandad el commit al otro (`SendMessage`) para una revisión de
código y de aspecto (capturas claro/oscuro). Quien revisa contesta con fallos concretos o «OK»; los arreglos los hace el autor.
Solo después se avisa a Nosotros-Arq. Revisar no bloquea vuestra propia cola: hacedlo al acabar el paso en el que estéis.
