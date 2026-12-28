// La curva del «Safari», con bots: qué saca uno fino, uno normal y uno que dispara a lo loco.   node tools/mundo/safari-sim.js
const M = require('../../wwwroot/js/mundo/safari-motor.js'), AJ = M.AJ;
const assert = require('assert');
/** `error`: cuánto yerra el dedo; `espera`: si aguarda a la pose; `elige`: si cambia de objetivo según el tamaño. */
function bot(semilla, { error, espera, elige, cadaCuanto }) {
  const st = M.crear({ semilla }); let z = semilla + 1, ultimo = -9;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  const tiradas = {};
  while (st.estado === 'jugando') {
    M.paso(st);
    if (st.t - ultimo < cadaCuanto) continue;
    for (const v of st.vistas) {
      const a = M.donde(v, st.t); if (!a || a.asoma < 1) continue;
      const tengo = st.album[v.sp]?.nota || 0, n = tiradas[v.id] || 0;
      if (tengo > 88 || n >= 2) continue;
      if (espera && !a.posa && (n > 0 || st.t < v.p0)) continue;
      tiradas[v.id] = n + 1; ultimo = st.t;
      M.foto(st, a.x + (r() * 2 - 1) * error, a.y + (r() * 2 - 1) * error, elige && a.alto < 70 ? 1 : 0);
      break;
    }
  }
  return { p: M.puntos(st), e: M.especies(st), f: st.hechas };
}
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const res = {};
for (const [nombre, c] of [['fino', { error: 6, espera: true, elige: true, cadaCuanto: .7 }], ['normal', { error: 26, espera: false, elige: true, cadaCuanto: 1.4 }], ['loco', { error: 55, espera: false, elige: false, cadaCuanto: .3 }]]) {
  const t = Array.from({ length: 60 }, (_, k) => bot(k * 97 + 5, c));
  res[nombre] = med(t.map(x => x.p));
  console.log(nombre, 'mediana', res[nombre], 'pts · de', Math.min(...t.map(x => x.p)), 'a', Math.max(...t.map(x => x.p)), '· especies', med(t.map(x => x.e)), '· fotos', med(t.map(x => x.f)));
  for (const x of t) assert(x.p <= x.e * 100 + x.f * AJ.EXTRA && x.f <= AJ.CARRETE, 'no cuadra con el servidor');
}
assert(res.fino > res.normal && res.normal > res.loco, 'la habilidad debe notarse');
assert.deepStrictEqual(bot(7, { error: 20, espera: false, elige: true, cadaCuanto: 1 }), bot(7, { error: 20, espera: false, elige: true, cadaCuanto: 1 }), 'la misma semilla, el mismo paseo');
console.log('todo bien');
