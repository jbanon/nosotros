// «Atrapa el maquillaje»: los dibujos hechos por código (Briska maquilladora, lo que cae y las ayudas). Cuando lleguen los de Elsa
// y Miranda (wwwroot/img/maquillaje/*.png) se usan esos y esto solo queda de reserva. Nada de roundRect: hay móviles que no lo tienen.
(function (raiz) {
  const TAU = Math.PI * 2, BORDE = '#3b1027';
  const imgs = {};
  function carga(sprites, alCargar) {
    for (const [k, url] of Object.entries(sprites || {})) {
      const i = new Image(); i.onload = () => { imgs[k] = i; alCargar?.(); }; i.src = url;
    }
  }

  function caja(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  const pinta = (c, color, borde = true) => { c.fillStyle = color; c.fill(); if (borde) c.stroke(); };
  const bloque = (c, x, y, w, h, r, color) => { caja(c, x, y, w, h, r); pinta(c, color); };
  const bola = (c, x, y, r, color, borde = true) => { c.beginPath(); c.arc(x, y, r, 0, TAU); pinta(c, color, borde); };
  const ovalo = (c, x, y, rx, ry, color, giro = 0, borde = true) => { c.beginPath(); c.ellipse(x, y, rx, ry, giro, 0, TAU); pinta(c, color, borde); };
  const poli = (c, pts, color) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); pinta(c, color); };
  const linea = (c, color, ancho, fn) => { c.save(); c.strokeStyle = color; c.lineWidth = ancho; c.beginPath(); fn(); c.stroke(); c.restore(); };
  function estrella(c, x, y, r, color) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, d = i % 2 ? r * .32 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    c.closePath(); c.fillStyle = color; c.fill();
  }

  // Cada cosa se dibuja en una caja de -50..50.
  const COSAS = {
    pintalabios(c, oro) { bloque(c, -17, 4, 34, 40, 6, oro ? '#ffd23f' : '#3b2440'); bloque(c, -14, -10, 28, 16, 3, '#f4cf6a');
      poli(c, [[-11, -10], [-11, -30], [11, -44], [11, -10]], oro ? '#fff0a8' : '#e0245e'); linea(c, '#fff8', 4, () => { c.moveTo(-9, 12); c.lineTo(-9, 36); }); },
    polvos(c, oro) { ovalo(c, 0, -18, 36, 24, oro ? '#ffd23f' : '#c2417a'); ovalo(c, 0, -18, 27, 16, '#dff3ff'); ovalo(c, 0, 20, 40, 25, oro ? '#ffd23f' : '#c2417a'); ovalo(c, 0, 18, 30, 17, '#f2c9a5');
      linea(c, '#fff9', 4, () => { c.moveTo(-18, -22); c.lineTo(-6, -30); }); },
    brocha(c, oro) { c.save(); c.rotate(.6); bloque(c, -7, 2, 14, 46, 7, oro ? '#ffd23f' : '#7b3fa0'); bloque(c, -10, -12, 20, 16, 3, '#f4cf6a');
      c.beginPath(); c.moveTo(-10, -12); c.quadraticCurveTo(-26, -40, 0, -48); c.quadraticCurveTo(26, -40, 10, -12); c.closePath(); pinta(c, oro ? '#fff0a8' : '#e8a0b8');
      linea(c, BORDE, 1.5, () => { c.moveTo(-4, -16); c.lineTo(-7, -36); c.moveTo(4, -16); c.lineTo(7, -36); }); c.restore(); },
    mascara(c, oro) { c.save(); c.rotate(-.55); bloque(c, -11, 0, 22, 46, 8, oro ? '#ffd23f' : '#1f8a8a'); bloque(c, -9, -10, 18, 12, 3, '#f4cf6a');
      linea(c, BORDE, 6, () => { c.moveTo(0, -10); c.lineTo(0, -44); }); linea(c, BORDE, 3, () => { for (let y = -42; y < -12; y += 6) { c.moveTo(-10, y - 2); c.lineTo(10, y + 2); } }); c.restore(); },
    paleta(c, oro) { bloque(c, -44, -30, 88, 60, 10, oro ? '#ffd23f' : '#4a2545');
      [['#e0245e', -30, -15], ['#f08a3c', -10, -15], ['#f6c945', 10, -15], ['#7ac943', 30, -15], ['#35b5c9', -30, 5], ['#4a6fd4', -10, 5], ['#9b59b6', 10, 5], ['#f2a5c0', 30, 5]].forEach(([col, x, y]) => bloque(c, x - 8, y - 7, 16, 15, 4, col));
      linea(c, '#f4cf6a', 4, () => { c.moveTo(-28, 22); c.lineTo(28, 22); }); },
    perfume(c, oro) { c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(46, -6, 44, 46, 0, 46); c.bezierCurveTo(-44, 46, -46, -6, 0, -6); pinta(c, oro ? '#ffd23f' : '#b79cf0');
      bloque(c, -9, -20, 18, 16, 3, '#f4cf6a'); ovalo(c, 0, -30, 14, 11, oro ? '#fff0a8' : '#e0518c'); estrella(c, -14, 14, 11, '#fffc'); },
    zapato(c) { c.beginPath(); c.moveTo(-42, -18); c.quadraticCurveTo(-20, -26, -8, -10); c.quadraticCurveTo(12, 2, 34, 6); c.quadraticCurveTo(48, 12, 44, 24); c.lineTo(-42, 24); c.closePath(); pinta(c, '#8a5a3a');
      bloque(c, -44, 22, 90, 10, 4, '#e8dcc8'); linea(c, '#f4efe2', 3, () => { c.moveTo(-6, -6); c.lineTo(8, -12); c.moveTo(2, 2); c.lineTo(16, -5); }); ovalo(c, -28, -16, 13, 5, '#3b2414', -.1);
      linea(c, '#9aa45a', 3, () => { c.moveTo(-32, -28); c.quadraticCurveTo(-26, -36, -32, -44); c.moveTo(-20, -30); c.quadraticCurveTo(-14, -38, -20, -46); }); },
    brocoli(c) { bloque(c, -10, 2, 20, 42, 6, '#a9cf7a'); [[-22, -6, 18], [22, -6, 18], [0, -22, 22], [-12, 4, 14], [13, 4, 14]].forEach(([x, y, r]) => bola(c, x, y, r, '#3f8a3a'));
      bola(c, -8, -8, 4, '#fff'); bola(c, 8, -8, 4, '#fff'); bola(c, -7, -7, 1.8, BORDE, false); bola(c, 7, -7, 1.8, BORDE, false); linea(c, BORDE, 2.5, () => { c.moveTo(-9, 4); c.quadraticCurveTo(0, -3, 9, 4); }); },
    calcetin(c) { c.beginPath(); c.moveTo(-18, -44); c.lineTo(16, -44); c.lineTo(16, 6); c.quadraticCurveTo(44, 16, 40, 34); c.quadraticCurveTo(32, 48, 6, 40); c.quadraticCurveTo(-20, 28, -18, 4); c.closePath(); pinta(c, '#e9e4d8');
      bloque(c, -18, -44, 34, 11, 2, '#d2321e'); bloque(c, -18, -28, 34, 7, 1, '#2b6cb8'); ovalo(c, 30, 31, 9, 10, '#b9b09c', .5);
      linea(c, '#9aa45a', 3, () => { c.moveTo(28, -30); c.quadraticCurveTo(38, -38, 30, -46); c.moveTo(38, -14); c.quadraticCurveTo(48, -22, 40, -30); }); },
    llaves(c) { c.save(); c.lineWidth = 7; c.strokeStyle = '#9aa3ad'; c.beginPath(); c.arc(0, -24, 17, 0, TAU); c.stroke(); c.restore();
      [[-.45, '#cfd6dd'], [.15, '#e0b84a'], [.65, '#b8c0c8']].forEach(([a, col]) => { c.save(); c.translate(0, -10); c.rotate(a); bola(c, 0, 4, 9, col); poli(c, [[-4, 10], [4, 10], [4, 46], [-4, 46], [-4, 40], [-11, 40], [-11, 33], [-4, 33]], col); c.restore(); }); },
    taza(c) { c.save(); c.lineWidth = 9; c.strokeStyle = '#4a7fb5'; c.beginPath(); c.arc(26, 6, 15, -1.2, 1.4); c.stroke(); c.restore();
      bloque(c, -34, -16, 60, 56, 10, '#4a7fb5'); ovalo(c, -4, -16, 30, 9, '#6b3410'); bola(c, -4, 14, 9, '#f4cf6a');
      linea(c, '#d9c3a0', 3, () => { c.moveTo(-16, -30); c.quadraticCurveTo(-8, -38, -16, -46); c.moveTo(6, -30); c.quadraticCurveTo(14, -38, 6, -46); }); },
    espejo(c) { bloque(c, -7, 12, 14, 36, 7, '#d9a520'); ovalo(c, 0, -14, 30, 34, '#f4cf6a'); ovalo(c, 0, -14, 22, 26, '#cdeeff'); linea(c, '#fff', 5, () => { c.moveTo(-13, -16); c.quadraticCurveTo(-10, -32, 4, -35); }); estrella(c, 26, -38, 12, '#fff'); },
    secador(c) { bloque(c, -6, 0, 18, 42, 7, '#7b3fa0'); bola(c, 6, -12, 27, '#35b5c9'); bloque(c, -44, -24, 34, 24, 5, '#2a8fa0'); bola(c, 8, -12, 11, '#f4cf6a');
      linea(c, '#fff', 3, () => { c.moveTo(-48, -20); c.lineTo(-56, -23); c.moveTo(-48, -12); c.lineTo(-58, -12); c.moveTo(-48, -4); c.lineTo(-56, -1); }); },
    lazo(c) { poli(c, [[-4, 2], [-26, 42], [-14, 36], [-6, 46], [6, 4]], '#c2185b'); poli(c, [[4, 2], [26, 42], [14, 36], [6, 46], [-6, 4]], '#c2185b');
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-24, -40, -56, -24, -42, 2); c.bezierCurveTo(-36, 18, -16, 12, 0, 0); pinta(c, '#ff5d9e');
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(24, -40, 56, -24, 42, 2); c.bezierCurveTo(36, 18, 16, 12, 0, 0); pinta(c, '#ff5d9e'); bola(c, 0, 0, 11, '#e0518c'); },
    dorado(c) { bola(c, 0, 0, 40, '#ffd23f55', false); estrella(c, 0, 0, 46, '#ffd23f'); estrella(c, 0, 0, 24, '#fff6c4'); },
  };

  /** Una cosa centrada en (x, y) con `t` de lado. `halo`: color del resplandor. */
  function cosa(c, id, x, y, t, { giro = 0, halo = '', oro = false } = {}) {
    c.save(); c.translate(x, y); c.rotate(giro);
    if (halo) { const g = c.createRadialGradient(0, 0, t * .15, 0, 0, t * .72); g.addColorStop(0, halo + 'cc'); g.addColorStop(1, halo + '00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, t * .72, 0, TAU); c.fill(); }
    if (imgs[id]) c.drawImage(imgs[id], -t / 2, -t / 2, t, t);
    else if (COSAS[id]) { c.scale(t / 100, t / 100); c.strokeStyle = BORDE; c.lineWidth = 3.5; c.lineJoin = c.lineCap = 'round'; COSAS[id](c, oro); }
    c.restore();
  }

  /**
   * Briska maquilladora, con los pies en (x, y); mide unos 130×150 × k. `maq`: 0..5, cuánto va maquillada (colorete, labios,
   * sombra, pestañas, tiara). `animo`: normal | contenta | triste | asco | mareo.
   */
  function briska(c, x, y, k, { animo = 'normal', maq = 0, t = 0, salto = 0, inclina = 0, calcetin = false, mancha = false } = {}) {
    const sprite = imgs['briska_' + (animo === 'contenta' ? 'contenta' : animo === 'normal' ? 'normal' : 'triste')] || imgs.briska_normal;
    c.save(); c.translate(x, y - salto); c.scale(k, k); c.rotate(inclina);
    if (sprite) { c.drawImage(sprite, -75, -150, 150, 150); extras(c, calcetin, mancha); c.restore(); return; }
    c.strokeStyle = '#000'; c.lineWidth = 2.5; c.lineJoin = c.lineCap = 'round';
    // cola, que se menea más cuando está contenta
    const meneo = Math.sin(t * (animo === 'contenta' ? 18 : 5)) * (animo === 'triste' ? .1 : .45);
    c.save(); c.translate(34, -30); c.rotate((animo === 'triste' ? 1.3 : -.2) + meneo); ovalo(c, 22, -4, 27, 8, '#232026', -.35); c.restore();
    // cuerpo y patas
    ovalo(c, 0, -38, 40, 36, '#2b272e'); ovalo(c, -22, -6, 16, 9, '#232026'); ovalo(c, 22, -6, 16, 9, '#232026');
    // delantal rosa y dorado
    c.strokeStyle = '#8a1f4e';
    c.beginPath(); c.moveTo(-20, -68); c.lineTo(20, -68); c.lineTo(30, -16); c.quadraticCurveTo(0, -4, -30, -16); c.closePath(); pinta(c, '#ef6fa6');
    linea(c, '#f4cf6a', 4, () => { c.moveTo(-28, -18); c.quadraticCurveTo(0, -7, 28, -18); });
    // cinturón con brochas
    bloque(c, -30, -40, 60, 9, 3, '#d9a520');
    [[-17, '#e8a0b8'], [-6, '#8fd0ff'], [17, '#c9a0f0']].forEach(([bx, col]) => { bloque(c, bx - 2.5, -40, 5, 16, 2, '#fff4d8'); ovalo(c, bx, -20, 4.5, 6, col); });
    c.strokeStyle = '#000';
    // manos
    ovalo(c, -36, -44, 10, 13, '#2b272e', .5); ovalo(c, 36, -44, 10, 13, '#2b272e', -.5);
    // cabeza
    c.save(); c.translate(0, -100); c.rotate(animo === 'triste' ? .08 : animo === 'contenta' ? Math.sin(t * 9) * .05 : Math.sin(t * 2) * .02);
    const cae = animo === 'triste' ? 6 : 0;
    ovalo(c, -36, 2 + cae, 14, 27, '#1b181e', .35); ovalo(c, 36, 2 + cae, 14, 27, '#1b181e', -.35);
    ovalo(c, 0, -2, 37, 37, '#2b272e'); ovalo(c, 0, 17, 24, 18, '#3a353e');
    if (maq >= 1) { c.globalAlpha = .75; ovalo(c, -25, 8, 8, 5.5, '#ff6f91', 0, false); ovalo(c, 25, 8, 8, 5.5, '#ff6f91', 0, false); c.globalAlpha = 1; }
    if (maq >= 3 && animo !== 'mareo') { c.globalAlpha = .9; ovalo(c, -13, -12, 11, 8, '#9b6bd8', -.2, false); ovalo(c, 13, -12, 11, 8, '#9b6bd8', .2, false); ovalo(c, -13, -9, 10, 6, '#2b272e', 0, false); ovalo(c, 13, -9, 10, 6, '#2b272e', 0, false); c.globalAlpha = 1; }
    // ojos
    if (animo === 'contenta') linea(c, '#fff', 3.5, () => { c.arc(-13, -4, 6.5, Math.PI * 1.1, Math.PI * 1.9); c.moveTo(19.5, -6); c.arc(13, -4, 6.5, Math.PI * 1.1, Math.PI * 1.9); });
    else if (animo === 'mareo') linea(c, '#fff', 3, () => { for (const ex of [-13, 13]) { c.moveTo(ex - 5, -10); c.lineTo(ex + 5, 0); c.moveTo(ex + 5, -10); c.lineTo(ex - 5, 0); } });
    else if (animo === 'asco') linea(c, '#fff', 3.5, () => { c.moveTo(-19, -9); c.lineTo(-7, -4); c.moveTo(19, -9); c.lineTo(7, -4); });
    else for (const ex of [-13, 13]) { bola(c, ex, -5, 7, '#fff', false); bola(c, ex, -4, 4.6, '#5a3416', false); bola(c, ex + 1.5, -6, 1.7, '#fff', false); }
    if (animo === 'triste') linea(c, '#000', 3, () => { c.moveTo(-21, -15); c.lineTo(-7, -20); c.moveTo(21, -15); c.lineTo(7, -20); });
    if (maq >= 4) linea(c, '#000', 2.5, () => { for (const s of [-1, 1]) { c.moveTo(s * 19, -9); c.lineTo(s * 25, -15); c.moveTo(s * 16, -12); c.lineTo(s * 19, -19); } });
    ovalo(c, 0, 9, 10, 7, '#0b0a0d');
    // boca
    const labios = maq >= 2 ? '#ff3d7f' : '#000';
    if (animo === 'contenta') { c.beginPath(); c.moveTo(-10, 21); c.quadraticCurveTo(0, 25, 10, 21); c.quadraticCurveTo(9, 37, 0, 37); c.quadraticCurveTo(-9, 37, -10, 21); c.closePath(); pinta(c, '#e86a7a'); linea(c, labios, 3, () => { c.moveTo(-11, 21); c.quadraticCurveTo(0, 26, 11, 21); }); }
    else if (animo === 'asco') { ovalo(c, 6, 30, 7, 10, '#9fbf5a', -.3); linea(c, labios, 3.5, () => { c.moveTo(-12, 24); c.quadraticCurveTo(-4, 19, 2, 25); c.quadraticCurveTo(8, 29, 13, 22); }); }
    else if (animo === 'triste') linea(c, labios, 3.5, () => { c.moveTo(-10, 27); c.quadraticCurveTo(0, 19, 10, 27); });
    else linea(c, labios, maq >= 2 ? 5 : 3, () => { c.moveTo(-11, 22); c.quadraticCurveTo(-5, 29, 0, 23); c.quadraticCurveTo(5, 29, 11, 22); });
    // brocha en la oreja
    c.save(); c.translate(31, -27); c.rotate(.75); bloque(c, -3, -8, 6, 30, 3, '#f4cf6a'); ovalo(c, 0, -15, 7, 11, '#ff8fb8'); c.restore();
    if (maq >= 5) { c.strokeStyle = '#8a5a00'; poli(c, [[-20, -32], [-22, -52], [-10, -42], [0, -58], [10, -42], [22, -52], [20, -32]], '#ffd23f'); bola(c, 0, -42, 4, '#ff5d9e'); estrella(c, -30, -46, 8 + Math.sin(t * 6) * 3, '#fff'); estrella(c, 30, -52, 7 + Math.cos(t * 5) * 3, '#fff6c4'); }
    c.restore();
    extras(c, calcetin, mancha);
    c.restore();
  }
  function extras(c, calcetin, mancha) {
    if (mancha) { c.save(); c.globalAlpha = .92; c.strokeStyle = '#4a2408'; c.lineWidth = 1.5; [[8, -52, 13], [-4, -44, 7], [19, -40, 6], [12, -28, 5]].forEach(([x, y, r]) => bola(c, x, y, r, '#8a4a16', false)); c.restore(); }
    if (calcetin) cosa(c, 'calcetin', -44, -112, 48, { giro: .5 });
  }

  raiz.MaquillajeArte = { carga, cosa, briska, estrella, caja };
})(window);
