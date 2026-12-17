// Pinta los cuescos sintetizados (Seed/detras/pedos.js) a WAV/MP3 para oírlos o mirarlos: node sinte.js [salida]
const fs = require('fs'), { execFileSync } = require('child_process'); require('../../Seed/detras/pedos.js');
const dir = process.argv[2] || 'sinte'; fs.mkdirSync(dir, { recursive: true });
for (const id of Pedos.ids) for (const n of [.2, .9]) {
  const y = Pedos.cuesco(id, n, 12345), b = Buffer.from(y.buffer, y.byteOffset, y.byteLength);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', Pedos.SR, '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', `${dir}/${id}-${n}.mp3`], { input: b });
  let r = 0, pk = 0; for (const v of y) { r += v * v; pk = Math.max(pk, Math.abs(v)); } if (!Number.isFinite(r)) console.log('¡NaN!', id);
  if (n > .5) console.log(id.padEnd(11), (y.length / Pedos.SR).toFixed(2) + 's', 'dB', (10 * Math.log10(r / y.length)).toFixed(1), 'pico', pk.toFixed(2));
}
