# La Ruta de Briska — juego de mesa online para la familia (borrador de diseño)

> Pedido de Javier (2026-12-08): «un juego nuestro, de la familia de los de recursos y construir, con guiños a nuestra historia, muy cuidado».
> **Es un diseño original.** No es una copia de ningún juego existente: nombre, tablero, fichas, cartas, textos y dibujos son propios.
> Prohibido: usar el nombre ni la terminología de juegos de mesa conocidos, el tablero de losetas hexagonales, las piezas y cartas de otros juegos o copiar sus reglas tal cual.

## 1. La idea
Briska se ha escapado por el barrio llevándose algo que le faltaba a cada uno de la casa (un guante, un jamón, un collar…). Cada jugador es alguien de la familia que sale a buscarlo por **el mapa del barrio**: un tablero ilustrado de **20 lugares** unidos por sendas (la cocina, el sofá, el baño de Bripulgosa, el jardín, el garaje del coche con olor, el cole, el pabellón, la pista de nieve, la panadería de los croissants, el veterinario…).
Se juntan recursos, se abren sendas, se plantan campamentos y se cumplen **misiones** que son historias de la casa. Gana quien primero llega a **10 puntos**.

Para 2 a 4 jugadores (cada uno en su móvil u ordenador, como Hundir la flota y la Fiesta). Partida de **20-30 minutos**.

## 2. Recursos (5)
🍖 Croquetas · 🦴 Huesos · 🧶 Lana · 🪵 Palos · 🎾 Pelotas.
Cada lugar produce **un** recurso y lleva un **número del 1 al 6** (cara del dado). Hay 20 lugares: 4 de cada recurso; los números se reparten (3-4 lugares por número, nunca dos lugares vecinos con el mismo número) para que sea justo; el agente comprobará el reparto con la simulación.

## 3. El turno
1. **Tirada**: el jugador activo tira **el dado del barrio** (d6) y **el dado de Briska** (cara 🐾 ×1, 👃 ×2, 😴 ×3).
   - Todos los lugares con ese número **producen** 1 recurso para cada campamento propio en ese lugar (2 si es una casa).
   - **👃 Olfato**: el jugador activo mira en secreto la carta superior del mazo de misiones (y puede dejarla debajo o quedársela como siguiente).
   - **🐾 Briska se escapa**: quien tiró la mueve a otro lugar (no puede quedarse donde estaba). Ese lugar **no produce mientras ella esté** y Briska se come 1 recurso al azar de quien tenga campamento ahí (que no sea quien la movió).
   - **😴** no pasa nada: Briska duerme.
2. **Hacer cosas** (en el orden que quiera, cuantas pueda pagar): comerciar, construir, completar misiones.
3. **Pasar turno**.

## 4. Construir
| Qué | Coste | Efecto |
|---|---|---|
| **Senda** entre dos lugares vecinos | 🪵 + 🎾 | Une tu red. Las sendas son tuyas (una por camino). |
| **Campamento** en un lugar | 🍖 + 🦴 + 🧶 | Solo en un lugar conectado a tu red por tus sendas (los dos primeros se plantan gratis al empezar). Un campamento por lugar. Vale 1 punto. Produce 1. |
| **Casa** (mejora de un campamento) | 🍖🍖 + 🦴🦴 + 🎾 | Vale 2 puntos (en lugar del 1 del campamento). Produce 2. |
Máximo: 5 campamentos, 3 casas, 12 sendas por jugador (se acaban las fichas).

## 5. Comerciar
- **Con otros jugadores**, solo durante tu turno: ofreces «doy X, quiero Y» a uno o a todos; pueden aceptar, rechazar o contraofertar. Sin límite de intercambios.
- **Con Briska (banco)**: 3 recursos iguales por 1 cualquiera; **2 por 1** en los lugares de comercio (la panadería para 🍖, la tienda de bricolaje para 🪵, la tienda de lanas para 🧶, el veterinario para 🦴, la tienda de deportes para 🎾) si tienes campamento allí.

