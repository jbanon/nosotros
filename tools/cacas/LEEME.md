# Pruebas y simulador de «Cacas al cubo»

El motor es puro y está al principio de `wwwroot/js/cacas.js` (en Node, `require` lo devuelve).
- `node tools/cacas/pruebas.js`: las reglas, una a una.
- `node tools/cacas/sim.js [A|B] [partidas]`: un bot juega con el motor real. Cada perfil tiene ms por toque y despistes (ratos de 0,9 s
  sin hacer nada); planifica la ruta con los ascensores y nunca se tira al hueco, así que una persona fallará algo antes.

**Al tocar `AJ` (curva, cabinas, agacha…), volver a pasar los dos.** Medianas de 40 partidas (2026-12-28, con palanca en los apeaderos de abajo):

| Perfil | A: puntos · minutos · llegan a 100 | B: puntos · minutos |
|---|---|---|
| muy patoso, 650 ms | 35 · 1,5 · 0 % | 17 · 0,8 |
| principiante, 480 ms | 95 · 2,6 · 35 % | 35 · 1,1 |
| normal, 340 ms | 193 · 4,0 · 93 % | 106 · 1,9 |
| bueno, 240 ms | 418 · 6,7 · 98 % | 273 · 3,8 |
| fiera, 160 ms | 782 · 8,7 · 100 % | 682 · 6,2 |
| perfecto, 100 ms | unos 5000 · 20 (tope del simulador) | más de 5000 · 20 |
