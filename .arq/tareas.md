# Tareas

## Para la próxima sesión (Javier, 2026-11-11: "déjalo anotado para la próxima")
- **Postgres en producción:** en `/srv/nosotros`, `git pull`, `sudo ./deploy/instalar-postgres.sh` y
  `./deploy/publicar.sh`. Al arrancar importa `/opt/love/App_Data/love.db` (queda `love.db.migrado-…` como copia);
  comprobar en el log "Importado de SQLite: N filas". SQL Server se puede quitar: la app nunca lo usó.
- **Botón 🎤 en la lista de la compra** (Web Speech en el navegador): dictar "fideos, manzanas y leche" y que
  se añadan separados y clasificados con `ZonaAuto`. Alexa y Google ya no dejan leer sus listas (ver
  decisiones → Comida); una skill propia de Alexa queda como opción si la piden.

## Hilos abiertos
- **Cola larga: ruta de 25 paradas, una por semana** (Javier, 2026-12-28: jueves a las 16:00, «poco a poco, muy cuidados»; dudas, lo recomendado). Fechas, parada estándar, reparto y quién hace cada juego en `.arq/borradores/ruta-mundo.md`. Cada parada, revisada y en main el martes anterior. Opus además: cuentos e historia de Japón (31-12), motor del duelo con pedo (Croquetas; Fable lo conecta a Cruza) y calcetín caps. 2-5 (semanal). Atlas (nuevo) hace el contenido de las paradas por delante de Fable.
- **Cola Opus/Fable** (Javier, 2026-12-27): Opus → «Nuestro 2026» (31-12) → cómic semanal de Briska (4 viñetas los lunes) → aventura gráfica «Briska y el calcetín perdido» por capítulos. Fable → China (entregas) → corto episodio 1. Cada entrega la revisa el otro (Opus revisa a Fable y viceversa) antes de avisar a Arq.
- **Briska por el mundo** (Nosotros-Fable; plan en `.arq/borradores/briska-por-el-mundo.md`, criterios en decisiones). **China completa y revisada por Opus**: esqueleto, 7 Briskas, arcade «Croquetas al vapor» (dificultad afinada solo con bot), corto, puzzles, murdokus, cuentos, historia, música, sello y música de fondo en la portada (esta última, pendiente de la revisión de Opus). Falta que Javier la pruebe en un móvil real (claro y oscuro) y oiga el corto y la música. Arcade ampliado a 10 pantallas (afinadas solo con bot; falta jugarlas en un móvil). **En cola** (Javier, 2026-12-28): cambiar la música de fondo de la portada (no le gusta el gaohu; candidatas de guqin en `/tmp/claude-1000/china-fondo/`, espera su elección), rehacer el corto con más energía (fotogramas clave en `/tmp/claude-1000/china-corto/`; el código nuevo está en `tools/mundo/corto/src/Corto2.jsx`, sin renderizar) y la segunda parada, **Japón**, con la misma estructura; antes de programar Japón, plan de entregas a Arq. **Japón (se abre el 31-12-2026 a las 16:00; todo revisado y en main el 30 por la tarde)**: esqueleto hecho. Reparto: Fable, juego «Cruza, Briska» (`/Mundo/Japon/Cruza`, sin empezar; dejarlo con semilla, puntuación continua y efecto lento+verde para el duelo), dibujo de las 7 Briskas (`tools/briskas/taller.js`), música (candidatas a Javier antes de integrar), despedida (`japon/sello.md`) y tarjeta de las portadas; Opus, cuentos e historia (`Seed/mundo/japon/cuentos|historia/*.md` + líneas en `MundoBriska.Lecturas`); Sonnet, puzzles (`Seed/mundo/japon/puzzles.json`, `wwwroot/img/mundo/japon/puzzles/`) y murdokus (colección «japon»). Cada apartado de Japón lleva `Pronto = true` en `MundoBriska.Japon` hasta que llega su contenido: quitarlo al integrarlo. Para verlo en local sin ser admin: `MUNDO_ABIERTO=1`. Después de Japón: pulir el corto de China (familia en los créditos como retratos enmarcados) y corto del episodio 2. **Tercera parada: India (se abre el jueves 7-1-2027 a las 16:00; todo revisado y en main el martes 5-1)**: esqueleto hecho (país cerrado con fecha, portada, maestra Moti, diario de llegada, 7 Briskas en silueta, tarjeta). Juego «Serpiente golosa» hecho (`/Mundo/India/Serpiente`; falta revisión y, cuando Opus tenga el motor, el duelo: `window.Serpiente`). Las cinco pruebas, el paseo y las 7 Briskas están hechos y abiertos (contenido de Atlas, revisado por Fable). Despedida escrita (`india/sello.md`; la caja sale con especias y una etiqueta en letras que van de derecha a izquierda). Falta: música (candidatas de Atlas → elige Javier) y revisión final de Sonnet. **Arabia (14-1)**: esqueleto hecho; faltan las 6 Briskas dibujadas, paseo/puzzles/murdokus/cuentos/historia (Atlas), música, despedida con sello y revisión de Sonnet; en main el martes 12-1.
- **Nuestro 2026**: Javier lo mira antes del 31 en Admin → Nuestro 2026 (con el de cada uno) y desplegar **antes del 31**: la foto de fin de año la hace el servidor a las 00:00. Falta oír la música en un móvil y ver los datos de producción.
- **Caos familiar**: pantallas 1-4 hechas (la 4 abre a Miranda, la última tiradora). Pendiente: que Javier pruebe el
  pellizco y la rueda en su móvil y ordenador, y las pantallas 3 y 4 (globos) en un móvil real. Más pantallas, cuando
  Javier pase referencias (medidas y rasgos, sin copiar).
- **Marrones de casa**: fase 1 montada y abierta a todos. **Fase 2 encargada a Nosotros-Opus** (`Seed/pensar/FASE2.md`: 2 por semana + «¿Te acuerdas…?», Liante con agente según `liante.md`, papel con foto, Lía a los jueces, página de jueces, premio de la quincena). Pendiente: que Javi y Raquel lo recorran (dudas de `guia.md`: equilibrio de disfrazadas, despedida de Briska en T8, apodos) y decidan cuándo abrirlo a los niños (Admin › Configuración). **Fase 2**: subir la foto del papel, veredicto de los jueces (⭐ de Javi y Raquel), diálogo real con el Liante (agente) y canje del premio (paga o moto). Faltan caricaturas de Javi y Raquel (`App_Data/pensar/{javi,raquel}-cara.jpg`; sin ellas sale la inicial); Miranda, a rehacer.
- **La Ruta de Briska**: Javier la prueba en móviles reales (2-4). Ajustes de reglas con `tools/ruta` (ver LEEME). Ideas que quedan: modo tele, más misiones, Briska dibujada mejor en el mapa.
- Riesgos apuntados por la revisión (sin tocar, poco probables): mensajes de la Fiesta con tipos raros dan 500; `Marcas.Importar` sin acotar; dos tiradas del dado a la vez; invitados comparten crucigrama.
- **La Gran Fiesta de Briska**: fases 1-5 hechas. Queda la fase 6 opcional (modo tele, preguntas propias en Admin) de `.arq/borradores/fiesta.md`. Pendiente probarla en móviles reales con duelos y Disney.
- **Briska de bolsillo, una gracia por semana** (propuesta de Arq; Javier puede cambiarlas). Cada una, subida antes del lunes a las
  17:00 y con su nombre en `HORNADAS`: 3 (21-12), trucos que se le enseñan (pata, croqueta, hacerse la muerta); 4 (28-12), visitas
  entre las Briskas de la casa; 5 (4-1), regalos de Reyes y armario; 6 (11-1), paseos y escuela de perra guía; 7 (18-1), aparece
  Bripulgosa. Pendiente también que Javier vea la hornada 2 en el móvil.
- **«¡Elsa, detrás!» (SECRETO hasta el viernes 18)**: jugable desde el 15-12 en `/Juegos/Detras`, solo para Javi. Pendiente: que Javier oiga los 28
  cuescos y diga cuáles fuera, que pruebe el ritmo y el sonido en móviles, la versión buena el jueves 17 a las 20:00, y abrirlo el viernes.
  Sin hacer: «Graba el tuyo» (micrófono), solo si sobra tiempo.
- **Los mil besitos**: Javier lo prueba en el móvil antes del día 15 (Juegos, o Admin → Adviento → día 15): sonidos, dedo puesto y ritmo.
- **Briskabola (el Bumpy de casa)**: mundos 1, 2 y 3 hechos (el 2, «Sábado de limpieza», y el 3, «Briska se queda sola», inventados: falta que Javier los juegue y diga si la dificultad está bien). Falta que Javier lo vea y lo oiga en el móvil (dibujo, sonido y mandos no los ha
  visto nadie) y diga si las **puertas** de las pantallas 1-9 están donde recuerda: ninguna fuente las enseña y están deducidas. Después:
  mundos 4-5 (diseño de Fable, con `tools/bumpy/LEEME.md`), enemigos, jefes, bonus y contrarreloj (campos ya reservados en el formato).
- **Squishy Mullidito®**: falta que Javier lo vea en el móvil (el dibujo de los cuerpos es nuevo y no lo ha visto nadie), oiga los ruidos y dé el visto bueno a las opiniones que firma él (`Services/Squishy.cs`).
- Inventar un juego nuevo para la casilla del día 13 del adviento (el Arkanoid ya está abierto en Juegos desde el 21-11).
- **«¡Elsa, detrás!» (SECRETO, regalo del viernes 18-12)** a Nosotros-Opus y **Salón de la Fama completo** a Nosotros-Sonnet:
  `.arq/borradores/elsa-detras.md`.
- **El Borrón (juego de ortografía)**: fase 1 hecha (motor y capítulo 1 en tres niveles); solo lo ven Javi y Raquel. Pendiente:
  que Javier lo pruebe en el móvil (dibujos, voz del loro, dificultad) y lo abra a los niños en «Qué se les resiste». La fase 2
  (capítulos escritos por el agente) espera a eso. Diseño en `.arq/borradores/borron.md`.
- **Arte por temas: encargado a Nosotros-Opus el 2026-12-13**, tarea a tarea, en `.arq/borradores/arte-temas.md`. El plan está en
  decisiones → "Arte por temas". Falta implementar:
  - Contenido, empezando por los tours generales. Hechos los tours de Japón, Luz del Norte, Impresionismo, Lo fantástico, Simbolismo y Postimpresionismo y nabis; imágenes ya en `Seed/arte-img`, se importan solas.
  - Fuentes de imágenes: Javier mira mucho WikiArt; también valen Met Open Access y Commons (comprobar la licencia).
- **Arte, tras desplegar** (2026-12-25): que Javier mire en `/Arte` que ha salido un capítulo nuevo y ojee el índice en el móvil. Quedan 6
  capítulos o menos en la cola: cuando se acaben, solo salen las sueltas de los miércoles hasta que haya más. Javier puede escribir su frase en cada obra.
