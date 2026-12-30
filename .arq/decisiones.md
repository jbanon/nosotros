# Decisiones cerradas

Criterios fijados con Javier. Si una tarea nueva choca con alguno, avisar antes de cambiarlo.

## Personas y permisos
- Raquel no ve Admin ni ningún enlace para cambiar de usuario. Para cambiar de Javi a Raquel
  (o al revés) se escribe `/Login` a mano y se mete el otro PIN; Javier borra el historial.
- El usuario administrador se llama "Javi" (antes "Admin"). El rename se hace solo al arrancar.
- Raquel registra y borra sus compras y crea recetas.
- **Invitados** (Javier, 2026-12-05; sin PIN desde el mismo día): botón «Entrar como invitado» en el login y
  «¿Cómo te llamas?». Cada nombre es un usuario `Rol.Invitado` sin PIN (`PinHash` vacío). **No se repiten nombres**
  (ni de la casa ni de otro invitado); la excepción es el mismo móvil que lo creó (cookie `love-inv` con una contraseña
  aleatoria, su SHA-256 en `Config["invitado:{id}"]`), que vuelve a entrar con él y conserva sus récords. Máximo 8 altas
  por IP y hora. Solo ven Juegos (todos, también los duelos y Récords), sin las esperas del calendario. Frases de los
  juegos diarios y crucigrama propios de invitados (`Ninas.Invitado`, fuera de `Ninas.Todas`): las frases de Javi son
  para Raquel. Barra: Juegos, Récords, Salir.
- **Teclado en los juegos** (Javier, 2026-12-05): en el ordenador se juega con las flechas (palas: ← →; casillas: cursor
  con flechas + Intro, `cursorTeclas` en app.js) sin cambiar nada del móvil: solo escuchan teclas y los textos de ayuda
  de teclado salen solo con ratón (`hover: hover`).
- Los PIN nunca van al repo ni a la documentación: `appsettings.Local.json` en local,
  `/etc/love.env` en el servidor.

## Gastos
- La app empieza en noviembre de 2026 (`GastoService.InicioApp`): los meses anteriores quedan en blanco,
  sin fijos automáticos; al arrancar se borran los fijos que se hubieran creado antes. No hay recolocación
  automática de gastos: lo que haya mal de fecha lo corrige Javier a mano.
- Cada compra es un gasto independiente; el total del mes es la suma. Tocar un movimiento lo EDITA (la
  pantalla lo avisa y ofrece "+ Otra compra"); para añadir, botón "Apuntar una compra" o el cierre de
  la lista de la compra (importe + foto del ticket + detalle con lo marcado como comprado; opcional
  desmarcar al apuntar). Desde la lista también se puede ir al formulario completo con el ticket
  prerrellenado (`/Gastos/Editar?lunes=`).
- Tiempo en el súper: `Semana.CompraInicio` se fija solo al marcar el primer producto como comprado (sin
  botón de empezar; hay "Cancelar" por si se marca algo en casa). Al apuntar el ticket (desde la lista o
  desde el formulario con `lunes`) se guarda `Gasto.DuracionMin` y se vacía el inicio. Si pasaron más de
  5 h se considera un olvido y no se guarda. Gastos muestra 🕒 por compra y total/media del mes.
- **Gastos = solo la compra** (Javier, 2026-12-03, tras probar costes/pagos y asientos contables: «mucho más
  sencillo»). Fuera Veva, hipoteca y la contabilidad: ya no se crean fijos; los de noviembre y diciembre de 2026
  siguen en la BD pero no se ven (Gastos, Histórico y el formulario solo trabajan con Compra).
- Objetivo de compra 350 €/mes (Config). Diferencia del mes = compra − 350 (+ Javi puso de más, − de menos). El
  cálculo se hace al CERRAR cada mes: el mes en curso se ve «en curso» y no suma. Acumulado del año = suma de los
  meses cerrados («Javi lleva +X €»); empieza en 0 cada 1 de enero (`GastoService.MesesDelAnio`/`Acumulado`).
  Se ve en cada mes de Gastos y en el Histórico (diferencia y acumulado por mes).
- **Saldar el acumulado** (Javier, 2026-12-14): botón en la tarjeta del año, para Javi y Raquel. Acumulado = diferencias de
  los meses cerrados − saldos de ese año (Config `gastos:saldos:{año}`); si luego se corrige un ticket, sale solo la
  diferencia nueva. Positivo, Raquel le da a Javi; negativo, al revés. Se deshace solo el último. El año pasado se salda
  viendo uno de sus meses. La tarjeta enseña siempre el año entero, se vea el mes que se vea.
- **Los 1.200 al mes** (asistenta + hipoteca, Admin › Config) son solo una anotación por mes, «apuntar»/«deshacer», con la
  fecha y el importe de ese momento (`gastos:aporte:{aaaa-mm}`). Fuera de la compra, del acumulado y de los movimientos.

## Vales que no se olvidan (Javier, 2026-12-15)
- Un vale con `"recordar": true` en sus datos, ganado y sin canjear, le sale a Raquel a pantalla completa la primera vez que entra
  cada día (no en juegos ni en el calendario; antes que cualquier otro aviso y nunca a la vez). Se quita con «¡Ya nos los hemos
  comido!» (canjea, con confirmación) o «Todavía no, recuérdamelo» (hasta mañana: `Config["vale:recordar:{id}"]`). Ni tocando
  fuera ni con Escape. Javi también lo marca canjeado en Admin › Adviento. De momento, solo el del día 15 (fideos con gambas).

## Comida
- La lista de la compra es SIEMPRE para 12 raciones ("somos una gran familia"), configurable en
  Admin → Configuración (`RacionesLista`). Todas las recetas se escalaron una vez a 12 al
  arrancar (`SeedService.EscalarRecetas`, guardado con `RecetasEscaladas`); las nuevas nacen
  con 12. Si una receta tiene otras raciones, la lista la escala y la ficha lo avisa.
- Sugerencias de recetas en Semana según historial (hace tiempo que no, favoritas, nunca
  probadas), estables toda la semana, ocultas cuando ya hay 7 recetas.
- Tickets: líneas producto+importe opcionales en los gastos de tipo Compra. De ahí salen los
  productos recurrentes (mediana de intervalos) y los chips "Quizá toca reponer" en la lista.
  No hay OCR de la foto del ticket (requeriría API de visión).
- Añadir a la compra es predictivo y se clasifica solo (`ZonaAuto`): sugiere lo ya conocido (tickets,
  ingredientes, lo añadido a mano otras semanas, ordenado por veces) y pone la zona: primero la conocida
  (la última vez que se añadió a mano manda, así aprende si se corrige), si no por palabras clave
  ("manzanas" → frutería) salvo envasados ("tomate frito", "atún en lata" → otros). La misma tabla de
  palabras va al navegador (`predictivo.js`). Si se elige la zona a mano, se respeta.
- Voz (2026-11-11): no se integra con Alexa ni con Google. Amazon cerró la API de listas a terceros el
  1/7/2024 y Google no tiene API para Keep ni acciones de Assistant (cerradas en 2023). Lo viable, si se
  quiere: botón 🎤 en el navegador (Web Speech) o una skill propia de Alexa ("Alexa, dile a Nosotros…").

## Página de Raquel
- Declaración permanente bajo la tarjeta del día, editable en Admin → Configuración.
- Pie: "N días juntos" (sin "Llevamos").
- Tema Navidad desde el 21 de noviembre (Javier lo adelantó del 25 al 21 el 2026-11-21) hasta el 6 de enero.
  Lleva (Javier, 2026-11-21): guirnalda con cable, bombillas, bastones de caramelo y «Merry Christmas» arriba, y
  **Papá Noel** (`img/papanoel.svg`, dibujo propio) que se asoma cada 20-40 s por abajo o por un lado; al tocarlo
  saluda con una frase, cascabeles sintetizados y lluvia de regalos. Partícula «santa» del tema (portada y adviento).
- Tema otoño: tonos suaves (`--fondo-1:#f9ead4` … `--acento-amor:#a9442a`), hojas 🍂🍁 sin
  la verde. Modo oscuro vía `prefers-color-scheme` en las páginas normales.
- Lecturas: Javier pega el texto (o sube .txt) en Admin → Lecturas; lector a pantalla completa
  con A−/A+ recordado por dispositivo; aviso en la página de Raquel hasta que marca "leída".
  NO incluir en el repo textos con derechos (artículos de prensa, libros): los pega Javier.

## Interfaz
- Fechas en URL (query/route) SIEMPRE con `ToString("yyyy-MM-dd")`: el enlace a un gasto nuevo llevaba
  `10/11/2026` y el servidor (cultura invariante en query) lo leía como 11 de octubre; así se perdieron
  compras en otros meses (2026-11-10). El formulario de gasto además rechaza fechas futuras o de hace
  más de 120 días, y la fecha va plegada, en letras y con atajos Hoy/Ayer/Anteayer.
- Todo mobile-first, sin liar la interfaz: lo opcional va plegado (`<details>`) o en páginas
  secundarias enlazadas desde la cabecera. Barra inferior: ♥, Recetas, Compra, € Gastos; Raquel
  además ✨ Ideas y 🎬 Pelis; el admin en su lugar ⚙ Admin.
- Ideas: editables, con casilla "ya está automatizada" y resumen de lo hecho, visible en
  `/Ideas/Hechas`. Películas: mismo patrón (por ver / vistas).
- CSS y JS con versión por hash para que los móviles no se queden con estilos viejos.
- Contraste (repaso 2026-11-11, modo claro y oscuro): texto normal ≥ 4.5:1, texto grande e iconos ≥ 3:1.
  El acento va en tres variables: `--acento` (rellenos con texto blanco y adornos), `--acento-texto`
  (enlaces y texto; más claro en modo oscuro) y `--acento-claro` (fondos suaves); igual `--ok/--mal/--aviso`
  con su `-texto`. Nunca `color: var(--acento)` ni `var(--ok)` para texto. En las páginas con tema,
  `--acento-texto` es el `--acento-amor` del tema, y cada tema debe leerse sobre su `--fondo-3`.
  `button { color: inherit }` en la base: sin eso los botones salían negros en modo oscuro.
  Las páginas sin tema siguen el modo oscuro del móvil; si un color va fijo (`#fff`, `#fde7df`…),
  hay que mirarlo también en oscuro.

## Listas
- Listas reutilizables para marcar (viaje, camping…), compartidas entre los dos (también lo que marca el admin).
  Están en una pestaña junto a "La compra" (el icono Compra de la barra) para no añadir otro icono a la barra
  en móviles pequeños. Lo marcado se queda en su sitio (tachado) y "Desmarcar todo" la deja lista para la
  próxima vez. Viaje y Camping se crean una sola vez (`Config.ListasSembradas`); si se borran no vuelven.

## Calendario de adviento
- 24 casillas del 1 al 24 de diciembre (año en `AdvientoCasilla.Anio`; en enero sigue valiendo el de diciembre). Una casilla se abre cuando llega su día (hora de Madrid); las pasadas siguen abiertas; las futuras muestran un mensaje gracioso. Reparto: 5 criptofrases, 5 murdokus, 3 crucigramas, 5 fotos, 1 juego de globos (día 6), 1 mini Arkanoid (día 13), 1 mini comecocos (día 18), 2 vales y la carta final del 24.
- Cada enigma (y cada foto) da una letra; las 21 letras en orden de día forman la frase final (`Config.AdvientoFrase`, "Gracias por quererme así"). Admin avisa si letras y frase no coinciden.
- Fotos: con pregunta → borrosa hasta acertar (la letra se gana al acertar); sin pregunta → se ve directa y la letra se gana al abrir. Fotos en `App_Data/adjuntos/adviento`, fuera del repo. Cualquier casilla con foto sale en el collage del 24.
- El contenido inicial vive en `Seed/adviento.json` (se carga una vez por año si no hay casillas); después se edita en Admin → Calendario de adviento (JSON del pasatiempo plegado). Las comprobaciones se hacen en el servidor (handlers JSON `Resolver`, `Pista`, `Estado`, `Canjear`); el admin puede jugar en vista previa sin que se guarde nada.
- Vales: Raquel pulsa "Canjear" y queda la fecha; el tercer vale (peli noruega) va dentro del día 24.
- Datos de la familia para los pasatiempos: Naia (14, guitarra, "en la parra"), Marcos (14, basket, sobradillo), Elsa (12, corre como un gamo), Miranda (11, la graciosa), Aroa (10, achuchable, baile), Briska (labrador negro, futura perra guía). Se conocieron chateando; cada verano una semana los dos en el norte (Irlanda del Norte, Gales, quizá Finlandia); "big project": casita en el campo con despachito y barracón para toda la familia.
- `Seed/adviento.json` solo se carga una vez (si no hay casillas del año). Para cambiar una casilla ya
  creada en producción: cambiar el JSON y añadir el arreglo en `SeedService.CorregirAdviento`, que solo
  actúa si la casilla conserva el texto original (no pisa lo editado en Admin).
- Vales (adviento y desbloqueo de viñetas): al canjear, Raquel ve el sello "Canjeado" con día y hora, y Javier
  tiene el aviso arriba en Admin durante 30 días (no hay notificaciones push). Si el admin pulsa "Canjear",
  ve el vale canjeado sin que se guarde nada (`?simularCanje=true`). Horas mostradas con `Reloj.Local`
  (hora de Madrid), no `ToLocalTime`, que depende de la zona del servidor (esta máquina está en UTC).
- Las criptofrases ajustan el tamaño de celda (`--celda`, de 30 a 16 px) para que la palabra más larga quepa
  en el ancho del móvil; si ni así cabe, la palabra se parte.
- Vídeo en una casilla (`AdvientoCasilla.VideoPath`, primero el villancico de Javier el día 1): en una casilla
  Foto sustituye a la foto, que pasa a ser su portada; la letra se gana igual que con la foto (al abrir, o al
  acertar si hay pregunta). Se abre a pantalla completa con guirnalda de luces, nieve y acebo (`js/cine.js`);
  Atrás cierra el vídeo. Se sube desde Admin por trozos de 8 MB (nginx limita a 30 MB por petición; así no hay
  que tocarlo), máx. 1 GB, y se sirve con rangos en `/Adviento/Video/{id}`. Sin transcodificar (no hay ffmpeg):
  mejor MP4 grabado en 1080p y sin HEVC; los .mov se sirven como video/mp4.
- Juego de los globos (`TipoCasilla.Globos`, día 6 en lugar de su criptofrase; `js/globos.js`, canvas
  a pantalla completa). Se explotan tocándolos y la dificultad sube con cada palabra (intervalo, velocidad,
  tamaño, zigzag; ~7 globos entre palabra y palabra). Si se escapan 12 globos normales, se pierde y vuelve a empezar.
  - **Hay que cazar todas las palabras de la frase** (Javier, 2026-11-17; las que tenga `datos.frase`, no un número
    fijo): la que se escapa vuelve a la cola y sale otra vez, durando un 30 % más cada vez. La partida solo acaba
    al cazar la última (~75-90 s) o al perder.
  - **Palabras:** cada ~7 globos sale un corazón dorado entre un racimo de globos; dura poco y lleva una
    palabra de `datos.frase` ("Eres el amor de mi vida, no puedo vivir sin ti"). Salen desordenadas: primero la
    mitad fácil y luego la otra.
  - **+15 % de dificultad** (Javier, 2026-11-17, tras probarlo): `AJ.dificultad = 1.15` multiplica la velocidad y
    divide el intervalo entre globos y la vida del corazón en todos los niveles. Tamaño, zigzag y los 12 fallos
    de margen no cambian.
  - **Las palabras cazadas no se apuntan abajo durante la partida** (Javier, 2026-11-17): solo se ve la palabra
    un instante al explotar el corazón y el contador 💛; la lista sale al final, en la fase de escribir.
  - **Dificultad adaptable:** cada palabra cazada acorta un 7 % la vida de los corazones y cada una perdida la
    alarga un 20 %. La dificultad sube con las palabras cazadas, no con las que han salido.
  - **Escribir la frase:** en el 2º intento las bien colocadas salen en verde y los huecos con sus letras; en el
    3º, además, la inicial. Desde el 3º fallo, la única ayuda es la **caza de palabras** (el comodín que enseñaba las
    palabras en orden se quitó: Javier, 2026-11-18). En la caza salen palabras un instante (de 0,6 s a 0,4 s) en sitios
    al azar, mezcladas con trampas (croqueta, manta, sofá…). Tocar una buena la fija en verde en su hueco; tocar una
    trampa quita 1 s y Briska ladra. Se puede repetir, pero cada ronda dura menos: 15, 10, 7 y 5 s. Tras 2 rondas de
    caza se regala una palabra por fallo. Vale para todos los juegos con frase (`adv-juego.js`).
  - Sin tildes, mayúsculas ni comas; la comprobación final la hace el servidor, que da la letra "I".
  - Todos los ajustes, en la constante `AJ` de `globos.js`.
  - **BriskaBird** (`wwwroot/img/briska/briskabird.png`, recortada de la imagen de Javier) sale **10 veces**
    (Javier, 2026-11-17), repartidas según las palabras cazadas (con 11: al llevar 0, 1, 2, 3, 4, 6, 7, 8, 9 y 10;
    mínimo 2,5 s entre visitas). Se presenta **una sola vez, al empezar la partida** (3,2 s, un toque la salta);
    después sale sin aviso y sin parar los globos. Hace uno de tres números: cruza volando de lado a lado (3
    pasadas rápidas), aparece 0,5 s en sitios distintos moviéndose (5 veces) o asoma por los bordes (4 veces).
    Cazarla da **1 globo** más de margen, que sale en dorado en el marcador.
  - **Sonido**, todo sintetizado con Web Audio (sin ficheros ni CDN); arranca con el toque de "Empezar". Música de
    fondo: el estribillo de «Jingle Bells» ladrado (notas cortas ladridos, largas aullidos, bajo de ladridos
    graves), en bucle y acelerando con las palabras cazadas; se para al ganar, perder, salir o esconder la página.
    Explosión en cada globo (con campanitas en el corazón). Botón 🔊/🔇 junto a la × (se recuerda en
    `localStorage['gl-mudo']`).
  - Al acabar, las palabras cazadas se ven 1,25 s y luego se esfuma una cada 3 s (2026-11-21, en todos los juegos; antes 0,91 s, y antes 2,5 s y 1 s; Javier,
    2026-11-17: la mitad de espera y un 10 % más rápido); ya no vuelven a salir
    (`estado.ocultas`). Si vuelve a jugar para cazar más, se enseñan de nuevo y se esfuman otra vez.
  - Rendimiento en el móvil: cada globo se dibuja una vez en un canvas aparte y luego solo se copia; como mucho
    12 globos a la vez. El toque elige el globo más cercano y cuenta también dónde estaba hace 150 ms.
  - Lo común con el Arkanoid vive en `js/adv-juego.js` (`window.advJuego`): el kit de sonido (`sonido()`: ladridos,
    aullidos, explosiones, tics, botón 🔊/🔇 con `localStorage['gl-mudo']`) y la fase de resolver la frase (`frase()`:
    chips que se esfuman, intentos con pistas, `Resolver`). Desde 2026-11-25 (Javier: «algo más táctil que
    escribirla») se resuelve con **fichas**: todas las palabras de la frase desordenadas (la primera en minúscula)
    más 1–6 trampas (más cuantas menos cazaste); se tocan en orden, al llenar los huecos se comprueba y las que no
    van vuelven. «⌨️ Prefiero escribirla» deja el teclado de antes (`E.teclado`). Raquel quiso volver a escribirla
    (2026-11-25): lo elegido se recuerda en el móvil (`localStorage['gl-teclado']`); sin elección, Raquel escribe y
    los demás, fichas (`body[data-quien]`). La música de «Jingle Bells» sigue siendo solo de globos.
- Mini Arkanoid (`TipoCasilla.Arkanoid`, día 13 en lugar de su crucigrama "Junto al fuego", misma letra U; `js/arkanoid.js`,
  canvas a pantalla completa como los globos; Javier, 2026-11-17). Pala que se arrastra con el dedo (soltar con la pelota
  pegada la lanza), pelota que acelera un poco con cada bloque, 42 bloques de colores (6 × 7), 3 vidas; sin vidas, vuelta
  a empezar (también se pierden las palabras cazadas, como en globos).
  - **BriskaBird** revolotea en pasadas de lado a lado (2 por visita) por debajo de los bloques al principio y entre
    ellos según van cayendo; hasta 14 visitas para 11 palabras (que se escape alguna es normal; la palabra que se escapa
    vuelve a la cola). Una visita sale cuando se han tirado bloques suficientes o han pasado 8 s desde la anterior, con
    1,8 s mínimo entre visitas. Si la pelota le da: ladridos, rebote redondo y la **palabra en grande** con brillo.
    Las palabras salen desordenadas (primero la mitad fácil), como en globos.
  - Frase (`datos.frase`): "Quien fuera tu ombligo para estar a la sombra de tus tetas". El juego acaba con los bloques
    fuera **y** todas las palabras cazadas: sin bloques se sigue jugando, con Briska volviendo enseguida (0,7 s) y
    soltando 2 cacas por visita; perder las 3 pelotas sigue siendo perder. Después las palabras cazadas se enseñan y se
    esfuman **al mismo ritmo que en globos** (1,25 s de espera, una cada 3 s) y toca escribir la frase con el mismo
    sistema de intentos y pistas. La comprobación final la hace el servidor (`ComprobarArkanoid`), sin tildes ni comas.
  - **Cacas** (Javier, 2026-11-17): con bloques, 3 o 4 visitas al azar sueltan una 💩 que cae. Si cae en la pala, esta
    se mancha de marrón durante 10 s (parpadea los 2 últimos, con cuenta atrás) y deja de seguir al dedo al momento:
    va detrás a 0,75 anchos de pantalla por segundo. La pala mide un 15 % menos (0,255 del ancho).
  - Todos los ajustes en la constante `AJ` de `arkanoid.js` (vidas, rejilla, pala, velocidades, visitas de Briska).
