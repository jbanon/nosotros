// Genera los niveles de «La llama de Briska» (Seed/llama-niveles.json): sorteo de salas, resueltas por anchura, y se queda
// con las que piden lo que toca. Con llama, se exige que sin ladrar no tengan solución.   node tools/mundo/llama-genera.js
const M = require('../../wwwroot/js/mundo/llama-motor.js');
const fs = require('fs');
let z = 20270415; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
const uno = l => l[Math.floor(r() * l.length)];

// [ancho, alto, piedras, llama, jugadas mínimas, jugadas máximas, nombre]
const PLAN = [
  [4, 4, 1, 0, 7, 10, 'El primer escalón'], [5, 4, 2, 0, 12, 18, 'Dos andenes'], [4, 4, 1, 1, 9, 14, 'La llama se ha sentado'],
  [5, 4, 2, 1, 16, 21, 'La plaza del sol'], [5, 5, 2, 1, 20, 26, 'El camino del inca'], [5, 5, 3, 0, 24, 32, 'La muralla'],
  [5, 5, 2, 1, 28, 34, 'El mirador'], [5, 5, 3, 1, 30, 37, 'Los almacenes'], [6, 5, 3, 1, 36, 43, 'La puerta de tres lados'],
  [6, 5, 3, 1, 42, 50, 'El templo del agua'], [6, 5, 3, 1, 46, 54, 'La ciudadela'], [6, 5, 3, 1, 50, 80, 'Arriba del todo'],
];
function sala(w, h, piedras, llama) {
  const g = Array.from({ length: h + 2 }, (_, y) => Array.from({ length: w + 2 }, (_, x) => x === 0 || y === 0 || x === w + 1 || y === h + 1 ? '#' : '.'));
  const huecos = () => { const l = []; for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) if (g[y][x] === '.') l.push([x, y]); return l; };
  for (let k = Math.floor(w * h * (.08 + r() * .16)); k > 0; k--) { const [x, y] = uno(huecos()); g[y][x] = '#'; }
  // todo el suelo, comunicado
  const s = huecos(), visto = new Set([s[0] + '']), pila = [s[0]];
  while (pila.length) { const [x, y] = pila.pop(); for (const [dx, dy] of Object.values(M.DIRS)) { const q = [x + dx, y + dy]; if (g[q[1]][q[0]] === '.' && !visto.has(q + '')) { visto.add(q + ''); pila.push(q); } } }
  if (visto.size !== s.length) return null;
  const pon = (c, ok = () => true) => { const l = huecos().filter(ok); if (!l.length) return null; const [x, y] = uno(l); g[y][x] = c; return [x, y]; };
  const muro = (x, y) => g[y][x] === '#';
  const noRincon = ([x, y]) => !((muro(x - 1, y) || muro(x + 1, y)) && (muro(x, y - 1) || muro(x, y + 1)));
  for (let i = 0; i < piedras; i++) if (!pon('*')) return null;
  for (let i = 0; i < piedras; i++) if (!pon('$', noRincon)) return null;
  if (!pon('@')) return null;
  if (llama && !pon('L')) return null;
  return g.map(f => f.join(''));
}
/** El mismo juego que el motor, pero en números: casillas de suelo numeradas y cada posición, un índice. Anchura. */
function rapido(filas, sinLadrar, tope) {
  const n = M.lee(filas), suelo = [], id = new Map();
  n.muro.forEach((m, i) => { if (!m) { id.set(i, suelo.length); suelo.push(i); } });
  const N = suelo.length, v = ['U', 'D', 'L', 'R'].map(d => suelo.map(i => { const a = i + M.DIRS[d][0] + M.DIRS[d][1] * n.w; return id.has(a) ? id.get(a) : -1; }));
  const marca = new Set(n.marcas.map(m => id.get(m))), K = n.piedras.length, conLlama = n.llama >= 0;
  const codigo = (b, l, p) => { let c = 0; for (let k = K - 1; k >= 0; k--) c = c * N + p[k]; return (c * (N + 1) + l) * N + b; };
  const visto = new Uint8Array(N ** K * (N + 1) * N), cola = [], de = [], jug = [];
  const p0 = n.piedras.map(x => id.get(x)).sort((a, b) => a - b), l0 = conLlama ? id.get(n.llama) : N;
  cola.push([id.get(n.briska), l0, p0]); de.push(-1); jug.push(''); visto[codigo(cola[0][0], l0, p0)] = 1;
  const camino = k => { let s = ''; for (; k > 0; k = de[k]) s = jug[k] + s; return s; };
  for (let k = 0; k < cola.length; k++) {
    const [b, l, p] = cola[k];
    for (let d = 0; d < 5; d++) {
      let nb = b, nl = l, np = p;
      if (d === 4) {
        if (sinLadrar || !conLlama) continue;
        let dir = -1;
        for (let e = 0; e < 4 && dir < 0; e++) for (let i = v[e][b]; i >= 0; i = v[e][i]) { if (i === l) { dir = e; break; } if (p.includes(i)) break; }
        if (dir < 0) continue;
        const a = v[dir][l]; if (a < 0 || p.includes(a) || a === b) continue;
        nl = a;
      } else {
        const a = v[d][b]; if (a < 0 || a === l) continue;
        const q = p.indexOf(a);
        if (q >= 0) { const c = v[d][a]; if (c < 0 || c === l || p.includes(c)) continue; np = p.slice(); np[q] = c; np.sort((x, y) => x - y); }
        nb = a;
      }
      const c = codigo(nb, nl, np); if (visto[c]) continue;
      visto[c] = 1; cola.push([nb, nl, np]); de.push(k); jug.push('UDLRB'[d]);
      if (np !== p && np.every(x => marca.has(x))) return camino(cola.length - 1);
      if (cola.length > tope) return null;
    }
    cola[k] = null;
  }
  return null;
}
// los niveles ya hechos se respetan; solo se buscan los que faltan
const destino = __dirname + '/../../Seed/llama-niveles.json';
const niveles = fs.existsSync(destino) ? JSON.parse(fs.readFileSync(destino, 'utf8')) : [];
const guarda = () => fs.writeFileSync(destino, '[\n' + niveles.map(n => JSON.stringify(n)).join(',\n') + '\n]\n');
for (const [w, h, piedras, llama, min, max, nombre] of PLAN.slice(niveles.length)) {
  let hecho = false;
  for (let intento = 0; intento < 200000 && !hecho; intento++) {
    const f = sala(w, h, piedras, llama); if (!f) continue;
    const sol = rapido(f, false, 3e6);
    if (sol == null || sol.length < min || sol.length > max) continue;
    if (llama && (!sol.includes('B') || rapido(f, true, 3e6) != null)) continue;
    niveles.push({ nombre, par: sol.length, filas: f, solucion: sol }); hecho = true; guarda();
    console.log(niveles.length, nombre, sol.length, sol, `(${intento} salas)`);
  }
  if (!hecho) throw new Error('no sale: ' + nombre);
}
