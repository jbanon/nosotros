# Ideas pendientes (Javier, 2026-12-08) — para cuando esté terminada «La Ruta de Briska»

## 1. Ajedrez entre dos (partidas con reloj)
- Partidas en directo entre dos personas de la casa, cada una en su móvil (patrón de Hundir la flota: servidor árbitro, SSE + POST, varias mesas, reconexión).
- Control de tiempo a elegir: 3 min, 5 min, 5+2 (incremento), 10 min; el reloj lo lleva el servidor (el móvil solo lo pinta). Tablas, abandono, ofrecer tablas, revancha.
- Reutilizar el motor de reglas y el tablero blanco y azul de `js/ajedrez.js` (problemas de ajedrez), sacándolo a un fichero común para no duplicarlo.
- Récords: victorias/tablas/derrotas por pareja (como los duelos) y una clasificación de la casa; dado al ganador.

## 2. Arcade de «las cacas de Briska» (diseño propio, NO un clon)
- Javier lo propuso como «clon de Mario's Cement Factory» con Briska cagando y Raquel recorriendo los ascensores para liberar las cacas. **No se puede hacer un clon** de un juego existente (ni su disposición de pantalla, ni sus reglas, ni su aspecto, aunque se cambien los personajes). Se hará un **arcade original** del mismo estilo sencillo de pantalla única, pocas posiciones y dos botones (ligero y fácil de jugar), con reglas y disposición nuestras.
- Idea de partida: la casa en corte (3-4 plantas) con ascensores/plataformas que suben y bajan a su ritmo; Briska va dejando cacas en distintos sitios; Raquel las recoge con su bolsita y las lleva al cubo antes de que alguien las pise (Berto, las niñas, las visitas). Se acelera con los puntos; vidas = «pisotones».
- Personaje de Raquel: dibujo propio estilo cartoon a partir de cómo es (Javier pasó dos imágenes de referencia, que NO se guardan en el repo): pelo castaño largo y liso con raya al lado, cara alegre de sonrisa amplia con los ojos que se achinan al reír. Mismo trazo que BriskaBird.