- Mini comecocos (`TipoCasilla.Comecocos`, día 18 en lugar de su crucigrama "Cómo empezó", misma letra R; `js/comecocos.js`,
  canvas a pantalla completa como los otros; Javier, 2026-11-17). Tema "hacer la compra": el jugador es un **carrito** rojo con
  un corazoncito que recorre los pasillos de un súper (laberinto propio de 11 × 15, túnel lateral en la fila central)
  recogiendo la compra (71 puntitos + 4 cafés en las esquinas que dan 4,5 s de velocidad). Le persiguen **solo dos**
  (Javier, 2026-11-17; la piña se quita): **el ticket kilométrico** (va a por ti) y **la oferta 3x2** (se te adelanta 3
  casillas); salen del almacén central a los 0,6 y 3,5 s, alternan 9 s de persecución y 2 s de dispersión a su esquina y van
  más lentos por el túnel. Para compensar que son dos van más rápidos (3,7 casillas/s, hasta 4,4 al
  acabar la compra; el carrito, siempre un 10 % más) y dudan menos. 3 vidas; sin vidas, vuelta a empezar (también se pierden las palabras).
  - **Estética de laberinto arcade clásico** (Javier, 2026-11-17, con captura de referencia): fondo negro, paredes de neón
    azul con doble contorno y esquinas redondeadas, puntitos amarillentos y bolas grandes en las esquinas, personajes de
    colores vivos. Se toma el estilo del género, **no** el laberinto ni los sprites del juego comercial, y **la temática
    sigue siendo hacer la compra**: carrito, ticket, oferta, cafés (la bola grande lleva la taza dentro) y Briskanguro.
  - **Control por deslizar**: el dedo pide una dirección y el carrito gira en el siguiente cruce donde se pueda (se puede
    seguir arrastrando para encadenar giros); la media vuelta es inmediata y un deslizamiento justo pasado un cruce aún gira
    (vuelve al cruce). Flechas del teclado en ordenador. Nada se mueve hasta el primer deslizamiento.
  - **Briskanguro** (`img/briska/briskanguro.png`, 1,35 casillas de ancho: un 23 % menos que al principio, con el alcance
    subido a 0,75 casillas para que no cueste más pillarla) aparece hasta 16 veces (11 palabras) en una casilla lejana y va dando
    **saltitos** de casilla en casilla (bote con estiramiento en el aire, aplastamiento al caer y sombra que encoge; el 40 % de
    los saltos se aleja del carrito, el resto al azar). Mientras está en pantalla suena la **música de saltitos**: en cada bote
    una nota con glissando ascendente (`S.boing`, nuevo en el kit de `adv-juego.js`), un bajo que alterna y un toquecito en el
    aire. Se queda 5,2 s (parpadea antes de irse); si el carrito la alcanza, ladridos + la **palabra en grande** como en
    Arkanoid; si se va, la palabra vuelve a la cola. Entradilla con su imagen al empezar (3,2 s, un toque la salta).
  - Frase (`datos.frase`): "Contigo hasta hacer la compra parece una cita. Te quiero". El juego acaba al recoger toda la
    compra (los perseguidores se paran; si Briskanguro está en pantalla, aún se la puede pillar); después palabras que se
    esfuman al ritmo de globos y escribir la frase con el mismo sistema. Comprobación en el servidor (`ComprobarComecocos`).
  - Todos los ajustes en la constante `AJ` de `comecocos.js` (velocidades, salidas, vidas, cafés, visitas y saltos de Briska);
    el laberinto, en la constante `MAPA` del mismo fichero.
  - El carrito va siempre un 10% más rápido que los perseguidores (`AJ.velJug` = 1.1 × su velocidad del momento, que sube con lo comido) (Javier, 2026-11-17).
- **Juegos diarios** (Javier, 2026-11-17): globos, bloques (Arkanoid) y comecocos se quedan también en la zona Juegos
  (`/Juegos/Partida/{globos|arkanoid|comecocos}`), igual que en su casilla pero con una **frase del día** distinta por
  juego (lista de 24 en `Services/JuegosDiarios.cs`).
  - ~~Una partida al día~~ → **sin límite** (Javier, 2026-11-25: «que le deje jugar todas las partidas que
    quiera»): cada partida es una `JuegoPartida` (se apunta si acertó y cuántas palabras cazó); tras la primera del
    día, frases sorpresa de la lista. **Todo juego nuevo de este tipo, igual.**
  - Cada juego se desbloquea en Juegos el día de su casilla del adviento, para no destriparla.
  - La tarjeta, la pantalla y los scripts de cada juego son parciales compartidos con la casilla
    (`Pages/Shared/_JuegoTarjeta`, `_JuegoPantalla`, `_JuegoScripts`). En Juegos, `js/juego-diario.js` hace de
    `window.adv`, comprueba la frase en el navegador y avisa al servidor (`Empezar`/`Terminar`). Los juegos miran
    `datos.diario` para no ofrecer otra partida.
- **Briska por el calendario** (Javier, 2026-11-17: que BriskaBird y las demás Briskas tengan protagonismo). En `/Adviento`
  y en cada casilla sale una Briska asomando por la esquina inferior derecha con un bocadillo de frase graciosa que cambia
  cada 16-30 s; tocarla: ladra (Web Audio), bota y suelta otra frase. De vez en cuando (18-45 s) otra cruza la pantalla
  volando o asoma por un lado y se esconde; tocarla también ladra. Se esconde mientras hay un campo con el foco (teclado del
  móvil en criptofrase, crucigrama, fotos…) y con los juegos a pantalla completa; con `prefers-reduced-motion` solo queda
  la del rincón, sin animaciones. Todo en `Pages/Shared/_Briska.cshtml`, `js/briska.js` y CSS `.briska-*`; las frases, en
  el JS.
  - **Imágenes en `wwwroot/img/briska/*.png`**: el servidor (`BriskaImagenes`, singleton, relee la carpeta cada minuto)
    las lista sin base de datos y las manda a la página en el JSON `#briska-imgs`; cada aparición elige una al azar. Para
    añadir una Briska nueva basta con copiar ahí un PNG **recortado y con fondo transparente** (unos 300 px de alto
    sobran) y desplegar. Recorte: en la sesión anterior se hizo con un programita .NET + ImageSharp que hace flood fill
    desde los bordes (los píxeles conectados al borde y parecidos al color de fondo pasan a transparentes) y recorta al
    rectángulo con contenido; cualquier editor que exporte PNG con transparencia vale igual.

## Base de datos
- PostgreSQL desde 2026-11-13 (Javier quita SQL Server del servidor y quiere Postgres; la app venía de SQLite).
  `DateTime` como timestamp sin zona (`Npgsql.EnableLegacyTimestampBehavior`), igual que hacía SQLite; decimales
  como numeric (en SQLite eran double). Búsquedas con `ILike` para no distinguir mayúsculas.
- Si Postgres está vacío y existe `App_Data/love.db`, se importa al arrancar (mismos Id, secuencias ajustadas) y el
  fichero se renombra `love.db.migrado-…`. La copia de seguridad de Admin sigue siendo un ZIP con un love.db
  (SQLite portable): restaurar = ponerlo en App_Data con Postgres vacío.

## Agente (claude -p)
- Opción B elegida (2026-11-09): la app lanza el CLI `claude -p` en segundo plano (`AgenteService`,
  cola en memoria, tareas en la tabla `TareasAgente`, se retoman al arrancar). Modelo **Sonnet 5.5
  con esfuerzo medio** (`Agente:Modelo=sonnet`, `Agente:Esfuerzo=medium`), salida estructurada con
  `--json-schema`, `--no-session-persistence`, `--permission-mode dontAsk`, timeout 240 s. Al
  lanzar el proceso se quitan `CLAUDECODE` y `CLAUDE_CODE_ENTRYPOINT`.
- Películas: al apuntar una, la ficha se crea sola y se aplica directamente (título en España,
  original, año, director, reparto, género, duración, sinopsis sin spoilers, curiosidad). El agente
  puede usar WebSearch/WebFetch. El póster lo busca la app en Wikipedia (`pageimages` con
  `pilicense=any`, en y luego es) y lo guarda en `adjuntos/posters`. En `/Peliculas/Ficha/{id}`
  se le piden cambios en conversación.
- Recetas: el usuario pide por nombre (+ indicaciones) o sube una foto (la foto puede estar en
  inglés: el agente la lee con `Read`, traduce, pasa a métrico y escala a las raciones de la lista).
  La propuesta NO se guarda hasta que el usuario pulsa "Guardar receta"; antes puede pedir cambios
  (cada ronda manda la propuesta completa + conversación y recibe la receta entera actualizada).
  Al guardar se reutilizan los ingredientes existentes por nombre (el prompt incluye la lista).
- Coste orientativo medido: ficha 0,05–0,13 $, receta 0,06–0,15 $ por ronda; 10–25 s.
- El agente usa SIEMPRE la suscripción de Javier (sesión del CLI en local; en el servidor el token OAuth de
  `claude setup-token` en `CLAUDE_CODE_OAUTH_TOKEN`), nunca la API de pago: el proceso hijo arranca sin
  `ANTHROPIC_API_KEY` ni `ANTHROPIC_AUTH_TOKEN`. El `total_cost_usd` que se guarda es solo la estimación del CLI.
- Si no se encuentra el binario, la app sigue funcionando sin los botones ✨.

## Viñetas (ilustraciones de 72 Kilos y otros)
- Colección en `Vinetas` (imagen en `adjuntos/vinetas`, fuera del repo) con frase del autor, FRASE DE JAVI,
  intenciones (taxonomía en `VinetaService.Taxonomia`), tono, momentos, juego sugerido, conocida, fecha fija.
  Se importan de `App_Data/entrada/<carpeta>/catalogo.json` (Admin → Viñetas → Importar; idempotente por
  `Origen`) o se suben una a una y el agente las cataloga leyendo la imagen (`TipoTareaAgente.Vineta`).
- Reparto: `VinetasPorSemana` (3) días fijos por semana elegidos con semilla; nunca repite hasta agotar; las
  "conocidas" (libro del amor) no salen antes de `VinetasConocidasDesde` (2027-02-01); `FechaFija` manda.
  La asignación (`VinetaDia`) se guarda la primera vez que se carga la portada o el álbum; al entrar se
  completan los días pasados que quedaron sin abrir (`Completar`, desde la primera asignación), así nada se
  pierde si Raquel no entra unos días. Los juegos NO caducan: quedan en "Por jugar" en el álbum y se abren
  con `/Vinetas/Hoy?fecha=`. La vista previa del admin no persiste, así que puede variar.
- De cada 10, `VinetasJuegoDe10` (5) llegan como juego: Rompecabezas, Parejas, Revelar, Criptofrase, Ordena la
  frase (se respeta el sugerido si es viable). La viñeta pasa al álbum al resolver; cada juego da 1 corazón.
- Álbum `/Vinetas`: solo las desveladas; favoritas y respuesta de Raquel (Admin las ve y marca como vistas).
- Desbloqueos por corazones (Admin → Viñetas → Desbloqueos): rompecabezas grande 4×4 con cualquier viñeta del
  álbum (3 ♥), vale sorpresa canjeable (6 ♥, texto configurable) y carta (10 ♥, texto configurable).
- Una casilla del adviento puede regalar una viñeta además de la letra (`AdvientoCasilla.VinetaId`); esa
  viñeta queda fuera del reparto semanal y entra en el álbum al resolver la casilla (`MostradaEl`).
- Catálogos de las dos primeras tandas (48 viñetas) en `App_Data/entrada/*/catalogo.json` de la máquina de
  desarrollo; para producción hay que copiar esas carpetas a `/opt/love/App_Data/entrada/` e importar.

## Disfruta la vista (arte)
- Sección propia `/Arte`, desde el 15/11/2026 (`ArteService.Estreno`): capítulos los domingos y obras sueltas los miércoles. La fecha de
  una suelta es la fijada a mano (cualquier día) o el siguiente miércoles libre según la cola (Admin → flechas); al llegar
  su día se guarda en la obra, así que lo publicado no se mueve. «Esta semana» = los últimos 7 días. Las obras
  pasadas no caducan. Aviso en la portada la semana de la obra mientras no la haya visto; enlace "🎨 Arte" en
  el pie. No ocupa botón en la barra inferior.
- Visor: una sola `<img>` con `translate3d + scale` (transform-origin 0 0) y transición de 1,3 s; `will-change`
  solo durante la animación para que el navegador repinte nítido al terminar. Se carga la reducida (1600 px)
  y se cambia por la grande (4096 px máx., límite elegido por Safari en iPhone) cuando está decodificada.
  Paso 0 = obra entera con intro; paradas; último = obra entera con la frase de Javi y respuesta de Raquel.
  Deslizar o botones; doble toque o botón para explorar con arrastre y pellizco (zoom máx. ×12).
- Imágenes con ImageSharp **3.1.12** (la 4.x exige clave de licencia para compilar en Release). Se guardan en
  `adjuntos/arte` (-g y -r). El reductor de fotos de `app.js` se salta inputs con `data-sin-reducir`.
- Capítulos (2026-11-13): un artista explicado + obras (paseo si tienen paradas, si no reseña). Se alternan con
  las obras sueltas (desde el 25-12 salen solos, ver abajo). Textos desenfadados.
  Para móvil vale ~2000-2600 px; si Commons no llega, WikiArt.
- Solo dominio público, con URL de origen y licencia en cada obra; nada del Prado directamente (Commons). No
  usar capturas de baja resolución. Descartadas: Matisse (DP en España en 2035) y fotos de esculturas con
  derechos del fotógrafo.
- Contenido inicial: `Seed/arte.json` (12 obras, 78 paradas, textos en el tono de la app con guiños a la
  familia) + imágenes en `App_Data/entrada/arte/` o `Seed/arte-img` (en el repo, a 4096 px); se importan solas.


### Un capítulo cada domingo, solo (Javier, 2026-12-25: «tiene que salir uno cada domingo sin que yo lo elija»)
- Los capítulos de `Seed/arte.json` toman solos el siguiente domingo libre, en el orden del fichero, en cuanto tienen todas sus obras. Sin ningún
  paso manual; fijar fecha, las flechas de Admin (cambian el turno con el vecino) o quitar «Activo» son opcionales. Un domingo con una fecha
  puesta a mano, de capítulo o de suelta, no se pisa. Lo publicado no cambia de fecha. Si se acaban, siguen las sueltas de los miércoles.
- Si un domingo pasó sin guardarse (servidor parado), al volver se le da al capítulo que tocaba: no salta una semana (2026-12-27).
- Los capítulos creados a mano en Admin no entran en la cola (podrían salir a medio escribir): esos, con «Está listo».
- `ArteProgramador`, al arrancar y cada hora: importa lo que falte (`Seed/arte-img` o `App_Data/entrada/arte`) y fija la fecha de lo que sale hoy,
  entre alguien o no. No vuelve a traer lo que Javi borre (Config `arte:seed`); el botón de Admin, sí. Para añadir un capítulo basta con subirlo.
- Estreno (una vez, Config `arte:calendario-auto`): el primer capítulo pendiente salió con el último domingo libre ya pasado.
- `/Arte` es un índice: esta semana, colecciones con filtro por tema y sueltas. Lo que falta por salir se ve cerrado, con nombre y fecha, sin
  imagen; Javi entra en todo. En cada obra y capítulo, anterior y siguiente.

## Arte por temas (Javier, 2026-11-15; en la app desde 2026-12-13)
- `TemaArte` + `Capitulo.Tipo` (autor o tour). Los temas y el tema de cada capítulo van en `Seed/arte.json` (`temas`, `tema`, `tipo`).
- **Domingos: capítulo completo de un artista**, como el de Vallotton. **Miércoles: una obra suelta** (más rápida).
- Tono siempre desenfadado, con pinceladas cómicas. Texto de contexto ~60 % del de Vallotton (~500 palabras).
- Los capítulos se agrupan en **temas (movimientos)**. Cada tema tiene un **tour general** (obras de varios
  autores que cuentan el movimiento) y **4-5 autores**, o más si el movimiento lo pide. Se intercalan los temas
  (un domingo de uno, el siguiente de otro) y se van completando poco a poco.
- Temas elegidos (todos de dominio público; 2026-11-15 Javier pidió cambiar holandeses, españoles y
  Renacimiento por algo más llamativo y exótico, con Japón):
  1. **Postimpresionismo y nabis**: Vallotton (ya hecho), Vuillard, Gauguin, Van Gogh, Cézanne.
     Bonnard, fuera por derechos hasta el 1-1-2028 (murió en enero de 1947); en su lugar, Toulouse-Lautrec (Javier, 2026-12-14).
  2. **Impresionismo**: Monet, Renoir, Degas, Berthe Morisot, Pissarro, Caillebotte.
  3. **Japón: del oro al grabado** (2026-11-15, Javier quiere lo más vistoso y no solo ukiyo-e): Hokusai,
     Rimpa (Ogata Kōrin y Sōtatsu: biombos de oro, *Lirios*, *Dioses del viento y del trueno*), Kuniyoshi,
     Itō Jakuchū (gallos y pavos reales en seda), Hiroshige, Kobayashi Kiyochika (luz nocturna de la era
     Meiji) y Ohara Koson (pájaros shin-hanga, de dominio público en España desde 2026). En el tour, el
     japonismo: cómo estos les volaron la cabeza a Monet, Van Gogh y los nabis.
     Fuera por derechos en España (80 años desde la muerte): Hasui Kawase (2038), Hiroshi Yoshida (2031),
     Kayama Matazō y Higashiyama Kaii.
  4. **Simbolismo y Art Nouveau**: Klimt, Mucha, Gustave Moreau, Odilon Redon, Böcklin, Franz von Stuck.
  5. **Lo fantástico**: El Bosco, Bruegel el Viejo, Arcimboldo, Füssli, William Blake.
  6. **Luz del Norte** (en lugar de Romanticismo, 2026-11-15): Munch, Hammershøi, Hilma af Klint,
     Gallen-Kallela, Krøyer, Zorn (DP en España: muertos antes de 1945).
- Orden de los domingos (vueltas: un capítulo de cada tema; primero los tours generales):
  1. Tours: Japón · Luz del Norte (adelantado el 2026-12-13, por las fechas) · Impresionismo · Lo fantástico · Simbolismo · Nabis.
  2. Hokusai · Monet · El Bosco · Munch · Klimt · Van Gogh.
  3. Rimpa (Kōrin) · Degas · Arcimboldo · Hammershøi · Mucha · Toulouse-Lautrec.
  4. Kuniyoshi · Morisot · Bruegel · Gallen-Kallela · Redon · Gauguin.
  5. Jakuchū · Renoir · Füssli · Hilma af Klint · Böcklin · Vuillard.
  6. Hiroshige · Caillebotte · Blake · Krøyer · Moreau · Cézanne.
  7. Kiyochika · Pissarro · Zorn · Von Stuck.  8. Ohara Koson.
  (41 domingos, unos 9 meses.)
- Las obras sueltas ya cargadas (Sorolla, Arnolfini…) pasan a los miércoles.

## Juegos (`/Juegos`)
- **Inventados en casa** (Javier, 2026-12-30): los juegos que idean las chicas (Elsa y Miranda, Aroa…) van en su propio apartado de `/Juegos`, «Inventados en casa», con la autora en la tarjeta y en CREDITOS.
- Sección propia, enlazada desde la portada (🎲 Juegos). Todo se juega en el navegador; récords y partidas en
  `localStorage` (`cifras-stats`, `cruci-stats`, `cruci-<semilla>`), sin corazones ni base de datos.
- Cifras: 6 números de {1-10 ×2, 25, 50, 75, 100}, objetivo 101-999, + − × ÷ con resultados enteros positivos,
  cada número una vez, 45 s. Pasado el tiempo cuenta como no conseguido pero se puede seguir jugando sin
  reloj; la solución (buscador en JS) sale al pulsar "Ver la solución" o al clavarlo.
- Crucigrama: banco `Seed/crucigrama.json` ([palabra, pista], pistas con guasa y algún guiño a la familia).
  `CrucigramaGenerador` arma hasta 12 palabras en 11×11 como mucho; semilla = fecha (+ n para "otro"), así el
  del día es el mismo para los dos. Se comprueba en el cliente (lleva la solución; no hay premio que proteger).
- Crucigrama compartido (siempre, sin invitación): una fila `CrucigramaPartidas` por semilla con las letras y
  quién puso cada una (JSON); `CruciCompartido` la cachea en memoria. Una sola llamada `Sync` (cursor +
  letras pendientes → estado): cada 1 s si el otro está dentro, 3 s si no, nada con la app en segundo plano.
  Lo del otro se ve en violeta (`--otro`): sus letras, su palabra y su casilla. Gana la última letra escrita.
- Duelo de Cifras (`/Juegos/Duelo`, `DueloCifras` singleton, una sala en memoria): uno reta, al otro le sale el
  aviso en la portada y en Juegos; al aceptar empieza la ronda (cuenta atrás de 4 s). Mismos números, el
  servidor cronometra y decide: gana el más cercano, a igualdad el que llegó antes; si alguien lo clava se
  acaba la ronda. "Nueva partida" (cualquiera de los dos) lanza otra sin volver a retar. Durante la ronda solo
  se ve lo cerca que va el otro. Consulta cada ~1 s (sin websockets: nginx no los pasa). Las rondas
  terminadas se guardan en `DueloRondas` (marcador histórico); si se reinicia el servidor se pierde la sala.

- **Orden de las palabras en los juegos con frase** (Javier, 2026-11-17): durante la partida salen en el orden de la frase
  (la que se escapa vuelve a la cola en su sitio y sale la siguiente vez); al escribir se muestran desordenadas.
  El botón de la ayuda se ve desde el principio, bloqueado («se abre tras N intentos»), para que se sepa que existe.

- **Criptofrase sin autocompletar** (Javier, 2026-11-17): cada casilla se rellena por separado; escribir una letra no rellena
  las demás con el mismo número (es trabajo de quien juega). Solo la pista rellena todas las de su número. Afecta a adviento y viñetas.

## Français (píldoras de francés)
- Javier, 2026-11-17. Sección propia `/Frances` (enlace "🥐 Français" en Para ti y aviso de la píldora nueva de la última semana).
- **Lo primero es que sean divertidas**: ironía amable, finales con giro, algún guiño a la casa (niños, Briska, la compra); nada escolar.
- Salen **lunes, miércoles y viernes** (`FrancesService.Dias`); el programador (`FrancesProgramador`, cada hora) las encarga al agente
  un día antes. La primera sale el mismo día del despliegue. Temas en turno: texto, receta, noticia (con WebSearch), curiosidad, expresión.
- Cada píldora: lectura de 180-280 palabras con glosario (palabras subrayadas, al tocar se ve la traducción), 2-3 preguntas,
  4 huecos, 3 preguntas de vocabulario tipo test y una consigna para escribir. Foto de Wikipedia solo con licencia libre.
- Raquel entrega una vez (borrador guardado en el móvil); **♥ +1 al entregar**, sin depender de la nota (suma en `VinetaService.Corazones`).
  El vocabulario se corrige al momento; el resto lo corrige el agente (`TipoTareaAgente.PildoraCorreccion`) con humor y explicando los fallos.
