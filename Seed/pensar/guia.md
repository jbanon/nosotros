# Marrones de casa — guía del arco completo

Escrito por el agente (Fable) el 2026-12-10 según `ENCARGO.md`. Es el mapa de las 8 temporadas: por qué este orden,
qué mecánica manda en cada una, cómo se enlazan las cartas y quién es cada disfrazado. Los textos están en
`t1.json` … `t8.json` y la revelación en `final.json`.

## La idea en una frase
Ocho preguntas gordas de la vida, contadas desde esta casa: primero las **herramientas** (cómo no dejarse engañar),
luego las preguntas sobre **lo que hay** (yo, el mundo), después las de **qué hacer** (libertad, bien, grupo) y al
final las de **qué merece la pena** (belleza, deseos, sentido). El jugador nunca lee «esto es filosofía»: lee a
Marcos buscando sus zapatillas.

## El arco, temporada a temporada

| # | Título | Pregunta de fondo | Disfrazado (quién es, solo aquí y en `final.json`) | Mecánica que manda |
|---|---|---|---|---|
| 1 | Que no te la cuelen 🕵️ | ¿Qué es pensar bien? | **El pesado de la plaza** → Sócrates | `pillar` de trampas + `grupo` (hay respuesta correcta) |
| 2 | ¿Sigo siendo yo? 🚲 | ¿Qué me hace ser yo si todo cambia? | **El del río** → Heráclito | `escala` (la bici pieza a pieza) + `rafaga` |
| 3 | ¿Y si nada es real? 💤 | ¿Qué sé de verdad y qué solo creo? | **El que dudaba hasta de su sombra** → Descartes | `rafaga` «¿lo sabes o lo crees?» + primer `dilema` suave |
| 4 | ¿Quién decide por ti? 🤖 | ¿Soy libre o me empujan? | **El del café** → Sartre | `escala` «¿cuánto has elegido tú?» + `dilema` con giro |
| 5 | ¿Tú qué harías? 💸 | ¿Qué está bien: intención, resultado o regla? | **La del tranvía** → Philippa Foot | `dilema` + `giro` a fondo (sin respuesta buena) |
| 6 | Las normas de casa 🧽 | ¿Para qué sirven las normas si parecen injustas? | **El de la venda** → John Rawls | `dilema` de reparto + `grupo` negociando + `escala` |
| 7 | ¿Eso es arte? 🍌 | ¿Arte es lo bonito o lo que te mueve? | **El de la caja de estropajos** → Arthur Danto | `rafaga` «¿es arte?» + `escala` «¿cuánto de arte?» |
| 8 | Lo que de verdad importa 🧸 | ¿Más cosas = más feliz? ¿Qué llena? | **El del jardín** → Epicuro | `escala` «¿cuánto más feliz?» + `dilema` + **grupo revancha** con cartas de todas las temporadas |

### Por qué este orden
1. **T1 da las herramientas**: cartas-trampa que se usan después en todos los grupos. Es la única temporada con
   respuestas correctas de verdad (una trampa es una trampa). Así el jugador gana confianza y vocabulario propio
   («eso es un golpe bajo», «eso es la pata de conejo») antes de que lleguen las preguntas sin respuesta.
2. **T2 y T3 son «¿qué hay?»**: primero el yo (más cercano, más gracioso: la bici, las fotos de pequeños, el cambio
   de cuerpo), luego el mundo (los sueños, las ilusiones, las pantallas). T3 cierra con «saber ≠ creer», que es el
   puente hacia T4–T6: ya sabemos que estar seguro no basta.
3. **T4, T5 y T6 son «¿qué hago?»**, de dentro hacia fuera: primero mi libertad (T4), luego lo que está bien cuando
   me toca a mí decidir (T5), luego las normas entre todos (T6). Es donde manda el `dilema` y donde el Liante tiene
   más jugo.
4. **T7 y T8 son «¿qué merece la pena?»**: belleza y arte (más ligera, muy de esta casa: guitarra, baile, k-pop,
   vídeos) y por último los deseos y el sentido. T8 recoge todo: el último grupo se contesta con cartas de las ocho
   temporadas y la narradora, Briska, cuenta por fin para qué se está preparando (será perra guía: se irá a ser los
   ojos de alguien). Ahí termina el juego y se abre `final.json`.

### Cómo crece la dificultad
- **T1**: pillar trampas (hay 4 y están), grupo con pista si fallas. Cero ambigüedad.
- **T2–T3**: las frases del `pillar` ya no son trampas, son «la frase que esconde la idea» (el aviso lo dice). Entran
  `escala` (no hay número correcto: el `por` final comenta la curva, no la respuesta) y `rafaga` con `depende`.
