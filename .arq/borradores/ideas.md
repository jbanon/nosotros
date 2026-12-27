# Ideas pendientes (Javier, 2026-12-08) — para cuando esté terminada «La Ruta de Briska»

## 1. Ajedrez entre dos (partidas con reloj) — HECHO: «Ajedrez con reloj» (ver decisiones)
- Partidas en directo entre dos personas de la casa, cada una en su móvil (patrón de Hundir la flota: servidor árbitro, SSE + POST, varias mesas, reconexión).
- Control de tiempo a elegir: 3 min, 5 min, 5+2 (incremento), 10 min; el reloj lo lleva el servidor (el móvil solo lo pinta). Tablas, abandono, ofrecer tablas, revancha.
- Reutilizar el motor de reglas y el tablero blanco y azul de `js/ajedrez.js` (problemas de ajedrez), sacándolo a un fichero común para no duplicarlo.
- Récords: victorias/tablas/derrotas por pareja (como los duelos) y una clasificación de la casa; dado al ganador.

## 2. Arcade de «las cacas de Briska» (diseño propio, NO un clon) — HECHO: «Cacas al cubo» (rehecho el 2026-12-27 con otro criterio: manda decisiones.md)
- Javier lo propuso como «clon de Mario's Cement Factory» con Briska cagando y Raquel recorriendo los ascensores para liberar las cacas. **No se puede hacer un clon** de un juego existente (ni su disposición de pantalla, ni sus reglas, ni su aspecto, aunque se cambien los personajes). Se hará un **arcade original** del mismo estilo sencillo de pantalla única, pocas posiciones y dos botones (ligero y fácil de jugar), con reglas y disposición nuestras.
- Idea de partida: la casa en corte (3-4 plantas) con ascensores/plataformas que suben y bajan a su ritmo; Briska va dejando cacas en distintos sitios; Raquel las recoge con su bolsita y las lleva al cubo antes de que alguien las pise (las niñas, las visitas). Se acelera con los puntos; vidas = «pisotones».
- Personaje de Raquel: dibujo propio estilo cartoon a partir de cómo es (Javier pasó dos imágenes de referencia, que NO se guardan en el repo): pelo castaño largo y liso con raya al lado, cara alegre de sonrisa amplia con los ojos que se achinan al reír. Mismo trazo que BriskaBird.

## 3. Puzzle (Javier, 2026-12-08) — premio: **Briska Socorrista** — HECHO (ver decisiones)
- Javier pasó dos dibujos de **Briska socorrista** (cabeza de Briska, cuerpo cachas con bañador rojo, flotador rojo y zapatillas rojas; una tumbada en la hierba con dos cachorritos y un hueso, otra de pie con el pulgar arriba). Copias de trabajo en el scratchpad (`puzzle/`); **decidir con Javier si van al repo** (son dibujos suyos, no fotos) o fuera, en `App_Data`.
- Quien termina el puzzle gana esa Briska (nueva en el Salón de la BriskaFama).
- Propuesta (a confirmar):
  1. **El puzzle de la casa** (cooperativo, para días): uno grande (100-150 piezas) con la Briska socorrista tumbada; todos lo hacen juntos y el progreso se guarda en el servidor. **Las piezas se ganan jugando** (por ejemplo, 3 piezas por cada tirada de dado del día o por cada juego distinto al que juegas): las colocas tú, donde quieras. Cuando se acaba, la Briska Socorrista es para todos los que han puesto piezas. Se juega cómodo en ordenador/tablet, y en el móvil con zoom.
  2. **Puzzles rápidos** individuales de 16, 36 o 64 piezas (64 solo en pantalla grande), con récord de tiempo; en el móvil, la bandeja de piezas abajo y el tablero con zoom.
- Técnica: una sola imagen WebP; las piezas se cortan en el navegador con `clip-path`/canvas (formas propias de pieza), sin librerías; las piezas «se pegan» cerca de su sitio; estado del cooperativo en el servidor (qué pieza está puesta y quién la puso).

## 4. Menú de Juegos más compacto (Javier, 2026-12-08) — HECHO (ver decisiones)
- Hay tantos juegos que en el móvil hay mucho scroll. Rehacer `Pages/Juegos/Index.cshtml` **manteniendo el estilo** pero compacto: pestañas o secciones plegables (Hoy / Solo / Contra alguien / En familia / Pensar) y una rejilla de 3 columnas con icono, nombre corto y su aviso («¡te espera!», «nuevo», ✓ hoy). Hacerlo **cuando se integre La Ruta de Briska** (que añade su tarjeta) para no pisarse.
