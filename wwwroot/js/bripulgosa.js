// Bripulgosa: salto cargado. Mantener pulsado carga el salto; al soltar salta hacia el lado pulsado (izquierda, centro o
// derecha). Tres pantallas con el mismo motor (física, controles, refugios, perseguidor) y cada una con su nivel, su cámara
// (vertical u horizontal), su perseguidor y sus elementos especiales:
//   1 «El baño»: sube por el pelo de Briska (lomo → collar → coronilla → oreja) huyendo de la espuma del champú.
//   2 «¡La aspiradora!»: cruza el salón (sofá, mantas, pelota, juguetes) hasta el plato de Briska, subiendo por la pata de la mesa.
//   3 «El paseo»: recorre el lomo de Briska de la cola a la cabeza, que se mece a cada paso, huyendo de la lengua de un perrazo del parque.
// Mundo en unidades (la pantalla 1 mide 100 de ancho), «y» hacia arriba.
(() => {
  const $ = id => document.getElementById(id);
  const pantalla = $('bp-pantalla'), cv = $('bp-canvas');
  if (!pantalla || !cv) return;
  const g = cv.getContext('2d');
  const img = new Image(); img.src = '/img/briska/premios/bripulgosa.webp';

  // ---------- Ajustes comunes (la física del salto es la misma en las tres pantallas) ----------
  const AJ = { grav: 170, cargaMs: 850, vyMin: 42, vyMax: 104, vxMin: 14, vxMax: 46, castigo: 8, tam: 15 };
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SOLIDOS = new Set(['puf', 'sofa', 'brazo', 'caja', 'cama', 'taburete']);   // bloques con lado: no se atraviesan
  const RELANZA = { cojin: p => { p.vy = 118; p.vx = (p.mira || 1) * Math.max(Math.abs(p.vx), 34); }, chirria: p => { p.vy = 116; p.vx = (p.mira || 1) * 22; } };

  // ---------- Nivel 1: el baño (semilla 2026; no se toca para que los récords sigan valiendo) ----------
  function crearNivel1() {
    const r = mulberry(2026), collar = 140, coronilla = 285, oreja = 420;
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
    tramo(0, collar, { dy: [10, 14], w: [20, 28], maxDx: 40, mueve: 0 });
    P.push({ x: 50, y: collar, w: 100, tipo: 'collar' }); x = 50;
    tramo(collar, coronilla, { dy: [11, 15], w: [16, 24], maxDx: 42, mueve: 0.35 });
    P.push({ x: 50, y: coronilla, w: 64, tipo: 'coronilla' }); x = 50;
    tramo(coronilla, oreja, { dy: [12, 16], w: [13, 20], maxDx: 44, mueve: 0.5 });
    const lado = x < 50 ? 74 : 26;   // la oreja, al otro lado del último mechón
    P.push({ x: lado, y: oreja, w: 36, tipo: 'oreja' });
    return P;
  }

  // ---------- Nivel 2: el salón (fijo, dibujado a mano) ----------
  const MESA_X = 585;   // a partir de aquí el camino sube por la pata (el progreso pasa a ser vertical)
  function crearNivel2() {
    const P = [{ x: 350, y: 0, w: 700, tipo: 'suelo' }];
    const add = o => P.push(o);
    // un puf como escalón: el sofá solo se alcanza con un salto casi a tope, y el puf lo deja a mano
    add({ x: 44, y: 11, w: 24, h: 11, tipo: 'puf' });
    // sofá: respaldo detrás, asiento sólido, brazos y dos cojines trampolín
    add({ x: 130, y: 46, w: 112, tipo: 'respaldo' });
    add({ x: 130, y: 24, w: 120, h: 24, tipo: 'sofa' });
    add({ x: 77, y: 34, w: 14, h: 12, tipo: 'brazo' }); add({ x: 183, y: 34, w: 14, h: 12, tipo: 'brazo' });
    add({ x: 108, y: 27, w: 16, tipo: 'cojin' }); add({ x: 152, y: 27, w: 16, tipo: 'cojin' });
    add({ x: 196, y: 62, w: 28, tipo: 'balda' });
    // mantas que ondulan por arriba y la pelota rodando por abajo
    [[235, 0], [275, 2.1], [315, 4.2]].forEach(([x, fase]) => add({ x, y: 30, y0: 30, w: 22, tipo: 'manta', amp: 7, fase, vel: 1.1 }));
    add({ x: 265, x0: 265, y: 18, w: 16, R: 9, tipo: 'pelota', amp: 38, fase: 0, vel: 0.55 });
    // el hueso que chirría lanza a la caja de juguetes, donde está el calcetín (refugio)
    add({ x: 352, y: 3, w: 14, tipo: 'chirria' });
    add({ x: 385, y: 36, w: 44, h: 36, tipo: 'caja' });
    add({ x: 385, y: 40, w: 18, tipo: 'calcetin' });
    // la cama de Briska (dormida, bosteza), el taburete y la mesa
    add({ x: 470, y: 12, w: 70, h: 12, tipo: 'cama' });
    // Del taburete a la pata de la mesa había un salto de 34 con 16 de subida (casi imposible, y contra la pared del taburete se rebotaba al suelo):
    // ahora el taburete es más bajo y ancho, y una pila de libros hace de escalón antes del primer nudo.
    add({ x: 527, y: 22, w: 38, h: 22, tipo: 'taburete' });
    add({ x: 568, y: 36, w: 22, tipo: 'libros' });
    [[603, 44], [621, 64], [603, 84], [621, 104]].forEach(([x, y]) => add({ x, y, w: 12, tipo: 'nudo' }));
    add({ x: 625, y: 120, w: 90, tipo: 'mesa' });
    add({ x: 650, y: 122, w: 26, tipo: 'plato' });
    P.migas = [[30, 0], [52, 0], [130, 46], [235, 44], [275, 44], [315, 44], [300, 0], [330, 0], [470, 12], [520, 0], [575, 0], [612, 84]].map(([x, y]) => ({ x, y: y + 3 }));
    P.L = 700;
    return P;
  }

  // ---------- Nivel 3: el lomo de Briska (semilla 2027) ----------
  const PERFIL3 = [[0, 6], [30, 8], [60, 18], [120, 18], [150, 13], [290, 13], [320, 26], [360, 30], [390, 40], [570, 40]];
  const perfil3 = x => { for (let i = 1; i < PERFIL3.length; i++) { const [xa, ya] = PERFIL3[i - 1], [xb, yb] = PERFIL3[i]; if (x <= xb) { const k = Math.max(0, (x - xa) / (xb - xa)); return ya + (yb - ya) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)); } } return 40; };
  function crearNivel3() {
    const r = mulberry(2027);
    const P = [];
    for (let a = 0; a < 540; a += 10) { const y = perfil3(a + 5); P.push({ x: a + 5, y, y0: y, w: 10, tipo: 'lomo' }); }   // el lomo, a trozos que siguen el perfil
    let x = 22;
    while (x < 496) {
      x += 16 + r() * 14;
      const w = 13 + r() * 8, alto = 7 + r() * 16, fuerte = r() < 0.36;
      if (Math.abs(x - 335) < 18 || x > 496) continue;   // sitio para el collar y para la cabeza
      const y = perfil3(x) + alto;
      P.push({ x, y, y0: y, w, tipo: fuerte ? 'fuerte' : 'mechon' });
    }
    P.push({ x: 335, y: 32, y0: 32, w: 26, tipo: 'collar' });
    P.push({ x: 526, y: 42, y0: 42, w: 22, tipo: 'nariz' });
    P.L = 570;
    return P;
  }

  // ---------- Las pantallas ----------
  const PANT = {
    1: {
      id: 'bripulgosa', nombre: 'El baño', horizontal: false, meta: 'oreja', nivel: crearNivel1, inicio: { x: 50, y: 0 },
      refugios: ['suelo', 'collar', 'coronilla'], nombresRefugio: ['principio', 'collar', 'la coronilla'],
      avisosRefugio: ['', '🏅 ¡El collar! Refugio', '🎀 ¡La coronilla! Refugio'],
      per: { base: 2.6, acel: 0.012, alcance: 55, recupera: 0.09, inicio: -30 }, progreso: p => p.y, total: 420,
      tramos: [[0, 'El lomo'], [140, 'El collar'], [285, 'La coronilla'], [420, '¡La oreja!']],
      pillada: ck => `<b>¡Al baño! 🫧</b><small>Vuelves al ${['principio', 'collar', 'la coronilla'][ck]} · +${AJ.castigo} s</small>`, castigos: 'baños',
      victoria: '¡A salvo en la oreja! 🐾', sonidoPillada: () => S.banio(),
    },
    2: {
      id: 'bripulgosa2', nombre: '¡La aspiradora!', horizontal: true, meta: 'plato', nivel: crearNivel2, inicio: { x: 12, y: 0 },
      refugios: ['suelo', 'calcetin'], avisosRefugio: ['', '🧦 ¡El calcetín perdido! Refugio'],
      per: { base: 4.6, acel: 0.008, alcance: 70, recupera: 0.08, inicio: -34 },
      progreso: p => p.x < MESA_X ? p.x : MESA_X + p.y, total: MESA_X + 122,
      tramos: [[0, 'La alfombra'], [64, 'El sofá'], [215, 'Las mantas'], [340, 'Los juguetes'], [440, 'La cama de Briska'], [530, 'La mesa'], [MESA_X + 122, '¡El plato!']],
      pillada: ck => `<b>¡Aspirada! 🌪️</b><small>Vuelves al ${['principio', 'calcetín'][ck]} · +${AJ.castigo} s</small>`, castigos: 'aspiradas',
      victoria: '¡A salvo en el plato! 🍖', sonidoPillada: () => S.aspirada(),
    },
    3: {
      id: 'bripulgosa3', nombre: 'El paseo', horizontal: true, meta: 'nariz', nivel: crearNivel3, inicio: { x: 10, y: perfil3(10) },
      refugios: ['lomo', 'collar'], avisosRefugio: ['', '🏅 ¡El collar! Refugio'],
      per: { base: 4.4, acel: 0.007, alcance: 70, recupera: 0.08, inicio: -34 }, progreso: p => p.x, total: 540,
      tramos: [[0, 'La cola'], [40, 'La grupa'], [130, 'El lomo'], [300, 'El cuello'], [380, 'La cabeza'], [526, '¡La nariz!']],
      pillada: ck => `<b>¡Lametón del perrazo! 👅</b><small>Vuelves al ${['principio', 'collar'][ck]} · +${AJ.castigo} s</small>`, castigos: 'lametones',
      victoria: '¡A salvo en la nariz! 🐽', sonidoPillada: () => S.lametazo(),
    },
  };
  let N = 1, PA = PANT[1], NIVEL = PA.nivel(), REF = [];
  function elegir(n) {
    N = n; PA = PANT[n]; NIVEL = PA.nivel();
    REF = PA.refugios.map((tipo, i) => { const m = NIVEL.find(x => x.tipo === tipo); return i === 0 ? { x: PA.inicio.x, y: PA.inicio.y, m } : { x: m.x, y: m.y0 ?? m.y, m }; });
    pantalla.classList.toggle('bp-h', PA.horizontal);
  }
  elegir(1);

  // ---------- Estado ----------
  let J = null, raf = 0, ultimo = 0, W = 0, H = 0, esc = 1, dpr = 1, camY = 0, camX = 0, temblor = 0;
  function nuevo() {
    return {
      t: 0, castigo: 0, estado: 'juego', ck: 0, aviso: 0,
      p: { x: PA.inicio.x, y: PA.inicio.y, vx: 0, vy: 0, suelo: REF[0].m, mira: 1, aterriza: 0 },
      carga: null, espuma: PA.per.inicio, tCk: 0, gotas: [], tGota: 3,
      migas: (NIVEL.migas || []).map(m => ({ ...m })), viento: { t: 7, fase: 'espera' }, bostezo: 0,
      ramas: [], tRama: 5, charco: { t: 9, fase: 'espera' }, mano: { t: 13, fase: 'espera' }, paso: 0, tZumba: 0,
    };
  }

  function medir() {
    const r = pantalla.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    esc = PA.horizontal ? Math.min(W, 600) / 120 : Math.min(W, 520) / 100;   // unidades → píxeles
  }
  const ox = () => PA.horizontal ? 0 : (W - 100 * esc) / 2;   // margen lateral en pantallas anchas (pantalla 1)
  const aPx = (x, y) => [ox() + (x - camX) * esc, H - (y - camY) * esc];
  const vista = () => H / esc;                                // alto visible en unidades
  const vistaX = () => W / esc;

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
    // pantalla 2
    zumba: () => { osc(88, 0.5, 0.05, 'sawtooth'); soplo(0.5, 'bandpass', 320, 0.08); },
    aspirada: () => { soplo(1.1, 'lowpass', 900, 0.5, 0, 150); osc(420, 0.7, 0.12, 'sawtooth', 0, 60); },
    muelle: () => osc(300, 0.35, 0.2, 'triangle', 0, 1500),
    chirrido: () => { osc(1900, 0.12, 0.12, 'square', 0, 1200); osc(1500, 0.14, 0.1, 'square', 0.12, 2300); },
    miga: () => { osc(900, 0.06, 0.1, 'square', 0, 1300); osc(1300, 0.06, 0.08, 'square', 0.06, 1800); },
    bostezo: () => { soplo(1.4, 'lowpass', 700, 0.22, 0, 250); osc(220, 1.2, 0.07, 'sine', 0, 140); },
    golpe: () => { soplo(0.18, 'lowpass', 500, 0.3); osc(140, 0.2, 0.15, 'triangle', 0, 60); },
    // pantalla 3
    lametazo: () => { osc(260, 0.35, 0.16, 'sine', 0, 620); soplo(0.5, 'lowpass', 1500, 0.3, 0.1, 300); osc(500, 0.25, 0.12, 'sine', 0.3, 200); },
    rama: () => soplo(0.3, 'highpass', 1800, 0.18, 0, 500),
    sacude: () => [0, .08, .16, .24, .32, .4, .48].forEach(r => soplo(0.08, 'bandpass', 500 + Math.random() * 300, 0.18, r)),
    mano: () => { soplo(0.25, 'lowpass', 400, 0.35); osc(90, 0.3, 0.2, 'sine', 0, 40); },
    paso: () => soplo(0.07, 'lowpass', 500, 0.06),
    aviso: () => [880, 660].forEach((f, i) => osc(f, 0.12, 0.08, 'square', i * 0.14)),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Controles: mantener para cargar, soltar para saltar ----------
  const dirDe = clientX => { const r = cv.getBoundingClientRect(), k = (clientX - r.left) / r.width; return k < 0.36 ? -1 : k > 0.64 ? 1 : 0; };
  function cargar(dir) { if (!J || J.estado !== 'juego' || J.carga || J.p.aplastada > 0) return; audio(); J.carga = { dir, t0: performance.now() }; }
  function soltar() {
    if (!J || !J.carga) return;
    const c = J.carga; J.carga = null;
    const p = J.p;
    if (J.estado !== 'juego' || !p.suelo || p.aplastada > 0) return;
    const k = Math.max(0.12, Math.min(1, (performance.now() - c.t0) / AJ.cargaMs));
    saltar(p, c.dir, k);
    S.boing(k); vibra(8);
  }
  function saltar(p, dir, k) {
    p.vy = AJ.vyMin + (AJ.vyMax - AJ.vyMin) * k;
    p.vx = dir * (AJ.vxMin + (AJ.vxMax - AJ.vxMin) * k);
    if (dir) p.mira = dir;
    p.suelo = null;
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

  // Coloca las plataformas que se mueven en el instante t (la pulga encima va con ellas). fijo = -1/0/1 fuerza el seno
  // (para las pruebas de alcance en las posiciones extremas).
  function mover(t, p, fijo) {
    const sen = (fase, vel) => fijo === undefined ? Math.sin(fase + t * vel) : fijo;
    const bob = N === 3 ? 2.2 * sen(0, 7.4) : 0;
    for (const m of NIVEL) {
      m.yAnt = m.y;
      if (m.tipo === 'mueve' || m.tipo === 'pelota') { const nx = m.x0 + sen(m.fase, m.vel) * m.amp; if (p && p.suelo === m) p.x += nx - m.x; m.x = nx; }
      if (m.tipo === 'manta') m.y = m.y0 + sen(m.fase, m.vel) * m.amp;
      else if (N === 3) m.y = m.y0 + bob;
      if (p && p.suelo === m && m.y !== m.yAnt) p.y += m.y - m.yAnt;
    }
  }

  // Un paso de vuelo con la misma física para el juego y para las pruebas: devuelve la plataforma donde aterriza, o null.
  function volar(p, dt) {
    const yAntes = p.y, L = NIVEL.L || 100;
    p.vy -= AJ.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 3) { p.x = 3; p.vx = -p.vx * 0.45; }
    if (p.x > L - 3) { p.x = L - 3; p.vx = -p.vx * 0.45; }
    for (const m of NIVEL) if (m.h && SOLIDOS.has(m.tipo) && p.y < m.y - 0.3 && p.y > m.y - m.h - 10 && Math.abs(p.x - m.x) < m.w / 2 + 2) {
      p.x = m.x + Math.sign(p.x - m.x || -1) * (m.w / 2 + 2); p.vx = -p.vx * 0.2;
    }
    if (N === 3) {   // dentro del pelo no se puede estar: se sube hasta el lomo
      const yL = perfil3(p.x) + (NIVEL[0].y - NIVEL[0].y0);
      if (p.y < yL) { p.y = yL; return NIVEL.find(m => m.tipo === 'lomo' && Math.abs(p.x - m.x) <= m.w / 2) || NIVEL[0]; }
    }
    if (p.vy > 0) return null;
    let donde = null;
    for (const m of NIVEL) if (yAntes >= (m.yAnt ?? m.y) - 0.01 && p.y <= m.y && Math.abs(p.x - m.x) <= m.w / 2 + 1.2 && (!donde || m.y > donde.y)) donde = m;
    return donde;
  }

  function actualizar(dt) {
    const p = J.p;
    if (J.estado === 'juego') J.t += dt;
    mover(J.t, p);
    if (J.estado === 'mojada') {
      J.aviso -= dt;
      if (J.aviso <= 0) volverAlRefugio();
      return;
    }
    if (J.estado !== 'juego') return;
    // vuelo
    if (!p.suelo) {
      if (J.viento.fase === 'sopla') p.vx -= 30 * dt;
      const donde = volar(p, dt);
      if (donde) aterrizar(donde);
    }
    // perseguidor: avanza cada vez más deprisa y, si te alejas mucho, recupera terreno
    const pr = PA.progreso(p), per = PA.per, hueco = pr - J.espuma;
    J.tCk += dt;
    J.espuma += (per.base + per.acel * J.tCk * 10 + Math.max(0, hueco - per.alcance) * per.recupera) * dt;
    if (J.espuma >= pr - 0.5) { pillada(); return; }
    if (N === 1) extras1(dt, hueco); else if (N === 2) extras2(dt, hueco); else extras3(dt, hueco);
    // cámara: la pulga a un tercio de la pantalla (vertical) o a un 38 % del borde izquierdo (horizontal)
    if (PA.horizontal) {
      const ox2 = Math.max(0, Math.min(NIVEL.L - vistaX(), p.x - vistaX() * 0.38));
      camX += (ox2 - camX) * Math.min(1, dt * 5);
      const oy = Math.max(N === 3 ? -48 : -40, p.y - vista() * 0.42);
      camY += (oy - camY) * Math.min(1, dt * 4);
    } else {
      const objetivo = Math.max(-8, p.y - vista() * 0.36);
      camY += (objetivo - camY) * Math.min(1, dt * 4);
    }
    if (temblor > 0) temblor -= dt;
    pintaHud();
  }

  // Pantalla 1: gotas en la cabeza y pompas cuando la espuma se acerca
  function extras1(dt, hueco) {
    const p = J.p;
    if (hueco < 22 && Math.random() < dt * 4) S.burbuja();
    if (p.y > 285 - 20) {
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
  }

  // Pantalla 2: migas, bostezo de Briska (viento), pelota que empuja, zumbido de la aspiradora
  function extras2(dt, hueco) {
    const p = J.p;
    for (const m of J.migas) if (!m.cogida && Math.abs(m.x - p.x) < 5 && Math.abs(m.y - p.y - 4) < 7) { m.cogida = true; J.castigo -= 1; S.miga(); avisar('🍪 ¡Miga! −1 s', 700); }
    const v = J.viento; v.t -= dt;
    if (v.t <= 0) {
      if (v.fase === 'espera') { v.fase = 'aviso'; v.t = 1.5; avisar('😮 Briska va a bostezar… ¡no saltes!', 1500); S.aviso(); }
      else if (v.fase === 'aviso') { v.fase = 'sopla'; v.t = 1.4; S.bostezo(); }
      else { v.fase = 'espera'; v.t = 7 + Math.random() * 5; }
    }
    const b = NIVEL.find(m => m.tipo === 'pelota');
    if (p.suelo && p.suelo.tipo === 'suelo' && Math.abs(p.x - b.x) < b.R + 3) {
      p.suelo = null; p.vx = Math.sign(p.x - b.x || 1) * 30; p.vy = 34; S.golpe(); vibra(25); avisar('⚽ ¡La pelota!', 800);
    }
    J.tZumba -= dt;
    if (hueco < 40 && J.tZumba <= 0) { J.tZumba = 0.45; S.zumba(); }
  }

  // Pantalla 3: ramas que barren, charcos (sacudida), la mano que acaricia y el paso de Briska
  function extras3(dt, hueco) {
    const p = J.p, suelo = p.suelo;
    const pasoNuevo = Math.floor(J.t * 7.4 / 6.283);
    if (pasoNuevo !== J.paso) { J.paso = pasoNuevo; S.paso(); }
    // ramas
    J.tRama -= dt;
    if (J.tRama <= 0) { J.tRama = 5.5 + Math.random() * 3.5; J.ramas.push({ x: camX + vistaX() + 14, v: 40 + Math.random() * 10 }); }
    for (const r of J.ramas) {
      r.x -= r.v * dt; r.y = perfil3(r.x) + (NIVEL[0].y - NIVEL[0].y0) + 3;
      if (!r.dio && Math.abs(r.x - p.x) < 7 && p.y < r.y + 6 && p.y > r.y - 9 && J.estado === 'juego') {
        r.dio = true; p.suelo = null; p.vx = -32; p.vy = 26; S.rama(); vibra(30); avisar('🌿 ¡Rama!', 800);
      }
    }
    J.ramas = J.ramas.filter(r => r.x > camX - 30);
    // charco → sacudida
    const c = J.charco; c.t -= dt;
    if (c.t <= 0) {
      if (c.fase === 'espera') { c.fase = 'aviso'; c.t = 2.4; avisar('💦 ¡Charco! Salta a un mechón dorado ✋ o al collar', 2200); S.aviso(); }
      else if (c.fase === 'aviso') { c.fase = 'sacude'; c.t = 1.1; S.sacude(); vibra([40, 30, 40, 30, 40]); temblor = 1.1; }
      else { c.fase = 'espera'; c.t = 10 + Math.random() * 5; }
    }
    if (c.fase === 'sacude' && suelo) {
      if (suelo.tipo === 'fuerte' || suelo.tipo === 'collar') { if (!c.agarrada) { c.agarrada = true; avisar('✋ ¡Bien agarrada!', 1000); S.refugio(); } }
      else { p.suelo = null; p.vx = -42; p.vy = 52; avisar('🫨 ¡Sacudida! Sales volando', 1000); vibra(60); }
    }
    if (c.fase !== 'sacude') c.agarrada = false;
    if (p.aplastada > 0) p.aplastada -= dt;
    // la mano que acaricia
    const m = J.mano; m.t -= dt;
    if (m.t <= 0) {
      if (m.fase === 'espera') { m.fase = 'sombra'; m.t = 1.6; m.x = Math.min(NIVEL.L - 40, p.x + 14); m.w = 40; avisar('🖐 ¡Una mano! Sal de la sombra', 1500); S.aviso(); }
      else if (m.fase === 'sombra') { m.fase = 'baja'; m.t = 0.55; }
      else if (m.fase === 'baja') { m.fase = 'posa'; m.t = 0.6; S.mano(); vibra(40); }
      else if (m.fase === 'posa') { m.fase = 'sube'; m.t = 0.7; }
      else { m.fase = 'espera'; m.t = 9 + Math.random() * 5; }
    }
    if (m.fase === 'baja' || m.fase === 'posa') {
      const base = perfil3(m.x) + 2, alto = m.fase === 'posa' ? base : base + 60 * (m.t / 0.55);
      if (Math.abs(p.x - m.x) < m.w / 2 && p.y < alto - 6 && !m.aplasto) {
        m.aplasto = true; p.aplastada = 1.6; J.carga = null; p.vx = 0;
        if (!p.suelo) p.vy = Math.min(p.vy, -60);   // en el aire: la mano la clava contra el lomo
        S.golpe(); avisar('🫓 ¡Aplastada! Te quedas plana un momento…', 1600); vibra([80, 40, 80]); temblor = 0.4;
      }
    } else m.aplasto = false;
    if (hueco < 30 && Math.random() < dt * 1.5) S.burbuja();
  }

  function aterrizar(m) {
    const p = J.p;
    p.suelo = m; p.y = m.y; p.vy = 0; p.aterriza = 0.18;
    if (RELANZA[m.tipo]) { RELANZA[m.tipo](p); p.suelo = null; (m.tipo === 'cojin' ? S.muelle : S.chirrido)(); vibra(15); m.rebota = 0.3; return; }
    p.vx = 0;
    S.posa();
    if (m.tipo === PA.meta) { ganar(); return; }
    const ck = PA.refugios.indexOf(m.tipo);
    if (ck > J.ck) { J.ck = ck; J.tCk = 0; S.refugio(); avisar(PA.avisosRefugio[ck], 1400); }
  }

  function pillada() {
    J.estado = 'mojada'; J.aviso = 1.7; J.carga = null; J.castigo += AJ.castigo;
    PA.sonidoPillada(); vibra([60, 40, 60]);
    avisar(PA.pillada(J.ck), 1700);
  }
  function volverAlRefugio() {
    mover(J.t, null);
    const r = REF[J.ck];
    Object.assign(J.p, { x: r.x, y: r.m.y, vx: 0, vy: 0, suelo: r.m });
    J.espuma = PA.progreso(J.p) - 34; J.tCk = 0; J.gotas = []; J.ramas = [];
    J.estado = 'juego';
  }

  async function ganar() {
    J.estado = 'fin';
    const total = Math.max(1, Math.round(J.t + J.castigo));
    S.fiesta(); vibra([30, 60, 30, 60, 80]); confeti();
    const migas = J.migas.filter(m => m.cogida).length;
    const extra = J.castigo > 0 ? ` (con ${J.castigo} s de ${PA.castigos})` : migas ? ` (${migas} migas: −${migas} s)` : '';
    const botones = [['Otra vez', () => empezar(), 'primario']];
    const sig = document.querySelector(`.bp-tarj[data-n="${N + 1}"]`);
    if (sig) botones.push([`Pantalla ${N + 1} →`, () => { location.hash = '#' + (N + 1); cerrar(); }]);
    botones.push(['Salir', cerrar]);
    avisar(`<b>${PA.victoria}</b><small>${reloj(total)}${extra}</small>`, 0, botones);
    const r = await window.marcaJuego?.(PA.id, total, true, 1800);
    if (r?.record) $('bp-aviso').insertAdjacentHTML('afterbegin', '<p class="bp-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) $('bp-aviso').querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${reloj(r.mejor)}`);
  }

  const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let hudClave = '';
  function pintaHud() {
    const pr = PA.progreso(J.p), total = J.t + J.castigo;
    const tramo = [...PA.tramos].reverse().find(([y]) => pr >= y - 0.5)?.[1] || PA.tramos[0][1];
    const clave = `${Math.floor(total)}|${tramo}`;
    if (clave !== hudClave) { hudClave = clave; $('bp-tiempo').textContent = '⏱ ' + reloj(Math.max(0, total)); $('bp-tramo').textContent = tramo; }
    const kp = Math.max(0, Math.min(100, 100 * pr / PA.total)) + '%', ke = Math.max(0, Math.min(100, 100 * J.espuma / PA.total)) + '%';
    if (PA.horizontal) { $('bp-alt-pulga').style.left = kp; $('bp-alt-espuma').style.width = ke; }
    else { $('bp-alt-pulga').style.bottom = kp; $('bp-alt-espuma').style.height = ke; }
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
  const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  function dibujar(ts) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (temblor > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    patron ??= pelo();
    if (N === 1) fondo1(); else if (N === 2) fondo2(ts); else fondo3(ts);
    for (const m of NIVEL) dibujaPlataforma(m, ts);
    if (N === 1) {
      for (const gt of J.gotas) {
        const [x, y] = aPx(gt.x, gt.y), r = 1.6 * esc;
        g.fillStyle = '#7dd3fc'; g.beginPath(); g.moveTo(x, y - r * 2.2); g.quadraticCurveTo(x + r * 1.3, y, x, y + r); g.quadraticCurveTo(x - r * 1.3, y, x, y - r * 2.2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.2, r * 0.3, 0, 7); g.fill();
      }
    } else if (N === 2) dibujaExtras2(ts); else dibujaExtras3(ts);
    dibujaPulga(ts);
    if (N === 1) dibujaEspuma(ts); else if (N === 2) dibujaAspiradora(ts); else dibujaLengua(ts);
    // el perseguidor cerca: el borde se pone rojo
    const hueco = PA.progreso(J.p) - J.espuma;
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

  // --- fondos ---
  function fondo1() {
    g.save(); g.translate(0, (camY * esc * 0.5) % 140); g.fillStyle = patron; g.fillRect(0, -140, W, H + 280); g.restore();
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(76,29,149,.22)'); grad.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    if (ox() > 1) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, ox(), H); g.fillRect(W - ox(), 0, ox(), H); }
  }

  function fondo2(ts) {
    const e = esc, [, ySuelo] = aPx(0, 0);
    // pared con rodapié, cuadros y ventana; suelo de madera
    const gr = g.createLinearGradient(0, 0, 0, ySuelo);
    gr.addColorStop(0, '#f6e7c8'); gr.addColorStop(1, '#e8cfa0');
    g.fillStyle = gr; g.fillRect(0, 0, W, ySuelo);
    g.fillStyle = 'rgba(180,120,70,.12)';
    for (let x = ((-camX * e * 0.6) % (18 * e)); x < W; x += 18 * e) g.fillRect(x, 0, 6 * e, ySuelo);
    const [xv, yv] = aPx(240, 112);
    rrect(xv - e * 2, yv - e * 2, e * 64, e * 52, 4); g.fillStyle = '#fff'; g.fill();
    const cielo = g.createLinearGradient(0, yv, 0, yv + e * 48); cielo.addColorStop(0, '#7dd3fc'); cielo.addColorStop(1, '#bae6fd');
    g.fillStyle = cielo; g.fillRect(xv, yv, e * 60, e * 48);
    g.fillStyle = '#fff'; g.fillRect(xv + e * 29, yv, e * 2, e * 48); g.fillRect(xv, yv + e * 22, e * 60, e * 2);
    g.fillStyle = '#fde68a'; g.beginPath(); g.arc(xv + e * 48, yv + e * 10, e * 5, 0, 7); g.fill();
    g.fillStyle = '#dc2626'; g.fillRect(xv - e * 8, yv - e * 4, e * 8, e * 56); g.fillRect(xv + e * 60, yv - e * 4, e * 8, e * 56);
    // techo con lámparas, reloj y árbol de Navidad
    const [, yt] = aPx(0, 200);
    g.fillStyle = '#e2d3b3'; g.fillRect(0, yt - e * 4, W, e * 4); g.fillStyle = '#efe4cc'; g.fillRect(0, 0, W, Math.max(0, yt - e * 4));
    [300, 600].forEach(x => { const [lx] = aPx(x, 0); g.strokeStyle = '#78350f'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, yt); g.lineTo(lx, yt + e * 40); g.stroke(); g.fillStyle = '#fbbf24'; g.beginPath(); g.moveTo(lx - e * 8, yt + e * 50); g.lineTo(lx - e * 4, yt + e * 40); g.lineTo(lx + e * 4, yt + e * 40); g.lineTo(lx + e * 8, yt + e * 50); g.fill(); g.fillStyle = 'rgba(253,224,71,.25)'; g.beginPath(); g.ellipse(lx, yt + e * 56, e * 18, e * 7, 0, 0, 7); g.fill(); });
    { const [rx, ry] = aPx(430, 118); g.fillStyle = '#fff'; g.beginPath(); g.arc(rx, ry, e * 7, 0, 7); g.fill(); g.strokeStyle = '#1e293b'; g.lineWidth = 3; g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx, ry - e * 5); g.moveTo(rx, ry); g.lineTo(rx + e * 3.5, ry + e * 1.5); g.stroke(); }
    { const [ax, ay] = aPx(214, 0); g.fillStyle = '#78350f'; g.fillRect(ax - e * 2, ay - e * 6, e * 4, e * 6); [[0, 30, 22], [12, 24, 16], [24, 18, 11]].forEach(([dy, w, h]) => { g.fillStyle = dy ? '#15803d' : '#166534'; g.beginPath(); g.moveTo(ax - w / 2 * e, ay - e * (6 + dy)); g.lineTo(ax, ay - e * (6 + dy + h)); g.lineTo(ax + w / 2 * e, ay - e * (6 + dy)); g.fill(); }); g.fillStyle = '#fde047'; g.beginPath(); g.arc(ax, ay - e * 42, e * 2, 0, 7); g.fill(); ['#ef4444', '#3b82f6', '#f472b6', '#fbbf24', '#ef4444'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(ax + (i - 2) * e * 4.5, ay - e * (10 + (i % 2) * 9 + (i === 2 ? 6 : 0)), e * 1.3, 0, 7); g.fill(); }); }
    // cuadros
    [[40, 80, 16, 14, '#94a3b8'], [120, 92, 22, 16, '#fca5a5'], [500, 86, 18, 20, '#86efac']].forEach(([x, y, w, h, c]) => {
      const [px, py] = aPx(x, y); g.fillStyle = '#78350f'; g.fillRect(px - 3, py - 3, w * e + 6, h * e + 6); g.fillStyle = c; g.fillRect(px, py, w * e, h * e);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(px + w * e / 2, py + h * e * 0.6, w * e * 0.18, 0, 7); g.fill();
    });
    // rodapié y suelo
    g.fillStyle = '#c9a26b'; g.fillRect(0, ySuelo - e * 3, W, e * 3);
    g.fillStyle = '#8b5a2b'; g.fillRect(0, ySuelo, W, H - ySuelo);
    g.fillStyle = 'rgba(0,0,0,.18)';
    for (let x = ((-camX * e) % (30 * e)); x < W; x += 30 * e) g.fillRect(x, ySuelo, 2, H - ySuelo);
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let y = ySuelo + e * 8; y < H; y += e * 8) g.fillRect(0, y, W, 2);
    // alfombras
    [[0, 62], [205, 135]].forEach(([a, b]) => { const [xa] = aPx(a, 0), [xb] = aPx(b, 0); rrect(xa, ySuelo - e * 1.5, xb - xa, e * 3, e); g.fillStyle = '#b91c1c'; g.fill(); g.fillStyle = '#fde68a'; g.fillRect(xa + 6, ySuelo - e * 0.4, xb - xa - 12, 2); });
    // la mesa: tablero y dos patas (la pata izquierda tiene los nudos por donde se sube)
    const [xm, ym] = aPx(580, 120);
    g.fillStyle = '#5b3a1e'; g.fillRect(xm + e * 32 - e * 3, ym, e * 6, ySuelo - ym); g.fillRect(xm + e * 80 - e * 3, ym, e * 6, ySuelo - ym);
    g.fillStyle = '#7c4a21'; g.fillRect(xm, ym - e * 2, e * 90, e * 5);
    g.fillStyle = '#a0612e'; g.fillRect(xm, ym - e * 2, e * 90, e * 1.5);
    // Briska dormida en su cama (bosteza con el viento)
    dibujaBriskaDormida(ts);
  }

  function dibujaBriskaDormida(ts) {
    const e = esc, [x, y] = aPx(470, 12), v = J.viento, boca = v.fase === 'sopla' ? 1 : v.fase === 'aviso' ? 0.4 : 0;
    g.save(); g.translate(x, y);
    g.fillStyle = '#121215';
    g.beginPath(); g.ellipse(e * 8, -e * 7, e * 26, e * 8, 0, 0, 7); g.fill();                 // cuerpo
    g.beginPath(); g.ellipse(-e * 22, -e * 9, e * 11, e * 8, -0.2, 0, 7); g.fill();            // cabeza
    g.beginPath(); g.ellipse(-e * 31, -e * 7, e * 6, e * 3.6, 0.1, 0, 7); g.fill();            // hocico
    g.beginPath(); g.ellipse(-e * 17, -e * 14, e * 5, e * 7, 0.5, 0, 7); g.fill();             // oreja
    g.fillStyle = '#000'; g.beginPath(); g.arc(-e * 36, -e * 8, e * 1.6, 0, 7); g.fill();     // nariz
    g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.arc(-e * 24, -e * 10, e * 1.8, 0.2, 2.9); g.stroke();   // ojo cerrado
    if (boca) { g.fillStyle = '#f472b6'; g.beginPath(); g.ellipse(-e * 33, -e * 4.5, e * 3.5 * boca, e * 2.8 * boca, 0.2, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `700 ${Math.round(e * 4)}px system-ui`; g.textAlign = 'left'; g.fillText('z', -e * 14 + Math.sin(ts * 2) * 3, -e * 20 - (ts * 8 % 20)); g.fillText('z', -e * 8, -e * 26 - (ts * 8 % 20)); }
    g.restore();
    if (v.fase === 'sopla') {   // ráfaga: rayas de viento hacia la izquierda
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const yy = (i * 97) % H, xx = W - ((ts * 420 + i * 160) % (W + 200)); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 40 + (i % 3) * 20, yy); g.stroke(); }
    }
  }

  function fondo3(ts) {
    const e = esc;
    // cielo de tarde, sol, nubes, colinas y árboles que pasan (Briska anda)
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#60a5fa'); gr.addColorStop(0.55, '#bfdbfe'); gr.addColorStop(1, '#fde68a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(W * 0.8, H * 0.14, e * 9, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 4; i++) { const x = ((i * 230 - ts * 9 - camX * e * 0.2) % (W + 200) + W + 200) % (W + 200) - 100, y = H * (0.1 + i * 0.07); [[0, 0, 22], [20, -6, 18], [38, 2, 16], [-16, 4, 14]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }); }
    const [, ySuelo] = aPx(0, -38);
    g.fillStyle = '#86efac'; g.beginPath(); g.moveTo(0, ySuelo - e * 10);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, ySuelo - e * 10 - Math.sin((x + camX * e * 0.3) * 0.01) * e * 6 - Math.sin((x + camX * e * 0.3) * 0.023) * e * 3);
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
    const desp = ts * 20 + camX * 0.5;
    for (let i = 0; i < 7; i++) {   // árboles
      const x = (((i * 95 - desp) % 540 + 540) % 540) / 540 * (W + 200) - 100, y = ySuelo - e * 12 + (i % 2) * e * 2, h = e * (18 + (i % 3) * 5);
      g.fillStyle = '#92400e'; g.fillRect(x - e * 1.2, y - h, e * 2.4, h);
      g.fillStyle = i % 2 ? '#16a34a' : '#15803d'; g.beginPath(); g.arc(x, y - h, e * 7, 0, 7); g.arc(x - e * 5, y - h + e * 4, e * 5, 0, 7); g.arc(x + e * 5, y - h + e * 4, e * 5, 0, 7); g.fill();
    }
    g.fillStyle = '#4ade80'; g.fillRect(0, ySuelo, W, H - ySuelo);
    g.fillStyle = '#d6c08a'; g.fillRect(0, ySuelo + e * 3, W, e * 5);   // el camino
    // charco en el camino (viene por la derecha y llega bajo las patas al sacudirse)
    const c = J.charco;
    if (c.fase !== 'espera') { const [xc] = aPx(c.fase === 'aviso' ? 410 + c.t * 60 : 410 - (1.1 - c.t) * 20, 0); g.fillStyle = '#38bdf8'; g.beginPath(); g.ellipse(xc, ySuelo + e * 5.5, e * 14, e * 2.4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(xc - e * 4, ySuelo + e * 5, e * 4, e * 0.8, 0, 0, 7); g.fill(); }
    // Briska: cuerpo enorme bajo el perfil del lomo, patas, cola y cabeza
    const bob = NIVEL[0].y - NIVEL[0].y0, fase = ts * 7.4;
    const pata = (x, dir) => { const [px, py] = aPx(x, -8 + bob), a = Math.sin(fase + dir) * 0.35; g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = '#17171a'; rrect(-e * 4, 0, e * 8, e * 32, e * 3); g.fill(); g.restore(); };
    pata(90, 0); pata(410, 0); pata(118, 3.1); pata(440, 3.1);
    g.fillStyle = patron;
    g.beginPath(); const [x0, y0] = aPx(0, perfil3(0) + bob); g.moveTo(x0 - e * 10, y0);
    for (let x = 0; x <= 540; x += 6) { const [px, py] = aPx(x, perfil3(x) + bob); g.lineTo(px, py); }
    const [xf, yf] = aPx(540, 40 + bob), [, yb] = aPx(0, -12 + bob);
    g.lineTo(xf + e * 4, yf); g.quadraticCurveTo(xf + e * 10, yf + e * 20, xf - e * 6, yb);   // la cabeza cae hacia el hocico
    g.lineTo(x0 - e * 10, yb); g.closePath(); g.fill();
    // pelillos del contorno
    g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.lineCap = 'round';
    for (let x = 0; x <= 540; x += 5) { const [px, py] = aPx(x, perfil3(x) + bob); if (px < -20 || px > W + 20) continue; g.beginPath(); g.moveTo(px, py + 2); g.lineTo(px - 3 + (x % 3), py - e * 2 - (x % 7) * 0.6); g.stroke(); }
    // la cola (menea)
    const [xc0, yc0] = aPx(6, 2 + bob); g.strokeStyle = '#17171a'; g.lineWidth = e * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(xc0, yc0 + e * 2);
    g.quadraticCurveTo(xc0 - e * 10, yc0 - e * 2 + Math.sin(ts * 9) * e * 4, xc0 - e * 5 + Math.sin(ts * 9) * e * 6, yc0 - e * 22); g.stroke();
    // oreja, ojo y hocico de la cabeza
    const [xo, yo] = aPx(392, 40 + bob); g.fillStyle = '#121215'; g.beginPath(); g.moveTo(xo - e * 12, yo); g.quadraticCurveTo(xo - e * 20, yo + e * 22, xo + e * 2, yo + e * 26); g.quadraticCurveTo(xo + e * 16, yo + e * 14, xo + e * 14, yo); g.fill();
    g.fillStyle = 'rgba(244,114,182,.35)'; g.beginPath(); g.moveTo(xo - e * 8, yo + e * 3); g.quadraticCurveTo(xo - e * 14, yo + e * 18, xo + e * 2, yo + e * 22); g.quadraticCurveTo(xo + e * 10, yo + e * 12, xo + e * 8, yo + e * 3); g.fill();
    const [xe, ye] = aPx(488, 30 + bob); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(xe, ye, e * 3.2, e * 2.4, 0, 0, 7); g.fill(); g.fillStyle = '#3b2a1a'; g.beginPath(); g.arc(xe + e * 0.8, ye, e * 1.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(xe + e * 1.3, ye - e * 0.7, e * 0.5, 0, 7); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(xf + e * 5, yf + e * 1, e * 3.6, e * 2.6, 0.3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(xf + e * 4, yf, e * 0.9, 0, 7); g.fill();
    g.strokeStyle = '#f472b6'; g.lineWidth = 3; g.beginPath(); g.moveTo(xf + e * 2, yf + e * 12); g.quadraticCurveTo(xf - e * 4, yf + e * 15, xf - e * 10, yf + e * 11); g.stroke();   // la lengua fuera de paseo
    // collar y correa hacia arriba (fuera de la pantalla)
    const [xk, yk] = aPx(335, 32 + bob); g.fillStyle = '#b91c1c'; rrect(xk - e * 13, yk + e * 2, e * 26, e * 30, e * 3); g.fill(); g.fillStyle = '#7f1d1d'; g.fillRect(xk - e * 13, yk + e * 2, e * 26, e * 1.5);
    g.fillStyle = '#fde68a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(xk, yk + e * 8 + i * e * 5, e * 0.9, 0, 7); g.fill(); }
    g.strokeStyle = '#92400e'; g.lineWidth = e * 0.9; g.beginPath(); g.moveTo(xk, yk + e * 2); g.quadraticCurveTo(xk + e * 24, yk - e * 50, xk + e * 70, -20); g.stroke();
    void ts;
  }

  // --- plataformas ---
  function dibujaPlataforma(m, ts) {
    const [cx, y] = aPx(m.x, m.y), w = m.w * esc, e = esc;
    if (y < -80 || y > H + 80 || cx + w / 2 < -40 || cx - w / 2 > W + 40) return;
    const x0 = cx - w / 2;
    switch (m.tipo) {
      case 'suelo':
        if (N === 1) { g.fillStyle = '#2a2a30'; g.fillRect(0, y, W, H - y + 10); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y, W, 3); }
        return;
      case 'collar':
        if (N === 1) {
          g.fillStyle = '#b91c1c'; g.fillRect(0, y - 2, W, e * 5);
          g.fillStyle = '#7f1d1d'; g.fillRect(0, y + e * 5 - 4, W, 3);
          g.fillStyle = '#fde68a';
          for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i + 0.5) * W / 12, y + e * 2.4, e * 0.7, 0, 7); g.fill(); }
          const [tx] = aPx(50, 0);
          g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(tx, y + e * 9, e * 3.6, 0, 7); g.fill();
          g.strokeStyle = '#92400e'; g.lineWidth = 2; g.stroke();
          g.fillStyle = '#78350f'; g.font = `900 ${Math.round(e * 1.9)}px system-ui`; g.textAlign = 'center'; g.fillText('BRISKA', tx, y + e * 9.7);
        } else {   // pantalla 3: la hebilla y la chapa encima del collar
          g.fillStyle = '#b91c1c'; rrect(x0, y, w, e * 6, e); g.fill();
          g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(cx, y + e * 1.5, e * 4, 0, 7); g.fill(); g.strokeStyle = '#92400e'; g.lineWidth = 2; g.stroke();
          g.fillStyle = '#78350f'; g.font = `900 ${Math.round(e * 2)}px system-ui`; g.textAlign = 'center'; g.fillText('BRISKA', cx, y + e * 2.3);
          g.fillStyle = '#fde68a'; g.font = `${Math.round(e * 3.4)}px system-ui`; g.fillText('🏅', cx, y - e * 2);
        }
        return;
      case 'oreja': dibujaOreja(m, cx, y, w, ts); return;
      case 'lomo': return;   // el lomo se dibuja en el fondo
      case 'sofa': {
        g.fillStyle = '#1d4ed8'; rrect(x0 - e * 2, y, w + e * 4, m.h * e, e * 3); g.fill();
        g.fillStyle = '#2563eb'; rrect(x0 - e * 2, y, w + e * 4, e * 6, e * 2); g.fill();   // cojín del asiento
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x0 + w / 2 - 2, y + e * 1, 4, e * 5);
        g.fillStyle = '#1e3a8a'; [x0 + e * 2, x0 + w - e * 6].forEach(px => g.fillRect(px, y + m.h * e, e * 4, e * 3));   // patas
        return;
      }
      case 'brazo': g.fillStyle = '#1e40af'; rrect(x0 - e, y, w + e * 2, m.h * e + e * 2, e * 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; rrect(x0, y + 2, w, e * 2, e * 2); g.fill(); return;
      case 'respaldo': g.fillStyle = '#1e40af'; rrect(x0, y, w, e * 23, [e * 5, e * 5, 0, 0]); g.fill(); g.fillStyle = 'rgba(0,0,0,.2)'; [0.33, 0.66].forEach(k => g.fillRect(x0 + w * k - 2, y + e * 2, 4, e * 19)); return;
      case 'cojin': {
        const s = m.rebota > 0 ? (m.rebota -= 1 / 60, 1 - m.rebota) : 1;
        g.save(); g.translate(cx, y + e * 3); g.scale(1 + (1 - s) * 0.25, 1 - (1 - s) * 0.4);
        g.fillStyle = '#f472b6'; rrect(-w / 2 - e, -e * 3, w + e * 2, e * 6, e * 2); g.fill();
        g.fillStyle = '#fbcfe8'; g.beginPath(); g.ellipse(0, 0, e * 2, e * 1.3, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; [[-w / 2, -e * 3, -w / 2 - e * 2, -e * 4.5], [w / 2, -e * 3, w / 2 + e * 2, -e * 4.5]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
        g.restore();
        g.fillStyle = '#fff'; g.font = `700 ${Math.round(e * 2.4)}px system-ui`; g.textAlign = 'center'; g.fillText('¡boing!', cx, y - e * 3 + Math.sin(ts * 4) * 2);
        return;
      }
      case 'balda': {
        g.fillStyle = '#92400e'; g.fillRect(x0, y, w, e * 2.2);
        [['#ef4444', 0.05, 0.12], ['#3b82f6', 0.19, 0.1], ['#22c55e', 0.31, 0.14], ['#f59e0b', 0.47, 0.09], ['#a855f7', 0.58, 0.12]].forEach(([c, k, kw]) => { g.fillStyle = c; g.fillRect(x0 + w * k, y - e * 9, w * kw, e * 9); });
        g.fillStyle = '#fde68a'; g.beginPath(); g.ellipse(x0 + w * 0.85, y - e * 2, e * 3, e * 2, 0, 0, 7); g.fill();   // una planta
        g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(x0 + w * 0.85, y - e * 5, e * 2.6, e * 3, 0, 0, 7); g.fill();
        return;
      }
      case 'manta': {
        g.fillStyle = m.fase > 3 ? '#f59e0b' : m.fase > 1 ? '#10b981' : '#a855f7';
        g.beginPath(); g.moveTo(x0 - e, y + e * 1);
        for (let i = 0; i <= 8; i++) g.lineTo(x0 - e + (w + e * 2) * i / 8, y + Math.sin(ts * 5 + i * 1.2 + m.fase) * e * 0.8);
        g.lineTo(x0 + w + e, y + e * 6); g.lineTo(x0 - e, y + e * 6); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 4; i++) g.fillRect(x0 + w * (0.1 + i * 0.24), y + e * 1.5, w * 0.08, e * 4);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 6; i++) { const px = x0 + w * i / 6; g.moveTo(px, y + e * 6); g.lineTo(px, y + e * 7.5); } g.stroke();   // flecos
        return;
      }
      case 'pelota': {
        const r = m.R * e, cy = y + r;
        g.save(); g.translate(cx, cy); g.rotate(m.x * 0.11);
        g.fillStyle = '#dc2626'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, -0.5, 0.5); g.lineTo(0, 0); g.fill(); g.beginPath(); g.arc(0, 0, r, 2.64, 3.64); g.lineTo(0, 0); g.fill();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-r * 0.35, -r * 0.35, r * 0.2, 0, 7); g.fill();
        g.restore();
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx, cy + r, r * 0.9, e * 1.2, 0, 0, 7); g.fill();
        return;
      }
      case 'chirria': {   // hueso de goma amarillo
        const s = m.rebota > 0 ? (m.rebota -= 1 / 60, 0.7) : 1;
        g.fillStyle = '#facc15'; g.save(); g.translate(cx, y + e * 1.5); g.scale(1, s);
        rrect(-w / 2 + e * 2, -e * 1.5, w - e * 4, e * 3, e); g.fill();
        [-w / 2 + e * 2, w / 2 - e * 2].forEach(px => { g.beginPath(); g.arc(px, -e * 1.5, e * 1.7, 0, 7); g.arc(px, e * 1.5, e * 1.7, 0, 7); g.fill(); });
        g.restore();
        g.fillStyle = '#92400e'; g.font = `700 ${Math.round(e * 2.2)}px system-ui`; g.textAlign = 'center'; g.fillText('¡ñiiic!', cx, y - e * 2);
        return;
      }
      case 'caja': {
        g.fillStyle = '#16a34a'; g.fillRect(x0, y, w, m.h * e); g.fillStyle = '#15803d'; g.fillRect(x0, y, w, e * 4);
        g.fillStyle = '#fde68a'; g.font = `900 ${Math.round(e * 3.6)}px system-ui`; g.textAlign = 'center'; g.fillText('JUGUETES', cx, y + m.h * e * 0.6);
        g.fillStyle = '#ef4444'; g.beginPath(); g.arc(x0 + w * 0.2, y + e * 2, e * 2.2, 0, 7); g.fill(); g.fillStyle = '#3b82f6'; g.fillRect(x0 + w * 0.7, y - e * 1, e * 5, e * 4);
        return;
      }
      case 'calcetin': {   // un calcetín a rayas tirado encima de la caja, con la punta colgando por delante
        g.fillStyle = '#f8fafc'; rrect(x0 - e, y, w + e * 2, e * 4, e * 1.5); g.fill();
        rrect(x0 + w * 0.5, y + e * 2, w * 0.6, e * 9, [0, e * 2, e * 4, e * 4]); g.fill();
        g.fillStyle = '#ef4444'; g.fillRect(x0 - e, y + e * 0.6, w + e * 2, e * 1.1); g.fillRect(x0 + w * 0.5, y + e * 5, w * 0.6, e * 1.2);
        g.fillStyle = '#3b82f6'; g.fillRect(x0 - e, y + e * 2.4, w + e * 2, e * 0.9); g.fillRect(x0 + w * 0.5, y + e * 7.5, w * 0.6, e * 1);
        g.fillStyle = '#fde68a'; g.font = `800 ${Math.round(e * 2.6)}px system-ui`; g.textAlign = 'center'; g.fillText('refugio', cx, y - e * 2.5 + Math.sin(ts * 3) * 2);
        return;
      }
      case 'puf': g.fillStyle = '#7c3aed'; rrect(x0, y, w, m.h * e + e, e * 4); g.fill(); g.fillStyle = '#a78bfa'; rrect(x0 + e, y + e * 0.6, w - e * 2, e * 2.4, e * 1.5); g.fill(); g.fillStyle = '#5b21b6'; g.beginPath(); g.arc(cx, y + e * 2.2, e * 0.9, 0, 7); g.fill(); return;
      case 'cama': g.fillStyle = '#9a3412'; rrect(x0, y, w, m.h * e + e, e * 3); g.fill(); g.fillStyle = '#c2410c'; rrect(x0 + e, y + e, w - e * 2, e * 3, e * 2); g.fill(); return;
      case 'taburete': g.fillStyle = '#a16207'; rrect(x0, y, w, e * 4, e); g.fill(); g.fillStyle = '#854d0e'; [x0 + e * 2, x0 + w - e * 4].forEach(px => g.fillRect(px, y + e * 4, e * 2.5, m.h * e - e * 4)); g.fillRect(x0 + e * 2, y + e * 14, w - e * 4, e * 1.5); return;
      case 'libros': {   // una pila de tres libros (el de arriba, menos ancho)
        [['#b91c1c', 0, 1], ['#1d4ed8', 1, 0.86], ['#15803d', 2, 0.72]].forEach(([c, i, f]) => { g.fillStyle = c; rrect(x0 + w * (1 - f) / 2, y + e * (2 + i * 5.5) - e * 6, w * f, e * 5.2, e * 0.8); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0 + w * (1 - f) / 2 + e * 2, y + e * (2 + i * 5.5) - e * 4.2, w * f - e * 4, e * 0.8); });
        return;
      }
      case 'nudo': g.fillStyle = '#8b5a2b'; g.beginPath(); g.ellipse(cx, y + e * 1, w / 2 + e, e * 2, 0, 0, 7); g.fill(); g.fillStyle = '#5b3a1e'; g.beginPath(); g.ellipse(cx, y + e * 1, e * 2, e * 1, 0, 0, 7); g.fill(); return;
      case 'mesa': return;   // se dibuja en el fondo
      case 'plato': {
        g.fillStyle = '#e2e8f0'; g.beginPath(); g.ellipse(cx, y + e * 1.2, w / 2 + e * 2, e * 3, 0, 0, 7); g.fill();
        g.fillStyle = '#94a3b8'; g.beginPath(); g.ellipse(cx, y + e * 1.2, w / 2 + e * 2, e * 3, 0, 0, Math.PI); g.fill();
        g.fillStyle = '#a16207'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(cx - w / 2 + e * 2 + i * (w - e * 4) / 6, y - e * 0.5 + (i % 2) * e, e * 1.3, 0, 7); g.fill(); }
        g.fillStyle = '#1e293b'; g.font = `900 ${Math.round(e * 1.8)}px system-ui`; g.textAlign = 'center'; g.fillText('BRISKA', cx, y + e * 3.3);
        g.fillStyle = '#fde68a'; g.font = `800 ${Math.round(e * 3)}px system-ui`; g.fillText('¡El plato!', cx, y - e * 6 + Math.sin(ts * 3) * 3);
        return;
      }
      case 'nariz': {
        g.fillStyle = '#fde68a'; g.font = `800 ${Math.round(e * 3)}px system-ui`; g.textAlign = 'center'; g.fillText('¡La nariz!', cx, y - e * 8 + Math.sin(ts * 3) * 3);
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(cx, y + e, w / 2, e * 1.2, 0, 0, 7); g.fill();
        return;
      }
    }
    // mechón de pelo: una base y varios pelos curvados hacia arriba
    const n = Math.max(3, Math.round(m.w / 4.5)), fuerte = m.tipo === 'fuerte';
    const base = m.tipo === 'coronilla' ? '#3f3f46' : m.tipo === 'mueve' ? '#57463d' : fuerte ? '#a16207' : '#2f2f36';
    const luz = m.tipo === 'mueve' ? '#8a6f5f' : fuerte ? '#fde047' : '#5b5b66';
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
    if (fuerte) {   // el nudo que lo hace fuerte
      const aviso = J.charco && (J.charco.fase === 'aviso' || J.charco.fase === 'sacude'), pulso = aviso ? 0.5 + 0.5 * Math.sin(ts * 10) : 0.25 + 0.15 * Math.sin(ts * 3);
      g.save(); g.shadowColor = '#fde047'; g.shadowBlur = (aviso ? 16 : 6) * (0.6 + pulso);
      g.fillStyle = '#facc15'; g.beginPath(); g.ellipse(cx, y - e * 0.6, e * 2.2, e * 1.5, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#a16207'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, y - e * 0.6, e * 1.2, e * 0.7, 0, 0, 7); g.stroke();
      if (aviso) { g.font = `${Math.round(e * 4.2)}px system-ui`; g.textAlign = 'center'; g.fillText('✋', cx, y - e * 4 - pulso * e * 2); }
    }
    if (m.tipo === 'coronilla') { g.fillStyle = '#ec4899'; g.font = `${Math.round(e * 4)}px system-ui`; g.textAlign = 'center'; g.fillText('🎀', cx, y - e * 2.5); }
  }

  function dibujaOreja(m, cx, y, w, ts) {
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
  }

  // --- elementos sueltos de las pantallas 2 y 3 ---
  function dibujaExtras2(ts) {
    const e = esc;
    for (const m of J.migas) {
      if (m.cogida) continue;
      const [x, y] = aPx(m.x, m.y + Math.sin(ts * 3 + m.x) * 0.8);
      g.fillStyle = '#b45309'; g.beginPath(); g.moveTo(x - e * 2, y + e); g.lineTo(x + e * 2.2, y + e * 0.6); g.lineTo(x + e * 1.2, y - e * 2); g.lineTo(x - e * 1.4, y - e * 1.6); g.closePath(); g.fill();
      g.fillStyle = '#451a03'; [[-0.6, -0.4], [0.8, 0.2], [0.1, -1.2]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx * e, y + dy * e, e * 0.35, 0, 7); g.fill(); });
    }
  }
  function dibujaExtras3(ts) {
    const e = esc;
    for (const r of J.ramas) {   // rama con hojas, barriendo el pelo
      const [x, y] = aPx(r.x, r.y);
      g.save(); g.translate(x, y); g.rotate(-0.12);
      g.strokeStyle = '#78350f'; g.lineWidth = e * 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-e * 9, -e * 1); g.lineTo(e * 14, -e * 3); g.stroke();
      g.lineWidth = e * 0.9; g.beginPath(); g.moveTo(e * 2, -e * 2); g.lineTo(e * 6, -e * 7); g.moveTo(e * 8, -e * 2.5); g.lineTo(e * 11, -e * 6); g.stroke();
      g.fillStyle = '#16a34a'; [[e * 6, -e * 7], [e * 11, -e * 6], [e * 14, -e * 3], [-e * 4, -e * 2]].forEach(([lx, ly]) => { g.beginPath(); g.ellipse(lx, ly, e * 2.6, e * 1.3, -0.7, 0, 7); g.fill(); });
      g.restore();
    }
    const m = J.mano;
    if (m.fase !== 'espera') {
      const bob = NIVEL[0].y - NIVEL[0].y0, base = perfil3(m.x) + 2 + bob;
      const [sx, sy] = aPx(m.x, base);
      const k = m.fase === 'sombra' ? 1 - m.t / 1.6 : 1;
      g.fillStyle = `rgba(0,0,0,${0.25 + 0.3 * k})`; g.beginPath(); g.ellipse(sx, sy, m.w / 2 * e * (0.6 + 0.4 * k), e * 2.5, 0, 0, 7); g.fill();
      const alto = m.fase === 'sombra' ? base + 70 : m.fase === 'baja' ? base + 60 * (m.t / 0.55) : m.fase === 'posa' ? base : base + 60 * (1 - m.t / 0.7);
      const [hx, hy] = aPx(m.x, alto);
      g.save(); g.translate(hx, hy);
      const hw = m.w / 2 * e;
      g.fillStyle = '#3b82f6'; g.fillRect(-hw - e * 2, -H, hw * 2 + e * 4, H - e * 18);   // la manga, desde arriba
      g.fillStyle = '#fff'; g.fillRect(-hw - e * 2, -e * 20, hw * 2 + e * 4, e * 2.5);
      g.fillStyle = '#f4c7a1'; g.strokeStyle = '#c98a5e'; g.lineWidth = 2;
      rrect(-hw, -e * 18, hw * 2, e * 12, [e * 3, e * 3, e * 2, e * 2]); g.fill(); g.stroke();   // palma
      for (let i = 0; i < 4; i++) { const fw = (hw * 2 - e * 2) / 4; rrect(-hw + e + i * fw, -e * 8, fw - e * 1.2, e * 8 - (i === 0 || i === 3 ? e * 2 : 0), [e, e, e * 2.5, e * 2.5]); g.fill(); g.stroke(); }   // dedos hacia abajo
      rrect(hw - e, -e * 15, e * 6, e * 4, e * 2); g.fill(); g.stroke();   // pulgar
      g.restore();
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
    const plana = p.aplastada > 0;
    if (plana) { const r = Math.min(1, p.aplastada / 0.25); sy = 0.3 + 0.7 * (1 - r); sx = 1.55 - 0.55 * (1 - r); }
    const t = AJ.tam * esc;
    g.save(); g.translate(x, y); g.scale((J.carga?.dir || p.mira) < 0 ? -sx : sx, sy);
    if (img.complete && img.naturalWidth) g.drawImage(img, -t / 2, -t * 1.02, t, t * img.naturalHeight / img.naturalWidth);
    else { g.fillStyle = '#c2410c'; g.beginPath(); g.arc(0, -t / 2, t / 3, 0, 7); g.fill(); }
    g.restore();
    if (plana) { g.font = `${Math.round(t * 0.5)}px system-ui`; g.textAlign = 'center'; g.fillText('💫', x + Math.sin(ts * 9) * t * 0.35, y - t * 0.55); g.fillText('⭐', x - Math.sin(ts * 7) * t * 0.35, y - t * 0.75); }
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
    for (let i = 0; i < 14; i++) {
      const bx = (i * 73 + ts * 18 * (i % 3 + 1)) % W, by = top - 4 + ((i * 37) % 28) - Math.sin(ts * 2 + i) * 4, br = 4 + (i % 4) * 3;
      g.strokeStyle = 'rgba(147,197,253,.8)'; g.lineWidth = 1.5; g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(bx - br * 0.35, by - br * 0.35, br * 0.25, 0, 7); g.fill();
    }
    if (H - top > 60) { g.fillStyle = 'rgba(30,64,175,.55)'; g.font = `900 ${Math.round(esc * 3.4)}px system-ui`; g.textAlign = 'center'; g.fillText('CHAMPÚ ANTIPULGAS', W / 2, Math.min(H - 16, top + 44)); }
  }

  function dibujaAspiradora(ts) {
    const e = esc, per = J.espuma, [, ySuelo] = aPx(0, 0);
    // zona de succión: todo lo que queda a la izquierda del frente (y, en la mesa, lo de debajo del tubo que sube)
    const vertical = per > MESA_X, [xf] = aPx(Math.min(per, MESA_X), 0), [, yf] = aPx(0, per - MESA_X);
    if (xf < -40 && !vertical) return;
    g.fillStyle = 'rgba(100,100,120,.55)';
    g.beginPath(); g.moveTo(-10, -10); g.lineTo(xf, -10);
    for (let y = -10; y <= H + 10; y += 10) g.lineTo(xf + Math.sin(y * 0.06 + ts * 5) * 5 + Math.sin(y * 0.021 - ts * 2) * 4, y);
    g.lineTo(-10, H + 10); g.fill();
    if (vertical) { g.beginPath(); g.moveTo(xf, yf); for (let x = xf; x <= W + 10; x += 10) g.lineTo(x, yf - Math.sin(x * 0.06 + ts * 5) * 5); g.lineTo(W + 10, H + 10); g.lineTo(xf, H + 10); g.fill(); }
    // remolinos de polvo hacia el frente
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const y = (i * 131 + ts * 60) % (H + 40) - 20, xx = xf - 20 - ((ts * 120 + i * 90) % 220);
      g.beginPath(); g.arc(xx, y, 5 + i % 3 * 3, ts * 6 + i, ts * 6 + i + 4.5); g.stroke();
    }
    // la máquina: cuerpo rojo con ruedas en el suelo, manguera y boquilla en el frente
    const cx = vertical ? aPx(MESA_X - 26, 0)[0] : xf - e * 28;
    g.fillStyle = '#b91c1c'; rrect(cx - e * 12, ySuelo - e * 14, e * 24, e * 14, [e * 6, e * 6, e * 2, e * 2]); g.fill();
    g.fillStyle = '#7f1d1d'; rrect(cx - e * 12, ySuelo - e * 7, e * 24, e * 7, [0, 0, e * 2, e * 2]); g.fill();
    g.fillStyle = '#1f2937'; [cx - e * 7, cx + e * 7].forEach(px => { g.beginPath(); g.arc(px, ySuelo - e * 1.5, e * 2.8, 0, 7); g.fill(); });
    g.fillStyle = '#9ca3af'; [cx - e * 7, cx + e * 7].forEach(px => { g.beginPath(); g.arc(px, ySuelo - e * 1.5, e * 1.2, 0, 7); g.fill(); });
    g.fillStyle = '#fde68a'; g.beginPath(); g.arc(cx + e * 5, ySuelo - e * 10, e * 1.5, 0, 7); g.fill();   // luz
    g.strokeStyle = '#374151'; g.lineWidth = e * 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, ySuelo - e * 14);
    if (vertical) { const [xt] = aPx(MESA_X + 8, 0); g.quadraticCurveTo(cx, ySuelo - e * 30, xt, ySuelo - e * 12); g.lineTo(xt, yf + e * 4); g.stroke(); g.fillStyle = '#4b5563'; rrect(xt - e * 4, yf - e * 2, e * 8, e * 5, e); g.fill(); }
    else { g.quadraticCurveTo(cx + e * 8, ySuelo - e * 34, xf - e * 10, ySuelo - e * 12); g.lineTo(xf - e * 4, ySuelo - e * 6); g.stroke(); g.fillStyle = '#4b5563'; rrect(xf - e * 6, ySuelo - e * 8, e * 7, e * 8, e); g.fill(); }
    if (xf > 40 || vertical) { g.fillStyle = 'rgba(31,41,55,.7)'; g.font = `900 ${Math.round(e * 3.4)}px system-ui`; g.textAlign = 'center'; g.fillText('VRRRRR', Math.max(60, Math.min(xf - 60, W - 60)), 70 + Math.sin(ts * 30) * 2); }
  }

  function dibujaLengua(ts) {
    const e = esc, [xf] = aPx(J.espuma, 0);
    if (xf < -60) return;
    const bob = NIVEL[0].y - NIVEL[0].y0, [, yb] = aPx(0, -12 + bob), [, yt] = aPx(0, 70 + bob);
    // la lengua del perrazo del parque: una lengua rosa enorme que avanza lamiendo el lomo, con babas
    g.fillStyle = '#f472b6';
    g.beginPath(); g.moveTo(-10, yt); g.lineTo(xf - e * 10, yt);
    g.quadraticCurveTo(xf + e * 6, yt + (yb - yt) * 0.3 + Math.sin(ts * 6) * 6, xf + e * 2, (yt + yb) / 2);
    g.quadraticCurveTo(xf + e * 8, yb - (yb - yt) * 0.25, xf - e * 8, yb); g.lineTo(-10, yb); g.fill();
    g.strokeStyle = '#be185d'; g.lineWidth = 3; g.beginPath(); g.moveTo(xf - e * 30, yt + e * 8); g.quadraticCurveTo(xf - e * 10, (yt + yb) / 2, xf - e * 28, yb - e * 8); g.stroke();   // surco
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(xf - e * 16, yt + (yb - yt) * 0.35, e * 7, e * 3, -0.4, 0, 7); g.fill();
    // babas que caen
    g.fillStyle = '#a5f3fc';
    for (let i = 0; i < 6; i++) { const by = yb + ((ts * 50 + i * 40) % 90), bx = xf - e * (4 + i * 5); g.beginPath(); g.ellipse(bx, by, e * 0.9, e * 1.6, 0, 0, 7); g.fill(); }
    // el hocico del perrazo detrás (marrón, con la nariz)
    const hx = xf - e * 26;
    g.fillStyle = '#a16207'; g.beginPath(); g.ellipse(hx, yt - e * 6, e * 30, e * 18, 0, 0, 7); g.fill();
    g.fillStyle = '#1c1917'; g.beginPath(); g.ellipse(hx + e * 22, yt - e * 10, e * 6, e * 4.5, 0.2, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx + e * 4, yt - e * 14, e * 4, e * 3.2, 0, 0, 7); g.fill(); g.fillStyle = '#1c1917'; g.beginPath(); g.arc(hx + e * 5.5, yt - e * 14, e * 1.8, 0, 7); g.fill();
    g.fillStyle = 'rgba(131,24,67,.6)'; g.font = `900 ${Math.round(e * 3.4)}px system-ui`; g.textAlign = 'center';
    g.fillText('BERTO', Math.max(50, Math.min(xf - 50, W - 50)), yt + e * 14);
    if (xf > W + 30) return;
    g.fillStyle = 'rgba(190,24,93,.7)'; g.font = `800 ${Math.round(e * 2.6)}px system-ui`; g.fillText('¡lametón!', Math.min(xf + e * 12, W - 50), (yt + yb) / 2 + Math.sin(ts * 4) * 4);
  }

  // ---------- Portada: selector de pantallas ----------
  const tarjetas = [...document.querySelectorAll('.bp-tarj')];
  function seleccionar(n) {
    const t = tarjetas.find(x => +x.dataset.n === n);
    if (!t || !t.dataset.abierta) return;
    elegir(n);
    tarjetas.forEach(x => { x.classList.toggle('activa', x === t); x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
    document.querySelectorAll('.bp-reglas-caja').forEach(c => { c.hidden = +c.dataset.reglas !== n; });
    const r = t.querySelector('.bp-tarj-r').textContent;
    $('bp-record').textContent = r.startsWith('🏆') ? 'Tu récord en esta pantalla: ' + r.slice(2).trim() : 'Aún sin récord en esta pantalla. ¡Estrénalo!';
    $('bp-empezar').textContent = `¡A saltar! · ${t.dataset.nombre}`;
  }
  tarjetas.forEach(t => t.addEventListener('click', () => { if (!t.dataset.abierta) { t.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], 220); return; } seleccionar(+t.dataset.n); }));
  {
    const abiertas = tarjetas.filter(t => t.dataset.abierta), pedida = +(location.hash.slice(1) || 0);
    const sinRecord = abiertas.find(t => !t.querySelector('.bp-tarj-r').textContent.startsWith('🏆'));
    seleccionar(abiertas.some(t => +t.dataset.n === pedida) ? pedida : sinRecord ? +sinRecord.dataset.n : +abiertas[abiertas.length - 1].dataset.n);
  }

  // ---------- Empezar y salir ----------
  function empezar() {
    audio();
    for (const m of NIVEL) { if (m.x0 !== undefined) m.x = m.x0; if (m.y0 !== undefined) m.y = m.y0; m.yAnt = m.y; }
    J = nuevo(); camY = N === 3 ? -48 : -8; camX = 0; hudClave = ''; temblor = 0;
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
  $('bp-salir').addEventListener('click', () => { if (!J || J.estado === 'fin' || confirm('¿Salir? Se pierde esta partida.')) cerrar(); });
  addEventListener('resize', () => { if (!pantalla.hidden) medir(); });
  document.addEventListener('visibilitychange', () => { if (!J) return; if (document.hidden && J.estado === 'juego') J.estado = 'pausa'; else if (!document.hidden && J.estado === 'pausa') { J.estado = 'juego'; ultimo = 0; } });

  // Para las pruebas: el nivel, el estado y un salto simulado con la misma física (fijar(±1) pone las plataformas
  // móviles en sus posiciones extremas; salto devuelve dónde aterriza desde (x, y) con dirección dir y carga k).
  window.bripulgosa = {
    get nivel() { return NIVEL; }, get pantalla() { return N; }, estado: () => J, elegir: seleccionar, empezar,
    fijar: k => mover(0, null, k),
    salto: (x, y, dir, k, mira = 1) => {
      const p = { x, y, vx: 0, vy: 0, mira, suelo: null }; saltar(p, dir, k);
      for (let i = 0; i < 3000; i++) { const d = volar(p, 1 / 120); if (d) { if (RELANZA[d.tipo]) { p.y = d.y; RELANZA[d.tipo](p); continue; } return d; } }
      return null;
    },
  };
})();