## 6. Misiones (la parte con alma)
- Hay un mazo de **14 misiones** (historias de la casa). Cada jugador empieza con **2 abiertas** y siempre tiene 2 (al completar una roba otra).
- Una misión pide **estar en un lugar concreto** (tener campamento ahí o una senda propia que llegue) y **pagar un coste** (3 o 4 recursos concretos). Al completarla: **3 puntos** + se enseña la historia en pantalla y da un pequeño **premio** (un recurso, una senda gratis, etc.) + una insignia («Recuerdo») que sale en el final.
- No hay dos misiones iguales abiertas a la vez entre los jugadores (se roban del mazo común).
- Ejemplos (el agente los pulirá y completará hasta 14, **con humor de familia, nadie queda en ridículo, y consistentes con los casos de la casa de Murdokus y los escenarios de Hundir la flota**):
  1. **El guante de la nieve** (Marcos y el viaje): en la pista de nieve, 🧶🧶🪵.
  2. **La película inventada** (Naia): en el cole, 🎾🎾🍖 («Continuará…»).
  3. **La máquina de cifras** (Elsa): en la biblioteca, 🦴🦴🎾.
  4. **El ensayo secreto** (Aroa): en el baño, 🧶🎾🦴.
  5. **La partida 1000**: en el salón, 🍖🦴🧶🪵.
  6. **El olor del coche**: en el garaje, 🍖🍖🎾 (las croquetas de ayer).
  7. **El jamón que encogió**: en la cocina, 🍖🪵🧶.
  8. **El collar cambiado**: en el veterinario, 🦴🦴🧶.
  9. **La respuesta anónima**, **Bripulgosa y el champú**, **Berto el baboso**, **El gol del pabellón**, **El croissant fantasma**, **La caseta de las cacas**…
- (Los textos pueden mencionar a Javi, Raquel, Miranda, Aroa, Elsa, Marcos, Naia, Briska, Berto y Bripulgosa. Nada de nombres de colegios ni datos que no estén en los casos de la casa.)

## 7. Personajes (cada jugador elige uno; nadie repite)
Cada uno tiene un **poder pasivo pequeño** ligado a su historia. Equilibrarlo con la simulación (ningún personaje puede ganar claramente más):
- **Elsa — Máquina de cifras**: comercia con Briska a 2×1 (en vez de 3×1).
- **Marcos — Probarlo todo**: cada vez que produce tres recursos distintos en una misma tirada, roba uno extra.
- **Naia — Película inventada**: una vez por partida puede cambiar el dado del barrio en ±1 («giro de guion»).
- **Miranda — Intrépida**: una vez por partida abre una senda gratis.
- **Aroa — Nuevas amigas**: cuando comercia con otro jugador, recibe 1 recurso extra (máximo una vez por turno).
- **Raquel — El corazón de la casa**: cuando Briska la elige para comerse un recurso, no se come nada.
- **Javi — El que pone las croquetas**: cada vez que sale 😴 en el dado de Briska, produce 1 🍖 gratis.
(Si hay menos de 7 jugadores, el resto no se usan. Invitados: cerrados, no hay.)

## 8. Final
Gana quien llegue primero a **10 puntos** en su turno (campamentos 1, casas 2, misiones 3). Se muestra el podio con las **insignias de Recuerdo** de cada uno, la historia de la partida (una línea por hecho importante) y el histórico de victorias por pareja/grupo. Ganar una partida da la **tirada del día** del dado de la BriskaFama (como los duelos).

## 9. Tono y arte
- Humor blanco y de familia; narrador ocasional (como en la bañera y el Capitaine Croissant de la flota). Frases cortas.
- Arte **propio** en SVG/CSS (estilo BriskaBird: trazo grueso, colores alegres): el mapa del barrio ilustrado (lugares reconocibles pero sencillos), las fichas (huellas de Briska para los campamentos, caseta para las casas), los dados, los iconos de recursos. Se pueden reutilizar los dibujos de Briska ya hechos de `wwwroot/img/briska`. Nada de imágenes externas con copyright; modo claro y oscuro.
- Ligero: nada de librerías pesadas, sin imágenes grandes; móvil primero.

## 10. Arquitectura (reutilizar lo que ya hay)
- Igual que **Hundir la flota** y la **Fiesta**: servicio singleton en memoria (`Services/Ruta.cs`) que es el **árbitro** (valida todo, nadie ve las manos de los demás), con varias mesas a la vez (hasta 3), canal **SSE** de bajada (`?handler=Canal`) y **POST** de subida (`?handler=Enviar`), reconexión que conserva el sitio y estado completo (`estado`) por jugador más eventos para animar. Mirar `Services/Flota.cs`, `Pages/Juegos/Flota.cshtml(.cs)`, `wwwroot/js/flota.js` y `Services/Fiesta*.cs`.
- Motor de reglas separado y puro (`Services/RutaMotor.cs`): estado, acciones, validación, RNG con semilla → permite **simular** miles de partidas con bots.
- Página `/Juegos/Ruta` (`Pages/Juegos/Ruta.cshtml(.cs)` + `wwwroot/js/ruta.js` + CSS en `app.css` con prefijo `ru-`; **cuidado con colisiones de clases globales**: revisar con grep).
- Datos del mapa, lugares, números, misiones, frases y premios en `Seed/ruta.json`.
- Histórico por grupo en `Config["ruta:{ids ordenados}"]` y dado vía `Marcas.DadoDuelo`-like (añadir a `RetosDuelo`/duelos o a su propio reto; ver `Marcas.cs`). Récords: apuntar partidas ganadas.
- Tarjeta en `Pages/Juegos/Index.cshtml`.