- **T4–T6**: `dilema` con `replica` que incomoda cualquier opción y `giro` que pone a prueba la coherencia («antes
  dijiste A; ahora que te toca a ti, ¿sigue siendo A?»). La app muestra qué eligió el resto de la familia.
- **T7–T8**: todo mezclado, más abierto y más personal. El grupo final de T8 («la revancha») es el único en el que la
  mano son cartas de otras temporadas: es la prueba de que las herramientas de T1 siguen sirviendo en T8.

## Estructura fija de cada marrón (para que la app lo pinte igual)
1. `narra` (Briska, caja amarilla) → 2. **`pillar`** siempre primero: es la escena de cómic y es donde se ganan las
   cartas del marrón (3–5, una por línea con `carta`) → 3. uno o dos pasos variables (`escala`, `rafaga`, `dilema`)
   → 4. `grupo` (en casi todos; el `ok` siempre es una carta de ese marrón, de uno anterior o `legal`) → 5. remate:
   Liante, papel y «Lía a los jueces».
- En T1 el `aviso` del pillar dice cuántas trampas hay («toca las frases que no cuelan»). Desde T2 dice cuántas
  frases «esconden algo gordo» (ya no son trampas; algunas son hallazgos).
- **Mano del grupo**: las cartas del marrón actual. Si un `ok` apunta a una carta de un marrón anterior (pasa en T6,
  T7 y en la revancha de T8), la app debe añadir esa carta a la mano (o enseñar el álbum). Todos los ids de carta son
  únicos en las ocho temporadas, así que vale con el id.
- `escala`: la app pide un número por cada frase de `pasos` y al final enseña `por` (comenta la curva, no corrige).
- `dilema`: tras elegir, se lee la `replica` de la opción; luego `giro` y se vuelve a elegir; luego lo que eligió la
  familia. Nunca hay opción marcada como correcta.

## Las cartas: cómo se enlazan entre temporadas
- **T1** da el mazo base de trampas (16 cartas). Son las que vuelven más veces como `ok` en grupos posteriores
  (p. ej. `yomas` de T6 se apoya en `nocuentan`; la revancha de T8 reutiliza `pata`, `golpe`, `rebano`, `bata`).
- **T2 ↔ T4**: `historia` (eres el cuento que te cuentas) vuelve en T4 como `camarero` (el que hace de sí mismo).
- **T3 ↔ T8**: la simulación de T3 pregunta «¿es real?»; la máquina de T8 pregunta «¿lo querrías aunque no lo fuera?».
  Las cartas `dalomismo` (T3) y `deverdad` (T8) son la misma puerta vista desde los dos lados.
- **T5 ↔ T6**: `todos` (¿y si todos hicieran lo mismo?) es la semilla de la `venda` (la norma que firmarías a ciegas).
- **T4 ↔ T8**: `ulises` (atarse al mástil) y `tuyo` (lo que depende de ti) son las dos caras de la misma libertad.
- Las fichas de temporada recogen 3–5 claves que coinciden con nombres de cartas, para que el álbum y la ficha se
  reconozcan.

## Los disfrazados: cómo se insinúan sin delatarse
Cada temporada tiene un «raro» del que la familia habla de pasada (nunca habla él: `q` solo admite a los de casa).
Las `pistas` del JSON se reparten así: una se cuela en el `pillar` o en una `acot` de algún marrón, otra en un mensaje
del grupo y el resto quedan para la galería de siluetas. Reglas que he seguido: ninguna pista dice nombre, país ni
siglo; ninguna es una cita literal famosa que se pueda buscar en diez segundos; todas son **cosas que haría** esa
persona en esta plaza, en este barrio.

| Apodo | Pistas (resumen) | Dónde se cuela |
|---|---|---|
| El pesado de la plaza | solo hace preguntas, dice que no sabe nada, lo echan de la plaza, pregunta «¿y por qué?» tres veces seguidas | T1: Aroa (m1), Javi en el grupo (m3), acot (m4) |
| El del río | nadie se baña dos veces en el mismo río, lo único que no cambia es que todo cambia, llora viendo el río | T2: Elsa (m1), Raquel (m2), acot (m4) |
| El que dudaba hasta de su sombra | se queda en la cama hasta mediodía pensando, hace listas de lo que es seguro y le salen cortísimas, le encantan las estufas | T3: Naia (m1), Marcos en el grupo (m4) |
| El del café | escribe en una cafetería mirando al camarero, dice que no elegir es elegir, rechazó un premio gordo | T4: Naia (m1), Javi (m3) |
| La del tranvía | siempre pregunta «¿y si fueras tú quien conduce?», dice que no es lo mismo hacer daño que dejar que pase | T5: Elsa (m2), Javi (m3) |
| El de la venda | reparte la tarta con los ojos vendados, pregunta «¿y al que peor le va, cómo le va con esto?» | T6: Aroa (m1), Marcos (m2) |
| El de la caja de estropajos | se quedó pasmado ante una caja de estropajos en un museo, pregunta «¿de qué va?» en vez de «¿es bonito?» | T7: Miranda (m1), Javi (m4) |
| El del jardín | con pan, agua y un amigo ya tiene banquete; su jardín tiene la puerta abierta a cualquiera | T8: Raquel (m1 y m4); se anticipa en T7 m2 (la lenteja) |

