// Bot de «Alfombra voladora»: comprueba que el recorrido siempre se puede pasar y calibra la dificultad.
//   node tools/mundo/alfombra-sim.js [partidas]
const M = require('../../wwwroot/js/mundo/alfombra-motor.js');
const assert = require('assert');

// El piloto perfecto: cada pocos tics mira si apoyando o soltando se sigue vivo `HORIZONTE` segundos (búsqueda en
// profundidad). Si no encuentra salida, el recorrido tiene un tramo imposible.
const copia = s => ({ ...s, ev: [], obs: s.obs.map(o => ({ ...o })), cosas: s.cosas.map(c => ({ ...c })) });
const TRAMO = 8, HONDO = 9;   // 9 decisiones de 8 tics: 1,2 s por delante
function busca(s, d, vistos) {
  if (s.estado === 'caida') return null;
  if (d === HONDO) return true;
  const clave = d + '|' + Math.round(s.y / 9) + '|' + Math.round(s.vy / 45);
  if (vistos.has(clave)) return null;
  vistos.add(clave);
  const centro = (s.obs.find(o => o.x + o.ancho / 2 > s.x - M.AJ.RX) || { centro: 300 }).centro;
  const primero = s.y + s.vy * .15 > centro;
  for (const sube of [primero, !primero]) {
    const h = copia(s);
    for (let i = 0; i < TRAMO; i++) { h.lampara = false; M.paso(h, { sube }); }
    if (busca(h, d + 1, vistos)) return { sube };
  }
  return null;
}
function vuela(semilla, hasta) {
  const s = M.crear({ semilla });
  s.estado = 'volando';
  let sube = false;
  while (s.estado === 'volando' && M.metros(s) < hasta) {
    const d = busca(s, 0, new Set());
    if (!d) return { s, atasco: true };
    sube = d.sube;
    for (let i = 0; i < TRAMO; i++) { s.lampara = false; M.paso(s, { sube }); }
  }
  return { s, atasco: false };
}

// El piloto torpe: apunta al centro del hueco con retraso y ruido, para saber cuánto aguanta alguien normal
function torpe(semilla, reaccion, ruido) {
  const s = M.crear({ semilla });
  s.estado = 'volando';
  let sube = false, z = semilla;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  for (let t = 0; s.estado === 'volando' && t < 60 * 600; t++) {
    if (t % reaccion === 0) {
      const o = s.obs.find(o => o.x + o.ancho / 2 > s.x - M.AJ.RX);
      let meta = o ? o.centro : 300;
      if (o && o.tipo === 'halcon') meta = o.y > 300 ? o.y - 110 : o.y + 110;
      sube = s.y + s.vy * .22 > meta + (r() - .5) * ruido;
    }
    M.paso(s, { sube });
  }
  return M.metros(s);
}

const N = +process.argv[2] || 40;
let atascos = 0, datiles = 0;
for (let i = 1; i <= N; i++) {
  const { s, atasco } = vuela(i * 7919, 1500);
  if (atasco) { atascos++; console.log('atasco: semilla', i * 7919, 'a los', M.metros(s), 'm', s.causa); }
  datiles += s.datiles;
}
console.log(`piloto perfecto: ${N - atascos} de ${N} llegan a 1500 m (dátiles de media ${Math.round(datiles / N)}, sin contar con la lámpara)`);
for (const [nombre, reaccion, ruido] of [['bueno', 6, 40], ['normal', 12, 80], ['torpe', 18, 140]]) {
  const m = Array.from({ length: 200 }, (_, i) => torpe(i * 31 + 5, reaccion, ruido)).sort((a, b) => a - b);
  console.log(`piloto ${nombre}: mediana ${m[100]} m, 1 de cada 10 pasa de ${m[180]} m`);
}
// el recorrido no depende de cómo se vuele
const a = M.crear({ semilla: 5 }), b = M.crear({ semilla: 5 });
for (let i = 0; i < 300; i++) { M.paso(a, { sube: i % 40 < 18 }); M.paso(b, { sube: i % 36 < 16 }); }
const firma = s => s.obs.map(o => `${o.n}:${o.tipo}:${Math.round(o.x)}:${Math.round(o.centro)}`);
const comunes = firma(a).filter(f => firma(b).includes(f));
assert(comunes.length >= 2, 'con la misma semilla salen los mismos obstáculos');
assert.strictEqual(atascos, 0, 'hay recorridos imposibles');
console.log('todo bien');