- Javi (admin) ve las copias de Raquel con su corrección, puede encargar una a mano (sale hoy, con tema e idea), borrar las futuras y reintentar fallos.

## Línea del tiempo del arte (juego)
- Javier, 2026-11-18. Cinco obras famosas que se colocan **una a una** en la línea del tiempo (la primera se cuelga sola);
  acertar el autor entre 4 da +1. Máximo 9 puntos (4 colocaciones + 5 autores). Al fallar, la obra se coloca en su sitio igualmente.
- **Catálogo propio** `Seed/linea-arte.json` (86 obras de dominio público, s. XV-XX, imagen de Wikipedia con licencia libre),
  separado de las obras de los domingos. Imágenes bajadas y guardadas en `adjuntos/linea` la primera vez.
- **Una partida por semana** (lunes a domingo), las mismas 5 obras para los dos para poder comparar (`JuegoPartida` con
  Juego = "linea" y Fecha = lunes). Javi juega sin límite. Enlace en Juegos y en Arte.
- Presenta **BriskaBird pintora** (`img/briska-pintora.png`: BriskaBird con boina granate y pincel) con frases graciosas y ladridos.
- **Álbum del museo** (`/Juegos/LineaAlbum`, Javier 2026-11-18): las obras ya jugadas quedan para verlas después, en orden
  cronológico, con año, autor y un texto breve. Solo semanas con la partida terminada (Javi ve también las de Raquel).
  El texto es el resumen de Wikipedia en español, recortado y guardado en el seed (`texto`, `wikiEs`), con enlace a Wikipedia.

## Historia con guasa (línea del tiempo de la historia, juego)
- Javier, 2026-11-29: otra línea del tiempo, con 6 momentos históricos, cada uno con imagen y en tono gracioso.
  Primo de la Línea del arte (`/Juegos/Historia`, `LineaHistoria`, `linea-historia.js`): por cada momento, una pregunta
  de curiosidad con 4 respuestas (+1) y luego se coloca en la línea (el primero va solo, sin punto). Máximo 11 puntos.
  **El año no se enseña hasta colocarlo** (Javier, 2026-11-29: si se adivina antes, colocarlo no tiene sentido).
  Las preguntas están en el seed (`pregunta`, `respuesta`, `trampas`): las respuestas falsas son de broma pero creíbles.
- Catálogo propio en `Seed/linea-historia.json`: 66 momentos de la escritura (3200 a. C.) al Muro de Berlín. Cada uno
  lleva un texto con guasa (verídico, apto para los niños, sin hacer chistes de tragedias) y una imagen de Commons
  de dominio público o CC0. Las imágenes se bajan a `adjuntos/historia` la primera vez que se piden.
- Las mismas reglas que la del arte: una por semana (Juego = "historia", Fecha = lunes) y los mismos 6 para todos.
  Javi y los niños juegan sin límite. Presenta BriskaBird historiadora (`img/briska/briskabird.png`).

## Importar la lista de Alexa
- Javier, 2026-11-18. Amazon no deja a apps externas leer las listas de Alexa (desde 2024), así que se **pega** el texto
  (copiado de la app de Alexa o de amazon.es) en `/Menu/Importar`, o se **comparte** hacia la app (share target del manifest).
- Antes de añadir se revisa: zona automática (`ZonaAuto`), cantidad leída («2 docenas de…», «x2», «(4)»), lo que ya está
  en la lista sale desmarcado; se ignoran cabeceras y botones copiados y todo lo que va tras «Completados».
- Se añade a la compra de la semana como productos extra (Manual).


## Teaser del adviento
- Javier, 2026-11-18: hasta el 1 de diciembre, a Raquel le sale un vídeo durante 2 s (Javier subió de 1 a 2 s) al entrar en la app, como
  mucho una vez cada 2 días (localStorage; antes 3), con «Something's cooking…» debajo.
- Fichero `wwwroot/img/teaser.mp4` (Javier pasó un vídeo, no un gif), en el repo; sin el fichero no sale nada. Javi lo previsualiza con `?teaser=1`.

## Portada del calendario de adviento
- Javier, 2026-11-30: «algo divertido y memorable» con su vídeo haciendo el tonto y el audio de su villancico.
  Es una experiencia dentro de la app, no un vídeo montado (`js/portada.js`):
  1. Un regalo que se abre al tocarlo; el toque arranca el sonido, que iOS no deja sin gesto.
  2. El vídeo de Javi (46 s) a pantalla completa, con guirnalda, nieve y rótulos al segundo: créditos y
     «Adviento 2026»; en la mitad muda, carteles de broma (el gorro, «artista invitado»).
  3. Pase de 7 cuadros navideños de dominio público con paneo lento y frases que presentan el calendario,
     sincronizado con el villancico (28 s).
  4. Final: «Eres lo mejor de mi vida. No podría quererte más. Javi ♥», con estrellas, corazones y el botón al calendario.
- **Los ficheros no van al repo** (es un vídeo familiar en el que sale un menor). Viven en `App_Data/portada/`
  (intro.mp4, intro.jpg, villancico.m4a, 1-7.jpg) y se sirven con `/Adviento?handler=Portada&f=…`, con login y rangos.
  Sin `intro.mp4` no sale nada. En producción hay que copiar la carpeta a mano a `/opt/love/App_Data/portada/`.
- Sale sola la primera vez a Raquel desde el 1 de diciembre (`localStorage` `portada-vista-AAAA`); después, botón 🎬
  en la cabecera del calendario. Javi la ve con `/Adviento?portada=1`, con el botón o sola en la vista previa
  (`?fecha=` desde el 1), una vez por sesión del navegador. El vídeo y el audio solo se
  bajan al abrirla.
- ffmpeg sacado de los .deb de Ubuntu a la carpeta temporal, sin instalarlo: sirvió para preparar el audio
  (fundido final), el vídeo (faststart) y los cuadros. La app sigue sin transcodificar nada.

## Tal día como hoy (efemérides)
- Javier, 2026-11-18: cada día, tres efemérides graciosas o muy llamativas. En la portada (/Amor) un esquema
  (año, emoji y una línea); al entrar (/Efemerides) un artículo breve de cada una, con humor si el hecho lo permite.
- Las escribe el agente (con WebSearch para verificar la fecha) y se guardan por **mes y día** (`Efemeride`): se
  reutilizan los años siguientes. `EfemeridesProgramador` cada hora encarga las de hoy y las de mañana si faltan
  (de una en una; tras un error espera 6 h). Javi puede pedir otras desde la página.
- Raquel no ve días futuros; puede ir hacia atrás.
- Javier, 2026-11-21: siempre una cuarta del mismo día de **1980** (año en que nació Raquel), la última, con la
  etiqueta «🎂 El año que naciste». Las guardadas sin ella se rehacen una vez cuando les toca (máx. 2 tareas por día).

## Bloques (Arkanoid) fuera del adviento
- Javier, 2026-11-21: el Arkanoid («Bloques») se abre ya en Juegos (`JuegosDiarios.Activos`), sin esperar a su
  casilla. En la portada, tarjeta de estreno hasta que empiece el adviento (todo noviembre). Para la casilla del
  día 13 se inventará otro juego.
- Frases del día de los juegos editables por Javi (`/Juegos/Frases`, de hoy a 14 días): se guardan en Config
  (`frase-juego:{juego}:{fecha}`); vacía o igual a la de la lista = la de la lista (Javier, 2026-11-21).
- Si la frase del día es de Javi y Raquel ya la ha jugado, ese día puede seguir jugando ese juego sin límite con
  **frases sorpresa** de la lista (una distinta por partida; `JuegosDiarios.FraseSorpresa`) (Javier, 2026-11-21).

## Los niños: Miranda, Aroa, Elsa, Marcos y Naia (su versión de la app)
- Javier, 2026-11-21: Miranda (nacida el 10/03/2015; alta, delgada, rubia y rizada; le gustan el baile, el
  maquillaje, los muñecos y YouTube; muy graciosa) tiene su propio PIN y solo ve su página (`/Miranda`: frase del
  día firmada «Papá» y acceso a los juegos) y `/Juegos`. Nada de lo de Raquel; sin teaser.
- Javier, 2026-11-22: **Aroa** (10 años; le encantan las guerreras del k-pop), PIN propio, lo mismo que Miranda:
  frase del día (firma «Javi») y juegos, con frases para su edad. Todo lo de cada niña (perfil para el agente,
  frases de juegos, de reserva, firma, semillas del crucigrama) en `Services/Ninas.cs`; la página es `/Hola`.
- Frase del día: la escribe el agente de 14 en 14 (`NinasService`, `TipoTareaAgente.FrasesNina`, notas
  «slug|14», en Config `{slug}-frase:yyyy-MM-dd`); divertidas y **no obvias** (nada cursi ni moralina). Si falta,
  una de reserva. Javi la ve y la cambia en `/Hola?nina=aroa&fecha=`. El día del cumpleaños (si se sabe), tarjeta.
- Juegos: Cifras fácil (objetivo de dos cifras que siempre sale exacto, sin reloj, botón de rendirse);
  crucigrama propio (banco `Seed/crucigrama-miranda.json`, semillas aparte, no compartido); Bloques/Globos/
  Comecocos con sus frases (`FrasesMiranda` en `JuegosDiarios`; las de Javi son solo para Raquel).
- PIN: nunca en el repo. `Pins:Miranda` si está al crear el usuario; si no, Javi lo pone en Admin › Config.
- Javier, 2026-11-22: **Elsa** (02/08/2014; deportista e inteligente; firma «Javi») y **Marcos** (26/11/2013,
  13 años; videojuegos y deporte; las frases le van dejando caer, sin sermones, que estudiar le renta; firma
  «Javi»). En el código siguen siendo «niñas» (`Ninas`, `EsNina`) aunque Marcos es chico.
- Javier, 2026-11-22: **Naia** (14/09/2012; firma «Javi»): humor de adolescente, nada infantil; perfil genérico
  hasta que Javier diga sus gustos.
- Javier, 2026-11-22: **todos los niños, acceso ilimitado a todos los juegos**: Duelo incluido, los diarios sin
  esperar al adviento y sin límite (tras la primera, frases sorpresa de su lista) y la Línea las veces que quieran.

## Tablas de multiplicar
- Javier, 2026-11-22: juego para aprender las tablas con gusto, pensado para el móvil (a partir de un HTML de
  ejemplo que pasó él): `/Juegos/Tablas`. Para las niñas, arriba del todo en Juegos; para Raquel (que se lo pone a
  Aroa en su móvil) y Javi, abajo del todo.
- Modos: Aprender (tabla con trucos al tocar y opción de tapar), Reto (15 preguntas, teclado en pantalla, rachas,
  BriskaBird cada 5 seguidas; lo fallado vuelve a salir a las 3 y sale más a menudo en partidas siguientes) y
  Relámpago (60 s, récord). Estrellas por tabla (dominio: +1 acierto, −2 fallo; 8/20/40) y niveles hasta
  «Leyenda de las tablas». Todo en el móvil (`localStorage`, clave por usuario), sin servidor.

## Arreglos del 2026-11-25 (lo que contó Raquel)
- Píldoras de francés: traducción al castellano plegada bajo el texto («🇪🇸 Ver en castellano»). Las nuevas la traen
  en el JSON (`traduccion`); las anteriores se la encarga `FrancesService.AsegurarTraducciones` al agente
  (`TipoTareaAgente.PildoraTraduccion`, en la ronda horaria del programador).
- Chips con radio dentro (Vocabulaire, Gastos…): `app.js` pone `.on` en la elegida, por si el navegador no tiene
  `:has()`; el input queda oculto pero no `display:none`.
- «¿Me dices algo?» del visor de arte: se guarda al dejar de escribir, al salir de la caja, al cambiar de paso y al
  irse (fetch `keepalive`), y dice «Guardado ✓».
- Duelo de Cifras: el marcador total es **por pareja** (de `DueloRonda.AId/BId`), no por jugador. Sigue habiendo
  una sola sala: dos duelos a la vez no caben.

## Secuencia navideña (Javier, 2026-12-01)
- Juego de memoria tipo "sequence memory": 9 adornos (3×3) de colores vivos; cada nivel la misma secuencia + 1 paso.
  Puntuación = último nivel completado. Briskanguro cruza la pantalla dando saltos cada 3-5 niveles (desde el 3) mientras
  se enseña la secuencia; solo despista, no se toca. `js/secuencia.js` + parcial `_Secuencia`.
- Zona Juegos (`/Juegos/Secuencia`): sin límite, récord en localStorage (`sq-record:{uid}`). Raquel lo ve con candado
  hasta el 5 de diciembre (`SecuenciaVista.Estreno`); Javi y las niñas, siempre.
- Casilla 5 (vale del masaje): `Datos {"secuencia": 5}` = hay que batir el récord 5 veces (la primera partida con
  nivel ≥ 1 ya cuenta como récord). Progreso en `Estado {"record","batidos"}`, lo guarda el servidor (`OnPostSecuencia`);
  sin ganar, el vale no se ve ni se puede canjear. Javi lo ve todo y su progreso solo va en sessionStorage.
  Se cambia la meta (o se quita el juego) editando el JSON de la casilla en Admin.

## «¡Elsa, detrás!» y los cuescos (Javier, 2026-12-14) — SECRETO hasta que Javier lo abra
- Regalo de Javier a Elsa (amigo invisible, viernes 18). Diseño en `.arq/borradores/elsa-detras.md`. Mientras esté cerrado, `Cuescos.Puede`
  es falso para todos menos Javi y todo da 404. El JS, el CSS y los dibujos están en `Seed/detras/` y los audios en `Seed/cuescos/`, **nunca
  en wwwroot**. Se abre y se cierra en `/Juegos/Detras`, en el panel de Javi (también la frase del paquete y oír todos los cuescos).
- **Reglas** en `Services/DetrasMotor.cs` (sin red) y **sala** en `Services/Detras.cs` (SSE + POST, 20 pasos por segundo, una sola mesa).
  El equilibrio se mide con `tools/detras` (`-- ajusta` busca el aguante de la pinza para que Elsa gane el 60 % contra la máquina). **Al tocar
  cualquier tiempo o regla, volver a pasarlo.** Entre rondas se ayuda un poco a quien ha perdido, más a Elsa.
- **Campo grande** (Javier, 2026-12-15): ovalado, 1 de ancho por 1,5 de largo, y Elsa corre a 1,3 por segundo (con polvo y la escoba
  arrastrando). Desde el centro llega justa a los de los lados; a los demás tiene que ir. La cámara usa la misma escala en los dos ejes y
  encuadra siempre a todos. Para compensar: carga de 3 s y nube de 1,5 s.
- La escoba: tarda según la distancia y no pasa del círculo amarillo. Un cuesco recién soltado aún delata medio segundo. El amago con la
  escoba ya en el aire también engaña.
- Comentarista en `DetrasFrases.cs`. Una sorpresa por ronda (fabada, luz, ventilador), en orden al azar, del segundo 20 al 40.
- Desbloqueos: de 2 a 3 por partida; a Elsa le quedan copias de lo que confisca. «Silencioso pero letal» (nombre literal de Javier), el último:
  no suena, la nube casi no se ve y carga un 50 % más lento. De prueba (cerrado) no se guarda nada.
- Cuescos: solo audios CC0 o de dominio público con la licencia anotada (`Seed/cuescos/LICENCIAS.md`). Se masterizan para altavoz de móvil.
- **Sintetizador de cuescos** (Javier, 2026-12-17: «que suenen a pedo de verdad»): `Seed/detras/pedos.js`, una receta por cuesco (pulsos
  irregulares de 20 a 500 Hz con temblor, resonancias, saturación, ruido húmedo y chasquidos). Sin graves por debajo de 150 Hz, que el móvil
  no da. Se preparan antes en un Worker. Javi elige en su panel, para cada uno, grabación, sintetizador o los dos (`cuescos:sonido`; por
  defecto, sintetizador). El Salón oye lo elegido (`Seed/cuescos/n-{id}.mp3`, que sale de `tools/cuescos/sinte.js`). Al cambiar una receta,
  volver a generar esos MP3.
- Sonido en iPhone: `navigator.audioSession.type = 'playback'` y un `<audio>` de silencio en bucle al primer toque, para que no lo calle el
  silenciador. Compresor y limitador al final, como mucho tres cuescos a la vez y rampas sin chasquido.
- **Antes de automatizar descargas de una web, leer su `robots.txt`**: Freesound y OpenGameArt no admiten agentes como Claude.
- **Pedos reales** (Javier, 2026-12-17: los sintetizados «no son muy buenos»): 14 cuescos tienen versión «Real» (`r-{id}.mp3`, de
  Mixkit y SoundBible, licencia libre sin atribución obligatoria; detalle en `Seed/cuescos/LICENCIAS.md`), y es la que suena por defecto.
  Javi puede cambiarla en su panel. Pixabay veta a ClaudeBot; los de SoundBible con CC BY no se usaron.
- **Cuesco libre en «¡Elsa, detrás!»** (Javier, 2026-12-18): los 28 se pueden llevar desde el principio, «Silencioso pero letal» incluido;
  desbloquear y los logros solo cuentan para la colección del Salón («coleccionado», no «permitido»). En partida, ◀ ▶ a la izquierda de
  APRIETA: suena un adelanto flojito solo en tu móvil y se manda (`k: 'cuesco'`, válido en cuenta, ronda y entre rondas; apretando, no).
  Lo confiscado sigue confiscado hasta el final (sale tachado); al confiscar, Elsa te pone uno al azar que no sea el letal.
- **Campo grande en «¡Elsa, detrás!»** (Javier, 2026-12-18): el campo mide 1,2 × 2,2 de radio y Elsa corre a 0,5/s: a los de las puntas tarda
  ~2–2,5 s (carrera + escobazo) y a los de los lados ~1 s. El alcance (1,34) sigue llegando justo a los de los lados desde el centro. La
  cámara de los rivales se inclina hasta 45° menos si así el campo se ve mayor (siempre te ves en la mitad de abajo). Pinza reequilibrada
  con `tools/detras` (`ajusta 58`): Elsa gana 55–59 % de 2 a 6 rivales.
- **BriskaPedorra** (Javier, 2026-12-18): Briska con aureola, escoba en el regazo, nube verde y la cola como hélice (`tools/briskas/taller.js`,
  `pedorra`; imagen en `Seed/detras/pedorra.webp`, servida solo a quien puede ver el juego). Se gana **llevando la escoba y ganando** la
  partida (como rival, no), una vez por persona; podio con «¡BriskaPedorra es tuya!». El día siguiente (Madrid) a la **primera partida de
  Elsa** (`cuescos:primera-elsa`) sale de regalo para quien aún no la tenga, hasta el 6-1-2027. En el Salón: «Ganada a escobazos» o
  «Regalada» (`briskas:pedorra:{id}`). Secreta como el juego: ni Salón, ni récords, ni total, ni noticias hasta que Javi lo abra.

## Briska Noel y los regalos para toda la casa (Javier, 2026-12-14)
- Una Briska especial de regalo (`noel`), la misma para todos pero **cada uno con su cara**: «Briska {nombre} Noel», con su frase. Cuenta
  como una en el salón. Para los siete de la familia; invitados, no. No gasta tirada ni límite del día. Hasta el 6 de enero.
- Al entrar sale el paquete cerrado; se desbloquea al abrirlo (`Regalos.Abrir`). Con «Luego» vuelve a salir al día siguiente.
- **Los avisos de regalo salen de uno en uno** (casa → Bripulgosa → tiradas de Raquel) y nunca encima de un juego ni del calendario:
  `Regalos.PaginaConAvisos` (en Juegos, solo la portada y Récords). Vale para los tres.
- Una sola noticia en Récords, la pone el primero que lo abre.
- **Otro regalo**: la Briska en `Briskas.Especiales`, su imagen y una línea en `Regalos.Lista` (id, fechas, Briska, textos).
- Las caras (`Seed/pensar/img/noel-*.webp`) se sirven solo con sesión de la familia (`/Juegos/RegaloCasa?handler=Imagen`).
- El salón cuenta todas (`Briskas.Total`, 18), también las especiales, igual en Bloques, en Récords y en la ventana del dado.

## Los mil besitos (Javier, 2026-12-14)
- Las mañanas en que Javi le da mil besitos a Raquel antes de levantarse. **Los besos los da él**; ella toca y los recibe. Tierno
  y divertido, nada picante. Unos 3 minutos, no se puede perder. `js/besitos.js` (ajustes en `AJ`, sucesos en `GUION`),
  `css/besitos.css` (prefijo `be-`), dibujo SVG propio en `_BesitosEscena.cshtml`, servidor en `Services/Besitos.cs`.
- **Frases de Javi, literales** (`Besitos.Frases`, `FraseMordisco`, `GritoMordisco`): no se corrigen ni se ponen otras en su boca.
- Casilla 15: `Datos {"besos": 1000}` = el vale se gana con el juego; `Estado {"ganado": true}`. El arreglo de una vez
  (`migr:dia15-besitos`) solo añade «besos»; si la casilla ya estaba abierta, el vale cuenta como ganado. Si el juego no arranca, a
  los 7 s sale un enlace para ver el vale (sin JS); si pasan 45 s sin besos, también dentro del juego.
- `Config["besitos"]` = mañana a medias, mañanas y total de Raquel, que suma para siempre. Lo de Javi no se guarda; él tiene un
  botón «+100 (prueba)».
- En Juegos, solo Javi (siempre) y Raquel (desde que lo gana). Los niños e invitados, ni por URL. Fuera de Récords, noticias y dado.

## Squishy Mullidito®, edición Raquel (Javier, 2026-12-23)
- Raquel es mullidita y Javi la usa de squishy. Tierno, gracioso y un poco pícaro, **nunca explícito**: los muñecos van siempre en
  pijama y las chichitas son los michelines y la barriguita, mote cariñoso. Ni una broma sobre peso o talla.
- **Solo Raquel y Javi** (`Squishy.Puede`), ni niños ni invitados, ni por URL. Fuera de Récords y noticias. Todos los textos están en
  `Services/Squishy.cs` y llegan por JSON; `js/squishy.js` y `css/squishy.css` (prefijo `sqm-`) son públicos y no llevan ninguno privado.
- Las frases grandes de Javi son **las de «Los mil besitos»**, ninguna nueva. Las opiniones de la caja las firma él en broma.
  El Javi de juguete no habla: solo hace ruidos, y lo demás lo cuenta «la etiqueta».
