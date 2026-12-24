# Briskabola: cómo se hace una pantalla y cómo se comprueba

El juego (ids «bumpy», `/Juegos/Briskabola`) sigue las reglas del Bumpy de 1989 con piezas nuestras añadidas.
- `Seed/bumpy/mundo-N.json`: las pantallas. **Es lo único que hay que tocar para diseñar.** Se sirven solo con sesión.
- `wwwroot/js/bumpy/motor.js`: reglas y física, sin navegador. `dibujo.js`, `juego.js` y `editor.js`: lo demás.
- Editor visual, solo Javi: `/Juegos/Briskabola?editor=1` (pinta, prueba, comprueba y copia el JSON).

## Comprobar (node, sin navegador)
```bash
node tools/bumpy/comprobar.js                  # todos los mundos (minuto y medio)
node tools/bumpy/comprobar.js 1-5 --mapa       # una pantalla, con la solución sobre el plano
node tools/bumpy/comprobar.js /ruta/mia.json   # un mundo o una pantalla suelta, de donde sea
node tools/bumpy/comprobar.js 2 --escribe      # y pone el número de «botes» bueno en el fichero
node tools/bumpy/pruebas.js                    # las reglas del motor, una a una
```
Juega con el motor de verdad. Dice si está bien escrita, si se puede pasar, en cuántos botes, qué piezas usa la solución y
qué parte de las situaciones es «sin vuelta atrás» (0 % = perdona todo; 90 % = un error y a empezar). Sale con código 1 si algo
falla. Con `≤`, el número de botes es de una solución buena, quizá no la mejor. Lee la solución así: `→ ←` bote de lado, `·`
bote en el sitio, `↑` supersalto hasta el techo, `↑→` supersalto girando en la primera fila, `↑3→` girando tres filas más arriba.

## El JSON
```json
{ "mundo": 2, "nombre": "…", "tema": "casa", "pantallas": [
  { "id": "2-1", "nombre": "…", "botes": 0, "pista": "una frase, sale al empezar",
    "suelo":  ["=..2..", "…"],
    "barras": ["1.....", "…"],
    "cosas":  ["B..h..", "…"],
    "salida": [5, 0], "lleva": { "llaves": 1 } } ] }
```
- `suelo`, `barras` y `cosas` son tres mapas **del mismo tamaño**, una cadena por fila, de arriba abajo; `.` = nada.
- **6×6 es una pantalla.** Más grande (hasta donde quieras, a lo ancho, a lo alto o las dos cosas) y la cámara sigue a Briska;
  en pausa se ve entero. Los ids van seguidos (`2-1`, `2-2`…). `botes`, con `--escribe`.
- `salida`: `[columna, fila]` desde 0. Puede estar en el aire: basta con pasar por esa casilla con todo recogido.
- `lleva` (opcional): `llaves`, `martillos` y `gotas` con las que empieza. En el original se arrastran de una pantalla a otra;
  aquí cada pantalla se juega suelta.
- `origen` (opcional): de dónde sale la disposición, si no es nuestra.
- Reservados para más adelante, se admiten y hoy no hacen nada: `enemigos`, `jefe`, `modo`, `tiempo`, `bonus`.
- Un mundo nuevo es `mundo-N.json` más su línea `bumpyN` en `Services/Marcas.cs`.

**suelo** (está en la parte de abajo de su casilla)

| | | | |
|---|---|---|---|
| `=` | tabla | `#` | ladrillos: ocupan la casilla entera. Con martillo, dos supersaltos desde abajo. Encima se bota, sin supersalto |
| `3` `2` `1` | galleta: botes que aguanta | `P` | pegajosa: frena hasta que eliges lado; con SALTO pulsado, no |
| `D` `I` | rampa a la derecha / izquierda: obliga, sin supersalto | `T` | cojín: siempre supersalto (nuestro) |
| `F` | fuego: mata; con una gota se apaga y queda tabla (el bote siguiente es normal) | `<` `>` | cinta: empuja una casilla; pulsando en contra, te quedas (nuestra) |
| `^` | pinchos: matan por arriba y por abajo | `*` | hielo: sigues en la dirección que traías (nuestro) |
| `a` `b` `c` | gateras, por parejas (nuestras) | | |

**barras** (a la **derecha** de su casilla; la última columna, siempre `.`): `1` `2` `3` cabezazos con llave para abrirla (una
llave cada uno, y rebotas: se pasa al siguiente); `X` no se abre nunca.

**cosas**: `B` inicio (uno, sobre suelo seguro). Hay que recoger todo esto: `h` hueso, `c` calcetín, `g` galleta, `p` pelota,
`z` zapatilla, `s` salchicha. Opcionales: `k` llave, `m` martillo, `w` gota, `v` un corazón más.

## Física, en casillas
- Un bote normal no sube de fila. De lado mueve **exactamente una casilla**; si allí no hay suelo, cae hasta el primero que haya
  debajo, recogiendo lo que pille. Si no hay ninguno, muere. En la caída no se gira.
- El **supersalto** sube por su columna **hasta el techo o el primer suelo** que haya encima (todos son macizos). Mientras sube, un
  giro a la altura de cualquier fila lo lleva a la casilla de al lado **de esa fila**, y de ahí cae. Si llega arriba sin
  girar, baja por donde subió. Así que a la tabla que tienes justo encima no se sube nunca: se llega desde la columna de al lado.
- Una barra o un ladrillo en esa fila corta el paso (rebota y cae por su columna). Las barras solo cortan **su** fila.
- Tiempos: bote normal 0,53 s; el supersalto sube una fila cada 0,28 s, y ese es el margen para acertar con el giro.
- Tres corazones. Al perder uno, la pantalla vuelve a estar como al principio, salvo lo ya recogido (nunca se vuelve imposible).

## Consejos
- Que cada pantalla estrene una sola cosa, y que la solución la use (`usa:` lo dice).
- Las primeras de un mundo, por debajo del 30 % sin vuelta atrás. Un suelo sin función confunde: quítalo o dale una.
- Un nivel grande con muchas herramientas multiplica las situaciones; si sale «no he encontrado solución», quita alguna.
