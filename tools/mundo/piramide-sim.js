// Comprueba «Las trampas de la pirámide»: cada tablero se gana siguiendo solo las pistas (sin adivinar) y mide cuánto tarda
// en generarse.   node tools/mundo/piramide-sim.js [tableros por nivel]
const M = require('../../wwwroot/js/mundo/piramide-motor.js');
const assert = require('assert');
const N = +process.argv[2] || 300;
for (const nivel of [1, 2, 3]) {
  const L = M.NIVELES[nivel]; let peor = 0, total = 0;
  for (let semilla = 1; semilla <= N; semilla++) {
    const t0 = Date.now(), st = M.crear(semilla * 7919, nivel), ms = Date.now() - t0;
    total += ms; peor = Math.max(peor, ms);
    assert(M.resoluble(st), `nivel ${nivel} semilla ${semilla}: hay que adivinar`);
    assert.strictEqual(st.trampa.reduce((a, x) => a + x, 0), L.trampas);
    assert.deepStrictEqual([...M.crear(semilla * 7919, nivel).trampa], [...st.trampa], 'misma semilla, mismo tablero');
    for (let k = 0; st.estado === 'jugando'; k++) {
      const p = M.pista(st);
      assert(p && k < 500, `nivel ${nivel} semilla ${semilla}: sin pista`);
      if (p.marca !== undefined) M.marca(st, p.marca); else assert.strictEqual(M.abre(st, p.abre).trampa, -1, 'una pista lleva a una trampa');
    }
    assert.strictEqual(st.estado, 'ganada');
  }
  console.log(`nivel ${nivel} (${L.cols}×${L.filas}, ${L.trampas} trampas): ${N} tableros resueltos sin adivinar; generar: media ${(total / N).toFixed(1)} ms, peor ${peor} ms`);
}
// caer y levantarse
const st = M.crear(1, 1), t = st.trampa.indexOf(1);
assert.strictEqual(M.abre(st, t).trampa, t); assert.strictEqual(st.estado, 'caida');
M.levanta(st); assert.strictEqual(st.estado, 'jugando'); assert(st.marca[t] && st.tropiezos === 1);
console.log('todo bien');
