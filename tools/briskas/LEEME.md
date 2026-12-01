# Taller de Briskas (Salón de la BriskaFama)

`taller.js` monta cada Briska: cuerpo en SVG (detrás), cuello, cabeza recortada de `wwwroot/img/briska/briskabird.png`
(polígono `CABEZA`), adornos (delante) y coloretes. Salida: PNG 420x460 con fondo transparente.

Para regenerar una: un HTML con `<script>window.B="geko"</script><script src="taller.js"></script>` junto a
`briskabird.png`, abierto en Chromium; `window.salida()` devuelve el PNG como data URL.
Para añadir una nueva: una entrada en `BRISKAS` (aquí) y otra en `Services/Briskas.cs` con el mismo id.
