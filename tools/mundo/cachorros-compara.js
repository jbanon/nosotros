// Juega cientos de partidas al azar con las reglas del móvil (cachorros-motor.js) y las manda al servidor (CachorrosLondres.cs):
// los puntos tienen que coincidir siempre. Con la app de prueba arrancada: URL=http://127.0.0.1:5192 node tools/mundo/cachorros-compara.js
// (entra con la cookie como=Admin, que solo vale sin PIN; PLAYWRIGHT=ruta del paquete).
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const R = path.join(__dirname, '..', '..');
const M = require(path.join(R, 'wwwroot/js/mundo/cachorros-motor.js')), N = require(path.join(R, 'Seed/cachorros-niveles.json'));
const B = process.env.URL || 'http://127.0.0.1:5192';
let z = 5; const r = n => (z = (z * 48271) % 2147483647) % n;
function juega(nivel, plan) { const st = M.crear(nivel); let i = 0; while (!st.fin) { while (i < plan.length && plan[i][0] <= st.t) { M.ordena(st, plan[i][1], plan[i][2]); i++; } M.paso(st); } return st; }
(async () => {
  const b = await chromium.launch(), c = await b.newContext(); await c.addCookies([{ name: 'como', value: 'Admin', url: B }]);
  const p = await c.newPage(); await p.goto(B + '/Juegos/Cachorros');
  const manda = (nivel, ordenes) => p.evaluate(async ([nivel, ordenes]) => { const t = document.querySelector('input[name=__RequestVerificationToken]').value; const x = await fetch('/Juegos/Cachorros?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: t }, body: JSON.stringify({ nivel, ordenes }) }); return x.status === 200 ? (await x.json()).puntos : x.status; }, [nivel, ordenes]);
  for (let k = 0; k < N.length; k++) await manda(k, juega(N[k], N[k].solucion).hechas);   // abre todos los niveles
  let distintas = 0, ganadas = 0; const total = 900;
  for (let it = 0; it < total; it++) {
    const k = r(N.length), n = N[k], plan = n.solucion.filter(() => r(5) > 0).map(o => [Math.max(0, o[0] + r(7) - 3), o[1], o[2]]);
    for (let j = r(6); j > 0; j--) plan.push([r(80), r(n.cachorros), 'SDREPG'[r(6)]]);
    plan.sort((a, b) => a[0] - b[0]);
    const st = juega(n, plan), esperado = M.ganado(st) ? M.puntos(st) : 400, da = await manda(k, st.hechas);
    if (M.ganado(st)) ganadas++;
    if (da !== esperado && ++distintas < 5) console.log('DISTINTA nivel', k + 1, da, esperado, JSON.stringify(st.hechas));
  }
  console.log(total, 'partidas,', ganadas, 'ganadas,', distintas, 'distintas');
  await b.close(); process.exit(distintas ? 1 : 0);
})();
