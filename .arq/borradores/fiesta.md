# La Gran Fiesta de Briska — plan (borrador, 2026-12-05)

Juego para 3-8 personas, cada uno en su móvil, en la misma sala. Formato de concurso de la tele presentado
por Briska: ~20 min, varias pruebas que se van alternando, ruleta sorpresa entre pruebas y podio final.
Diseño original (nada copiado de ningún concurso o juego). Ligero: memoria + SSE, como Flota y Ping pong.

## La gala (partida normal ≈ 20 min; «exprés» ≈ 10 min)

| # | Prueba | Quién | Duración |
|---|---|---|---|
| 1 | ¿Quién ha dicho qué? (2 preguntas) | todos | 5 min |
| 2 | 🎡 Ruleta → Duelo relámpago por parejas | 2 a 2 | 2 min |
| 3 | Disney: 4 opciones (6 preguntas) | todos | 3 min |
| 4 | 🎡 Ruleta → Duelo relámpago (otras parejas) | 2 a 2 | 2 min |
| 5 | ¿Quién ha dicho qué? (2 preguntas) | todos | 5 min |
| 6 | Gran final: «Todo o nada» Disney (cada uno apuesta puntos) | todos | 2 min |
| — | Podio, premios y tirada del dado de la BriskaFama al ganador | | |

### 1. ¿Quién ha dicho qué?
- Sale una pregunta para todos: «Si fueras un postre, ¿cuál serías?», «Lo peor que te puede pasar en una
  excursión», «¿Qué haría Briska con un millón de euros?».
- Cada uno escribe su respuesta (60 s, máx. 60 letras). Se ven las respuestas mezcladas y sin nombre.
- Emparejar: cada uno arrastra (o toca) una cara a cada respuesta; la suya no le sale.
- Desvelado con suspense, respuesta a respuesta: «¡Esta la escribió… Aroa!».
- Puntos: +100 por cada acierto; +50 al autor por cada uno que no le pilló (premia ser imprevisible);
  «¡Te conozco!» +100 si aciertas todas.

### 2. Duelos relámpago por parejas
- Parejas al azar, sin repetir pareja en la misma gala si se puede. Si sois impares, uno espera.
- **El que espera no se aburre: apuesta.** Elige quién gana cada duelo: +150 si acierta.
- Los dos juegan **el mismo reto a la vez** (misma semilla en los dos móviles) y el servidor compara:
  nada de sincronizar en directo, así va bien con mala cobertura.
- Ganador +200, empate +100 cada uno.
- La ruleta elige el duelo (sorpresa):
  - 🔢 **Cifras relámpago**: mismos 6 números y objetivo, 45 s; gana quien queda más cerca (empate: el más rápido).
  - 🎈 **Globos relámpago**: 30 s, la misma lluvia de globos; corazones suman, globos negros restan.
  - 🎄 **Secuencia a muerte**: la misma secuencia creciendo; llega más lejos quien gana.
  - 🤠 **¡Desenfunda!**: la pantalla se pone verde en un momento al azar, toca antes que el otro; si tocas antes de tiempo, pierdes la ronda. Al mejor de 3.
  - 🐾 **¿Dónde está Briska?**: una Briska escondida entre mucho «ruido» de Navidad; quien la encuentra antes.

### 3. Disney: 4 opciones
- Pregunta + 4 respuestas de colores; 15 s. Puntos por acertar, más cuanto antes (100-200).
- Temas variados: películas, canciones, personajes, cuál salió antes, «¿quién dice esta frase?».
- **Final «Todo o nada»**: antes de la última pregunta cada uno apuesta de 0 a la mitad de sus puntos.

### 🎡 Ruleta sorpresa (entre pruebas)
Gira en todos los móviles a la vez y decide el duelo; a veces, además, un efecto:
«Puntos dobles en la siguiente», «Briska roba 100 al líder y se los da al último», «Ronda exprés (tiempos a la mitad)».

## Cómo funciona por dentro
- `Services/Fiesta.cs` (singleton, una sala en memoria): jugadores, fase, reloj, puntuaciones. El servidor manda:
  temporizadores de cada fase, parejas, semillas, corrección. SSE con la vista de cada uno + POST `Enviar`
  (mismo patrón que `Flota.cs`). Si alguien se cae, vuelve a entrar y sigue con sus puntos.
- El primero que entra es el **anfitrión**: elige duración y pulsa «¡Empezar la fiesta!». Pueden entrar invitados.
- `Pages/Juegos/Fiesta.cshtml(.cs)` + `wwwroot/js/fiesta.js` (lobby, pruebas, podio) y un fichero por duelo
  (`fiesta-cifras.js`, …), que reciben la semilla y devuelven la puntuación.
- Preguntas en `Seed/fiesta-quien.json` (~120) y `Seed/fiesta-disney.json` (~150, comprobadas una a una).
  Admin › Fiesta para añadir preguntas de la casa (fase 6).
- Al acabar: `Marcas.Actividad` de todos, récord «Fiestas ganadas» en Récords, tirada del dado al ganador.

## Tareas por fases (cada fase se puede jugar ya)

**Fase 1 — Núcleo + ¿Quién ha dicho qué?**
- [x] `Fiesta.cs`: sala, entrar/salir/reconectar, anfitrión, máquina de fases con reloj del servidor, puntos.
- [x] Página y canal SSE; tarjeta en Juegos («Para 3 a 8»); permisos (también invitados).
- [x] Lobby: caras de los que están, elegir duración, empezar.
- [x] Prueba «¿Quién ha dicho qué?»: escribir, emparejar, desvelado con suspense, puntos.
- [x] Marcador entre pruebas y podio final (con confeti y sonido).
- [x] 120 preguntas de «¿Quién ha dicho qué?» aptas para 10-14 años y adultos.

**Fase 2 — Disney 4 opciones**
- [ ] Banco de 150 preguntas comprobadas; sin repetir entre galas (historial en Config).
- [ ] Prueba con reloj, puntos por rapidez, «¿quién acertó?» tras cada pregunta.
- [ ] Final «Todo o nada» con apuesta.

**Fase 3 — Duelos por parejas**
- [ ] Emparejar (sin repetir, impar espera) y apuesta del que espera.
- [ ] Marco común de duelo: semilla, cuenta atrás, envío de puntuación, comparación y desvelado.
- [ ] Primer duelo: Cifras relámpago.
- [ ] Ruleta sorpresa (animación) que elige el duelo.

**Fase 4 — Más duelos**
- [ ] Globos relámpago · Secuencia a muerte · ¡Desenfunda! · ¿Dónde está Briska?

**Fase 5 — Sorpresas y remate**
- [ ] Efectos de la ruleta (dobles, robo, exprés).
- [ ] Récords: «Fiestas ganadas», noticias en Récords, dado de la BriskaFama al ganador.
- [ ] Flechas e Intro en el ordenador, sonido, vibración.

**Fase 6 — Opcional**
- [ ] Modo tele: un móvil/tablet/portátil como pantalla grande (preguntas, ruleta y podio en grande).
- [ ] Admin › Fiesta: preguntas propias de la casa.