Por qué estos ocho y no otros: el temario pedía Sócrates, el barco de Teseo, caverna/Descartes, determinismo,
tranvía/utilitarismo/deber, contrato social, estética e Epicuro/estoicos. He elegido **una persona por temporada**
(la más contable desde casa) y he dejado al resto como «colados sin disfraz» que se revelan también en `final.json`:
Platón (la cueva, T3 m3), Locke (la memoria, T2 m2), Aristóteles (los hábitos, T4), Kant y Mill (los dos que discuten
dentro de T5), Hobbes (el fin de semana sin normas, T6 m2), Hume y Tolstói (gustos y contagio, T7 m2), Nozick y los
estoicos (T8). Heráclito en lugar del barco de Teseo porque el barco no es de nadie en concreto y el río sí. Danto
porque es el que mejor contesta a la pregunta del plátano. Philippa Foot en lugar de Kant o Mill porque inventó el
tranvía y porque conviene que no sean ocho hombres (duda abierta: ver final de este documento).

## Decisiones sobre el temario de partida
- Orden y preguntas de `LEEME.md` respetados. He afinado los ganchos: T2 arranca con la bici (como anunciaba el
  boceto) y termina con «el cuento que te cuentas»; T3 termina con «saber ≠ creer» para dar pie a T4–T6; T8 termina
  con Briska y su futuro de perra guía (sentido, no solo placer).
- T1 incluye las seis ideas del temario (piloto automático, suena bien ≠ es verdad, atacar a la persona, todo el mundo
  lo hace, coincidencia ≠ causa, ver solo lo que te da la razón) y los tres ganchos (el experto de redes, la excusa
  imbatible, el amuleto), repartidos en los 4 marrones. He añadido «el ancla» y «lo que sale en la tele» porque son
  los dos sesgos que más se ven en casa (rebajas y miedo a los aviones).
- En T5 el tranvía es **un carrito del súper cuesta abajo**; nadie es empujado a la vía: la variante «empujar» se
  hace con un maniquí de ropa y con Marcos agarrando a Elsa, para no meter muertes en la mesa. Mismo dilema, menos
  truculencia.
- La muerte aparece solo de refilón en T8 (Briska que algún día se irá; los abuelos de los que no se habla por
  nombre). Epicuro y la muerte quedan para `final.json`, en una frase.
- Nada de IA generativa como «tema» (palabra prohibida, por cierto): en T7 m3 aparece como «el programa que compone»
  y la pregunta es quién es el artista, no si la máquina es lista.

## Reparto
Protagonistas por marrón (quién la pifia / quién la clava): el conteo está hecho para que todos pifien y todos
acierten. Marcos la pifia en T1m1, T3m4, T4m3 y la clava en T5m2, T6m2, T8m3. Naia cae en T4m2 y T7m3 y brilla en
T2m4, T3m1. Elsa cae en T5m1 y T8m2 y brilla en T2m1, T6m1. Miranda cae en T1m2 y brilla en T4m1 y T7m1. Aroa es la
que remata con una frase sencilla que nadie esperaba (T1m1, T3m1, T7m1, T8m4). Javi y Raquel la pifian en T1m3,
T3m4, T4m3, T6m3 y T7m2 (a los niños les encantará). Briska narra siempre; Bripulgosa hace tres cameos (T2m3, T6m4,
T8m4).

## Lista de comprobación aplicada a cada temporada
Palabras prohibidas (grep en `Seed/pensar/valida.py`, que también comprueba JSON, `ok` y cartas; se puede borrar cuando se monte en la app: curso, clase, lección, estudiar, examen, profe, deberes, tema, aprender,
explicación, test, cuestionario, cole, instituto, nota, tarea, ejercicio…), nombres de filósofos y «filosofía» solo en
`final.json`, JSON válido, cada `ok` de grupo apunta a carta ya ganada o `legal`, ids de carta únicos, cada carta se
otorga en el `pillar` de su marrón, 3–5 cartas por marrón, 4 marrones por temporada.
