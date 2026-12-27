# Briska y el calcetín perdido

Aventura gráfica por capítulos (`/Juegos/Calcetin`). Un capítulo = `Seed/calcetin/capN.json` + sus dibujos en `Pages/Shared/_CalcetinDibujos.cshtml`.

- **Fechas**: `Seed/calcetin/capitulos.json`. Sin `desde`, sale cerrado. Javi entra antes de la fecha, para probarlo.
- **Motor**: `wwwroot/js/calcetin-motor.js` (arriba explica condiciones y reglas). Pantalla: `wwwroot/js/calcetin.js`.
- **Comprobar**: `node tools/calcetin/comprueba.js [cap1]`. Juega todos los caminos y avisa de atascos, reglas muertas, paneles con más de una solución, dibujos que faltan y textos largos.

Capítulo nuevo: escenas de «ancho» × 620 con el suelo en y=440 y nada que tocar por encima de y=105; cada cosa con `x`, `y` (el centro), `w`, `h` y sus tres verbos (oler, coger, morder), siempre con una última regla sin condición; diez calcetines escondidos (`c1`…`c10`); objetivos en orden, con tres pistas cada uno; `cierre` para el final. Solo habla quien está en la escena. Naia es la de la guitarra; Miranda, la que baila.
