# Taller de Briskas (Salón de la BriskaFama)

`taller.js` monta cada Briska como BriskaBird (sin cuello: la cabeza apoyada en un cuerpo redondo): pelo/cuernos
(`pelo`), relleno del color del cuerpo detrás de la cabeza (`color`), cuerpo en SVG (`detras`, subido y agrandado con
`CUERPO`) con sombreado, cabeza recortada de `wwwroot/img/briska/briskabird.png`
(polígono `CABEZA`), adornos (delante) y coloretes. Salida: PNG de 460 de ancho con fondo transparente; en la app van en WebP sin pérdida (`-lossless 1`).

Para regenerar una: un HTML con `<script>window.B="geko"</script><script src="taller.js"></script>` junto a
`briskabird.png`, abierto en Chromium; `window.salida()` devuelve el PNG como data URL.
Para añadir una nueva: una entrada en `BRISKAS` (aquí) y otra en `Services/Briskas.cs` con el mismo id.
