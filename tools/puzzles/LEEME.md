# Taller de puzzles graciosos (Javier, 2026-12-26)
Montajes para Juegos › Puzzle › Rápidos, hechos solo con lo que ya hay en el repo: caricaturas (`Seed/pensar/img`), Briskas, cuadros
de `Seed/arte-img` (solo obras sueltas, para no destripar capítulos) y la foto de las secuoyas.

- `taller.js`: recortes y composición en canvas; una función por puzzle (`secuoyas`, `museo`, `fotos`, `torre`).
- `node genera.js [nombre…]` los guarda en `Seed/puzzle/{nombre}.webp` (menos de 400 KB). Chromium necesita `LD_LIBRARY_PATH` como el resto.
- Llevan las caras de la familia: **nunca en wwwroot**. Los sirve `/Juegos/Puzzle?handler=Montaje`. Al rehacer uno, subir la `v` de la URL.
- Fuera a propósito: BriskaPedorra (secreta) y las Briskas del dado (en el Salón son una silueta hasta ganarlas).
- Uno nuevo: función en `PUZZLES`, nombre en `OnGetMontaje` y línea al final de `Imagenes` (el Salón usa las dos primeras).
