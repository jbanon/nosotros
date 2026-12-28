// Juega los días de «La ceremonia del café» con tres bots (según lo que tardan en reaccionar) y enseña la curva.
const path = require('path');
const R = path.join(__dirname, '..', '..');
const M = require(path.join(R, 'wwwroot/js/mundo/cafe-motor.js')), D = require(path.join(R, 'Seed/cafe-dias.json'));
function quiere(st) {
  const { sarten: S, mortero: Mo, jebena: J, palomitas: P, briska: B } = st;
  const esperan = st.sitios.map((g, i) => ({ g, i })).filter(x => x.g && x.g.e !== 'bebe').sort((a, b) => a.g.pac - b.g.pac);
  if (B.e === 'acecha') return 'briska';
  if (J.e === 'lista') { const x = esperan.find(x => x.g.e === 'cafe'); if (x) return 'g' + x.i; }
  if (P.e === 'lista') { const x = esperan.find(x => x.g.e === 'palomitas'); if (x) return 'g' + x.i; }
  if (S.e === 'quemado' || (S.e === 'fuego' && S.t >= M.R.tueste && Mo.e === 'vacio')) return 'sarten';
  if (J.e === 'posos') return 'jebena';
  if (Mo.e === 'grano' || (Mo.e === 'molido' && J.e === 'vacia')) return 'mortero';
  if (S.e === 'vacia' && Mo.e === 'vacio') return 'sarten';
  if (P.e === 'vacia' && st.dia.palomitas) return 'palomitas';
  return null;
}
// reaccion: segundos desde que algo se puede hacer hasta que se toca; entre toques seguidos (moler) tarda menos
function juega(dia, semilla, reaccion) {
  const st = M.crear(dia, semilla); let espera = 0, antes = null; const dt = .05;
  while (!st.fin && st.t < 900) {
    M.paso(st, dt); st.ev.length = 0;
    const q = quiere(st);
    if (!q) { antes = null; continue; }
    if (q !== antes) { antes = q; espera = q === 'mortero' && st.mortero.n ? reaccion * .3 : reaccion; }
    if ((espera -= dt) <= 0) { M.toca(st, q); antes = null; }
  }
  return st;
}
const BOTS = { fino: .35, normal: .9, torpe: 1.7 };
let mal = false;
D.forEach((d, k) => {
  const linea = Object.entries(BOTS).map(([n, r]) => {
    const p = [], v = [0.85, 1, 1.15];
    let pasa = 0, t = 0, fuera = 0;
    for (let s = 0; s < 30; s++) { const st = juega(d, k + 1, r * v[s % 3] * (1 + (s % 10) / 40)); p.push(st.puntos); if (st.puntos >= d.meta) pasa++; t += st.t; fuera += st.marchados; if (st.puntos > M.tope(d)) mal = true; }
    return `${n} ${Math.round(p.reduce((a, b) => a + b) / p.length)} pts, pasa ${Math.round(pasa / .3)}%, se van ${(fuera / 30).toFixed(1)}, ${Math.round(t / 30)} s`;
  });
  console.log(k + 1, d.nombre.padEnd(16), 'meta', d.meta, 'tope', M.tope(d), '·', linea.join(' · '));
});
console.log(mal ? 'ALGO MAL' : 'todo bien'); process.exit(mal ? 1 : 0);
