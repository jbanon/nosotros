// Bripulgosa: salto cargado. La pulga sube por el pelo de Briska (lomo → collar → coronilla → oreja) antes de que la
// alcance la espuma del champú antipulgas, que sube sin parar. Mundo de 100 unidades de ancho, «y» hacia arriba.
// Mantener pulsado carga el salto; al soltar salta hacia el lado pulsado (izquierda, centro o derecha).
(() => {
  const $ = id => document.getElementById(id);
  const pantalla = $('bp-pantalla'), cv = $('bp-canvas');
  if (!pantalla || !cv) return;
  const g = cv.getContext('2d');
  const img = new Image(); img.src = '/img/briska/premios/bripulgosa.webp';

  // ---------- Ajustes ----------
  const AJ = {
    grav: 170, cargaMs: 850, vyMin: 42, vyMax: 104, vxMin: 14, vxMax: 46,
    oreja: 420, collar: 140, coronilla: 285,
    espumaBase: 2.6, espumaAcel: 0.012, espumaAlcance: 55, espumaRecupera: 0.09,
    castigo: 8, tam: 15,
  };
  const TRAMOS = [[0, 'El lomo'], [AJ.collar, 'El collar'], [AJ.coronilla, 'La coronilla'], [AJ.oreja, '¡La oreja!']];

  // ---------- Nivel (siempre el mismo, para que los récords se comparen) ----------
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function crearNivel() {
    const r = mulberry(2026);
    const P = [{ x: 50, y: 0, w: 100, tipo: 'suelo' }];
    let x = 50;
    const tramo = (y0, y1, o) => {
      let y = y0;
      for (;;) {
        y += o.dy[0] + r() * (o.dy[1] - o.dy[0]);
        if (y > y1 - 9) break;
        let nx, n = 0;
        do { nx = 12 + r() * 76; n++; } while (n < 50 && (Math.abs(nx - x) < 14 || Math.abs(nx - x) > o.maxDx));
        x = nx;
        const w = o.w[0] + r() * (o.w[1] - o.w[0]);
        const mueve = r() < o.mueve;
        const amp = mueve ? Math.min(8 + r() * 10, x - w / 2 - 2, 98 - w / 2 - x) : 0;
        P.push({ x, x0: x, y, w, tipo: mueve && amp > 3 ? 'mueve' : 'mechon', amp: Math.max(0, amp), fase: r() * 6.28, vel: 0.7 + r() * 0.7 });
      }
    };
    tramo(0, AJ.collar, { dy: [10, 14], w: [20, 28], maxDx: 40, mueve: 0 });
    P.push({ x: 50, y: AJ.collar, w: 100, tipo: 'collar' }); x = 50;
    tramo(AJ.collar, AJ.coronilla, { dy: [11, 15], w: [16, 24], maxDx: 42, mueve: 0.35 });
    P.push({ x: 50, y: AJ.coronilla, w: 64, tipo: 'coronilla' }); x = 50;
    tramo(AJ.coronilla, AJ.oreja, { dy: [12, 16], w: [13, 20], maxDx: 44, mueve: 0.5 });
    const lado = x < 50 ? 74 : 26;   // la oreja, al otro lado del último mechón
    P.push({ x: lado, y: AJ.oreja, w: 36, tipo: 'oreja' });
    return P;
  }
  const NIVEL = crearNivel();

  // ---------- Estado ----------
  let J = null, raf = 0, ultimo = 0, W = 0, H = 0, esc = 1, dpr = 1, camY = 0;
  function nuevo() {
    return {
      t: 0, castigo: 0, estado: 'juego', ck: 0, aviso: 0,
      p: { x: 50, y: 0, vx: 0, vy: 0, suelo: NIVEL[0], mira: 1, aterriza: 0 },
      carga: null, espuma: -30, tCk: 0, gotas: [], tGota: 3, burbujas: [],
    };
  }

  function medir() {
    const r = pantalla.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    esc = Math.min(W, 520) / 100;   // unidades → píxeles
  }
  const ox = () => (W - 100 * esc) / 2;            // margen lateral en pantallas anchas
  const aPx = (x, y) => [ox() + x * esc, H - (y - camY) * esc];
  const vista = () => H / esc;                       // alto visible en unidades

  // ---------- Sonido ----------
  let AC = null, ruido = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('bp-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('bp-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() {
    try {
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
    } catch { AC = null; }
  }
  const ok = () => AC && !mudo;
  function osc(f, dur, vol, tipo = 'sine', ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), gn = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function soplo(dur, tipo, f, vol, ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain();
    s.buffer = ruido; fl.type = tipo; fl.frequency.setValueAtTime(f, t); if (fFin) fl.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(gn); gn.connect(AC.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const S = {
    boing: c => osc(220 + 300 * c, 0.25, 0.18, 'triangle', 0, 700 + 700 * c),
    posa: () => osc(180, 0.08, 0.12, 'sine', 0, 90),
    refugio: () => [660, 880, 1100].forEach((f, i) => osc(f, 0.2, 0.1, 'sine', i * 0.08)),
    plof: () => { soplo(0.25, 'lowpass', 1200, 0.3, 0, 300); osc(600, 0.15, 0.1, 'sine', 0, 200); },
    burbuja: () => osc(400 + Math.random() * 500, 0.08, 0.06, 'sine', 0, 1200),
    banio: () => { soplo(0.9, 'lowpass', 2500, 0.5, 0, 200); [0, .1, .2, .3, .4].forEach(r => osc(300 + Math.random() * 600, 0.1, 0.08, 'sine', r, 1400)); },
    fiesta: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => osc(f, 0.3, 0.16, 'triangle', i * 0.12)),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Controles: mantener para cargar, soltar para saltar ----------
  const dirDe = clientX => { const r = cv.getBoundingClientRect(), k = (clientX - r.left) / r.width; return k < 0.36 ? -1 : k > 0.64 ? 1 : 0; };
  function cargar(dir) { if (!J || J.estado !== 'juego' || J.carga) return; audio(); J.carga = { dir, t0: performance.now() }; }
  function soltar() {
    if (!J || !J.carga) return;
    const c = J.carga; J.carga = null;
    const p = J.p;
    if (J.estado !== 'juego' || !p.suelo) return;
    const k = Math.max(0.12, Math.min(1, (performance.now() - c.t0) / AJ.cargaMs));
    p.vy = AJ.vyMin + (AJ.vyMax - AJ.vyMin) * k;
    p.vx = c.dir * (AJ.vxMin + (AJ.vxMax - AJ.vxMin) * k);
    if (c.dir) p.mira = c.dir;
    p.suelo = null;
    S.boing(k); vibra(8);
  }
  let dedo = null;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); dedo = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { } cargar(dirDe(e.clientX)); }, { passive: false });
  cv.addEventListener('pointermove', e => { if (e.pointerId === dedo && J?.carga) J.carga.dir = dirDe(e.clientX); });
  const fuera = e => { if (e.pointerId !== dedo) return; dedo = null; soltar(); };
  cv.addEventListener('pointerup', fuera); cv.addEventListener('pointercancel', fuera);
  const TECLAS = { ArrowLeft: -1, ArrowUp: 0, ' ': 0, ArrowRight: 1 };
  document.addEventListener('keydown', e => {
    if (pantalla.hidden || !(e.key in TECLAS)) return;
    e.preventDefault(); window.sueltaFoco?.();
    if (!e.repeat) { if (J?.carga) J.carga.dir = TECLAS[e.key]; else cargar(TECLAS[e.key]); }
  });
  document.addEventListener('keyup', e => { if (!pantalla.hidden && e.key in TECLAS) { e.preventDefault(); soltar(); } });

  // ---------- Bucle ----------
  function paso(ahora) {
    const dt = Math.min(0.033, (ahora - (ultimo || ahora)) / 1000); ultimo = ahora;
    if (J.estado !== 'pausa') actualizar(dt);
    dibujar(ahora / 1000);
    raf = requestAnimationFrame(paso);
  }

  function actualizar(dt) {
    const p = J.p;
    if (J.estado === 'juego') J.t += dt;
    // mechones que se mueven (y la pulga encima va con ellos)
    const t = J.t;
    for (const m of NIVEL) if (m.tipo === 'mueve') {
      const nx = m.x0 + Math.sin(m.fase + t * m.vel) * m.amp;
      if (p.suelo === m) p.x += nx - m.x;
      m.x = nx;
    }
    if (J.estado === 'mojada') {
      J.aviso -= dt;
      if (J.aviso <= 0) volverAlRefugio();
      return;
    }
    if (J.estado !== 'juego') return;
    // vuelo
    if (!p.suelo) {
      const yAntes = p.y;
      p.vy -= AJ.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 3) { p.x = 3; p.vx = -p.vx * 0.45; }
      if (p.x > 97) { p.x = 97; p.vx = -p.vx * 0.45; }
      if (p.vy <= 0) {
        let donde = null;
        for (const m of NIVEL) if (yAntes >= m.y - 0.01 && p.y <= m.y && Math.abs(p.x - m.x) <= m.w / 2 + 1.2 && (!donde || m.y > donde.y)) donde = m;
        if (donde) aterrizar(donde);
      }
    }
    // espuma: sube cada vez más deprisa y, si te alejas mucho, recupera terreno
    const hueco = p.y - J.espuma;
    J.tCk += dt;
    J.espuma += (AJ.espumaBase + AJ.espumaAcel * J.tCk * 10 + Math.max(0, hueco - AJ.espumaAlcance) * AJ.espumaRecupera) * dt;
    if (J.espuma >= p.y - 0.5) { mojada(); return; }
    if (hueco < 22 && Math.random() < dt * 4) S.burbuja();
    // gotas de agua en la cabeza
    if (p.y > AJ.coronilla - 20) {
      J.tGota -= dt;
      if (J.tGota <= 0) { J.tGota = 1.6 + Math.random() * 1.6; J.gotas.push({ x: 8 + Math.random() * 84, y: camY + vista() + 6, vy: -55 }); }
    }
    for (const gt of J.gotas) {
      gt.y += gt.vy * dt;
      if (!gt.fuera && Math.abs(gt.x - p.x) < 4 && gt.y - p.y < 10 && gt.y - p.y > -1) {
        gt.fuera = true; S.plof(); vibra(30);
        p.suelo = null; p.vx = (p.x < 50 ? 1 : -1) * (12 + Math.random() * 10); p.vy = 12;
      }
    }
    J.gotas = J.gotas.filter(gt => !gt.fuera && gt.y > J.espuma - 5);
    // cámara: la pulga a un tercio de la pantalla
    const objetivo = Math.max(-8, p.y - vista() * 0.36);
    camY += (objetivo - camY) * Math.min(1, dt * 4);
    pintaHud();
  }

  function aterrizar(m) {
    const p = J.p;
    p.suelo = m; p.y = m.y; p.vy = 0; p.vx = 0; p.aterriza = 0.18;
    S.posa();
    if (m.tipo === 'oreja') { ganar(); return; }
    const ck = m.tipo === 'collar' ? 1 : m.tipo === 'coronilla' ? 2 : 0;
    if (ck > J.ck) { J.ck = ck; J.tCk = 0; S.refugio(); avisar(ck === 1 ? '🏅 ¡El collar! Refugio' : '🎀 ¡La coronilla! Refugio', 1400); }
  }

  function mojada() {
    J.estado = 'mojada'; J.aviso = 1.7; J.carga = null; J.castigo += AJ.castigo;
    S.banio(); vibra([60, 40, 60]);
    avisar(`<b>¡Al baño! 🫧</b><small>Vuelves al ${J.ck === 0 ? 'principio' : J.ck === 1 ? 'collar' : 'la coronilla'} · +${AJ.castigo} s</small>`, 1700);
  }
  function volverAlRefugio() {
    const y = [0, AJ.collar, AJ.coronilla][J.ck], m = NIVEL.find(x => x.y === y && x.tipo !== 'mechon' && x.tipo !== 'mueve') || NIVEL[0];
    Object.assign(J.p, { x: 50, y, vx: 0, vy: 0, suelo: m });
    J.espuma = y - 34; J.tCk = 0; J.gotas = [];
    J.estado = 'juego';
  }

  async function ganar() {
    J.estado = 'fin';
    const total = Math.round(J.t + J.castigo);
    S.fiesta(); vibra([30, 60, 30, 60, 80]); confeti();
    avisar(`<b>¡A salvo en la oreja! 🐾</b><small>${reloj(total)}${J.castigo ? ` (con ${J.castigo} s de baños)` : ''}</small>`, 0, [
      ['Otra vez', () => empezar(), 'primario'], ['Salir', cerrar]]);
    const r = await window.marcaJuego?.('bripulgosa', total, true, 1800);
    if (r?.record) $('bp-aviso').insertAdjacentHTML('afterbegin', '<p class="bp-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) $('bp-aviso').querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${reloj(r.mejor)}`);
  }

  const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let hudClave = '';
  function pintaHud() {
    const p = J.p, total = J.t + J.castigo;
    const tramo = [...TRAMOS].reverse().find(([y]) => p.y >= y - 0.5)?.[1] || 'El lomo';
    const clave = `${Math.floor(total)}|${tramo}`;
    if (clave !== hudClave) { hudClave = clave; $('bp-tiempo').textContent = '⏱ ' + reloj(total); $('bp-tramo').textContent = tramo; }
    $('bp-alt-pulga').style.bottom = Math.max(0, Math.min(100, 100 * p.y / AJ.oreja)) + '%';
    $('bp-alt-espuma').style.height = Math.max(0, Math.min(100, 100 * J.espuma / AJ.oreja)) + '%';
  }

  function avisar(html, ms, botones) {
    const a = $('bp-aviso');
    a.innerHTML = `<div>${html}</div>`; a.hidden = false;
    for (const [t, fn, cl] of botones || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn adv-btn ' + (cl || ''); b.textContent = t; b.addEventListener('click', fn); a.appendChild(b); }
    clearTimeout(avisar.t);
    if (ms) avisar.t = setTimeout(() => { a.hidden = true; }, ms);
  }

  function confeti() {
    const colores = ['#fde047', '#fb923c', '#60a5fa', '#f472b6', '#fff'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.4 + Math.random() * 2.4 + 's'; s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.zIndex = 80; document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  // ---------- Dibujo ----------
  let patron = null;
  function pelo() {
    // textura de pelo negro de Briska (una vez)
    const c = document.createElement('canvas'); c.width = c.height = 140;
    const q = c.getContext('2d'), r = mulberry(7);
    q.fillStyle = '#1f1f23'; q.fillRect(0, 0, 140, 140);
    for (let i = 0; i < 90; i++) {
      const x = r() * 140, y = r() * 140, l = 10 + r() * 16, a = -1.9 + r() * 0.8;
      q.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,120,140'},${0.04 + r() * 0.07})`;
      q.lineWidth = 1 + r() * 1.6; q.lineCap = 'round';
      q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke();
    }
    return g.createPattern(c, 'repeat');
  }

  function dibujar(ts) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    patron ??= pelo();
    // fondo: pelo con paralaje
    g.save(); g.translate(0, (camY * esc * 0.5) % 140); g.fillStyle = patron; g.fillRect(0, -140, W, H + 280); g.restore();
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(76,29,149,.22)'); grad.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // bordes del lomo en pantallas anchas
    if (ox() > 1) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, ox(), H); g.fillRect(W - ox(), 0, ox(), H); }
    for (const m of NIVEL) dibujaPlataforma(m, ts);
    // gotas
    for (const gt of J.gotas) {
      const [x, y] = aPx(gt.x, gt.y), r = 1.6 * esc;
      g.fillStyle = '#7dd3fc'; g.beginPath(); g.moveTo(x, y - r * 2.2); g.quadraticCurveTo(x + r * 1.3, y, x, y + r); g.quadraticCurveTo(x - r * 1.3, y, x, y - r * 2.2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.2, r * 0.3, 0, 7); g.fill();
    }
    dibujaPulga(ts);
    dibujaEspuma(ts);
    // la espuma cerca: el borde se pone rojo
    const hueco = J.p.y - J.espuma;
    if (J.estado === 'juego' && hueco < 20) {
      const k = 1 - hueco / 20, v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(239,68,68,0)'); v.addColorStop(1, `rgba(239,68,68,${0.35 * k})`);
      g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
    // ayuda de controles al empezar
    if (J.t < 4 && J.estado === 'juego') {
      g.globalAlpha = Math.min(1, (4 - J.t) / 1.5) * 0.55;
      g.fillStyle = '#fff'; g.font = `800 ${Math.round(W / 14)}px system-ui`; g.textAlign = 'center';
      [['◀', W * 0.16], ['▲', W * 0.5], ['▶', W * 0.84]].forEach(([s, x]) => g.fillText(s, x, H - 30));
      g.globalAlpha = 1;
    }
  }

  function dibujaPlataforma(m, ts) {
    const [cx, y] = aPx(m.x, m.y), w = m.w * esc;
    if (y < -60 || y > H + 60) return;
    const x0 = cx - w / 2;
    if (m.tipo === 'suelo') {
      g.fillStyle = '#2a2a30'; g.fillRect(0, y, W, H - y + 10);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y, W, 3);
      return;
    }
    if (m.tipo === 'collar') {
      // collar rojo con tachuelas y la chapa
      g.fillStyle = '#b91c1c'; g.fillRect(0, y - 2, W, esc * 5);
      g.fillStyle = '#7f1d1d'; g.fillRect(0, y + esc * 5 - 4, W, 3);
      g.fillStyle = '#fde68a';
      for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i + 0.5) * W / 12, y + esc * 2.4, esc * 0.7, 0, 7); g.fill(); }
      const [tx] = aPx(50, 0);
      g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(tx, y + esc * 9, esc * 3.6, 0, 7); g.fill();
      g.strokeStyle = '#92400e'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#78350f'; g.font = `900 ${Math.round(esc * 1.9)}px system-ui`; g.textAlign = 'center'; g.fillText('BRISKA', tx, y + esc * 9.7);
      return;
    }
    if (m.tipo === 'oreja') {
      // la oreja de Briska: un gran lóbulo caído, negro, con el interior rosado; se entra por abajo
      const lado = m.x < 50 ? -1 : 1, e = esc;
      g.save(); g.translate(cx, y);
      g.fillStyle = '#121215';
      g.beginPath(); g.moveTo(-w / 2 - 6, 2);
      g.bezierCurveTo(-w / 2 - e * 5, -e * 22, -w * 0.25, -e * 44, lado * e * 5, -e * 50);
      g.bezierCurveTo(w * 0.45, -e * 42, w / 2 + e * 6, -e * 20, w / 2 + 6, 2);
      g.quadraticCurveTo(0, e * 5, -w / 2 - 6, 2); g.fill();
      const gr = g.createLinearGradient(0, -e * 40, 0, 0);
      gr.addColorStop(0, 'rgba(244,114,182,.08)'); gr.addColorStop(1, 'rgba(251,146,180,.6)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(-w * 0.3, -e * 1.5);
      g.bezierCurveTo(-w * 0.36, -e * 18, -w * 0.1, -e * 34, lado * e * 3, -e * 39);
      g.bezierCurveTo(w * 0.26, -e * 31, w * 0.33, -e * 16, w * 0.29, -e * 1.5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-w / 2 - 2, -e * 4); g.bezierCurveTo(-w / 2 - e * 4, -e * 22, -w * 0.25, -e * 42, lado * e * 5, -e * 48); g.stroke();
      g.restore();
      g.fillStyle = '#fde68a'; g.font = `800 ${Math.round(esc * 3)}px system-ui`; g.textAlign = 'center';
      g.fillText('¡La oreja!', cx, y - esc * 54 + Math.sin(ts * 3) * 3);
      return;
    }
    // mechón de pelo: una base y varios pelos curvados hacia arriba
    const e = esc, n = Math.max(3, Math.round(m.w / 4.5));
    const base = m.tipo === 'coronilla' ? '#3f3f46' : m.tipo === 'mueve' ? '#57463d' : '#2f2f36';
    const luz = m.tipo === 'mueve' ? '#8a6f5f' : '#5b5b66';
    g.fillStyle = base;
    g.beginPath(); g.ellipse(cx, y + e * 1.4, w / 2, e * 2, 0, 0, 7); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = x0 + ((i + 0.5) / n) * w, s1 = i % 2 ? 1 : -1, alto = e * (2.2 + ((i * 7) % 3) * 0.6);
      g.strokeStyle = i % 3 === 1 ? luz : base; g.lineWidth = e * 1.5;
      g.beginPath(); g.moveTo(px, y + e * 1.6); g.quadraticCurveTo(px + s1 * e * 1.2, y - alto * 0.4, px - s1 * e * 1.6, y - alto); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0 + w * 0.12, y + e * 0.4); g.quadraticCurveTo(cx, y - e * 0.6, x0 + w * 0.88, y + e * 0.4); g.stroke();
    if (m.tipo === 'coronilla') {
      g.fillStyle = '#ec4899'; g.font = `${Math.round(esc * 4)}px system-ui`; g.textAlign = 'center'; g.fillText('🎀', cx, y - e * 2.5);
    }
  }

  function dibujaPulga(ts) {
    const p = J.p;
    if (J.estado === 'mojada' && Math.floor(ts * 10) % 2) return;
    const [x, y] = aPx(p.x, p.y);
    let sx = 1, sy = 1;
    const k = J.carga ? Math.min(1, (performance.now() - J.carga.t0) / AJ.cargaMs) : 0;
    if (J.carga && p.suelo) { sy = 1 - 0.28 * k; sx = 1 + 0.16 * k; }
    else if (!p.suelo) { sy = 1.12; sx = 0.92; }
    if (p.aterriza > 0) { p.aterriza -= 1 / 60; sy *= 0.85; sx *= 1.12; }
    const t = AJ.tam * esc;
    g.save(); g.translate(x, y); g.scale((J.carga?.dir || p.mira) < 0 ? -sx : sx, sy);
    if (img.complete && img.naturalWidth) g.drawImage(img, -t / 2, -t * 1.02, t, t * img.naturalHeight / img.naturalWidth);
    else { g.fillStyle = '#c2410c'; g.beginPath(); g.arc(0, -t / 2, t / 3, 0, 7); g.fill(); }
    g.restore();
    // carga: arco y flecha de dirección
    if (J.carga && p.suelo) {
      const r = t * 0.75;
      g.lineWidth = 5; g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x, y - t * 0.5, r, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
      g.strokeStyle = k < 0.6 ? '#fde047' : k < 0.95 ? '#fb923c' : '#ef4444';
      g.beginPath(); g.arc(x, y - t * 0.5, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * k)); g.stroke();
      const d = J.carga.dir;
      g.fillStyle = '#fff'; g.font = `900 ${Math.round(t * 0.45)}px system-ui`; g.textAlign = 'center';
      g.fillText(d < 0 ? '◀' : d > 0 ? '▶' : '▲', x + d * t * 0.9, y - t * (d ? 0.4 : 1.35));
    }
  }

  function dibujaEspuma(ts) {
    const [, ye] = aPx(0, J.espuma);
    if (ye > H + 20) return;
    const top = Math.max(-20, ye);
    const gr = g.createLinearGradient(0, top - 10, 0, H);
    gr.addColorStop(0, 'rgba(255,255,255,.97)'); gr.addColorStop(0.25, 'rgba(224,242,254,.95)'); gr.addColorStop(1, 'rgba(147,197,253,.95)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, H + 5); g.lineTo(0, top);
    for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, top - 5 - Math.sin(x * 0.05 + ts * 2.4) * 4 - Math.sin(x * 0.13 + ts * 1.3) * 3);
    g.lineTo(W, H + 5); g.fill();
    // pompas
    const r = mulberry(Math.floor(ts * 2));
    for (let i = 0; i < 14; i++) {
      const bx = (i * 73 + ts * 18 * (i % 3 + 1)) % W, by = top - 4 + ((i * 37) % 28) - Math.sin(ts * 2 + i) * 4, br = 4 + (i % 4) * 3;
      g.strokeStyle = 'rgba(147,197,253,.8)'; g.lineWidth = 1.5; g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(bx - br * 0.35, by - br * 0.35, br * 0.25, 0, 7); g.fill();
    }
    if (H - top > 60) { g.fillStyle = 'rgba(30,64,175,.55)'; g.font = `900 ${Math.round(esc * 3.4)}px system-ui`; g.textAlign = 'center'; g.fillText('CHAMPÚ ANTIPULGAS', W / 2, Math.min(H - 16, top + 44)); }
    void r;
  }

  // ---------- Empezar y salir ----------
  function empezar() {
    audio();
    for (const m of NIVEL) if (m.tipo === 'mueve') m.x = m.x0;
    J = nuevo(); camY = -8; hudClave = '';
    $('bp-aviso').hidden = true;
    pantalla.hidden = false; document.body.classList.add('gl-jugando');
    medir();
    cancelAnimationFrame(raf); ultimo = 0; raf = requestAnimationFrame(paso);
  }
  function cerrar() {
    cancelAnimationFrame(raf); raf = 0; J = null;
    pantalla.hidden = true; document.body.classList.remove('gl-jugando');
    location.reload();   // para ver el récord nuevo en la portada
  }
  $('bp-empezar').addEventListener('click', empezar);
  $('bp-salir').addEventListener('click', () => { if (!J || J.estado === 'fin' || confirm('¿Salir? Se pierde esta subida.')) cerrar(); });
  addEventListener('resize', () => { if (!pantalla.hidden) medir(); });
  document.addEventListener('visibilitychange', () => { if (!J) return; if (document.hidden && J.estado === 'juego') J.estado = 'pausa'; else if (!document.hidden && J.estado === 'pausa') { J.estado = 'juego'; ultimo = 0; } });
  window.bripulgosa = { nivel: NIVEL, estado: () => J };   // para las pruebas
})();
