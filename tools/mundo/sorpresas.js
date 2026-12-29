// ¿Asoma algo de una parada cerrada? Entra como alguien de la familia, recorre la app por sus enlaces y busca nombres, direcciones y Briskas
// de lo que aún no ha abierto; además prueba las direcciones a mano. Solo mira (GET): no juega ni guarda.
// Uso, con la app en local:  dotnet run --no-build -- --sorpresas > /tmp/tapado.json ; node tools/mundo/sorpresas.js /tmp/tapado.json http://127.0.0.1:5101 PIN
// Para que valga la pena, el administrador de esa base de datos tiene que haber jugado a todo antes de hora (es quien puede dejar rastro).
const fs = require('fs'), [, , lista, BASE, PIN] = process.argv, MAX = 900;
const T = JSON.parse(fs.readFileSync(lista, 'utf8').split('\n').find(l => l.startsWith('{"juegos"')));
const galletas = new Map(), pide = async (ruta, o = {}) => { const r = await fetch(BASE + ruta, { redirect: 'manual', ...o, headers: { ...o.headers, cookie: [...galletas].map(([k, v]) => `${k}=${v}`).join('; ') } }); for (const g of r.headers.getSetCookie()) { const [k, ...v] = g.split(';')[0].split('='); galletas.set(k, v.join('=')); } return r; };
const llano = h => h.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\\u([0-9a-f]{4})/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&amp;/g, '&');
(async () => {
  const ini = await (await pide('/Login')).text(), ficha = /name="__RequestVerificationToken"[^>]*value="([^"]+)"/.exec(ini)[1];
  const r0 = await pide('/Login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ pin: PIN, __RequestVerificationToken: ficha }) });
  if (r0.status !== 302 || /Login/.test(r0.headers.get('location'))) { console.log('No entra con ese PIN'); process.exit(2); }
  // qué no puede salir. Del siguiente destino el mapa sí dice el nombre y quién espera allí
  const palabras = [...T.juegos.flatMap(j => [j.nombre, j.url]), ...T.paises.flatMap(p => [p.url, ...p.briskas.flatMap(b => [b.nombre, `/${b.id}.`]), ...(p.anunciado ? [] : [p.maestro])])];
  const busca = palabras.map(p => [p, new RegExp(`(?<![\\p{L}\\d])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u')]);
  const anunciada = T.paises.find(p => p.anunciado)?.url, mal = new Map(), vistas = new Set(), cola = ['/', r0.headers.get('location'), '/Juegos', '/Juegos/Records', '/Juegos/Salon', '/Juegos/Reto', '/Juegos/Murdoku', '/Juegos/Resumen', '/Juegos/Comic', '/Mundo'];
  while (cola.length && vistas.size < MAX) {
    const ruta = cola.shift(); if (vistas.has(ruta)) continue; vistas.add(ruta);
    const r = await pide(ruta); if (r.status >= 300 && r.status < 400) { const a = r.headers.get('location'); if (a?.startsWith('/')) cola.push(a); continue; }
    if (r.status >= 500) mal.set(ruta, [`error ${r.status}`]); if (!/html|json/.test(r.headers.get('content-type') || '')) { await r.body?.cancel(); continue; }
    const h = llano(await r.text()), hay = busca.filter(([p, re]) => re.test(h) && !(ruta === '/Mundo' && p === anunciada)).map(([p]) => p); if (hay.length) mal.set(ruta, hay);
    for (const m of h.matchAll(/href="(\/[^"#]*)/g)) if (!/\.(css|js|webp|png|jpg|svg|ico|woff2|webmanifest|mp3|m4a|mp4)(\?|$)|\/(Logout|Salir)|handler=/i.test(m[1])) cola.push(m[1]);
  }
  for (const u of [...T.juegos.map(j => j.url), ...T.paises.flatMap(p => [p.url, `${p.url}/Cuentos`, `${p.url}/Murdokus`])]) { const r = await pide(u); if (r.status === 200) mal.set(u, ['se abre escribiendo la dirección']); await r.body?.cancel(); }
  console.log(`${vistas.size} páginas, ${T.juegos.length} juegos y ${T.paises.length} países tapados${cola.length ? ' (tope de páginas alcanzado)' : ''}`);
  for (const [k, v] of mal) console.log(`✗ ${k}: ${v.slice(0, 8).join(' · ')}${v.length > 8 ? ` y ${v.length - 8} más` : ''}`);
  console.log(mal.size ? `${mal.size} fugas` : 'Nada asoma'); process.exit(mal.size ? 1 : 0);
})();