## 11. Tareas (en este orden; un commit por tarea; probar cada una)
- **T0 Diseño cerrado**: completar este documento (mapa de 20 lugares con coordenadas, vecindad y números balanceados; costes finales; las 14 misiones con texto y premio; eventos de Briska; textos del narrador) y generar `Seed/ruta.json`. Criterio: el grafo es conexo, todo lugar tiene 2-5 vecinos, ningún vecino repite número, cada recurso aparece 4 veces.
- **T1 Motor de reglas** (`RutaMotor.cs`) + **simulador** (`tools/ruta/` con un bot aleatorio-con-sentido y uno «goloso»): 2000 partidas por tamaño de mesa. Informar: duración media en turnos, % de victorias por asiento y por personaje, puntos medios, casos de bloqueo (partidas sin fin), uso de misiones y de comercio. **Ajustar costes, números y poderes** hasta: duración 20-30 turnos por jugador, ningún asiento/personaje por encima del 35 % (en mesas de 3) y cero bloqueos. Documentar los números.
- **T2 Servidor de partida** (`Ruta.cs`): mesas, sala (elegir personaje, listo), turnos con reloj de seguridad (si alguien se queda 90 s sin mover en su turno, pasa solo), reconexión, abandono (la partida sigue sin él o se anula si queda uno), vista por jugador sin información oculta, eventos. Probar con un script Python de jugadores (usar las cookies guardadas en el scratchpad, **no leer appsettings.Local.json**).
- **T3 Pantalla y cliente** (`Ruta.cshtml`, `ruta.js`): sala/elección de personaje, mapa SVG, mano de recursos, barra de acciones (senda/campamento/casa/misión/comercio/pasar), dados con animación, indicador de turno, resumen de lo ocurrido; táctil y ratón/teclado; claro/oscuro; probado a 360 px de ancho.
- **T4 Comercio**: ofertas, aceptar/rechazar/contraofertar, comercio con Briska y lugares 2×1; que sea cómodo en el móvil.
- **T5 Misiones y narrativa**: tarjetas de misión, ventana de historia al completarla, insignias de Recuerdo, narrador y eventos de Briska con frases.
- **T6 Arte y sonido**: ilustración del mapa y fichas propias (SVG), animaciones ligeras, sonidos con WebAudio (con mudo), vibración; cuidar el detalle.
- **T7 Final y récords**: podio, historia de la partida, histórico por grupo, dado al ganador, tarjeta en Juegos.
- **T8 QA real**: partidas completas de 3 y 4 jugadores con bots de navegador táctil (ver `$S/fiestabot` en el scratchpad como ejemplo; si no sirve, bots por HTTP), recarga a mitad de partida, abandono y reconexión; revisar visualmente claro y oscuro; arreglar lo que salga.
- **T9 Documentación**: `.arq/decisiones.md` (reglas finales y por qué), `.arq/tareas.md`, `tools/ruta/LEEME.md` (cómo simular).

## 12. Reglas de trabajo para quien lo construya
- Español, humor de casa y cuidado: «muy cuidado» quiere decir que se prueba mucho y se pule el detalle. Si algo no queda bien, se rehace.
- Nunca tocar producción ni hacer ssh; no leer ni copiar `appsettings.Local.json`; no imprimir PIN ni secretos; sin fotos personales; sin invitados.
- Commits en una rama propia, en castellano, con `git -c user.name="Javier Banon" -c user.email="javierbanon@gmail.com"`, y al final del mensaje `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>` y `Claude-Session: https://claude.ai/code/session_01NByAkD6t8GbBHgn9aDBWLo`. **Sin push** y sin tocar `main`.
- Actualizar `.arq/decisiones.md` y `.arq/tareas.md` al terminar cada tarea (sin hash de commit en tareas: lo pondrá quien integre).

---

## 13. Diseño cerrado (T0, 2026-12-08) — lo que manda es `Seed/ruta.json`
Javier dio el visto bueno al diseño con dos requisitos que mandan sobre lo de arriba: **duración cercana a media hora en minutos reales** (3 jugadores ≈ 28-32 min, 4 ≤ 38, 2 ≤ 22, p90 de 3 jugadores < 40 min; se mide con un modelo de tiempo en el simulador: 5 s tirada + 25 s decisión por turno, +40 s si hay ronda de comercio, +20 s si se completa una misión) y **app ligera** (sin librerías, ruta.js < 45 KB, CSS añadido < 15 KB, sin imágenes raster, SSE con estado completo solo al conectar y luego eventos/deltas, un único temporizador por mesa, nada de base de datos durante la partida, pintar solo lo que cambia).

