# Simulador de «Cacas al cubo»

`sim.js` es un bot que juega con el motor real del juego (`wwwroot/js/cacas.js` expone `window.cacasMotor`) a un ritmo
fijo de milisegundos por movimiento, y mide: pisotones, holgura mínima del plan de salvación, ventana mínima (ms desde
que un niño aparece hasta que pisa una caca), niños retrasados por la comprobación de «salvable» y puntos por minuto.

Se ejecuta en Chromium sin interfaz con la herramienta de capturas del scratchpad (modo `--html`): un HTML con
`<script src="file:///…/wwwroot/js/cacas.js"></script><script src="sim.js"></script>` y
`dotnet run --no-build -- --html sim.html salida.png`; los resultados salen por la consola (`consola: …`).
Con `?detalle` en la URL del HTML imprime el estado en cada pisotón.

Resultados (2026-12-08, 10 semillas): bot a 150 y 170 ms/mov, 0 pisotones en 10 min de progresión natural y en 5 min
a tope (tic 230 ms); a 200 ms/mov, 2 pisotones en 50 min a tope; a 250 ms/mov pierde en ~1 min a tope. Jugador flojo
(300 ms/mov): muere a los 6-8 min con 120-170 puntos; muy flojo (400 ms/mov): 4-8 min, 60-200 puntos.
