// Pruebas del awalé y jugadores de mentira para calibrar a Briska.   node tools/mundo/awale-sim.js
const M = require('../../wwwroot/js/mundo/awale-motor.js');
const assert = require('assert');
const tablero = (h, turno = 0, granero) => { const st = M.crear(); st.h = h; st.turno = turno; const s = h.reduce((a, b) => a + b, 0); st.granero = granero || [(48 - s) >> 1, 48 - s - ((48 - s) >> 1)]; return st; };

// siembra saltándose el hoyo de salida
let r = M.siembra([12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0, 0);
assert.strictEqual(r.n[0], 0); assert.strictEqual(r.n[1], 2);
// captura en cadena hacia atrás
let st = tablero([0, 0, 0, 0, 0, 3, 1, 2, 1, 4, 0, 0]); assert(M.juega(st, 5)); assert.strictEqual(st.granero[0] - (48 - 11 >> 1), 2 + 3 + 2); assert.deepStrictEqual(st.h.slice(6, 9), [0, 0, 0]);
// no se deja al otro sin semillas: no captura
st = tablero([0, 0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 0]); assert.deepStrictEqual(M.siembra(st.h, 5, 0).capturas, []); assert.strictEqual(M.siembra(st.h, 5, 0).gana, 0);
// hay que dar de comer
st = tablero([4, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]); assert.deepStrictEqual(M.legales(st), [5]);
// siempre 48 semillas y las partidas acaban
function partida(semilla, a, b) {
  const st = M.crear({ semilla, nivel: 1, empieza: semilla % 2 });
  while (st.estado === 'juego') {
    assert(M.juega(st, M.piensa(st, st.turno ? b : a)));
    assert.strictEqual(st.h.reduce((x, y) => x + y, 0) + st.granero[0] + st.granero[1], 48);
    assert(st.jugadas < 2000, 'no acaba');
  }
  return st;
}
const jugadores = { atolondrado: { prof: 1, despiste: .6 }, normal: { prof: 2, despiste: .15 }, bueno: { prof: 6, despiste: 0 } };
for (const [n, j] of Object.entries(jugadores)) for (const nivel of M.NIVELES) {
  const res = Array.from({ length: 30 }, (_, i) => partida(i + 1, j, nivel));
  const gana = res.filter(s => s.ganador === 0).length, med = res.map(s => s.jugadas).sort((x, y) => x - y)[15];
  console.log(`${n} contra ${nivel.nombre}: gana ${Math.round(gana / .3)}% · ${med} jugadas`);
}
console.log('todo bien');
