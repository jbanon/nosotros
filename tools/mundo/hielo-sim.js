// Comprueba los niveles de «Briska sobre hielo»: que cada solución guardada resuelve y es la más corta.
//   node tools/mundo/hielo-sim.js
const M = require('../../wwwroot/js/mundo/hielo-motor.js');
const assert = require('assert');
const niveles = require('../../Seed/hielo-niveles.json');
assert.strictEqual(niveles.length, 15);
niveles.forEach((n, k) => {
  const st = M.crear(n.filas);
  for (const j of n.solucion) assert(M.juega(st, j), `${n.nombre}: jugada ${j}`);
  assert(st.ganado && n.solucion.length === n.par, n.nombre);
  assert.strictEqual(M.resuelve(M.crear(n.filas)).length, n.par, n.nombre + ': hay una más corta');
  while (M.deshaz(st)); assert.deepStrictEqual([st.briska, st.pinguinos, st.comidos], [st.n.briska, st.n.pinguinos, []], n.nombre + ': deshacer');
  console.log(`${k + 1} ${n.nombre}: ${n.par} jugadas, ${st.n.peces.length} peces, ${st.n.pinguinos.length} pingüinos`);
});
console.log('todo bien · máximo', niveles.length * 500, 'puntos');
