// Juega las batallas de «La batalla de los canguros» con bots de distinta puntería y enseña cuántas gana cada uno.
const path = require('path');
const M = require(path.join(__dirname, '..', '..', 'wwwroot/js/mundo/canguros-motor.js'));
const BOTS = { fino: .03, normal: .09, torpe: .18 };
let mal = false;
function juega(n, semilla, fallo) {
  const st = M.crear(n, semilla); let z = semilla * 131 + 3, mios = 0; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  while (!st.fin && st.tiros < 30) {
    let t;
    if (st.turno === 0) {
      const armas = ['globo', 'sandia', 'boomerang'].filter(a => st.usos[a] > 0);
      const m = M.apunta(st, 0, armas), f = fallo * Math.max(.4, 1.2 - mios++ * .15), e = () => (r() * 2 - 1) * f;
      t = M.tira(st, m.arma, m.ang + e(), m.fuerza * (1 + e() * .7));
    } else { const q = M.tiroMaquina(st); t = M.tira(st, q.arma, q.ang, q.fuerza); }
    if (!t) { mal = true; break; }
  }
  if (M.puntos(st) > M.TOPE) mal = true;
  return st;
}
M.NIVELES.forEach((N, k) => {
  const linea = Object.entries(BOTS).map(([nombre, f]) => {
    let gana = 0, tiros = 0, pts = 0; const n = 24;
    for (let s = 1; s <= n; s++) { const st = juega(k, s, f); if (st.fin === 'ganado') { gana++; tiros += st.tiros; pts += M.puntos(st); } }
    return `${nombre} gana ${Math.round(gana / n * 100)}% (${(tiros / (gana || 1)).toFixed(1)} tiros, ${Math.round(pts / (gana || 1))} pts)`;
  });
  console.log(k + 1, N.nombre.padEnd(22), linea.join(' · '));
});
console.log(mal ? 'ALGO MAL' : 'todo bien'); process.exit(mal ? 1 : 0);
