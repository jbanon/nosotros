// Corre carreras de «Rally a lo loco» con bots que conducen con más o menos maña (giran tarde y a tirones) y enseña puestos,
// tiempos y golpes.   node tools/mundo/rally-sim.js
const path = require('path');
const M = require(path.join(__dirname, '..', '..', 'wwwroot/js/mundo/rally-motor.js'));
// retardo: cada cuántos pasos corrige; brusco: gira a tope o nada; armas: si dispara
const BOTS = { fino: { retardo: 4, brusco: false, armas: true }, normal: { retardo: 12, brusco: false, armas: true }, torpe: { retardo: 18, brusco: true, armas: false }, parado: null };
let mal = false;
function corre(bot, semilla) {
  const st = M.crear({ semilla, yo: 'javi' }); let ent = {}, i = 0, pared = 0, taller = 0;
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
  return { puesto: M.puesto(st), t: st.t, pared, taller, largo: st.N * 10, llegado: !!st.coches[3].llegado };
}
for (const [n, bot] of Object.entries(BOTS)) {
  const r = Array.from({ length: 40 }, (_, i) => corre(bot, i + 1)), med = k => r.map(x => x[k]).sort((a, b) => a - b)[20], media = k => (r.reduce((a, x) => a + x[k], 0) / r.length).toFixed(1);
  console.log(n.padEnd(7), 'puestos', [1, 2, 3, 4].map(p => r.filter(x => x.puesto === p).length).join('/'), '· llega', r.filter(x => x.llegado).length, '· dura', med('t').toFixed(0), 's · paredes', media('pared'), '· taller', media('taller'), '· vuelta', r[0].largo, 'px');
}
console.log(mal ? 'ALGO MAL' : 'todo bien'); process.exit(mal ? 1 : 0);
