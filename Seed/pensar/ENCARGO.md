# Encargo: escribir «Marrones de casa» entero

Lo escribe un agente con Fable, sin prisa y muy pensado (Javier, 2026-12-10). Javi y Raquel lo recorren entero
y proponen mejoras; después se monta en la app (`/Juegos`, apartado propio, grande y al principio).

## Qué es
Filosofía para los 5 hermanos (10–14 años) **sin que lo parezca nunca**. Problemas del día a día de esta familia,
como acertijos y situaciones graciosas. Solo al final se revela: «Pensando en el día a día… has aprendido filosofía».
Cada uno juega solo y a su ritmo; quien quiera pensar más, discute con **el Liante** 🥸 (un agente que le lleva la
contraria al vuelo). Lee `boceto.html` (marrón 1 de la temporada 1): es el tono y la forma de referencia.

## Reglas de oro
- **Prohibido** cualquier rastro escolar o de curso: curso, clase, lección, estudiar, examen, profe, deberes, tema,
  aprender, explicación, test, cuestionario… ni siquiera dentro de las situaciones. Nada de «hoy vamos a ver».
- La palabra «filosofía» y los nombres de filósofos **solo** en `final.json`. Antes, cada temporada tiene un
  **disfrazado** (apodo misterioso: «El pesado de la plaza», «El de la cueva»…).
- Textos **graciosos, locuaces y muy cuidados**. Castellano de España. Sin moralina, sin sermones, sin cursilería.
  Que piensen ellos: las situaciones no se cierran con la respuesta «buena» cuando no la hay (dilemas).
- Para Aroa (10) tiene que entenderse; para Naia (14) no puede parecer infantil.
- Ideas filosóficas **de verdad** y bien elegidas (no trivialidades), pero contadas desde la vida de casa.

## La familia (no inventar a nadie más con nombre; «el entrenador», «una amiga» sin nombre vale)
- **Javi** y **Raquel**: los padres (se conocieron chateando; cada verano una semana los dos en el norte —Irlanda
  del Norte, Gales…—; sueñan con una casita en el campo).
- **Naia** (14): guitarra y canta, vive «en la parra», humor irónico. **Marcos** (14): basket, videojuegos, un poco
  sobradillo. **Elsa** (12): corre como un gamo, deportista e inteligente. **Miranda** (11): la graciosa, baile,
  maquillaje, YouTube (ojo: es una niña, nada de presentarla como mayor). **Aroa** (10): achuchable, peluches,
  baile, las guerreras del k-pop.
- **Briska**: labrador negro, futura perra guía; es la narradora (cajas amarillas). **Bripulgosa**: una pulga que vive
  en el pelo de Briska (cameo opcional).
- Reparto justo: que todos protagonicen y que **nadie quede siempre de tonto**; los padres también la pifian (a los
  niños les encanta pillarlos). Sin burlas de físico.

## Estructura
8 temporadas (temario en `LEEME.md`), **4 marrones** cada una. Puedes reordenar o afinar los temas si mejora el
conjunto (explícalo en `guia.md`). Cada marrón dura 5–10 minutos.

Cada marrón es una lista de **pasos**, de estos tipos (son los que la app sabrá pintar):
- `pillar`: escena de cómic (líneas de diálogo y acotaciones); algunas líneas llevan una `carta`: el jugador las toca
  y gana la carta. Sirve para trampas, pero también para «la frase que esconde la idea» en otras temporadas.
- `grupo`: mensajes del grupo familiar; se contestan con una carta ya ganada o con una opción propia; cada uno con
  su `pista` (si falla) y su `por` (lo que se lee al acertar; corto y con gracia).
- `dilema`: situación con 2–4 opciones, **sin respuesta correcta**. Cada opción tiene una `replica` que la pone en
  aprietos. Después un `giro` (variante que pone a prueba la coherencia) y se vuelve a elegir. La app enseñará qué
  eligió el resto de la familia.
- `escala`: una pregunta que se contesta con un deslizador 0–10 en varios `pasos` que van cambiando la situación
  (p. ej., la bici de Marcos pieza a pieza). Cierra con un `por`.
- `rafaga`: frases rápidas que se contestan `verdad` / `trola` / `depende`, cada una con su `por`.

