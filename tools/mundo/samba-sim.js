// Comprueba las partituras de «Ritmo de samba» y enseña la curva: quien va clavado, quien va normal y quien va con prisa.
const path = require('path');
const R = path.join(__dirname, '..', '..');
const M = require(path.join(R, 'wwwroot/js/mundo/samba-motor.js')), T = require(path.join(R, 'Seed/samba-temas.json'));
let z = 7; const azar = () => (z = (z * 48271) % 2147483647) / 2147483647;
const normal = s => Math.sqrt(-2 * Math.log(azar())) * Math.cos(2 * Math.PI * azar()) * s;
// jugador: desviación en ms y probabilidad de escapársele una nota; las muy juntas cuestan más
const JUGADORES = { fino: [35, .01], normal: [65, .06], torpe: [110, .15] };
let mal = false;
for (const t of T) {
  const juntas = t.notas.filter((n, i) => i && n[0] - t.notas[i - 1][0] < 300).length / t.notas.length;
  if (t.notas.some((n, i) => i && n[0] <= t.notas[i - 1][0]) || t.notas[0][0] < 2000 || t.notas.at(-1)[0] > t.dura - 1500) { console.log(t.id, 'partitura mal'); mal = true; }
  const linea = Object.entries(JUGADORES).map(([quien, [s, p]]) => {
    let pasa = 0, pts = 0;
    for (let k = 0; k < 200; k++) {
      const golpes = t.notas.map(() => (azar() < p * (1 + 2 * juntas) ? null : Math.round(normal(s * (1 + .5 * juntas))))), r = M.cuenta(t.notas.length, golpes, []);
      pasa += r.aprobado; pts += r.puntos;
    }
    return `${quien}: pasa ${pasa / 2}% y ${Math.round(pts / 200)} pts`;
  });
  console.log(t.id, `${t.notas.length} notas, ${(t.notas.length / (t.dura / 1000)).toFixed(1)}/s ·`, linea.join(' · '), '· máximo', M.cuenta(t.notas.length, t.notas.map(() => 0), []).puntos);
}
console.log(mal ? 'ALGO MAL' : 'todo bien'); process.exit(mal ? 1 : 0);
