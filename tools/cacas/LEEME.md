# Pruebas y simulador de «Cacas al cubo»

El motor es puro y está al principio de `wwwroot/js/cacas.js` (en Node, `require` lo devuelve).
- `node tools/cacas/pruebas.js`: las reglas, una a una.
- `node tools/cacas/sim.js [A|B] [partidas]`: un bot juega con el motor real. Cada perfil tiene ms por toque y despistes (ratos de 0,9 s
  sin hacer nada); planifica la ruta con los ascensores y nunca se tira al hueco, así que una persona fallará algo antes.

**Al tocar `AJ` (curva, cabinas, agacha…), volver a pasar los dos.** Medianas de 40 partidas (2026-12-27):

| Perfil | A: puntos · minutos · llegan a 100 | B: puntos · minutos |
|---|---|---|
| muy patoso, 650 ms | 29 · 1,4 · 0 % | 16 · 0,8 |
| principiante, 480 ms | 76 · 2,4 · 30 % | 35 · 1,1 |
| normal, 340 ms | 189 · 3,9 · 93 % | 94 · 1,8 |
| bueno, 240 ms | 340 · 5,9 · 98 % | 200 · 3,1 |
| fiera, 160 ms | 763 · 8,7 · 100 % | 656 · 6,1 |
| perfecto, 100 ms | más de 5000 · 20 (tope del simulador) | más de 5000 · 20 |
