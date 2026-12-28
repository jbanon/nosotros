// El dibujo de «Alfombra voladora» (canvas, en las unidades del motor: 360 × 600). Todo dibujo propio; Briska es la de casa.
(function (raiz) {
  const M = raiz.AlfombraMotor, AJ = M.AJ, W = AJ.W, H = AJ.H;
  const TAU = Math.PI * 2;
  const briska = new Image(); briska.src = '/img/briska/briskabird.png';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  /** Una fila de dunas que se repite cada `largo`, desplazada `x`. */
  function dunas(c, x, base, alto, largo, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    const d = ((x % largo) + largo) % largo;
    for (let i = -1; i * largo - d < W + largo; i++) {
      const x0 = i * largo - d;
      c.lineTo(x0, base); c.quadraticCurveTo(x0 + largo * .3, base - alto * 1.6, x0 + largo * .55, base - alto * .5); c.quadraticCurveTo(x0 + largo * .8, base + alto * .2, x0 + largo, base);
    }
    c.lineTo(W, H); c.fill();
  }
  function palmera(c, x, y, k, col) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 4 * k;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 7 * k, y - 24 * k, x + 2 * k, y - 48 * k); c.stroke();
    c.lineWidth = 3 * k;
    for (const [dx, dy] of [[-22, 6], [-18, -8], [0, -15], [19, -7], [23, 8]]) { c.beginPath(); c.moveTo(x + 2 * k, y - 48 * k); c.quadraticCurveTo(x + (2 + dx * .6) * k, y - (58 - dy * .3) * k, x + (2 + dx) * k, y - (48 - dy) * k); c.stroke(); }
  }

  function fondo(c, x, t) {
    const noche = oscuro();
    const g = c.createLinearGradient(0, 0, 0, AJ.SUELO);
    if (noche) { g.addColorStop(0, '#0d1033'); g.addColorStop(.65, '#2d2257'); g.addColorStop(1, '#6b3a68'); }
    else { g.addColorStop(0, '#6a4a9c'); g.addColorStop(.55, '#e8736a'); g.addColorStop(1, '#ffd08a'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (noche) {
      for (let i = 0; i < 46; i++) { const sx = (i * 97 + 13 - x * .02) % W, sy = (i * 53) % 330; c.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .8 + i)); circ(c, (sx + W) % W, sy + 8, i % 7 ? 1 : 1.8, '#fff'); }
      c.globalAlpha = 1;
      circ(c, 292, 84, 24, '#fdf1c4'); circ(c, 282, 77, 22, '#171543');
    } else { circ(c, 262, 372, 66, 'rgba(255, 224, 150, .35)'); circ(c, 262, 372, 46, '#ffe6a6'); }
    // una ciudad de cúpulas y torres, muy al fondo
    c.fillStyle = noche ? 'rgba(20, 16, 52, .75)' : 'rgba(122, 56, 112, .45)';
    const largo = 520, d = (x * .08) % largo;
    for (let v = -d; v < W; v += largo) {
      for (const [px, an, al] of [[30, 46, 46], [86, 30, 70], [128, 62, 40], [300, 40, 54], [350, 26, 36]]) { c.fillRect(v + px, 470 - al, an, al + 40); c.beginPath(); c.arc(v + px + an / 2, 470 - al, an / 2, Math.PI, 0); c.fill(); c.fillRect(v + px + an / 2 - 1, 470 - al - an / 2 - 8, 2, 8); }
      for (const [px, al] of [[72, 118], [206, 96], [404, 130]]) { c.fillRect(v + px, 480 - al, 8, al); c.beginPath(); c.moveTo(v + px - 3, 480 - al); c.lineTo(v + px + 4, 480 - al - 18); c.lineTo(v + px + 11, 480 - al); c.fill(); }
    }
    dunas(c, x * .22, 500, 34, 300, noche ? '#3b2a55' : '#d9895a');
    dunas(c, x * .5, 540, 24, 230, noche ? '#4d3558' : '#e6a25e');
    for (let v = -((x * .5) % 430); v < W + 60; v += 430) { palmera(c, v + 150, 534, 1, noche ? '#241b3d' : '#7c4a3c'); palmera(c, v + 182, 540, .7, noche ? '#241b3d' : '#7c4a3c'); }
  }
  function arena(c, x) {
    const noche = oscuro();
    dunas(c, x, AJ.SUELO + 10, 8, 120, noche ? '#6d4a58' : '#f0bd6c');
    c.fillStyle = noche ? '#4f3448' : '#d99b52';
    for (let v = -(x % 46); v < W; v += 46) { c.fillRect(v, 578, 14, 2.5); c.fillRect(v + 23, 590, 10, 2.5); }
  }

  /** Una torre de adobe con almenas, ventanas en arco y, arriba, su cupulita. */
  function torre(c, x, y, an) {
    const x0 = x - an / 2, noche = oscuro();
    c.fillStyle = noche ? '#8d5f52' : '#c9804a'; c.fillRect(x0, y + 12, an, H - y);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x0 + an * .68, y + 12, an * .32, H - y);
    c.fillStyle = noche ? '#a5715c' : '#e09a5c'; c.fillRect(x0 - 4, y + 6, an + 8, 12);
    for (let i = 0; i < 4; i++) c.fillRect(x0 - 4 + i * (an + 8 - 9) / 3, y, 9, 8);
    c.fillStyle = noche ? '#ffd57a' : '#5b2a3e';
    for (let v = y + 34; v < AJ.SUELO - 10; v += 52) { c.beginPath(); c.moveTo(x - 7, v + 18); c.lineTo(x - 7, v + 6); c.quadraticCurveTo(x - 7, v - 2, x, v - 5); c.quadraticCurveTo(x + 7, v - 2, x + 7, v + 6); c.lineTo(x + 7, v + 18); c.fill(); }
    c.strokeStyle = '#2a1420'; c.lineWidth = 1.5; c.strokeRect(x0 - 4, y + 6, an + 8, 12);
  }
  /** Una ristra de faroles que cuelga del cielo hasta `y`: la cuerda, y abajo el farol grande. */
  function farol(c, x, y, an, t) {
    c.strokeStyle = '#2a1420'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, -4); c.lineTo(x, y - 56); c.stroke();
    const cuerpo = (cy, k, col) => {
      c.fillStyle = col; c.strokeStyle = '#2a1420'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 8 * k, cy - 20 * k); c.lineTo(x + 8 * k, cy - 20 * k); c.lineTo(x + 19 * k, cy - 2 * k); c.lineTo(x + 11 * k, cy + 18 * k); c.lineTo(x - 11 * k, cy + 18 * k); c.lineTo(x - 19 * k, cy - 2 * k); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x, cy - 20 * k); c.lineTo(x, cy + 18 * k); c.moveTo(x - 19 * k, cy - 2 * k); c.lineTo(x + 19 * k, cy - 2 * k); c.stroke();
      c.fillStyle = '#e0a21a'; c.fillRect(x - 9 * k, cy - 25 * k, 18 * k, 6 * k); c.fillRect(x - 7 * k, cy + 18 * k, 14 * k, 5 * k);
    };
    const cols = ['#2c9c92', '#c2417a', '#e0792a'];
    for (let cy = y - 92, i = 0; cy > -20; cy -= 62, i++) cuerpo(cy, .72, cols[(i + 1) % 3]);
    const brilla = c.createRadialGradient(x, y - 30, 4, x, y - 30, 44);
    brilla.addColorStop(0, `rgba(255, 214, 120, ${.45 + .1 * Math.sin(t * 5 + x)})`); brilla.addColorStop(1, 'rgba(255, 214, 120, 0)');
    c.fillStyle = brilla; c.fillRect(x - 46, y - 76, 92, 90);
    cuerpo(y - 26, an / 38, '#f2b134');
  }
  function halcon(c, x, y, t) {
    const a = Math.sin(t * 9) * 12;
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.strokeStyle = '#2a1420'; c.lineWidth = 2;
    const ala = (s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-4, -2); c.quadraticCurveTo(s * 6, -14 - a, s * 26, -10 - a * 1.4); c.quadraticCurveTo(s * 14, -2 - a * .3, 8, 3); c.closePath(); c.fill(); c.stroke(); };
    ala(1, '#6e4128');
    c.fillStyle = '#8b5330'; c.beginPath(); c.ellipse(0, 2, 18, 10, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#f2d9b0'; c.beginPath(); c.ellipse(-3, 6, 10, 5, 0, 0, TAU); c.fill();
    circ(c, -16, -3, 8, '#8b5330'); c.beginPath(); c.arc(-16, -3, 8, 0, TAU); c.stroke();
    c.fillStyle = '#f2b134'; c.beginPath(); c.moveTo(-22, -5); c.quadraticCurveTo(-32, -3, -28, 4); c.lineTo(-22, 0); c.closePath(); c.fill(); c.stroke();
    circ(c, -17, -5, 2, '#140a10');
    c.fillStyle = '#6e4128'; c.beginPath(); c.moveTo(15, 0); c.lineTo(30, -4); c.lineTo(28, 8); c.closePath(); c.fill(); c.stroke();
    ala(-.2, '#a5683c');
    c.restore();
  }
  function datil(c, x, y, t) {
    c.save(); c.translate(x, y + Math.sin(t * 3 + x * .05) * 2); c.rotate(.5);
    c.fillStyle = '#8a4418'; c.strokeStyle = '#fff0c8'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 6, 9.5, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#d98b3a'; c.beginPath(); c.ellipse(-2, -3, 1.6, 3.4, 0, 0, TAU); c.fill();
    c.restore();
  }
  function lampara(c, x, y, k = 1) {
    c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#f2c230'; c.strokeStyle = '#6b3a10'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-17, -5); c.quadraticCurveTo(-8, 0, -6, -4); c.quadraticCurveTo(6, -11, 13, -3); c.quadraticCurveTo(10, 8, 0, 8); c.quadraticCurveTo(-9, 8, -11, 1); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(14, 0, 5, -1.4, 1.6); c.stroke();
    c.fillRect(-4, 8, 9, 4); c.strokeRect(-4, 8, 9, 4);
    circ(c, 2, -10, 2.5, '#f2c230');
    c.restore();
  }

  /** Briska sobre la alfombra, centrada en (x, y). `v`: velocidad vertical, para inclinarla. */
  function alfombra(c, x, y, v, t, op = {}) {
    c.save(); c.translate(x, y); c.rotate(Math.max(-.22, Math.min(.22, v / 900)));
    if (op.genio) { c.globalAlpha = .35 + .15 * Math.sin(t * 8); c.strokeStyle = '#ffe27a'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -6, 40, 32, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    // Briska, sentada en el centro
    if (briska.complete && briska.naturalWidth) { const w = 46, h = w * briska.naturalHeight / briska.naturalWidth; c.drawImage(briska, -w / 2 + 4, 4 - h + Math.sin(t * 6) * 1.2, w, h); }
    // la alfombra ondea por delante de sus patas
    const onda = i => Math.sin(t * 7 - i * .9) * (1 + i * .35);
    c.lineJoin = 'round';
    const borde = off => { c.beginPath(); for (let i = 0; i <= 8; i++) { const px = 34 - i * 8.5, py = 4 + onda(i) + off; i ? c.lineTo(px, py) : c.moveTo(px, py); } };
    c.lineCap = 'round';
    borde(3); c.strokeStyle = '#2a1420'; c.lineWidth = 13; c.stroke();
    borde(3); c.strokeStyle = '#b3263c'; c.lineWidth = 9.5; c.stroke();
    borde(3); c.strokeStyle = '#f2c230'; c.lineWidth = 2; c.setLineDash([4, 6]); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#f2c230'; c.lineWidth = 1.6;
    for (const [px, i, s] of [[35, 0, 1], [-34, 8, -1]]) for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(px, 7 + onda(i) + k * 3); c.lineTo(px + s * 8, 7 + onda(i) + k * 4.5); c.stroke(); }
    c.restore();
  }

  raiz.AlfombraPinta = { W, H, fondo, arena, torre, farol, halcon, datil, lampara, alfombra };
})(window);
