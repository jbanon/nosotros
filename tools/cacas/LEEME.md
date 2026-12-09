# Simulador de «Cacas al cubo»

`sim.js` es un bot que juega con el motor real del juego (`wwwroot/js/cacas.js` expone `window.cacasMotor`). Modelo del
jugador: `msMov` ms por pulsación (en cada tic puede hacer msTic/msMov acciones, acumulando lo que sobra), conoce el ritmo de
los ascensores (planifica la ruta con ellos, por tics) y nunca se tira al hueco. Política: si un depósito de arriba va a
desbordarse (lleno + caca en camino o perro llegando), libera la columna desde abajo; si no, vacía el depósito que más rinde.
Es un jugador «perfecto» en planificación: una persona de verdad, con la misma velocidad, falla antes.

Se ejecuta en Chromium sin interfaz con la herramienta de capturas del scratchpad (modo `--html`): un HTML con
`<script src="file:///…/wwwroot/js/cacas.js"></script><script src="sim.js"></script>`; la configuración va en el hash
(`#ms,aTope(0/1),minutos`, p. ej. `#250,0,12`; sin hash, todas) y los resultados salen por la consola.

Resultados (2026-12-09, 8 semillas):
- Progresión normal (máx. 12 min): 170 ms/mov, 1.er fallo a los 6-10 min, dura 9,5 min, ~780 pts · 250 ms/mov, 1.er fallo
  5-8 min, 8,3 min, ~580 pts · 350 ms/mov, 1.er fallo 5-6,5 min, 6,7 min, ~340 pts · 500 ms/mov, 1.er fallo ~5 min, 6 min, ~260 pts.
- A tope (desde 500 pts): 170 ms/mov dura 2,6 min; 250 ms/mov, 1,8 min (primer fallo antes del minuto).
