# Pruebas y simulador de «Cacas al cubo»

El motor es puro y está al principio de `wwwroot/js/cacas.js` (en Node, `require` lo devuelve).
- `node tools/cacas/pruebas.js`: las reglas, una a una.
- `node tools/cacas/sim.js [A|B] [partidas]`: un bot juega con el motor real. Cada perfil tiene ms por toque y despistes (ratos de 0,9 s
  sin hacer nada); planifica la ruta con los ascensores y nunca se tira al hueco, así que una persona fallará algo antes.

**Al tocar `AJ` (curva, cabinas, agacha…), volver a pasar los dos.** Medianas de 40 partidas (2026-12-27):

| Perfil | A: puntos · minutos · llegan a 100 | B: puntos · minutos |
|---|---|---|
| muy patoso, 650 ms | 48 · 1,7 · 0 % | 20 · 0,7 |
| principiante, 480 ms | 98 · 2,5 · 45 % | 37 · 1,1 |
| normal, 340 ms | 194 · 3,7 · 100 % | 70 · 1,5 |
| bueno, 240 ms | 392 · 5,7 · 98 % | 227 · 2,8 |
| fiera, 160 ms | 733 · 7,9 · 100 % | 563 · 5,2 |
| perfecto, 100 ms | 1058 · 9,5 · 100 % | 893 · 7,1 |