- Combo legendario: abrazo → besito → mordisquito → chichitas (el orden de las instrucciones). El primero de Raquel da **una tirada del
  dado, una sola vez**; si ese día ya no caben más Briskas, queda para otro combo.
- `Config["squishy"]` = lo de Raquel; lo de Javi no se guarda. El aviso de su portada se quita al abrir la caja, no al entrar.
- Dibujo en `_SquishyEscena.cshtml` (cabezas de los besitos, cuerpos propios). El JS lee los trazos y mueve cada punto con muelles (`AJ`).

## Bolas de Navidad (Javier, 2026-12-01)
- Juego de seguimiento de objetos (tipo "multiple object tracking"): unas bolas brillan doradas 2,3 s, luego todas
  iguales se mueven rebotando y al pararse se tocan las doradas. Nivel n: seguir 2+⌊(n-1)/2⌋ de 2·seguir+2 bolas,
  más rápido y más rato (`nivelDe` en `js/bolas.js`). 3 vidas por partida; fallar repite el nivel.
- Distracción: Papá Noel (`img/papanoel.svg`) se asoma por la izquierda, la derecha o abajo con un bocadillo y
  "jo, jo, jo", desde el nivel 2 cada 1-2 rondas, a mitad del movimiento.
- Zona Juegos (`/Juegos/Bolas`): récord en localStorage (`bo-record:{uid}`); Raquel con candado hasta el 13-dic.
- Casilla 13: `TipoCasilla.Bolas` (sustituye al Arkanoid, que ya jugó en Juegos; el Arkanoid sigue en Juegos), conserva
  la letra U. `Datos {"meta": 5}`: superar el nivel 5 la resuelve (`ComprobarBolas`). Migración en SeedService solo si
  el día 13 sigue siendo Arkanoid sin resolver.

## Rasca con historia: El caso de la estrella robada (Javier, 2026-12-01)
- Fuera del adviento: aviso propio en Para ti (`/Misterio`). Tema: la estrella del árbol robada; premio final, una
  carta de Javi (Admin › Misterio, en `Config["misterio-carta"]`).
- Historia fija en `Seed/misterio.json` (8 capítulos: 3, 7, 10, 14, 17, 21, 26 y 30 de diciembre; fechas editables ahí).
  Cada capítulo: texto → decisión entre 2 caminos (no se puede cambiar) → tarjeta dorada que se rasca con el dedo
  (pista + extra: mini-vale en los capítulos 2, 4 y 6, guasa en el resto) → «lo que pasó». Los caminos dan pistas
  distintas pero cada camino descarta a los mismos sospechosos, así que siempre se puede resolver.
- Culpable: Javi (P. N. = «Perdidamente eNamorado»). Acusar mal da un final de risa y deja reintentar.
- Capítulos en orden (no se puede hacer uno sin terminar el anterior); se pueden ir recuperando si se atrasa.
- Estado de Raquel en `Config["misterio-estado"]`; Javi lo ve todo como vista previa sin guardar (empieza de cero).
  Mini-vales canjeados salen en el aviso de Admin. Admin › Misterio: carta, progreso y reiniciar.

## Ping pong para dos móviles (Javier, 2026-12-01)
- Cada uno en su móvil (`/Juegos/PingPong`). Una sola sala en memoria (`Services/PingPong.cs`, singleton), como el Duelo.
- Red: bajada por SSE (`?handler=Canal`, cabecera `X-Accel-Buffering: no` para que nginx no lo acumule, latido cada
  15 s) y subida por POST (`?handler=Enviar`). Sin websockets (el nginx de producción no los pasa).
- El servidor solo reenvía y arranca/cierra partidas. La física es de cada móvil: quien recibe la bola decide si la
  devuelve («golpe» con posición, velocidad y efecto; el otro sigue la misma trayectoria adelantándola su latencia) o
  pierde el punto («punto»). La bola espera en la pala del otro hasta su mensaje (nunca se ve atravesarla).
  Coordenadas de mesa = las del jugador A; B lo ve girado 180°. Saca quien pierde el punto. A 7 puntos.
- Extras: efecto al mover la pala al golpear, la bola acelera en cada golpe y desde 8 seguidos es de fuego; caca de
  Briska cargada cada 10 s (la pala brilla con 💩 y el otro lo ve), si le da al otro su pala se encoge, se pringa y va
  lenta 4,5 s; emojis; frases tras cada punto; «bola de partido» con latido; Briska árbitra ladra en cada punto;
  castigo de broma sorteado para quien pierde y histórico de victorias por pareja (`Config["pingpong:{a}-{b}"]`).
- Si alguien se desconecta más de 6 s, la partida se anula. Aviso «¡te espera!» en la tarjeta de Juegos.

## Bloques: Aventura y Salón de la BriskaFama (Javier, 2026-12-01)
- `/Juegos/Bloques`: modo **Aventura** (todas las pantallas seguidas; si se pierden todas las vidas, vuelta a la 1;
  cada pantalla superada devuelve una vida, hasta 5) y **pantallas sueltas**. La partida con frase (casilla y diaria)
  sigue siendo las 2 primeras pantallas. Mismo motor (`arkanoid.js`, `D.modo` = frase | aventura | suelta).
- Sin frase, BriskaBird suelta **premios** que se cogen con la pala: 🦴 pala larga 15 s, 🍪 bola lenta, ❤️ vida extra.
- Pantalla 3 «El regalo de Briska»: diseño propio al estilo clásico (no copiamos pantallas del juego original):
  plata de 2 golpes y oro irrompible con huecos. Se irán añadiendo pantallas a `PANTALLAS`.
- **Salón de la BriskaFama**: colección fija (`Services/Briskas.cs`; imágenes hechas por Javi en
  `wwwroot/img/briska/premios/{id}.png`, nada se genera al vuelo). Al completar la aventura se tira un dado en el
  servidor: solo con un 6 entra la siguiente Briska. Las que faltan salen como «?». Por persona (`Config["briskas:{id}"]`).
  BriskaBird y Briskanguro (las de los juegos) están en el salón para todos desde el principio (Javier, 2-dic).
- Imágenes del salón (2026-12-01): las 7 primeras las dibujó Claude (cabeza de `briskabird.png` + cuerpos en SVG,
  `tools/briskas/taller.js`), en WebP de 280 px (~20 KB cada una). Javier pidió que sean graciosas y bonitas, y una
  Briskageko porque les encantan las salamandras. Orden de desbloqueo: cachas, geko, filósofa, leona, astronauta,
  sirena, superheroína; luego (2026-12-01) axolote, reno, unicornio, chef, pirata y bailarina.
- **La escalera de Briska** (Javier, 2026-12-06): hasta **3 Briskas nuevas al día** (antes 1), cada una más difícil.
  1ª: que salga la cara de Briska (1/3). 2ª: además, que Briska no se coma el dado (se libra 3 de 4: 1/4). 3ª: además,
  que no llame el cartero (no llama 4 de 5: 1/5), porque Briska sale a ladrar y la nueva se escapa. Lo decide el
  servidor (`Briskas.Tirada(nivel)`, contador `Dados.N` del día) y `dado.js` lo cuenta con suspense, prueba a prueba.
- **La tirada del día** (2026-12-28, «tienen que tocar más Briskas»): una por persona y día por haber jugado a lo que
  sea (gane o pierda). «Jugar» lo mira `dado.js` en
  cualquier página de juego (ocho toques, o seguir veinte segundos tras el primero): un juego nuevo no tiene que hacer
  nada. Tarjeta en Juegos: apagada hasta jugar, encendida para tocarla; caduca a medianoche. Cuenta para
  el máximo de 3 y para la escalera. Orientativo: casi a diario, 2-3 Briskas por semana (`Marcas.TiradaDelDia`).
- **Hornada 3 del dado** (2026-12-28, Javier dio vía libre para que no se acaben en un mes): 12 más, al final del orden
  (25 en total con las del dado): bombera, jardinera, DJ, detective, surfista, ninja del sofá, abuelita, doctora, vaquera,
  maga, cartera (guiño al cartero del dado) y pintora.
- **El dado ya no tiene números** (Javier, 2026-12-28): seis caras dibujadas (`dado.js`, `Briskas.Caras`): dos Briska
  (ganan), dos caca, una croqueta y un calcetín. Cada cara mala tiene sus frases. Ningún texto habla de «un 6».

## Salón de la Fama (Javier, 2026-12-14)
- Sustituye al Salón de la BriskaFama (el dado conserva su nombre): `/Juegos/Salon`, `?de=slug` para visitar a otro. Una sala
  por colección; nada se guarda aquí, cada una se lee de donde ya está (`Services/Salon.cs`).
- Las salas dependen de **quién mira**: lo que uno no puede abrir no sale ni suma en el recuento. Invitados: solo el suyo, con
  Briskas, puzzles y bolsillo.
- Marrones: solo qué cartas tiene cada uno; el texto y el nombre los lee quien ya la tiene (o Javi y Raquel).
- La sala de Cuescos solo la escribe el servidor para quien `Cuescos.Puede`: su CSS y su JS van dentro del parcial, no en wwwroot.
- Los dibujos de `img/briska/bolsillo/` salen de los sprites de `js/bolsillo.js`.

## Hundir la flota (Javier, 2026-12-01)
- Para dos móviles (`/Juegos/Flota`), mismo canal SSE + POST que el ping pong, pero aquí **el servidor es el árbitro**
  (`Services/Flota.cs`): guarda los dos tableros, valida colocación y disparos y manda a cada uno solo su vista
  (nadie puede ver los barcos del otro). Recargar la página no rompe la partida.
- Tablero 10x10; flota navideña: trineo 5, barco turronero 4, lancha croqueta 3, submarino de Briska 3, patito de goma 2;
  los barcos no se tocan. Colocación al azar y luego tocar para elegir/girar/mover. **Si tocas, repites.**
- **Olfato de Briska** (1 por partida): cuenta las casillas de barco sin tocar en un 3x3 y pasa el turno.
- Emojis, frases, castigo sorteado (lista común con el ping pong) e histórico por pareja (`Config["flota:{a}-{b}"]`).
- Una sola mesa: si ya hay dos jugando, el tercero ve «Ahora mismo están jugando…» (también en el ping pong).

## Récords de la casa y dado diario (2026-12-02)
- Juegos › Récords: podio y medallero (🥇3 🥈2 🥉1 por juego, 👑2 por ir ganando un duelo), ficha de cada uno
  (Briskas x/15, partidas, racha, dados, juego favorito), duelos cara a cara, clasificación juego a juego, curiosidades y noticias.
- Récords en el servidor (`Services/Marcas.cs`, `Config["marcas:{id}"]`); diarios/semanales salen de JuegoPartidas.
  Lo que había en el móvil se importa una vez (se queda el mejor).
- **Briskas también con otros juegos**: cada juego da **una tirada al día** al cumplir su reto (secuencia nivel 7, bolas nivel 4,
  aventura completa, cifras exacta, tablas 20, frase acertada en los diarios, ganar ping pong o flota) y **como mucho una Briska
  nueva al día** → coleccionarlas lleva semanas. La aventura pasa a ser una tirada al día como los demás.

## Briska de bolsillo (Javier, 2026-12-04: «un juego tamagochi con Briska… completo»)
- Mascota virtual del género clásico, pero con **diseño propio** (no copiamos el aparato ni los dibujos de ningún juego):
  una caseta de madera con tejado rojo, placa «BRISKA», pantalla LCD de 48×32 dentro de la puerta, 8 iconos y tres
  botones-huella A/B/C. Dibujos de píxeles hechos a mano en `js/bolsillo.js` (bebé de frente, cachorro, joven y adulta de lado).
- Cada uno tiene su Briska (`Config["bolsillo:{id}"]` = {rev, e}). La simulación va en el móvil, minuto a minuto y con
  semilla; el servidor solo guarda. «rev» evita que dos móviles se pisen (409 → se queda lo último).
- **Ciclo semanal** (Javier, 2026-12-14): nace el **lunes a las 17:00** y se despide el **domingo a las 19:00**, hora de Madrid.
  Bebé el lunes, cachorro martes y miércoles, joven jueves y viernes, adulta el fin de semana (cambia a las 8:00). Las fechas y
  la hora las pone el servidor (`Services/CicloBriska.cs`), nunca el reloj ni la zona del móvil.
  - Del domingo al lunes hay huevo, sin pulsar nada. Dar calor = nace con un corazón de ánimo de más (máx. 1).
  - Nace y se despide **delante de ti**; si abres más tarde, la vida cuenta desde que abres. Sin Briska (o si se fue con la
    abuela): de lunes a miércoles nace al abrir; de jueves a domingo, huevo hasta el lunes.
  - Edad: 1 mes, 4 y 8 meses, 1 año, 18 meses, 2 y 3 años (una por día).
  - Ajustes en `AJ2`, pensados para 3-4 ratos al día con colegio: los caprichos esperan 4 h y la luz 2 h. Perra guía: hasta 7
    descuidos y educación 3 (2 si nació el martes o el miércoles). Glotona: premios ≥ 9.
  - **Las Briskas de 11 días** vivas el 14-12 acaban con sus reglas (`AJ1`, estado `v:1`), como tarde el domingo 20 a las 19:00, y
    su huevo es para el lunes 21. El servidor no deja que un móvil con el JS viejo pise un estado nuevo ni abra huevos.
- **Hornadas** (Javier, 2026-12-14): cada semana, una gracia nueva. El número es común a toda la casa (la 2 es la del 14 de
  diciembre de 2026, la 3 la del 21…) y se acumulan: las tiene todas quien críe una Briska esa semana, aunque sea la primera.
  Tabla `HORNADAS` en `js/bolsillo.js` (número, nombre, pista) y `tiene(n)` en el código. Cartel al nacer y pista de la
  siguiente al despedirse.
  - **2, «Briska en color»**: mismos dibujos de 48×32 con letras de color (`SC`, `PAL`), Briska negra con borde claro para que
    se vea siempre, habitación con ventana (amanece, día, tarde y noche), nieve en invierno y árbol del 1-12 al 7-1. Al ganar la
    pelota, baile con villancico tradicional y gorro de Papá Noel (en Navidad). La de la hornada 1 sigue en la pantalla verde.
- Duerme de noche (luz que apagar). Hambre, ánimo, cacas, enfermar, caprichos (educar), descuidos (llamada sin atender 15 min).
  Adulta según cuidados: perra guía, modelo, glotona o trasto. Final: perra guía → se gradúa; si no → casita del campo; las dos
  dan la tirada del día del dado. Muchas horas con hambre/ánimo a cero (16 despierta) o un día malita → con la abuela (sin muertes).
- Minijuego propio: atrapar la pelota en 3 carriles. La tarjeta de Juegos avisa «¡te llama!» / «¡está naciendo!» / «¡se despide!» (el móvil
  guarda en `prox` cuándo pedirá algo). Abajo: tus generaciones y las Briskas del resto de la casa.

## La Gran Fiesta de Briska (Javier, 2026-12-05)
- Concurso de 3-8 móviles, una sola sala en memoria (`Services/Fiesta*.cs`, `js/fiesta.js`, `js/fiesta-duelos.js`).
  Alterna «¿Quién ha dicho qué?» (solo 3 por gala), duelos por parejas (impares: uno mira y apuesta), Disney y final
  «Todo o nada». Los duelos son el mismo reto con la misma semilla en los dos móviles; el servidor solo compara.
- Preguntas en `Seed/fiesta-quien.json` y `Seed/fiesta-disney.json` (títulos de España; la primera opción es la buena).
  No se repiten hasta agotarse (`Config["fiesta:usadas*"]`). Galas en `Config["fiesta:galas"]` para Récords.

## Duelos con varias mesas (Javier, 2026-12-06)
- Ping pong, Hundir la flota y Duelo de Cifras admiten **hasta 3 parejas a la vez** (`MaxMesas`/`MaxSalas` = 3).
  Al entrar te sientas con quien espere solo; si no hay nadie, se abre otra mesa. En la sala se ve tu mesa y las demás,
  con «Jugar con X» para irte con alguien que espera solo en otra (`Cambiar`, solo si nadie está en partida).
  Cifras: el reto lo acepta el primero que entra; con 3 duelos en marcha avisa de que esperes.

## Bripulgosa (Javier, 2026-12-06)
- Juego nuevo inspirado en el **salto cargado** de los juegos clásicos de pulgas, con diseño propio (no copiamos pantallas,
  enemigos ni aspecto de ninguno): Bripulgosa sube por el pelo de Briska (lomo → collar → coronilla → oreja) antes de que la
  alcance la espuma del champú antipulgas. Mantener = cargar, soltar = saltar; la zona pulsada (izq./centro/dcha.) da la
  dirección. Collar y coronilla son refugios (+8 s si te pilla la espuma). Gotas en la cabeza. Nivel fijo (semilla 2026).
- Juego libre con récord de tiempo (`Marcas.Solos` «bripulgosa», reto «llegar a la oreja» → dado). `js/bripulgosa.js`.
- **Regalo de domingo**: Bripulgosa es «fundadora» (en el salón de todos) y a cada uno le sale una vez un aviso de regalo
  (`Services/Regalos.cs`, `Config["regalo:bripulgosa:{id}"]`, del 6 al 20 de diciembre de 2026).
- **Tres pantallas** (2026-12-06) con el mismo motor (`js/bripulgosa.js`: tabla `PANT`, nivel + cámara vertical u horizontal +
  perseguidor + extras por pantalla; la física del salto es la misma en las tres y la pantalla 1 no cambia: semilla 2026 y ajustes):
  1 «El baño» (`bripulgosa`), 2 «¡La aspiradora!» (`bripulgosa2`, reto «llegar al plato»: salón con sofá y cojines trampolín,
  mantas que ondulan, pelota que rueda, hueso que chirría, migas −1 s, bostezo de Briska = viento hacia atrás, calcetín = refugio,
  tramo final vertical por la pata de la mesa; nivel fijo a mano) y 3 «El paseo» (`bripulgosa3`, reto «llegar a la cabeza»: el
  lomo se mece a cada paso, ramas que barren, charco → sacudida (solo salvan los mechones fuertes y el collar), mano que acaricia
  con sombra de aviso, collar = refugio; persigue la lengua de **un perrazo del parque**; semilla 2027).
- Selector de pantallas en la portada: la 2 se abre al tener récord en la 1 y la 3 al tener récord en la 2 (lo decide el
  servidor con `marcas.FichaDe`); Javi las ve todas. Récord y dado por pantalla; en Récords salen como juegos separados.
- Cada pantalla se comprueba terminable simulando todos los saltos posibles desde cada plataforma con la misma física
  (`window.bripulgosa.salto`/`fijar`, plataformas móviles en sus dos extremos); guion en el scratchpad (`bp2/alcanza.js`).

## Murdokus para los niños (Javier, 2026-12-06)
- En Juegos (solo niños y Javi): los murdokus del adviento que Raquel ya ha resuelto (`ResueltaEl`). Cada uno juega con su
  progreso en `Config["murdoku:{u}:{año}-{día}"]`, sin tocar la casilla de Raquel; mismo tablero (`adviento.js`).
  No se enseña la presentación de la casilla (la escribió Javi para Raquel). Resolver da la tirada del día «murdoku».

## Murdokus «Casos de la casa» (Javier, 2026-12-06)
- Casos propios de la familia en `Seed/murdokus-casa.json` (id estable, título, dificultad fácil/media/difícil, protagonistas,
  caso, 3 categorías de 3 o 4 opciones con `cortos` para las cabeceras de las rejillas, 4-8 pistas indirectas, remate, solución,
  explicación). Los lee `Services/MurdokusCasa.cs` (singleton) y se juegan en `/Juegos/Murdoku/casa/{id}` (ruta añadida con
  `AddPageRoute`) con el mismo tablero y los mismos handlers que los del adviento; progreso en `Config["murdoku:{u}:casa-{id}"]`.
- Los puede jugar **toda la familia (Javi, Raquel y los chavales), nunca los invitados**: son detalles privados de la casa. Los del
  adviento siguen siendo solo para niños y Javi. Resolver da la tirada «murdoku» del dado (una al día, compartida con los del adviento).
- Tono: humor blanco y de familia; las notas y las anécdotas se mencionan con complicidad, nadie queda en ridículo y todos ganan.
  Nada de nombres de colegios ni datos que no nos hayan dado. Diseños propios.
- **Cada caso se comprueba con `tools/murdokus/comprobar.py`** (fuerza bruta sobre todas las asignaciones, pistas traducidas en
  `restricciones.py`): solución única, la del JSON, ninguna pista sola lo resuelve (deja ≥ 1/8 de las asignaciones) y todas hacen
  falta. Al añadir un caso hay que traducir sus pistas allí.

## Murdokus «Raquel y el santo de las cosas perdidas» (Javier, 2026-12-20)
- Saga de 3 casos con Raquel de detective (`"coleccion": "raquel"`, escalera propia). La becaria y su madre, sin nombre. Los tres
  se resuelven con la oración a San Antonio: la tercera categoría es la ayuda y el remate dice «apareció donde buscó rezando».
- Campo opcional `antes` (y `antes_titulo`) en cualquier caso: prólogo o interludio que se lee encima del caso. Estilo de
  lectura graduada: frases claras, ritmo, ironía suave.

## Murdoku «Raquel en Bournemouth» (Javier, 2026-12-22)
- Ficción inspirada en una escena vista en la playa: nunca sobre la persona real. Misterio inglés sin morbo (el «muerto» está vivo).
- Campo opcional `solo` (nombres de rol) en un caso: este lo ven solo Raquel y Javi, en lista, ruta y contador.
- Campo opcional `fotos` (`archivo` en `Seed/murdokus-img`, `pie`): se sirven por `?handler=Foto&n=` solo a quien puede jugar ese caso. Sin EXIF,
  matrículas ni gente. La iglesia de «la escalera» va sin nombre y su historia es inventada (el propio texto lo dice con guasa).

## Criptofrases de la casa (Javier, 2026-12-23)
- `Seed/criptofrases-casa.json`, `/Juegos/Criptofrases/{id}`, motor y JS del adviento. Solo Raquel y Javi; aviso en la portada
  de Raquel mientras le queden. Progreso `cripto:{u}:{id}`, tirada de dado «cripto». Habla Javi, con sus frases de siempre.

## Murdokus «Casos de película y de cuento» (Javier, 2026-12-09)
- 10 casos más en el mismo `Seed/murdokus-casa.json` con `"coleccion": "cine"`: Vengadores, Harry Potter, Crepúsculo, El Señor
  de los Anillos, Piratas del Caribe, Sherlock Holmes, Alicia, Caperucita, Ricitos de Oro y Cenicienta. Todos de 4×4×4: 4 «media»
  (6 pistas) y 6 «difícil» (7 pistas, con pistas «o… o…, pero no las dos» y «en X estaba A o B»). Textos propios (solo se usan
  los personajes), graciosos y locuaces.