- **Viñetas: Javier debe escribir su frase en cada viñeta (Admin → Viñetas → filtro "Sin mi frase") y subir
  las carpetas `App_Data/entrada/libro-amor` y `las-vidas-que-dibujamos` al servidor (`/opt/love/App_Data/entrada/`)
  para importarlas allí.** Pendiente ver los juegos en el móvil (capturas): rompecabezas, parejas, rascar,
  criptofrase y ordena la frase se han probado solo contra el servidor. Javier también puede escribir la carta
  de los 10 ♥ y el texto del vale en Admin → Viñetas → Desbloqueos.

- **Adviento día 1: Javier sube el vídeo del villancico (Admin → Calendario de adviento → casilla 1 → Vídeo) y
  cambia en el texto "Hoy, para empezar, una foto."** Probar en su móvil con Vista previa (pantalla completa,
  sonido, botón Atrás); el reproductor solo se ha visto en Chromium sin interfaz con un WebM de prueba.
- **Comecocos (día 18 y Juegos): Javier lo ve en el móvil.** El estilo nuevo (neón sobre negro) no se ha visto en
  ningún navegador, solo simulado con node; la dificultad con 2 perseguidores se afina en `AJ` de `comecocos.js`
  (`velPers`, `velPersSube`, `salidas`, `modo`). La casilla 18 ya sembrada conserva en su texto "…ni la piña":
  se cambia en Admin → Calendario de adviento.
- **Adviento día 6 (globos): Javier lo prueba en el móvil con Vista previa y ajusta la dificultad** (`AJ` en
  `wwwroot/js/globos.js`: fallos permitidos, velocidades, vida de los corazones, volumen y tempo de la música).
  Falta oír el sonido en el móvil (música de ladridos, explosiones, botón de silenciar). El JS solo se ha
  simulado con node y un DOM de pega; el servidor (vista y comprobación de la frase) sí se ha probado con curl.
- **Adviento: Javier debe subir las fotos (días 1, 7, 11, 16, 20) y revisar textos desde Admin → Calendario de adviento antes del 1 de diciembre.** Opcional: pregunta/respuesta por foto (si no, la foto se ve directa y la letra se gana al abrir). Pendiente ver capturas en el móvil (diseño validado a ciegas) y confirmar que el teclado se abre bien en criptofrase y crucigrama (input oculto `.teclado-oculto`).
- **Lista de la compra: "elementos abajo que no se ven"** (captura en modo oscuro,
  2026-11-08). Se aumentó el relleno inferior y se versionó el CSS; Javier debe confirmar tras
  desplegar. Si sigue, pedir captura.
- **Listas: Javier completa la de Camping** (Compra → pestaña Listas).
- Javier aún no ha pegado el texto de "¡Oigan!" (Javier Marías) en Lecturas: lo hace él.

## Ideas apuntadas (sin empezar, 2026-11-10)
Javier las dejó apuntadas para hacer más adelante; también pueden entrar como casillas del adviento.
- **Buscaminas** y **solitario** (Klondike) con la mecánica de los de Windows (Javier, 2026-12-28): ya en la cola larga (Egipto y Francia).
- **La cocina de Julia** (Javier, 2026-11-15). Sección con unos 40 clásicos franceses propuestos y buscador por
  nombre o ingrediente principal.
  - **Generar:** al elegir una, el agente (reutilizando `TipoTareaAgente.Receta`) la escribe AL ESTILO de Julia
    Child (cálido, preciso, que anima), nunca copiando el libro.
  - **Ilustración:** 1-2 dibujos de línea SVG del gesto clave, o grabados de recetarios en dominio público (sin
    decidir). Las ilustraciones del libro tienen derechos.
  - **Guardar:** pasa a Recetas, marcada "de Julia", para no generarla otra vez.
  - **Realizar:** mete los ingredientes en la lista de la compra de la semana (zona automática) y abre un modo
    cocina con fichas paso a paso con humor, temporizadores y pantalla encendida.

## Resueltas
- 2026-12-28 · Japón: tres cuentos (Momotarō, la princesa Kaguya, Urashima Tarō) y tres capítulos de historia (los samuráis y el viento; el país cerrado; el mundo flotante, que reutiliza las estampas de los puzzles) del maestro Baozi, con cuatro imágenes de dominio público, revisados por Fable los cuatro primeros; los dos apartados dejan de estar en «Pronto» (Atlas, por encargo de Arq en lugar de Opus).
- 2026-12-28 · Briska por el mundo: **esqueleto de Arabia** (cuarta parada, cerrada hasta el 14-1 16:00): país, maestra Yamila (dromedaria), portada con paisaje y paleta turquesa/arena (claro y oscuro), sellos en árabe (Aref Ruqaa recortada, `PincelAr`), diario de llegada, tarjetas, seis Briskas definidas (sin dibujar) y la Alfombra de Sonnet enganchada como prueba de los reflejos (500 m → prueba y Briska Genio). Las otras cuatro pruebas, `Pronto` hasta que llegue el contenido de Atlas (Fable).
- 2026-12-28 · Briska por el mundo: **corto de Japón** (episodio 2, 87 s, `Seed/mundo/japon/episodio2.mp4`): la leyenda de la ola, la misma caja, el maestro Baozi, las cinco pruebas, el sello a la cuarta y el maestro rodando escaleras abajo. Música taiko + fiesta de santuario (freesound, CC0), **pendiente de que Javier la oiga**. Arreglos de India de la revisión de Sonnet («de la maestra Moti», frase de la Kathakali) (Fable).
- **El trineo de Briska** (Sonnet, 2026-12-29): la parada de Laponia (`/Juegos/Trineo`, `js/mundo/trineo*.js`, `tools/mundo/trineo-sim.js`), cerrado hasta el 4-2; una bola de nieve que engorda en vez de monstruo; reto 1.000 m, récord `trineo`. Falta móvil de verdad y que se meta en su parada.
- **Mimo en los cuatro juegos de parada** (Sonnet, 2026-12-29): `js/mundo/mimo.js` (guía de primera partida, Briska disfrazada, comentarios, confeti, final con gracia) en Alfombra, pirámide, leñera y Drakkar; chocar en el Drakkar ya no puntúa.
- **El drakkar de Briska** (Sonnet, 2026-12-28): la parada de Noruega (`/Juegos/Drakkar`, `js/mundo/drakkar*.js`, `tools/mundo/drakkar-sim.js`), cerrado hasta el 11-2; hachas que vuelven, serpiente que se sumerge; reto mar 4, récord `drakkar`. Falta móvil de verdad y que Fable lo meta en su parada. (La leñera: estufa algo más exigente.)
- **La leñera de Briska** (Sonnet, 2026-12-28): los bloques que caen de Rusia (`/Juegos/Lenera`, `js/mundo/caen*.js`, `tools/mundo/caen-sim.js`), cerrada hasta el 28-1; reto 25 filas, récord `lenera`; con piezas, pozo (8×14), puntuación y estufa propios (Fable: no réplica del original). Falta probarla en un móvil de verdad y que Fable la meta en su parada.
- 2026-12-28 · Sonnet: **Las trampas de la pirámide** (`/Juegos/Piramide`, Egipto, 21-1): buscaminas en tres cámaras, sin adivinar, con la del día, banderín dejando el dedo, pista, récords por cámara y `window.Piramide`. Cerrada hasta el 21-1 16:00 salvo admin. Sin probar en un móvil real ni el sonido.
- 2026-12-28 · Briska por el mundo: despedida de India («De cómo nos sellaron a la primera»: Moti sabe dónde está el sello y acierta porque recuerda cuándo estornuda Briska) (Fable).
- 2026-12-28 · Briska por el mundo: cuentos, historia y murdokus de India integrados (textos y casos de Atlas, revisados): páginas `/Mundo/India/Cuentos`, `Historia` y `Murdokus` con los textos de Moti, lecturas registradas y apartados abiertos (Fable).
- 2026-12-28 · Sonnet: **Alfombra voladora** (`/Juegos/Alfombra`, Arabia, 14-1): dedo apoyado sube; semilla, récords, reto 500 m, `window.Alfombra` para el duelo. Cerrada hasta el 14-1 16:00 salvo admin; Fable la integra en la parada. Sin probar en un móvil real ni el sonido. El Solitario ya no dice «París».
- 2026-12-28 · India (contenido, Atlas): dos murdokus de la colección «india», en la boda de Jaipur («Los laddus de la boda», fácil, y «La cometa cortada», difícil), comprobados con `tools/murdokus` (solución única, todas las pistas necesarias).
- 2026-12-28 · Briska por el mundo: las siete Briskas de India dibujadas con el taller (Yogui, del Chai, de Holi, Kathakali, de Bollywood, de Críquet y Maharaní). El cartel de los puzzles ya no dice «¡Los seis!» donde hay tres, y a 320 las cabeceras de Mundo no ensanchan la página (revisión de Sonnet) (Fable).
- 2026-12-28 · India (contenido, Atlas): dos cuentos de la maestra Moti («El mono y el cocodrilo», del Panchatantra, y tres de Birbal y Akbar) y dos capítulos de historia (el cero, de Aryabhata y Brahmagupta a Fibonacci, y los mogoles y el Taj Mahal, con dos leyendas desmentidas), con cuatro imágenes libres. Falta que Fable registre las lecturas.
- 2026-12-28 · Briska por el mundo: página del paseo por India (`/Mundo/India/Tour`; modelo y láminas comunes para todos los países: `Pages/Mundo/Tour.cs` y `_TourLaminas`), tarjeta del paseo en la portada y página de puzzles de India, con el contenido de Atlas revisado. En la Serpiente: la partida también se manda al cerrar la app y el giro en diagonal no cuela giros (revisión de Sonnet) (Fable).
- 2026-12-28 · Briska por el mundo: «Serpiente golosa», el juego de India: una cobra suelta por el bazar come laddus y crece; 8 planos que luego se repiten más deprisa, tres pieles, jalebi, guindilla y la flauta de Briska que desafina y la asusta. Deslizar o cruceta. Motor con semilla y bot (`tools/mundo/serpiente-sim.js`). Briska Yogui a las 5 pantallas, Briska del Chai a los 150 dulces (Fable).
- 2026-12-28 · India (contenido, Atlas): «Un paseo por India», diez láminas comentadas de las montañas al mar (`Seed/mundo/india/tour.json`), y los tres puzzles (Taj Mahal, Hawa Mahal y Chand Baori; `puzzles.json`), con fotos libres de Commons y `CREDITOS.md`. Solo datos: las páginas las viste Fable. Sin ver en el móvil.

