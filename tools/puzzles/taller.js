// Taller de los puzzles graciosos (ver LEEME.md). Todo sale de imágenes que ya están en el repo: aquí solo se recortan y se montan.
// index.html#secuoyas | #museo | #fotos | #torre, en Chromium con --allow-file-access-from-files; window.salida() da el WebP.
const R = '../../', PEN = R + 'Seed/pensar/img/', BR = R + 'wwwroot/img/briska/', ARTE = R + 'Seed/arte-img/';
const cargar = s => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(Error(s)); i.src = s; });
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; };
const camino = (g, P, sx = 1, sy = sx, dx = 0, dy = 0) => { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * sx + dx, y * sy + dy)); g.closePath(); };
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- Recortes ----------
const CABEZA = [[90, 12], [120, 4], [165, 0], [215, 4], [236, 14], [254, 40], [268, 64], [269, 100], [267, 125], [266, 160], [248, 168], [232, 172], [222, 178], [206, 196], [196, 196], [170, 186], [140, 172], [128, 163], [118, 152], [104, 141], [90, 137], [80, 126], [66, 108], [48, 94], [38, 74], [44, 56], [60, 44], [80, 22]];
const JAVI = [[187, 75], [196, 73], [212, 74], [232, 82], [248, 92], [256, 107], [262, 112], [274, 122], [282, 135], [280, 141], [268, 141], [265, 150], [266, 158], [270, 160], [271, 185], [270, 210], [266, 228], [258, 238], [274, 254], [272, 260], [285, 268], [296, 285], [301, 297], [313, 291], [316, 284], [311, 262], [313, 255], [318, 257], [321, 268], [333, 248], [338, 244], [343, 246], [343, 250], [350, 246], [357, 249], [355, 263], [359, 266], [360, 272], [352, 284], [346, 296], [339, 301], [340, 310], [338, 325], [334, 333], [325, 343], [312, 351], [300, 349], [288, 341], [290, 360], [293, 378], [292, 390], [288, 397], [290, 410], [280, 415], [280, 440], [276, 470], [268, 492], [265, 505], [262, 530], [264, 540], [261, 553], [270, 555], [275, 564], [288, 569], [295, 576], [296, 583], [288, 590], [275, 592], [258, 589], [240, 583], [225, 580], [220, 573], [221, 560], [224, 555], [221, 545], [222, 515], [224, 490], [224, 470], [220, 446], [212, 464], [204, 478], [200, 495], [193, 505], [189, 525], [182, 535], [182, 550], [178, 558], [175, 565], [176, 580], [174, 597], [165, 602], [145, 602], [133, 598], [130, 590], [133, 580], [139, 568], [141, 560], [142, 550], [139, 540], [146, 520], [146, 500], [152, 488], [152, 480], [156, 470], [155, 440], [156, 415], [149, 410], [148, 400], [143, 388], [145, 372], [146, 365], [133, 369], [118, 365], [107, 357], [102, 345], [100, 335], [106, 322], [113, 305], [118, 290], [127, 273], [140, 262], [155, 254], [162, 247], [164, 235], [170, 231], [166, 220], [161, 206], [153, 205], [145, 193], [139, 175], [139, 165], [144, 160], [147, 156], [143, 152], [143, 135], [147, 117], [155, 105], [164, 90], [175, 80]];
const RAQUEL = [[185, 75], [192, 72], [205, 73], [225, 78], [245, 89], [255, 102], [262, 119], [275, 126], [285, 136], [286, 146], [278, 148], [270, 148], [270, 158], [280, 170], [290, 185], [290, 200], [284, 208], [290, 222], [299, 226], [296, 240], [289, 252], [296, 252], [297, 262], [298, 275], [301, 285], [303, 280], [305, 265], [310, 252], [316, 252], [318, 262], [330, 252], [342, 249], [349, 252], [346, 262], [340, 277], [330, 292], [322, 298], [324, 310], [319, 325], [318, 340], [308, 350], [298, 353], [286, 347], [290, 365], [296, 385], [296, 398], [288, 408], [285, 420], [283, 440], [277, 465], [270, 482], [266, 505], [262, 530], [264, 540], [261, 553], [270, 558], [273, 564], [285, 570], [293, 580], [290, 590], [275, 592], [255, 590], [235, 582], [222, 575], [225, 558], [224, 550], [224, 520], [228, 500], [232, 485], [229, 460], [227, 442], [215, 465], [205, 485], [197, 505], [184, 520], [175, 535], [174, 545], [168, 556], [164, 560], [163, 575], [167, 592], [164, 598], [145, 600], [133, 597], [127, 585], [125, 565], [130, 550], [137, 542], [135, 532], [140, 520], [145, 500], [160, 482], [167, 465], [166, 430], [165, 415], [160, 405], [158, 412], [155, 422], [147, 420], [150, 400], [138, 395], [123, 385], [121, 362], [122, 355], [126, 340], [124, 325], [132, 320], [137, 312], [148, 302], [150, 297], [138, 297], [128, 290], [118, 283], [110, 272], [107, 255], [110, 240], [106, 225], [116, 215], [118, 200], [120, 185], [128, 172], [138, 162], [137, 150], [138, 125], [145, 110], [155, 92], [170, 80]];
/** Recorte por polígono, ajustado a su caja. */
function recorta(img, P, limpia = 0) {
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), [c, g] = lienzo(Math.max(...xs) - x0, Math.max(...ys) - y0);
  camino(g, P, 1, 1, -x0, -y0); g.clip(); g.drawImage(img, -x0, -y0); return limpia ? sinHalo(c, limpia) : c;
}
/** Come desde fuera, hasta n píxeles, lo claro que quede entre el recorte y el trazo oscuro del dibujo. */
function sinHalo(c, n) {
  const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), p = d.data;
  for (let v = 0; v < n; v++) {
    const fuera = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!p[i + 3] || .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2] < 128) continue;
      if (!x || !y || x === w - 1 || y === h - 1 || !p[i - 1] || !p[i + 7] || !p[i - 4 * w + 3] || !p[i + 4 * w + 3]) fuera.push(i);
    }
    for (const i of fuera) p[i + 3] = 0;
  }
  g.putImageData(d, 0, 0); return c;
}
/** Quita el fondo desde los bordes hasta topar con el trazo oscuro (la socorrista, que tiene fondo de cielo). */
function sinCielo(img) {
  const w = img.naturalWidth, h = img.naturalHeight, [c, g] = lienzo(w, h); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data, v = new Uint8Array(w * h), pila = [];
  const cielo = i => { const r = p[i * 4], gg = p[i * 4 + 1], b = p[i * 4 + 2]; return b > 150 && b >= r + 6 && gg > r || (r > 215 && gg > 225 && b > 235); };
  for (let x = 0; x < w; x++) pila.push(x); for (let y = 0; y < h; y++) pila.push(y * w, y * w + w - 1);
  while (pila.length) { const i = pila.pop(); if (v[i] || !cielo(i)) continue; v[i] = 1; const x = i % w; if (x) pila.push(i - 1); if (x < w - 1) pila.push(i + 1); if (i >= w) pila.push(i - w); if (i < w * (h - 1)) pila.push(i + w); }
  for (let i = 0; i < w * h; i++) if (v[i]) p[i * 4 + 3] = 0;
  g.putImageData(d, 0, 0); return c;
}

