// Puntúa cientos de actuaciones al azar con las reglas del móvil (samba-motor.js) y las manda al servidor (SambaBrasil.cs):
// tienen que coincidir siempre. Con la app de prueba arrancada: URL=http://127.0.0.1:5192 node tools/mundo/samba-compara.js
// (entra con la cookie como=Admin, que solo vale sin PIN; PLAYWRIGHT=ruta del paquete).
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const R = path.join(__dirname, '..', '..');
const M = require(path.join(R, 'wwwroot/js/mundo/samba-motor.js')), T = require(path.join(R, 'Seed/samba-temas.json'));
const B = process.env.URL || 'http://127.0.0.1:5192';
let z = 11; const r = n => (z = (z * 48271) % 2147483647) % n;
(async () => {
  const b = await chromium.launch(), c = await b.newContext(); await c.addCookies([{ name: 'como', value: 'Admin', url: B }]);
  const p = await c.newPage(); await p.goto(B + '/Juegos/Samba');
  const manda = (tema, golpes, rotos) => p.evaluate(async ([tema, golpes, rotos]) => { const t = document.querySelector('input[name=__RequestVerificationToken]').value; const x = await fetch('/Juegos/Samba?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: t }, body: JSON.stringify({ tema, golpes, rotos }) }); return x.status === 200 ? x.json() : x.status; }, [tema, golpes, rotos]);
  for (let k = 0; k < T.length; k++) await manda(k, T[k].notas.map(() => 0), []);   // abre los tres temas
  let distintas = 0, aprobadas = 0; const total = 400;
  for (let it = 0; it < total; it++) {
    const k = r(T.length), n = T[k].notas.length, fallo = r(50), golpes = T[k].notas.map(() => (r(100) < fallo ? null : r(401) - 200));
    const rotos = Array.from({ length: r(3) ? r(8) : r(n) }, () => r(n + 1)), mio = M.cuenta(n, golpes, rotos), da = await manda(k, golpes, rotos);
    if (mio.aprobado) aprobadas++;
    if ((da.puntos !== mio.puntos || da.aprobado !== mio.aprobado) && ++distintas < 5) console.log('DISTINTA tema', k + 1, da, mio);
  }
  console.log(total, 'actuaciones,', aprobadas, 'aprobadas,', distintas, 'distintas; partitura que no cuadra:', await manda(0, [0, 0], []));
  await b.close(); process.exit(distintas ? 1 : 0);
})();
