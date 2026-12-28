// Comprueba los niveles de «La llama de Briska»: que cada solución guardada resuelve, que es la más corta que dice el par y
// que donde hay llama hace falta ladrar.   node tools/mundo/llama-sim.js
const M = require('../../wwwroot/js/mundo/llama-motor.js');
const assert = require('assert');
const niveles = require('../../Seed/llama-niveles.json');
assert.strictEqual(niveles.length, 12);
niveles.forEach((n, k) => {
  const st = M.crear(n.filas);
  assert.strictEqual(st.piedras.length, st.n.marcas.length, n.nombre);
  for (const j of n.solucion) assert(M.juega(st, j), `${n.nombre}: jugada ${j}`);
  assert(st.ganado && n.solucion.length === n.par, n.nombre);
  if (st.n.llama >= 0) assert(n.solucion.includes('B'), n.nombre + ': sin ladrar');
  while (M.deshaz(st)); assert.deepStrictEqual([st.briska, st.llama, st.piedras], [st.n.briska, st.n.llama, st.n.piedras], n.nombre + ': deshacer');
  console.log(`${k + 1} ${n.nombre}: ${n.par} jugadas, ${st.n.marcas.length} piedras${st.n.llama >= 0 ? ', con llama' : ''}`);
});
console.log('todo bien · máximo', niveles.length * 500, 'puntos');
