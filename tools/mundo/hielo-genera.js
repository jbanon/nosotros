// Genera los niveles de «Briska sobre hielo» (Seed/hielo-niveles.json): sorteo de pistas, resueltas por anchura, y se queda
// con las que piden lo que toca. Donde hay pingüinos se exige que sin moverlos salga peor o no salga.
//   node tools/mundo/hielo-genera.js
const M = require('../../wwwroot/js/mundo/hielo-motor.js');
const fs = require('fs');
const { analiza } = require('./niveles-util.js');
let z = 20270429; const r = () => (z = (z * 48271) % 2147483647) / 2147483647;

// [ancho, alto, peces, pingüinos, nieve, jugadas mínimas, máximas, nombre]
const PLAN = [
  [5, 6, 1, 0, 0, 3, 4, 'Primer patinazo'], [6, 6, 2, 0, 0, 5, 7, 'Dos sardinas'], [6, 7, 2, 0, 2, 7, 9, 'La nieve frena'],
  [6, 7, 2, 1, 0, 7, 10, 'Un vecino de frac'], [7, 8, 3, 0, 2, 10, 12, 'La banquisa'], [7, 8, 3, 1, 1, 11, 13, 'Bolos'],
  [7, 9, 3, 2, 1, 12, 14, 'La colonia'], [7, 9, 4, 1, 2, 14, 17, 'Grietas'], [8, 9, 3, 2, 2, 15, 18, 'Ventisca'],
  [8, 9, 4, 2, 2, 17, 20, 'El gran tobogán'], [8, 10, 4, 2, 2, 19, 23, 'Noche polar'], [8, 10, 4, 3, 2, 21, 26, 'Asamblea de pingüinos'],
  [8, 10, 5, 2, 3, 23, 28, 'El iceberg'], [8, 10, 5, 3, 3, 25, 32, 'Aurora austral'], [8, 10, 6, 3, 3, 28, 45, 'El Polo Sur'],
];
function pista(w, h, peces, pinguinos, nieve) {
  const W = w + 2, g = Array.from({ length: h + 2 }, (_, y) => Array.from({ length: W }, (_, x) => x === 0 || y === 0 || x === w + 1 || y === h + 1 ? '#' : '.'));
  const huecos = []; for (let y = 1; y <= h; y++) for (let x = 1; x <= w; x++) huecos.push([x, y]);
  const pon = c => { const [x, y] = huecos.splice(Math.floor(r() * huecos.length), 1)[0]; g[y][x] = c; };
  for (let k = Math.floor(w * h * (.08 + r() * .1)); k > 0; k--) pon('#');
  for (let i = 0; i < nieve; i++) pon('o');
  for (let i = 0; i < peces; i++) pon('f');
  for (let i = 0; i < pinguinos; i++) pon('P');
  pon('I'); pon('@');
  return g.map(f => f.join(''));
}
const destino = __dirname + '/../../Seed/hielo-niveles.json';
const niveles = fs.existsSync(destino) ? JSON.parse(fs.readFileSync(destino, 'utf8')) : [];
const guarda = () => fs.writeFileSync(destino, '[\n' + niveles.map(n => JSON.stringify(n)).join(',\n') + '\n]\n');
const copia = s => ({ n: s.n, briska: s.briska, pinguinos: s.pinguinos.slice(), comidos: s.comidos.slice(), pila: [], hechas: '', ganado: false });
const sigue = s => { const r = []; for (const j of 'UDLR') { const t = copia(s); if (M.juega(t, j)) r.push({ j, s: t, gana: t.ganado }); } return r; };
const clave = s => s.briska + ',' + s.pinguinos.slice().sort((a, b) => a - b).join('.') + ',' + s.comidos.slice().sort((a, b) => a - b).join('.');
/** Cuántas jugadas gasta quien va siempre a por la sardina que tiene más cerca (y al final al iglú). null si se atasca. */
function ansioso(f) {
  let s = M.crear(f), total = 0;
  while (!s.ganado) {
    const visto = new Set([clave(s)]), cola = [[s, 0]]; let sig = null;
    for (let k = 0; k < cola.length && !sig && k < 4000; k++) for (const x of sigue(cola[k][0])) {
      if (x.gana || x.s.comidos.length > s.comidos.length) { sig = [x.s, cola[k][1] + 1]; break; }
      const c = clave(x.s); if (!visto.has(c)) { visto.add(c); cola.push([x.s, cola[k][1] + 1]); }
    }
    if (!sig) return null;
    s = sig[0]; total += sig[1];
  }
  return total;
}
/** ¿Sale sin mover a ningún pingüino? */
function quietos(f) {
  const a = analiza(M.crear(f), s => sigue(s).filter(x => x.s.pinguinos.every((p, i) => p === s.pinguinos[i])), clave, 6e4);
  return !!a;
}
// Los dos primeros enseñan. Del tercero en adelante: que yendo siempre a la sardina más cercana no salga o salga peor, que
// donde hay pingüinos sea obligatorio moverlos (el «ajá»), y que cada uno sea más difícil que el anterior.
for (const [w, h, peces, pinguinos, nieve, min, max, nombre] of PLAN.slice(niveles.length)) {
  const k = niveles.length, antes = k > 2 ? niveles[k - 1].nota : 0, buenos = [], quiero = k < 2 ? 1 : 8, fin = Date.now() + 25000;
  for (let intento = 0; intento < 1500000 && buenos.length < quiero && !(buenos.length && Date.now() > fin); intento++) {
    const f = pista(w, h, peces, pinguinos, nieve);
    const sol = M.resuelve(M.crear(f), 40000);
    if (sol == null || sol.length < min || sol.length > max + (k > 9 ? 10 : 0)) continue;
    if (k >= 2) { const v = ansioso(f); if (v != null && v <= sol.length) continue; }
    if (pinguinos && quietos(f)) continue;
    const a = analiza(M.crear(f), sigue, clave, 2e5);
    if (!a || a.nota <= antes + .5) continue;
    buenos.push({ nombre, par: a.sol.length, nota: a.nota, filas: f, solucion: a.sol });
  }
  if (!buenos.length) throw new Error('no sale: ' + nombre);
  const n = buenos.sort((a, b) => a.nota - b.nota)[k < 2 ? 0 : Math.floor(buenos.length / 3)];
  niveles.push(n); guarda();
  console.log(niveles.length, nombre, n.par, 'nota', n.nota, `(de ${buenos.length})`);
}
