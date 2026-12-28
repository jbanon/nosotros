# Taller de Briskas (Salón de la BriskaFama)

`taller.js` monta cada Briska como BriskaBird (sin cuello: la cabeza apoyada en un cuerpo redondo): pelo/cuernos
(`pelo`), relleno del color del cuerpo detrás de la cabeza (`color`), cuerpo en SVG (`detras`, subido y agrandado con
`CUERPO`) con una luz general suave, cabeza recortada de `wwwroot/img/briska/briskabird.png`
(polígono `CABEZA`), adornos (delante) y coloretes. Salida: PNG de 460 de ancho con fondo transparente; en la app van en
WebP (460 px, calidad 0,95 desde el canvas: 30-50 KB cada una).

## Cómo se dibuja (repaso de calidad, 2026-12-07; vara de medir: briskabird y briskanguro)
Nada de elipses planas ni trazos gordos con punta redonda como brazos. Cada pieza se hace con las ayudas del taller, que
ya ponen trazo grueso, sombra de celda (izquierda/abajo) y luz (arriba a la derecha):
- `forma(d, color, {sombra, luz, dentro, borde})`: forma cerrada con sombra y luz recortadas a la propia forma.
- `miembro(puntos, ancho0, ancho1, color)`: brazo/pierna/cola/cuerno que sigue una curva (con codo o rodilla), afilado.
- `cinta(puntos, ancho0, ancho1, colores)`: franjas de colores en cinta (crin y cola del unicornio).
- `patita(x, y, r, giro, color)`: pata con cuatro dedos y luz en el dorso; `zapato(x, y, color)`: zapatilla con suela.
- `sentada(color, {barriga, cola, pies, manos})`: cuerpo de animal sentado como Briskanguro (pecho, barriga clara,
  muslos, pies hacia delante, patas delanteras); `TORSO` + `piernas()` para los disfraces de pie.
Proporciones: el cuerpo es tan ancho como la cabeza; los adornos llevan su volumen y reflejo; lo que sobresalga por
arriba pide `arriba` (margen extra) y nada debe pasar de x=420 (se recorta).

Para regenerar una: un HTML con `<script>window.B="geko"</script><script src="taller.js"></script>` junto a
`briskabird.png`, abierto en Chromium; `window.salida()` devuelve el PNG como data URL (para WebP, envolverlo
recodificando por canvas con `toDataURL('image/webp', 0.95)`, como hace `rasca.html`). Comprobar siempre una hoja de
contacto con briskabird y briskanguro al lado, sobre fondo claro y oscuro.
Para añadir una nueva: una entrada en `BRISKAS` (aquí) y otra en `Services/Briskas.cs` con el mismo id.

## Briska Noel con la cara de cada uno (2026-12-14)
`salidaCara('raquel')` (en vez de `salida()`) monta el cuerpo de `noel` con la cabeza de la caricatura, orejas de labrador sacadas de
`briskabird.png`, gorro y media croqueta en la mano. Los contornos de cada cara están en `CARAS`, en píxeles del original. Necesita
`cabezas/{slug}.jpg` junto al HTML: las caricaturas de 864×1152 de `App_Data/pensar/originales/` (fuera del repo). La salida va en WebP a
`Seed/pensar/img/noel-{slug}.webp`, nunca a wwwroot. Chromium, con `--allow-file-access-from-files`.

## BriskaPedorra (2026-12-18)
`B="pedorra"` con `salida()`, como las demás; usa `nube()` y el hueco `regazo` de `sentada()`. Va en WebP a `Seed/detras/pedorra.webp`
(nunca a wwwroot: es secreta como «¡Elsa, detrás!»).

## Briskas de China (2026-12-27, «Briska por el mundo»)
`kungfu`, `terracota`, `dragon`, `panda`, `opera`, `reymono` y `emperatriz`, al final de `BRISKAS`. Ayudas nuevas: `cuentas()` (collares e
hileras de perlas), `bota()` (calzado de tela con suela) y, en `sentada()`, `colorMuslos` y `colorBrazos` (el panda). Tramas `placas`
(armadura de terracota) y `lishui` (las olas del bajo de la túnica imperial). Las cintas y diademas que van en la frente llevan un
`translate(0, 24)`: sin él flotan por encima de la cabeza. Van en WebP a `wwwroot/img/briska/premios/` y en `Briskas.China`.

## Hornada 3 del dado (2026-12-28)
`bombera`, `jardinera`, `dj`, `detective`, `surfista`, `ninja`, `abuelita`, `doctora`, `vaquera`, `maga`, `cartera` y `pintora`, al final de
`BRISKAS`. Para las gafas, los ojos caen en (221,101) y (295,98) del lienzo. Si Chromium sin ventana falla alguna al renderizar, repetir.

## Briskas de Japón (2026-12-28, «Briska por el mundo»)
`karateka`, `sumo`, `maiko`, `kabuki`, `haiku`, `samurai` y `shogun`, al final de `BRISKAS`; van en `Briskas.Japon`. La sombrilla de la
maiko y la nuca del casco del samurái van en `pelo` (detrás de la cabeza). Las rayas de la kabuki se pintan sobre la cara: rojo sobre un
filo claro, lejos de los ojos. Si una no sale en Chromium sin ventana, subir `--virtual-time-budget` (la maiko pide más de 8 s).