### Mapa (20 lugares, 42 sendas; generado y comprobado con `mapa.py`: grafo conexo, 2-5 vecinos por lugar, 4 lugares por recurso, ningún vecino repite número, cada recurso sale con 4 números distintos y las 5 tiendas tienen números distintos)
| Lugar | Recurso | Nº | | Lugar | Recurso | Nº |
|---|---|---|---|---|---|---|
| La pista de nieve ⛷️ | 🧶 | 3 | | El jardín 🌳 | 🪵 | 4 |
| El cole 🏫 | 🎾 | 6 | | La caseta de Briska 🐾 | 🦴 | 1 |
| El pabellón 🏀 | 🎾 | 2 | | El coche con olor 🚗 | 🍖 | 1 |
| Tienda de deportes 👟 (2×1 🎾) | 🎾 | 1 | | Tienda de bricolaje 🔨 (2×1 🪵) | 🪵 | 5 |
| Panadería de los croissants 🥐 (2×1 🍖) | 🍖 | 2 | | La carnicería 🥩 | 🦴 | 2 |
| Tienda de lanas 🧶 (2×1 🧶) | 🧶 | 6 | | El veterinario 🩺 (2×1 🦴) | 🦴 | 3 |
| El balcón 🪴 | 🪵 | 3 | | El pipicán del parque 🐕 | 🦴 | 4 |
| La cocina 🍳 | 🍖 | 5 | | La fuente del parque ⛲ | 🎾 | 5 |
| El sofá del salón 🛋️ | 🧶 | 1 | | La arboleda del parque 🌲 | 🪵 | 6 |
| El baño de Bripulgosa 🛁 | 🧶 | 2 | | La despensa 🥫 | 🍖 | 4 |
Coordenadas (viewBox 360×420, vertical para el móvil) y vecindad en el JSON. La casa está en el centro-izquierda (balcón, cocina, sofá, baño, despensa, jardín, coche), las tiendas alrededor, el parque a la derecha (arboleda, fuente, pipicán, caseta, veterinario) y la pista de nieve en la esquina.

### Misiones (14; dos en el sofá, ninguna en las tiendas salvo la panadería)
guante (nieve), pelicula (panadería), cifras (cole), ensayo (balcón), olor (coche), jamon (cocina), pipican (pipicán), champu (baño), seises (despensa), pelota (pabellón), fuente (fuente), cacas (jardín), mil (sofá), anonima (sofá). Coste 3-4 recursos (total por recurso: 🧶10 🦴10 🍖8 🪵8 🎾7). Premios: `recurso` (uno concreto), `senda` (la siguiente senda gratis), `olfato` (puedes cambiar una misión), `briska` (Briska se va a dormir: deja de bloquear). Textos sacados de los casos de la casa y de los escenarios de la flota; las «nuevas» (la pelota del pabellón, la reunión del pipicán) son cosas de Briska, no de personas. **Sin Berto** (Javier, 2026-12-08: no existe; lo de arriba lo menciona por error).

### Reglas afinadas respecto a los puntos 3-7
- **Colocación inicial**: en orden de serpiente (1-2-3-3-2-1) cada uno elige un lugar libre para su campamento; dos campamentos cada uno, y se empieza con los recursos de esos dos lugares.
- **Dado 👃 Olfato**: en vez de mirar en secreto la carta superior (no hay información oculta que valga la pena), el jugador activo puede **cambiar una de sus misiones** por otra del mazo durante ese turno. Más simple y sin pantalla bloqueante.
- **Dado 🐾 Briska**: el que tira debe llevarla a otro lugar (acción obligatoria antes de pasar; el mapa resalta los lugares). Ahí no se produce; se come 1 recurso al azar de un jugador con campamento allí (si hay varios, al azar entre ellos; nunca quien la movió; Raquel nunca). Al empezar, Briska duerme (en ningún lugar).
- **Sendas**: una por camino, propias. Se abre si uno de sus extremos ya está en tu red (campamento tuyo o senda tuya). Pueden pasar por lugares con campamento ajeno (así se puede «llegar» a la pista de nieve aunque alguien acampe allí). El campamento exige una senda tuya que llegue y que el lugar esté libre.
- **Misión**: estar (campamento o senda propia que llegue) y pagar. Al completar: puntos + premio + insignia + historia en pantalla; se roba otra del mazo si quedan.
- **Comercio**: con jugadores solo en tu turno (oferta a uno o a todos, 30 s para contestar, contraoferta posible); con Briska 3×1 (2×1 en la tienda donde acampes; Elsa 2×1 siempre).
- **Marcos**: «cada vez que produce tres recursos distintos en una tirada» casi nunca ocurre con un d6; pasa a «cuando recibe un recurso que no tenía, recibe uno más».
- **Reloj**: 60 s por turno sin mover → pasa solo (un único temporizador por mesa).
- Los números concretos (meta 8-10, costes, premios, poderes) se cierran con la simulación de T1 **midiendo minutos**, no turnos; se documentan en decisiones.md.
