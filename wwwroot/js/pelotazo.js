// ¡Pelotazo! — Briska tumba a pelotazos los fuertes de los botes de champú antipulgas.
// Física: Planck.js (Box2D), metros y eje Y hacia arriba; el suelo está en y = 0. Todo se dibuja en canvas con trazo
// grueso, sombra de celda y luz (el mismo estilo de viñeta que «¿Tú qué harías?» y las Briskas).
(() => {
  'use strict';
  const P = window.planck;
  const $ = id => document.getElementById(id);
  const juego = $('pz-juego'); if (!juego || !P) return;
  const cv = $('pz-canvas'), ctx = cv.getContext('2d');
  const TRAZO = '#241a2e';
  const ESTRELLAS = (juego.dataset.estrellas || '32000,43000').split(',').map(Number);
  const carga = src => { const i = new Image(); i.src = src; return i; };
  const IMG = { briska: carga('/img/briska/rasca.webp'), pulga: carga('/img/briska/premios/bripulgosa.webp') };

  // ---------- Pantallas ----------
  // y = base de la pieza (se apila desde el suelo); c = color de los libros y cojines.
  const NIVELES = [{
    id: 'pelotazo', nombre: 'El fuerte del salón', bolas: 4,
    frase: '¡Que no me bañan! A por ellos, Briska.',
    piezas: [
      { t: 'caja', x: 10.8, y: 0, w: 1.2, h: 1.2 },
      { t: 'caja', x: 14.0, y: 0, w: 1.2, h: 1.2 },
      { t: 'bote', x: 12.4, y: 0, w: .62, h: .95 },
      { t: 'tabla', x: 12.4, y: 1.2, w: 4.4, h: .26 },
      { t: 'libro', x: 10.95, y: 1.46, w: .44, h: 1.1, c: 0 },
      { t: 'libro', x: 13.85, y: 1.46, w: .44, h: 1.1, c: 1 },
      { t: 'bote', x: 12.4, y: 1.46, w: .62, h: .95 },
      { t: 'tabla', x: 12.4, y: 2.56, w: 3.6, h: .26 },
      { t: 'cojin', x: 11.45, y: 2.82, w: 1.15, h: .9, c: 0 },
      { t: 'jefe', x: 13.15, y: 2.82, w: .82, h: 1.3 },
      { t: 'caja', x: 17.1, y: 0, w: 1.2, h: 1.2 },
      { t: 'caja', x: 17.1, y: 1.2, w: 1.2, h: 1.2 },
      { t: 'bote', x: 17.1, y: 2.4, w: .62, h: .95 },
      { t: 'libro', x: 19.0, y: 0, w: 1.4, h: .46, c: 2 },
      { t: 'libro', x: 18.95, y: .46, w: 1.25, h: .42, c: 3 },
      { t: 'cojin', x: 19.0, y: .88, w: 1.0, h: .8, c: 1 },
    ],
  }];

  const MAT = {
    caja: { dens: .5, fric: .75, rest: .04, hp: 55, pts: 500 },
    libro: { dens: 1.0, fric: .85, rest: .02, hp: 100, pts: 700 },
    tabla: { dens: .7, fric: .85, rest: .02, hp: 75, pts: 600 },
    cojin: { dens: .2, fric: .95, rest: .3, hp: 38, pts: 400 },
    bote: { dens: .55, fric: .7, rest: .08, hp: 15, pts: 5000, malo: true },
    jefe: { dens: .6, fric: .7, rest: .08, hp: 34, pts: 8000, malo: true },
  };
  const LIBROS = [['#c4473a', '#8f2c23'], ['#2f7fd1', '#1f5694'], ['#3a9b5c', '#26683d'], ['#8a5bc6', '#5d3a8c']];
  const COJINES = [['#f07a95', '#c24d69'], ['#3fb6b0', '#26807b']];
  const R = .34;                     // radio de la pelota
  const HONDA = { x: 4.2, y: 2.2 }; // reposo de la pelota en el calcetín
  const PUNTA_A = { x: 3.78, y: 2.24 }, PUNTA_B = { x: 4.62, y: 2.18 };
  const TIRON = 1.75, VMAX = 15;
  const VISTA = { x0: -.5, x1: 20.6, abajo: .9, alto: 9.6 };

  // ---------- Estado ----------
  let N = 0, mundo, piezas, bola, bolasQuedan, puntos, estado, tReloj, gracia, quietoT, esperaT;
  let tiro = null, rastro = [], rastroViejo = [], parts = [], textos = [], bocadillo = null, temblor = 0;
  let briskaSalto = 0, briskaMenea = 0, cargaAnim = null, ultimoGolpe = 0, rotos = [];
  let s = 30, ox = 0, gy = 0, W = 0, H = 0, dpr = 1, fondo = null, mira = { x: 20, y: 2 };
  const X = x => ox + x * s, Y = y => gy - y * s;

  // ---------- Sonido (sintetizado) ----------
  let ac = null, mudo = false;
  try { mudo = localStorage.getItem('pz-mudo') === '1'; } catch { }
  const audio = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { } } if (ac?.state === 'suspended') ac.resume(); return ac; };
  function tono(f0, f1, dur, tipo = 'sine', vol = .2, retraso = 0) {
    if (mudo || !audio()) return;
    const t = ac.currentTime + retraso, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  function ruido(dur, frec, vol = .25, q = 1) {
    if (mudo || !audio()) return;
    const t = ac.currentTime, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = b; f.type = 'bandpass'; f.frequency.value = frec; f.Q.value = q; g.gain.value = vol;
    src.connect(f).connect(g).connect(ac.destination); src.start(t);
  }
  const SON = {
    estira: k => tono(180 + k * 240, 200 + k * 260, .05, 'triangle', .05),
    suelta: () => { tono(520, 160, .22, 'triangle', .22); ruido(.15, 900, .12); },
    golpe: f => { tono(140 + Math.random() * 40, 60, .12, 'sine', Math.min(.35, .06 + f * .012)); ruido(.08, 500, Math.min(.2, f * .01)); },
    rompe: t => t === 'cojin' ? ruido(.35, 2400, .18, .6) : t === 'libro' ? ruido(.25, 3200, .2, .8) : ruido(.3, t === 'caja' ? 700 : 1300, .3, .9),
    plop: () => { tono(300, 900, .12, 'sine', .3); tono(900, 1500, .08, 'sine', .15, .08); ruido(.12, 4000, .1); },
    carga: () => tono(400, 700, .12, 'sine', .08),
    bonus: i => tono(660 + i * 110, 880 + i * 110, .14, 'square', .06),
    gana: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .22, 'triangle', .14, i * .13)),
    pierde: () => [392, 330, 262].forEach((f, i) => tono(f, f * .97, .3, 'triangle', .14, i * .2)),
  };

  // ---------- Medidas y fondo ----------
  function medir() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = juego.clientWidth; H = juego.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ancho = VISTA.x1 - VISTA.x0;
    s = Math.min(W / ancho, H / VISTA.alto);
    ox = (W - ancho * s) / 2 - VISTA.x0 * s;
    gy = H - VISTA.abajo * s - Math.max(0, H - VISTA.alto * s) * .12;
    pintarFondo();
  }

  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

  function pintarFondo() {
    fondo = document.createElement('canvas'); fondo.width = cv.width; fondo.height = cv.height;
    const c = fondo.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lw = Math.max(2, s * .07);
    // Pared: papel pintado cálido con rayas suaves y florecitas
    let g = c.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, '#f6dcb4'); g.addColorStop(1, '#eec38f');
    c.fillStyle = g; c.fillRect(0, 0, W, gy);
    const paso = s * .9;
    for (let x = X(-2) % (paso * 2) - paso * 2; x < W; x += paso * 2) { c.fillStyle = '#ffffff22'; c.fillRect(x, 0, paso, gy); }
    c.fillStyle = '#d99a5a33';
    for (let x = X(-2) % paso - paso, i = 0; x < W + paso; x += paso, i++)
      for (let y = (i % 2) * paso * .6; y < gy - s * .4; y += paso * 1.2) { c.beginPath(); c.arc(x, y, s * .06, 0, 7); c.fill(); }

    // Ventana con el atardecer
    const vx = X(5.6), vy = Y(8.0), vw = 3.4 * s, vh = 3.6 * s;
    g = c.createLinearGradient(0, vy, 0, vy + vh);
    g.addColorStop(0, '#5b5aa8'); g.addColorStop(.55, '#f08a6a'); g.addColorStop(1, '#ffc477');
    rr(c, vx, vy, vw, vh, s * .12); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(vx + vw * .72, vy + vh * .28, s * .38, 0, 7); c.fill();
    c.fillStyle = '#ffffff55'; c.beginPath(); c.arc(vx + vw * .72, vy + vh * .28, s * .6, 0, 7); c.fill();
    c.fillStyle = '#7a4f86';
    c.beginPath(); c.moveTo(vx, vy + vh * .82);
    for (let i = 0; i <= 8; i++) c.quadraticCurveTo(vx + vw * (i + .5) / 8, vy + vh * (.7 + (i % 2) * .08), vx + vw * (i + 1) / 8, vy + vh * .8);
    c.lineTo(vx + vw, vy + vh); c.lineTo(vx, vy + vh); c.fill();
    c.fillStyle = '#4e3466';
    [[.18, .78, .2], [.4, .8, .14], [.86, .76, .18]].forEach(([a, b, r]) => {
      c.beginPath(); c.arc(vx + vw * a, vy + vh * b, s * r * 2, 0, 7); c.fill();
      c.fillRect(vx + vw * a - s * .04, vy + vh * b, s * .08, vh);
    });
    c.restore();
    c.lineWidth = s * .22; c.strokeStyle = '#fffaf0'; rr(c, vx, vy, vw, vh, s * .12); c.stroke();
    c.lineWidth = s * .13; c.beginPath(); c.moveTo(vx + vw / 2, vy); c.lineTo(vx + vw / 2, vy + vh); c.moveTo(vx, vy + vh * .45); c.lineTo(vx + vw, vy + vh * .45); c.stroke();
    c.lineWidth = lw; c.strokeStyle = TRAZO; rr(c, vx - s * .11, vy - s * .11, vw + s * .22, vh + s * .22, s * .18); c.stroke();
    rr(c, vx + s * .11, vy + s * .11, vw - s * .22, vh - s * .22, s * .06); c.stroke();
    // alféizar
    rr(c, vx - s * .35, vy + vh + s * .05, vw + s * .7, s * .28, s * .08); c.fillStyle = '#fffaf0'; c.fill(); c.stroke();
    // maceta en el alféizar
    const mx = vx + vw * .2, my = vy + vh + s * .05;
    c.fillStyle = '#4fa35a';
    [[-.35, -.55, -.5], [.05, -.75, 0], [.35, -.5, .5]].forEach(([dx, dy, rot]) => {
      c.save(); c.translate(mx + dx * s, my + dy * s); c.rotate(rot); c.beginPath(); c.ellipse(0, 0, s * .14, s * .36, 0, 0, 7); c.fill(); c.lineWidth = lw * .7; c.stroke(); c.restore();
    });
    c.beginPath(); c.moveTo(mx - s * .3, my - s * .34); c.lineTo(mx + s * .3, my - s * .34); c.lineTo(mx + s * .22, my); c.lineTo(mx - s * .22, my); c.closePath();
    c.fillStyle = '#d0703f'; c.fill(); c.lineWidth = lw * .8; c.stroke();

    // Cortinas
    const cortina = (x0, dir) => {
      const cw = s * 1.25, top = vy - s * .55, bot = vy + vh + s * 1.0;
      g = c.createLinearGradient(x0, 0, x0 + cw * dir, 0);
      g.addColorStop(0, '#c4445a'); g.addColorStop(.5, '#e0607a'); g.addColorStop(1, '#b03a50');
      c.beginPath(); c.moveTo(x0, top); c.lineTo(x0 + cw * dir, top);
      c.quadraticCurveTo(x0 + cw * .35 * dir, (top + bot) / 2, x0 + cw * .7 * dir, bot);
      c.lineTo(x0, bot); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      c.strokeStyle = '#8f2c4088'; c.lineWidth = lw * .6;
      for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(x0 + cw * k * .3 * dir, top + s * .1); c.quadraticCurveTo(x0 + cw * k * .15 * dir, (top + bot) / 2, x0 + cw * k * .25 * dir, bot - s * .1); c.stroke(); }
      // alzapaños
      c.fillStyle = '#ffc94a'; rr(c, x0 + (dir > 0 ? 0 : -cw * .55), top + (bot - top) * .58, cw * .55, s * .16, s * .08); c.fill(); c.strokeStyle = TRAZO; c.lineWidth = lw * .8; c.stroke();
    };
    cortina(vx - s * .5, 1); cortina(vx + vw + s * .5, -1);
    c.fillStyle = '#8b5a3c'; rr(c, vx - s * .9, vy - s * .78, vw + s * 1.8, s * .2, s * .1); c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();

    // Cuadro: un hueso pintado
    const cx = X(10.8), cy = Y(7.5), cw2 = s * 2.4, ch2 = s * 1.7;
    rr(c, cx, cy, cw2, ch2, s * .08); c.fillStyle = '#c98a3d'; c.fill(); c.lineWidth = lw; c.stroke();
    rr(c, cx + s * .2, cy + s * .2, cw2 - s * .4, ch2 - s * .4, s * .04); c.fillStyle = '#bfe3ef'; c.fill(); c.lineWidth = lw * .7; c.stroke();
    c.save(); c.translate(cx + cw2 / 2, cy + ch2 / 2); c.rotate(-.35);
    c.fillStyle = '#fff6e3'; c.lineWidth = lw * .7;
    c.beginPath(); c.roundRect?.(-s * .55, -s * .09, s * 1.1, s * .18, s * .05); c.fill(); c.stroke();
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { c.beginPath(); c.arc(a * s * .55, b * s * .12, s * .14, 0, 7); c.fill(); c.stroke(); });
    c.fillRect(-s * .52, -s * .07, s * 1.04, s * .14);
    c.restore();
    // Foto pequeña
    const fx = X(14.9), fy = Y(7.0), fw = s * 1.3, fh = s * 1.5;
    rr(c, fx, fy, fw, fh, s * .06); c.fillStyle = '#f3efe6'; c.fill(); c.lineWidth = lw; c.stroke();
    rr(c, fx + s * .15, fy + s * .15, fw - s * .3, fh - s * .3, s * .03); c.fillStyle = '#ffd36b'; c.fill(); c.lineWidth = lw * .6; c.stroke();
    c.fillStyle = '#e8566e'; c.beginPath();
    const hx = fx + fw / 2, hy = fy + fh / 2 + s * .05, hs = s * .2;
    c.moveTo(hx, hy + hs); c.bezierCurveTo(hx - hs * 2, hy - hs * .3, hx - hs * .6, hy - hs * 1.6, hx, hy - hs * .5);
    c.bezierCurveTo(hx + hs * .6, hy - hs * 1.6, hx + hs * 2, hy - hs * .3, hx, hy + hs); c.fill();

    // Lámpara de pie a la derecha, con su luz
    const lx = X(20.35);
    g = c.createRadialGradient(lx, Y(6.2), s * .2, lx, Y(5.6), s * 4.5);
    g.addColorStop(0, '#fff3c466'); g.addColorStop(1, '#fff3c400'); c.fillStyle = g; c.fillRect(lx - s * 5, Y(11), s * 10, s * 10);
    c.lineWidth = s * .14; c.strokeStyle = TRAZO; c.beginPath(); c.moveTo(lx, gy); c.lineTo(lx, Y(5.8)); c.stroke();
    c.lineWidth = s * .07; c.strokeStyle = '#c9a35a'; c.beginPath(); c.moveTo(lx, gy); c.lineTo(lx, Y(5.8)); c.stroke();
    c.beginPath(); c.moveTo(lx - s * .85, Y(5.6)); c.lineTo(lx + s * .85, Y(5.6)); c.lineTo(lx + s * .5, Y(6.9)); c.lineTo(lx - s * .5, Y(6.9)); c.closePath();
    c.fillStyle = '#ffe9a8'; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
    rr(c, lx - s * .5, gy - s * .14, s * 1.0, s * .18, s * .08); c.fillStyle = '#c9a35a'; c.fill(); c.stroke();

    // Rodapié
    c.fillStyle = '#fffaf0'; c.fillRect(0, gy - s * .32, W, s * .32);
    c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.beginPath(); c.moveTo(0, gy - s * .32); c.lineTo(W, gy - s * .32); c.stroke();
    // Suelo: tarima
    g = c.createLinearGradient(0, gy, 0, H);
    g.addColorStop(0, '#b77444'); g.addColorStop(1, '#8a5130');
    c.fillStyle = g; c.fillRect(0, gy, W, H - gy);
    c.strokeStyle = '#6d3d2266'; c.lineWidth = Math.max(1, s * .03);
    const fila = s * .32;
    for (let y = gy + fila, k = 0; y < H; y += fila, k++) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      for (let x = X(-2) + (k % 3) * s * 1.1; x < W; x += s * 3.3) { c.beginPath(); c.moveTo(x, y - fila); c.lineTo(x, y); c.stroke(); }
    }
    c.fillStyle = '#ffffff18'; c.fillRect(0, gy, W, s * .06);
    // Alfombra bajo el fuerte
    const ax0 = X(9.2), ax1 = X(20.4), ay = gy + s * .06, ah = s * .5;
    rr(c, ax0, ay, ax1 - ax0, ah, s * .1); c.fillStyle = '#3e6db5'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.stroke();
    c.fillStyle = '#f4c95d';
    for (let x = ax0 + s * .35; x < ax1 - s * .2; x += s * .7) { c.beginPath(); c.moveTo(x, ay + ah * .5); c.lineTo(x + s * .17, ay + ah * .22); c.lineTo(x + s * .34, ay + ah * .5); c.lineTo(x + s * .17, ay + ah * .78); c.closePath(); c.fill(); }
    c.strokeStyle = '#f4e6c8'; c.lineWidth = Math.max(1, s * .03);
    for (let x = ax0 + s * .05; x < ax1; x += s * .12) { c.beginPath(); c.moveTo(x, ay + ah); c.lineTo(x, ay + ah + s * .12); c.stroke(); }
    // Viñeta suave
    g = c.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .3, W / 2, H * .5, Math.max(W, H) * .75);
    g.addColorStop(0, '#00000000'); g.addColorStop(1, '#2b1f3a55'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // ---------- Mundo ----------
  function montar(n) {
    N = n; const NV = NIVELES[n];
    mundo = new P.World({ gravity: P.Vec2(0, -10) });
    const suelo = mundo.createBody(); suelo.createFixture(P.Edge(P.Vec2(-40, 0), P.Vec2(90, 0)), { friction: .9 });
    piezas = NV.piezas.map(d => {
      const m = MAT[d.t];
      const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(d.x, d.y + d.h / 2 + .003), angle: 0 });
      b.createFixture(P.Box(d.w / 2, d.h / 2), { density: m.dens, friction: m.fric, restitution: m.rest });
      const p = { ...d, m, body: b, hp: m.hp, golpe: 0, vivo: true, parpadeo: 1 + Math.random() * 3, fase: Math.random() * 6 };
      b.setUserData(p); return p;
    });
    mundo.on('post-solve', alChocar);
    gracia = 99; for (let i = 0; i < 90; i++) mundo.step(1 / 60, 10, 8); gracia = .6;
    bola = null; bolasQuedan = NV.bolas; puntos = 0; estado = 'carga'; tReloj = 0; quietoT = 0; esperaT = 0;
    tiro = null; rastro = []; rastroViejo = []; parts = []; textos = []; rotos = []; temblor = 0; cargaAnim = null;
    hudBolas(); hudPuntos();
    $('pz-fin').hidden = true;
    rotulo(`${n + 1} · ${NV.nombre}`, 'Tumba todos los botes de champú');
    decir(NV.frase, 3.2);
    setTimeout(() => { if (estado === 'carga' && mundo) cargar(); }, 900);
  }

  function alChocar(contact, imp) {
    if (gracia > 0) return;
    let n = 0; for (const v of imp.normalImpulses) n += v || 0;
    if (n < .55) return;
    const a = contact.getFixtureA().getBody().getUserData(), b = contact.getFixtureB().getBody().getUserData();
    herir(a, n, b); herir(b, n, a);
    const ahora = performance.now();
    if (n > 1.4 && ahora - ultimoGolpe > 70) { ultimoGolpe = ahora; SON.golpe(n); if (n > 6) temblor = Math.min(.5, temblor + n * .015); }
  }
  function herir(p, n, otro) {
    if (!p || p.t === 'bola' || !p.vivo) return;
    let d = (n - .8) * 4.2;
    if (p.m.malo) d *= 2.1;
    if (otro && otro.t === 'bola') d *= 1.3;
    p.hp -= d;
    if (d > 2) p.golpe = .22;
    if (p.hp <= 0 && !rotos.includes(p)) rotos.push(p);
  }

  function romper(p) {
    if (!p.vivo) return;
    p.vivo = false;
    const pos = p.body.getPosition(), ang = p.body.getAngle();
    mundo.destroyBody(p.body);
    puntos += p.m.pts; hudPuntos();
    textos.push({ x: pos.x, y: pos.y + p.h * .3, t: '+' + p.m.pts.toLocaleString('es-ES'), c: p.m.malo ? '#ffd23f' : '#fff', v: 0, tam: p.m.malo ? 1.25 : .85 });
    const k = { caja: 12, libro: 9, tabla: 10, cojin: 16, bote: 22, jefe: 30 }[p.t];
    for (let i = 0; i < k; i++) {
      const lx = (Math.random() - .5) * p.w, ly = (Math.random() - .5) * p.h;
      const x = pos.x + lx * Math.cos(ang) - ly * Math.sin(ang), y = pos.y + lx * Math.sin(ang) + ly * Math.cos(ang);
      const v = 2 + Math.random() * 4, a = Math.random() * Math.PI * 2;
      parts.push({ tipo: p.t, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, rot: Math.random() * 6, vr: (Math.random() - .5) * 12,
        vida: 1, dur: p.m.malo ? 1.1 + Math.random() * .8 : p.t === 'cojin' || p.t === 'libro' ? 1.6 + Math.random() : .9 + Math.random() * .5,
        tam: p.m.malo ? .08 + Math.random() * .16 : .06 + Math.random() * .1, c: p.c });
    }
    for (let i = 0; i < 6; i++) parts.push({ tipo: 'polvo', x: pos.x + (Math.random() - .5) * p.w, y: pos.y + (Math.random() - .5) * p.h, vx: (Math.random() - .5) * 1.5, vy: Math.random(), vida: 1, dur: .7, tam: .25 + Math.random() * .25 });
    if (p.m.malo) {
      SON.plop(); briskaMenea = 1;
      textos.push({ x: pos.x, y: pos.y + p.h * .3 + .7, t: '¡PLOP!', c: '#7fe3ff', v: 0, tam: 1.5 });
      if (vivos() > 0) decir(['¡Toma espuma!', '¡Uno menos!', '¡Champú, ni en pintura!', '¡Así se hace, Briska!'][Math.floor(Math.random() * 4)], 1.8);
    } else SON.rompe(p.t);
  }
  const vivos = () => piezas.filter(p => p.vivo && p.m.malo).length;

  function cargar() {
    if (bolasQuedan <= 0) return;
    estado = 'carga';
    cargaAnim = { t: 0, desde: hueco(NIVELES[N].bolas - bolasQuedan) };
    SON.carga();
  }
  // Pelotas que esperan a los pies de Briska
  const hueco = j => ({ x: 2.35 - j * .78, y: R });
  function esperando() {
    if (estado === 'fin') return [];
    const total = NIVELES[N].bolas, desde = total - bolasQuedan + (estado === 'listo' || cargaAnim || tiro ? 1 : 0);
    const out = []; for (let j = desde; j < total; j++) out.push(hueco(j));
    return out;
  }

  function disparar(px, py) {
    const dx = HONDA.x - px, dy = HONDA.y - py, len = Math.hypot(dx, dy);
    if (len < .3) { tiro = null; return; }
    const k = Math.min(1, len / TIRON), v = VMAX * k;
    const b = mundo.createBody({ type: 'dynamic', position: P.Vec2(px, py), bullet: true });
    b.createFixture(P.Circle(R), { density: 3.2, friction: .6, restitution: .35 });
    b.setAngularDamping(1.2);
    b.setLinearVelocity(P.Vec2(dx / len * v, dy / len * v));
    b.setAngularVelocity(-v * .4);
    bola = { t: 'bola', body: b, lenta: 0, vida: 0, choco: false };
    b.setUserData(bola);
    bolasQuedan--; hudBolas();
    rastroViejo = rastro; rastro = [];
    estado = 'vuela'; tiro = null; esperaT = 0; quietoT = 0;
    SON.suelta(); briskaSalto = 1;
    if (bolasQuedan === 0 && vivos() > 0) setTimeout(() => decir('¡La última, que nos bañan!', 1.8), 300);
  }

  function quieto() {
    for (let b = mundo.getBodyList(); b; b = b.getNext()) {
      if (!b.isDynamic() || !b.isAwake()) continue;
      if (b.getLinearVelocity().length() > .12 || Math.abs(b.getAngularVelocity()) > .2) return false;
    }
    return true;
  }

  // ---------- Bucle ----------
  let ultimo = 0, acum = 0, corriendo = false;
  function bucle(t) {
    if (!corriendo) return;
    const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
    if (estado !== 'pausa') {
      acum += dt;
      while (acum >= 1 / 60) { paso(1 / 60); acum -= 1 / 60; }
      animar(dt);
    }
    dibujar();
    requestAnimationFrame(bucle);
  }

  function paso(h) {
    tReloj += h;
    if (gracia > 0) gracia -= h;
    mundo.step(h, 10, 8);
    for (const p of rotos.splice(0)) romper(p);
    // piezas que se salen del salón
    for (const p of piezas) if (p.vivo) { const q = p.body.getPosition(); if (q.x > 29 || q.x < -6 || q.y < -3) { p.hp = 0; romper(p); } }

    if (bola) {
      const q = bola.body.getPosition(), v = bola.body.getLinearVelocity().length();
      bola.vida += h;
      if (estado === 'vuela' && (rastro.length === 0 || Math.hypot(q.x - rastro[rastro.length - 1].x, q.y - rastro[rastro.length - 1].y) > .42) && bola.vida < 4) rastro.push({ x: q.x, y: q.y, g: rastro.length % 3 === 0 });
      bola.lenta = v < .35 ? bola.lenta + h : 0;
      if (q.x > 30 || q.x < -5 || bola.lenta > 1.0 || bola.vida > 8) {
        for (let i = 0; i < 7; i++) parts.push({ tipo: 'polvo', x: q.x + (Math.random() - .5) * .5, y: q.y, vx: (Math.random() - .5) * 1.4, vy: Math.random() * .8, vida: 1, dur: .6, tam: .2 + Math.random() * .2 });
        mundo.destroyBody(bola.body); bola = null; estado = 'espera'; esperaT = 0;
      }
    }
    if (estado === 'vuela' || estado === 'espera') {
      esperaT += h;
      quietoT = quieto() ? quietoT + h : 0;
      const sinMalos = vivos() === 0;
      if (sinMalos && (quietoT > .5 || esperaT > 2.5) && (estado === 'espera' || esperaT > 1)) ganar();
      else if (estado === 'espera' && (quietoT > .6 || esperaT > 5)) {
        if (bolasQuedan > 0) { if (vivos() > 0 && Math.random() < .5) decir(['Uy, casi…', 'Más fuerte, Briska', 'Aún quedan botes…', 'Apunta a los de arriba'][Math.floor(Math.random() * 4)], 1.6); cargar(); }
        else perder();
      }
    }
  }

  function animar(dt) {
    if (cargaAnim) {
      cargaAnim.t += dt / .5;
      if (cargaAnim.t >= 1) { cargaAnim = null; estado = 'listo'; }
    }
    briskaSalto = Math.max(0, briskaSalto - dt * 2.5);
    briskaMenea = Math.max(0, briskaMenea - dt * 1.2);
    temblor = Math.max(0, temblor - dt * 1.6);
    for (const p of piezas) if (p.vivo) {
      p.golpe = Math.max(0, p.golpe - dt);
      p.parpadeo -= dt; if (p.parpadeo < -.13) p.parpadeo = 1.5 + Math.random() * 3.5;
    }
    for (const q of parts) {
      q.vida -= dt / q.dur;
      if (q.tipo === 'bote' || q.tipo === 'jefe') { q.vx *= .97; q.vy += (1.2 - q.vy) * dt * 1.5; }
      else if (q.tipo === 'cojin' || q.tipo === 'libro') { q.vx *= .96; q.vy = q.vy * .95 - 3 * dt; q.vx += Math.sin(q.vida * 9 + q.rot) * dt * 3; }
      else if (q.tipo === 'polvo') { q.vx *= .95; q.vy *= .95; }
      else q.vy -= 14 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt || 0;
      if (q.y < .04 && q.tipo !== 'polvo') { q.y = .04; q.vy *= -.3; q.vx *= .6; }
    }
    parts = parts.filter(q => q.vida > 0);
    for (const t of textos) { t.v += dt; t.y += dt * .7; }
    textos = textos.filter(t => t.v < 1.3);
    if (bocadillo) { bocadillo.t -= dt; if (bocadillo.t <= 0) bocadillo = null; }
    const objetivo = bola ? bola.body.getPosition() : tiro ? { x: tiro.x, y: tiro.y } : HONDA;
    mira.x += (objetivo.x - mira.x) * Math.min(1, dt * 6); mira.y += (objetivo.y - mira.y) * Math.min(1, dt * 6);
  }

  function ganar() {
    if (estado === 'fin') return;
    estado = 'fin';
    const extra = bolasQuedan;
    decir('¡Salón libre de champú!', 3);
    let i = 0;
    const propina = () => {
      if (i < extra) {
        puntos += 10000; hudPuntos(); SON.bonus(i);
        const e = $('pz-bolas').children[NIVELES[N].bolas - extra + i]; e?.classList.add('gastada');
        const pz = hueco(NIVELES[N].bolas - extra + i);
        textos.push({ x: pz.x, y: 1.2, t: '+10.000', c: '#c6ff4a', v: 0, tam: 1.1 });
        i++; setTimeout(propina, 420);
      } else setTimeout(() => { SON.gana(); terminar(true); }, 500);
    };
    bolasQuedan = 0;
    setTimeout(propina, 700);
  }
  function perder() {
    if (estado === 'fin') return;
    estado = 'fin'; SON.pierde();
    decir('Mañana, baño… 😱', 3);
    setTimeout(() => terminar(false), 900);
  }

  async function terminar(gano) {
    const est = !gano ? 0 : puntos >= ESTRELLAS[1] ? 3 : puntos >= ESTRELLAS[0] ? 2 : 1;
    $('pz-fin-t').textContent = gano ? ['', '¡Fuerte limpio!', '¡Muy bien tirado!', '¡Pelotazo perfecto!'][est] : '¡Quedan botes en pie!';
    const es = $('pz-fin-e').children;
    for (let k = 0; k < 3; k++) { es[k].className = ''; void es[k].offsetWidth; es[k].className = k < est ? 'si' : ''; }
    $('pz-fin-p').textContent = gano ? puntos.toLocaleString('es-ES') + ' puntos' : `Te quedan ${vivos()} ${vivos() === 1 ? 'bote' : 'botes'}`;
    $('pz-fin-r').textContent = gano ? (est < 3 ? `Para ${est + 1} estrellas: ${ESTRELLAS[est - 1].toLocaleString('es-ES')} puntos (sobran pelotas = propina)` : '') : 'Prueba a tirar los de arriba encima de los de abajo.';
    $('pz-fin').hidden = false;
    if (gano) {
      const r = await window.marcaJuego?.(NIVELES[N].id, puntos, est === 3, 1500);
      if (r?.record) $('pz-fin-r').textContent = '🏆 ¡Récord nuevo!';
      else if (r?.mejor) $('pz-fin-r').textContent += (est < 3 ? ' · ' : '') + `Tu récord: ${Number(r.mejor).toLocaleString('es-ES')}`;
    }
  }

  // ---------- Dibujo ----------
  function dibujar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const tx = temblor > 0 ? (Math.random() - .5) * temblor * s * .4 : 0, ty = temblor > 0 ? (Math.random() - .5) * temblor * s * .4 : 0;
    ctx.save(); ctx.translate(tx, ty);
    if (fondo) ctx.drawImage(fondo, 0, 0, W, H);
    const lw = Math.max(2, s * .065);
    // sombras en el suelo
    ctx.fillStyle = '#3b1f1240';
    for (const p of piezas) if (p.vivo) { const q = p.body.getPosition(); if (q.y < p.h + .4) { ctx.beginPath(); ctx.ellipse(X(q.x), gy + s * .04, p.w * s * .55, s * .08, 0, 0, 7); ctx.fill(); } }
    if (bola) { const q = bola.body.getPosition(); const k = Math.max(0, 1 - q.y / 6); if (k > 0) { ctx.globalAlpha = k; ctx.beginPath(); ctx.ellipse(X(q.x), gy + s * .04, R * s * 1.1, s * .07, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }

    dibujarRastro(rastroViejo, .35); dibujarRastro(rastro, .85);
    dibujarBriska(lw);
    dibujarHonda(lw, 'atras');
    for (const p of piezas) if (p.vivo) dibujarPieza(p, lw);
    // pelota en el calcetín o volando
    const enHonda = pelotaHonda();
    if (enHonda) dibujarBola(enHonda.x, enHonda.y, enHonda.a || 0, lw);
    if (bola) { const q = bola.body.getPosition(); dibujarBola(q.x, q.y, bola.body.getAngle(), lw); }
    dibujarHonda(lw, 'delante', enHonda);
    for (const e of esperando()) dibujarBola(e.x, e.y, 0, lw);
    if (tiro) dibujarPunteria();
    dibujarParts(lw);
    dibujarTextos();
    dibujarBocadillo(lw);
    ctx.restore();
  }

  function pelotaHonda() {
    if (tiro) return { x: tiro.x, y: tiro.y, a: 0 };
    if (estado === 'listo') return { x: HONDA.x, y: HONDA.y + Math.sin(tReloj * 3) * .015 };
    if (cargaAnim) {
      const k = Math.min(1, cargaAnim.t), e = k * k * (3 - 2 * k), d = cargaAnim.desde;
      return { x: d.x + (HONDA.x - d.x) * e, y: d.y + (HONDA.y - d.y) * e + Math.sin(k * Math.PI) * 1.6, a: -k * 6 };
    }
    return null;
  }

  function dibujarRastro(lista, alfa) {
    ctx.fillStyle = `rgba(255,255,255,${alfa})`;
    for (const p of lista) { ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), s * (p.g ? .1 : .06), 0, 7); ctx.fill(); }
  }

  function dibujarBriska(lw) {
    const im = IMG.briska; if (!im.complete || !im.naturalWidth) return;
    const alto = 2.75 * s, ancho = alto * im.naturalWidth / im.naturalHeight;
    const salto = Math.sin(briskaSalto * Math.PI) * .25 * s, men = Math.sin(briskaMenea * 18) * briskaMenea * .05;
    const bx = X(-.55), by = gy;
    ctx.save(); ctx.translate(bx + ancho / 2, by); ctx.rotate(men); ctx.scale(1 + briskaSalto * .03, 1 - briskaSalto * .03);
    ctx.drawImage(im, -ancho / 2, -alto - salto, ancho, alto);
    ctx.restore();
    // Bripulgosa sobre la cabeza
    const pu = IMG.pulga; if (!pu.complete || !pu.naturalWidth) return;
    const pa = 1.25 * s, pw = pa * pu.naturalWidth / pu.naturalHeight;
    const brinco = Math.abs(Math.sin(tReloj * (bocadillo ? 7 : 2.2))) * s * (bocadillo ? .12 : .04);
    ctx.save(); ctx.translate(bx + ancho * .74, by - alto * .9 - salto - brinco); ctx.rotate(-.1 + men);
    ctx.drawImage(pu, -pw / 2, -pa, pw, pa); ctx.restore();
  }
  const cabezaPulga = () => {
    const im = IMG.briska, alto = 2.75 * s, ancho = im.naturalWidth ? alto * im.naturalWidth / im.naturalHeight : alto;
    return { x: X(-.55) + ancho * .74, y: gy - alto * .9 - 1.25 * s };
  };

  function palo(c, pts, ancho, lw) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    const camino = () => { c.beginPath(); c.moveTo(X(pts[0].x), Y(pts[0].y)); for (let i = 1; i < pts.length; i++) c.lineTo(X(pts[i].x), Y(pts[i].y)); };
    camino(); c.lineWidth = ancho * s + lw * 2; c.strokeStyle = TRAZO; c.stroke();
    camino(); c.lineWidth = ancho * s; c.strokeStyle = '#a8693a'; c.stroke();
    c.save(); c.translate(-ancho * s * .18, 0); camino(); c.lineWidth = ancho * s * .35; c.strokeStyle = '#7d4824'; c.stroke(); c.restore();
    c.save(); c.translate(ancho * s * .2, 0); camino(); c.lineWidth = ancho * s * .18; c.strokeStyle = '#d39a62'; c.stroke(); c.restore();
  }
  function dibujarHonda(lw, capa, enHonda) {
    const c = ctx;
    const bolsa = enHonda ? { x: enHonda.x, y: enHonda.y } : null;
    // dirección del tirón para colocar el calcetín detrás de la pelota
    const dir = bolsa ? (() => { const dx = bolsa.x - HONDA.x, dy = bolsa.y - HONDA.y, l = Math.hypot(dx, dy); return l > .12 ? { x: dx / l, y: dy / l } : { x: 0, y: -1 }; })() : null;
    const atras = bolsa ? { x: bolsa.x + dir.x * R * .85, y: bolsa.y + dir.y * R * .85 } : null;
    const goma = (a, b, ancho) => {
      c.lineCap = 'round';
      const p = () => { c.beginPath(); c.moveTo(X(a.x), Y(a.y)); if (b) c.lineTo(X(b.x), Y(b.y)); else c.quadraticCurveTo(X((PUNTA_A.x + PUNTA_B.x) / 2), Y(Math.min(PUNTA_A.y, PUNTA_B.y) - .28), X(PUNTA_B.x), Y(PUNTA_B.y)); };
      p(); c.lineWidth = ancho * s + lw * 1.6; c.strokeStyle = TRAZO; c.stroke();
      p(); c.lineWidth = ancho * s; c.strokeStyle = '#e8485f'; c.stroke();
      p(); c.setLineDash([s * .1, s * .14]); c.lineWidth = ancho * s * .9; c.strokeStyle = '#fff3f0'; c.stroke(); c.setLineDash([]);
    };
    if (capa === 'atras') {
      palo(c, [{ x: 4.17, y: 0 }, { x: 4.15, y: 1.3 }, { x: PUNTA_A.x, y: PUNTA_A.y + .12 }], .26, lw);
      if (bolsa) {
        goma(PUNTA_A, atras, .15);
        // talón del calcetín detrás de la pelota
        c.save(); c.translate(X(atras.x), Y(atras.y)); c.rotate(Math.atan2(-dir.y, dir.x));
        c.beginPath(); c.ellipse(0, 0, R * s * .45, R * s * .95, 0, 0, 7); c.fillStyle = '#c23a52'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.stroke();
        c.restore();
      } else goma(PUNTA_A, null, .14);
    } else {
      if (bolsa) goma(PUNTA_B, atras, .15);
      palo(c, [{ x: 4.15, y: 1.3 }, { x: PUNTA_B.x, y: PUNTA_B.y + .1 }], .24, lw);
      // mordiscos de Briska en el palo
      c.fillStyle = TRAZO;
      [[4.16, .55, 1], [4.14, .95, -1], [4.35, 1.75, 1]].forEach(([x, y, l]) => { c.beginPath(); c.arc(X(x) + l * s * .12, Y(y), s * .05, 0, 7); c.fill(); });
      // nudos del calcetín en las puntas
      [PUNTA_A, PUNTA_B].forEach(p => { c.beginPath(); c.arc(X(p.x), Y(p.y), s * .11, 0, 7); c.fillStyle = '#e8485f'; c.fill(); c.lineWidth = lw * .8; c.strokeStyle = TRAZO; c.stroke(); });
    }
  }

  function dibujarBola(x, y, a, lw) {
    const c = ctx, r = R * s;
    c.save(); c.translate(X(x), Y(y));
    const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
    g.addColorStop(0, '#f6ffa6'); g.addColorStop(.45, '#d8ef46'); g.addColorStop(1, '#a7c21c');
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.rotate(-a);
    c.lineWidth = Math.max(1.5, r * .16); c.strokeStyle = '#fffdf2';
    c.beginPath(); c.arc(-r * 1.32, 0, r * .95, -1.2, 1.2); c.stroke();
    c.beginPath(); c.arc(r * 1.32, 0, r * .95, Math.PI - 1.2, Math.PI + 1.2); c.stroke();
    c.restore();
    c.fillStyle = '#ffffff99'; c.beginPath(); c.ellipse(-r * .38, -r * .42, r * .22, r * .13, -.6, 0, 7); c.fill();
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
    c.restore();
  }

  function dibujarPunteria() {
    const dx = HONDA.x - tiro.x, dy = HONDA.y - tiro.y, len = Math.hypot(dx, dy);
    if (len < .3) return;
    const k = Math.min(1, len / TIRON), v = VMAX * k, vx = dx / len * v, vy = dy / len * v;
    for (let i = 1; i <= 14; i++) {
      const t = i * .055, x = tiro.x + vx * t, y = tiro.y + vy * t - 5 * t * t;
      ctx.beginPath(); ctx.arc(X(x), Y(y), s * (.1 - i * .004), 0, 7);
      ctx.fillStyle = `rgba(255,255,255,${.95 - i * .05})`; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(36,26,46,${.5 - i * .03})`; ctx.stroke();
    }
  }

  function dibujarPieza(p, lw) {
    const c = ctx, q = p.body.getPosition(), a = p.body.getAngle(), w = p.w * s, h = p.h * s;
    c.save(); c.translate(X(q.x), Y(q.y)); c.rotate(-a);
    const dano = 1 - Math.max(0, p.hp) / p.m.hp;
    if (p.t === 'caja') caja(c, w, h, lw, dano);
    else if (p.t === 'libro') libro(c, w, h, lw, dano, p.c);
    else if (p.t === 'tabla') tabla(c, w, h, lw, dano);
    else if (p.t === 'cojin') cojin(c, w, h, lw, dano, p.c);
    else bote(c, w, h, lw, dano, p, a);
    if (p.golpe > 0) { c.globalAlpha = p.golpe * 2; c.fillStyle = '#fff'; rr(c, -w / 2, -h / 2, w, h, s * .1); c.fill(); c.globalAlpha = 1; }
    c.restore();
  }
  function grietas(c, w, h, dano, lw, color = '#3b2412') {
    if (dano < .3) return;
    c.strokeStyle = color; c.lineWidth = lw * .55; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-w * .5, -h * .1); c.lineTo(-w * .2, -h * .02); c.lineTo(-w * .08, h * .22); c.lineTo(w * .1, h * .3); c.stroke();
    if (dano > .6) { c.beginPath(); c.moveTo(w * .5, -h * .3); c.lineTo(w * .2, -h * .12); c.lineTo(w * .26, h * .08); c.moveTo(w * .2, -h * .12); c.lineTo(-w * .05, -h * .3); c.stroke(); }
  }
  function sombraCelda(c, w, h) {
    c.fillStyle = '#2b123018'; c.fillRect(-w / 2, -h / 2, w * .22, h); c.fillRect(-w / 2, h / 2 - h * .16, w, h * .16);
    c.fillStyle = '#ffffff30'; c.fillRect(-w / 2, -h / 2, w, Math.min(h * .14, s * .1));
  }
  function caja(c, w, h, lw, dano) {
    rr(c, -w / 2, -h / 2, w, h, s * .05); c.fillStyle = '#d6a064'; c.fill();
    c.save(); c.clip();
    sombraCelda(c, w, h);
    c.fillStyle = '#ecd29c'; c.fillRect(-w * .12, -h / 2, w * .24, h * .42);  // cinta de embalar
    c.strokeStyle = '#a8743f'; c.lineWidth = lw * .5; c.beginPath(); c.moveTo(-w / 2, -h * .08); c.lineTo(w / 2, -h * .08); c.stroke();
    // flechas «este lado arriba»
    c.strokeStyle = '#8a5a2e'; c.lineWidth = lw * .55; c.lineCap = 'round';
    [-.2, .05].forEach(dx => { c.beginPath(); c.moveTo(w * dx, h * .32); c.lineTo(w * dx, h * .08); c.moveTo(w * dx - w * .06, h * .15); c.lineTo(w * dx, h * .07); c.lineTo(w * dx + w * .06, h * .15); c.stroke(); });
    c.fillStyle = '#c0392b'; rr(c, w * .18, h * .1, w * .22, h * .2, s * .02); c.fill();  // etiqueta
    grietas(c, w, h, dano, lw);
    c.restore();
    rr(c, -w / 2, -h / 2, w, h, s * .05); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
  }
  function libro(c, w, h, lw, dano, k = 0) {
    const [col, osc] = LIBROS[k % LIBROS.length], de_pie = h > w;
    rr(c, -w / 2, -h / 2, w, h, s * .05); c.fillStyle = col; c.fill();
    c.save(); c.clip();
    sombraCelda(c, w, h);
    c.fillStyle = '#f2c54b';
    if (de_pie) { [-.36, -.28, .3].forEach(y => c.fillRect(-w / 2, h * y, w, h * .04)); c.fillStyle = '#fff3d6'; rr(c, -w * .3, -h * .14, w * .6, h * .3, s * .02); c.fill(); }
    else { [-.4, -.33, .36].forEach(x => c.fillRect(w * x, -h / 2, w * .035, h)); c.fillStyle = '#fff3d6'; rr(c, -w * .18, -h * .25, w * .36, h * .5, s * .02); c.fill(); }
    c.fillStyle = osc; c.globalAlpha = .4;
    if (de_pie) c.fillRect(w * .3, -h / 2, w * .2, h); else c.fillRect(-w / 2, h * .3, w, h * .2);
    c.globalAlpha = 1;
    grietas(c, w, h, dano, lw, '#1d0f0f');
    c.restore();
    rr(c, -w / 2, -h / 2, w, h, s * .05); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
  }
  function tabla(c, w, h, lw, dano) {
    rr(c, -w / 2, -h / 2, w, h, s * .04); c.fillStyle = '#c4874b'; c.fill();
    c.save(); c.clip();
    c.fillStyle = '#ffffff33'; c.fillRect(-w / 2, -h / 2, w, h * .28);
    c.fillStyle = '#2b123022'; c.fillRect(-w / 2, h * .2, w, h * .3);
    c.strokeStyle = '#8f5a2c'; c.lineWidth = Math.max(1, lw * .4);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-w / 2, -h * .2 + i * h * .18); c.bezierCurveTo(-w * .2, -h * .35 + i * h * .2, w * .1, h * .05 + i * h * .1, w / 2, -h * .15 + i * h * .16); c.stroke(); }
    c.beginPath(); c.ellipse(w * .18, 0, w * .05, h * .22, 0, 0, 7); c.stroke();
    c.fillStyle = '#5e5a66'; [-.44, .44].forEach(x => { c.beginPath(); c.arc(w * x, 0, s * .045, 0, 7); c.fill(); });
    grietas(c, w, h, dano, lw);
    c.restore();
    rr(c, -w / 2, -h / 2, w, h, s * .04); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
  }
  function cojin(c, w, h, lw, dano, k = 0) {
    const [col, osc] = COJINES[k % COJINES.length], b = Math.min(w, h) * .1;
    const forma = () => {
      c.beginPath(); c.moveTo(-w / 2 + b, -h / 2);
      c.quadraticCurveTo(0, -h / 2 - b * 1.1, w / 2 - b, -h / 2); c.quadraticCurveTo(w / 2 + b * .4, -h / 2 - b * .4, w / 2, -h / 2 + b);
      c.quadraticCurveTo(w / 2 + b * 1.1, 0, w / 2, h / 2 - b); c.quadraticCurveTo(w / 2 + b * .4, h / 2 + b * .4, w / 2 - b, h / 2);
      c.quadraticCurveTo(0, h / 2 + b * 1.1, -w / 2 + b, h / 2); c.quadraticCurveTo(-w / 2 - b * .4, h / 2 + b * .4, -w / 2, h / 2 - b);
      c.quadraticCurveTo(-w / 2 - b * 1.1, 0, -w / 2, -h / 2 + b); c.quadraticCurveTo(-w / 2 - b * .4, -h / 2 - b * .4, -w / 2 + b, -h / 2); c.closePath();
    };
    const g = c.createRadialGradient(w * .15, -h * .2, 1, 0, 0, Math.max(w, h) * .7);
    g.addColorStop(0, col); g.addColorStop(1, osc);
    forma(); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.fillStyle = '#ffffff40';
    for (let x = -w / 2 + w * .12; x < w / 2; x += w * .22) for (let y = -h / 2 + h * .14; y < h / 2; y += h * .26) { c.beginPath(); c.arc(x, y, s * .035, 0, 7); c.fill(); }
    c.strokeStyle = osc; c.lineWidth = lw * .5; c.lineCap = 'round';
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => { c.beginPath(); c.moveTo(i * w * .06, j * h * .06); c.quadraticCurveTo(i * w * .25, j * h * .12, i * w * .36, j * h * .34); c.stroke(); });
    if (dano > .35) { c.fillStyle = '#fff8ee'; c.beginPath(); c.ellipse(-w * .25, h * .2, w * .12, h * .06, .5, 0, 7); c.fill(); c.lineWidth = lw * .5; c.strokeStyle = TRAZO; c.stroke(); }
    c.restore();
    c.beginPath(); c.arc(0, 0, s * .07, 0, 7); c.fillStyle = '#ffe08a'; c.fill(); c.lineWidth = lw * .6; c.strokeStyle = TRAZO; c.stroke();
    forma(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
  }
  function bote(c, w, h, lw, dano, p, ang) {
    const jefe = p.t === 'jefe';
    const resp = 1 + Math.sin(tReloj * 2.4 + p.fase) * .025;
    c.scale(1, resp); c.translate(0, h * (1 - resp) * .5);
    const cuerpoH = h * .74, top = h / 2 - cuerpoH, cuello = w * .36;
    // tapón dosificador
    const tapa = jefe ? '#ffb02e' : '#f2f2f2';
    rr(c, -cuello / 2, -h / 2 + h * .1, cuello, top + h / 2 - h * .1 + s * .05, s * .03); c.fillStyle = tapa; c.fill(); c.lineWidth = lw * .9; c.strokeStyle = TRAZO; c.stroke();
    rr(c, -cuello * .25, -h / 2, cuello * .5, h * .12, s * .02); c.fill(); c.stroke();
    rr(c, -cuello * .25, -h / 2, cuello * 1.25, h * .07, s * .02); c.fill(); c.stroke();
    // cuerpo
    const [c1, c2] = jefe ? ['#a77ae6', '#6f43b3'] : ['#47d1c1', '#1f8f86'];
    const cuerpo = () => rr(c, -w / 2, top, w, cuerpoH, w * .3);
    const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, c2); g.addColorStop(.55, c1); g.addColorStop(1, c2);
    cuerpo(); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.fillStyle = '#ffffff55'; c.fillRect(w * .18, top + cuerpoH * .1, w * .09, cuerpoH * .5);
    // etiqueta con la pulga tachada
    const ey = top + cuerpoH * .58, eh = cuerpoH * .3;
    c.fillStyle = '#fff8ee'; c.fillRect(-w / 2, ey, w, eh);
    c.fillStyle = jefe ? '#ffb02e' : '#ff6f91'; c.fillRect(-w / 2, ey, w, eh * .18);
    c.fillStyle = '#7a3f1d'; c.beginPath(); c.ellipse(0, ey + eh * .6, eh * .17, eh * .23, 0, 0, 7); c.fill();
    c.strokeStyle = '#d6303f'; c.lineWidth = Math.max(1.5, lw * .5);
    c.beginPath(); c.arc(0, ey + eh * .6, eh * .33, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(-eh * .23, ey + eh * .37); c.lineTo(eh * .23, ey + eh * .83); c.stroke();
    if (dano > .3) { c.fillStyle = '#7b4fa055'; c.beginPath(); c.ellipse(-w * .22, top + cuerpoH * .42, w * .14, w * .1, 0, 0, 7); c.fill(); }
    c.restore();
    cuerpo(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
    // cara
    const fy = top + cuerpoH * .3, ex = w * .2, er = w * .155;
    const mx = mira.x - p.body.getPosition().x, my = mira.y - p.body.getPosition().y;
    const ml = Math.hypot(mx, my) || 1, cs = Math.cos(ang), sn = Math.sin(ang);
    const lx = (mx * cs + my * sn) / ml, ly = -(-mx * sn + my * cs) / ml;
    const cerrado = p.parpadeo < 0;
    [-1, 1].forEach(lado => {
      const x = lado * ex;
      if (cerrado || (dano > .55 && lado < 0)) {
        c.strokeStyle = TRAZO; c.lineWidth = lw * .7; c.beginPath();
        if (dano > .55 && lado < 0) { c.moveTo(x - er * .7, fy - er * .7); c.lineTo(x + er * .7, fy + er * .7); c.moveTo(x + er * .7, fy - er * .7); c.lineTo(x - er * .7, fy + er * .7); }
        else { c.moveTo(x - er, fy); c.quadraticCurveTo(x, fy + er * .6, x + er, fy); }
        c.stroke();
      } else {
        c.beginPath(); c.ellipse(x, fy, er, er * 1.15, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = lw * .6; c.strokeStyle = TRAZO; c.stroke();
        c.beginPath(); c.arc(x + lx * er * .45, fy + ly * er * .5, er * .48, 0, 7); c.fillStyle = TRAZO; c.fill();
        c.beginPath(); c.arc(x + lx * er * .45 + er * .15, fy + ly * er * .5 - er * .18, er * .14, 0, 7); c.fillStyle = '#fff'; c.fill();
      }
      // cejas de malo
      c.strokeStyle = TRAZO; c.lineWidth = lw * (jefe ? 1 : .8); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - lado * er * 1.1, fy - er * 1.75); c.lineTo(x + lado * er * .9, fy - er * 1.2); c.stroke();
    });
    // boca
    c.strokeStyle = TRAZO; c.lineWidth = lw * .7; c.beginPath();
    if (p.golpe > 0 || dano > .3) c.ellipse(0, fy + er * 2, er * .5, er * .4, 0, 0, 7);
    else { c.moveTo(-er * .9, fy + er * 1.75); c.quadraticCurveTo(0, fy + er * 2.5, er * 1.1, fy + er * 1.55); }
    c.stroke();
    if (jefe) {
      // bigote y gorro de ducha
      c.fillStyle = TRAZO;
      [-1, 1].forEach(l => { c.beginPath(); c.ellipse(l * er * .9, fy + er * 1.45, er * .95, er * .38, l * -.35, 0, 7); c.fill(); });
      const gy0 = top + s * .02;
      c.beginPath(); c.ellipse(0, gy0, w * .62, h * .2, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#ffb7cf'; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
      c.fillStyle = '#ffffff99'; [[-.3, -.08], [0, -.14], [.28, -.06], [-.1, -.04]].forEach(([a, b]) => { c.beginPath(); c.arc(w * a, gy0 + h * b, s * .045, 0, 7); c.fill(); });
      c.beginPath(); for (let i = 0; i <= 10; i++) { const x = -w * .64 + i * w * .128; c.arc(x, gy0, w * .064, Math.PI, 0, false); }
      c.fillStyle = '#ff8fb4'; c.fill(); c.lineWidth = lw * .6; c.stroke();
    }
  }

  function dibujarParts(lw) {
    const c = ctx;
    for (const q of parts) {
      const a = Math.max(0, Math.min(1, q.vida * 1.6)), x = X(q.x), y = Y(q.y), t = q.tam * s;
      c.globalAlpha = a;
      if (q.tipo === 'polvo') { c.fillStyle = '#fff8ee'; c.beginPath(); c.arc(x, y, t * (1.6 - q.vida * .6), 0, 7); c.fill(); }
      else if (q.tipo === 'bote' || q.tipo === 'jefe') {
        c.beginPath(); c.arc(x, y, t, 0, 7); c.fillStyle = '#d9f6ff66'; c.fill(); c.lineWidth = Math.max(1.5, lw * .45); c.strokeStyle = '#ffffff'; c.stroke();
        c.beginPath(); c.arc(x - t * .35, y - t * .35, t * .22, 0, 7); c.fillStyle = '#fff'; c.fill();
      } else {
        c.save(); c.translate(x, y); c.rotate(q.rot);
        if (q.tipo === 'cojin') { c.fillStyle = '#fffaf3'; c.beginPath(); c.ellipse(0, 0, t * 1.3, t * .45, 0, 0, 7); c.fill(); c.strokeStyle = '#c9bfb5'; c.lineWidth = 1; c.beginPath(); c.moveTo(-t * 1.3, 0); c.lineTo(t * 1.3, 0); c.stroke(); }
        else if (q.tipo === 'libro') { c.fillStyle = '#fffdf6'; c.fillRect(-t, -t * 1.3, t * 2, t * 2.6); c.strokeStyle = '#b9b2c4'; c.lineWidth = 1; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-t * .7, i * t * .6); c.lineTo(t * .7, i * t * .6); c.stroke(); } }
        else { c.fillStyle = q.tipo === 'caja' ? '#c48a50' : '#a8693a'; c.fillRect(-t, -t * .5, t * 2, t); c.strokeStyle = TRAZO; c.lineWidth = Math.max(1, lw * .4); c.strokeRect(-t, -t * .5, t * 2, t); }
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }

  function dibujarTextos() {
    const c = ctx; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const t of textos) {
      const k = t.v < .15 ? t.v / .15 : 1, a = t.v > .9 ? 1 - (t.v - .9) / .4 : 1;
      c.globalAlpha = Math.max(0, a);
      c.font = `${Math.round(s * .62 * t.tam * (.6 + .4 * k))}px Bangers, Fredoka, sans-serif`;
      c.lineWidth = Math.max(3, s * .14); c.strokeStyle = TRAZO; c.lineJoin = 'round';
      c.strokeText(t.t, X(t.x), Y(t.y)); c.fillStyle = t.c; c.fillText(t.t, X(t.x), Y(t.y));
    }
    c.globalAlpha = 1;
  }

  function decir(txt, dur) { bocadillo = { txt, t: dur }; }
  function dibujarBocadillo(lw) {
    if (!bocadillo) return;
    const c = ctx, cab = cabezaPulga();
    const fs = Math.max(12, Math.min(18, s * .42));
    c.font = `600 ${fs}px Fredoka, Nunito, sans-serif`;
    const tw = c.measureText(bocadillo.txt).width, pad = fs * .6, bw = tw + pad * 2, bh = fs * 2;
    const bx = Math.max(6, Math.min(W - bw - 6, cab.x - bw * .2)), by = Math.max(56, cab.y - bh - fs * .9);
    const a = Math.min(1, bocadillo.t * 3); c.globalAlpha = a;
    rr(c, bx, by, bw, bh, bh * .45); c.fillStyle = '#fff8ee'; c.fill(); c.lineWidth = lw; c.strokeStyle = TRAZO; c.stroke();
    c.beginPath(); c.moveTo(cab.x + fs * .2, by + bh - lw / 2); c.lineTo(cab.x, by + bh + fs * .8); c.lineTo(cab.x + fs * 1.1, by + bh - lw / 2); c.closePath();
    c.fillStyle = '#fff8ee'; c.fill(); c.stroke();
    c.fillRect(cab.x + fs * .2 + lw * .5, by + bh - lw * 1.5, fs * .9 - lw, lw * 2);
    c.fillStyle = TRAZO; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(bocadillo.txt, bx + pad, by + bh / 2 + 1);
    c.globalAlpha = 1;
  }

  // ---------- HUD ----------
  function hudBolas() {
    const n = NIVELES[N].bolas, el = $('pz-bolas');
    if (el.children.length !== n) el.innerHTML = '<i></i>'.repeat(n);
    [...el.children].forEach((e, i) => e.classList.toggle('gastada', i >= bolasQuedan));
  }
  function hudPuntos() { $('pz-puntos').textContent = puntos.toLocaleString('es-ES'); }
  function rotulo(t, sub) {
    const r = $('pz-rotulo'); r.hidden = true; void r.offsetWidth;
    r.innerHTML = ''; r.append(t); if (sub) { const sm = document.createElement('small'); sm.textContent = sub; r.append(sm); }
    r.hidden = false; clearTimeout(rotulo.t); rotulo.t = setTimeout(() => r.hidden = true, 2500);
  }

  // ---------- Entrada ----------
  const aMundo = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / s, y: (gy - (e.clientY - r.top)) / s }; };
  let ultimoK = 0;
  cv.addEventListener('pointerdown', e => {
    audio();
    if (estado !== 'listo') return;
    const p = aMundo(e);
    if (Math.hypot(p.x - HONDA.x, p.y - HONDA.y) > 2.6 && p.x > 7.2) return;
    cv.setPointerCapture(e.pointerId);
    tiro = { x: HONDA.x, y: HONDA.y, ox: p.x, oy: p.y };
    mover(e);
  });
  function mover(e) {
    if (!tiro) return;
    const p = aMundo(e);
    let dx = p.x - tiro.ox, dy = p.y - tiro.oy;
    const l = Math.hypot(dx, dy); if (l > TIRON) { dx *= TIRON / l; dy *= TIRON / l; }
    tiro.x = HONDA.x + dx; tiro.y = Math.max(R + .05, HONDA.y + dy);
    const k = Math.min(1, Math.hypot(tiro.x - HONDA.x, tiro.y - HONDA.y) / TIRON);
    if (Math.abs(k - ultimoK) > .12) { SON.estira(k); ultimoK = k; }
  }
  cv.addEventListener('pointermove', mover);
  cv.addEventListener('pointerup', () => { if (tiro) { disparar(tiro.x, tiro.y); ultimoK = 0; } });
  cv.addEventListener('pointercancel', () => { tiro = null; });

  // ---------- Botones y arranque ----------
  function pintarMudo() { $('pz-mudo').textContent = mudo ? '🔇' : '🔊'; }
  $('pz-mudo').onclick = () => { mudo = !mudo; try { localStorage.setItem('pz-mudo', mudo ? '1' : '0'); } catch { } pintarMudo(); };
  $('pz-otra').onclick = () => montar(N);
  $('pz-fin-otra').onclick = () => montar(N);
  const salir = () => {
    corriendo = false; mundo = null; juego.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
    location.reload();
  };
  $('pz-salir').onclick = salir; $('pz-fin-salir').onclick = salir;
  window.addEventListener('resize', () => { if (!juego.hidden) medir(); });

  async function empezar(n) {
    audio();
    juego.hidden = false; document.body.style.overflow = 'hidden';
    try { await juego.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { }
    try { await document.fonts?.load('40px Bangers'); } catch { }
    medir(); pintarMudo(); montar(n);
    if (!corriendo) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(bucle); }
  }
  document.querySelectorAll('button.pz-pant').forEach(b => b.onclick = () => empezar(Number(b.dataset.n) - 1));
  window.__pz = { empezar, estado: () => ({ estado, puntos, bolasQuedan, vivos: mundo ? vivos() : null }), disparar: (px, py) => { if (estado === 'listo') disparar(px, py); }, pantalla: (x, y) => ({ x: X(x), y: Y(y) }) };
})();
