# Briska y el calcetín perdido

Aventura gráfica por capítulos (`/Juegos/Calcetin`). Un capítulo = `Seed/calcetin/capN.json` + sus dibujos en `Pages/Shared/_CalcetinCapN.cshtml` (se cargan solo con ese capítulo; lo común y el 1, en `_CalcetinDibujos.cshtml`).

- **Tono**: Bripulgosa le quita hierro al caso, pero sin confesar nada: ni pistas físicas que descarten a la familia ni «digo» que la delaten. Y nada inventado sobre cómo es la casa de verdad o cada uno; si acaso, lo que se ve en su dibujo.
- **Fechas**: `Seed/calcetin/capitulos.json`. Sin `desde`, sale cerrado. Javi entra antes de la fecha, para probarlo.
- **Motor**: `wwwroot/js/calcetin-motor.js` (arriba explica condiciones y reglas). Pantalla: `wwwroot/js/calcetin.js`.
- **Comprobar**: `node tools/calcetin/comprueba.js [cap1]`. Juega todos los caminos y avisa de atascos, reglas muertas, paneles con más de una solución, dibujos que faltan y textos largos.

Capítulo nuevo: escenas de «ancho» × 620 con el suelo en y=440 y nada que tocar por encima de y=105; cada cosa con `x`, `y` (el centro), `w`, `h` y sus tres verbos (oler, coger, morder), siempre con una última regla sin condición; diez calcetines escondidos (`c1`…`c10`); objetivos en orden, con tres pistas cada uno; `cierre` para el final. Solo habla quien está en la escena. Naia es la de la guitarra; Miranda, la que baila.

Detalles: una regla con `ve` cambia de escena y su `luego` se dice al llegar; una línea `*` en `di` marca cuándo se redibuja la escena; `cara` es el gesto de Briska en reposo y `plinc`, de dónde viene el ruido; `arriba` habla desde fuera (cap. 2). Paneles: `mandos`, `cuerda` (ordenar: `en`, `junto`, `lejos`, `antes`), `parejas` y `eco` (escuchar y repetir; a los tres fallos, sale el orden escrito).
