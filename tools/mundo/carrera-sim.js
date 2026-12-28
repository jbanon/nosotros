// La curva de «La carrera», con bots que reaccionan con más o menos puntería.   node tools/mundo/carrera-sim.js
const M = require('../../wwwroot/js/mundo/carrera-motor.js'), AJ = M.AJ;
const assert = require('assert');
/** `antelacion`: a cuántos segundos del obstáculo actúa (ideal); `error`: cuánto se equivoca en eso, en segundos. */
function bot(semilla, error) {
  const st = M.crear({ semilla }); let z = semilla + 1, mantiene = false;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647, plan = new Map();
  for (let i = 0; st.estado === 'jugando' && i < 60 * 900; i++) {
    const mandos = { mantiene };
    const o = st.cosas.find(o => !o.pasado && o.x + o.w > st.d + AJ.X - 16);
    if (o) {
      if (!plan.has(o)) plan.set(o, { e: (r() + r() - 1) * error * 2, hecho: false });
      const p = plan.get(o), falta = (o.x - (st.d + AJ.X + 16)) / st.v, bajo = o.k === 'rama' || o.k === 'buitre';
      const cuando = (bajo ? .12 : o.k === 'charca' ? .02 : o.k === 'termitero' ? .22 : .16) + p.e;
      if (!p.hecho && falta <= cuando && (bajo || st.y <= 0)) { p.hecho = true; if (bajo) mandos.rueda = true; else { mandos.salta = true; mantiene = mandos.mantiene = o.k === 'charca'; } }
      if (!p.hecho) mantiene = mandos.mantiene = false;   // suelta las orejas en cuanto pasa lo que saltaba
    }
    M.paso(st, mandos);
    for (const e of st.ev) if (e.k === 'golpe') (st.golpes ||= []).push(e.que + '@' + M.metros(st));
    if (st.y === 0 && !mandos.salta) mantiene = false;
  }
  return { muerte: st.golpes, m: M.metros(st), p: M.puntos(st), seg: st.t, h: st.huesos };
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const res = {};
for (const [nombre, error] of [['fino', 0], ['bueno', .07], ['normal', .12], ['torpe', .2]]) {
  const t = Array.from({ length: 60 }, (_, k) => bot(k * 97 + 5, error));
  res[nombre] = med(t.map(x => x.m));
  console.log(nombre, 'mediana', res[nombre], 'm · de', Math.min(...t.map(x => x.m)), 'a', Math.max(...t.map(x => x.m)), '·', Math.round(med(t.map(x => x.seg))), 's · huesos', med(t.map(x => x.h)));
  for (const x of t) assert(x.m <= x.seg * 40 + 20 && x.h <= x.m / 5 + 5, 'no cuadra con el servidor');
}
assert(res.fino > res.normal && res.normal > res.torpe, 'la habilidad debe notarse');
assert(res.fino > 3000, 'bien jugada no tiene que haber trampas imposibles');
assert.deepStrictEqual(bot(7, .12), bot(7, .12), 'la misma semilla, el mismo camino');
console.log('todo bien');