- 2026-12-28 · Sonnet: **Solitario del café** (`/Juegos/Solitario`, Francia): Klondike robando 1 o 3, repartos con solución (`Seed/solitario.json`, `tools/solitario/`), reparto del día, J-Q-K de Briska, récords y dado. `window.Solitario` para el duelo. Revisado por Fable; sin probar en un móvil real.
- 2026-12-28 · Briska por el mundo: esqueleto de India (tercera parada, cerrada hasta el 7-1-2027 a las 16:00): portada con paleta propia (azafrán, verde pavo real, rosa; claro y oscuro), sellos en devanagari (Yatra One recortada), la maestra Moti, diario de llegada, 7 Briskas en silueta y tarjeta de portadas. El mapa y el pasaporte solo anuncian la siguiente parada cerrada; las de más allá no se nombran (Fable).
- 2026-12-28 · Briska por el mundo: corto de China, versión final (1 min 26 s, de artes marciales, con tambores de verdad): la familia en los créditos como retratos enmarcados con sus caricaturas, cartelas más abajo para no tapar a Briska y la mancha del título sin gotas encima. Sustituye al primero en `Seed/mundo/china/episodio1.mp4`. Sin oír por nadie.
- 2026-12-28 · Briska por el mundo: música de Japón. «Kaze no Uta» de fondo en la portada (apagada por defecto, −28 LUFS, bucle con fundido) y apartado «La música de la escalera» (音) con dos piezas: esa e «Iwashimizu» (la improvisación «de koto» se quitó: puede ser un steelpan). Créditos en `Seed/mundo/japon/CREDITOS.md`. Sin oír por nadie tras codificar: solo medido (LUFS, duración, picos).
- 2026-12-28 · Briska por el mundo: despedida de Japón (el diario del sello, que el maestro llevaba en el sombrero) y tarjeta de las portadas, que anuncia Japón solo desde la apertura (Fable).
- 2026-12-28 · Briska por el mundo: en «Croquetas al vapor» decían que «no se puede repetir». Causa: con una Briska nueva el cartel de fin de pantalla no cabía a 390 y los botones (Siguiente, Repetir esta, Salir) quedaban debajo, sin verse; justo al pasar la 5 (Kung Fu). Ahora los botones van en un pie fijo del cartel (`.cq-acciones`), también en «Cruza, Briska». La Briska nueva sale arriba, la pausa tiene «Empezar de nuevo» y la cabecera ya no ensancha la página a 320. Revisado por Sonnet.
- 2026-12-28 · Briska por el mundo: las siete Briskas de Japón dibujadas con el taller (Karateka, Sumo, Maiko, Kabuki, Poeta, Samurái y Shogun); y nada de un país cerrado sale en las noticias de Récords aunque juegue el administrador (Fable).
- 2026-12-28 · Briska por el mundo: «Cruza, Briska», la prueba de los reflejos de Japón (carriles sin fin: Shibuya, vías del tren bala con aviso, río de carpas con troncos y nenúfares, mercado de pescado; una ola persigue; croquetas y récord). 40 filas → prueba y Briska Karateka; 40 croquetas → Briska Sumo. Motor con semilla y bot en `tools/mundo/cruza-sim.js`; listo para el duelo (`window.Cruza`: semilla, puntos, lentitud verde) (Fable).
- 2026-12-28 · Briska por el mundo: esqueleto de Japón (país con apertura el 31-12 a las 16:00, portada con el maestro Baozi y el Fuji, diario de llegada, siete Briskas sin dibujo aún, páginas de cuentos, historia, puzzles y murdokus a la espera de datos) (Fable).
- 2026-12-28 · Briska por el mundo: la música de fondo de China pasa a «Gansos salvajes posándose en la arena» (guqin, elegida por Javier) y el patio cambia las dos piezas de gaohu por dos de guqin (Fable).
- 2026-12-28 · Japón: los seis puzzles y los cinco murdokus (datos; las páginas van con el esqueleto de Fable) (Sonnet).
- 2026-12-28 · Briska por el mundo: el código de Mundo pasa a datos por país (`MundoBriska.Pais`), paso 0 de Japón; China sale igual (Fable).
- 2026-12-28 · Caos familiar: pantallas 5 «La muralla vieja», 6 «La traca de fin de año» y 7 «Tres balones y a dormir» (de 4 a 7).
- 2026-12-28 · Briska por el mundo: «Croquetas al vapor» pasa de 5 a 10 pantallas («El camino largo»), con escaleras y pisos, croquetas que caen del cielo y una contrarreloj; la prueba sigue siendo las cinco primeras (Fable).
- 2026-12-28 · Briska por el mundo: música de fondo en la portada de China, apagada por defecto, con botón en la cabecera y recordada en el móvil; se calla con el corto (Fable).
- 2026-12-28 · Cacas al cubo: palanca en los dos apeaderos de abajo, que abre por un cable la tolva de abajo de su lado (2 puntos); la de la planta sigue. Pruebas, simulador y reglas al día (Opus).
- 2026-12-28 · Briskabola 2-3, 2-5 y 2-7: giros altos más suaves. Puzzle de la torre de Noel, oculto hasta el 6 de enero.
- 2026-12-28 · La música del patio: las seis piezas igualadas a −19 LUFS desde los originales, con ganancia fija por pieza y sin comprimir (a −16 el guqin no cabía y loudnorm lo aplastaba) (Fable).
- 2026-12-28 · Briska por el mundo: sello de China. Con las cinco pruebas superadas se estampa el sello en el pasaporte, llega la Briska Emperatriz y se abre la despedida del diario de Bripulgosa (Fable).
- 2026-12-28 · Briska por el mundo: «La música del patio» de China, seis piezas tradicionales libres (gaohu, erhu y guqin, unos 29 min) con reproductor propio, nota de cada pieza y créditos (Fable).
- 2026-12-28 · Briska por el mundo: prueba de la memoria de China, la historia en ocho capítulos de unos 5 min con fotos y obras (huesos oraculares, Primer Emperador, Ruta de la Seda, inventos, Gran Muralla, los Tang, Zheng He y la Ciudad Prohibida); leerlos da la Briska Rey Mono (Fable).
- 2026-12-28 · Briska por el mundo: prueba del oído de China, seis cuentos del maestro Shi de unos 5 min (Nian, la carrera del zodiaco, la balada de Mulan, el pastor y la tejedora, la Serpiente Blanca y el Rey Mono); escucharlos todos da la Briskapanda (Fable).
- 2026-12-28 · Hornada 3 de Briskas del dado: 12 nuevas (ver decisiones), dibujadas con el taller.
- 2026-12-28 · Puzzle (rápidos y el de la casa): franja libre a la derecha de la bandeja para deslizarla con el dedo; con 64 piezas no se llegaba a las de abajo (Fable).
- 2026-12-28 · Más Briskas: 1/3, 1/4 y 1/5 en la escalera, y «la tirada del día» en Juegos por jugar a lo que sea (una por persona y día).
- 2026-12-28 · Briska por el mundo: prueba del olfato de China, cinco murdokus (el jarrón Ming, el pato laqueado, el dragón que roncaba, la barba del General y el ladrillo de té), comprobados con `tools/murdokus`, con el tablero de siempre vestido de China; los cinco dan la Briska de la Ópera (Fable).
- 2026-12-28 · Briska por el mundo: prueba de la paciencia de China, seis puzzles (Gran Muralla, guerreros, Ciudad Prohibida, río Li, Templo del Cielo y una pintura del siglo XII) con fotos libres de Commons, ficha con dato al terminar y Briska de Terracota al montar los seis (Fable).
- 2026-12-28 · Dado de las Briskas sin números: seis caras dibujadas (2 Briska, 2 caca, croqueta, calcetín), el doble de fácil, frases por cara; «Un regalo» igual y ya no pisa la frase.
- 2026-12-27 · Briska por el mundo: corto mudo «El pasaporte de las mil huellas · Episodio 1: China» (2 min 40 s, vertical, Remotion en `tools/mundo/corto`), con música tradicional real (CC BY-SA) y reproductor en la portada de China, servido con sesión (Fable).
- 2026-12-27 · Mundo: fuera la tarjeta de Gastos (Javier: Briska va en portadas y Juegos, no en Gastos) (Arq).
- 2026-12-27 · Calendario de capítulos: un domingo que pasa sin que nadie lo guarde ya no se salta; lo toma la cola desde el último publicado.
- 2026-12-27 · Briska por el mundo, entrega 3: «Croquetas al vapor», la prueba de los reflejos (arcade de 5 pantallas dibujado en canvas, motor puro y bot en `tools/mundo`); da Briska Kung Fu y Briskadragón, récord en Marcas y prueba «superada» en la portada de China (Fable).
- 2026-12-27 · Briska por el mundo, entrega 2: las siete Briskas de China dibujadas con el taller (Kung Fu, Dragón, Terracota, Ópera, Panda, Rey Mono, Emperatriz), sala «Por el mundo · China» en el Salón y galería en la portada de China, en silueta hasta ganarlas; tarjeta pequeña al pie de Gastos para Javi (Fable).
- 2026-12-27 · Modo oscuro del móvil, repaso de todas las páginas (menos /Mundo y Cacas): arreglados «Un regalo» (franja crema), Caos familiar (hoja y tarjetas), el gran final de Marrones y los campos sin `type`.
- 2026-12-27 · Briska por el mundo, entrega 1: `/Mundo` (carta de la Hermandad, mapa, pasaporte), `/Mundo/China` (portada con el maestro Shi, las cinco pruebas cerradas) y el diario de llegada de Bripulgosa; estética china propia en claro y oscuro; tarjeta permanente en Para ti, la portada de los niños y Juegos; abierto a niños e invitados. Sin migración (Fable).
- 2026-12-27 · Sesión Nosotros-Fable (worktree love-fable, rama fable, puerto 5103) y plan «Briska por el mundo» (Arq).
- 2026-12-27 · «Nuestro 2026» (`/Juegos/Resumen`): resumen del año de cada uno en hasta doce uvas, con música propia, premio para todos y foto fija al dar las doce del 31 (Opus).
- 2026-12-27 · Cacas al cubo, escenario y aspecto nuevos: ascensores pegados (baja/sube), dos apeaderos abajo y uno arriba, calambre en el fondo; siluetas LCD negras, fondo impreso y consola sobria con botones redondos (Opus).
- 2026-12-27 · Cacas al cubo rehecho entero: cintas, cuatro tolvas de 3, palancas, dos ascensores que no paran, juegos A y B; pantalla LCD de píxel propia, reglas probadas y curva calibrada con `tools/cacas` (Opus).
- 2026-12-26 · Puzzle: cuatro montajes graciosos con las caricaturas de casa («¿Quién pasea a quién?», «Se ha colado en el museo», «Nueve fotos y una intrusa», «Siete Noeles y una croqueta»), hechos con `tools/puzzles`; selector a tres columnas (Opus).
- 2026-12-26 · Puzzle: foto nueva «Las secuoyas» (Arq).
- 2026-12-25 · Briskabola: galletas que se rompen redibujadas (doradas, redondas, pepitas, grietas y puntitos de botes) para no confundirlas con las tablas (Arq).
- 2026-12-25 · Briskabola: al fallar, la pantalla vuelve entera; hay que pasarla de un tirón (Arq).
- 2026-12-25 · Arte: imágenes sueltas, Vallotton y Japón también en Seed/arte-img (Arq).
- 2026-12-24 · Briskabola destacada arriba en Juegos para todos (Arq).
| Fecha | Tarea | Commit |
|---|---|---|
| 2026-12-25 | Arte: los capítulos salen solos, uno cada domingo, y las obras se importan solas al arrancar; índice de colecciones por temas (lo que falta, cerrado y con su fecha) y anterior/siguiente en obras y capítulos | — |
| 2026-12-24 | Briskabola, mundo 3 «Briska se queda sola»: 10 pantallas más difíciles (`Seed/bumpy/mundo-3.json`), nueve de 12×6 que juntan dos habitaciones del mundo 2 y un final de 12×12; récord «bumpy3»; tarjeta de Juegos con 30 pantallas y tres mundos; todas pasan `tools/bumpy/comprobar.js` (el mundo 3 tarda unos 2 min) | — |
| 2026-12-24 | Briskabola, mundo 2 «Sábado de limpieza»: 10 pantallas inventadas (`Seed/bumpy/mundo-2.json`), con un pasillo de 18×6, un ascensor de 6×18 y un final de 12×12; récord «bumpy2»; todas pasan `tools/bumpy/comprobar.js` | — |
| 2026-12-24 | Ajedrez: 16 problemas más, nivel 5 «Gran maestro» y sección «Aprende» (18 conceptos) | — |
| 2026-12-24 | **Briskabola**, el Bumpy de casa, fase 1 (`/Juegos/Briskabola`, para todos): motor propio, 10 pantallas (1-9 con la disposición de las del Bumpy de 1989; la 10 nuestra, grande y con cámara), récords «bumpy» y «bumpy1», dado al acabar el mundo, editor para Javi, comprobador y pruebas en `tools/bumpy` | — |
| 2026-12-23 | Criptofrases de la casa: 6 de Javi para Raquel (Bournemouth), solo ellos dos, aviso en su portada | — |
| 2026-12-22 | Murdoku «El caso del bañista sin camisa» (Raquel en Bournemouth, difícil; solo Raquel y Javi, campo `solo`) | — |
| 2026-12-22 | Murdoku del bañista: textos repasados con más humor británico (mismas pistas lógicas, solución única); fuera el detalle de cómo lo levantaron | 4261298 |
| 2026-12-22 | Murdoku «El caso de la escalera que no llevaba a ninguna parte» (Raquel en Bournemouth, 2.º; con dos fotos de Javi, campo `fotos`) | f25f4f4 |
| 2026-12-23 | «Squishy Mullidito®, edición Raquel» (`/Juegos/Squishy`, solo Raquel y Javi): caja de juguete con instrucciones y opiniones, muñeca que se deforma con el dedo, combo legendario, 12 logros y venganza contra Javi. Aviso en la portada de Raquel hasta que abra la caja. Sin migración | — |
| 2026-12-20 | Murdokus: saga «Raquel y el santo de las cosas perdidas» (lentilla, llaves en el descampado, anillo de pedida; fácil, media y difícil), colección propia con prólogo e interludios (`antes`/`antes_titulo` en el JSON). Comprobados con `tools/murdokus` | — |
| 2026-12-18 | ¡Elsa, detrás!: BriskaPedorra (dibujo propio; se gana con la escoba ganando la partida, una vez; regalo al día siguiente de la primera partida de Elsa, hasta el 6-1; secreta hasta abrir) | 8731c6d |
| 2026-12-18 | ¡Elsa, detrás!: campo grande (1,2 × 2,2), Elsa más lenta (0,5), cámara que inclina menos a los de los lados; pinza reequilibrada (55–59 %) | bf157fa |
| 2026-12-18 | ¡Elsa, detrás!: los 28 cuescos se pueden elegir desde el principio; selector ◀ ▶ junto a APRIETA para cambiarlo en plena partida (confiscados, tachados) | (este) |
| 2026-12-17 | ¡Elsa, detrás!: 14 pedos reales (Mixkit y SoundBible, normalizados a ~-11 LUFS), opción «Real» por defecto en el panel de Javi | 59ee9bc |
| 2026-12-15 | Vale del día 15: «fideos y gambas en Asian Food Health» (arreglo único `migr:dia15-asian`, sin tocar juego, avance ni canje), dibujo propio en el juego, la casilla y un aviso a pantalla completa para Raquel mientras esté ganado y sin canjear («recuérdamelo» hasta el día siguiente). Javi puede marcarlo canjeado en Admin › Adviento | — |
| 2026-12-14 | Salón de la Fama: sala de Cuescos (SECRETA hasta que Javier abra el juego): se tocan y suenan, se solapan, aviso si los juegos están en silencio y órgano con «Navidad, Navidad» guiada. CSS y JS dentro de `_SalonCuescos.cshtml`, nunca en wwwroot | — |
| 2026-12-14 | **Salón de la Fama** (`/Juegos/Salon`, `Services/Salon.cs`): salas de Briskas, cartas de Marrones, puzzles, tiradores y Briskas de bolsillo, de cada uno y visitables entre la familia; huecos en silueta con su pista. Entradas desde Juegos, Récords y el enlace antiguo `/Juegos/Bloques#salon`. | — |
| 2026-12-17 | «¡Elsa, detrás!»: sintetizador de cuescos, elección grabación o sintetizador en el panel de Javi, sonido con el silenciador del iPhone, compresor y limitador | — |
| 2026-12-15 | «¡Elsa, detrás!», versión jugable cerrada: motor, sala en tiempo real con máquina, 28 cuescos, comentarista, sorpresas, repetición, títulos, desbloqueos, paquete de Elsa y panel de Javi. Sin migración | — |
| 2026-12-14 | Briska Noel: regalo para toda la casa, cada uno con su cara; lista de regalos para los siguientes, avisos de uno en uno y fuera de los juegos, y recuento del salón igual en todas partes. Sin migración | — |
| 2026-12-14 | «Los mil besitos» (casilla 15 del adviento y Juegos, solo Raquel y Javi): mil besos para ganar el vale de la cena, con mordisquitos, despertador, Briska y Marcos. Sin migración de esquema | — |
| 2026-12-14 | Briska de bolsillo, hornada 2 «Briska en color»: habitación con la hora en la ventana, árbol y nieve, baile con villancico; tabla de hornadas con cartel y pista | — |
| 2026-12-14 | Briska de bolsillo, ciclo semanal: nace el lunes a las 17:00 y se despide el domingo a las 19:00 (calendario del servidor), huevo solo, edades y umbrales para 6 días; las de 11 días acaban con sus reglas. Sin migración | — |
| 2026-12-14 | Gastos: «Saldar» el acumulado del año (con deshacer y línea en el Histórico) y anotación mensual de los 1.200 € en lugar de la nota fija. Todo en Config, sin migración | — |
| 2026-12-13 | **El Borrón**, fase 1 (`/Juegos/Borron`): capítulo 1 en niveles A/B/C, bromas por fallo, escritura libre leída por el agente, puzzle de su retrato y página de padres `/Juegos/Borron/Resiste`. Contenido en `Seed/borron/`, todo en Config (`borron:*`), sin migración. El motor del puzzle pasa a `puzzle-motor.js` (lo usan los dos) | — |
| 2026-12-11 | Elsa's chaos pasa a llamarse **Caos familiar** (título, tarjeta de Juegos, récords) | — |
| 2026-12-12 | Caos familiar: pantalla 4 «Torres en el aire» (lanzador en saliente de roca, tres torres unidas por tablones, pilar de roca, cuadros huecos de cristal, 7 globos y 5 rivales; Javi pide tiro alto), que se abre al superar la 3; estilo «roca» para el suelo; récord «pelotazo4» | — |
| 2026-12-12 | Caos familiar: pantalla 3 «La torre de cristal» (montículo ancho, torre de cristal con tejado en A y piedra encima, torres laterales con rampas, Aroa colgada de globos, zapatilla de propina), que se abre al superar la 2; motor con globos, triángulos y rampas, cuadros huecos, rivales pequeños y objetos de propina; récord «pelotazo3» | — |
| 2026-12-12 | Caos familiar: zoom (pellizco, rueda y ⤢ «ver todo», mínimo según los límites del nivel; en vuelo se ven lanzador y objetivo) y pantalla 2 «El fuerte de los petardos» (caja de petardos que explota, losas de piedra, montículo en trapecio, tarima del tirador), que se abre al superar la 1; récord «pelotazo2» | — |
| 2026-12-11 | ¡Pelotazo! rehecho como **Elsa's chaos**: motor reutilizable (`js/tirachinas`: física, motor, tema y niveles JSON con prefabricados), validador y bot en `tools/tirachinas`, pantalla 1 «Torres de medianoche» de noche con paralaje, cámara que sigue al balón, caras de la familia de rivales y 5 tiradores recortados (Elsa, Aroa, Naia, Marcos, Miranda) que se abren al superar pantallas, cada uno con su poder; tarjeta pasada a Juegos › Tú solo | — |
| 2026-12-11 | ¡Pelotazo!: juego de tirachinas con física (Planck.js) y tema de casa, primera pantalla «El fuerte del salón»; tarjeta en Juegos › Con Briska y récord con dado a 3★ | — |
| 2026-12-10 | Marrones: las 16 cartas de trampa llevan un ejemplo (`ej` en `t1.json`), que sale en la carta al ganarla y en el álbum; el velo de la carta hace scroll si no cabe | — |
| 2026-12-10 | Marrones: las caricaturas llevan `?v=` con la fecha del fichero (`Marrones.UrlCara`): la caché de 7 días del móvil seguía enseñando la cara vieja de Naia. Guía de los jueces más a mano: botón arriba en la portada del juego y enlace bajo la tarjeta de Juegos (solo Javi y Raquel) | — |
| 2026-12-10 | Marrones: ritmo de una temporada por quincena (días 1 y 16, desde T1 el 1-12-2026 hasta T8 el 16-3-2027; `Marrones.Inicio`/`AbreTemporada`), con «¿Te acuerdas…?» antes de cada temporada nueva. Cierre de temporada en `/Juegos/Marrones/Cierre/{t}` («🎬 Lo que te llevas de esta temporada»): sale una vez (aviso en la portada y botón con la ficha nueva) y se reabre desde la ficha | — |
| 2026-12-10 | Marrones: guía de los jueces con una clase por temporada (filósofos, ideas, nombre real de las cartas, preguntas para la cena, libros) en `/Juegos/Marrones/Guia`, solo Javi y Raquel (niños → portada). Fuente en `Seed/pensar/padres/` | — |
| 2026-12-10 | Briska rascándose ya no cruza en Juegos › Marrones («¿Tú qué harías?»): ahí se lee y se piensa (`briska-rasca.js`, por ruta) | — |
| 2026-12-10 | Marrones · Jueces: «🤖 Pedir opinión a la IA» en cada entrega (rol `Seed/pensar/juez.md`, `MarronesJuezIA`). Trampas detectadas con su frase, ⭐ propuestas y motivo para el juez; el comentario para el niño se precarga, editable. Escritos ≈ 3,5–8 s; papeles con foto ≈ 7 s (la transcribe), leyendo en una carpeta aislada con solo la copia de la foto. Caché por entrega en Config, «otra opinión», 30 al día por juez; si el comentario lleva palabra de colegio, otra vuelta | 1cfe2a8 |
| 2026-12-10 | Marrones: los jueces pueden tirar un papel o escrito «🗑️ A la papelera» (comentario obligatorio, con confirmación; basta un juez, nadie tira lo suyo). Se borran la foto/texto y los votos; el niño ve quién y por qué en la pantalla final, con el formulario otra vez activo, y «🗑️ a repetir» en la portada. Al reenviarlo vuelve a «por juzgar» y cuenta para la quincena del reenvío. Sin castigo | — |
| 2026-12-10 | Marrones: Briska tapaba el rótulo de la tarjeta (la clase `.briska` global de app.css es `position:fixed; inset:0`); renombrada a `.mr-briska` en la tarjeta y en las caras del juego | — |
| 2026-12-10 | Marrones: título visible «¿Tú qué harías?» + «cosas de casa» (portada, tarjeta de Juegos, títulos, Admin, `liante.md`); tamaño del cartel con clamp para el móvil | — |
| 2026-12-10 | Marrones fase 2 · bloque 5 (cierra la fase 2): premio de la quincena (`MarronesPremios`, Config `marrones:premio:{u}:{aaaa-mm-1|2}`). El camino de la portada se pinta con el estado real (papel ⏳ si está en manos de los jueces); el niño elige paga o moto y ve «pídeselo a Javi»; Javi lo marca como canjeado en Jueces (con fecha, se puede deshacer); la ficha muestra los premios de sus quincenas. Javi y Raquel no ven el camino | — |
| 2026-12-10 | Marrones fase 2 · bloque 4: jueces en `/Juegos/Marrones/Jueces` (Javi y Raquel): por juzgar primero con la consigna y la rúbrica a la vista, 1–3 ⭐ y comentario, se ve lo que puso el otro juez; ya juzgadas (se puede cambiar el voto). Aviso «⚖️ N por juzgar» en la tarjeta de Juegos y en la portada | — |
| 2026-12-10 | Marrones fase 2 · bloques 2 y 3: misión de papel (foto reducida a 1600 px en el móvil, `adjuntos/pensar/papeles`) y «Lía a los jueces» (escrito de 10–700 caracteres) desde la pantalla final del marrón; uno de cada por marrón, se cambia mientras nadie lo ha juzgado. `MarronesEntregas` en Config `marrones:entrega:{u}:{marrón}:{papel|escrito}`; el niño ve el veredicto (estrellas y comentarios de cada juez) | — |
| 2026-12-10 | Marrones fase 2 · bloque 1: el Liante dialoga de verdad (`MarronesLiante` + `AgenteService.Charla`: sin cola, sin herramientas, rol `liante.md` como sistema; Sonnet esfuerzo bajo ≈ 2,7 s por turno, 3–5 s de punta a punta con el sondeo). 6 respuestas por charla, 5 charlas al día, cocos 3/1/0 (la mejor por marrón), alerta → aviso en Admin. Charlas en Config `marrones:charla:{u}:{marrón}:{n}`; los jueces las leen en `/Juegos/Marrones/Jueces`. Los marrones hechos abren su pantalla final (`?fin=1`) | — |
| 2026-12-10 | Marrones fase 2 · bloque 0: 2 marrones por semana para los niños (semana 1 = 7-12-2026; «🔒 el lunes» o la fecha con su teaser) y «🧠 ¿Te acuerdas…?» antes de cada semana nueva (`MarronesRepaso`: 5 preguntas de lo hecho, 4 para pasar, otra ronda sin castigo, 1 🥥 por acierto en la primera ronda). Fecha simulable con `Marrones:Hoy` | — |
| 2026-12-10 | Marrones abiertos a todos: los niños lo ven por defecto (Admin puede cerrarlo) y fuera el aviso de que Javi y Raquel lo tienen todo abierto | — |
| 2026-12-10 | Marrones: caricaturas al repo (`Seed/pensar/img/`), la app las sirve de ahí; ya no hay que copiar nada al servidor | — |
| 2026-12-10 | Marrones de casa, fase 1: tarjeta cartel en Juegos bajo Récords (Javi y Raquel; niños con `marrones:ninos` desde Admin › Configuración), portada (quién juega, camino al premio, temporadas, fichas, disfrazados, álbum), los 5 tipos de paso, final con Liante/papel/Lía a los jueces en «próximamente», ficha al cerrar temporada y revelación. Contenido: `MarronesContenido`; progreso en Config `marrones:prog:{id}`; caras en `App_Data/pensar/{slug}-cara.jpg` | — |
| 2026-12-10 | Programadores: sesiones Nosotros-Arq/Opus/Sonnet con control remoto; worktrees `love-opus` y `love-sonnet` (puertos 5101/5102), guía `.arq/programadores.md` y arranque con la máquina `tools/sesiones/nosotros.sh` (crontab @reboot, retoman contexto) | — |
| 2026-12-10 | Regalo para Raquel: 5 tiradas extra trucadas (3 seises → 3 Briskas) en `/Juegos/Regalo`, con aviso al entrar hasta que lo abre, tarjeta en Juegos bajo Récords (mientras le queden tiradas; Javi la ve en diciembre) y vista previa para Javi | — |
| 2026-12-10 | «Marrones de casa» (filosofía sin decirlo): boceto estático `Seed/pensar/boceto.html` con el marrón 1 (zapatillas de la suerte), cartas, grupo, el Liante con guion y temario en `Seed/pensar/LEEME.md` | — |
| 2026-12-09 | Cacas al cubo rehecho a petición de Javier: perros en la azotea, depósitos de 3 por planta que se vacían hacia abajo hasta el cubo y ascensores que no paran (sin escalera); calibrado con el nuevo bot de `tools/cacas` | — |
| 2026-12-08 | Puzzle en ordenador: con pantalla ancha y apaisada (≥980 px), tablero a la izquierda y bandeja de piezas al lado (sticky); el tablero puede usar hasta el 80 % del alto | — |
| 2026-12-08 | Ajedrez con reloj entre dos móviles (`/Juegos/Jaque`, `Services/Jaque.cs` + `AjedrezMotor.cs`, `js/jaque.js`): servidor árbitro con reglas completas y relojes 3/5/5+2/10; tablas, rendirse, revancha; marcador por pareja en Duelos y dado al ganador. Motor JS común `js/ajedrez-motor.js` | — |
| 2026-12-08 | Cacas al cubo: arcade propio estilo maquinita LCD (`/Juegos/Cacas`, `js/cacas.js`): tic global con curva por puntos, Raquel una casilla por pulsación, garantía de salvación comprobada con el bot de `tools/cacas`; tarjeta en Juegos, récord «cacas» (pts) y dado a los 100 puntos | — |
| 2026-12-08 | La Ruta de Briska: juego original de recursos y construir para 2-4 móviles (`/Juegos/Ruta`): motor puro + simulador con modelo de minutos (`tools/ruta`), servidor árbitro con deltas SSE, mapa SVG, misiones con historias de la casa, comercio, final con récords y dado | — |
| 2026-11-05 | App inicial: página de amor con 366 mensajes, menú semanal + lista por zonas, gastos, Admin, PIN | 1921252 |
| 2026-11-08 | Lista siempre para 12 raciones (configurable) y plural de unidades | d1d21a2 |
| 2026-11-08 | Gasto inicial de noviembre: 60 € filetes, magro y croquetas (seed idempotente) | 2927f75 |
| 2026-11-08 | Páginas Ideas ("Pago basket") y Pelis ("Full Monty"); tema otoño más suave | 36d37c2 |
| 2026-11-08 | Declaración permanente en la página principal, editable en Admin | 07950f1 |
| 2026-11-08 | Pie "N días juntos" sin "Llevamos" | b56a798 |
| 2026-11-08 | Raquel registra gastos (fijos solo los borra el admin); histórico por meses | 188eb10 |
| 2026-11-08 | Admin → "Javi"; `/Login` permite cambiar de usuario sin enlace visible | 1e9fa35 |
| 2026-11-08 | Ideas editables con resumen y página Hechas; CSS/JS por hash; relleno inferior y modo oscuro de la lista | 9028016 |
| 2026-11-08 | Recetas a 12 raciones de verdad; sugerencias por historial; líneas de ticket, recurrentes y chips de reponer | 2052b19 |
| 2026-11-08 | Lecturas para Raquel: lector con A−/A+, gestión en Admin, aviso en la página de amor | b7d31e2 |
| 2026-11-09 | Prompt para el agente de los presupuestadores sobre el patrón `claude -p` a demanda (sin código) | — |
| 2026-11-09 | Creado `.arq/` y `CLAUDE.md` | — |
| 2026-11-10 | "Disfruta la vista": obra semanal con recorrido de zoom por detalles, álbum, favoritas, respuesta, editor de paradas en Admin y 12 obras iniciales | fd996c5 |
| 2026-11-10 | Repaso de bugs en los juegos de viñetas: Parejas con pocas conocidas, tablero que cambiaba entre sesiones, rascado que se borraba al hacer scroll, estados guardados incoherentes, medianoche, asignación simultánea | 5868d80 |
| 2026-11-10 | Viñetas: los días sin abrir se completan solos y los juegos no caducan (lista "Por jugar" en el álbum, aviso en la portada) | 4b83c83 |
| 2026-11-10 | Viñetas fase 3: desbloqueos por corazones (rompecabezas grande, vale, carta), viñeta de regalo en casillas del adviento, avisos en Admin | 3e5d828 |
| 2026-11-10 | Viñetas fase 2: los cinco juegos (rompecabezas, parejas, revelar con pregunta o rascando, criptofrase, ordena la frase) en /Vinetas/Hoy, con pistas, progreso y corazón al resolver | 43200b7 |
| 2026-11-10 | Viñetas fase 1: colección en Admin (importación de catálogos, análisis por el agente), viñeta del día en la portada con frase de Javi, álbum con favoritas y respuestas | ca7f47a |
| 2026-11-10 | Sin recolocación automática (Javier lo corrigió a mano); la app empieza en noviembre 2026 y los meses anteriores quedan en blanco (sin fijos) | 7fdac7f |
| 2026-11-10 | CAUSA de las compras "borradas": el enlace de gasto nuevo pasaba la fecha como 10/11/2026 y se leía como 11 de octubre. Arreglado (ISO en URL), fecha plegada en letras con atajos y validación de fechas | 2726482 |
| 2026-11-10 | El seed deja de sembrar la compra de 60 € (se apunta a mano) y la edición de un gasto ofrece "Guardar como compra nueva" | 62bd10c |
| 2026-11-10 | Cronómetro de la compra: arranca solo al marcar el primer producto comprado, se ve en la lista y se guarda en el gasto (minutos) al apuntar el ticket; total y media del mes en Gastos | d53f778 |
| 2026-11-10 | Gastos: aviso claro al editar un gasto existente + botón "Apuntar una compra"; la lista de la compra se cierra con importe y foto del ticket y crea el gasto con el detalle de lo comprado | cef162b |
| 2026-11-09 | Agente con `claude -p` (Sonnet, esfuerzo medio): mini fichas de películas automáticas con póster, recetas por nombre o desde una foto (traduce y pasa a métrico), conversación de cambios y guardado | cf399aa |
| 2026-11-09 | Tema Navidad adelantado al 25 de noviembre | 49af518 |
| 2026-11-09 | Calendario de adviento 2026: 24 casillas (fotos, criptofrases, murdokus, crucigramas, vales, carta final), letras → frase final, Admin para fotos/contenidos/seguimiento, aviso en la página de Raquel | e05af01 |
| 2026-11-09 | Agente `claude -p` en producción: CLI de dev (`/home/dev/.local/bin/claude`) usado por www-data, token de suscripción en `/etc/love.env`; probado con Paddington 2 (ficha y póster en 13 s) | — |
| 2026-11-11 | Página de amor: fondo de otoño mucho más claro (sin el marrón de abajo) y sin las franjas de 16px a los lados en los temas | 4af0c51 |
| 2026-11-11 | Icono del álbum de viñetas: 🖼️ → 💌 (página de amor y álbum; en Admin, 📔) | 172127f |
| 2026-11-11 | Repaso de contraste de toda la web (claro y oscuro, todos los temas): botones negros en modo oscuro (Ordena la frase), login, gris suave, acento de texto separado, paletas de verano/San Valentín/cumple/aniversario/invierno/primavera | 6a19fb9 |
| 2026-11-11 | Criptofrases: las celdas se encogen para que la palabra más larga quepa en móviles pequeños (320 px); adviento día 3: la sospechosa es Aroa, no Miranda (también en producción vía `CorregirAdviento`) | 057b914 |
| 2026-11-11 | Vale del adviento: sello "Canjeado" con día y hora al canjearlo, aviso para Javier arriba en Admin (también el vale de los corazones), y el admin ve cómo queda al pulsar sin guardar nada | 003d726 |
| 2026-11-11 | Crucigrama y criptofrase: tocar una casilla ya no desplaza la página (campo oculto del teclado arriba y `focus({ preventScroll })`) | 71e6713 |
| 2026-11-11 | Adviento: vídeo en una casilla (día 1, villancico) a pantalla completa con guirnalda, nieve y acebo; subida por trozos desde Admin y servido con rangos | cbc74c1 |
| 2026-11-11 | Listas reutilizables (pestaña junto a La compra): Viaje y Camping de inicio, marcar sin recargar, añadir varias líneas, desmarcar todo, compartir, renombrar y borrar | 2c492f8 |
| 2026-11-11 | Compra: al añadir, sugerencias de lo ya comprado ("fi" → Fideos) y zona automática ("manzanas" → Frutería), también en "Quizá toca reponer" | 131d78f |
| 2026-11-13 | PostgreSQL en lugar de SQLite: importación automática de love.db al primer arranque, copia de seguridad como love.db, `deploy/instalar-postgres.sh`; probado en local con Postgres 16 (todas las páginas, escrituras, reinicio, reimportación) | fb15984 |
| 2026-11-13 | Arte por capítulos: Vallotton (texto, 3 paseos: Perseo, Coquetería, Mujer con cántaro; 5 obras con reseña), diseño del agente Fable; imágenes de WikiArt (Commons solo tenía baja resolución) | e395df9 |
| 2026-11-14 | Visor de arte: el círculo del detalle parpadea dos veces y desaparece 5 s (en bucle) para no tapar la obra | 3263034 |
| 2026-11-14 | Juegos: Cifras (45 s, solución al final) y crucigrama del día generado; enlace en la portada. Pendiente: Javier lo prueba en el móvil (JS sin probar en navegador aquí) | a136aa2 |
| 2026-11-15 | Cifras: al acabar los 45 s cuenta como no conseguido pero se sigue jugando; botón "Ver la solución" | 060a6b1 |
| 2026-11-15 | Duelo de Cifras a dos: reto, aviso en portada, rondas simultáneas, marcador de sesión e histórico. Probado con curl; falta probar en los dos móviles | 1d63de7 |
| 2026-11-15 | Crucigrama compartido: la misma rejilla para los dos, letras y cursor del otro en violeta, guardado en servidor. Probado con curl; falta probar en los dos móviles | 81e5311 |
| 2026-11-16 | Gastos: la compra que pasa del objetivo se descuenta de la hipoteca del mes siguiente | c2f9eb1 |
| 2026-11-16 | Arte: tour general de Japón (texto ~420 palabras, 3 paseos: La gran ola, Dioses del viento y del trueno, Takiyasha; 4 reseñas: Kōrin, Jakuchū, Hiroshige, Kiyochika). Imágenes en `App_Data/entrada/arte/japon/` (Met Open Access y Commons, dominio público) | 5db4c10 |
| 2026-11-16 | Arte: el índice del capítulo se tragaba el texto si un `## ` no llevaba línea en blanco detrás (ahora el título ocupa solo su línea) | 1a0f705 |
| 2026-11-17 | Adviento: juego de los globos en el día 7 (corazones dorados con las palabras de la frase, dificultad adaptable, intentos con pistas) | 526d5ac |
| 2026-11-17 | Adviento: los globos pasan al día 6 (en lugar de su criptofrase); el día 7 vuelve a ser foto | dade167 |
| 2026-11-17 | Globos: con muchos en pantalla no se explotaban (globos dibujados una vez y copiados, tope de 12, toque al más cercano y con margen por el retraso) | b93bf6f |
| 2026-11-17 | Globos: más difícil y largo, BriskaBird (3 apariciones con entradilla, ladridos y +3 de margen si la caza) y palabras que se esfuman al acabar | 7134b5d |
| 2026-11-17 | Globos: música de ladridos y explosiones (Web Audio) con botón de silenciar; BriskaBird se presenta una vez y sale 10 veces sin pausa (+1 globo); hay que cazar todas las palabras (las perdidas vuelven a salir) | 1386c4c |
| 2026-11-17 | Globos: +15 % de dificultad, las palabras cazadas ya no se apuntan abajo durante la partida y al final se esfuman antes (1,25 s) y un 10 % más rápido | 877047b |
| 2026-11-17 | Adviento: murdokus con pistas indirectas (solución única comprobada por fuerza bruta) y criptofrases con más gracia; `CorregirAdviento` aplica el seed nuevo a esas 10 casillas si conservan el texto original | cf93c95 |
| 2026-11-17 | Criptofrases 19 y 23 retocadas por Javier ("tú, la lluvia y yo"; "galletas de chocolate a escondidas") | 2d5e58a |
| 2026-11-17 | Arkanoid: BriskaBird caga (la pala manchada va lenta 10 s), sin bloques se sigue hasta cazar todas las palabras y pala un 15 % más pequeña | b44c15b |
| 2026-11-17 | Juegos diarios: globos, bloques y comecocos también en la zona Juegos, una partida al día por juego (admin sin límite), frase del día y desbloqueo con su casilla del adviento | 1ee3837 |
| 2026-11-17 | Juegos con frase: comodín desde el 3º fallo (las palabras una a una y en orden, una vez por partida) en lugar de regalar palabras | a6071ac |
| 2026-11-17 | Juegos con frase: pista "caza palabras" (salen 0,6-0,4 s, con trampas) y cada partida tiene al azar comodín o caza | 8c4df97 |
| 2026-11-17 | Adviento: mini Arkanoid en el día 13 (pala, pelota, 42 bloques, 3 vidas; BriskaBird revolotea y suelta una palabra al darle; final con palabras que se esfuman y escritura de la frase como globos). Kit común `adv-juego.js` (sonido + escribir la frase). Briska asomando por el calendario y las casillas (`img/briska/*.png` listados por el servidor, bocadillos, ladridos) | 9850e62 |
| 2026-11-17 | Adviento: mini comecocos del súper en el día 18 (carrito por los pasillos, ticket/oferta/piña persiguiendo, cafés, control por deslizar; Briskanguro dando saltitos con música boing-boing suelta las palabras; final como Arkanoid). `S.boing` en el kit común | 51ea44b |
| 2026-11-17 | Comecocos: estética de laberinto arcade (fondo negro, paredes de neón azul, bolas grandes con la taza de café), solo 2 perseguidores (ticket y oferta, algo más rápidos) y Briskanguro un 23 % más pequeña | badb4db |
| 2026-11-17 | Comecocos: el carrito va siempre un 10% más rápido que los perseguidores | 82dcc29 |
| 2026-11-17 | Français: píldoras de francés divertidas (B2-C1) que escribe el agente los lunes, miércoles y viernes; Raquel responde, ♥ +1 al entregar y el agente corrige con cariño; Javi ve sus copias y puede encargar una a mano | 8d009b5 |
| 2026-11-17 | Juegos con frase: palabras en orden durante la partida (desordenadas al escribir) y botón de ayuda visible y bloqueado hasta el 3.er intento | 685b655 |
| 2026-11-17 | Criptofrase: cada casilla se rellena a mano, sin autocompletar las del mismo número | 5e4e233 |
| 2026-11-17 | Adviento día 24: el vale es por una serie (la navideña noruega), no por una película | 5bd282f |
| 2026-11-18 | Juego Línea del tiempo del arte: 5 obras a ordenar en el tiempo + autor, una partida por semana, presentado por BriskaBird pintora | bcbf2d1 |
| 2026-11-18 | Compra: importar la lista de Alexa (pegar o compartir hacia la app), con revisión previa de zona y cantidad | 0bf2f6a |
| 2026-11-18 | Juegos con frase: se quita el comodín de enseñar las palabras; solo queda la pista de cazarlas | cb06f05 |
| 2026-11-18 | Teaser del adviento: vídeo 1 s con «Something's cooking…», cada 3 días hasta el 1 de diciembre | 2721d76 |
| 2026-11-18 | Teaser del adviento: dura 2 s en vez de 1 | 4c321bc |
| 2026-11-18 | Teaser del adviento: cada 2 días en vez de 3 | 6ea41bd |
| 2026-11-18 | Arreglo: la pista de cazar palabras no se veía (una línea suelta del CSS del comodín anulaba sus estilos) | 2dc3d04 |
| 2026-11-18 | Línea del tiempo: álbum del museo con las obras jugadas (año, autor, texto breve de Wikipedia) | c7e33c5 |
| 2026-11-18 | Tal día como hoy: tres efemérides graciosas al día (esquema en portada, artículos al entrar), guardadas por mes y día | c7e33c5 |
| 2026-11-20 | Gastos: el mes siguiente muestra la previsión de fijos con la hipoteca ya descontada por la compra de más | 202f970 |
| 2026-11-21 | Tema Navidad desde el 21 de noviembre (antes el 25) | 12c0acf |
| 2026-11-21 | Navidad: Papá Noel que se asoma, guirnalda con bastones de caramelo y «Merry Christmas»; Bloques (Arkanoid) abierto en Juegos con tarjeta de estreno en la portada | 7171903 |
| 2026-11-21 | Juegos: Javi puede editar las frases del día (/Juegos/Frases); la de Bloques de hoy, la suya | e9c05eb |
| 2026-11-21 | Juegos: tras jugar la frase de Javi, partidas extra con frases sorpresa | 299773f |
| 2026-11-21 | Juegos: al acabar, las palabras se esfuman una cada 3 s (antes 0,91 s) en globos, comecocos y bloques | 3e27a93 |
| 2026-12-18 | Comecocos: perseguidores un 22 % más lentos al empezar (3,7→2,9) y suben menos al avanzar (0,19→0,12); el carrito sigue un 10 % por encima | — |
| 2026-12-19 | Arte: las imágenes de Luz del Norte, Impresionismo, Fantástico, Simbolismo y Nabis van en el repo (`Seed/arte-img`, reducidas a 4096 px, 68 MB) y el importador las coge si no están en App_Data/entrada/arte | — |
| 2026-12-22 | Portada de Raquel: aviso «Un caso solo para ti» con el primer murdoku con campo `solo` que aún no ha resuelto (ahora, el de Bournemouth) | — |
| 2026-11-21 | Efemérides: cada día, una cuarta de 1980 con la etiqueta «🎂 El año que naciste»; las ya guardadas sin ella se rehacen una vez al tocarles | 1d7086d |
| 2026-11-21 | Miranda: usuario propio con su frase del día (agente), Cifras fácil sin reloj, crucigrama infantil y frases de juegos para su edad | b98f9c5 |
| 2026-11-22 | Aroa (10 años, guerreras k-pop) con su versión como Miranda (perfiles en `Ninas.cs`, página `/Hola`) y juego de las tablas de multiplicar para todos | 35fc699 |
| 2026-11-22 | Elsa (12, deportista) y Marcos (13, que estudiar renta) como Miranda; todos los niños con acceso ilimitado a todos los juegos | dc196fe |
| 2026-11-22 | Naia (14/09/2012) con su versión como los demás niños; perfil genérico de adolescente | 8d2dbb1 |
| 2026-11-22 | Botón de cerrar sesión: «🚪 Salir» en la barra de los niños y «Cerrar sesión» al pie de cada página para Javi y Raquel | 3b912ad |
| 2026-11-25 | Juegos con Briska sin límite de partidas para todos; resolver la frase con fichas táctiles (con trampas) en vez de escribirla | 1be7a0c |
| 2026-11-25 | Raquel: escribir la frase otra vez (preferencia recordada), francés con traducción al castellano, Vocabulaire marca la elegida, «¿Me dices algo?» se guarda con aviso, Duelo con marcador por pareja | babbfb8 |
| 2026-11-29 | Historia con guasa: nueva línea del tiempo semanal con 6 momentos históricos (imagen de dominio público y texto gracioso), adivinar el año y ordenar | 28056f7 |
| 2026-11-29 | Historia con guasa: pregunta de curiosidad con 4 respuestas en vez de adivinar el año; el año solo se ve al colocarlo | 04ad820 |
| 2026-11-30 | Admin › Subir material: vídeos, audios y fotos desde el móvil a App_Data/entrada/movil, por trozos | 11a4aa4 |
| 2026-11-30 | Portada del calendario de adviento: regalo, vídeo de Javi con rótulos, pase de cuadros con su villancico y frase final (ficheros en App_Data/portada, fuera del repo) | 500eed5 |
| 2026-11-30 | Portada: también sale sola en la vista previa de Javi desde el 1 de diciembre (una vez por sesión) | 188d5ca |
| 2026-12-01 | Juego Secuencia navideña (memoria, 3×3 adornos, Briskanguro despista cada 3-5 niveles): en Juegos (récord en el móvil; Raquel desde el 5-dic) y en la casilla 5, cuyo vale se gana batiendo el récord 5 veces | 856482c |
| 2026-12-01 | Juego Bolas de Navidad (seguir con la vista las bolas que brillaron doradas; Papá Noel se asoma por un borde para despistar): en Juegos (Raquel desde el 13-dic) y en la casilla 13 en lugar del Arkanoid (superar el nivel 5 da la letra U) | 4f89328 |
| 2026-12-01 | Rasca con historia: «El caso de la estrella robada», 8 capítulos (3-30 dic) en Para ti con decisión, tarjeta de rasca (pista y mini-vales), cuaderno de sospechosos y acusación final que abre la carta de Javi (Admin › Misterio) | fb771cb |
| 2026-12-01 | Arkanoid: segunda pantalla con forma de árbol de Navidad (hojas, bolas de colores, tronco de 2 golpes y estrella de 3); al pasar de pantalla se recupera una vida y las palabras de BriskaBird se reparten entre las dos | db44944 |
| 2026-12-01 | Ping pong navideño para dos móviles (Juegos › Ping pong): SSE + POST, cada móvil decide sus golpes; efecto, bola de fuego, cacas de Briska cada 10 s que pringan la pala, emojis, frases, bola de partido, castigo sorteado e histórico por pareja | f95fc04 |
| 2026-12-01 | Code review de lo de hoy: vista previa del misterio sin orden para Javi, sala del ping pong que no se queda colgada, migraciones de los días 5 y 13 una sola vez, guardado del rasca y de los récords con reintentos, sin gancho de trampa en el Arkanoid | 8dd8fb2 |
| 2026-12-01 | Bloques: Aventura (las 3 pantallas seguidas, premios de BriskaBird 🦴🍪❤️), pantallas sueltas, pantalla 3 «El regalo de Briska» (plata de 2 golpes, oro irrompible) y Salón de la BriskaFama con dado (solo un 6 desbloquea Briska) | a47f845 |
| 2026-12-01 | Salón de la BriskaFama: 7 Briskas dibujadas (cachas, geko, filósofa, leona, astronauta, sirena, superheroína) con la cabeza de BriskaBird y cuerpos en SVG | 0d0038c |
| 2026-12-01 | Salón de la BriskaFama: 6 Briskas más (axolote, reno, unicornio, chef, pirata, bailarina); 13 en total | 9889ea3 |
| 2026-12-01 | Briskas rehechas como BriskaBird: sin cuello (cabeza apoyada en cuerpo redondo), sombreado, nada recortado y WebP sin pérdida a 460 px | 6d79c49 |
| 2026-12-01 | Hundir la flota para dos móviles (servidor árbitro, flota navideña, si tocas repites, olfato de Briska, frases, castigo e histórico); aviso de «sala ocupada» en flota y ping pong | f9fafbf |
| 2026-12-02 | Salón de la BriskaFama: BriskaBird y Briskanguro, fundadoras desbloqueadas para todos (borde dorado ⭐); el dado sigue con las 13 | f73f776 |
| 2026-12-02 | Récords de la casa (Juegos › Récords): podio, medallero, fichas con Briskas, duelos, juego a juego, curiosidades y noticias; récords en el servidor; dado de la BriskaFama una vez al día por juego (máx. una Briska nueva al día) | b3fe0d5 |
| 2026-12-02 | Calendario: 30 frases nuevas de Briska en el bocadillo (58 en total), con guiños a la familia y a los juegos nuevos | c076887 |
| 2026-12-02 | Bloques con frase: si al limpiar la pantalla 1 ya están todas las palabras cazadas, directo a escribir la frase (antes obligaba a jugar el árbol sin BriskaBird) | da29df2 |
| 2026-12-03 | Gastos como los ve una contable: bloque de costes (asistenta, hipoteca completa, compra) y bloque de pagos (Javi: asistenta, compra, transferencia; Raquel: la parte de hipoteca por la compra de más), cada uno con su total y ✓ si cuadran; Histórico en costes | 2e9a13f |
| 2026-12-03 | Gastos como contabilidad de empresa: Libro diario del mes (Debe/Haber, aportación acordada de 1.550 devengada el día 1) y Mayor de la 551 Cuenta corriente con Javi; la compra que sube o baja de 350 se acumula y se liquida a fin de año (la hipoteca deja de ajustarse); Histórico con balance anual | f9cc05c |
| 2026-12-03 | Gastos: la hipoteca de diciembre de 2026 vuelve a 900 (migración única al arrancar; salió con el descuento antiguo) | 8a561ab |
| 2026-12-03 | Gastos solo con la compra: fuera Veva, hipoteca y asientos; diferencia de cada mes frente a 350 al cerrarlo y acumulado del año («Javi lleva ±X €») en Gastos y en el Histórico | 2010310 |
| 2026-12-03 | Gastos: nota fija con los 1.200 € al mes de Javi (asistenta 300 + hipoteca 900, editables en Admin › Config), fuera del cálculo de la compra | 45f2abf |
| 2026-12-04 | Briska de bolsillo (Juegos): mascota virtual en una caseta con LCD de píxeles; huevo de 18-40 h, crece de bebé a adulta (perra guía, modelo, glotona o trasto), comer, jugar, bañar, cura, luz, educar; se gradúa a los 11 días con tirada del dado; Briskas de la casa | 0dd6b04 |
| 2026-12-05 | Acceso de invitados: PIN común (Admin › Config) + su nombre; solo Juegos con duelos y récords a su nombre, frases y crucigrama propios | 108e94d |
| 2026-12-05 | Invitados sin PIN (botón «Entrar como invitado», nombre único; el mismo móvil recupera el suyo) y flechas del teclado en ping pong, bloques, flota, secuencia y bolas | 433d159 |
| 2026-12-05 | La Gran Fiesta de Briska, fase 1: sala de 3-8 con anfitrión, gala exprés/normal, «¿Quién ha dicho qué?» (escribir, emparejar, desvelado con suspense), marcador, podio con premios y dado; Briska presentadora | da9276f |
| 2026-12-05 | La Gran Fiesta, fases 2-5: gala alterna ¿Quién ha dicho qué? (3 por gala), duelos por parejas con ruleta, efectos y apuestas (cifras, globos, secuencia, ¡Desenfunda!, ¿Dónde está Briska?), Disney (186 preguntas) y final «Todo o nada»; sección en Récords | 7e71e6c |
| 2026-12-05 | Fiesta: no dejaba escribir la respuesta (la capa de cuenta atrás de los duelos usaba la misma clase CSS que el contador de letras y tapaba la caja); «?» del emparejado y lista de la final bien maquetados | 57dcf34 |
| 2026-12-06 | La escalera de Briska: hasta 3 Briskas al día, cada una más difícil (6 · 6 y que Briska no se coma el dado · y que no llame el cartero), con su animación en el dado | e511fdc |
| 2026-12-06 | Récords: las noticias de «¡Briska nueva!» flotaban encima de todo (usaban la clase global `.briska` de la Briska que se asoma); ahora `rc-nueva` | b64f708 |
| 2026-12-06 | Duelos (ping pong, flota y cifras) con varias mesas: hasta 3 parejas a la vez, ver las otras mesas y cambiarse | 309d7d7 |
| 2026-12-06 | Duelo de Cifras: al acabar, quien lo clava enseña cómo (cada número recuerda sus operaciones; el servidor las valida) | 1135a42 |
| 2026-12-06 | Bripulgosa: juego de salto cargado por el pelo de Briska huyendo del champú (récord y dado) y Briska regalo de domingo para todos, con su dibujo | 678ca57 |
| 2026-12-06 | Bripulgosa: pantallas 2 «¡La aspiradora!» (salón, cojines trampolín, mantas, pelota, hueso chirriante, migas, bostezo, calcetín, pata de la mesa) y 3 «El paseo» (lomo que se mece, ramas, charco/sacudida, mano, collar, lengua de el perrazo del parque); selector con desbloqueo por récord, récord y dado por pantalla, motor refactorizado | f37c339 |
| 2026-12-06 | Repaso con dos agentes Fable: QA (500 en /Hola de Miranda, «undefined» en Bolsillo, fecha, plurales, solapes del marcador) y code review + visuales integrados (JSON vacío → 400, tarjetas en fila, subtítulos, contraste) | e7a78ce |
| 2026-12-06 | Murdokus para los niños: en Juegos, los casos del adviento que Raquel ya ha resuelto, con progreso propio de cada uno y dado al resolver (`/Juegos/Murdoku`) | fcba807 |
| 2026-12-06 | Cifras de los niños por edad: Aroa (10) objetivo 40-199; 11 años 100-399; 12, 100-599; 13, 150-799; 14, 200-999; siempre clavable y, de 12 en adelante, que no salga en menos de 3 pasos. Sin reloj | e5c8499 |
| 2026-12-06 | Murdokus «Casos de la casa»: 10 casos nuevos de la familia (`Seed/murdokus-casa.json`, 3 dificultades, 3-4 opciones) para todos menos invitados en `/Juegos/Murdoku/casa/{id}`, con progreso propio y dado; comprobador de unicidad por fuerza bruta en `tools/murdokus` | 530b89d |
| 2026-12-06 | Ping pong contra Briskabot (`/Juegos/PingPongBot`): diez rivales cada vez más rápidos y listos, mismo motor que el duelo (`pingpong.js`) con el bot en `pingpong-bot.js`; récord = rivales superados («pingpongbot» en Marcas), dado al vencer al 5.º | 96009bf |
| 2026-12-06 | Bripulgosa 2: un puf antes del sofa como escalón (el sofa pedía un salto de ≥77 % de carga y alguien no pasaba del primer obstáculo) | daebb8e |
| 2026-12-06 | Bripulgosa 3 más clara: mechones fuertes ahora **dorados** con ✋ que parpadea en el aviso del charco y «¡Bien agarrada!» al agarrarse; la mano ahora **aplasta de verdad** (plana ~1,6 s con estrellitas, sin poder saltar, y la espuma sigue) | f76a0e4 |
| 2026-12-06 | Briska rascándose el culo: cada 5 min (en punto, igual para toda la casa) cruza la pantalla del tamaño de BriskaBird, sentada, a empujoncitos, con patita meneándose, polvo, «¡ñic!» y una parada a mitad con frase (`js/briska-rasca.js`; cuerpo `img/briska/rasca-cuerpo.webp` + cabeza `cabeza.png`) | 91f6452 |
| 2026-12-06 | Briska rascándose: también sale durante las partidas (que moleste un poco), sin bloquear toques | f2e0205 |
| 2026-12-07 | Briska rascándose rehecha: dibujo estilo BriskaBird (taller, entrada `rasca`) que cruza por el medio de la pantalla cada 5 min a empujoncitos, sin extras; se quitan el recorte de la imagen externa y la cabeza suelta | 8608fee |
| 2026-12-07 | Briska rascándose, cuerpo bien dibujado: silueta y luces del cartoon de referencia en 4 tonos y trazo grueso (estilo BriskaBird) + cabeza habitual y rabo alargado; sustituye al cuerpo de SVG hecho a mano | c809ee6 |
| 2026-12-07 | Briska rascándose: la cabeza, más adelantada sobre el pecho (`rasca.html`, +80 en lugar de +28) | e94981c |
| 2026-12-07 | Briska rascándose definitiva: cabeza de perfil mirando al frente, salida aleatoria entre 2 y 8 min (guardada en el móvil), tránsito de ~8 s, ~180 px, sin frases: handicap de los juegos | 8eca90a |
| 2026-12-07 | Murdokus que se abren por usuario según los va resolviendo (casos de la casa fácil→difícil y calendario por día; los demás, «🔒 caso secreto»; Javi los tiene todos) y salen en Récords: murdokus resueltos por persona + «Detective de la casa» | c60d8f0 |
| 2026-12-07 | Repaso de los dibujos de Briska: las 15 del taller (premios + presentadora + bripulgosa) redibujadas con volumen, sombra y luz, miembros con codo, patas con dedos; criterios de calidad en decisiones; WebP más ligeros | 1777376 |
| 2026-12-07 | Invitados cerrados de momento (sin botón, sin altas, sesiones de invitado cerradas; reabrir = `InvitadosAbiertos = true`) y migración que borra al invitado Santi con todo lo suyo | 3f6240a |
| 2026-12-07 | Hundir la flota con escenarios: Navidad, «La bañera de Bripulgosa» y «Le Capitaine Croissant» (película de Naia): historia, flota propia, trucos (olfato bombardero, chorro, calculadora de Elsa, probarlo todo, cruasanes…), narrador y epílogos; servidor árbitro de todo (`FlotaEscenarios.cs`) | a51e4af |
| 2026-12-08 | Más dados para Raquel y todos: tirada por resolver el crucigrama, dado de constancia (3 juegos distintos al día) y ayuda adaptativa en los Bloques; y Bripulgosa 2: taburete más bajo + libros de escalón antes de la pata de la mesa | 1b969d2 |
| 2026-12-08 | Hundir la flota: los barcos se arrastran al colocarlos (con fantasma verde/rojo) y el tablero cambia de aspecto en cada escenario (bañera, mar de fromage) | 5a00ae1 |
| 2026-12-08 | Hundir la flota: los nombres de los barcos del escenario se ven al colocar (leyenda) y en la batalla (las dos flotas, con los hundidos tachados); arreglo del tema de mar que tapaba los barcos | c379c44 |
| 2026-12-08 | Juego nuevo: Problemas de ajedrez (3 niveles: mate en 1, 2 y 3; 3 problemas por nivel de Lichess CC0; tablero blanco y azul, motor con reglas completas en el navegador, pistas, récords y dado) | becb139 |
| 2026-12-08 | Ajedrez: se ve oscuro cuando el sistema está en oscuro (variables `--aj-*`) y cuarto nivel «Gana material» con 3 problemas (ensartada, horquilla, clavada) | 97e224f |
| 2026-12-08 | Invitados reabiertos con nombre «I-…» (y los antiguos renombrados); ideas apuntadas: puzzle con la Briska Socorrista y menú de Juegos compacto | 2b7fc19 |
| 2026-12-08 | La Ruta de Briska integrada (T0-T9, rama del agente) y menú de Juegos compacto con secciones y botón «Detalles» | bf6628e |
| 2026-12-08 | Fiesta: duelo de todos contra todos (normal: 2.º duelo; exprés: al azar), podio +300/+150/+50 | 6e0e09e |
| 2026-12-08 | Ruta de Briska: manual de instrucciones gracioso «dictado por Briska» (📖 en la cabecera y en la sala) | b3d581a |
| 2026-12-08 | Puzzle: el de la casa (126 piezas compartidas que se ganan jugando, máx. 5/día) y rápidos de 16/36/64 con récord; premio Briska Socorrista (Briskas especiales) | beb83d7 |
| 2026-12-09 | Murdokus «Casos de película y de cuento»: 10 casos 4×4 de nivel medio-difícil (Vengadores, Potter, Crepúsculo, Anillos, Piratas, Sherlock, Alicia, Caperucita, Ricitos, Cenicienta), escalera propia y comprobados con `tools/murdokus` | — |
| 2026-12-10 | «¿Tú qué harías?» en oscuro cuando el móvil está en oscuro (viñeta nocturna; colores fijos de `marrones.css` pasados a variables, incluidos velo y cartas) | — |
| 2026-12-13 | Arte: tour general Luz del Norte (3 paseos: hoguera de San Juan de Krøyer, Problema de Gallen-Kallela, Caballo al galope de Munch; 4 reseñas: Hammershøi, Keitele, Zorn, Hilma af Klint). Imágenes en `App_Data/entrada/arte/norte/` (Commons, dominio público) | — |
| 2026-12-13 | Arte: temas (tour general o autor) y calendario nuevo, capítulos los domingos y obras sueltas los miércoles; lo publicado queda fijado en su fecha; álbum por temas con las sueltas aparte; tema y tipo en Admin. Migración `TemasArte` (y la de SQLite) | — |
| 2026-12-13 | Arte: tour general Impresionismo (3 paseos: Impresión, sol naciente; El almuerzo de los remeros; La clase de danza; 4 reseñas: Morisot, Pissarro, Caillebotte y La urraca de Monet). Imágenes en `App_Data/entrada/arte/impresionismo/` (Commons, dominio público) | — |
| 2026-12-13 | Arte: tour general Lo fantástico (3 paseos: Los proverbios flamencos, Vertumno, La pesadilla; 4 reseñas: La nave de los locos, El bibliotecario y dos de Blake). Imágenes en `App_Data/entrada/arte/fantastico/` (Commons, dominio público) | — |
| 2026-12-13 | Arte: tour general Simbolismo y Art Nouveau (3 paseos: Zodíaco, Muerte y vida, La aparición; 4 reseñas: Böcklin, Redon, Stuck y Gismonda). Imágenes en `App_Data/entrada/arte/simbolismo/` (Commons, dominio público) | — |
| 2026-12-13 | Arte: tour general Postimpresionismo y nabis (3 paseos: La visión tras el sermón, El dormitorio, Los jugadores de cartas; 4 reseñas: Sérusier, Vuillard, Denis y Cézanne). Sin obra de Bonnard: murió en 1947 y en España tiene derechos hasta 2028. Imágenes en `App_Data/entrada/arte/nabis/` | — |
