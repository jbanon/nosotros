// Pruebas de «Las piñatas de Briska» y jugadores de mentira para calibrar.   node tools/mundo/pinatas-sim.js
const M = require('../../wwwroot/js/mundo/pinatas-motor.js');
const assert = require('assert');
const { AJ } = M;

/** Un jugador: decide cada `lento` s, apunta con `error` px y ve los chiles cuando están a `vista` px. */
function juega(semilla, { lento, error, vista, goloso }) {
  const st = M.crear({ semilla });
  let z = semilla * 131 + 5; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let toca = 0, meta = AJ.W / 2;
  while (st.estado === 'juego' && st.t < 600) {
    if (st.t >= toca) {
      toca = st.t + lento;
      const bajas = st.pinatas.slice().sort((a, b) => b.y - a.y || Math.abs(M.xDe(st, a) - st.x) - Math.abs(M.xDe(st, b) - st.x));
      const p = bajas[0];
      if (p) { const vuelo = (AJ.Y - p.y) / AJ.PELOTA; meta = M.xDe({ t: st.t + vuelo }, p) + (r() - .5) * 2 * error; }
      const dulce = goloso && st.cosas.find(o => o.k !== 'chile' && o.y > 420 && o.y < AJ.Y && (!p || p.y + p.r < AJ.SUELO - 60));
      if (dulce) meta = dulce.x;
      const chile = st.cosas.find(o => o.k === 'chile' && o.y > AJ.Y - vista && o.y < AJ.Y + 10 && Math.abs(o.x - meta) < 34);
      if (chile) meta = chile.x + (chile.x > AJ.W / 2 ? -48 : 48);
    }
    M.paso(st, { meta });
  }
  return st;
}
const a = M.crear({ semilla: 4 }), b = M.crear({ semilla: 4 });
for (let i = 0; i < 900; i++) { M.paso(a, { meta: 100 }); M.paso(b, { meta: 100 }); }
assert.deepStrictEqual(a, b, 'misma semilla, misma partida');
// quieto y sin apuntar se pierde pronto
const q = M.crear({ semilla: 2 }); while (q.estado === 'juego' && q.t < 300) M.paso(q, {});
assert(q.estado === 'fin' && q.tanda <= 3, 'quieto no se llega lejos');
for (const [n, j] of [['bueno', { lento: .12, error: 8, vista: 190, goloso: true }], ['normal', { lento: .3, error: 24, vista: 120, goloso: true }], ['torpe', { lento: .6, error: 50, vista: 80, goloso: true }]]) {
  const res = Array.from({ length: 30 }, (_, i) => juega(i + 1, j));
  const med = f => res.map(f).sort((x, y) => x - y)[15];
  console.log(`${n}: tanda ${med(s => s.tanda)} · ${med(s => s.puntos)} puntos · ${Math.round(med(s => s.t))} s · por chile ${res.filter(s => s.fin === 'chile').length}/30 · máx ${Math.max(...res.map(s => s.puntos))}`);
}
console.log('todo bien');