- Cada colección tiene **su propia escalera** (`MurdokuModel.Escalera(casa, coleccion)`): los de película no bloquean ni quedan
  bloqueados por los de la casa. Mismos permisos (todos menos invitados), progreso `murdoku:{u}:casa-{id}` y dado.
- Convención de las pistas: «ni A ni quien llevaba X» implica que son personas distintas (así está traducido en `restricciones.py`).
- **El remate se enseña antes de resolver**: solo dice qué fila es la culpable (el sitio), nunca da pistas de quién.

## Cifras de los niños por edad (Javier, 2026-12-06)
- Sin reloj y siempre clavable, pero la dificultad sube con la edad (`NIVELES` en `js/cifras.js`, nivel desde `Cifras.cshtml`
  con `Nina.EdadEn`): ≤9 años 11-99; 10 (Aroa) 40-199 con 25/50/75; 11, 100-399; 12, 100-599; 13, 150-799; 14+, 200-999.
  Desde los 10 no vale sacarlo en un paso y desde los 12 hacen falta al menos 3 operaciones.


## Ping pong contra Briskabot (Javier, 2026-12-06)
- Un solo jugador, para todos (también invitados), en `/Juegos/PingPongBot`. Reutiliza la mesa, la física y el dibujo del duelo:
  `pingpong.js` con `data-bot="1"` no abre red, manda lo que enviaría a `window.PPBot.enviado` y recibe las respuestas del bot
  como si vinieran del otro móvil (`golpe`, `punto`, `caca`, `pringado`, `emoji`). El bot (`js/pingpong-bot.js`) juega siempre arriba (lado B), en coordenadas de mesa.
- **Diez rivales** (tabla `NIV`): Muñeco de nieve → Elfo becario → Rodolfo → Turrón con patas → Papá Noel en forma → Grinch → Reina de las Nieves → el perrazo del parque → Briskabot 3000 → Briska Suprema.
  Suben la velocidad de pala, el tiempo de reacción, el despiste al apuntar, la intención de mandarla lejos de la pala del jugador, las ganas de tirar cacas y de esquivar las del jugador; del 7.º en adelante se juega a 7 puntos (los demás, a 5).
  Ningún rival es perfecto: la pala nunca supera ~1,9 mesas/s (la bola llega a 2,3) y su despiste es aleatorio, así que se le gana con ángulos y efecto.
- El bot predice la bola con la misma `pasoBola` que el cliente (rebotes y efecto), coloca la pala con su despiste tras su tiempo de reacción y,
  si llega, devuelve con la misma fórmula que el jugador; si no, manda `punto`.
- **Récord** = rivales superados (formato «nivel», máximo 10). Cada victoria llama a `marcaJuego('pingpongbot', n)`; vencer al 5.º cumple el reto del dado.
  Solo se puede jugar contra los ya desbloqueados (superados + 1); si pierdes, revancha.

## Bripulgosa 2: primer obstáculo (2026-12-06)
- El sofa (altura 24) exige un salto de ≥77 % de carga con la distancia justa; a quien jugaba sin práctica no le dejaba pasar de ahí.
  Se añade un **puf** (x 44, altura 11) como escalón: suelo → puf → sofa. Regla para próximos niveles: el primer obstáculo no debe pedir más del ~50 % de carga.

## Bripulgosa 3: charco y mano más claros (2026-12-06)
- «Mechón fuerte» no se entendía: ahora es el **mechón dorado** (siempre brilla un poco; en el aviso del charco palpita y lleva ✋). Agarrarse da «¡Bien agarrada!».
- La mano antes solo empujaba y parecía no hacer nada: ahora **aplasta** (la pulga queda plana ~1,6 s, sin cargar ni saltar, con la espuma subiendo). En el aire, la clava contra el lomo.
- Regla general: cada peligro debe notarse en pantalla (aviso + efecto visible), no solo en el código.

## Briska rascándose el culo (Javier, 2026-12-06/07)
- Cruza la pantalla **por el medio, en un momento aleatorio entre 2 y 8 minutos** (la hora de la próxima salida se guarda en el móvil, `localStorage`, para que cambiar de página no la reinicie; cada móvil la suya). Tránsito de **unos 8 s**, a empujoncitos, sin decir nada: solo pasa.
- **Suena a rascarse**: ráfagas de ruido filtrado («frrt-frrt») en cada empujón, con balance según por dónde va; en silencio si el sonido de los juegos está en mudo (`gl-mudo`) o si el navegador aún no deja sonar.
- **Es un handicap de los juegos**: sale también en plena partida y estorba (tamaño ~180 px, por encima de todo), pero no recibe toques, así que no bloquea los mandos.
- **En pausa desde el 2026-12-14** (Javier): no sale en ningún sitio. Para que vuelva, descomentar su script en `_Layout.cshtml`.
- Dibujo estilo BriskaBird: perro sentado, patas traseras estiradas, patita levantada, **cabeza de perfil mirando al frente** (la del cartoon de referencia: la cara habitual de BriskaBird solo existe de tres cuartos, mirando al espectador), adelantada y baja, como empujando. Se genera con `tools/briskas/rasca.html` → `img/briska/rasca.webp`: silueta y luces del cartoon de referencia de Javier (imagen que NO está en el repo) en 4 tonos con trazo grueso; ojos y nariz conservan su color; rabo alargado en curva.
- Descartados: cuerpo dibujado a mano en SVG (dos veces: «horrible», «muy malo»), recorte tal cual con lengua/frases/rastro. **Para dibujar cuerpos, partir siempre de una referencia buena; el SVG a mano no da la talla.**
- Solo se salta con «reducir movimiento». Prueba: `?rasca=1` o `window.briskaRasca()`.

## Murdokus que se van abriendo (Javier, 2026-12-07)
- **Por usuario**: cada uno tiene abierto el primer caso y cada siguiente cuando ha resuelto todos los anteriores; los demás salen como «🔒 Caso secreto». Se aplica a los casos de la casa (orden: fácil → media → difícil, y dentro de cada una, como en el JSON) y, aparte, a los del calendario de Raquel (por día). El servidor también lo exige (un caso cerrado redirige a la lista).
- **Javi (admin) los tiene todos abiertos** para poder revisarlos.
- **Salen en el resumen de logros** (Juegos › Récords): cada ficha de «Cada uno» enseña «🔍 Murdokus resueltos» y hay una curiosidad «Detective de la casa» con quien más lleva. Se cuentan de las Config `murdoku:{usuario}:…` con `Resuelta`.

## Repaso de dibujos de Briska (2026-12-07)
- Javier: las dos primeras (briskabird, briskanguro) tenían más calidad que las del taller. Defectos comunes de las 15 posteriores: cuerpos de elipse o caja planos, brazos y piernas como salchichas rectas sin codo ni rodilla, patas de tres rayitas, un solo degradado de sombra para todo, adornos planos y sin reflejo, y algún recorte en los bordes.
- **Criterios para cualquier dibujo nuevo** (vara de medir: briskabird/briskanguro): trazo grueso uniforme; **sombra de celda** en el lado izquierdo/abajo y **luz** arriba a la derecha en cada pieza (no solo un degradado general); miembros con codo o rodilla y afilados; patas con cuatro dedos y luz en el dorso; torso tan ancho como la cabeza, con pecho y barriga clara; adornos con volumen, borde y reflejo; margen arriba (`arriba`) para gorros y cuernos y nada más allá de x=420; comprobar siempre con una hoja de contacto junto a las dos de referencia, sobre claro y oscuro.
- Herramientas en `tools/briskas/taller.js` (`forma`, `miembro`, `cinta`, `patita`, `zapato`, `sentada`); WebP a calidad 0,95 (30-50 KB, antes 65-97 KB sin pérdida).

## Invitados cerrados y Santi borrado (Javier, 2026-12-07)
- **Invitados cerrados de momento**: `PinAuth.InvitadosAbiertos = false` → el Login no enseña el botón «Entrar como invitado», `?invitado=true` y el alta (`OnPostInvitado`) dicen «Los invitados están cerrados de momento» y, si alguien tenía sesión de invitado, se le cierra en la siguiente petición (middleware de `Program.cs`) y va al Login.
  Para reabrir: ponerlo a `true` (el resto del código de invitados sigue ahí).
- **Santi borrado** (invitado, nunca de la familia) con una migración de una sola vez en `SeedService.BorrarInvitado` (marca `migr:borrar-santi`): usuario, partidas, píldoras, rondas de duelo, marcas/dados/murdokus, marcadores de ping pong y flota y sus noticias de récords.
  Las letras que puso en el crucigrama compartido se quedan. **Irreversible** una vez desplegado; la migración se aplica al arrancar la app en el servidor.

## Hundir la flota: escenarios (Javier, 2026-12-07)
- Cada mesa elige un **escenario** en la sala (los dos lo ven; al cambiarlo hay que volver a decir «listo»). Los datos viven en `Services/FlotaEscenarios.cs`: historia, flota propia, trucos, frases y «relatos» (hitos que el narrador cuenta durante la partida: inicio, primer tocado, primer hundido, media flota, último barco; `{a}` y `{d}` = quien dispara y quien recibe), epílogo de quien gana y de quien pierde y una frase al hundirse cada barco.
  El servidor valida la colocación con los barcos del escenario (6 barcos en los nuevos; uno de 1 casilla en la bañera).
- **Navidad de Briska** (el de siempre; trucos: olfato). **La bañera de Bripulgosa** 🛁: sábado de baño con Miranda y su gel, los barquitos de papel de Aroa, la cuenta de patitos de Elsa y Briska vigilando; flota de juguetes (patito gigante, barco de papel, esponja pirata, jabonera, cepillo-canoa, burbuja de Bripulgosa); trucos: *olfato bombardero* (Briska huele un 3×3 y suelta una bomba de espuma en una casilla de barco al azar) y *chorro de la ducha* (4 casillas seguidas). **Le Capitaine Croissant** 🎬: la película que Naia se inventó, con el reparto de la casa (Marcos prueba el cargamento, Elsa navega con calculadora, Miranda es la grumete, Aroa la nueva amiga, Briska la perra del capitán, Javi y Raquel productores); flota francesa (baguette, crêpe, croissant fantasma, caracol, macarón, pan perdido); trucos: *¡Probarlo todo!* (3 tiros al azar), *Calculadora de Elsa* (suma una fila entera) y *Explosión de cruasanes* (cruz).
- **Trucos**: una vez por partida cada uno. Tipos: olfato (3×3, cuenta), fila (cuenta), bombardero, cuadrado 2×2, cruz, línea de 4, azar (3 tiros). **Los de información gastan el turno; los de bombas, solo si ninguna da en barco** (como un disparo normal). Se resuelven en el servidor (nadie ve los barcos del otro) y llegan como un evento «poder» que el móvil anima casilla a casilla.
- Tono: humor de casa, nadie queda en ridículo (las notas de Naia son una película, no un suspenso) y se reutiliza lo que ya sabemos de la familia y de los casos de la casa. Para añadir un escenario basta con una entrada nueva en `FlotaEscenarios.Todos`.

- (2026-12-08) **Murdokus: progreso y solución individuales** (Javier: «si uno lo soluciona los demás ven la solución»). Comprobado en el servidor que la solución solo sale a quien lo resolvió (cada uno tiene su `murdoku:{usuario}:…`); además las páginas de murdokus van con `Cache-Control: no-store` para que un móvil o navegador compartido no enseñe a otro lo de un usuario anterior (caché/atrás del navegador).

## Más dados, sobre todo para quien lo tiene más difícil (Javier, 2026-12-08)
- Motivo: a Raquel le cuestan mucho los Bloques y casi no ganaba dados. Tres vías, para todos (ayudan sobre todo a ella):
  1. **Crucigrama resuelto → tirada del día** («crucigrama», una por día) para cada uno que haya puesto letras en un crucigrama que se resuelve hoy sin rendirse (`CruciCompartido`: se da en su primera consulta tras resolverse, aunque lo remate el otro).
  2. **Dado de constancia**: jugar hoy a **tres juegos distintos** (gane o pierda; cuentan los que pasan por Récords, las partidas diarias, los murdokus y el crucigrama) da una tirada extra («constancia», una por día). `Marcas.Constancia`, con la lista `Dados.P` de juegos del día.
  3. **Bloques con ayuda que se adapta** (`arkanoid.js`, por móvil y persona en `localStorage` `ak-ayuda:{quien}`): cada derrota sube la ayuda un nivel (máx. 3) y cada victoria la baja uno. Cada nivel = +1 vida, pala +14 % de ancho y pelota −8 % de velocidad (con tope de 3 niveles: de 3 a 6 vidas). Así se aprende sin que sea un regalo para quien ya los domina.
- Siguen valiendo las reglas de siempre: una tirada por juego y día y máximo 3 Briskas nuevas al día (la escalera de Briska).
- (2026-12-08) **Bripulgosa 2, final**: del taburete a la pata de la mesa había un salto casi imposible y, contra la pared del taburete, se rebotaba al suelo. Ahora el taburete es más bajo (22) y ancho, y una **pila de libros** es el escalón antes del primer nudo (ventanas de salto: cama→taburete 42 %, taburete→libros 44 %, libros→nudo 29 %; los nudos, 16 % como antes: difícil pero asequible).

- (2026-12-08) **Hundir la flota: barcos que se arrastran** al colocar la flota: se agarra el barco por cualquier casilla y se suelta donde cabe (verde si cabe, rojo si no; si no cabe, vuelve a su sitio). El toque sin mover sigue eligiendo/girando. En las casillas de barco `touch-action: none` para que arrastrar no desplace la página.
  **El mar cambia con el escenario** (`data-esc` en `#fl`): bañera con espuma y barquitos amarillos, y «mar de fromage» amarillo en la película; Navidad, el azul de siempre.
- (2026-12-08) **Nombres de los barcos visibles** (cambian con el escenario): leyenda al colocar (tocar un nombre elige el barco) y, en la batalla, las dos flotas con sus nombres y los hundidos tachados. Los temas de mar del escenario usan `:where()` para no pisar los estilos de barco, tocado y agua.

