# Marrones de casa · fase 2 (Javier, 2026-12-10)

Activa lo que en la fase 1 sale como «próximamente»: el Liante, la misión de papel, «Lía a los jueces» y el premio.
Decisiones en `.arq/decisiones.md` (sección Marrones de casa). Mismas reglas de texto: nada que suene a clase.

## 0. Ritmo: dos marrones por semana y «¿Te acuerdas…?» (Javier, 2026-12-10)
- Para los niños se abren **2 marrones nuevos cada semana** (lunes a domingo, hora de Madrid). Calendario común: la
  semana del lunes 7-12-2026 es la 1 (marrones 1 y 2), la del 14-12 la 2 (3 y 4)… Los atrasados se acumulan: quien se
  salte una semana tiene cuatro esperándole. Dentro de lo abierto se sigue en orden. Javi y Raquel, todo abierto como
  ahora (y sin decirlo).
- Lo que aún no está abierto sale con su teaser y «🔒 el lunes» (o la fecha).
- **Repaso obligatorio antes de empezar los marrones de una semana nueva** (desde la semana 2): «🧠 ¿Te acuerdas…?».
  - Son 5 preguntas al azar de **todos** los marrones ya hechos, sacadas de su contenido:
    - un mensaje de `grupo` o la situación de una carta → «¿qué carta era?»;
    - una frase de `rafaga` → verdad, trola o depende;
    - nombre de carta ↔ su descripción;
    - «¿quién lo dijo?» con una línea de `pillar`.
  - Tono de juego, nunca de examen: «¿Te acuerdas de cuando Marcos juraba que sus zapatillas…?». Ni nota ni «aprobado»:
    «¡Memoria de elefante!» o «Casi… ¿otra ronda?».
  - Hay que acertar 4 de 5. Si no, otra ronda con preguntas nuevas, sin esperas ni castigo. Da 1 🥥 por acierto a la
    primera ronda (no cuenta para el premio).
  - Se hace una vez por semana nueva. Al superarlo se abren los marrones de esa semana. Javi y Raquel pueden probarlo
    cuando quieran sin que bloquee nada.
- Encaja con el premio: 2 marrones por semana son 4 por quincena, y para el premio hacen falta 2.

## 1. El Liante (diálogo con el agente)
- Rol y contexto del agente: `Seed/pensar/liante.md`. La app lo pasa tal cual como instrucciones. La semilla del marrón
  (`liante` en el JSON), el jugador (de `Ninas`, o Javi/Raquel), las cartas ganadas y la conversación van como contexto.
- Se usa `AgenteService` (`claude -p`, suscripción de Javi) con un tipo de tarea nuevo y salida con `--json-schema`. Sin
  herramientas (ni web ni ficheros).
- Lo que importa es la latencia: el chat no puede tardar 25 s. Mide y elige modelo y esfuerzo. Por ejemplo, Sonnet con
  esfuerzo bajo; si va lento, Haiku 5.5 con esfuerzo medio. Haz que se configure en appsettings
  (`Agente:LianteModelo`, `Agente:LianteEsfuerzo`).
- Si va a tardar, que el chat no se quede colgado: «El Liante está pensando una de las suyas…» con puntitos. El cliente
  hace polling. El agente puede tener cola propia o prioridad para que no espere detrás de una ficha de película.
- Límites: 6 respuestas del jugador por conversación (lo dice el rol). Una conversación con nota por marrón: se puede
  repetir, pero cuenta la mejor. Como mucho 5 conversaciones nuevas al día por persona, para que no se coma la
  suscripción.
- Cocos según el `estado` final: aguanta 3, empate 1, liado 0. Se suman a los del marrón y no cuentan para el premio.
- Si llega `alerta: true`: fin de la charla, aviso arriba en Admin para Javi (como los vales canjeados) y la conversación
  marcada.
- Javi y Raquel pueden leer todas las conversaciones desde la página de jueces. Los niños no ven las de los demás.

## 2. Misión de papel (foto)
- Subida desde el móvil (`accept="image/*" capture="environment"`), con la foto reducida en el cliente (lado largo de
  unos 1600 px), guardada con `FileStorage` en `adjuntos/pensar/papeles` (fuera del repo).
- Una por marrón (la última sustituye a la anterior mientras no esté juzgada).
- Opcional, si es barato: el agente lee la foto y deja a los jueces una transcripción y una sugerencia de estrellas. Al
  niño no se le enseña nada de eso.

## 3. «Lía a los jueces» (escrito)
- La consigna está en `lia_jueces.consigna`: un texto de 2 a 5 líneas en la app. Los jueces tienen la `rubrica` del JSON
  para decidir ⭐, ⭐⭐ o ⭐⭐⭐.

## 4. Jueces (Javi y Raquel)
- Página `/Juegos/Marrones/Jueces`, solo para Javi y Raquel: pendientes primero (papeles y escritos), con la rúbrica a
  la vista. Cada juez pone de 1 a 3 estrellas y un comentario corto opcional.
- **Aprobado** = al menos un juez ha puesto ≥ ⭐⭐. **⭐⭐⭐ de los dos** = «lo ha currado de verdad».
- El niño ve el veredicto: estrellas de cada juez y comentarios, en la pantalla del marrón y en su ficha.
- Aviso: en la tarjeta de Juegos y en la portada de Marrones, «⚖️ 3 por juzgar» para Javi y Raquel.

## 5. Premio de la quincena
- Quincenas: del 1 al 15 y del 16 a fin de mes (hora de Madrid).
- **Uno a elegir** (💶 paga o 🏍️ paseo en moto): 2 marrones terminados en la quincena + 1 papel aprobado.
- **Los dos**: además, ⭐⭐⭐ de los dos jueces en un papel o en un «Lía a los jueces» de esa quincena.
- El camino de la portada se pinta con el estado real. Cuando se consigue, el niño elige (si es uno) y le sale «pídeselo
  a Javi». Javi lo marca como **canjeado** en la página de jueces y queda la fecha.
- La ficha de temporada enseña los premios de esas quincenas: canjeado el dd/mm o por canjear.
- Javi y Raquel juegan, pero no optan a premio. A ellos el camino no se les enseña.

## Pruebas
HTTP con curl: jueces, permisos, límites y quincenas con fechas simuladas si hace falta. Un diálogo real con el agente
para medir la latencia (pon las cifras en el informe). Sin capturas: Javi lo prueba en el móvil.
