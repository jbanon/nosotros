# «Atrapa el maquillaje», idea de Elsa y Miranda (Javier, 2026-12-30)

Elsa y Miranda escribieron el planteamiento (un prompt de un `index.html` suelto). Javier no lo ha visto: «Hazlo a tu
criterio. Muy trabajado y divertido». Ellas harán dibujos que llegarán más tarde. Encargo: **Nosotros-Sonnet**; revisa
**Nosotros-Fable**.

## Decisiones de Arq (sobre su planteamiento)
- **Juego de la app**, no un fichero suelto: `/Juegos/Maquillaje`, tarjeta en Juegos, abierto ya, **fuera del viaje de
  Briska** (no va en `MundoBriska`). Récords y Salón como los demás (`Marcas.Apuntar`).
- **Tiradas** (Javier, 2026-12-30): Elsa y Miranda, 4 al día; los demás, 2.
- **Euros** (Javier, 2026-12-30): el neceser enseña lo que equivalen, 10 puntos = 1 € (Javier, 2027-01-01; antes 5). Solo se enseña; nada en Gastos.
- (Antes: sin euros.) Los «Puntos Compactos» son puntos de la app. Si algún día
  Javier quiere canjearlos, decide él.
- **Ruleta sin apuesta**: cada tirada da siempre premio, 5 a 25 puntos, nunca cero ni pérdida. Máximo **2 tiradas al día
  por persona**, guardadas **en el servidor** (Config por usuario, día de Madrid). Nada de `localStorage` para la economía;
  la configuración de objetos sí puede ir en `localStorage`.
- Protagonista: **Briska** (labrador negra) maquilladora: delantal rosa y dorado, cinturón con brochas, brocha en la oreja.
  Sin emojis. Caras: normal, contenta, triste.
- **Créditos**: «Idea y dibujos: Elsa y Miranda», en la pantalla del juego y en CREDITOS.

## Lo que se respeta tal cual
- Cae lo bueno (+1) y lo malo (−1, mínimo 0). Sin tiempo.
- Normal / Difícil (por defecto Difícil): acelera con la puntuación y los objetos se balancean.
- Buenos: pintalabios, polvos compactos, brocha, máscara, paleta, perfume. Malos: zapato, brócoli, calcetín, llaves, taza.
- Pestaña **Objetos**: activar o desactivar cada uno, siempre al menos uno bueno y uno malo. Leyenda BUENAS / MALAS
  encima del lienzo con los activos.
- Meta: **15 puntos** en la partida y salta la ruleta (si quedan tiradas; si no, aviso y se sigue jugando).
- Pestaña **Mi neceser**: puntos acumulados, partidas ganadas, historial de premios (vaciable el historial, no los puntos).
- Controles: arrastrar o tocar, ratón, flechas y A/D. Canvas 2D, sin `ctx.roundRect`, bucle con `try/catch`.

## Sprites
- `SPRITES` centralizado en `wwwroot/img/maquillaje/`; si falta la imagen, dibujo vectorial propio en canvas con halo
  verde (buenas) o rojo (malas). Al llegar los dibujos de las niñas se cambian sin tocar la lógica.
- Briska: `briska_normal.png`, `briska_contenta.png`, `briska_triste.png`, 256×256. Objetos: 128×128. PNG transparente.

## Que sea muy divertido (criterio de Arq; Sonnet puede proponer más)
- Briska reacciona: salta y menea la cola al acertar, cara de asco con el brócoli, se le pega el calcetín a la oreja un
  segundo, la taza la mancha. Con cada bueno se va maquillando ella (colorete, labios, sombra) y al final sale guapísima.
- Rachas: cada 5 buenos seguidos, «¡Combo!» con brillos; objeto dorado raro que vale +3.
- Ayudas que caen de vez en cuando: **espejo** (unos segundos de imán para lo bueno), **secador** (sopla lo malo hacia
  fuera), **lazo** (escudo para un fallo).
- Partículas de purpurina, polvos que estallan, sonidos cortos como en los otros juegos; vibración suave si el móvil la
  tiene.
- Fondo: un tocador con espejo de bombillas que se van encendiendo según te acercas a 15.
- Ruleta grande, con tic-tac, frenada suave y confeti. Al guardar, Briska enseña el neceser lleno.
- Móvil primero (390 px), modo oscuro, se ve entero sin scroll, botones del final siempre visibles.