## Problemas de ajedrez (Javier, 2026-12-08)
- Juego nuevo en Juegos (`/Juegos/Ajedrez`, tarjeta «Problemas de ajedrez»): **3 niveles** = mate en 1 🐣, mate en 2 🦊 y mate en 3 🦉, **3 problemas por nivel para empezar** (9). Cada uno va resolviéndolos y se le marcan ✓.
- **Fuente pública**: base de datos de problemas de Lichess (CC0), `Seed/ajedrez.json`; los problemas se buscan allí (`tools/ajedrez/`). Se elige gente popular y muy jugada, de dificultad creciente (~750-950 / 900-1300 / 1300-1360).
- **Tablero blanco y azul, fresco** (casillas #f6fbff y #6fb1e8, fondo azul claro; piezas blancas con borde azul marino y negras azul noche). Las piezas son glifos de texto de ajedrez (♚♛♜♝♞♟ con selector de texto), sin imágenes.
- Reglas completas en el navegador (`js/ajedrez.js`: jaque, enroque, al paso, coronación; probado con las cuentas estándar de jugadas posibles y los 9 problemas terminan en mate). Se acepta la jugada del problema **o cualquier jaque mate**; si se falla, se deshace; hay «Una pista» (primero la pieza y luego la casilla) y «Otra vez». El que resuelve juega siempre desde abajo (se voltea el tablero con negras).
- Lo resuelto se guarda por usuario en `Config ajedrez:{u}` y cuenta para Récords («Problemas de ajedrez», número resuelto); resolver da la **tirada del día** del dado (una por día).
- (2026-12-24) **Nivel 5 «Gran maestro» 🐉** (1700-2100) y 3+ problemas más por nivel (28 en total). Sección **«Aprende»**
  (`/Juegos/Ajedrez/Aprende`, `Seed/ajedrez-aprende.json`): táctica y estrategia en 2-4 frases, también para niños, con
  «Pruébalo» si hay un problema de ese `tema`.
- (2026-12-08) **Ajedrez: cuarto nivel «Gana material»** 🦅 (horquilla, clavada y ensartada; 3 problemas, también de Lichess CC0, de ~1150 a ~1360): aquí solo vale la jugada del problema (no cualquier mate) y se acaba al terminar la línea. Los datos llevan `tipo` (`mate`|`material`) y `mates`.
  **Modo oscuro**: los colores del ajedrez son variables `--aj-*` con su versión oscura (`prefers-color-scheme: dark`): tarjetas azul noche, tablero azul algo apagado, y los textos de acierto/fallo claros.

- (2026-12-08) **En la familia no hay ningún Berto** (Javier). Era un personaje inventado: fuera de Bripulgosa 3 (ahora «un perrazo del parque», sin nombre), del ping pong (el 8.º rival es «El cartero veloz»), de la bañera de Hundir la flota (ahora es Briska quien vigila) y de los murdokus (un bóxer sin nombre del parque). **No inventar personas, mascotas ni nombres que Javier no haya dado.**

- (2026-12-08) **Invitados reabiertos** (Javier: para que los niños jueguen con sus amigos). Se llaman siempre **«I-Nombre»** (`PinAuth.PrefijoInvitado`): así nunca coinciden con nadie de la casa; los que ya existían se renombran una vez (`migr:invitados-prefijo`). Para cerrar otra vez: `InvitadosAbiertos = false`.
## La Ruta de Briska (Javier, 2026-12-08: «un juego nuestro de recursos y construir, muy cuidado»)
- Juego de mesa **original** para 2-4 móviles (`/Juegos/Ruta`): Briska se escapa por el barrio y cada uno sale a buscar lo suyo por
  un **mapa de 20 lugares unidos por 42 sendas** (nada de losetas ni de terminología de juegos conocidos). Diseño en
  `.arq/borradores/ruta.md` (§13 es el cerrado); datos en `Seed/ruta.json`; motor puro en `Services/RutaMotor.cs`; simulador en `tools/ruta`.
- **Sin Berto** (Javier): no existe en la familia. El pipicán es «del parque» y su misión es «La reunión del pipicán» (Briska y Javi).
- **Reglas cerradas con la simulación** (2000 partidas por tamaño, bots golosos, modelo de tiempo de Javier: 5 s tirada + 25 s decisión
  por turno, +40 s si hay comercio, +20 s por misión; 8 s por campamento colocado):
  | Mesa | Minutos (media / p50 / p90) | Rondas | Asientos | Personajes |
  |---|---|---|---|---|
  | 2 jugadores (3 campamentos, 12 puntos) | 20,3 / 19,8 / 27,8 | 8,2 | 51-49 % | 46-59 % |
  | 3 jugadores | 25,7 / 25,5 / 34,0 | 7,0 | 29-36-34 % | 30-38 % |
  | 4 jugadores | 25,3 / 25,2 / 33,1 | 5,0 | 27-24-22-27 % | 21-29 % |
  Cero bloqueos (ninguna partida sin fin). Objetivo de Javier: 3 jugadores ≈ 28-32, 4 ≤ 38, 2 ≤ 22, p90 (3) < 40. Sale algo corta de
  media en 3 (los bots ofrecen comercio casi cada turno, que es lo que más pesa en el modelo; los humanos tardarán más en decidir).
- Cambios respecto al borrador, y por qué:
  - **Dos dados del barrio** (producen los lugares con cualquiera de los dos números; doble si repiten) en vez de uno: con un d6 cada
    campamento produce 1 de cada 6 tiradas y la partida duraba 55-70 min. Con dos dados y **2 recursos por campamento de salida**, 25 min.
  - **Dos jugadores: 3 campamentos de salida y meta 12** (con 2 y meta 10, 30 min; con 3 y meta 10, 15: demasiado corta).
  - **Casa = 3 puntos** (2 más que el campamento) y cuesta 🍖🦴🎾🎾: con 2 puntos y 5 recursos nadie construía ninguna (0,0 por partida).
  - **Primera mitad de la mesa (asientos 1 en 3 jugadores; 1 y 2 en 4) con un recurso extra de salida**: en la colocación en serpiente el
    primero coloca primero y último, y ganaba el 25 % frente al 38 % del segundo; con el extra, 29-36-34.
  - **Poderes** reequilibrados (en el borrador Marcos ganaba el 76 % y Javi el 77 % en mesas de 2; Elsa el 15-22 %):
    Marcos: un recurso al azar al completar misión (antes +1 al recibir un recurso nuevo). Javi: croqueta con 😴 solo si el barrio no le
    dio nada. Elsa: 2×1 con Briska y +1 del que menos tiene cuando sus dados suman 7. Naia: el giro de guion es automático y sin límite
    (si su tirada no le produce nada, un dado se corrige ±1 para que sí). Aroa: regalo solo en tratos de su turno. Raquel: Briska no le
    quita y además le trae un recurso del lugar. Miranda: una senda gratis (con dos ganaba el 44-69 %).
  - **👃 Olfato**: en vez de mirar en secreto la carta de arriba, puedes cambiar una misión por otra del mazo (sin pantalla bloqueante).
  - **Reloj de turno 60 s** (antes 90).
- Lo que no cambia: campamento 1 pt (🍖🦴🧶), senda 🪵🎾, misión 3 pt (3-4 recursos + estar allí), 14 misiones con historia e insignia,
  Briska bloquea un lugar y se come 1 recurso al azar, 3×1 con Briska y 2×1 en la tienda donde acampes, máximos 5/3/12.
- **Pantalla y cliente** (`Pages/Juegos/Ruta.cshtml`, `js/ruta.js`, `css/ruta.css`; T3-T5): sala (chips de jugadores, elección de personaje con su poder,
  «listo», mesas con `pintaMesas` de app.js), partida con cabecera de jugadores (puntos, recursos, misiones), banda de turno con reloj (una sola
  transición CSS, sin bucles), dos dados del barrio con pips en CSS y el dado de Briska, narrador (`ru-relato`), mapa SVG (zonas casa/parque/nieve,
  42 sendas, 20 lugares con número, recurso y «2×1», anillo y ficha —huella o casa— del dueño, Briska como cabeza de perro SVG), ficha del lugar al
  tocarlo, mano de 5 recursos, 2 tarjetas de misión («¡Se puede!» cuando toca), barra de acciones (senda / campamento / casa / comerciar / cambiar
  misión u emoji / pasar) con **modos**: al tocar «Senda» se iluminan las sendas que puedes abrir y tocas una; igual campamento y casa; Briska y la
  colocación inicial iluminan lugares. Hojas inferiores para comercio (Briska o jugadores, contadores doy/quiero, a quién) y detalle de misión;
  tarjeta flotante con la historia al completar una misión; final con podio, recuerdos, historia de la partida y victorias del grupo.
- **Ligereza** (Javier): el CSS del juego va en `wwwroot/css/ruta.css` (solo se carga en esa página, sección `Head`); `ruta.js` mantiene el estado a
  partir del `estado` inicial y los deltas (`evs` + `sync`), y pinta solo lo que cambia (`pintaLugar(l)`, `pintaSenda(s)`, `pintaMano`…); el mapa se
  construye una vez. Sin librerías ni imágenes raster. Sonidos con WebAudio (mudo compartido `gl-mudo`) y vibración. Los elementos SVG se ocultan
  con la clase `ru-oculto` (los SVG no tienen `.hidden`).
- Pruebas: bots por HTTP (`scratchpad/ruta/bots.py`: partidas enteras de 2, 3 y 4 con reconexión, abandono y reloj) y `rivales.py` (bots que juegan
  contra un navegador) + capturas Chromium a 360 px en claro y oscuro.
- **Comercio** (T4): en tu turno, hoja «Comerciar» con dos pestañas. *Con Briska*: eliges qué das (se ve la tasa de cada recurso: 3, o 2 en tu
  tienda / Elsa) y qué recibes, al momento. *Con los demás*: contadores doy/quiero, a todos o a uno, y «Ofrecer» (30 s). La oferta la ve toda la mesa
  bajo la banda de turno: los destinatarios aceptan (si tienen lo pedido), dicen que no o hacen **contraoferta** (una sola, que el activo acepta o
  no); el que ofrece puede retirarla. Una oferta abierta alarga el reloj del turno hasta 40 s. El motor ejecuta siempre el trato desde el activo
  (`Trato(activo, otro, …)`), también en las contraofertas. Sin límite de tratos por turno; el regalo de Aroa, uno por turno.
- **Misiones y narrativa** (T5): tarjetas con lugar («📍» si ya llegas) y coste; al tocar, detalle con lo que da; al completar, tarjeta flotante con la
  historia, el recuerdo (insignia) y el premio (la ven todos; cada uno en su móvil). Los recuerdos se ven en la cabecera de cada jugador y en el podio.
  El narrador escribe una línea (`ru-relato`) con los dados de Briska (duerme, olfato, se escapa y a quién roba), las misiones y los turnos que pasa el
  reloj; todo eso y las construcciones forman la **historia de la partida** que sale al final (la guarda el servidor, una línea por hecho).
- **Arte y sonido** (T6): todo SVG/CSS propio y ligero: lugares como fichas redondas teñidas por recurso con emoji, número y «2×1»; zonas
  translúcidas (la casa, el parque, la nieve); fichas de huella (campamento) y casa; Briska como cabeza de perro (`#ru-perro`) que se desliza por
  el mapa con una transición; dados con pips posicionados por variables CSS; tarjeta de Juegos con el mismo perro en SVG. Sonidos WebAudio
  (dados, monedas, martillo, pasos, ladrido, campanas, victoria/derrota) y vibración; confeti del kit del adviento. Con `prefers-reduced-motion`
  se apagan las animaciones. Los emojis del mapa salen como cajas en el Chromium de pruebas (sin fuente de emoji): en el móvil se ven bien.
- **Final y récords** (T7): podio con recuerdos, historia de la partida y victorias del grupo (`Config["ruta:{ids ordenados}"]`, JSON id→victorias).
  Cada partida se apunta con `Marcas.Apuntar(id, "ruta", victoriasTotales, ganó)`: la Ruta entra en Récords como juego «victorias» (partidas
  ganadas) y el que gana recibe la **tirada del día** (reto «ganar una partida»); los demás cuentan para el dado de constancia.
  «Otra partida» devuelve a la sala con los mismos jugadores (misma mesa), personajes y listo de nuevo.
- **QA** (T8): partidas enteras por HTTP de 2, 3 y 4 bots (reconexión a mitad, abandono con la partida siguiendo, reloj de 60 s pasando el turno,
  revancha), rivales bot contra el navegador y capturas a 360 px en claro y oscuro de sala, turno, modo senda, comercio con Briska y con
  jugadores, oferta recibida y contraoferta, Briska en el mapa, misión, final, mesa de 4 y tarjeta de Juegos. Pendiente la prueba en móviles reales.
- **Tamaños finales** (T9): `js/ruta.js` 40 KB, `css/ruta.css` 16,5 KB (objetivo 15; se deja legible), `Seed/ruta.json` 20 KB (va dentro de la
  página una sola vez). SSE: «estado» completo ≈ 3,8 KB por jugador solo al conectar; después, lotes de eventos de ≈ 290 B de media
  (máximo visto 2,4 KB con la mano inicial). Servidor: un `Timer` para todas las mesas, estado en arrays de enteros, sin base de datos hasta el final.

- (2026-12-08) **Juegos: menú compacto** (Javier: «cuesta encontrarlos en el móvil, mucho scroll»). Por defecto, rejilla de fichas pequeñas (dibujo y nombre) en secciones: En compañía, Tú solo, Con Briska, Una partida a la semana y Para practicar. En las fichas solo salen los avisos que importan (`jg-badge urge`: ¡te espera!, ¡reto!, esta semana…); los «nuevo» se ven solo en detalles. El botón «☰ Detalles» vuelve a las tarjetas largas de siempre y se recuerda en el móvil (`localStorage juegos-vista`).

- (2026-12-08) **Fiesta: duelos de todos contra todos** (Javier: «a veces por parejas y a veces todos»). Normal: el 1.er duelo por parejas y el 2.º todos contra todos; exprés: al azar; con menos de 3 conectados, siempre parejas. En «todos» juegan todos el mismo reto y puntúa el podio: 🥇 +300, 🥈 +150, 🥉 +50 (×2 con puntos dobles); el resultado se descubre de abajo arriba. No hay apuestas (no mira nadie salvo los desconectados). Probado con 3 bots + navegador.

- (2026-12-08) **Ruta de Briska: manual gracioso** (Javier: «necesita unas instrucciones graciosas»). Sustituye al desplegable «Cómo se juega»: un `<dialog>` (`#ru-manual`) que se abre con 📖 en la cabecera (también a mitad de partida) y con el botón «Las instrucciones» de la sala. Lo «dicta Briska»: qué ha pasado, cómo se gana, el barrio, el arranque en serpiente, el turno paso a paso (dado de Briska 😴/👃/🐾), las obras con su coste, los poderes de cada uno con una broma sacada de su poder, y consejos. Las reglas que cuenta son las de `Seed/ruta.json` y `RutaMotor`; si cambian, hay que tocar el texto. `ruta.css` pasa a 18,7 KB (solo se carga en esa página).

- (2026-12-08) **Puzzle** (`/Juegos/Puzzle`, Javier: «algo complicado que se tarde días… ganar piezas»; eligió hacer los dos y dejar sus dibujos en el repo, `img/briska/puzzle/`). Premio: **Briska Socorrista**, nueva categoría `Briskas.Especiales` (no sale con el dado; se ve en el Salón como «Se gana terminando un puzzle»).
  - **El de la casa** (`PuzzleCasa`, Config `puzzle:casa`): la socorrista tumbada en 14×9 = 126 piezas, compartido. Cada partida terminada de cualquier juego (`Marcas.Apuntar` y `Marcas.Actividad`, salvo cuidar la Briska de bolsillo) da una pieza al azar de las que quedan, **máx. 5 al día por persona**. Cada uno pone las suyas; al poner la última, la socorrista para todos los que pusieron alguna. Aviso «🧩 N por poner» en la ficha de Juegos; el tablero se refresca cada 20 s.
  - **Rápidos**: 16/36/64 piezas (4×4, 6×6, 8×8) con cualquiera de los dos dibujos, contra el reloj; récords `puzzle16/36/64` (menos es mejor); el 36 y el 64 dan la tirada del día; **terminar uno de 64 da la socorrista**.
  - Piezas con pestañas de verdad dibujadas en canvas (`js/puzzle.js`, sin librerías): se arrastran a su sitio o se toca la pieza y luego su sitio; solo encajan en su sitio. «Guía» enseña la imagen en tenue; «Solo bordes» en los rápidos; «Acercar» (×2) en el de la casa para el móvil.
  - **Montajes graciosos** (Javier, 2026-12-26: «puzzles graciosos a partir del material que tenemos… o con las caricaturas»): solo material del
    repo, con `tools/puzzles`. Llevan las caras de la familia: en `Seed/puzzle`, servidos con sesión, nunca en wwwroot. Sin BriskaPedorra
    (secreta) ni las Briskas del dado (sorpresa del Salón).
    «Siete Noeles y una croqueta» no sale hasta el 6-ene-2027 (Javier, 2026-12-28; `PuzzleModel.Sale`).

## Caos familiar (Javier, 2026-12-11; antes «Elsa's chaos» y «¡Pelotazo!»)
- **Siete pantallas** (Javier, 2026-12-28): propias, nada copiado del juego de tirachinas original; de él solo la progresión (piedra
  grande, explosivos en cadena, pocos tiros que pensar). Cifras en `tools/tirachinas/LEEME.md`.
- **Nombre visible: «Caos familiar»** (Javier, 2026-12-11). Ruta `/Juegos/Pelotazo` e ids «pelotazo»/«elsa-N» se quedan.
- Juego de tirachinas con física, **propio**. Del género se copia la sensación de juego:
  - distancia larga lanzador-torre, con parábolas;
  - cámara con barrido inicial, zoom al apuntar y seguimiento del proyectil;
  - tirón, gravedad y masas;
  - daño por golpe y por caída, y derrumbes en cadena;
  - materiales frágiles, de madera y pesados;
  - torres finas con vigas apoyadas, varios pisos, tejados en A, y rivales dentro o encima.

  Nunca se copia la disposición de un nivel suyo pieza a pieza, ni sus pájaros, cerdos, nombres, dibujos, sonidos o
  aspecto (mismo criterio que Cacas al cubo). Cuando Javier pasa una captura de referencia, se sacan **medidas y
  rasgos** (proporciones, tipos de estructura, mecánicas) y la pantalla se diseña desde cero con otra disposición.
- **Tira un miembro de la familia y los rivales son las caras de los demás**, sin Briska. Las caras son las
  caricaturas de Marrones (`UrlCara`), en círculo con trazo grueso. Javi y Raquel son jefes, con corona y más grandes y
  duros. Al recibir golpes salen tiritas y mareo con estrellitas; al caer, «¡PUF!», confeti y estrellas. Nunca sangre.
  El tirador activo no sale de rival: si su cara está en el nivel, la sustituye Elsa.
- **Tiradores**: cada uno es un recorte de su caricatura de cuerpo entero tirando de la goma de un **tirachinas gigante
  de madera**, como en la imagen de Javier. Tiene un poder propio, que se usa tocando la pantalla con el balón en el aire:
  - Elsa: acelerón; está desde el principio.
  - Aroa: en picado (balón de plomo); se abre al superar la pantalla 1.
  - Naia: rebote; al superar la 2.
  - Marcos: el balón se parte en tres; al superar la 3.
  - Miranda: balón gigante; al superar la 4.

  Superar una pantalla es tener récord en ella (Marcas). Javi los tiene todos. Los cerrados salen en la portada con
  candado y «supera la pantalla N». Al superarla, la pantalla final celebra «¡Nuevo tirador: X!».
  - Los recortes (rembg, aprobado por Javier) son WebP de 460 px de alto y viven en `Seed/pensar/img/tirador-{id}.webp`,
    **fuera de wwwroot**: se sirven solo con sesión (`?handler=Tirador`), como las caras.
  - Las imágenes originales no se suben.
- **Arquitectura reutilizable** (Javier: «una biblioteca para poder hacer muchas pantallas»), en `js/tirachinas/`:
  - `fisica.js` (sin DOM): mundo Planck 1.4.2, materiales, daño por cambio de velocidad (golpes y caídas), prefabricados,
    poderes, `simular` y `validar`;
  - `motor.js`: `Tirachinas.crear({ canvas, nivel, tema, hud, alTerminar, cambia })`, con bucle, cámara, tirón en
    píxeles, puntos, propina, estrellas, partículas y sonido sintetizado;
  - `tema-elsa.js`: fondo de noche con luna y capas de paralaje, dibujo de materiales, rivales, tiradores y frases;
  - `niveles/elsa-N.json`: una pantalla por fichero.
- **Pantallas como datos**, escritas a mano a partir de un boceto: metros, suelo en y = 0, piezas apoyadas por el centro
  de su base, y prefabricados (torre, tejado, puente, caja, pila). **Sin editor de pantallas** (Javier).
  `tools/tirachinas/probar.py` valida (solapes, cosas flotando, que aguante sola) y equilibra con el bot (ver LEEME).
- Pantalla 1, «Torres de medianoche»:
  - 3 estructuras a 26, 34-40 y 43-46 m, con 29 piezas;
  - 6 rivales: Aroa y Miranda delante, Marcos, Raquel y Naia en la torre, y Javi en la atalaya;
  - 6 balones de fútbol, baloncesto y voleibol;
  - puntos: rival 5.000, jefe 10.000, piezas de 200 a 800, balón sobrante 10.000;
  - 2★ ≥ 60.000 y 3★ ≥ 80.000, que es ganar en 2 tiros; **3★ = tirada del dado**.

  El récord «pelotazo» se mantiene (ruta e ids sin cambiar).
- Pantalla 2, «El fuerte de los petardos» (récord «pelotazo2»), sacada de la referencia 1 de Javier por medidas y rasgos:
  - tirador sobre una tarima baja y fuerte de dos pisos sobre un montículo en trapecio;
  - pilares finos de madera, losas finas de piedra apoyadas y una caja de petardos que explota;
  - Naia y Javi (jefe) en el fuerte, y Marcos en una caseta de piedra detrás;
  - 5 balones; 2★ ≥ 48.000 y 3★ ≥ 58.000, que es ganar en 2 tiros.
- **Cada pantalla se abre al superar la anterior** (tener récord en ella); Javi las tiene todas. Las cerradas salen con
  candado y «supera la pantalla N». 3★ en cualquier pantalla = tirada del dado. La 3 sigue «Muy pronto».
- **Zoom** (Javier, 2026-12-12: hay que poder ver a la vez el lanzador y el objetivo). Pellizco con dos dedos, rueda en el
  ordenador y botón ⤢ «ver todo». El zoom mínimo sale de los límites del nivel (de su borde izquierdo a la última
  estructura con margen, y de alto todo lo que hay), no de una constante. Con el balón en el aire la cámara enseña a la
  vez el lanzador y el objetivo. El tirón sigue en píxeles.
- Estética lo primero: cada cambio visual se mira en capturas antes de subirlo.

## Cacas al cubo (Javier, 2026-12-08; rehecho de nuevo el 2026-12-27)
- Las dos primeras versiones no le gustaron («es una mierda total»). Quiere **la mecánica del *Mario's Cement Factory*, con Briska arriba
  cagando**: la mecánica, lo más fiel posible. A la tercera (2026-12-27) precisó: «ese no es el escenario, faltan dos apeaderos abajo» y «la
  estética, similar a la original». **Parecido en estilo y disposición, no réplica**: dibujos, casa y consola propios, sin nombre ni logotipo.
- **Escenario**: seis casillas de ancho: palanca, pasillo, ascensor que **baja**, ascensor que **sube** (pegados, sin rellano en medio), pasillo,
  palanca. Dos plantas con palancas; debajo, **dos apeaderos** (uno por lado) y otro arriba a la derecha, solo para esperar. Cinco
  alturas. Los dos de abajo tienen **palanca** (Javier, 2026-12-28): abre por un cable la tolva de abajo de su lado, además de la de la planta.
- **Reglas**: rampa → tolva de arriba → tolva de abajo → camión, a cada lado. **Una caca por toque** (1 punto arriba, 2 al camión). Cada tolva
  aguanta 3; la 4.ª desborda. Fallos: desbordar, hueco sin cabina, calambre en el fondo, aplastarse en el techo. 3 y fin. Cada 300 puntos se
  borran los fallos o, sin fallos, puntos dobles **hasta el siguiente fallo**.
- **Aspecto**: LCD clásico. Siluetas negras de trazo limpio, segmentos apagados muy tenues, fondo impreso en colores planos y suaves, números
  de 7 segmentos, consola sobria y botones redondos. **Nada de píxeles de colores.**
- **Ritmo**: tic-tac (en los pares, los ascensores; en los impares, las rampas). Raquel, al instante, una casilla por toque. Manga ancha de
  95 ms con la cabina que acaba de irse o está al llegar.
- Briska avisa (se agacha 3 tics); desde 60 puntos, dos. Juego B = empezar con 140 puntos de dificultad. Un solo récord («cacas») para los dos;
  se conservan los de antes. Reto del dado: 100 puntos.
- Reglas y equilibrio, con `tools/cacas` (`pruebas.js` y `sim.js`). **Al tocar la curva, volver a pasarlos.**

## Ajedrez con reloj (Javier, 2026-12-08, ideas §1)
- `/Juegos/Jaque`, patrón de la Flota (hasta 3 tableros en memoria, SSE + POST, cambiar de mesa). **El servidor es el árbitro**:
  `AjedrezMotor.cs` (mismas reglas que el navegador, comprobado con perft) valida cada jugada y decide mate, ahogado, material
  insuficiente, triple repetición y 50 jugadas. El navegador pinta y mueve con el motor común `js/ajedrez-motor.js` (lo
  comparten los problemas), y enseña la jugada al instante mientras el servidor la confirma.
- **Relojes en el servidor** (3, 5, 5+2 o 10 min; empieza a correr el de blancas al empezar). Si se acaba: pierde, salvo que
  al otro solo le quede el rey (tablas). Colores al azar en la primera partida de la mesa y alternos en la revancha.
- **Desconectarse no reinicia la partida**: el reloj sigue y se puede volver. Salir con el botón en plena partida = abandonar.
  Rendirse pide dos toques. Una partida que acaba antes de que cada uno haya movido **se anula** (no cuenta).
- Marcador por pareja en Config `jaque:{a}-{b}` = «victorias a, victorias b, tablas»; sale en Récords → Duelos. Ganar da el
  dado (reto «ganar una partida»); unas tablas dan pieza del puzzle a los dos.


## Marrones de casa: filosofía sin que lo parezca (Javier, 2026-12-10)

- **Guía de los jueces** (Javier, 2026-12-10): página solo para Javi y Raquel en `/Juegos/Marrones/Guia` (enlace en la portada y en Jueces, solo si `Explora`), con el porqué del juego, las 8 temporadas y una «clase» de cada una para ellos. Ahí sí se habla de filosofía. Fuente: `Seed/pensar/padres/` (`tpl.html` + `clases.html`, se regenera con `gen.py`).
- **Cartas de trampa con ejemplo** (Javier, 2026-12-10): cada carta de trampa (las 16 de la temporada 1) lleva un campo `ej` con un ejemplo de casa, que sale en la carta como «Por ejemplo». Las de hallazgo no lo llevan de momento.

- **Título visible: «¿Tú qué harías?» con «cosas de casa» debajo** (Javier, 2026-12-10: «Marrones de casa» no se entendía). Rutas, código y la palabra «marrón» para cada situación se quedan.
- Curso de filosofía para los niños (10–14) que **no puede parecer una clase**: nada de «lección», «clase» ni «filosofía»
  hasta el final («Pensando en el día a día… has aprendido filosofía»). Problemas del día a día como acertijos.
- Juego de los 7, cada uno individual y a su ritmo. Quien quiera pensar más, dialoga con el agente. **Nada de «el
  Preguntón»**: en el boceto es «el Liante», que lleva la contraria.
- Material en el subdirectorio `Seed/pensar/` (temario de 8 bloques en `LEEME.md`). Caricaturas **en el repo**, en
  `Seed/pensar/img/` (Javier, 2026-12-10: «no importan»); los originales grandes siguen en `App_Data/pensar/originales/`.
- Primero un boceto HTML; nada más costoso hasta que Javier lo vea.
- Jueces de los escritos (misión de papel con foto, «Lía a los jueces»): **Javi y Raquel**. El grupo obliga a ir despacio
  (reintentar, explicación y espera para seguir).
- Premio por quincena: **paga o paseo en moto** (a elegir) por los 2 marrones + un papel aprobado; **los dos** si los
  jueces ven que lo han currado de verdad (⭐⭐⭐ de ambos). Los cocos no compran el premio.
- **Prohibida cualquier referencia a curso, clase, estudiar, lección, examen, profe…** (ni en los textos de las situaciones).
- Al acabar cada temporada se desbloquea su **ficha** (flashcard: idea general por delante; claves, logros y premios
  canjeados —paga, moto— por detrás).
- **Abierto a todos** (Javier, 2026-12-10): los niños van marrón a marrón; Javi y Raquel lo tienen todo abierto, pero
  la app **no lo dice** en ningún sitio. `marrones:ninos` = «0» lo cierra (Admin › Configuración).
- **Ritmo** (Javier, 2026-12-10): una temporada por quincena, días 1 y 16; cierre de temporada en el juego. T1 del 1 al
  15-12-2026, T2 el 16-12… T8 el 16-3-2027 (sustituye a los «2 por semana» de la mañana). Dentro de lo abierto, de uno en
  uno; lo no hecho se acumula. Antes de cada temporada nueva, repaso obligatorio y aleatorio de todo lo anterior
  («🧠 ¿Te acuerdas…?», 4 de 5, sin castigo). Fase 2 en `Seed/pensar/FASE2.md`.
- **El Liante** es el agente con rol en `Seed/pensar/liante.md`; Javi y Raquel leen las charlas y reciben un aviso si
  algo preocupa.
- Va en `/Juegos`, en un apartado **propio, grande y al principio**. Javi y Raquel pueden recorrerlo entero (todo abierto)
  para proponer mejoras. El contenido completo lo escribe un agente con **Fable**, sin prisa y muy pensado.
- **Montaje, fase 1** (Arq, 2026-12-10): niños solo con el interruptor `marrones:ninos` de Admin › Configuración, y en
  orden (cada marrón se abre al terminar el anterior); invitados nunca. Cocos: 2 por carta, 1 por acierto a la primera
  (grupo y ráfaga), 2 por escala y 2 por dilema; al repetir se queda la mejor marca. El grupo no deja seguir hasta leer
  (espera según la longitud). Los dilemas y las escalas enseñan lo que eligió el resto de la familia.
- **Ritmo, montaje** (Opus, 2026-12-10): `Marrones.AbreTemporada(t)` = 1-12-2026 + quincenas (días 1 y 16); un solo
  sitio. El «¿Te acuerdas…?» se pide una vez por temporada (desde la 2): quien va atrasado lo hace antes de cada una.
  El cierre visto se guarda en el progreso (`Cierres`). Para probar fechas, `Marrones:Hoy` en la configuración.
- **Liante, montaje** (Opus, 2026-12-10): `Agente:LianteModelo`/`LianteEsfuerzo` (por defecto sonnet/low: medido
  2,7 s por turno; Haiku 5.5 tardaba 4–5 s). Va sin cola (máx. 3 a la vez), con `--system-prompt` = `liante.md`, sin
  herramientas, MCP ni ajustes. Solo se habla con él tras terminar el marrón (Javi y Raquel, cuando quieran). La
  `nota_jueces` no la ve el niño.
- **Jueces y premio, montaje** (Opus, 2026-12-10): papel y escrito cuentan para la quincena del día en que se
  entregaron (no del día en que se juzgan). Se cambian mientras ningún juez ha votado; los votos sí se pueden cambiar.
  Cada juez no juzga lo suyo. Solo Javi marca canjeado.
- **Modo oscuro** (Javier, 2026-12-10): sigue el modo oscuro del móvil. De noche es viñeta nocturna (papel morado,
  contornos de tinta, colores vivos), no gris plano; en claro, como siempre.
- **Papelera** (Javi, 2026-12-10): los jueces pueden tirar a la papelera un papel o un escrito; el niño lo repite sin
  castigo (no pierde cocos ni progreso). Basta un juez, con un comentario de qué mejorar. Solo cuenta para el premio lo
  que reenvía y recibe el visto bueno.
- **Opinión de la IA en Jueces** (Javi, 2026-12-10): los jueces pueden pedir opinión a la IA; propone, no vota (las
  estrellas las pulsa el juez y el niño solo ve el comentario como del juez). Montaje (Opus): `Agente:JuezModelo`/
  `JuezEsfuerzo` (sonnet/medium). Para la foto, `claude -p` con `--tools Read` y `Read(<copia>)` en una carpeta nueva
  (ruta real, sin enlaces) que solo contiene la copia; fuera del directorio de trabajo Read se deniega en modo dontAsk.

## Regalo para Raquel: 5 tiradas extra (Javier, 2026-12-10)
- «Ha tirado el dado un montón de veces y ni un 6»: 5 tiradas extra del dado de la BriskaFama, por guapa y por ser el
  amor de la familia. **Trucadas**: salen 3, 6, 5, 6, 6 (`Regalos.DadosRaquel`) → 3 Briskas nuevas (las siguientes que
  le falten). No cuentan para el límite del día ni para las estadísticas de dados; sí salen en las noticias.
- Pantalla `/Juegos/Regalo` (caja que se abre, carta firmada por Javi, dado y huecos para las 3 Briskas). Al entrar en la
  app le sale un aviso hasta que la abre. Estado en Config `regalo:tiradas:{id}` = «usadas;ids». Javi la ve en vista previa
  (tira sin guardar).

## El Borrón, juego de ortografía (Javier, 2026-12-13)
- Que mejoren la ortografía **sin que parezca un juego de ortografía**: aventura en la que lo que escriben pasa, y si lo
  escriben mal se les dice y lo tienen que escribir bien. Vistoso, divertido y con acertijos.
- Nivel de salida por edad y luego adaptado a lo que falla cada uno. Sobre todo, las faltas típicas: haber / a ver, ha / a,
  yendo, hecho / echo…
- El agente se puede llamar en cualquier momento del juego.
- Premio: piezas del puzzle de su propia caricatura. Cuenta en los récords y da dado.
- Detalle en `.arq/borradores/borron.md`.

## Briskabola, el Bumpy de casa (Javier, 2026-12-24, por medio de Arq)
- Briska hecha pelota en un juego de botar como el **Bumpy** de Loriciels (1989): gráficos, sonido y código nuestros, ningún fichero del
  original. Las cosas que se recogen son de casa. Para todos, invitados también. Ids «bumpy»; nombre a la vista, Briskabola.
- **Excepción a «no copiamos pantallas»**: Javier pidió que las 9 primeras lleven la disposición de las originales. La 10 es nuestra.
- Reglas, según los manuales francés y español (CPC-Power): 6×6, bote de una casilla, supersalto hasta el techo girando a la altura que
  se quiera. No está el «freno» del original. Nuestras: cojín, cintas, hielo, gateras.
- **De dónde sale cada cosa**: disposición, del mapa de Pavel Plíva (versión de Spectrum, maps.speccy.cz). Qué tablas encogen, de las
  capturas de FRGCB (4 y 9) y la reseña de CPC-Power (2 y 4-8); de la 1 y la 3 no hay captura en color: se han dado por normales.
  **Las puertas no salen en ninguna fuente**: están deducidas de adónde se puede llegar. La imagen que mandó Javier enseña solo la 4 y la 9.
- Cada pantalla se juega suelta: la 5, la 6 y la 9 dan de entrada (`lleva`) las herramientas que en el original se traen de las anteriores.
- 3 corazones por pantalla. Al perder uno, todo vuelve a su sitio salvo lo recogido. El reloj cuenta desde el primer toque.
- Una pantalla se abre al superar la anterior (Javi, todas). Progreso en Config `bumpy:{u}`. Récords «bumpy» (pantallas) y «bumpyN»
  (suma de los mejores tiempos del mundo N); los apunta el servidor. Dado del día: superar la última pantalla con el mundo completo.
- Las pantallas están en `Seed/bumpy/` (se sirven solo con sesión). **Ninguna se sube sin pasar `tools/bumpy/comprobar.js`.**

## Briska por el mundo (Javier, 2026-12-27) — plan en `.arq/borradores/briska-por-el-mundo.md`
- **Ruta y ritmo** (Javier, 2026-12-28): 25 paradas, una por semana, los jueves a las 16:00 (hora de Madrid), en el orden y con los
  juegos de `.arq/borradores/ruta-mundo.md`. Cada país lleva un «pequeño tour» (8-10 fotos comentadas). Desde India, parada estándar
  (más pequeña que China y Japón; ver el borrador). Juegos clásicos: se copia la mecánica, nunca el nombre, los dibujos ni los niveles,
  y no se repiten juegos que ya hay en la app. Nada religioso en maestros, Briskas ni gags. Las dudas, «lo recomendado».
- **Historia marco, «El pasaporte de las mil huellas»** (aprobada por Javier): la Muy Antigua Hermandad de Perros Guía del Mundo le manda a
  Briska una carta con lacre: para ser perra guía de verdad hay que guiar en cualquier parte. Pasaporte en blanco; en cada país un maestro
  pone **cinco pruebas** (reflejos, paciencia, olfato, oído y memoria = juego, puzzles, murdokus, cuentos e historia) y estampa su sello.
  **Bripulgosa** va de polizón y narra el diario. Gag fijo: Briska cree que la croqueta se inventó en cada país al que llega.
- **China**: el maestro es **Shi**, león guardián de piedra de la Ciudad Prohibida (600 años sin moverse; *shī* león, *shí* piedra; harto de
  que lo llamen «perro de Fu»). El jiaozi es «la croqueta al vapor». Samurái y kárate son de Japón: solo como metedura de pata de Briska.
- **Estética de China**: rojo laca `#B3261E`, oro viejo `#C9A227`, tinta, papel de arroz `#F4ECD8`, jade y azul porcelana; en oscuro, «noche de
  farolillos». Títulos en Cormorant Garamond, texto en Nunito, hanzi de pincel con Ma Shan Zheng (OFL, autoalojada y recortada:
  `fonts/mashanzheng-mundo.woff2`, familia «Pincel»). Ornamentos en SVG propio: montes de Guilin a la aguada, farolillos, greca, rollos con
  varillas, sellos rojos, lacre. Todo en `css/mundo.css` (prefijo `mu-`), que solo se carga en `/Mundo`.
- **Las 7 Briskas de China** y cómo se ganan: Kung Fu (las 5 pantallas del arcade), Terracota (los seis puzzles), Briskadragón (récord
  del arcade), Briskapanda (cuentos), Ópera de Pekín (murdokus), Rey Mono (historia) y Emperatriz (el sello final).
- **Para todos**, invitados incluidos: `/Mundo` está entre las rutas de niños e invitados (`UserExt.Permitido…`).
- **Tarjeta permanente en la portada de todos** (Javier): `_MundoTarjeta` en Para ti, en la de los niños y arriba en Juegos; lleva «¡nuevo!»
  hasta que se entra por primera vez.
- Montaje: `Services/MundoBriska.cs` (catálogo y lo hecho por cada uno en Config `mundo:{id}`, marcas separadas por comas), textos en
  `Seed/mundo/` (formato: `## `, `> ` nota de Bripulgosa, `---`, `*cursiva*`, `**negrita**`), páginas `/Mundo`, `/Mundo/China` y
  `/Mundo/Leer/{id}`. Sin migración. Material de fuera, siempre apuntado en `Seed/mundo/CREDITOS.md` y `Seed/mundo/china/CREDITOS.md`.
- Los destinos siguientes son secretos: en el pasaporte salen como «destino secreto» hasta que Javier los decida.
- **Modo oscuro siempre** (Javier, 2026-12-27): si el móvil está en oscuro, todo lo de Mundo se ve en oscuro, y cuidado. Cada entrega se
  mira en capturas en claro y en oscuro. La tarjeta de las portadas es de laca roja con colores fijos: se lee igual sobre cualquier tema.
- Gastos NO lleva la tarjeta (Javier, 2026-12-27: «la parte de Briska es en la portada y en los juegos»).
- Las Briskas de China están en `Briskas.China` (no salen con el dado), con sala propia en el Salón («Por el mundo · China») y en la portada
  de China, en silueta hasta ganarlas. Cuentan en el total del Salón. Se dan con `Briskas.Desbloquear` al superar cada prueba.
- **Sello de China**. Con las cinco pruebas superadas (`MundoBriska.CincoPruebas`), la siguiente visita a `/Mundo/China` apunta
  `china-sello` (una sola vez, con el sello cayendo), da la Briska Emperatriz y abre «De cómo nos sellaron el pasaporte»
  (`china/sello.md`, lectura `china-despedida`, que sin sello redirige a China). El pasaporte de `/Mundo` enseña el sello estampado.
  Vale también para quien ya tuviera las cinco hechas. El siguiente país no se anuncia: lo decide Javier.
- **La música del patio** (`/Mundo/Musica`). Seis grabaciones de Wikimedia Commons con CC BY-SA (tres de Zhang Peijian, tres de
  guqin de Charlie Huang), en `Seed/mundo/china/musica/*.m4a`, servidas con sesión y con rangos; catálogo en `musica.json`. Suena
  solo cuando se le da (un `<audio>`, al acabar una sigue la siguiente). No es una prueba: no da Briska ni
  cuenta para el sello. Los títulos en chino van en letra normal (la de pincel solo trae los caracteres de los sellos).
- **Música de fondo en la portada de China** (Javier, 2026-12-28). Apagada por defecto; un botón redondo en la cabecera la enciende y
  la elección se guarda en el móvil (`localStorage`, clave `mundo-china-musica`). Solo en la portada: ni en el arcade ni en el corto
  (se calla al abrirlo y al salir de la pestaña, y vuelve al cerrar). Es «Gansos salvajes posándose en la arena» (guqin; Javier la eligió de oído entre cuatro
  candidatas después de descartar el gaohu por estridente: **la música se elige oyendo muestras antes de integrarla**) en bucle, **grabada 9 dB más
  baja** (`musica/fondo.m4a`, −28 LUFS): el volumen va en el fichero porque el iPhone no deja bajarlo desde la página. Si el
  navegador no deja sonar sin un toque, arranca con el primero. Al volver a la portada sigue por donde iba (`sessionStorage`).
- **Música de Japón** (Javier, 2026-12-28). De cinco candidatas oídas eligió «Kaze no Uta» (Sawai Tadao, 1970; shakuhachi y koto,
  grabación de Robin Eve y Yuu Ishii, CC BY 3.0, Internet Archive) como fondo de la portada, igual que en China: apagada por defecto,
  −28 LUFS, en bucle con fundido (clave `mundo-japon-musica`). **Sabía que la obra es de 1970 y que la licencia cubre solo la grabación,
  y la eligió igualmente.** «La música de la escalera» (`/Mundo/Japon/Musica`, apartado 音) lleva esa e «Iwashimizu» (CC0).
  La candidata 4 se quitó (Arq): su ficha dice «Steelpan; Koto», y si puede ser un steelpan no es japonesa. Detalle en `Seed/mundo/japon/CREDITOS.md`.
- **Prueba de la memoria: historia** (`/Mundo/Historia`). Ocho capítulos en `Seed/mundo/china/historia/*.md`, lecturas de tipo
  `historia`, **todos abiertos** (sin publicación semanal: van dentro de la prueba). Mismo lector y mismo trío (Shi cuenta, Bripulgosa
  apunta, Briska pregunta); los ocho → prueba superada y Briska Rey Mono (`MundoBriska.Tanda` une tipo de lectura, marca y premio).
  Las fotos van en el texto como `![pie | autor, licencia](/img/…)` y cada una en `CREDITOS.md`. Rigor: lo dudoso se cuenta como
  «dicen» o «cuentan» (Wang Yirong y la botica, la princesa del moño, la luna de Li Bai, el tamaño de los barcos del tesoro) y se
  desmienten los tópicos (la muralla no se ve desde la Luna, no es una sola, nadie la llamó Ruta de la Seda).
- **Prueba del oído: cuentos** (`/Mundo/Cuentos`). Seis textos en `Seed/mundo/china/cuentos/*.md`, registrados como lecturas de tipo
  `cuento` en `MundoBriska` y leídos con el lector de siempre (`/Mundo/Leer/china-cuento-{id}`). Los cuenta el maestro Shi, los apunta
  Bripulgosa y Briska interrumpe. Orden libre; el botón del final apunta cada uno y los seis → prueba superada y Briskapanda. Texto
  propio sobre la tradición (no se copia ninguna versión): Mulan es la balada, no la película. Un cuento no empieza con raya de
  diálogo (la capitular del lector la deformaría).
- **Prueba del olfato: murdokus** (`/Mundo/Murdokus/{id?}`). Cinco casos en `Seed/murdokus-casa.json` con `"coleccion": "china"`
  (1 fácil, 2 medios, 2 difíciles), comprobados como todos con `tools/murdokus/comprobar.py`. Mismo tablero (`adviento.js`) y misma
  clave de progreso que los de Juegos, pero **solo se juegan en Mundo** (`Caso.Ve` los excluye de Juegos y de sus contadores) y, como no
  cuentan nada de la casa, **también entran los invitados**. Cada caso abre el siguiente; los cinco → prueba superada y Briska de la
  Ópera. Rigor: en la ópera de Pekín las caras van pintadas (no hay máscaras) y los músicos se sientan a un lado del escenario; el
  jarrón se «cose» con grapas (lo del oro es japonés); la caravana lleva seda, porcelana, papel y té, y pasa por Dunhuang, Turfán,
  Kashgar y Samarcanda en ese orden.
- **Prueba de la paciencia: puzzles** (`/Mundo/Puzzles`). Seis puzzles con el motor de siempre (`puzzle-motor.js`) y los mismos récords
  `puzzle16/36/64` (así dan dado y pieza del puzzle de la casa): no hay récords aparte. Fichas en `Seed/mundo/china/puzzles.json` (dato
  real comprobado + frase de Bripulgosa) e imágenes en `wwwroot/img/mundo/china/puzzles` (son fotos públicas, no llevan a nadie de casa).
  Montar los seis, con las piezas que sean, supera la prueba y da la Briska de Terracota; con 36 o más el sello del puzzle es dorado
  (solo adorno). El autor y la licencia de cada foto salen al terminar el puzzle y en `CREDITOS.md`.
- **Prueba de los reflejos: «Croquetas al vapor»** (`/Mundo/Croquetas`). Briska revienta a palillazos los jiaozi que botan (ella los llama
  croquetas al vapor; Shi, no). Cinco pantallas: Gran Muralla, Ciudad Prohibida, arrozales de Guilin, bosque de bambú y mercado de Año
  Nuevo. Tres farolillos de vida; ayudas (palillo doble, gancho, té, farolillo protector, petardo, vida). Estrellas: pasarla, a tiempo y
  sin croquetazos. Cinco pantallas → Briska Kung Fu y prueba superada; 12 estrellas de 15 → Briskadragón. Motor puro en
  `wwwroot/js/mundo/croquetas-motor.js`, pantallas en `Seed/mundo/china/croquetas.json` y bot en `tools/mundo/croquetas-sim.js` (pasarlo
  al tocar pantallas o ajustes: el bot fino debe ganar siempre). Todo dibujado en canvas, sin imágenes de fuera. Récord «croquetas» en Marcas
  (suma de puntos); lo apunta el servidor, que también cuenta las estrellas.
- **Egipto, quinta parada** (elegido por Fable y Atlas, 2026-12-28, con el criterio de Arq de «lo recomendado»). **Se abre el jueves
  21-1-2027 a las 16:00.** Maestra: **Nefer, una gata** callejera de El Cairo que no mira a nadie y llama a Briska «el perro» (nada de
  diosas). Juego: «Las trampas de la pirámide» (de Sonnet, en `/Juegos/Piramide`): salir de una cámara sin tropiezos ni pistas → Briska
  Momia. Briskas: Momia, Escriba (puzzles), Arqueóloga (murdokus), Barquera (cuentos), Arquitecta (historia) y Faraona (sello). Sellos en
  árabe, como en Arabia (مصر para el país). Templos y tumbas, como monumentos e historia, sin creencias. La caja llega con los dátiles
  (menos de los que salieron) para el pastelero Hasán. Sin corto: no es parada especial.
- **Arabia, cuarta parada** (Arq, 2026-12-28: «elegid lo recomendado, no esperéis a Javier»; elegido por Fable y Atlas). **Se abre el
  jueves 14-1-2027 a las 16:00.** Ámbito: la península y el mundo árabe clásico. Maestra: **Yamila, una dromedaria** sin prisa, que
  mastica antes de contestar y llama a Briska «pequeña noche» (animal del desierto, nada religioso). Juego: «Alfombra voladora» (de
  Sonnet; vive en `/Juegos/Alfombra` y es la prueba de los reflejos: 500 m de un tirón → Briska Genio). Briskas: Genio (juego), del
  Zoco (puzzles), Halconera (murdokus), Marinera (cuentos), Astrónoma (historia) y de la Caravana (sello). Sellos en árabe, en
  horizontal y de derecha a izquierda (Aref Ruqaa): لعب, صورة, لغز, حكاية, ذاكرة, سفر, رحلة. La caja llega de India llena de especias,
  en dhow, y sale llena de dátiles hacia «unas dunas con esquinas». Petra y Hegra, como tumbas nabateas, sin más.
- **India, tercera parada** (Javier vía Arq, 2026-12-28). **Se abre el jueves 7-1-2027 a las 16:00.** Maestra: **Moti, una elefanta** que
  no olvida nada (figura del país, no religiosa). Juego: «Serpiente golosa» (mecánica de la serpiente que crece; la cobra es libre y
  protagonista, **sin encantador**: está prohibido en India desde 1972 y es un tópico). Briskas: Yogui y Chai (juego), Holi (puzzles),
  Kathakali (murdokus), Bollywood (cuentos), Críquet (historia) y Maharaní (sello). Nada religioso en cuentos ni historia. Sellos en
  devanagari, en horizontal (son palabras: खेल, चित्र, खोज, कथा, याद, सैर, यात्रा). La caja de farolillos de Japón viaja llena a una boda en Jaipur.
- **«Serpiente golosa» (juego de India)** (Arq, 2026-12-28; cifras de Fable). Mecánica de la serpiente que crece; nombre, dibujo y planos
  propios. Tablero 15 × 20; cuota de laddus por pantalla (6, 7… hasta 12); 8 planos y vuelta a empezar más deprisa (sin final); tres
  pieles. **Prueba: 5 pantallas de una sentada → Briska Yogui; 150 dulces entre todas → Briska del Chai.** Puntos: laddu 10, jalebi 30,
  pantalla n 50 × n. Calibrado con bot: con un 10 % de giros tardíos pasa la prueba el 45 % de las partidas; si a los niños les
  cuesta, bajar `velocidad` en el motor. Para el duelo, `window.Serpiente.ralentizar(seg)` no frena: asusta (la cobra corre), en verde.
- **Solo se anuncia la siguiente parada** (Fable, 2026-12-28): con 25 paradas en `MundoBriska.Paises`, el mapa y el pasaporte enseñan las
  abiertas y, cerrada, solo la primera que falta (`MundoBriska.Visibles`); de las demás no se dice ni el nombre.
- **Japón, segunda parada** (Javier, 2026-12-28). **Se abre el 31-12-2026 a las 16:00, hora de Madrid, en el servidor**
- **«Cruza, Briska» (juego de Japón)** (Javier, 2026-12-28; cifras de Fable). Mecánica del género de cruzar carriles sin fin; nombre, dibujo (visto desde arriba, tinta plana) y escenarios nuestros. No hay pantallas: la prueba es **40 filas en una carrera** (el bot torpe lo logra una de cada tres veces; el fino, casi siempre) y Sumo, 40 croquetas sumando carreras. Las primeras 50 filas van más lentas. El servidor rechaza carreras imposibles (más filas de las que da tiempo a saltar). El motor sale entero de la semilla: es la base del duelo en vivo que hará Opus.
  (`Pais.Abre`); antes sale en el mapa como «próximamente» y sus páginas y lecturas devuelven al mapa (`[SoloAbierto]`), salvo al
  administrador, que entra para revisar. Sus Briskas no cuentan ni salen en el Salón hasta esa hora. **Maestro: Baozi**, un panda
  gordito, torpe y glotón, maestro de kung-fu chino de intercambio («el maestro Croqueta al Vapor»); diseño, nombre y ropa
  nuestros, nada de la película, y que no se confunda con la Briskapanda. Trata a Briska de «compañera». Cinco pruebas como en
  China. **Juego: «Cruza, Briska»**, carriles infinitos (calles, vías, río con troncos y nenúfares, algo que te atrapa si te
  paras, croquetas y récord), con aspecto nuestro y japonés. Siete Briskas: Karateka (reflejos), Sumo (croquetas del juego),
  Maiko (puzzles), Kabuki (murdokus), Poeta (cuentos), Samurái (historia) y Shogun (sello). En Japón hay croquetas de verdad
  (*korokke*): por una vez Briska tiene razón. Paleta: índigo, bermellón, blanco arroz y rosa de cerezo, con olas seigaiha;
  kanji con Yuji Syuku recortada (`PincelJa`). La música se elige oyendo muestras. Si no llega todo, se abre lo que esté.
- **Un país es un dato** (Arq, 2026-12-28, paso 0 de Japón). Todo lo que cambia de un país a otro y no es texto de una página está en
  `MundoBriska.Pais` (pruebas con su Briska de premio, marcas «{país}-…», sello, carpeta `Seed/mundo/{país}`, sala del Salón, punto del
  mapa) y `MundoBriska.Paises` es la lista de paradas. Los servicios y modelos reciben el país (`PuzzlesMundo`, `PaisModel`, y
  `virtual Pais` en Puzzles, Murdokus, Cuentos, Historia y Música). **Cada país tiene sus propias páginas .cshtml** (su texto, su
  maestro, su paisaje) con un modelo que hereda y dice qué país es; el arcade es de cada país (`CroquetasChina`). Las claves de Config
  de China no llevan país porque son anteriores; las de los demás, sí (`Pais.Clave`).
- **El camino largo: pantallas 6 a 10** (Javier, 2026-12-28). Jardines de Suzhou, caravana de Dunhuang, Templo del Cielo, montañas
  Amarillas y puerto de los juncos. Pantallas nuestras; del género solo la progresión: **escaleras y pisos** (▲ ▼, solo salen donde hay
  escalera; en la escalera no se tira; si se acaba el piso, Briska cae sin daño), **croquetas que caen del cielo** a su hora (una vaporera
  avisa por dónde; si el campo se queda vacío, se adelantan) y **una contrarreloj** (la 8: 60 s). **La prueba sigue siendo las cinco
  primeras** (`CroquetasChina.PantallasPrueba`): Kung Fu y el sello no se mueven y nadie pierde nada; las cinco nuevas suman estrellas
  (Briskadragón sigue en 12, ahora de 30) y récord. Lo que el bot no garantiza se prueba con `tools/mundo/croquetas-pruebas.js`.


## Nuestro 2026 (Javier, 2026-12-27) — `/Juegos/Resumen`
- **Resumen animado de cada uno, hecho en vivo en el navegador** (no es un vídeo): hasta **doce uvas** (diez suyas y dos de la casa) entre la
  portada y el cierre. Avanza solo (60-115 s con datos normales), a toque o parado con el dedo. Si a alguien le faltan datos, tiene menos uvas:
  «Bripulgosa ha pasado antes por la cocina» (Briska no: las uvas son tóxicas para los perros y hay niños mirando).
- **Solo datos que la app guardó de verdad**; lo que no hay, no sale. No se registró: frases del día leídas, tiempo de juego ni nada anterior a noviembre.
- **Nada de comparaciones que piquen**: sin clasificación; «siete primeros puestos», cada uno con un premio salido de sus datos y, si casi no ha
  jugado, una promesa («Carta en la manga»), nunca un cero. En el podio no entra nada de Arte (lo ven los niños). Las Briskas que faltan se cuentan, pero no se dice cuáles; la Pedorra, solo si está abierta.
- **Cuándo**: Javi, siempre (Admin → Nuestro 2026, `?de=slug`). El resto, desde el 31-12. Tarjeta en las portadas (no en Gastos: ahí no va nada de Briska) hasta el 15-01; luego, en Juegos y Récords.
  Los invitados no lo tienen.
- **Foto fija**: los récords no llevan año, así que al empezar 2027 `ResumenProgramador` guarda la cuenta en Config `resumen:2026` y ya no cambia.
- Datos en `Services/ResumenAnual.cs`; textos y orden, en `ResumenPantallas.cs`; aspecto en `css/resumen.css` (`rs-`) y `js/resumen.js`.
- **Licencias de material de fuera** (Arq, 2026-12-27): además de dominio público, CC0 y CC-BY, valen **CC BY-SA** (con atribución en la
  propia obra y en CREDITOS.md; uso privado con sesión) y NC. ND no, si se corta o se monta.
- **Corto «Episodio 1: China»**: mudo (Javier), con rótulos y la tira de Bripulgosa como subtítulo, vertical 1080×1920, música real
  descargada. **Segunda versión** (Javier, 2026-12-28: más energía, de artes marciales): 1 min 26 s, tambores de Pekín y danza del león
  (dominio público y CC0), y **la familia en los créditos, como retratos enmarcados con las caricaturas** (`Seed/pensar/img`; solo dentro del
  vídeo, que se sirve con sesión). Hecho con Remotion en `tools/mundo/corto/`; el mp4 y su cartel viven en `Seed/mundo/china/` y los sirve `/Mundo/China` con sesión.

- **Juegos adelantados con tema de país** (Arq, 2026-12-28): cerrados (solo admin, sin rastro en Juegos, Récords ni noticias) hasta que abre su parada; entonces salen a la vez en Juegos y en la parada. Única excepción: el Solitario, visible ya (lo pidió Javier), sin nada muy francés a la vista (ni bandera, torre Eiffel o «París»).
- **País o juego nuevo**: poner el id del juego en `Juegos` de su país (`MundoBriska`; si el país aún no existe, en `JuegosSinPais`). Si se olvida, la app no arranca en desarrollo. Tras tocar Récords, noticias, cómic, Salón o resumen: `dotnet run -- --sorpresas` y `tools/mundo/sorpresas.js`.
- Juegos clásicos con dueño: mecánica sí, réplica no — piezas, tablero, puntuación y algún giro de la casa propios (revisión de la leñera, 2026-12-28).
- Cada juego de parada lleva (Arq/Javier «muy cuidados», 2026-12-29): primera partida guiada y breve, sonido y jugo (vibración, partículas, final con gracia), curva de dificultad medida con bot y escrita en el commit, capturas en marcha a 390/320 claro y oscuro, y un detalle de humor con Briska.
- 2026-12-28 · Rusia (Fable): la maestra es **Matriona, una matrioshka que son cinco** (la de fuera pone la primera prueba y la pequeña, que no se abre, la última); llama a Briska «palomita». El taller es de Fiódor, tornero. La prueba de la leñera se supera con 25 filas en una partida **o 60 entre todas**, para que no se quede nadie sin sello por un juego de bloques.
- 2026-12-28 · Laponia (Fable, con el OK de Arq): centrada en la Laponia finlandesa y con sellos en finés; la maestra es Aila, una rena (en invierno solo ellas llevan cuernos) que toma a Briska por perro pastor («la nueva»). Sin Papá Noel: el «cliente del norte» no se nombra nunca; solo asoma por una nota firmada «J.» y unas huellas de trineo que se acaban a media cuesta. Nada de vestir a Briska con traje sami. El trineo vale como prueba con 1.000 m en una bajada o 3.000 entre todas.

## Reto en vivo (Javier, 2026-12-28)
- Croquetas y Cruza sin fin, de 2 a 4, por tiempo (1, 2, 3 o 5 min), gana quien más puntos; si caes, reapareces con penalización (5 s).
- Pedo de Briska: uno cada 30 s, máximo uno guardado; lo recibe quien va primero (o el segundo si eres tú): verde y lento 10 s, y se ve quién lo ha tirado.
- 2026-12-28 · Noruega (Fable, con el OK de Arq): llegada a las Lofoten en temporada del bacalao; sellos en bokmål; el maestro es Gunnar, una gaviota del puerto que cobra peaje en pescado y llama a Briska «grumete»; la patrona es Ingrid. Las iglesias pueden salir como arquitectura; lo que no se hace es broma religiosa (Arq). El mar de allí no se hiela: los témpanos son solo del juego.
- 2026-12-28 · Reino Unido (Fable, con el OK de Arq): llegada al mercado de pescado de Londres con la caja de Noruega; sellos en inglés; la maestra es Gwen, una corgi galesa que manda sin levantar la voz y llama a Briska «querida». Los cachorros del juego son alumnos de Gwen, no de Briska. Habrá un capítulo de historia sobre los primeros perros guía: historia real, sin inventar nada del adiestramiento de Briska ni de la familia.
- 2026-12-28 · Francia (Fable, con el OK de Arq): llegada a París en la cesta de merienda; sellos en francés; la maestra es Colette, una cerda trufera retirada que vive en el café de Odile (prima de Maggie) y enseña a «oler sin comer»; llama a Briska «pequeña» y juzga con «bof» y «pas mal». La primera prueba es sacar un solitario del café (juego que ya estaba abierto: solo cuenta desde que abre Francia). Historia: Lascaux y Louis Braille, solo lo documentado y sin decir nada de quién lee braille en casa.
- 2026-12-28 · Grecia (Fable, con el OK de Arq): llegada en barco de noche; sellos en griego; la maestra es Jelona, una tortuga muy vieja que entrena corredores en el estadio de Olimpia sin haber corrido nunca («sigá, sigá»). El gesto de guía va en la despedida: Briska acompaña a la tortuga al paso de la tortuga (antes no salen andando juntas). El cíclope, suavizado: el engaño de «Nadie», sin ojos pinchados. Acrópolis y Partenón, como edificio.
- 2026-12-28 · «Nada religioso», aclarado (Arq): significa nada de gags, maestros ni Briskas con religión o figuras sagradas. Los monumentos sí salen, como patrimonio y arquitectura, con respeto (en Grecia, el Partenón y la Acrópolis). No es una prohibición de monumentos.
- 2026-12-28 · Hilo de la historia (Arq): en la despedida de Italia Briska guía por primera vez a alguien (cruza la plaza con Lupa). Desde aquí, de vez en cuando un pequeño gesto de guía en las paradas (nunca adiestramiento inventado: se pone al lado y anda), y el remate en España, en la vuelta a casa.
- 2026-12-28 · Italia (Fable, con el OK de Arq): llegada a Roma en el coche de Beppe; sellos en italiano; la maestra es Lupa, una loba vieja que vive en la cocina de una casa de comidas y da de comer a todo el mundo («mangia», «otra»); llama a Briska «bella». Lo de los gemelos es una sola frase de guiño. El rally lo hace Sonnet. Pinocho: el de Collodi, sin nada del aspecto de la película. Pompeya: por la vida de la ciudad, sin cuerpos ni escenas duras. Leonardo sí, Galileo no. La torre de Pisa entra como arquitectura.
- 2026-12-28 · Mundo, Marruecos (Arq): maestro Laqlaq; Briska se pierde y aprende a levantar la cabeza. El gesto del final (encontrar sola el camino de vuelta) va como **orientación, no como guía**. No repetir personajes de cuento entre paradas (Yuha ya salió en Egipto como Goha). En imágenes, **sin desnudos** aunque sean históricos; el texto sí puede contarlo.
- 2026-12-28 · Mundo, Senegal (Arq): maestra Golo; Briska aprende a repartir («no puedes dejar al otro sin nada», regla real del awalé). Sellos en **wólof con letras latinas solo con la palabra comprobada** en fuente fiable (fo, nataal, léeb, cosaan, tukki, woy, Senegaal); las no confirmadas, en francés (énigme, balade). **Gorea sale** en el paseo con una frase sobria y verdadera sobre la trata, sin detalle duro: callarlo sería peor. Regla general para lo doloroso de la historia.
- 2026-12-28 · Mundo, música (Arq): si de un país no hay música libre larga, **sin fondo en la portada** (mejor silencio que un bucle de 20 s) y el apartado con lo que haya, dicho con honradez («poquito, pero de verdad»). El criterio de lo religioso alcanza también al **sonido**: fuera las grabaciones de fiestas de figuras rituales (Kumpo), aunque solo se oigan palmas. Leer siempre la ficha entera, no solo la licencia.
- 2026-12-28 · Mundo, Estados Unidos (Arq): maestro Rusty; Briska aprende a esperar su momento («en la bola no mandas; mandas en las palas»). **Pueblos nativos**: salen con su nombre, en presente y con respeto; sin disfraces (ninguna Briska con plumas) ni relatos sagrados. Fuera el Hermano Conejo (repite a Leuk y su recopilación clásica tiene marco de plantación).
- 2026-12-29 · Mundo, música (Arq): una grabación cedida al dominio público por quien la toca **no basta si la composición tiene dueño** («Salt Creek», registrada a nombre de Monroe y Keith): comprobar siempre obra e interpretación por separado. Ante la duda, pieza tradicional o anterior a 1926 con grabación vencida.
- 2026-12-29 · México (Arq): maestro Tacho, un ajolote; el gesto de guía es la piñata (dejarse guiar por la voz con los ojos tapados, y en la despedida guiar ella). La piñata, solo como juego de cumpleaños (sin posadas); Día de Muertos fuera; pirámides como patrimonio; mayas y zapotecos en presente; sellos en español. El cero de los mayas se cuenta como invento propio, enlazando con India.
- 2026-12-29 · Perú (Arq): maestra Sumaq, una llama; la lección es «mirar el camino entero antes del primer paso» (sin gesto de guía esta vez). Nada de apus, Pachamama ni el sol como dios; sin hoja de coca; quechuas, aimaras y uros en presente; sellos en quechua con la regla del wólof (palabra comprobada en fuente fiable o, si no, en español). La llama del juego es la sobrina de la maestra.
- 2026-12-29 · **Brasil** (Arq): maestro Tatu, un armadillo con el surdo; la lección, «el hueco también se toca», y el gesto de guía, ir al paso del otro (reservados a la despedida). Sin candomblé ni orixás; el Cristo del Corcovado puede salir en el paseo como monumento, una línea y nada más; pueblos indígenas con nombre y en presente; la esclavitud en una frase sobria; sin alcohol ni trajes de carnaval con poca ropa. Sellos en portugués comprobados. Música del apartado: Chiquinha Gonzaga y Nazareth, sin repetir Tico-Tico (ya está en el juego).
- 2026-12-29 · **Antártida** (Arq): maestro Siete, un pingüino emperador al que los científicos llaman por el número de su anilla; la lección es el corro (el calor se reparte por turnos) y el gesto de guía, ponerse del lado del viento para tapar a otro (reservado a la despedida). Nada religioso (tampoco las capillas de las bases); no hay pueblo de allí y se dice, sin inventar folclore; las muertes de exploradores, en una frase sobria, y nada de los perros de las expediciones; el hielo que se pierde, un dato en una frase, sin sermón. Sellos en español. Música: grabaciones del gramófono de las expediciones. En el mapa, una franja blanca al pie con el punto.
- 2026-12-29 · **Australia** (Arq): maestra Ru, una cangura roja con su cría en la bolsa; la lección es mirar dónde vas a caer antes de saltar, y el gesto de guía, pararse en el borde y esperar (reservado a la despedida). Nada sagrado: no se cuentan relatos de los pueblos aborígenes ni sale el didyeridú; los pueblos se nombran en presente y Uluru sale como paisaje, diciendo que no se sube porque ellos lo pidieron. Sin el tópico de «todo te mata». La colonización, si sale, en una frase sobria. «Doce Apóstoles» es un nombre de lugar y puede salir. Sellos en inglés.
- 2026-12-29 · Juegos de la ruta (Arq): todos están hechos por Sonnet salvo el torneo final de España, que es de Fable; no hace falta preguntar por Opus.
- 2026-12-29 · **Madagascar** (Arq): maestra Maki, lémur de cola anillada que manda en su grupo; la lección es ir juntas con la cola en alto, y el gesto de guía (solo en la despedida), volverse a mirar si la siguen y esperar. Sellos en malgache comprobados. Fuera enteros el culto a los antepasados, los tabúes y las ceremonias (el indri, solo como animal); nada de la película; el bosque que se pierde, una frase; la pobreza no es tema.
- 2026-12-29 · **Sin personajes inventados de pueblos reales** (Arq, a raíz de Budj Bim): «No ponemos a una persona inventada de un pueblo real a hablar por él»; lo cuenta la pulga o el narrador, con lo que ese pueblo dice públicamente y citas solo reales. Vale para todas las paradas.
- 2026-12-29 · **Sudáfrica** (Arq): maestro Meerkat, suricata centinela; la lección es estarse quieta y mirar, y el gesto de guía (solo en la despedida), hacer de centinela. Un sello en cada lengua del país, cada palabra comprobada, y el del país «South Africa». Historia: el celacanto de 1938 y las colas para votar de 1994 con Mandela («una historia de esperanza: corta, con hechos, sin escenas duras», diciendo qué era el apartheid en una o dos frases claras); el niño de Taung, si cabe, en el paseo. Cuentos khoekhoe de Bleek y Honey, con el título de Bleek solo en CREDITOS. Sin «los cinco grandes»; la caza furtiva, una frase; del Bo-Kaap, solo casas y colores.
- 2026-12-29 · **«Nkosi Sikelel' iAfrika»** (Arq): entra en la música de Sudáfrica «como himno e historia, con respeto y sin chistes; la regla es no hacer gags, y esto es historia». Aclara el alcance de «nada religioso»: lo vetado son los gags y las figuras sagradas como personaje, no la historia contada con respeto.

## El cómic de Briska: «Las cosas de Briska» (Javier, 2026-12-27) — `/Juegos/Comic`
- **Cuatro viñetas cada lunes** desde el 28-12-2026, con archivo de todos los números. Tarjeta en las portadas (Para ti y la de los niños) y en
  Juegos; no en Gastos. Los invitados no lo ven (salen las caricaturas de la familia).
- **Lo elige el servidor** (`Services/Comic.cs`): si hay guion de fecha (Nochevieja, Reyes, San Valentín…), ese; si no, dos semanas con algo que pasó
  de verdad en la app la semana anterior (récord, Briska nueva, racha) y una suelta. No repite guion hasta gastar los demás, y protagoniza
  quien lleve más tiempo sin salir. Nunca se publica un dato inventado, tampoco al elegirlo a mano; la primera partida solo es récord si gana a alguien. El número guarda sus datos: el archivo no cambia aunque luego caiga el récord.
- **Guiones** en `Seed/comic/guiones.txt` (31; el formato, en la cabecera). La broma siempre a costa de Briska, nunca de quien sale: ni marcas malas ni
  comparaciones. Frases con {quien} sin género. Las Briskas del dado no se enseñan disfrazadas (son sorpresa). Tras tocarlos: `node tools/comic/revisa.js`.
- **Admin → El cómic de Briska**: Javi ve todos los guiones con datos de ejemplo y puede cambiar el de la semana.
- Caricaturas recortadas en `Seed/comic/img` (solo con sesión, nunca en wwwroot). Escenarios en SVG propios, con versión de noche y de modo oscuro.

## Briska y el calcetín perdido (Javier, 2026-12-28) — `/Juegos/Calcetin`
- Aventura gráfica en cinco capítulos, **uno por semana**, con **una partida por persona**. Al acabar el 5, una **Briska especial**, a juego con las del
  taller: secreta (silueta) hasta entonces. El final sorpresa del 5 se cuenta a Arq antes de hacerlo.
- Hilo: el calcetín de la suerte de Elsa. Briska es inocente y lo demuestra. **Quién lo tiene no se cuenta** en ningún texto visible hasta el 5.
- Tono: gags en la primera frase, nadie de la familia queda mal, y ni marcas ni comparaciones. La familia sale con sus dibujos del cómic (solo con sesión).
- Nadie se atasca: pistas de Bripulgosa en tres pasos, sin coste. Los diez calcetines escondidos de cada capítulo son extra.
- La primera vez que se termina un capítulo da una tirada del dado.
- **Historia seria, sin gag de Briska encima** (Arq, 2026-12-29, por las colas de 1994): en un capítulo así Briska solo escucha o se queda quieta; nada que suene a chiste sobre los hechos, aunque vaya después. Y un pie de foto no nombra a nadie que la ficha de la foto no nombre.
- **Kenia** (Arq, 2026-12-29): maestro Nyumbu (ñu), lección «pole pole», gesto de guía en la despedida (Briska trota al paso de la cría más lenta, sin llamarlo guiar); sellos en suajili; historia: Wangari Maathai y Kip Keino en México 1968; 1.500 m sumando. Cuidados: los masáis no son decorado ni personaje; sin safari ni «cinco grandes»; la colonia, una frase; la pobreza no es tema; de por qué ganan los corredores, solo altitud, costumbre y trabajo, con fuente. Música: la elige Arq; fondo solo con pieza larga y limpia.
- **Etiopía** (Arq, 2026-12-29): maestra Kebero (loba etíope, pariente lejana de Briska); lección: las cosas tienen pasos y no se salta ninguno, y se hacen para los demás; gesto de guía: servir primero a otro y esperar turno; sellos en amárico con Noto Sans Ethiopic recortada; historia: Lucy (1974) y el café (Kaldi, como leyenda); Bikila, en el paseo. La ceremonia del café, como costumbre de casa; Lalibela, solo en el paseo y como arquitectura; el calendario, como curiosidad. Fuera del todo «nunca fue colonia»; el hambre y la guerra no son tema.
- **Café de Etiopía** (Arq, 2026-12-29): abol, tona y bereka se nombran una sola vez, en las reglas, como costumbre del país y sin traducir; en el juego, «tercera ronda». La puntuación no cambia.
- **Letras de otra escritura dentro del texto**: si una palabra en su escritura sale en un diario o una etiqueta, la fuente recortada se declara también como reserva de Cormorant Garamond y Nunito, con una `@font-face` por cada peso y estilo en uso (el navegador solo las junta si coinciden).
- **España** (Arq, 2026-12-29; es para el 10-6, sin prisa): sin maestro nuevo, en su sitio sale «La maestra Briska · antes aspirante» y las pruebas las ponen los maestros del viaje, que vienen a casa. La prueba de reflejos es el torneo: una casilla por cada juego del viaje, que se sella al cumplir su reto del día desde que abre España (enganchado a `Marcas.Apuntar`, guardado en Config, sin migración); 12 casillas superan la prueba; Briskas a las 6, 12, 18 y todas; tabla de la casa y fila «entre todos»; el torneo se queda abierto para siempre. Las otras cuatro pruebas, de Atlas, cortas. «Casa» no se sitúa en ningún pueblo. Sello en español. Remate del hilo: Briska lleva a los maestros de la estación a casa al paso de cada uno; se planta la semilla; el último sello es su propia huella. La familia en el final, pendiente de Javier: prepararlo sin nadie, pero que quepa una escena corta de llegada con las caricaturas, sin diálogos.
- **Cuentos de tradición oral tomados de una recopilación con derechos** (Arq, 2026-12-29): valen si el cuento es de tradición oral y no una invención del recopilador. El cuento tradicional no tiene dueño; lo protegido es la redacción del recopilador. Se cuenta con estructura y palabras propias (nada de paráfrasis frase a frase), se acredita al pueblo y se cita la recopilación como fuente.
