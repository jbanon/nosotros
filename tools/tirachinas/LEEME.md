# Tirachinas (Caos familiar): niveles, validador y bot

El juego está en `wwwroot/js/tirachinas/`:
- `fisica.js`: física con Planck, sin DOM. Contiene los materiales, el daño, los prefabricados, los poderes, `simular` y `validar`.
- `motor.js`: cámara, entrada, bucle, puntos, partículas y sonido.
- `tema-elsa.js`: fondo de noche, dibujo de materiales y rivales, tiradores y frases.
- `niveles/elsa-N.json`: una pantalla por fichero.

La página (`Pages/Juegos/Pelotazo` + `js/pelotazo.js`) solo hace de pegamento.

## Escribir una pantalla a partir de un boceto
Todo va en **metros**, con el suelo en **y = 0**. Cada pieza se apoya **por el centro de su base**, así que para poner
una cosa encima de otra se suman alturas. Medidas de referencia:
- el lanzador está en x ≈ 3,8;
- Elsa mide 2,45 m;
- el balón tiene 0,32 m de radio;
- con tiro a tope se llega a unos 50 m.

```json
{
  "id": "pelotazo2", "nombre": "…", "ancho": [-2.5, 51],
  "lanzador": { "x": 3.8, "y": 2.3, "tiron": 1.75, "vmax": 23 },
  "monton": { "x": 1.25, "paso": -0.72 },
  "proyectiles": ["futbol", "basket", "voley", "futbol"],
  "estrellas": [60000, 80000],
  "jefes": ["javi", "raquel"],
  "textos": { "rotulo": "Que no quede nadie en pie" },
  "suelo": [[30, 0, 12, 1.2]],
  "prefabs": [
    { "tipo": "torre", "x": 37, "y": 1.2, "pisos": 3, "ancho": 3, "alto": [2.2, 2, 1.6], "pilar": ["madera", "cristal"],
      "viga": "madera", "rivales": ["marcos", null, "naia"], "tejado": true, "arriba": "javi" }
  ],
  "piezas": [["ladrillo", 41, 1.2, 0.5, 0.9], ["madera", 44, 0, 0.26, 3, 10]],
  "rivales": [["miranda", 45, 0]]
}
```

- `suelo`: plataformas fijas, como escalones, salientes o tarimas: `[x centro, y base, ancho, alto]`. Con un quinto
  número, `ancho de arriba`, es un **montículo en trapecio** (tierra con césped). Con un sexto, `"roca"`, se
  pinta como roca (saliente para el lanzador o pilar); para una caja de roca, el quinto va a `null`.
- `lanzador.base`: si el tirador está sobre una tarima, su altura (la tarima va aparte, en `suelo`). Súmala también a
  `lanzador.y`. El montón de balones va a `monton.y` (0 = en el suelo).
- `piezas`: `[material, x, y base, ancho, alto, ángulo°?, forma?]`. Los materiales son `madera`, `cristal`, `carton`, `ladrillo`,
  `piedra` (losas pesadas), `petardos` y `zapatilla` (ver `MATERIALES` en `fisica.js`). `forma`: `tri` (triángulo con
  la punta arriba, para tejados en A), `rampa` (sube hacia la derecha), `rampaI` (hacia la izquierda) y `hueco` (cuadro
  hueco con paredes del 20 % del lado menor). Sin forma, rectángulo.
- **Objetos de propina** (`zapatilla`, la de Elsa): no cuentan para ganar; al romperlos dan puntos (3.000) y «¡Propina!».
- `globos`: `[x, y, cuerda?, color?]`. `(x, y)` es el punto de arriba de la pieza o rival que sujeta; el globo queda
  `cuerda` metros más arriba (1,4 por defecto), atado con una cuerda (RopeJoint), y empuja para mantener su altura:
  aguanta lo que sujeta y algo más de lo que le caiga encima. Se pincha con casi nada (también con lo que le cae) y
  entonces cae lo que sostenía. Si lo que sujeta se rompe, se va volando y explota más arriba. Las piezas colgadas no dan
  aviso de «flotar».
- **Caja de petardos** (`petardos`): frágil. Al romperse explota con confeti y da a todo lo que tiene a menos de 3 m un
  empujón hacia fuera que baja con la distancia y hace el mismo daño que un golpe de ese tamaño. Las cajas encadenan.
- `rivales`: `[quien, x, y donde se apoya, "jefe" | "peque"?]`. Los jefes (o los de `jefes`) son más grandes y aguantan
  el doble; los `peque`, más pequeños (r 0,32 m) y más frágiles.
  El tirador activo nunca sale de rival: si está en el nivel, ocupa su sitio Elsa.
- Prefabricados, con `(x, y)` = centro de la base:
  - `torre`: pisos, ancho, alto (número o lista por piso), pilar y viga (material o lista), `centro` (pilar del medio),
    `estrecha` (factor por piso), rivales por piso, tejado, `arriba`;
  - `tejado`: en A;
  - `puente`: luz, alto, `debajo`, `encima`;
  - `caja`: un rival dentro de una caseta;
  - `pila`: n bloques iguales y `arriba`.

