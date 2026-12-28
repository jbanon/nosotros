# Briska por el mundo (Javier, 2026-12-27)

Apartado nuevo y ambicioso: Briska tiene que viajar por el mundo por una historia divertida. Cada país es un
subapartado entero con su estética, sus Briskas, sus juegos, puzzles, murdokus, cuentos e historia. **Primera parada:
China.** Lo desarrolla **Nosotros-Fable** (worktree `~/proyectos/love-fable`, rama `fable`, puerto 5103); Arq revisa.

## Criterios (cerrados por Arq; Javi puede cambiarlos)
- **Estética muy cuidada**: es lo que más pide Javi. Paleta, tipografía, ornamentos y fondos propios de cada país,
  coherentes en todas las páginas del país. Móvil primero (390 px). Nada de plantillas genéricas.
- **Historia marco divertida**: por qué Briska viaja. Se inventa una vez (sirve para todos los países) y cada país
  tiene su capítulo de llegada y despedida. Sin inventar personas ni mascotas nuevas de la familia ni hechos de su
  vida; los personajes locales (el monje, el emperador, el dragón…) sí se pueden inventar.
- **Rigor cultural**: China es China. Samurái y kárate son de Japón (si Javi los quiere, que sean un guiño cómico
  del tipo «Briska se ha equivocado de país», o se guardan para la parada de Japón). Para China: kung fu/Shaolin,
  guerrero de terracota, danza del dragón/león, panda, ópera de Pekín, Año Nuevo, Rey Mono, etc.
- **Juegos**: mecánicas de clásicos sí, réplica no (ni nombre, ni sprites, ni aspecto del original). El primero:
  arcade de **globos/burbujas que se parten** con arpón (mecánica tipo Pang), **5 pantallas** con fondos chinos.
- **Material de fuera**: solo con licencia libre y comprobada (dominio público, CC0, CC-BY con atribución). Música
  tradicional china (guzheng, erhu, pipa, dizi…) de Wikimedia Commons, Musopen, Free Music Archive, Internet Archive
  (con licencia clara). Imágenes de historia y obras: Wikimedia Commons (pinturas antiguas, dominio público).
  Registrar origen, autor y licencia de cada fichero en `Seed/mundo/china/CREDITOS.md`. Música con botón de silencio y
  sin sonar sola si el móvil está en silencio/sin gesto.
- **Datos**: Config clave-valor (como el resto), sin migraciones si se puede; si hace falta una, avisar a Arq antes.
  Contenido en `Seed/mundo/china/…` (JSON/MD) e imágenes reducidas (≤ 4096 px, webp/jpg razonables).

## Qué lleva China (orden de entrega propuesto)
1. **Esqueleto y estética**: `/Mundo` (mapa con las paradas; solo China abierta, las demás «próximamente») y
   `/Mundo/China` (portada del país con todos sus apartados). Historia marco + capítulo de llegada a China.
   Enlace en el menú/portada y tarjeta destacada en Juegos.
2. **Briskas de China** (5-8): kung fu, terracota, dragón de Año Nuevo, panda, ópera de Pekín, Rey Mono… Dibujo muy
   cuidado y coherente con las Briskas que ya hay (ver `wwwroot/img/briska/`). Integradas en el **Salón de la
   BriskaFama** (sección «Por el mundo · China»), ganándose jugando en China (récords, pasar pantallas, murdokus).
3. **Juego 1: arcade de globos (tipo Pang), 5 pantallas** (Gran Muralla, Ciudad Prohibida, arrozales de Guilin,
   bosque de bambú, mercado de Año Nuevo…). Motor puro + simulador/bot en `tools/` para calibrar. Récords y Briska
   de premio. Controles táctiles grandes.
4. **Puzzles**: la Gran Muralla, los guerreros de terracota, la Ciudad Prohibida, Guilin… (fotos de dominio público o
   montajes propios con las Briskas chinas). En el puzzle que ya existe, con una colección «China».
5. **Murdokus con el tema** (colección propia en `Seed/murdokus-casa.json` o similar, con `comprobar.py`): el jarrón
   Ming roto, el dumpling desaparecido, el farolillo apagado… Estilo detectivesco divertido, como los de Raquel.
6. **Cuentos de la China clásica** contados con gracia y Briska de por medio: Rey Mono (Viaje al Oeste), la leyenda de
   la Serpiente Blanca, el pastor y la tejedora, Hua Mulan (la balada, no la película), el zodiaco y la carrera de los
   animales, Nian y el Año Nuevo… Unos 5 min cada uno.
7. **Historia de China por capítulos** (como Arte/capítulos): ~5 min de lectura cada uno, entretenidos, con fotos y
   obras: los oráculos, el Primer Emperador y los guerreros, la Ruta de la Seda, los inventos (papel, brújula,
   pólvora, imprenta), la Gran Muralla, los Tang y la poesía, Zheng He y sus barcos, la Ciudad Prohibida… Publicación
   automática semanal si encaja con lo de Arte; si no, todos abiertos.
8. **Música**: 3-6 piezas tradicionales libres, sonando en la portada de China y en el juego (con silencio).

## Integración
- **Juegos**: tarjeta destacada «Briska por el mundo · China» arriba (como la de Briskabola) y los juegos chinos
  también en su sección normal.
- **Salón de la BriskaFama**: sección por país; las Briskas chinas en silueta hasta ganarlas.
- **Portada (Amor/Index)**: aviso de novedad la primera vez (no permanente).
- **Récords**: marcas nuevas en `Services/Marcas.cs`.
- Para todos (niños incluidos), salvo lo que decida Javi.

## Entregas
Una entrega por punto (o por varios pequeños), cada una con build 0 errores, capturas a 390 px, `.arq/tareas.md`,
`.arq/decisiones.md` si se decide algo, commit, fetch+rebase, push a main y aviso a Nosotros-Arq.

## Orden de paradas (Javier)
1. China (abierta).
2. Japón (se abre el 31-12-2026 a las 16:00, hora de Madrid).
3. **India** (Javier, 2026-12-28). Misma estructura y criterios; plan de entregas a Arq antes de programar. No se empieza hasta que Japón esté terminado del todo.
