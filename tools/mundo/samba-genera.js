// Saca de cada grabación de «Ritmo de samba» la partitura del juego: golpes fuertes (flujo espectral), pulso estimado y cada
// nota pegada a la rejilla del pulso. Tres tambores según lo grave o agudo del golpe. Escribe Seed/samba-temas.json.
// node tools/mundo/samba-genera.js   (hace falta ffmpeg)
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
const SR = 22050, N = 1024, H = 256, T = H / SR;
// min = separación mínima entre notas (s), por = notas por segundo, div = divisiones del pulso
const TEMAS = [
  { id: 'batucada', nombre: 'El ensayo', quien: 'Batucada de Pulsabatouk', por: 1.1, min: .42, div: 1 },
  { id: 'avenida', nombre: 'La avenida', quien: 'Batucada de reinsamba', por: 1.7, min: .28, div: 2 },
  { id: 'ticotico', nombre: 'Tico-Tico', quien: 'Orquestra Colbaz, 1931 · Zequinha de Abreu', por: 2.2, min: .2, div: 4 },
];
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j |= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l; for (let i = 0; i < N; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), x = re[i + k + l / 2] * c - im[i + k + l / 2] * s, y = re[i + k + l / 2] * s + im[i + k + l / 2] * c; re[i + k + l / 2] = re[i + k] - x; im[i + k + l / 2] = im[i + k] - y; re[i + k] += x; im[i + k] += y; } }
}
function analiza(fichero) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', fichero, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  const x = new Int16Array(b.buffer, b.byteOffset, b.length >> 1), flujo = [], centro = []; let antes = new Float64Array(N / 2);
  for (let p = 0; p + N <= x.length; p += H) {
    const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[p + i] / 32768 * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fft(re, im);
    let f = 0, peso = 0, c = 0; const m = new Float64Array(N / 2);
    for (let k = 1; k < N / 2; k++) { m[k] = Math.log1p(30 * Math.hypot(re[k], im[k])); const d = m[k] - antes[k]; if (d > 0) { f += d; peso += d; c += d * Math.log(k); } }
    antes = m; flujo.push(f); centro.push(peso ? c / peso : 0);
  }
  return { flujo, centro, dura: x.length / SR };
}
function partitura(t) {
  const { flujo, centro, dura } = analiza(path.join(R, 'Seed', 'samba', t.id + '.mp3'));
  // flujo sin su media local
  const v = flujo.map((f, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 40); j < Math.min(flujo.length, i + 40); j++) { s += flujo[j]; n++; } return Math.max(0, f - s / n); });
  // pulso: autocorrelación entre 80 y 135 golpes por minuto
  let periodo = 0, mejor = -1;
  for (let l = Math.round(60 / 135 / T); l <= Math.round(60 / 80 / T); l++) { let s = 0; for (let i = l; i < v.length; i++) s += v[i] * v[i - l]; s /= v.length - l; if (s > mejor) { mejor = s; periodo = l; } }
  // rejilla que mejor cae sobre los golpes, ventana a ventana (las grabaciones no van a metrónomo)
  const paso = periodo / t.div, huecos = []; let fase = 0;
  { let m = -1; for (let f = 0; f < periodo; f++) { let s = 0; for (let i = f; i < Math.min(v.length, periodo * 16); i += periodo) s += v[i]; if (s > m) { m = s; fase = f; } } }
  const margen = Math.round(.05 / T);
  for (let p = fase; p < v.length; p += paso) {
    let i = Math.round(p), top = i; for (let j = Math.max(0, i - margen); j <= Math.min(v.length - 1, i + margen); j++) if (v[j] > (v[top] || 0)) top = j;
    if (v[top] > 0) { huecos.push({ i: top, f: v[top], c: centro[top] }); p += (top - i) * .5; }   // la rejilla sigue a la grabación
  }
  // las más fuertes, repartidas por todo el tema y sin apretarse
  const cuantas = Math.round((dura - 4) * t.por), tramo = 8, notas = [];
  for (let a = 0; a < dura; a += tramo) {
    const n = Math.round(cuantas * Math.min(tramo, dura - a) / dura);
    const c = huecos.filter(h => h.i * T >= a && h.i * T < a + tramo && h.i * T > 2.2 && h.i * T < dura - 2).sort((p, q) => q.f - p.f);
    let puestas = 0; for (const h of c) { if (puestas >= n) break; if (notas.every(o => Math.abs(o.i - h.i) * T >= t.min)) { notas.push(h); puestas++; } }
  }
  notas.sort((a, b) => a.i - b.i);
  const orden = notas.map(n => n.c).sort((a, b) => a - b), c1 = orden[Math.floor(orden.length / 3)], c2 = orden[Math.floor(orden.length * 2 / 3)];
  // el primer tema, además, sin tres iguales seguidas
  const filas = notas.map(n => [Math.round((n.i * H + N / 2) / SR * 1000), n.c <= c1 ? 0 : n.c <= c2 ? 1 : 2]);
  return { id: t.id, nombre: t.nombre, quien: t.quien, bpm: Math.round(60 / (periodo * T)), dura: Math.round(dura * 1000), notas: filas };
}
const out = TEMAS.map(partitura);
for (const t of out) console.log(t.id, t.bpm, 'bpm,', t.notas.length, 'notas en', (t.dura / 1000).toFixed(0), 's, por tambor', [0, 1, 2].map(k => t.notas.filter(n => n[1] === k).length).join('/'), ', mínimo entre notas', Math.min(...t.notas.slice(1).map((n, i) => n[0] - t.notas[i][0])), 'ms');
fs.writeFileSync(path.join(R, 'Seed', 'samba-temas.json'), JSON.stringify(out));
