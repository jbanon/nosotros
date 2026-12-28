// Pruebas de «Las Olimpiadas de Briska» y atletas de mentira para calibrar.   node tools/mundo/olimpiadas-sim.js
const M = require('../../wwwroot/js/mundo/olimpiadas-motor.js');
const assert = require('assert');
const { AJ } = M;

/** Un atleta: `cada` s entre zancadas (±`baile`), ángulo de salto, metros antes de la raya a los que despega y el pulso
 *  (segundos de error al soltar el disco). */
function compite(semilla, { cada, baile, angulo, margen, ojo }) {
  const st = M.crear({ semilla });
  let z = semilla * 97 + 1; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let toca = 0, pata = 'i', giro = 0;
  while (st.estado !== 'fin') {
    if (st.estado === 'visto' || st.estado === 'hecha') { M.sigue(st); toca = 0; giro = 0; continue; }
    const p = M.nombre(st), m = {};
    if (p === 'disco') {
      m.mantiene = true;
      if (st.reloj > AJ.CARGA * .85) { if (!giro) giro = (r() - .5) * 2 * ojo * AJ.GIRO1 || 1e-9; if (Math.abs(st.fase - giro) <= st.giro * AJ.DT) m.suelta = true; }
    } else {
      if (st.reloj >= toca && !st.vuelo) { pata = pata === 'i' ? 'd' : 'i'; m.pata = pata; toca = st.reloj + cada + (r() - .5) * 2 * baile; }
      if (p === 'salto' && !st.vuelo) {
        const aprieta = AJ.PASILLO - margen - st.v * (angulo / AJ.SUBE_ANGULO);
        if (st.x >= aprieta) { m.mantiene = st.angulo < angulo; m.suelta = !m.mantiene; }
      }
    }
    M.paso(st, m);
  }
  return st;
}
// el oro del salto se puede: apurando la raya y a compás se pasa de sobra a la cabra
const apurado = Math.max(...Array.from({ length: 60 }, (_, i) => compite(5, { cada: .213, baile: 0, angulo: 45, margen: i * .1, ojo: 0 }).marcas.salto ?? 0));
assert(apurado > 7, 'el salto perfecto debe ganar a la cabra: ' + apurado);
console.log('salto apurando la raya:', apurado, 'm');
// misma semilla, mismos rivales
assert.deepStrictEqual(M.crear({ semilla: 3 }).rivales, M.crear({ semilla: 3 }).rivales);
// machacar no sirve: a compás se corre mucho más que aporreando
const fino = compite(5, { cada: AJ.RITMO, baile: 0, angulo: 45, margen: .4, ojo: 0 });
const bruto = compite(5, { cada: .07, baile: 0, angulo: 45, margen: .4, ojo: 0 });
assert(fino.marcas.carrera < (bruto.marcas.carrera ?? 99) - 2, 'machacar no debe ganar');
assert(compite(5, { cada: .17, baile: 0, angulo: 45, margen: 1, ojo: 0 }).marcas.carrera > fino.marcas.carrera, 'correr por delante del compás no compensa');
// pasarse de la raya es nulo
assert.strictEqual(compite(5, { cada: AJ.RITMO, baile: 0, angulo: 45, margen: -3, ojo: 0 }).marcas.salto, null);
for (const [n, a] of [['perfecto', { cada: .213, baile: 0, angulo: 45, margen: 1, ojo: 0 }], ['bueno', { cada: .23, baile: .03, angulo: 45, margen: 1, ojo: .04 }],
  ['normal', { cada: .25, baile: .07, angulo: 38, margen: 1.4, ojo: .08 }], ['torpe', { cada: .34, baile: .1, angulo: 62, margen: 2.5, ojo: .15 }], ['aporrea', { cada: .08, baile: .02, angulo: 45, margen: 1, ojo: .08 }]]) {
  const r = Array.from({ length: 30 }, (_, i) => compite(i + 1, a));
  const med = f => r.map(f).sort((a, b) => a - b)[15];
  const oros = r.reduce((s, x) => s + Object.values(x.medallas).filter(v => v === 1).length, 0) / 30;
  console.log(`${n}: ${med(s => s.puntos)} puntos · carrera ${med(s => s.marcas.carrera ?? 99).toFixed(1)} s · salto ${med(s => s.marcas.salto ?? 0).toFixed(2)} m · disco ${med(s => s.marcas.disco ?? 0).toFixed(1)} m · oros ${oros.toFixed(1)}`);
}
console.log('todo bien');
