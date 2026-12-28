// Pruebas de «La leñera de Briska» y un bot que coloca la leña (para calibrar el reto).   node tools/mundo/caen-sim.js
const M = require('../../wwwroot/js/mundo/caen-motor.js');
const assert = require('assert');
const { COLS, FILAS } = M.AJ;
const corre = (st, n = 40) => { for (let i = 0; i < n; i++) M.paso(st); };

// misma semilla, misma leña; la piña llega cada tantas piezas y una brazada trae una de cada
const serie = s => { const st = M.crear({ semilla: s }), v = [st.pieza.k]; for (let i = 0; i < 40; i++) { st.tablero.fill(0); M.manda(st, 'suelta'); st.tablero.fill(0); corre(st); v.push(st.pieza.k); } return v; };
assert.deepStrictEqual(serie(7), serie(7));
assert.strictEqual(serie(7)[13], M.PINA);
assert.strictEqual(new Set(serie(3).slice(0, 8)).size, 8);
// una fila completa va a la estufa, la calienta y puntúa
let st = M.crear({ semilla: 1 });
for (let x = 0; x < COLS; x++) st.tablero[(FILAS - 1) * COLS + x] = x < 4 ? 0 : 2;
st.calor = .3; st.pieza = { k: 4, g: 0, x: 0, y: 0 }; M.manda(st, 'suelta'); corre(st);
assert.strictEqual(st.lineas, 1); assert.strictEqual(st.puntos, 100); assert(st.calor > .6); assert(st.tablero.subarray((FILAS - 1) * COLS).every(v => !v));
// la piña quema su fila aunque no esté entera, y el fuego encadenado vale más
st.tablero[(FILAS - 1) * COLS] = 2; st.pieza = { k: M.PINA, g: 0, x: 4, y: 0 }; M.manda(st, 'suelta'); corre(st);
assert.strictEqual(st.lineas, 2); assert.strictEqual(st.puntos, 300);
// estufa apagada: entra nieve por abajo con un hueco
st.calor = .0001; M.paso(st); M.manda(st, 'suelta'); corre(st, 2);
assert.strictEqual(st.tablero.subarray((FILAS - 1) * COLS).filter(v => !v).length, 1);

// el bot: prueba cada giro y columna y se queda con la que deja el montón más bajo y con menos agujeros
function mejor(st) {
  let top = null;
  for (let g = 0; g < 4; g++) for (let x = -3; x < COLS; x++) {
    const p = { ...st.pieza, g, x };
    if (!M.cabe(st, p)) continue;
    while (M.cabe(st, { ...p, y: p.y + 1 })) p.y++;
    const t = st.tablero.slice(), cas = M.casillas(p); for (const [cx, cy] of cas) if (cy >= 0) t[cy * COLS + cx] = 1;
    let llenas = 0, alturas = 0, huecos = 0, saltos = 0, antes = -1;
    for (let y = 0; y < FILAS; y++) if ((p.k === M.PINA && y === cas[0][1]) || t.subarray(y * COLS, (y + 1) * COLS).every(v => v)) llenas++;
    for (let cx = 0; cx < COLS; cx++) { let h = 0; for (let y = 0; y < FILAS; y++) if (t[y * COLS + cx]) { h = FILAS - y; break; } for (let y = FILAS - h; y < FILAS; y++) if (!t[y * COLS + cx]) huecos++; alturas += h; if (antes >= 0) saltos += Math.abs(h - antes); antes = h; }
    const nota = llenas * 8 - alturas * .5 - huecos * 4 - saltos * .2;
    if (!top || nota > top.nota) top = { g, x, nota };
  }
  return top;
}
/** `piensa`: segundos que tarda en colocar cada pieza (cuenta para que la estufa se enfríe). */
function juega(semilla, piensa) {
  const st = M.crear({ semilla }); let nieves = 0;
  while (st.estado === 'jugando' && st.lineas < 150) {
    for (let i = 0; i < piensa * 60 && st.estado === 'jugando'; i++) M.paso(st);
    if (st.pieza && st.estado === 'jugando') { const m = mejor(st); if (m) { st.pieza.g = m.g; st.pieza.x = m.x; st.pieza.y = Math.min(st.pieza.y, 0); if (!M.cabe(st, st.pieza)) st.pieza.y = 0; } M.manda(st, 'suelta'); }
    corre(st, 20);
    nieves += st.ev.filter(e => e.k === 'apagada').length; st.ev.length = 0;
  }
  return { ...st, nieves };
}
for (const piensa of [1, 3]) {
  const r = [11, 22, 33, 44, 55].map(s => juega(s, piensa));
  for (const s of r) assert(s.lineas >= 25, 'el bot debería pasar el reto');
  console.log(`bot a ${piensa} s por pieza: filas ${r.map(s => s.lineas).join(' ')} · apagones ${r.map(s => s.nieves).join(' ')} · puntos ${r.map(s => s.puntos).join(' ')}`);
}
console.log('todo bien');
