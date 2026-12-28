// Pruebas de «Bloques que caen» y un bot que coloca las piezas (para calibrar el reto).   node tools/mundo/caen-sim.js
const M = require('../../wwwroot/js/mundo/caen-motor.js');
const assert = require('assert');
const { COLS, FILAS } = M.AJ;

// misma semilla, mismas piezas; cada bolsa de siete trae una de cada
const serie = s => { const st = M.crear({ semilla: s }), v = [st.pieza.k]; for (let i = 0; i < 20; i++) { M.manda(st, 'suelta'); st.tablero.fill(0); st.borrando = null; if (!st.pieza) st.estado = 'jugando'; v.push(st.pieza.k); } return v; };
assert.deepStrictEqual(serie(7), serie(7));
for (let i = 0; i < 14; i += 7) assert.strictEqual(new Set(serie(3).slice(i, i + 7)).size, 7);
// una fila completa desaparece y puntúa
let st = M.crear({ semilla: 1 });
for (let x = 0; x < COLS; x++) st.tablero[(FILAS - 1) * COLS + x] = x < 4 ? 0 : 2;
st.pieza = { k: 0, g: 0, x: 0, y: 0 }; M.manda(st, 'suelta'); for (let i = 0; i < 30; i++) M.paso(st);
assert.strictEqual(st.lineas, 1); assert(st.puntos >= 100); assert(st.tablero.subarray((FILAS - 1) * COLS).every(v => !v));
// la basura entra por abajo con un hueco
M.ensucia(st, 2); M.manda(st, 'suelta'); assert.strictEqual(st.tablero.subarray((FILAS - 1) * COLS).filter(v => !v).length, 1);

// el bot: prueba cada giro y columna y se queda con la que deja el montón más bajo y con menos agujeros
function mejor(st) {
  let top = null;
  for (let g = 0; g < 4; g++) for (let x = -2; x < COLS; x++) {
    const p = { ...st.pieza, g, x };
    if (!M.cabe(st, p)) continue;
    while (M.cabe(st, { ...p, y: p.y + 1 })) p.y++;
    const t = st.tablero.slice(); for (const [cx, cy] of M.casillas(p)) if (cy >= 0) t[cy * COLS + cx] = 1;
    let llenas = 0, alturas = 0, huecos = 0, saltos = 0, antes = -1;
    for (let y = 0; y < FILAS; y++) if (t.subarray(y * COLS, (y + 1) * COLS).every(v => v)) llenas++;
    for (let cx = 0; cx < COLS; cx++) { let h = 0; for (let y = 0; y < FILAS; y++) if (t[y * COLS + cx]) { h = FILAS - y; break; } for (let y = FILAS - h; y < FILAS; y++) if (!t[y * COLS + cx]) huecos++; alturas += h; if (antes >= 0) saltos += Math.abs(h - antes); antes = h; }
    const nota = llenas * 8 - alturas * .5 - huecos * 4 - saltos * .2;
    if (!top || nota > top.nota) top = { g, x, nota };
  }
  return top;
}
for (const s of [11, 22, 33, 44, 55]) {
  const st = M.crear({ semilla: s });
  while (st.estado === 'jugando' && st.lineas < 100) {
    if (!st.borrando) { const m = mejor(st); if (m) { st.pieza.g = m.g; st.pieza.x = m.x; } M.manda(st, 'suelta'); } else M.paso(st);
  }
  console.log(`semilla ${s}: ${st.lineas} líneas, nivel ${st.nivel}, ${st.piezas} piezas, ${st.puntos} puntos`);
  assert(st.lineas >= 40, 'el bot debería aguantar');
}
console.log('caída por nivel (s/fila):', [1, 3, 5, 8, 10].map(n => `${n}: ${M.caida(n).toFixed(2)}`).join('  '));
console.log('todo bien');
