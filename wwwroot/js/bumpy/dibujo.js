// Briskabola: el dibujo. Todo a mano, píxel a píxel, en un lienzo pequeño que luego se amplía sin suavizar.
// Bumpy.crearDibujo(m) → { mundo (lienzo del nivel entero), pintar(g, camX, camY, opciones), suceso(ev), avanzar(dt) }
((raiz) => {
  'use strict';
  const B = raiz.Bumpy, { W, H, R, GROSOR, SUELOS, COSAS, cx, sup } = B;

  // ---------- Objetos (una letra, un color) ----------
  const P = { k: '#1d1626', b: '#fff6e3', c: '#e9d6b4', r: '#e2465c', R: '#a72843', y: '#ffd24a', o: '#e8912f', O: '#a95a1c', g: '#5fc46a', G: '#2f8747', a: '#59c8f2', A: '#2a7fc0', s: '#d98b57', S: '#9d5330', p: '#ff9db0', m: '#9aa3b8', M: '#5d667c', v: '#a77bea', w: '#ffffff' };
  const S = {
    hueso: ['.bb.......bb.', 'bbbb.....bbbb', 'bbbbbbbbbbbbb', '.bbbbbbbbbbc.', 'bbccccccccbbb', 'bbcc.....bbcc', '.cc.......cc.'],
    calcetin: ['..wwwww...', '..rrrrr...', '..wwwww...', '..rrrrr...', '..rrrrr...', '..rrrrrr..', '.rrrrrrrr.', 'yyrrrrrrrr', 'yyrrrrrryy', '.yyrrrryy.', '...RRRR...'],
    galletita: ['...oooo...', '.oosooooo.', '.ooooSooo.', 'oSoooooooo', 'ooooooSooo', 'oooSoooooo', 'ooooooooSo', '.ooSooooo.', '.OoooooOO.', '...OOOO...'],
    pelota: ['...gggg...', '.gggggwwg.', '.ggggwwgg.', 'ggggwwgggg', 'gggwwggggw', 'ggwwggggww', 'gwwggggwwg', '.wggggwwG.', '.GgggwwGG.', '...GGGG...'],
    zapatilla: ['.vvv..........', 'vvvvv.........', 'vpppvv........', 'vppppvvvvv....', 'vvppppvvvvvv..', 'vvvvvvvvvvvvvv', 'vvvvvvvvvvvvvv', 'wwwwwwwwwwwwww'],
    salchicha: ['..........ss..', '........sssss.', '......sspsss..', '....ssppsss...', '..ssppsssS....', '.sspssssS.....', 'sssssSSS......', '.sSSS.........'],
    llave: ['.yyy..........', 'yy.yy.........', 'y...yyyyyyyyyy', 'yy.yyooooyoyoy', '.yyy.....y.y.y', '..o...........'],
    martillo: ['.mmmm.......', 'mmmmmm......', 'mmmmmssssss.', 'MMMMMSSSSSSs', 'MMMMMM......', '.MMMM.......'],
    gota: ['...a...', '...a...', '..aaa..', '..aaa..', '.awaaa.', 'awaaaaa', 'aaaaaaa', 'aaaaaAA', '.aaaAA.', '..AAA..'],
    vida: ['.rr...rr.', 'rrrr.rrrr', 'rwrrrrrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrR.', '..rrrRR..', '...rRR...', '....R....'],
  };
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** Sprite con contorno oscuro, ya pintado en su lienzo. */
  const cocido = {};
  function sprite(id) {
    if (cocido[id]) return cocido[id];
    const f = S[id], w = Math.max(...f.map(l => l.length)), c = lienzo(w + 2, f.length + 2), g = c.getContext('2d'), hay = (x, y) => f[y]?.[x] && f[y][x] !== '.';
    g.fillStyle = P.k;
    for (let y = -1; y <= f.length; y++) for (let x = -1; x <= w; x++) if (!hay(x, y) && (hay(x + 1, y) || hay(x - 1, y) || hay(x, y + 1) || hay(x, y - 1))) g.fillRect(x + 1, y + 1, 1, 1);
    f.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = P[ch]; g.fillRect(x + 1, y + 1, 1, 1); } }));
    return cocido[id] = c;
  }
  const caja = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  // ---------- Suelos ----------
  /** Tabla de w píxeles centrada en x: contorno, brillo y sombra. dy(i) dobla cada columna (rampas y rebotes). */
  function tabla(g, x, y, w, [claro, medio, oscuro], dy = () => 0) {
    const x0 = Math.round(x - w / 2);
    for (let i = 0; i < w; i++) {
      const o = Math.round(dy(i, w)), punta = i === 0 || i === w - 1, X = x0 + i, Y = Math.round(y) + o;
      if (punta) { caja(g, P.k, X, Y + 1, 1, 5); continue; }
      caja(g, P.k, X, Y, 1, 7); caja(g, claro, X, Y + 1, 1, 1); caja(g, medio, X, Y + 2, 1, 2); caja(g, oscuro, X, Y + 4, 1, 2);
    }
  }
  const GALLETA = ['#ffe38a', '#e9a93a', '#a86418'], MADERA = ['#f0b878', '#c98345', '#8d5227'], HIELO = ['#ffffff', '#a9e6fa', '#5fb0dc'], HORNO = ['#ffd98a', '#e0a04a', '#a96a24'], ROSA = ['#ffd0dc', '#ff86a5', '#c94a72'], CINTA = ['#8b93a8', '#4b5268', '#2c3144'], METAL = ['#dfe5f2', '#9aa3b8', '#5d667c'];
  const ANCHO = 34;
  const dobla = f => (i, w) => f * 4 * (i / w) * (1 - i / w) * 4;

  function suelo(g, s, c, f, t, hundido) {
    const x = cx(c), y = sup(f), d = dobla(hundido);
    switch (SUELOS[s].id) {
      case 'tabla': tabla(g, x, y, ANCHO, MADERA, d); caja(g, MADERA[2], x - 9, y + 3 + d(8, 34), 4, 1); caja(g, MADERA[2], x + 4, y + 2 + d(24, 34), 5, 1); break;
      case 'galleta': {
        // Javier (2026-12-25): que no se confunda con la tabla. Galleta gorda, dorada y con bordes redondos, pepitas de chocolate,
        // grietas según los botes que ya ha aguantado y, encima, tantos puntitos blancos como botes le quedan.
        const v = SUELOS[s].vidas, w = [0, 16, 26, ANCHO][v], x0 = Math.round(x - w / 2), Y0 = Math.round(y);
        for (let i = 0; i < w; i++) {
          const o = Math.round(d(i, w)), r = i < 2 || i > w - 3 ? 2 : i < 4 || i > w - 5 ? 1 : 0, X = x0 + i, Y = Y0 + o + r;
          caja(g, P.k, X, Y - 1, 1, 10 - r * 2); if (i === 0 || i === w - 1) continue;
          caja(g, GALLETA[0], X, Y, 1, 2); caja(g, GALLETA[1], X, Y + 2, 1, 4 - r * 2); caja(g, GALLETA[2], X, Y + 6 - r * 2, 1, 2);
        }
        for (let i = 0; i < Math.round(w / 6); i++) { const X = x0 + 3 + i * (w - 7) / Math.max(1, Math.round(w / 6) - 1); caja(g, '#4a2412', X, Y0 + (i % 2 ? 2 : 4) + d(X - x0, w), 2, 2); }
        for (let k = 0; k < 3 - v; k++) { const X = x0 + Math.round(w * (k ? .7 : .35)); caja(g, P.k, X, Y0 + d(X - x0, w), 1, 3); caja(g, P.k, X + 1, Y0 + 3 + d(X - x0, w), 1, 3); }
        for (let i = 0; i < v; i++) caja(g, P.b, x - (v - 1) * 2.5 + i * 5 - 1, Y0 - 5 + d(w / 2, w), 2, 2);
        break;
      }
      case 'rampa': { const e = SUELOS[s].echa; tabla(g, x, y, ANCHO, MADERA, i => e * (i - ANCHO / 2) * .3); for (let i = -1; i <= 1; i++) caja(g, MADERA[0], x + i * 9, y + 3 + e * i * 9 * .3, 3, 1); break; }
      case 'fuego': {
        for (let i = 0; i < 7; i++) {
          const a = 7 + 5 * Math.sin(t * 9 + i * 2.1 + c) + (i % 2 ? 3 : 0), X = x - 15 + i * 4.4;
          caja(g, P.r, X, y - a, 4, a + 1); caja(g, P.o, X + 1, y - a * .7, 3, a * .7); caja(g, P.y, X + 1, y - a * .4, 2, a * .4);
        }
        tabla(g, x, y, ANCHO, ['#8a4a3a', '#5a2a28', '#36181c']); break;
      }
      case 'pinchos': for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const a = k < 3 ? k : 4 - k, X = x - 16 + i * 8 - a - 1; caja(g, P.k, X + 0, y - 1 + k * 2, a * 2 + 3, 2); caja(g, k < 2 ? P.w : P.m, X + 1, y - 1 + k * 2, a * 2 + 1, 2); } break;
      case 'pegajosa': tabla(g, x, y, ANCHO, ROSA, d); for (const [i, l] of [[-11, 4], [-3, 7], [5, 3], [12, 6]]) { const L = l + Math.round(Math.sin(t * 2 + i)); caja(g, P.k, x + i - 1, y + 6, 4, L + 1); caja(g, ROSA[1], x + i, y + 5, 2, L + 1); } break;
      case 'cojin': { const h = Math.round(hundido * 5); caja(g, P.k, x - 16, y + h, 32, 9 - h); caja(g, P.k, x - 15, y - 1 + h, 30, 11 - h); caja(g, P.r, x - 15, y + h, 30, 8 - h); caja(g, '#ff8296', x - 13, y + h, 20, 2); caja(g, P.R, x - 15, y + 6, 30, 2); caja(g, P.y, x - 1, y + 3 + h / 2, 3, 2); caja(g, P.y, x - 17, y + 2 + h, 2, 3); caja(g, P.y, x + 15, y + 2 + h, 2, 3); break; }
      case 'cinta': {
        const e = SUELOS[s].empuja; tabla(g, x, y, ANCHO, CINTA, d);
        for (let i = 0; i < 4; i++) { const X = x - 14 + (((i * 8 + e * t * 22) % 32) + 32) % 32 - 1; if (X < x + 13) for (let k = 0; k < 3; k++) caja(g, P.y, X + (e > 0 ? k : 2 - k), y + 2 + k * .8, 1, 1), caja(g, P.y, X + (e > 0 ? k : 2 - k), y + 5 - k * .8, 1, 1); }
        break;
      }
      case 'hielo': tabla(g, x, y, ANCHO, HIELO, d); caja(g, P.w, x - 11, y + 2, 6, 1); caja(g, P.w, x + 3, y + 3, 3, 1); caja(g, HIELO[1], x - 8, y + 7, 2, 4); caja(g, HIELO[1], x + 7, y + 7, 2, 3); break;
      case 'gatera': {
        const col = { a: P.A, b: P.G, c: P.v }[s], ab = Math.max(0, hundido) * 8;
        caja(g, P.k, x - 13, y - 25, 26, 25); caja(g, col, x - 12, y - 24, 24, 24); caja(g, '#120d1c', x - 9, y - 21, 18, 21);
        caja(g, col, x - 8, y - 20, 16, 15 - ab); caja(g, 'rgba(255,255,255,.35)', x - 7, y - 19, 14, 2); caja(g, P.y, x - 1, y - 12, 2, 2);
        tabla(g, x, y, ANCHO, METAL); break;
      }
    }
  }
  function ladrillos(g, c, f, roto) {
    const x = c * W, y = f * H - GROSOR; caja(g, P.k, x, y, W, H + GROSOR); 
    for (let k = 0; k < 7; k++) for (let i = -1; i < 3; i++) {
      const X = x + 1 + i * 14 + (k % 2 ? 7 : 0), a = Math.max(X, x + 1), b = Math.min(X + 13, x + W - 1); if (b <= a) continue;
      caja(g, k % 3 === i + 1 ? '#c9573f' : '#b4472f', a, y + 1 + k * 8, b - a, 7); caja(g, '#e07a5c', a, y + 1 + k * 8, b - a, 1);
    }
    if (roto) { g.fillStyle = P.k; [[18, 55], [19, 51], [17, 47], [20, 43], [22, 39], [19, 35], [16, 31], [18, 27], [23, 36], [26, 33], [12, 45], [9, 42], [21, 22]].forEach(([a, b]) => g.fillRect(x + a, y + b - 4, 3, 5)); }
  }
  const BARRA = { 1: ['#ff8a9a', P.r, P.R], 2: ['#ffe9a0', P.y, P.o], 3: ['#a8efb0', P.g, P.G], X: ['#dfe5f2', P.m, P.M] };
  function barra(g, b, c, f, t, golpe) {
    const x = (c + 1) * W + Math.round(golpe * 2 * Math.sin(t * 60)), y = f * H + 1, h = H - GROSOR - 3, [cl, me, os] = BARRA[b];
    caja(g, P.k, x - 4, y, 8, h); caja(g, me, x - 3, y + 1, 6, h - 2); caja(g, cl, x - 2, y + 1, 1, h - 2); caja(g, os, x + 2, y + 1, 1, h - 2);
    if (b === 'X') for (let k = 3; k < h - 6; k += 7) for (let i = 0; i < 6; i++) caja(g, P.k, x - 3 + i, y + k + 5 - i, 1, 2);
    else for (let k = 0; k < +b; k++) { const Y = y + h / 2 - 1 + (k - (b - 1) / 2) * 9; caja(g, P.k, x - 2, Y - 2, 4, 3); caja(g, P.k, x - 1, Y + 1, 2, 3); }
  }
  function puerta(g, c, f, abierta, t) {
    const x = cx(c), y = sup(f), pulso = abierta ? Math.round(Math.sin(t * 6)) : 0;
    g.save(); if (!abierta) g.globalAlpha = .5;
    if (abierta) { g.globalAlpha = .22 + .1 * Math.sin(t * 5); caja(g, P.y, x - 16 - pulso, y - 34 - pulso, 32 + pulso * 2, 34 + pulso); g.globalAlpha = 1; }
    caja(g, P.k, x - 11, y - 27, 22, 27); caja(g, P.k, x - 9, y - 29, 18, 3); caja(g, abierta ? P.y : '#7a5236', x - 10, y - 26, 20, 26); caja(g, abierta ? P.y : '#7a5236', x - 8, y - 28, 16, 3);
    caja(g, abierta ? P.w : '#4d3324', x - 7, y - 24, 14, 24); if (abierta) caja(g, '#fff3b0', x - 5, y - 20, 10, 20); else { caja(g, '#64432e', x - 5, y - 21, 10, 8); caja(g, '#64432e', x - 5, y - 11, 10, 9); caja(g, P.y, x + 3, y - 12, 2, 2); }
    if (abierta) for (let i = 0; i < 4; i++) caja(g, P.y, x - 3 + i, y - 38 + i + pulso, 7 - i * 2, 1);
    g.restore();
  }

  // ---------- Briska hecha pelota ----------
  function elipse(g, col, x, y, rx, ry) { g.fillStyle = col; for (let d = -Math.round(ry); d <= Math.round(ry); d++) { const a = Math.round(rx * Math.sqrt(Math.max(0, 1 - (d / (ry + .4)) ** 2))); g.fillRect(Math.round(x) - a, Math.round(y) + d, a * 2 + 1, 1); } }
  /** (x, y) es el punto de apoyo. e: estirón (-1 aplastada … 1 estirada). orejas: -1 caídas … 1 de punta. */
  function briska(g, x, y, { e = 0, orejas = -1, mira = 0, cara = '', t = 0 } = {}) {
    const rx = R - 1 - e * 1.6, ry = R - 1 + e * 1.8, cy = y - ry - 1, PELO = '#2b2433', LUZ = '#4c4259', BORDE = '#f3e3c8';
    const oreja = (lado, col, g2) => {
      for (let i = 0; i < 9; i++) {
        const a = orejas * 1.15, X = x + lado * (rx * .62 + i * Math.cos(a) * .55), Y = cy - ry * .62 - i * Math.sin(a) + (orejas < 0 ? i * .25 : 0), w = (i < 6 ? 4 : 3) + g2;
        caja(g, col, X - w / 2, Y - w / 2, w, w);
      }
    };
    oreja(-1, BORDE, 2); oreja(1, BORDE, 2); elipse(g, BORDE, x, cy, rx + 1, ry + 1);
    elipse(g, PELO, x, cy, rx, ry); elipse(g, LUZ, x - 3, cy - ry * .45, 3, 1); oreja(-1, '#1a1521', 0); oreja(1, '#1a1521', 0);
    const dx = mira * 2;
    if (cara === 'x') { for (const l of [-4, 3]) for (let i = 0; i < 3; i++) { caja(g, P.w, x + l + dx + i - 1, cy - 3 + i, 1, 1); caja(g, P.w, x + l + dx + i - 1, cy - 1 - i, 1, 1); } }
    else for (const l of [-4, 2]) { const cerr = cara === 'feliz' || (t % 3.4) < .12; if (cerr) caja(g, P.w, x + l + dx, cy - 2, 3, 1); else { caja(g, P.w, x + l + dx, cy - 4, 3, 4); caja(g, P.S, x + l + dx + 1, cy - 3 + (e > .3 ? -1 : e < -.3 ? 1 : 0), 2, 2); } }
    elipse(g, '#6b5d74', x + dx, cy + 3, 4, 2); caja(g, '#0d0a12', x + dx - 1, cy + 1, 3, 2); caja(g, P.w, x + dx - 1, cy + 1, 1, 1);
    if (cara === 'feliz' || cara === 'x' || orejas > .3) { caja(g, P.p, x + dx - 1, cy + 5, 3, cara ? 4 : 3); caja(g, '#e0708a', x + dx, cy + 5, 1, 2); }
  }

  // ---------- Fondo ----------
  const PAPELES = [['#2c2350', '#33295c', '#453878'], ['#1f3350', '#253c5d', '#35557c'], ['#3b2247', '#442852', '#60396f'], ['#1f3b40', '#25464b', '#346268'], ['#40263a', '#4a2d44', '#6a4160']];
  function fondo(m) {
    const w = m.cols * W, h = m.filas * H, c = lienzo(w, h), g = c.getContext('2d'), n = parseInt((m.nivel.id || '1-1').split('-')[1]) || 1, [a, b, d] = PAPELES[(n - 1) % PAPELES.length];
    caja(g, a, 0, 0, w, h);
    for (let x = 0; x < w; x += 20) caja(g, b, x, 0, 10, h);
    for (let y = 12, k = 0; y < h; y += 24, k++) for (let x = k % 2 ? 5 : 15; x < w; x += 20) { caja(g, d, x - 1, y, 3, 1); caja(g, d, x, y - 1, 1, 3); }
    // Ventanas con luna, un cuadro y el zócalo
    const ventana = (x, y) => {
      caja(g, '#1a1430', x - 24, y - 26, 48, 52); caja(g, '#7a5a44', x - 23, y - 25, 46, 50); caja(g, '#0f1733', x - 20, y - 22, 40, 44);
      for (let i = 0; i < 14; i++) caja(g, i % 3 ? '#8fa4d8' : '#ffffff', x - 19 + (i * 17 + n * 5) % 38, y - 21 + (i * 23) % 42, 1, 1);
      elipse(g, '#f6eec4', x + 8, y - 9, 6, 6); elipse(g, '#0f1733', x + 5, y - 11, 5, 5);
      caja(g, '#7a5a44', x - 1, y - 22, 2, 44); caja(g, '#7a5a44', x - 20, y - 1, 40, 2); caja(g, '#93705a', x - 26, y + 25, 52, 3);
    };
    const cuadro = (x, y) => { caja(g, '#1a1430', x - 14, y - 11, 28, 22); caja(g, '#a9823f', x - 13, y - 10, 26, 20); caja(g, '#cfd8c4', x - 10, y - 7, 20, 14); g.globalAlpha = .8; elipse(g, '#3a3044', x, y + 1, 4, 4); caja(g, '#3a3044', x - 6, y - 4, 3, 5); caja(g, '#3a3044', x + 4, y - 4, 3, 5); g.globalAlpha = 1; };
    for (let X = 0; X < w; X += 240) for (let Y = 0; Y < h; Y += 288) { ventana(X + 62 + n * 37 % 110, Y + 74 + n * 23 % 60); cuadro(X + 40 + n * 53 % 160, Y + 196 + n * 11 % 40); }
    caja(g, d, 0, h - 5, w, 1); caja(g, '#1a1430', 0, h - 4, w, 4);
    g.globalAlpha = .3; caja(g, '#0b0818', 0, 0, w, h); g.globalAlpha = 1;   // el fondo, atrás; lo que se pisa, delante
    return c;
  }

  // ---------- La escena ----------
  B.crearDibujo = m => {
    const f = fondo(m); let t = 0, temblor = 0, golpeB = null; const hundido = {}, chispas = [];
    const chispa = (x, y, col, n, v = 60, g = 200) => { for (let i = 0; i < n && chispas.length < 160; i++) { const a = Math.random() * 6.28, u = v * (.4 + Math.random() * .6); chispas.push({ x, y, vx: Math.cos(a) * u, vy: Math.sin(a) * u - v * .4, col: Array.isArray(col) ? col[i % col.length] : col, g, t: .4 + Math.random() * .4 }); } };
    return {
      get mundo() { return [m.cols * W, m.filas * H]; },
      suceso(e) {
        const x = cx(e.c), y = sup(e.f);
        if (e.t === 'bote') hundido[e.c + ',' + e.f] = .16;
        else if (e.t === 'coge') chispa(x, y - 12, [P.y, P.w], 10);
        else if (e.t === 'util') chispa(x, y - 12, [P.a, P.w], 8);
        else if (e.t === 'vida') chispa(x, y - 12, [P.r, P.p], 14);
        else if (e.t === 'rompe' || e.t === 'cruje') chispa(x, y + 3, HORNO, e.t === 'rompe' ? 12 : 5, 40);
        else if (e.t === 'apaga') chispa(x, y - 4, ['#dfe5f2', '#9aa3b8'], 16, 50, -80);
        else if (e.t === 'agrieta' || e.t === 'derriba') { chispa(x, sup(e.f) + 2, ['#c9573f', '#e07a5c'], e.t === 'derriba' ? 26 : 8, 80); temblor = e.t === 'derriba' ? .3 : .12; }
        else if (e.t === 'barra') { golpeB = { c: e.cb, f: e.f, t: .25 }; chispa((e.cb + 1) * W, y - 16, [P.y, P.w], e.abierta ? 18 : 6); }
        else if (e.t === 'choca' && e.con === 'barra') golpeB = { c: e.cb, f: e.f, t: .15 };
        else if (e.t === 'gatera') { chispa(x, y - 12, [P.a, P.w], 12); hundido[e.c + ',' + e.f] = .16; hundido[e.de.join(',')] = .16; }
        else if (e.t === 'abre') chispa(cx(m.salida[0]), sup(m.salida[1]) - 14, [P.y, P.w, P.p], 24, 80);
        else if (e.t === 'muere') { chispa(m.x, m.y - 9, e.porque === 'fuego' ? [P.o, P.r, P.y] : [P.w, P.m], 18, 90); temblor = .25; }
        else if (e.t === 'gana') chispa(m.x, m.y - 9, [P.y, P.p, P.a, P.g], 40, 120);
      },
      avanzar(dt) {
        t += dt; temblor = Math.max(0, temblor - dt); if (golpeB && (golpeB.t -= dt) <= 0) golpeB = null;
        for (const k in hundido) if ((hundido[k] -= dt) <= 0) delete hundido[k];
        for (let i = chispas.length - 1; i >= 0; i--) { const p = chispas[i]; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if ((p.t -= dt) <= 0) chispas.splice(i, 1); }
      },
      /** g: contexto del tamaño de la vista (o del nivel entero). mira: hacia dónde mira. cara: '', 'x' o 'feliz'. */
      pintar(g, camX = 0, camY = 0, { mira = 0, cara = '', rejilla = false } = {}) {
        const w = g.canvas.width, h = g.canvas.height, tx = temblor ? Math.round(Math.sin(t * 70) * 2) : 0;
        g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h);
        g.translate(-Math.round(camX) + tx, -Math.round(camY)); g.drawImage(f, 0, 0);
        const c0 = Math.max(0, Math.floor(camX / W) - 1), c1 = Math.min(m.cols - 1, Math.ceil((camX + w) / W)), f0 = Math.max(0, Math.floor(camY / H) - 1), f1 = Math.min(m.filas - 1, Math.ceil((camY + h) / H));
        if (rejilla) { g.fillStyle = 'rgba(255,255,255,.18)'; for (let c = 1; c < m.cols; c++) g.fillRect(c * W, 0, 1, m.filas * H); for (let y = 1; y < m.filas; y++) g.fillRect(0, y * H, m.cols * W, 1); }
        if (m.salida[1] >= f0 && m.salida[1] <= f1) puerta(g, m.salida[0], m.salida[1], m.abierta, t);
        for (let y = f0; y <= f1; y++) for (let c = c0; c <= c1; c++) {
          const s = m.suelo[y][c];
          if (s === '#') ladrillos(g, c, y, m.golpes[c + ',' + y]); else if (s !== '.') suelo(g, s, c, y, t, (hundido[c + ',' + y] || 0) / .16);
          const b = m.barras[y][c]; if (b !== '.') barra(g, b, c, y, t, golpeB && golpeB.c === c && golpeB.f === y ? 1 : 0);
        }
        for (const o of [...m.objetos, ...m.utiles]) if (o.hay && o.c >= c0 && o.c <= c1 && o.f >= f0 && o.f <= f1) { const s = sprite(COSAS[o.x].id); g.drawImage(s, Math.round(cx(o.c) - s.width / 2), Math.round(sup(o.f) - 13 - s.height / 2 + Math.sin(t * 3 + o.c * 1.7 + o.f) * 1.5)); }
        if (m.estado !== 'muere' || cara === 'x') {
          const e = m.estado !== 'juego' ? 0 : m.enSuelo ? -.6 + .2 * Math.sin(t * 5) : m.tl < 8 ? -.9 + m.tl * .2 : Math.min(1, Math.abs(m.vy) / 260);
          if (m.tipo === 'super' && m.estado === 'juego' && !m.enSuelo) for (let i = 1; i < 4; i++) { g.globalAlpha = .3 - i * .07; elipse(g, P.a, m.x, m.y - R + i * 8, R - i, R - i); g.globalAlpha = 1; }
          briska(g, m.x, m.y, { e, orejas: m.enSuelo ? -1 : Math.max(-1, Math.min(1, m.vy / 110)), mira, cara, t });
        }
        for (const p of chispas) caja(g, p.col, p.x, p.y, 2, 2);
      },
    };
  };
  B.dibujarSprite = id => sprite(id);
  /** Una muestra de una pieza suelta (para la leyenda y el editor): lienzo de 40×48. */
  B.muestra = (tipo, x) => {
    const c = lienzo(W, H), g = c.getContext('2d');
    if (tipo === 'suelo') { if (x === '#') { g.translate(0, GROSOR); ladrillos(g, 0, 0); } else suelo(g, x, 0, 0, .3, 0); }
    else if (tipo === 'barras') { g.translate(-W / 2, 0); barra(g, x, 0, 0, 0, 0); }
    else if (tipo === 'salida') puerta(g, 0, 0, true, .3);
    else if (x === 'B') briska(g, W / 2, H - 10, { orejas: .6, t: 1 });
    else { const s = sprite(COSAS[x].id); g.drawImage(s, Math.round(W / 2 - s.width / 2), Math.round(H / 2 - s.height / 2)); }
    return c;
  };
})(window);