Además, cada marrón tiene:
- `cartas`: las que se ganan (emoji, nombre gracioso y 2–3 líneas: la idea sin jerga). Unas 3–5 por marrón.
- `liante`: semilla para el agente del diálogo: `apertura` (su primera provocación), `objetivo` (qué tensión quiere
  que el jugador piense), `concede` (puntos buenos que debe reconocer si se los dan), `deja_pensando` (pregunta con
  la que cerrar, sin resolver) y `evitar`.
- `papel`: misión para hacer en papel durante la semana y subir en foto (la juzgan Javi y Raquel).
- `lia_jueces`: consigna de un escrito corto (2–5 líneas) y `rubrica`: qué mirar para dar ⭐, ⭐⭐ o ⭐⭐⭐
  (⭐⭐⭐ = «lo ha currado de verdad»).

Cada temporada termina con su **ficha** (flashcard): `titulo`, `idea` (1–2 frases memorables por delante),
`claves` (3–5 con emoji, por detrás) y `pregunta_cena` (una para sacar en la mesa).

## Ficheros que hay que dejar en `Seed/pensar/`
- `guia.md`: el arco completo (por qué este orden, cómo crece la dificultad, qué mecánica usa cada temporada, cómo
  se enlazan las cartas entre temporadas, quién es cada disfrazado y cómo se va insinuando sin delatarlo).
- `t1.json` … `t8.json`: una por temporada, con este esquema (ids en minúsculas y sin espacios):
```json
{ "temporada": 1, "titulo": "...", "subtitulo": "...", "emoji": "...",
  "disfrazado": { "apodo": "...", "pistas": ["frase que suelta en algún marrón", "..."] },
  "marrones": [ { "id": "zapatillas", "titulo": "...", "emoji": "...", "teaser": "...", "narra": "...",
      "cartas": [ { "id": "pata", "emo": "🍀", "nom": "...", "txt": "..." } ],
      "pasos": [
        { "tipo": "pillar", "aviso": "...", "lineas": [ { "q": "marcos", "t": "...", "carta": "pata" }, { "acot": "..." } ] },
        { "tipo": "grupo", "intro": "...", "mensajes": [ { "q": "javi", "t": "...", "ok": "golpe", "pista": "...", "por": "..." } ] },
        { "tipo": "dilema", "situacion": "...", "opciones": [ { "id": "a", "t": "...", "replica": "..." } ],
          "giro": { "situacion": "...", "opciones": [ { "id": "a", "t": "...", "replica": "..." } ] } },
        { "tipo": "escala", "pregunta": "...", "extremos": ["0 = ...", "10 = ..."], "pasos": ["...", "..."], "por": "..." },
        { "tipo": "rafaga", "frases": [ { "t": "...", "ok": "verdad|trola|depende", "por": "..." } ] }
      ],
      "liante": { "apertura": "...", "objetivo": "...", "concede": ["..."], "deja_pensando": "...", "evitar": ["..."] },
      "papel": "...", "lia_jueces": { "consigna": "...", "rubrica": { "1": "...", "2": "...", "3": "..." } } } ],
  "ficha": { "titulo": "...", "idea": "...", "claves": ["..."], "pregunta_cena": "..." } }
```
  `q` es uno de: javi, raquel, naia, marcos, elsa, miranda, aroa, briska. En `grupo`, `ok` es el id de una carta ya
  ganada (en ese marrón o antes) o `legal`.
- `final.json`: la revelación. Para cada disfrazado: `apodo`, `quien` (el filósofo), `epoca`, `revelacion` (cómo
  encaja lo que dijo con lo que vivieron en los marrones, con gracia) y una cita corta auténtica o, si no la hay
  exacta, una paráfrasis marcada como tal. Y el texto del final: «Pensando en el día a día… has aprendido filosofía».

## Cómo trabajar
1. Primero `guia.md`. Piensa el arco entero antes de escribir ningún marrón.
2. Luego temporada a temporada; escribe cada fichero al terminarla. Repasa cada una con esta lista: ¿hay alguna
   palabra prohibida?, ¿se ríe uno leyéndolo?, ¿hay idea de verdad?, ¿la entiende Aroa?, ¿se aburre Naia?, ¿reparto
   justo?, ¿JSON válido (`python3 -m json.tool`)?, ¿cada `ok` de `grupo` apunta a una carta ya ganada?
3. El marrón 1 de la temporada 1 puede ser el del boceto, mejorado.
4. No toques nada fuera de `Seed/pensar/` y no hagas commits (los hace la sesión principal).
