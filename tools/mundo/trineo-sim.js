// Pruebas de «El trineo de Briska» y bots para calibrar la ladera.   node tools/mundo/trineo-sim.js
const M = require('../../wwwroot/js/mundo/trineo-motor.js');
const assert = require('assert');
const { W, Y } = M.AJ;

const ladera = s => M.crear({ semilla: s }).cosas.map(c => [c.k, Math.round(c.x), Math.round(c.y)]);
assert.deepStrictEqual(ladera(9), ladera(9));
// un abeto frena y acerca la bola; una roca se salta; tres golpes seguidos acaban la bajada
let st = M.crear({ semilla: 1 });
const planta = k => st.cosas = [{ k, x: st.x, y: st.d + Y + 30, r: M.AJ.COSAS[k].r }];
planta('abeto'); for (let i = 0; i < 30; i++) M.paso(st); assert.strictEqual(st.golpes, 1); assert(st.bola < 70);
for (let i = 0; i < 120; i++) { st.cosas = []; M.paso(st); }
planta('roca'); M.paso(st, { salta: true }); for (let i = 0; i < 30; i++) M.paso(st); assert.strictEqual(st.golpes, 1); assert.strictEqual(st.saltos, 1);
for (let n = 0; n < 2; n++) { for (let i = 0; i < 140; i++) { st.cosas = []; M.paso(st); } st.bola = Math.min(st.bola, 64 - n * 36); planta('abeto'); for (let i = 0; i < 40; i++) M.paso(st); }
assert.strictEqual(st.estado, 'atrapado');

// el bot mira `ve` píxeles por delante, elige el carril con menos peligro y salta lo saltable; `torpe` = tics entre decisiones
function baja(semilla, torpe, ve) {
  const st = M.crear({ semilla }); let m = {};
  while (st.estado === 'jugando' && st.t < 600) {
    if (Math.round(st.t * 60) % torpe === 0) {
      const yo = st.d + Y; let top = null;
      for (let x = 20; x <= W - 20; x += 20) {
        let coste = Math.abs(x - st.x) * .02;
        for (const o of st.cosas) {
          const lejos = o.y - yo; if (lejos < -10 || lejos > ve) continue;
          const ox = o.x + (o.vx || 0) * lejos / Math.max(st.v, 100);
          if (Math.abs(ox - x) < o.r + 14) coste += o.k === 'regalo' ? -3 : o.k === 'rampa' || o.k === 'hielo' ? .5 : (ve - lejos) / ve * 20 + 5;
        }
        if (!top || coste < top.coste) top = { x, coste };
      }
      const cerca = st.cosas.some(o => M.AJ.COSAS[o.k].salta && o.k !== 'rampa' && o.k !== 'hielo' && o.y - yo > 5 && o.y - yo < st.v * .22 && Math.abs(o.x - st.x) < o.r + 10);
      m = { meta: top.x, salta: cerca };
    }
    M.paso(st, m);
  }
  return st;
}
for (const [nombre, torpe, ve] of [['bueno', 4, 320], ['normal', 14, 220], ['torpe', 26, 150]]) {
  const r = Array.from({ length: 30 }, (_, i) => baja(i * 131 + 7, torpe, ve));
  const med = f => r.map(f).sort((a, b) => a - b)[15];
  console.log(`bot ${nombre}: mediana ${med(M.metros)} m, ${Math.round(med(s => s.t))} s, ${med(M.puntos)} puntos`);
}
console.log('todo bien');