// ---------- Ayudas de montaje ----------
/** Pone una imagen con el centro abajo (los pies) en x, y; alto h; giro en grados; espejo; sombra en el suelo. */
function pon(g, i, x, y, h, { giro = 0, espejo = false, sombra = 0, filtro = '', alfa = 1, centro = false } = {}) {
  const iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, w = iw * h / ih;
  if (sombra) { g.save(); g.translate(x, y - h * .015); g.scale(1, .16); const s = g.createRadialGradient(0, 0, 0, 0, 0, w * .55); s.addColorStop(0, `rgba(20,8,0,${sombra})`); s.addColorStop(1, 'rgba(20,8,0,0)'); g.fillStyle = s; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
  g.save(); g.translate(x, y); g.rotate(giro * Math.PI / 180); if (espejo) g.scale(-1, 1); g.globalAlpha = alfa; if (filtro) g.filter = filtro;
  g.drawImage(i, -w / 2, centro ? -h / 2 : -h, w, h); g.restore();
}
function croqueta(g, x, y, r, giro = -20) {
  g.save(); g.translate(x, y); g.rotate(giro * Math.PI / 180); const a = azar(7);
  const f = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r * 1.1); f.addColorStop(0, '#f6c35a'); f.addColorStop(.6, '#d98a2b'); f.addColorStop(1, '#a4581a');
  g.beginPath(); g.ellipse(0, 0, r, r * .62, 0, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = Math.max(1.5, r * .1); g.strokeStyle = '#4a240a'; g.stroke(); g.clip();
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,226,150,.8)' : 'rgba(120,60,15,.55)'; g.beginPath(); g.arc((a() * 2 - 1) * r * .85, (a() * 2 - 1) * r * .5, r * .05, 0, 7); g.fill(); } g.restore();
}
function rotulo(g, t, x, y, px, { giro = 0, color = '#fff', borde = '#3b1d0a', max } = {}) {
  g.save(); g.translate(x, y); g.rotate(giro * Math.PI / 180); g.font = `900 ${px}px "Comic Neue","Baloo 2",system-ui,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = px * .24; g.strokeStyle = borde; g.strokeText(t, 0, 0, max); g.fillStyle = color; g.fillText(t, 0, 0, max); g.restore();
}
const cabeza = async () => recorta(await cargar(BR + 'briskabird.png'), CABEZA);

// ---------- 1. Las secuoyas: ¿quién pasea a quién? ----------
async function secuoyas() {
  const W = 900, H = 1378, [c, g] = lienzo(W, H), foto = await cargar(BR + 'puzzle/secuoyas.webp'), cab = await cabeza(); g.drawImage(foto, 0, 0);
  // Briska gigante, solo donde la foto deja ver el cielo: así queda detrás de los árboles
  const [b, gb] = lienzo(W, H);
  gb.fillStyle = '#1d1f25'; gb.strokeStyle = '#08090b'; gb.lineWidth = 8;
  gb.beginPath(); gb.moveTo(290, 430); gb.bezierCurveTo(250, 620, 240, 800, 230, 1010); gb.lineTo(680, 1010); gb.bezierCurveTo(660, 800, 640, 650, 610, 480); gb.closePath(); gb.fill(); gb.stroke();
  gb.lineWidth = 44; gb.strokeStyle = '#7d1010'; gb.beginPath(); gb.moveTo(272, 640); gb.quadraticCurveTo(470, 740, 640, 625); gb.stroke(); gb.lineWidth = 34; gb.strokeStyle = '#d92b2b'; gb.stroke();
  gb.filter = 'contrast(1.06)'; gb.drawImage(cab, 215, 170, 470, 470 * cab.height / cab.width); gb.filter = 'none';
  const m = g.getImageData(0, 0, W, H).data, d = gb.getImageData(0, 0, W, H), p = d.data;
  // cuánto cielo hay en cada píxel (claro y azulado) y, de eso, solo el cielo grande: los claros sueltos entre las ramas se dejan
  const k = new Float32Array(W * H), v = new Uint8Array(W * H), pila = [450 + 20 * W];
  for (let i = 0; i < W * H; i++) { const R = m[i * 4], G = m[i * 4 + 1], B = m[i * 4 + 2]; k[i] = Math.min(1, Math.max(0, (.3 * R + .59 * G + .11 * B - 80) / 105)) * Math.min(1, Math.max(0, (B - R + 45) / 40)); }
  while (pila.length) { const i = pila.pop(); if (i < 0 || i >= W * H || v[i]) continue; v[i] = 1; if (k[i] < .45) continue; const x = i % W; if (x) pila.push(i - 1); if (x < W - 1) pila.push(i + 1); pila.push(i - W, i + W); }
  const junto = i => v[i] || v[i - 2] || v[i + 2] || v[i - 2 * W] || v[i + 2 * W];
  for (let i = 0; i < W * H; i++) { const y = i / W | 0; p[i * 4 + 3] *= (junto(i) ? k[i] : 0) * Math.min(1, Math.max(0, (900 - y) / 90)); }
  gb.putImageData(d, 0, 0); g.drawImage(b, 0, 0);
  return { c, g, W, H };
}
const PUZZLES = {
  async secuoyas() {
    const { c, g } = await secuoyas(), T = {}; for (const s of ['elsa', 'aroa', 'marcos', 'miranda', 'naia']) T[s] = await cargar(PEN + `tirador-${s}.webp`);
    const jv = recorta(await cargar(PEN + 'javi.jpg'), JAVI, 4), rq = recorta(await cargar(PEN + 'raquel.jpg'), RAQUEL, 4), bird = await cargar(BR + 'briskabird.png');
    pon(g, bird, 455, 105, 82, { giro: -8 }); pon(g, bird, 545, 62, 50, { giro: 6, espejo: true }); pon(g, bird, 372, 58, 44, { giro: -4 });
    // la correa: del collar a las manos de los cinco
    const fila = [['naia', 470, 1132, 200], ['miranda', 385, 1180, 235], ['marcos', 295, 1234, 275], ['elsa', 190, 1296, 315], ['aroa', 122, 1366, 330]];
    const tira = P => [[11, '#5a0f0f'], [6, '#ef4444']].forEach(([a, col]) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(...P[1], ...P[2]); P.slice(3).forEach(q => g.lineTo(...q)); g.lineWidth = a; g.strokeStyle = col; g.stroke(); });
    for (const [s, x, y, h] of fila) pon(g, T[s], x, y, h, { sombra: .5, giro: -7 });
    tira([[520, 690], [600, 900], [500, 1020], [425, 1027], [332, 1090], [272, 1112], [212, 1096], [152, 1146], [140, 1216]]);
    pon(g, rq, 600, 1352, 390, { sombra: .55 }); pon(g, jv, 775, 1366, 415, { sombra: .55 });
    return c;
  },
  // ---------- 2. Noche en el museo: Briska se ha colado en los cuadros ----------
  async museo() {
    const W = 1200, H = 900, [c, g] = lienzo(W, H), a = azar(3), SUELO = 668, cab = await cabeza(), soc = sinCielo(await cargar(BR + 'puzzle/de-pie.webp'));
    const f = g.createLinearGradient(0, 0, 0, SUELO); f.addColorStop(0, '#7a1f33'); f.addColorStop(1, '#9d2f45'); g.fillStyle = f; g.fillRect(0, 0, W, SUELO);
    // papel pintado de huellas y huesos
    for (let y = 0, n = 0; y < SUELO; y += 42, n++) for (let x = (n % 2) * 30; x < W + 40; x += 60) { g.fillStyle = n % 2 ? 'rgba(255,205,140,.30)' : 'rgba(60,5,20,.34)'; g.save(); g.translate(x, y); g.rotate((n + x / 60) % 3 * .5 - .4); g.beginPath(); g.ellipse(0, 5, 7, 6, 0, 0, 7); [[-8, -3], [-3, -8], [3, -8], [8, -3]].forEach(([u, v]) => { g.moveTo(u + 3, v); g.arc(u, v, 3, 0, 7); }); g.fill(); g.restore(); }
    // tarima en espiga y rodapié
    g.fillStyle = '#b87a3d'; g.fillRect(0, SUELO, W, H); for (let y = SUELO, h = 26, n = 0; y < H; y += h, h += 5, n++) for (let x = -80 + (n % 2) * 50; x < W; x += 100 + n * 9) { g.fillStyle = `hsl(${26 + a() * 8},${48 + a() * 14}%,${38 + a() * 16}%)`; g.fillRect(x, y, 100 + n * 9 - 2, h - 2); g.strokeStyle = 'rgba(70,30,5,.28)'; g.lineWidth = 1; for (let k = 5; k < h - 4; k += 5) { g.beginPath(); g.moveTo(x + a() * 30, y + k); g.bezierCurveTo(x + 40, y + k + a() * 6 - 3, x + 70, y + k + a() * 6 - 3, x + 70 + a() * 40, y + k); g.stroke(); } }
    g.fillStyle = '#4b2410'; g.fillRect(0, SUELO - 26, W, 28); g.fillStyle = '#c99a4b'; g.fillRect(0, SUELO - 28, W, 5);
    const marco = async (nombre, x, y, w, h, giro, dentro, corte) => {
      const i = await cargar(nombre), [m, k] = lienzo(w * 2, h * 2), iw = i.naturalWidth, ih = i.naturalHeight; k.scale(2, 2);
      const [cx, cy, cw] = corte || [0, 0, 1], sw = iw * cw, sh = sw * h / w; k.drawImage(i, iw * cx, Math.min(ih * cy, ih - Math.min(sh, ih)), sw, Math.min(sh, ih), 0, 0, w, h); if (dentro) dentro(k, w, h, i);
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(giro * Math.PI / 180); const b = 17;
      g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 9; g.fillStyle = '#8a5a16'; g.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); g.shadowColor = 'transparent';
      [[b, '#6b4310'], [b - 2, '#e8bd58'], [b - 6, '#a8721f'], [b - 9, '#f7dc8d'], [b - 13, '#7d4f12']].forEach(([q, col]) => { g.fillStyle = col; g.fillRect(-w / 2 - q, -h / 2 - q, w + 2 * q, h + 2 * q); });
      for (let u = -w / 2 - 8; u <= w / 2 + 8; u += 15) for (const v of [-h / 2 - 9, h / 2 + 9]) { g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(u, v, 2.6, 0, 7); g.fill(); }
      for (let v = -h / 2 - 8; v <= h / 2 + 8; v += 15) for (const u of [-w / 2 - 9, w / 2 + 9]) { g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(u, v, 2.6, 0, 7); g.fill(); }
      g.drawImage(m, -w / 2, -h / 2, w, h); g.restore();
    };
    const viejo = 'sepia(.35) saturate(.9)';
    await marco(ARTE + 'ola.jpg', 45, 42, 350, 240, -1.5, (k, w, h) => { k.save(); k.translate(212, 158); k.rotate(-.35); k.fillStyle = '#f2c14e'; k.strokeStyle = '#3a2410'; k.lineWidth = 2; k.beginPath(); k.ellipse(0, 0, 58, 9, 0, 0, 7); k.fill(); k.stroke(); k.fillStyle = '#c0392b'; k.fillRect(-40, -2, 80, 3); k.restore(); pon(k, soc, 210, 164, 128, { giro: -12, filtro: viejo }); });
    await marco(ARTE + 'perla.jpg', 452, 40, 205, 240, 1, (k, w, h, i) => {
      pon(k, cab, 95, 103, 104, { espejo: true, centro: true, giro: -4 });
      // el turbante y el pendiente, otra vez por encima
      k.save(); camino(k, [[.325, .30], [.36, .22], [.44, .165], [.54, .12], [.68, .12], [.79, .19], [.83, .30], [.93, .62], [.94, .80], [.78, .81], [.75, .56], [.70, .45], [.60, .40], [.47, .325], [.40, .30]], w, h); k.clip(); k.drawImage(i, 0, 0, w, h); k.restore();
      const o = k.createRadialGradient(125, 142, 1, 127, 145, 9); o.addColorStop(0, '#fff'); o.addColorStop(.5, '#cfd3d6'); o.addColorStop(1, '#5b5f66'); k.fillStyle = o; k.beginPath(); k.ellipse(127, 146, 7, 9, 0, 0, 7); k.fill();
    });
    await marco(ARTE + 'tandem.jpg', 712, 44, 255, 222, -1, (k, w, h) => { pon(k, cab, w * .53, h * .10, 52, { espejo: true, centro: true, giro: 4, filtro: 'sepia(.3)' }); pon(k, cab, w * .345, h * .265, 50, { espejo: true, centro: true, giro: -14, filtro: 'sepia(.3)' }); });
    await marco(ARTE + 'arnolfini.jpg', 1020, 42, 142, 194, 1.5, (k, w, h) => pon(k, RASCA, w * .47, h * .985, h * .40, { filtro: 'brightness(1.5) sepia(.4)' }));
    await marco(ARTE + 'beso.jpg', 48, 342, 215, 215, 1.5, (k, w, h) => pon(k, cab, w * .55, h * .115, 62, { espejo: true, centro: true, giro: -30, filtro: 'sepia(.25)' }), [.08, 0, .84]);
    await marco(BR + 'puzzle/tumbada.webp', 330, 336, 420, 272, 0, null, [.0, .02, .98]);
    await marco(ARTE + 'larsson.jpg', 822, 302, 330, 214, -2, (k, w, h) => { pon(k, BIRD, w * .355, h * .53, 62, { filtro: 'sepia(.2)' }); pon(k, GURO, w * .72, h * .93, 92, { filtro: 'sepia(.25)', espejo: true }); }, [.0, .02, 1]);
    // el crimen: huellas de pintura de la pintora, que se marcha silbando
    const col = ['#2a6fdb', '#f5c518', '#e0403a', '#25a55f']; for (let i = 0; i < 17; i++) { const x = 330 + i * 39, y = 800 + Math.sin(i * .75) * 34 + (i % 2) * 24; g.save(); g.translate(x, y); g.rotate(1.35 + Math.cos(i * .75) * .5); g.scale(1.25, 1.05); g.fillStyle = col[i % 4]; g.globalAlpha = .92; g.beginPath(); g.ellipse(0, 5, 8, 7, 0, 0, 7); [[-10, -4], [-4, -10], [4, -10], [10, -4]].forEach(([u, v]) => { g.moveTo(u + 3.6, v); g.arc(u, v, 3.6, 0, 7); }); g.fill(); g.restore(); }
    const jv = recorta(await cargar(PEN + 'javi.jpg'), JAVI, 4), rq = recorta(await cargar(PEN + 'raquel.jpg'), RAQUEL, 4);
    pon(g, rq, 128, 888, 400, { sombra: .5 }); pon(g, jv, 318, 890, 420, { sombra: .5 });
    pon(g, await cargar(R + 'wwwroot/img/briska-pintora.png'), 1060, 884, 320, { sombra: .55, espejo: true });
    for (const [x, y, r, k] of [[930, 862, 15, 0], [968, 838, 9, 2], [905, 838, 7, 1], [1180, 860, 11, 3]]) { g.fillStyle = col[k]; g.beginPath(); g.ellipse(x, y, r * 1.6, r * .7, 0, 0, 7); g.fill(); }
    return c;
  },
  // ---------- 3. Fotos de familia con intrusa ----------
  async fotos() {
    const a = 320, b = 426, W = a * 3, H = b * 3, [c, g] = lienzo(W, H), cab = await cabeza(), pul = await cargar(BR + 'premios/bripulgosa.webp');
    const foto = async (n, q, dentro) => { const x = q % 3 * a, y = (q / 3 | 0) * b; g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.translate(x, y); g.scale(a / 480, a / 480); if (n) g.drawImage(await cargar(PEN + n + '.jpg'), 0, 0, 480, 640); await dentro(); g.restore(); };
    await foto('elsa', 0, () => pon(g, GURO, 402, 500, 168, { sombra: .4, giro: 8 }));
    await foto('marcos', 1, () => pon(g, cab, 112, 236, 134, { centro: true, giro: -16 }));
    await foto('naia', 2, async () => pon(g, await cargar(BR + 'presentadora.webp'), 408, 640, 270, { sombra: .5, espejo: true }));
    await foto('javi', 3, () => pon(g, RASCA, 376, 606, 235, { sombra: .45, filtro: 'brightness(1.25)' }));
    await foto(null, 4, () => {   // en el centro, la intrusa pegada a la cámara
      for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#ffd23f' : '#ff8c42'; g.beginPath(); g.moveTo(240, 330); g.arc(240, 330, 620, i * Math.PI / 12, (i + 1) * Math.PI / 12); g.fill(); }
      for (const [x, y, r, t] of [[60, 70, 30, -20], [420, 60, 34, 25], [52, 560, 34, 30], [430, 580, 38, -25], [240, 44, 28, 5], [150, 120, 20, 40], [335, 118, 22, -35]]) croqueta(g, x, y, r, t);
      pon(g, cab, 250, 420, 520, { centro: true, giro: -8 });
    });
    await foto('raquel', 5, async () => pon(g, await cargar(R + 'wwwroot/img/briska-pintora.png'), 392, 606, 235, { sombra: .45, espejo: true }));
    await foto('miranda', 6, () => { pon(g, BIRD, 392, 418, 135, { giro: 9 }); });
    await foto('aroa', 7, () => pon(g, cab, 140, 402, 178, { centro: true, giro: 6 }));
    await foto(null, 8, async () => { const i = await cargar(BR + 'puzzle/de-pie.webp'); g.drawImage(i, 0, 0, 346, 461, 0, 0, 480, 640); pon(g, pul, 400, 628, 190, { espejo: true, sombra: .3 }); });
    // marcos blancos de foto
    g.fillStyle = '#fffaf0'; for (let i = 0; i <= 3; i++) { g.fillRect(i * a - 6, 0, 12, H); g.fillRect(0, i * b - 6, W, 12); }
    return c;
  },
  // ---------- 4. La torre de Noeles ----------
  async torre() {
    const W = 900, H = 1200, [c, g] = lienzo(W, H), a = azar(11), f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0d1b4c'); f.addColorStop(.55, '#3b3f94'); f.addColorStop(.85, '#c06a9b'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    const l = g.createRadialGradient(700, 190, 60, 700, 190, 330); l.addColorStop(0, 'rgba(255,244,200,.75)'); l.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = l; g.fillRect(0, 0, W, 700);
    // viento a lo Van Gogh, para que el cielo no quede liso
    for (let i = 0; i < 260; i++) { const x = a() * W, y = a() * 720, t = Math.sin(x / 130 + y / 90) * .9 + Math.cos(y / 70) * .5, n = 26 + a() * 46; g.strokeStyle = `hsla(${215 + a() * 55},75%,${48 + a() * 28}%,.30)`; g.lineWidth = 3 + a() * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t) * n * .5, y + Math.sin(t) * n * .5 - 8, x + Math.cos(t) * n, y + Math.sin(t) * n); g.stroke(); }
    for (let i = 0; i < 150; i++) { const x = a() * W, y = a() * 760, r = 1 + a() * 3.4; g.fillStyle = ['#fff', '#ffe28a', '#bfe3ff'][i % 3]; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos(k * Math.PI / 4) * (k % 2 ? r * .45 : r * 1.9), y + Math.sin(k * Math.PI / 4) * (k % 2 ? r * .45 : r * 1.9)); g.fill(); }
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(700, 190, 112, 0, 7); g.fill(); for (const [x, y, r] of [[660, 160, 22], [735, 225, 28], [725, 140, 13], [672, 245, 15], [765, 175, 10]]) { g.fillStyle = 'rgba(214,180,110,.5)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const pino = (x, y, h, t) => { g.fillStyle = '#5a3417'; g.fillRect(x - h * .035, y - h * .12, h * .07, h * .12); for (let k = 0; k < 5; k++) { const yy = y - h * .1 - k * h * .17, w = h * (.33 - k * .055); g.fillStyle = `hsl(${150 + t * 12},${38 + t * 14}%,${17 + k * 3 + t * 5}%)`; g.beginPath(); g.moveTo(x, yy - h * .27); g.lineTo(x + w, yy); g.quadraticCurveTo(x, yy + h * .05, x - w, yy); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = h * .014; g.beginPath(); g.moveTo(x - w, yy); g.quadraticCurveTo(x, yy + h * .05, x + w, yy); g.stroke(); for (let j = -2; j <= 2; j++) { g.fillStyle = ['#ff5a5a', '#ffd23f', '#5ad1ff', '#8dff8a'][(j + k + 6) % 4]; g.beginPath(); g.arc(x + j * w * .36, yy - h * .035 + Math.abs(j) * -h * .004, h * .013 + 1, 0, 7); g.fill(); } } };
    for (let i = 0; i < 13; i++) pino(i * 76 - 5, 930 + (i % 3) * 18, 300 + a() * 190, a());
    g.fillStyle = '#eaf3ff'; g.beginPath(); g.moveTo(0, 930); g.bezierCurveTo(260, 860, 560, 985, W, 905); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? 'rgba(120,150,215,.22)' : 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(a() * W, 960 + a() * 240, 20 + a() * 60, 3 + a() * 6, 0, 0, 7); g.fill(); }
    pino(62, 1085, 470, .8); pino(845, 1075, 500, .3);
    // el botín
    const regalo = (x, y, w, h, col, laz) => { g.fillStyle = col; g.strokeStyle = '#2b1230'; g.lineWidth = 4; g.fillRect(x, y - h, w, h); g.strokeRect(x, y - h, w, h); for (let u = 10; u < w - 4; u += 16) for (let v = 10; v < h - 4; v += 16) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x + u, y - h + v, 3, 0, 7); g.fill(); } g.fillStyle = laz; g.fillRect(x + w * .42, y - h, w * .16, h); g.fillRect(x, y - h * .62, w, h * .17); g.beginPath(); g.ellipse(x + w * .36, y - h - 8, w * .17, 10, .5, 0, 7); g.ellipse(x + w * .64, y - h - 8, w * .17, 10, -.5, 0, 7); g.fill(); g.stroke(); };
    for (let i = 0; i < 230; i++) { g.fillStyle = `rgba(255,255,255,${.45 + a() * .5})`; g.beginPath(); g.arc(a() * W, a() * H, 1.2 + a() * 3.6, 0, 7); g.fill(); }   // la nieve, por detrás: en las caras parece sarampión
    // la torre: cada fila sobre los gorros de la de abajo
    const N = {}; for (const s of ['javi', 'raquel', 'marcos', 'naia', 'elsa', 'miranda', 'aroa']) N[s] = await cargar(PEN + `noel-${s}.webp`);
    for (const [s, x, y, h, t] of [['aroa', 482, 494, 290, 11], ['miranda', 438, 722, 300, -7], ['naia', 318, 946, 305, -5], ['elsa', 572, 946, 305, 6], ['raquel', 208, 1180, 318, -3], ['marcos', 688, 1180, 318, 4], ['javi', 448, 1186, 322, 0]]) pon(g, N[s], x, y, h, { giro: t, sombra: y > 1100 ? .5 : 0 });
    // la croqueta y quien se la lleva
    pon(g, BIRD, 262, 158, 140, { giro: -8 }); g.strokeStyle = '#fff2cf'; g.lineWidth = 3; g.beginPath(); g.moveTo(312, 104); g.quadraticCurveTo(385, 96, 432, 140); g.stroke(); croqueta(g, 446, 158, 40, -25);
    // y por delante de la luna, el tiro de Briskas de bolsillo
    g.strokeStyle = '#7a4a12'; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 236); g.quadraticCurveTo(700, 190, 850, 120); g.stroke();
    for (const [n, x, y] of [['glotona', 606, 250], ['modelo', 716, 208], ['trasto', 826, 160]]) pon(g, await cargar(BR + `bolsillo/${n}.webp`), x, y, 62, { giro: -16 });
    pon(g, GURO, 838, 1192, 190, { sombra: .4 }); regalo(8, 1186, 96, 80, '#e0403a', '#ffd23f'); regalo(74, 1196, 72, 52, '#2a8fdb', '#fff'); regalo(22, 1098, 66, 50, '#25a55f', '#ffb3d1');
    for (const [x, y, r, t] of [[322, 1186, 18, 10], [578, 1188, 19, -15], [770, 1186, 18, 20], [745, 1180, 15, -20]]) croqueta(g, x, y, r, t);
    return c;
  },
};
let RASCA, BIRD, GURO;
const monta = async n => { [RASCA, BIRD, GURO] = await Promise.all(['rasca.webp', 'briskabird.png', 'briskanguro.png'].map(f => cargar(BR + f))); return PUZZLES[n](); };
window.salida = async (q = .86) => (await monta(location.hash.slice(1))).toDataURL('image/webp', q);
(async () => { const n = location.hash.slice(1); if (PUZZLES[n]) { document.body.append(await monta(n)); window.listo = 1; } })().catch(e => { console.log('ERR ' + e.message); window.listo = 1; });
