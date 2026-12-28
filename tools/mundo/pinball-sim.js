// Juega «El pinball de la carretera» con bots que le dan al flipper cuando la bola se acerca (con más o menos retraso):
// puntos, duración, paradas y atascos.
const path = require('path');
const M = require(path.join(__dirname, '..', '..', 'wwwroot/js/mundo/pinball-motor.js'));
const BOTS = { fino: { tarde: .0, falla: .03 }, normal: { tarde: .04, falla: .2 }, torpe: { tarde: .09, falla: .5 }, nadie: { tarde: 0, falla: 1 } };
function juega(bot, semilla, mira) {
  const st = M.crear({ semilla }); let z = semilla * 31 + 7; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  const m = [{ on: 0, en: null, off: 0 }, { on: 0, en: null, off: 0 }]; let lanza = .5, empujones = 0, viajes = 0;
  const hecho = { gas: 0, cafe: 0, motel: 0, canon: 0 };
  while (st.estado === 'jugando' && st.t < 900) {
    const pide = [false, false];
    for (let i = 0; i < 2; i++) {
      const F = M.FLIPPERS[i], c = m[i];
      for (const b of st.bolas) {
        const dx = (b.x - F.x) * F.lado;
        if (b.en === 'juego' && c.en === null && st.t > c.off + .25 && dx > 8 + r() * 30 && dx < 62 && b.y > F.y - 26 && b.y < F.y + 26 && b.vy > -60) c.en = r() < bot.falla ? (c.off = st.t, null) : st.t + bot.tarde * (r() * 2);
      }
      if (c.en !== null && st.t >= c.en) { c.on = st.t + .14; c.en = null; }
      pide[i] = st.t < c.on; if (pide[i]) c.off = st.t;
    }
    const enCarril = st.bolas.some(b => b.en === 'carril');
    M.paso(st, { izq: pide[0], der: pide[1], lanza: enCarril ? r() : null });
    for (const e of st.ev) { if (e.k === 'empujon') { empujones++; mira?.(st); } if (e.k === 'parada') hecho[e.cual]++; if (e.k === 'caravana') viajes++; }
    for (const b of st.bolas) if (!Number.isFinite(b.x) || b.x < -5 || b.x > M.AJ.W + 5 || b.y < -5) return { mal: `bola fuera ${b.x.toFixed(0)},${b.y.toFixed(0)}` };
  }
  return { puntos: st.puntos, t: st.t, empujones, viajes, hecho, mal: st.t >= 900 ? 'no acaba' : null };
}
const atascos = {};
for (const [n, bot] of Object.entries(BOTS)) {
  const rs = Array.from({ length: 60 }, (_, i) => juega(bot, i + 1, st => { const b = st.bolas[0]; if (b) { const k = `${Math.round(b.x / 20) * 20},${Math.round(b.y / 20) * 20}`; atascos[k] = (atascos[k] || 0) + 1; } }));
  const mal = rs.filter(x => x.mal); const ok = rs.filter(x => !x.mal);
  const q = (f, p) => { const v = ok.map(f).sort((a, b) => a - b); return Math.round(v[Math.floor(v.length * p)] || 0); };
  console.log(n.padEnd(7), 'puntos', q(x => x.puntos, .1), '/', q(x => x.puntos, .5), '/', q(x => x.puntos, .9), '· dura', q(x => x.t, .5), 's · viajes', (ok.reduce((a, x) => a + x.viajes, 0) / ok.length).toFixed(2),
    '· paradas', Object.keys(ok[0]?.hecho || {}).map(k => k + ' ' + (ok.filter(x => x.hecho[k]).length / ok.length * 100 | 0) + '%').join(' '), '· empujones', (ok.reduce((a, x) => a + x.empujones, 0) / ok.length).toFixed(1), mal.length ? '· MAL ' + mal.length + ' ' + mal[0].mal : '');
}
console.log('sitios donde hizo falta un empujón (x,y veces)', Object.entries(atascos).sort((a, b) => b[1] - a[1]).slice(0, 6).join(' | ') || 'ninguno');
