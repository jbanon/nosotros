// La curva de «El salto del lémur», con bots: hasta dónde llega uno fino, uno normal y uno torpe.   node tools/mundo/lemur-sim.js
const M = require('../../wwwroot/js/mundo/lemur-motor.js'), AJ = M.AJ;
const assert = require('assert');
/** Elige la rama más alta a la que llega con el impulso que lleva y va a por ella. `error` en píxeles, `reflejo` en pasos. */
function bot(semilla, { error, reflejo }) {
  const st = M.crear({ semilla }); let meta = null, z = semilla;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let desvio = 0, objetivo = null;
  for (let i = 0; st.estado === 'jugando' && i < 60 * 600; i++) {
    if (i % reflejo === 0) {
      const cima = st.vy > 0 ? st.y + st.vy * st.vy / (2 * AJ.G) : st.y;
      const posibles = st.ramas.filter(p => !p.rota && p.k !== 'podrida' && p.y < cima - 4 && p.y > st.cam).sort((a, b) => b.y - a.y);
      const p = posibles[0];
      if (p) {
        if (p !== objetivo) { objetivo = p; desvio = (r() * 2 - 1) * error; }
        const cae = (st.vy + Math.sqrt(Math.max(0, st.vy * st.vy + 2 * AJ.G * (st.y - p.y)))) / AJ.G;
        meta = (p.k === 'liana' ? Math.max(p.w / 2, Math.min(AJ.W - p.w / 2, p.x + p.v * Math.min(cae, .8))) : p.x) + desvio;
      }
    }
    M.paso(st, { meta, guau: st.carga >= AJ.CARGA && st.vy < 0 });
  }
  return { metros: M.metros(st), seg: st.t, mangos: st.recogidos };
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const res = {};
for (const [nombre, c] of [['fino', { error: 0, reflejo: 1 }], ['normal', { error: 34, reflejo: 8 }], ['torpe', { error: 55, reflejo: 16 }]]) {
  const t = Array.from({ length: 60 }, (_, k) => bot(k * 97 + 5, c));
  res[nombre] = med(t.map(x => x.metros));
  console.log(nombre, 'mediana', res[nombre], 'm · de', Math.min(...t.map(x => x.metros)), 'a', Math.max(...t.map(x => x.metros)), '·', Math.round(med(t.map(x => x.seg))), 's · mangos', med(t.map(x => x.mangos)));
  for (const x of t) { assert(x.metros <= x.seg * 60 + 20, 'más rápido de lo que admite el servidor'); assert(x.mangos <= x.metros / 8 + 5, 'demasiados mangos'); }
}
assert(res.fino > res.normal && res.normal > res.torpe, 'la habilidad debe notarse');
assert.deepStrictEqual(bot(7, { error: 34, reflejo: 8 }), bot(7, { error: 34, reflejo: 8 }), 'la misma semilla, la misma partida');
console.log('todo bien');
