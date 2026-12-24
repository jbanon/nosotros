// Comprueba las pantallas de Briskabola jugándolas con el motor de verdad, sin navegador (ver LEEME.md).
//   node tools/bumpy/comprobar.js                     todos los mundos
//   node tools/bumpy/comprobar.js 1  ·  1-5           un mundo · una pantalla
//   node tools/bumpy/comprobar.js ruta/fichero.json   un mundo o una pantalla suelta de cualquier sitio
//   --solucion  escribe la solución jugada a jugada    --mapa  la enseña sobre el plano    --escribe  corrige «botes» en el fichero
// Sale con 1 si alguna pantalla está mal o no se puede pasar.
const fs = require('fs'), path = require('path');
const carpeta = path.join(__dirname, '../../wwwroot/js/bumpy'), niveles = path.join(__dirname, '../../Seed/bumpy');
const B = require(path.join(carpeta, 'motor.js'));
const args = process.argv.slice(2), op = x => args.includes('--' + x), que = args.find(a => !a.startsWith('--'));
const EXHAUSTIVO = 60000, RAPIDO = 500000;
let mal = 0;

const azarDe = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

/** Juega la solución pulsando en momentos al azar dentro de lo que el juego admite: tiene que salir igual siempre. */
function conOtroPulso(nivel, sol, azar) {
  const m = B.crear(nivel);
  for (const j of sol) {
    const fila = m.fila;
    if (!j.up) { const cuando = 9 + Math.floor(azar() * 18); B.bote(m, j, () => m.tl >= cuando); }
    else {
      // Girar k filas más arriba: vale desde que asoma por la fila de debajo hasta 22 px por encima de la suya.
      const y = B.sup(fila - (j.k || 0)) + (j.k > 1 ? 24 : j.k ? 40 : 0) - azar() * (j.k > 1 ? 44 : j.k ? 58 : 10);
      let gastada = false;
      do { B.paso(m, { up: m.enSuelo || m.tl < 5, dx: !gastada && j.dx && !m.enSuelo && m.y <= y ? j.dx : 0 }); if (m.usoDx) gastada = true; } while (m.estado === 'juego' && !m.enSuelo);
    }
    if (m.estado !== 'juego') break;
  }
  return m.estado === 'gana';
}
/** Por qué piezas pasa la solución (para ver si de verdad se usa lo que la pantalla estrena). */
function usa(nivel, sol) {
  const m = B.crear(nivel), s = new Set();
  for (const j of sol) { let g = false; do { const alto = m.fila0 - m.fila; B.paso(m, { up: j.up, dx: g || (m.enSuelo && j.up) ? 0 : !j.up || alto >= (j.k > 1 ? j.k : 0) ? j.dx : 0 }); if (m.usoDx) g = true; for (const e of m.ev) { if (e.t === 'bote') s.add(e.s); if (['barra', 'derriba', 'apaga', 'gatera'].includes(e.t)) s.add({ barra: 'llave', derriba: 'martillo', apaga: 'gota', gatera: 'gatera' }[e.t]); } } while (m.estado === 'juego' && !m.enSuelo); if (m.estado !== 'juego') break; }
  return [...s];
}
function mapa(n, sol) {
  const m = B.crear(n), pasos = {}; pasos[m.col + ',' + m.fila] = [0];
  sol.forEach((j, i) => { B.bote(m, j); (pasos[m.col + ',' + m.fila] ??= []).push(i + 1); });
  return n.suelo.map((l, f) => '    ' + [...l].map((s, c) => `${(n.cosas[f][c] === '.' ? ' ' : n.cosas[f][c])}${s}${(pasos[c + ',' + f] || []).slice(0, 3).join(',').padEnd(8)}${n.barras[f][c] === '.' ? ' ' : n.barras[f][c]}`).join(' ')).join('\n');
}

function comprobar(n, i, idEsperado) {
  const e = B.revisar(n); let r = null;
  if (idEsperado && n.id !== idEsperado) e.push(`el id tendría que ser «${idEsperado}»`);
  if (!e.length) {
    r = B.resolver(n, { max: EXHAUSTIVO, completo: true });
    if (!r.ok && r.cortado) r = B.resolverRapido(n, { max: RAPIDO, peso: 2 });
    if (!r.ok) e.push(r.cortado ? `no he encontrado solución en ${r.situaciones} situaciones: o no la tiene o es demasiado grande` : 'NO TIENE SOLUCIÓN');
    else { const az = azarDe(i + 7); for (let k = 0; k < 30; k++) if (!conOtroPulso(n, r.solucion, az)) { e.push('la solución depende del momento exacto de pulsar (fallo del motor: avisar)'); break; } }
  }
  return { e, r };
}

const lista = [];
if (que && /\.json$/.test(que)) lista.push(path.resolve(que));
else for (const f of fs.readdirSync(niveles).filter(f => /^mundo-\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) if (!que || f === `mundo-${que.split('-')[0]}.json`) lista.push(path.join(niveles, f));
if (!lista.length) { console.error('No hay nada que comprobar con «' + que + '»'); process.exit(1); }

for (const ruta of lista) {
  const texto = fs.readFileSync(ruta, 'utf8'), json = JSON.parse(texto), mundo = Array.isArray(json.pantallas) ? json : { pantallas: [json] };
  console.log(`\n${mundo.mundo ? `Mundo ${mundo.mundo} · ${mundo.nombre}` : path.basename(ruta)} (${mundo.pantallas.length} ${mundo.pantallas.length === 1 ? 'pantalla' : 'pantallas'})`);
  let nuevo = texto; const vistos = new Set(['tabla']);
  mundo.pantallas.forEach((n, i) => {
    const estrena = [...new Set((n.suelo || []).join('').replace(/\./g, ''))].map(x => B.SUELOS[x]?.id).filter(t => t && !vistos.has(t)); estrena.forEach(t => vistos.add(t));
    if (que && /^\d+-\d+$/.test(que) && n.id !== que) return;
    const { e, r } = comprobar(n, i, mundo.mundo && `${mundo.mundo}-${i + 1}`), b = r?.solucion?.length;
    if (b && mundo.mundo && n.botes !== b) { if (op('escribe')) nuevo = nuevo.replace(new RegExp(`("id": "${n.id}"[\\s\\S]*?"botes": )\\d+`), `$1${b}`); else e.push(`«botes» pone ${n.botes} y son ${b} (--escribe lo corrige)`); }
    console.log(`${e.length ? '✗' : '✓'} ${n.id || ''} ${n.nombre || ''}  ${n.suelo?.[0].length}×${n.suelo?.length}`);
    if (r?.ok) console.log(`    ${r.aprox ? '≤ ' : ''}${b} botes · ${r.perdidas === undefined ? `más de ${EXHAUSTIVO} situaciones` : `${r.situaciones} situaciones, ${Math.round(100 * r.perdidas / r.situaciones)} % sin vuelta atrás`} · usa: ${usa(n, r.solucion).join(', ')}${estrena.length ? ` · estrena: ${[...new Set(estrena)].join(', ')}` : ''}`);
    e.forEach(x => console.log('    ⚠ ' + x)); if (e.length) mal++;
    if (r?.ok && (op('solucion') || op('mapa'))) console.log('    ' + r.solucion.map(B.textoJugada).join(' '));
    if (r?.ok && op('mapa')) console.log(mapa(n, r.solucion));
  });
  if (op('escribe') && nuevo !== texto) { fs.writeFileSync(ruta, nuevo); console.log('«botes» corregido en ' + ruta); }
}
process.exit(mal ? 1 : 0);
