# «¡Elsa, detrás!» y el Salón de la Fama (Javier, 2026-12-14)

**SECRETO hasta que Javier lo abra.** Es su regalo a Elsa en el amigo invisible, el **viernes 18 de diciembre**. Jugarán
los siete juntos en el salón, cada uno con su móvil. Se publica antes, cerrado, con un botón para abrirlo.
- Cerrado: solo lo ve y lo juega Javi. Ni tarjeta en Juegos, ni Récords, ni noticias, ni pestaña de cuescos, ni URL, ni
  nombre o ficheros delatores cargados en páginas de otros. Raquel tampoco.
- Plazos: versión jugable el **miércoles 16 por la noche**, para que Javier la pruebe; la buena, el **jueves 17 a las 20:00**.

## Encargo A (Nosotros-Opus): el juego
Elsa en el centro con una escoba; los demás, alrededor. Todos contra ella. Objetivo: que se rían a carcajadas.

**Los que atacan, un solo botón**
- Dedo puesto: aprieta. La cara (su caricatura) se hincha, se pone roja y tiembla, y suena un retortijón.
- Cuanto más aguanta, más puntos y más se le nota. Si se pasa, se le escapa hacia él: se queda verde y fuera unos segundos.
- Soltar: cuesco. La nube tarda en llegar a Elsa. Deslizar fuera y soltar: amago, cara de inocente y silbidito.
- Pedo sincronizado: dos que sueltan casi a la vez desde lados opuestos, triple.

**Elsa**
- Se mueve arrastrando y toca a alguien para darle un escobazo. Desde el centro llega justa a todos; arrimada a uno, llega
  de sobra a ese y no a los de enfrente. Es la regla clave del juego (idea de Javier): que se note y se entienda sola.
- Escobazo acertado: sale volando, se estampa contra la pantalla de todos, resbala y vuelve a los pocos segundos.
- Escobazo a un amago o al aire: la escoba se le atasca un segundo. Ahí van todos.
- Aguanta con una pinza en la nariz (su vida). Aciertos seguidos: **lentejada**, responde a todos a la vez.
- Es su regalo: es la reina. Que gane algo más de la mitad de las partidas, con 3 y con 6 rivales.

**Partida**: 3 rondas de 60 s, de 2 a 7 jugadores; si faltan, los pone la máquina (también a Elsa, para que Javi pruebe
solo). Al final, podio con títulos tontos y repetición a cámara lenta del mejor escobazo. Siempre es Elsa la del centro;
después de la primera partida, ella puede ceder la escoba a quien quiera.

**Regalo**: la primera vez que entra Elsa, paquete que se abre, de parte de su amigo invisible, sin decir quién es. Texto
corto, editable por Javier en el panel del botón.

**Cuescos, el corazón del juego**
- Catálogo de 24 como mínimo, muy distintos entre sí, con nombre y frase: la tuba, el globo, la moto que no arranca, el
  traidor (silencioso), la puerta vieja, el de la abuela…
- Grabaciones de internet **solo CC0 o dominio público** (Freesound filtrando CC0, Wikimedia Commons, BigSoundBank…), con
  fuente y licencia anotadas en un fichero del repo. Nada de «gratis» sin licencia clara. Recortadas, mismo volumen, mono,
  formato que suene en iPhone. Completar con sintetizados; que no canten al lado de los reales.
- **Suena en el móvil de quien se lo tira**: en el salón, el oído delata. El retortijón, también ahí, flojito.
- Aviso antes de empezar: volumen alto y el iPhone sin silenciar. Prueba de sonido en la sala de espera (tirarse uno).
- Cada uno elige el suyo antes de jugar, entre los que tiene. Empieza con 3 y desbloquea fácil: jugar, acertar, el
  sincronizado, aguantar al límite, hacer un amago que pique… 1-3 por partida. Elsa **confisca** el de quien se lleva un
  escobazo. Con unas cuantas partidas se completa la colección.

**Técnica**: servidor autoritario y en tiempo real, como los duelos y la Ruta. Los tiempos tienen que aguantar 100-150 ms
de retardo sin que Elsa se sienta estafada. Reconexión si se bloquea un móvil. Sin migraciones: Config.
Tira del dado del día por partida terminada y récord «cuescos colados» / «escobazos», solo con el juego abierto.

## Encargo B (Nosotros-Sonnet): Salón de la Fama completo
El Salón de la BriskaFama pasa a ser el **Salón de la Fama**: una sala por colección, de cada uno y visitable por los demás.
- **Briskas** (como ahora, 18).
- **Marrones**: las cartas conseguidas. Respetar lo que allí sea privado: nada de respuestas, papeles ni charlas.
- **Puzzles**: los terminados, el de la casa y el retrato de El Borrón (solo para quien tenga acceso a El Borrón).
- **Cuescos**: los desbloqueados, se tocan y suenan. **Invisible hasta que Javier abra el juego**.
- **Tiradores** de Caos familiar y **Briskas de bolsillo** criadas, si encajan sin recargar.
- Lo que falta, en silueta con una pista de cómo se consigue. Recuento por sala y total. Vistoso: vitrinas, luz, peanas.
- Entrada desde Juegos y desde Récords; el enlace actual al salón sigue funcionando. Invitados: no ven nada privado.
- Cada colección se lee de donde ya está guardada; no se duplica.

## Contrato entre A y B
`Services/Cuescos.cs`, lo crea **A** y lo sube lo primero, aunque el juego no esté:
`Todos` (Id, Nombre, Frase, Pista, Audio), `Task<HashSet<string>> De(int usuario)`, `Task<bool> Desbloquear(int, string)`,
`Task<bool> Abierto()` y `bool/Task Puede(ClaimsPrincipal)`. Los audios se sirven solo a quien `Puede`.
B hace la sala con eso y no toca nada más del juego.