## Probar
```bash
tools/tirachinas/probar.py wwwroot/js/tirachinas/niveles/elsa-1.json          # validar + bot (unos 2 min)
tools/tirachinas/probar.py nivel.json --solo-validar                           # al momento
tools/tirachinas/probar.py nivel.json --tiros "74,1;63,1"                      # juega esos tiros (ángulo°, fuerza 0-1)
```
Corre con la física real dentro de chrome-headless-shell (el de playwright, o `CHROME=/ruta`); no hace falta node.

- **Validador**: avisa de piezas que se solapan (más de 2 cm), de las que parecen flotar y de lo que se rompe o se
  mueve más de 15 cm al dejar el nivel quieto 6 s. Si sale un error, la pantalla no vale.
- **Bot voraz**: en cada tiro prueba una rejilla de ángulos y fuerzas, primero gruesa y luego fina, y se queda con el
  que más puntúa. Es un jugador perfecto. Sirve para comprobar que un solo tiro no gana y para fijar las 3★.
- **Jugador normal**: elige cada tiro en una rejilla gruesa y falla ± `--ruido` grados (3 por defecto) y ± ruido/40 de
  fuerza. Da cuántas gana de `--semillas` (12) partidas, con cuántos tiros de media y con qué estrellas.
- El bot **no usa los poderes** de los tiradores, que facilitan el juego.

## Cifras (2026-12-11)
Pantalla 1, «Torres de medianoche», con 6 balones y 2★ = 60.000, 3★ = 80.000:
- el voraz gana en 2 tiros (74° y 63°, a tope) con 88.000 puntos (3★);
- el mejor tiro solo no gana: deja a Javi en pie;
- el normal (±3°) gana 8 de 12, con 5,5 tiros de media y 55.000 puntos: 5 con 1★ y 3 con 2★.

Con 5 balones ganaba 4 de 12, demasiado duro para una primera pantalla.

Pantalla 2, «El fuerte de los petardos» (2026-12-12), con 5 balones y 2★ = 48.000, 3★ = 58.000:
- el voraz gana en 2 tiros (28° y 70°) con 60.500 puntos (3★);
- el mejor tiro solo no gana: Marcos, en la caseta de piedra detrás del montículo, pide un segundo tiro en parábola;
- el normal (±3°) gana 6 de 12, con 2,8 tiros de media.

Lo que se aprendió al equilibrarla: con los tres rivales juntos en el fuerte, un tiro bien puesto lo tiraba todo
(las losas de piedra aplastan a los de abajo y los petardos encadenan). La caseta aparte lo arregló. Con 4 balones ganaba
4 de 12.

Pantalla 3, «La torre de cristal» (2026-12-12), con 4 balones y 2★ = 46.000, 3★ = 55.000:
- el voraz gana en 2 tiros (26° y 62°) con 56.400 puntos (3★);
- el mejor tiro solo no gana: Aroa, en una tabla colgada de dos globos detrás del montículo, pide una parábola alta;
- el normal (±3°) gana 9-11 de 12, con 2,2-2,4 tiros de media.

Con Aroa colgada encima de la torre lateral, un tiro a la caja de petardos lo tiraba todo (el cristal es muy frágil y
los trozos pinchan los globos). Las cifras de las pantallas con petardos cambian algo de una pasada a otra: la explosión
gira las piezas al azar.

Pantalla 4, «Torres en el aire» (2026-12-12), con 6 balones y 2★ = 50.000, 3★ = 62.000:
- el lanzador está en un saliente de roca (`lanzador.base` 3); hay tres torres unidas por tablones (uno en voladizo con
  contrapeso de piedra), un pilar de roca, cuadros huecos de cristal y 7 globos (Miranda, Aroa, la caja de Marcos y unos
  petardos, colgados);
- el voraz gana en 3 tiros (24°, 45° para Javi, detrás de la torre del medio, y 14°) con 74.300 puntos (3★);
- el mejor tiro solo deja 2;
- el normal (±3°, 20 partidas) gana 12, con 5,2 tiros de media. Javi y Naia son los que más aguantan (`quedanAlPerder`).

El bot normal dice ahora quién queda en pie cuando pierde (`quedanAlPerder`).

Pantallas 5-7 (2026-12-28). Cifras del bot (±3°, 12 partidas, sin poderes):
- 5 «La muralla vieja» (piedra; 6 balones, 50.000/62.000): voraz 3 tiros, normal 7 de 12.
- 6 «La traca de fin de año» (petardos en dos cadenas; 6 balones, 52.000/64.000): voraz 2 tiros, normal 6 de 12.
- 7 «Tres balones y a dormir» (3 balones, 30.000/38.000): un tiro no basta, voraz 2, normal 4 de 12. Con `jefes: []` salía
  ganable de un tiro: Javi de jefe es lo que obliga a pensar el segundo.
  Puntos del voraz: 69.100, 83.800 y 41.700. En la 7 las 3★ piden ganar en 2 tiros (el balón que sobra son 10.000); ganando
  con los tres salen unos 31.000, que son 2★.
