// node genera.js [nombre…]: monta los puzzles en Chromium y los guarda en Seed/puzzle/{nombre}.webp (< 400 KB).
const fs = require('fs'), path = require('path'), { chromium } = require(process.env.PW || process.env.HOME + '/.nuget/packages/microsoft.playwright/1.61.0/.playwright/package');
(async () => {
  const cuales = process.argv.length > 2 ? process.argv.slice(2) : ['secuoyas', 'museo', 'fotos', 'torre'], b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const n of cuales) {
    const p = await b.newPage(); p.on('console', m => console.log(m.text())); p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto('file://' + path.join(__dirname, 'index.html') + '#' + n); await p.waitForFunction(() => window.listo);
    let q = .9, d; do { d = Buffer.from((await p.evaluate(q => salida(q), q)).split(',')[1], 'base64'); q -= .04; } while (d.length > 390e3 && q > .5);
    const f = path.join(__dirname, '../../Seed/puzzle'); fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, n + '.webp'), d); console.log(n, Math.round(d.length / 1024) + ' KB', 'calidad', (q + .04).toFixed(2)); await p.close();
  }
  await b.close();
})();
