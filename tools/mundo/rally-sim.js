// Corre carreras de «Rally a lo loco» con bots que conducen con más o menos maña (giran tarde y a tirones) y enseña puestos,
// tiempos y golpes.   node tools/mundo/rally-sim.js
const path = require('path');
const M = require(path.join(__dirname, '..', '..', 'wwwroot/js/mundo/rally-motor.js'));
// retardo: cada cuántos pasos corrige; brusco: gira a tope o nada; armas: si dispara
const BOTS = { fino: { retardo: 4, brusco: false, armas: true }, normal: { retardo: 12, brusco: false, armas: true }, torpe: { retardo: 18, brusco: true, armas: false }, parado: null };
let mal = false;
function corre(bot, semilla, circuito, mejoras) {
  const st = M.crear({ semilla, yo: 'javi', circuito, mejoras }); let ent = {}, i = 0, pared = 0, taller = 0;
  while (st.estado !== 'fin') {
    const yo = st.coches[3];
    if (bot && i % bot.retardo === 0) {
      const p = st.L[(yo.k + 8) % st.N], meta = Math.atan2(p.y - yo.y, p.x - yo.x); let d = meta - yo.a; d = Math.atan2(Math.sin(d), Math.cos(d));
      ent = { giro: bot.brusco ? (Math.abs(d) < .15 ? 0 : Math.sign(d)) : Math.max(-1, Math.min(1, d * 2.2)), croqueta: bot.armas && i % 60 === 0, pedo: bot.armas, caca: bot.armas && i % 600 === 300 };
    }
    M.paso(st, ent); i++;
    for (const e of st.ev) { if (e.k === 'pared' && e.i === 3) pared++; if (e.k === 'taller' && e.i === 3) taller++; }
    if (st.coches.some(c => !Number.isFinite(c.x + c.y))) { mal = true; break; }
  }
  return { puesto: M.puesto(st), t: st.t, pared, taller, largo: st.N * 10, llegado: !!st.coches[3].llegado, monedas: st.coches[3].dinero };
}
// Los trazados: que dos tramos lejanos no se monten uno encima de otro y que no haya horquillas imposibles.
M.CIRCUITOS.forEach(c => {
  const L = M.traza(c), N = L.length; let cerca = 1e9, giro = 0;
  for (let i = 0; i < N; i++) {
    for (let j = i + 60; j < N; j++) if (N - j + i >= 60) cerca = Math.min(cerca, Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y));
    let d = L[(i + 8) % N].a - L[i].a; giro = Math.max(giro, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
  }
  const bien = cerca > M.AJ.ANCHO * 2 + 30; if (!bien) mal = true;
  console.log(c.id.padEnd(10), 'largo', N * 10, '· tramos a', cerca.toFixed(0), '· curva máx', (giro * 57.3).toFixed(0), '°/80px', bien ? '' : '← SE MONTAN');
});
// El campeonato: en cada circuito, con lo que se habrá podido comprar hasta ahí (y sin comprar nada).
const nivel = n => ({ motor: n, ruedas: n, blindaje: n, armas: n });
for (const [n, bot] of Object.entries(BOTS)) {
  if (!bot) continue;
  for (const [etiqueta, mej] of [['realista  ', i => ({ motor: [0, 1, 1, 1, 2, 2, 2][i], ruedas: [0, 0, 1, 1, 1, 2, 2][i], blindaje: [0, 0, 0, 1, 1, 1, 2][i], armas: [0, 0, 0, 0, 1, 1, 1][i] })], ['sin nada  ', () => nivel(0)]]) {
    const fila = M.CIRCUITOS.map((c, i) => {
      const r = Array.from({ length: 30 }, (_, k) => corre(bot, k + 1, i, mej(i))), media = k => r.reduce((a, x) => a + x[k], 0) / r.length;
      if (r.some(x => !x.llegado)) mal = true;
      return `${c.id.slice(0, 3)} ${[1, 2, 3, 4].map(p => r.filter(x => x.puesto === p).length).join('/')} ${media('t').toFixed(0)}s p${media('pared').toFixed(0)} €${media('monedas').toFixed(0)}`;
    });
    console.log(n.padEnd(7), etiqueta, '|', fila.join(' | '));
  }
}
console.log(mal ? 'ALGO MAL' : 'todo bien'); process.exit(mal ? 1 : 0);
