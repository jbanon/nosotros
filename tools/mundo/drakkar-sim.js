// Pruebas de «El drakkar de Briska» y un bot que apunta al témpano más cercano (para calibrar).   node tools/mundo/drakkar-sim.js
const M = require('../../wwwroot/js/mundo/drakkar-motor.js');
const assert = require('assert');
const { W, H } = M.AJ;

const mar = s => M.crear({ semilla: s }).tempanos.map(t => [t.x, t.y, t.vx]);
assert.deepStrictEqual(mar(5), mar(5));
// un témpano grande pide dos hachazos; al partirse salen tres; el hacha vuelve a la mano
let st = M.crear({ semilla: 1 });
st.tempanos = [{ talla: 2, x: W / 2, y: H / 2 - 90, r: 39, golpes: 2, vx: 0, vy: 0 }];
for (let i = 0; i < 180; i++) M.paso(st, { tira: i === 0 });
assert.strictEqual(st.tempanos.length, 1); assert.strictEqual(st.hachas.length, 0);
for (let i = 0; i < 40; i++) M.paso(st, { tira: i === 0 });
assert.strictEqual(st.tempanos.length, 3); assert(st.puntos >= 40);

function juega(semilla, reflejo) {
  const st = M.crear({ semilla }); let m = {};
  while (st.estado === 'jugando' && st.t < 600) {
    if (Math.round(st.t * 60) % reflejo === 0) {
      const b = st.barco, blancos = [...st.tempanos, ...(st.sierpe ? [st.sierpe] : [])];
      let top = null, d0 = 1e9;
      for (const o of blancos) { const d = Math.hypot(M.dif(o.x, b.x, W), M.dif(o.y, b.y, H)); if (d < d0) { d0 = d; top = o; } }
      if (top) { const t = d0 / M.AJ.HACHA_V, rumbo = Math.atan2(M.dif(top.y, b.y, H) + top.vy * t, M.dif(top.x, b.x, W) + top.vx * t); m = { rumbo, tira: Math.abs(M.dif(rumbo, b.a, Math.PI * 2)) < .15 && d0 < 190, remo: d0 > 160 || st.flota.includes(top) }; }
      else m = {};
      // si algo está encima, se aparta remando
      const peligro = [...st.tempanos, ...(st.sierpe && st.sierpe.asoma ? [st.sierpe] : [])].map(o => ({ dx: M.dif(b.x, o.x, W), dy: M.dif(b.y, o.y, H), r: o.r })).filter(o => Math.hypot(o.dx, o.dy) < o.r + 45).sort((a, c) => Math.hypot(a.dx, a.dy) - a.r - Math.hypot(c.dx, c.dy) + c.r)[0];
      if (peligro) m = { rumbo: Math.atan2(peligro.dy, peligro.dx), remo: true, tira: m.tira };
    }
    M.paso(st, m);
  }
  return st;
}
for (const reflejo of [6, 20]) {
  const r = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => juega(s, reflejo));
  const med = k => r.map(k).sort((a, b) => a - b)[5];
  console.log(`bot que decide cada ${reflejo} tics: mediana ${med(s => s.puntos)} puntos, ola ${med(s => s.ola)}, ${Math.round(med(s => s.t))} s`);
}
console.log('todo bien');
