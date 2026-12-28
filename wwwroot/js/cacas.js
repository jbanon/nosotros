// Cacas al cubo: arcade de pantalla única al estilo de las maquinitas LCD de los 80 (Javier, 2026-12-27). Dibujos, casa y nombres propios.
// Briska, en la azotea, hace caca hacia dos RAMPAS, una por lado, que la llevan a la TOLVA de arriba; con la palanca cae a la de abajo, y de
// esa al CAMIÓN. Cada tolva aguanta 3: con la 4.ª se desborda (fallo). En medio, dos ASCENSORES pegados que no paran: el izquierdo baja y el
// derecho sube. Por abajo hay dos APEADEROS, con otra palanca para la tolva de abajo, y uno arriba a la derecha, solo para esperar. Entrar al hueco sin cabina es caerse; seguir
// en el que baja hasta el fondo, un calambrazo; seguir en el que sube hasta el techo, aplastarse. 3 fallos y se acaba.
// Todo va «a golpe de tic» (en los pares, los ascensores; en los impares, las rampas) y Raquel, al instante, una casilla por toque.
// El motor es puro (window.cacasMotor) y lo usa también el simulador (tools/cacas); la interfaz solo si hay #ccb-canvas.
(() => {
  const AJ = {
    cap: 3, vidas: 3, rampa: 4,      // cacas por tolva · fallos · casillas de cada rampa
    ciclo: 6, cabinas: [0, 2, 4],    // recorrido de cada ascensor (5 alturas a la vista y 1 fuera) y sus tres cabinas
    planta: [2, 3],                  // alturas (0 techo … 4 abajo) de las dos plantas con palancas
    agacha: 3,                       // tics agachada antes de la caca (el aviso)
    gracia: 95,                      // ms de manga ancha al subirse a una cabina que acaba de irse o está al llegar
    minMs: 45, congelaMs: 1500,      // entre dos toques · parón (con parpadeo) tras un fallo
    respiroTics: 26, respiroK: .35,  // tras un fallo, más despacio un rato
    dos: 60,                         // puntos con los que sube otra Briska a la azotea
    premio: 300,                     // cada 300 puntos: se borran los fallos o, si no hay, puntos dobles hasta el siguiente fallo
    modoB: 140,                      // el juego B empieza como si ya llevaras estos puntos
    // [puntos, ms por tic, tics entre caca y caca]; lineal entre tramos. Al pasar de cada centena afloja un poco y vuelve a apretar
    curva: [[0, 330, 14], [30, 300, 13], [100, 262, 12], [200, 225, 10.8], [300, 200, 9.8], [500, 170, 8.8], [800, 146, 8], [1200, 126, 7.3]],
    afloja: .12, aflojaPts: 30,
    puntos: { suelta: 1, cubo: 2 },
    inicio: { x: 1, h: 3 },
  };
  // Casillas: x 0 palanca izquierda · 1 pasillo izquierdo · 2 ascensor que baja · 3 ascensor que sube · 4 pasillo derecho · 5 palanca derecha.
  // Alturas: 2 y 3, las plantas; 4, los apeaderos de abajo, también con palanca (x 1 y 4); 1, el de arriba a la derecha (x 4)
  const SITIOS = [[0, 2], [1, 2], [4, 2], [5, 2], [0, 3], [1, 3], [4, 3], [5, 3], [1, 4], [4, 4], [4, 1]];
  const haySitio = (x, h) => SITIOS.some(s => s[0] === x && s[1] === h);

  // ---------- Motor ----------
  function rnd(e) { e.semilla = (e.semilla * 1103515245 + 12345) & 0x7fffffff; return e.semilla / 0x7fffffff; }
  function nuevo(semilla, modo = 'A') {
    return {
      semilla: semilla ?? Math.floor(Math.random() * 1e9), modo, t: 0, puntos: 0, vidas: AJ.vidas, fin: false, ev: [],
      r: { ...AJ.inicio, cab: -1, tira: 0 },
      asc: [AJ.cabinas.slice(), AJ.cabinas.slice()],         // [baja, sube]
      rampa: [[], []], tolva: [[0, 0], [0, 0]], caen: [],     // tolva[planta][lado] · caen: { f: tolva de la que sale, k }
      briska: { k: 0, t: 0 }, sig: 3, seguidas: 0, cubos: [0, 0],
      respiro: 0, doble: false, fallo: null,
    };
  }
  const esfuerzo = e => e.puntos + (e.modo === 'B' ? AJ.modoB : 0);
  function curva(e, col) {
    const p = esfuerzo(e), cu = AJ.curva;
    for (let i = 1; i < cu.length; i++) if (p < cu[i][0]) { const a = cu[i - 1], b = cu[i]; return a[col] + (b[col] - a[col]) * (p - a[0]) / (b[0] - a[0]); }
    return cu[cu.length - 1][col];
  }
  function msTic(e) {
    let ms = curva(e, 1); const c = e.puntos % 100;
    if (e.puntos >= 100 && c < AJ.aflojaPts) ms *= 1 + AJ.afloja * (1 - c / AJ.aflojaPts);
    if (e.respiro > 0) ms *= 1 + AJ.respiroK * e.respiro / AJ.respiroTics;
    return ms;
  }
  const cuantas = e => esfuerzo(e) >= AJ.dos ? 2 : 1;
  /** Altura de una cabina del ascensor l (0 baja, 1 sube), o null si está fuera. */
  const altura = (l, c) => c === AJ.ciclo - 1 ? null : l === 0 ? c : 4 - c;
  /** Cabina del ascensor l a la altura h; pasos: -1, la que estaba ahí un paso antes; 1, la que llega en el siguiente. */
  const cabinaEn = (e, l, h, pasos = 0) => e.asc[l].findIndex(c => altura(l, (c + pasos + AJ.ciclo) % AJ.ciclo) === h);
  const enAscensor = r => r.x === 2 ? 0 : r.x === 3 ? 1 : -1;
  /** Altura a la que está Raquel (la de su cabina o la de su sitio). */
  const alturaR = e => { const l = enAscensor(e.r); return l < 0 ? e.r.h : altura(l, e.asc[l][e.r.cab]); };
  const enApeadero = (x, h) => h === 4 && (x === 1 || x === 4);
  /** Tolva cuya palanca tiene a mano: { f, k, ap: desde el apeadero }, o null. La de los apeaderos abre, por un cable, la tolva de abajo. */
  const palanca = r => r.x === 0 || r.x === 5 ? { f: AJ.planta.indexOf(r.h), k: r.x ? 1 : 0, ap: false } : enApeadero(r.x, r.h) ? { f: 1, k: r.x === 4 ? 1 : 0, ap: true } : null;

  function suma(e, p) {
    const antes = Math.floor(e.puntos / AJ.premio); e.puntos += e.doble ? p * 2 : p;
    if (Math.floor(e.puntos / AJ.premio) > antes && !e.doble) { if (e.vidas < AJ.vidas) { e.vidas = AJ.vidas; e.ev.push('perdon'); } else { e.doble = true; e.ev.push('doble'); } }
  }
  function fallo(e, tipo, k = 0, f = 0) {   // desborda (lado k, tolva f) · hueco · calambre · techo
    e.vidas--; e.respiro = AJ.respiroTics; e.doble = false; e.sig = Math.max(e.sig, 8); e.fallo = { tipo, k, f, x: e.r.x }; e.ev.push('fallo:' + tipo);
    if (tipo !== 'desborda') Object.assign(e.r, AJ.inicio, { cab: -1, tira: 0 });
    if (e.vidas <= 0) e.fin = true;
  }
  function llega(e, f, k) {
    if (++e.tolva[f][k] <= AJ.cap) { e.ev.push('cae'); return; }
    e.tolva[f][k] = 0; if (!f) e.rampa[k] = [];   // se vacía, y con la de arriba también su rampa: un respiro
    fallo(e, 'desborda', k, f);
  }

  function tic(e) {
    e.ev = []; e.t++; e.fallo = null;
    if (e.respiro > 0) e.respiro--; if (e.r.tira > 0) e.r.tira--;
    // 1. Los ascensores (tics pares). Quien siga dentro al llegar al final, fallo
    if (e.t % 2 === 0) {
      e.asc = e.asc.map(a => a.map(c => (c + 1) % AJ.ciclo));
      const l = enAscensor(e.r); if (l >= 0) { const h = alturaR(e); if (l === 0 && h === null) fallo(e, 'calambre'); else if (l === 1 && h === 0) fallo(e, 'techo'); if (e.fin) return; }
    }
    // 2. Lo que se ha soltado llega a la tolva de abajo o al camión
    const caen = e.caen; e.caen = [];
    for (const c of caen) { if (c.f === 1) { e.cubos[c.k]++; e.ev.push('cubo:' + c.k); } else { llega(e, 1, c.k); if (e.fin) return; } }
    // 3. Las rampas (tics impares)
    if (e.t % 2) for (const k of [0, 1]) {
      const llegan = e.rampa[k].filter(p => p + 1 >= AJ.rampa).length; e.rampa[k] = e.rampa[k].map(p => p + 1).filter(p => p < AJ.rampa);
      for (let i = 0; i < llegan; i++) { llega(e, 0, k); if (e.fin) return; }
    }
    // 4. Briska: se agacha (aviso) y suelta
    const b = e.briska;
    if (b.t > 0) { if (--b.t === 0) { e.rampa[b.k].push(0); e.ev.push('caca'); } }
    else if (--e.sig <= 0) {
      let k = rnd(e) < .5 ? 0 : 1; if (k === b.k && ++e.seguidas >= 3) k = 1 - k; if (k !== b.k) e.seguidas = 0;
      b.k = k; b.t = AJ.agacha; e.sig = Math.max(1, Math.round(curva(e, 2) + (rnd(e) - .5) * 4 - AJ.agacha)); e.ev.push('agacha');
    }
  }

  /** Raquel, una casilla: 'izq' / 'der'. «tarde»: vale la cabina que acaba de irse. Devuelve lo que ha pasado, para el sonido. */
  function mover(e, dir, tarde = false) {
    const r = e.r, h = alturaR(e), nx = r.x + (dir === 'izq' ? -1 : 1); e.fallo = null; r.tira = 0;
    if (nx === 2 || nx === 3) {
      const l = nx - 2; let cab = cabinaEn(e, l, h); if (cab < 0 && tarde) cab = cabinaEn(e, l, h, -1);
      r.x = nx; if (cab < 0) { fallo(e, 'hueco'); return 'cae'; }
      r.cab = cab; return 'entra';
    }
    if (!haySitio(nx, h)) return 'bloq';
    const sale = r.cab >= 0; Object.assign(r, { x: nx, h, cab: -1 }); return sale ? 'sale' : 'paso';
  }
  /** Raquel tira de la palanca: suelta una caca. */
  function soltar(e) {
    const p = palanca(e.r); if (!p) return 'bloq';
    e.r.tira = 2; if (!e.tolva[p.f][p.k]) return 'vacio';
    e.tolva[p.f][p.k]--; e.caen.push(p); e.ev = []; suma(e, p.f ? AJ.puntos.cubo : AJ.puntos.suelta);
    return 'suelta';
  }
  const motor = { AJ, SITIOS, haySitio, nuevo, tic, mover, soltar, msTic, curva, altura, alturaR, cabinaEn, enAscensor, palanca, cuantas };
  if (typeof window === 'undefined') { module.exports = motor; return; }
  window.cacasMotor = motor;

  // ---------- Interfaz ----------
  const cv = document.getElementById('ccb-canvas');
  if (!cv) return;
  const $ = id => document.getElementById(id), g = cv.getContext('2d'), pant = $('ccb-pantalla'), aviso = $('ccb-aviso');
  let E = null, modo = 'A', dpr = 1, esc = 1, V = 600, R = 90, W = 0, H = 0, fondo = null;
  let proximo = 0, ultTic = 0, congela = 0, pausa = false, ultimoMov = -1e9, pendiente = null, pedido = 0, golpe = null, destello = [0, 0], cuesta = [0, 0];

  // ---------- Sonido (pitidos de maquinita) ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('ccb-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('ccb-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function bip(f, dur, vol = .07, ret = 0, fFin) {
    if (!AC || mudo) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), gn = AC.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.setValueAtTime(vol, t + dur * .8); gn.gain.linearRampToValueAtTime(.0001, t + dur);
    o.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const S = {
    tic: l => bip(l ? 1050 : 840, .014, .022), paso: () => bip(2093, .022, .045), bloq: () => bip(130, .05, .05),
    entra: () => { bip(1397, .03, .05); bip(1865, .035, .05, .03); },
    suelta: () => { bip(620, .03, .07); bip(930, .04, .07, .03); }, vacio: () => bip(300, .03, .04), cubo: () => { bip(1175, .045, .07); bip(1568, .07, .07, .045); },
    caca: () => bip(210, .13, .08, 0, 75), alarma: () => { bip(1760, .05, .06); bip(1760, .05, .06, .09); },
    ay: () => [0, 1, 2, 3].forEach(i => { bip(392, .12, .1, i * .3); bip(277, .14, .1, i * .3 + .13); }),
    premio: () => [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => bip(f, .08, .07, i * .08)),
    listo: () => [1047, 1047, 1568].forEach((f, i) => bip(f, .09, .07, i * .16)),
    fin: () => [523, 494, 440, 392, 330, 262].forEach((f, i) => bip(f, .17, .08, i * .18)),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Figuras de cristal líquido ----------
  // Siluetas propias en un solo tono: F rellena, L traza, y C y K hacen lo mismo pero cortando (los huecos claros entre segmentos).
  const TINTA = '#171b18';
  function pluma(c) {
    const pon = (corta, f) => { c.globalCompositeOperation = corta ? 'destination-out' : 'source-over'; c.fillStyle = c.strokeStyle = TINTA; f(); };
    const P = p => typeof p === 'string' ? new Path2D(p) : (q => { p.forEach((a, i) => q[i ? 'lineTo' : 'moveTo'](...a)); return q; })(new Path2D());
    const raya = corta => (p, w) => pon(corta, () => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(P(p)); });
    const bola = corta => (x, y, a, b = a, giro = 0) => pon(corta, () => { c.beginPath(); c.ellipse(x, y, a, b, giro, 0, 7); c.fill(); });
    return { F: p => pon(false, () => c.fill(P(p))), C: p => pon(true, () => c.fill(P(p))), L: raya(false), K: raya(true), O: bola(false), Q: bola(true) };
  }
  /** Raquel mirando a la derecha, 100 de alto con los pies en y = 0. b: brazos (el de detrás y el de delante), p: piernas, cara: '' | 'ko'. */
  function raquel(z, { b, p, cara }) {
    const brazo = q => { z.K(q, 13); z.L(q, 8); const [x, y] = q[q.length - 1]; z.Q(x, y, 6); z.O(x, y, 4.6); };
    const pierna = q => { z.K(q, 14); z.L(q, 9.5); const [x, y] = q[q.length - 1]; z.K([[x - 6, y - 2.5], [x + 6, y - 2.5]], 2); z.F(`M${x - 6},${y - 1.5} L${x + 4},${y - 1.5} C${x + 12},${y - 1} ${x + 12},${y + 5} ${x + 11},${y + 5} L${x - 6},${y + 5} Z`); };
    z.F('M-13,-84 C-27,-82 -29,-64 -25,-56 C-31,-50 -26,-41 -20,-44 C-16,-37 -8,-39 -7,-46 L-4,-80 Z');   // melena ondulada
    z.F('M15,-80 C23,-72 22,-60 19,-55 C23,-49 17,-44 13,-49 L9,-60 Z');
    brazo(b[0]); p.forEach(pierna);
    z.K('M-12,-52 L11,-52 C17,-46 16,-34 13,-27 L-12,-27 C-16,-34 -17,-46 -12,-52 Z', 4); z.F('M-11,-52 L10,-52 C16,-46 15,-34 13,-27 L-12,-27 C-15,-34 -16,-46 -11,-52 Z');   // cazadora
    z.K('M4,-52 C6,-44 5,-36 5,-27', 1.8); z.K([[-13, -31], [14, -31]], 1.6);
    z.Q(2, -67, 17.5, 16); z.L('M-13,-73 C-14,-52 0,-50 5,-51 C17,-52 19,-62 18,-73', 2.6);                  // cara
    if (cara === 'ko') { for (const x of [-1, 11]) { z.L([[x - 3, -72], [x + 3, -66]], 2.4); z.L([[x + 3, -72], [x - 3, -66]], 2.4); } z.O(6, -58, 4, 3); }
    else { z.O(1, -69, 2.3, 3.8); z.O(11, -69, 2.3, 3.8); z.F('M-3,-62 Q6,-60 15,-62 Q13,-53 6,-53 Q-1,-53 -3,-62 Z'); z.K('M0,-60.4 Q6,-59 12,-60.4', 1.5); }
    z.L('M-13,-76 C-15,-68 -14,-60 -11,-55', 4.5);                                                            // mechón
    z.K('M-17,-76 L30,-74', 4); z.F('M-17,-77 C-19,-102 17,-107 20,-82 C28,-82 36,-78 35,-73 C24,-77 6,-78 -17,-77 Z'); z.K('M-15,-82 C-4,-88 10,-88 20,-81', 1.8); z.O(2, -101, 3, 2);   // gorra
  }
  const POSE = {
    sube: { b: [[[-10, -47], [-19, -38], [-13, -30]], [[11, -47], [21, -54], [29, -68]]], p: [[[-6, -26], [-9, -15], [-11, -5]], [[7, -26], [10, -15], [9, -5]]] },
    baja: { b: [[[-10, -47], [-20, -42], [-25, -50]], [[11, -47], [20, -40], [29, -38]]], p: [[[-6, -26], [-13, -16], [-17, -5]], [[7, -26], [13, -17], [10, -5]]] },
    anda: { b: [[[-10, -47], [-20, -40], [-22, -29]], [[11, -47], [20, -39], [26, -46]]], p: [[[-5, -26], [-9, -15], [-20, -9]], [[6, -26], [14, -17], [14, -5]]] },
    viaja: { b: [[[-10, -47], [-21, -44], [-28, -54]], [[11, -47], [22, -43], [29, -53]]], p: [[[-6, -26], [-13, -17], [-10, -5]], [[7, -26], [15, -17], [11, -5]]] },
    espera: { b: [[[-10, -47], [-21, -40], [-12, -32]], [[11, -47], [22, -56], [22, -84]]], p: [[[-6, -26], [-7, -15], [-8, -5]], [[7, -26], [9, -15], [15, -6]]] },
    ko: { cara: 'ko', b: [[[-10, -47], [-22, -52], [-29, -62]], [[11, -47], [23, -52], [29, -64]]], p: [[[-6, -26], [-15, -18], [-22, -8]], [[7, -26], [16, -17], [24, -9]]] },
  };
  /** Briska mirando a la derecha (el trasero, a la izquierda), 104 de ancho. ya: agachada, apretando. */
  function briska(z, ya) {
    const pata = (q, w = 9) => { z.K(q, w + 4); z.L(q, w); const [x, y] = q[q.length - 1]; z.F(`M${x - 5},${y - 1} h9 c5,0 6,4 5,5 h-14 z`); };
    z.L(ya ? 'M15,-34 C6,-44 4,-54 9,-66' : 'M14,-49 C4,-52 1,-60 3,-68', 5.5);
    pata(ya ? [[30, -22], [20, -13], [28, -5]] : [[28, -34], [24, -18], [28, -5]]); pata(ya ? [[72, -34], [74, -18], [74, -5]] : [[72, -34], [73, -18], [73, -5]], 8);
    z.F(ya ? 'M12,-26 C8,-42 24,-56 44,-59 C56,-62 72,-60 76,-50 C78,-40 72,-31 60,-29 C46,-27 40,-14 26,-12 C16,-12 13,-18 12,-26 Z' : 'M12,-44 C9,-57 24,-61 42,-58 C54,-60 70,-62 76,-52 C78,-42 74,-33 64,-29 C48,-26 34,-27 24,-28 C14,-30 12,-36 12,-44 Z');
    pata(ya ? [[22, -22], [10, -12], [18, -5]] : [[19, -36], [13, -20], [17, -5]], 10); pata(ya ? [[63, -34], [64, -18], [63, -5]] : [[63, -34], [62, -18], [61, -5]], 8.5);
    z.K('M66,-58 L82,-44', 3); z.F('M62,-60 C62,-80 80,-86 91,-79 C96,-76 97,-71 101,-69 C108,-67 107,-56 100,-55 C92,-54 88,-52 82,-50 C72,-48 64,-52 62,-60 Z');   // cabeza
    z.K('M64,-50 C70,-45 77,-45 83,-48', 2.6);                                                                   // collar
    z.K('M72,-78 C64,-74 63,-58 69,-51 C76,-52 80,-66 77,-77', 2.2);                                             // oreja
    if (ya) { z.K('M84,-73 L91,-71', 2.2); z.K('M84,-68 L91,-71', 2.2); } else { z.Q(87, -71, 2.7); }
    z.K('M91,-59 C95,-58 99,-59 102,-61', 1.8); z.Q(103.5, -66.5, 1.2);
    z.K('M20,-46 C28,-50 34,-50 40,-49', 1.8);
    if (ya) for (const [x, y] of [[96, -90], [106, -82]]) z.F(`M${x},${y - 6} c3,4 3,7 0,8 c-3,-1 -3,-4 0,-8 z`);
  }
  function caca(z) {
    z.F('M3,-38 C9,-34 10,-30 8,-27 L-8,-27 C-9,-32 -1,-32 3,-38 Z'); z.F('M-10,-26 H10 C16,-24 16,-16 12,-15 H-12 C-16,-16 -16,-24 -10,-26 Z'); z.F('M-14,-14 H14 C22,-12 22,-1 16,0 H-16 C-22,-1 -22,-12 -14,-14 Z');
    for (const x of [-6, 6]) { z.Q(x, -18, 3.6, 4); z.O(x, -17.5, 1.7); } z.K('M-6,-7.5 Q0,-3.5 6,-7.5', 2);
  }
  function plof(z) {
    z.F('M-30,0 C-36,-8 -26,-12 -20,-10 C-24,-20 -12,-24 -8,-17 C-6,-28 8,-28 9,-18 C16,-24 25,-18 20,-10 C28,-13 36,-6 30,0 Z'); z.K('M-14,-7 Q-8,-11 -4,-7', 2); z.K('M4,-7 Q9,-11 14,-7', 2);
    for (const [x, y, r] of [[-30, -22, 3], [-18, -32, 2.6], [2, -36, 3.2], [20, -31, 2.6], [32, -20, 3]]) z.O(x, y, r);
  }
  function camion(z) {   // el de la basura: caja abierta debajo de la tolva y cabina hacia dentro, con quien conduce
    z.F('M4,-48 L60,-48 L56,-16 L8,-16 Z'); for (const x of [18, 32, 46]) z.K([[x, -44], [x + (32 - x) * .06, -20]], 2.6); z.F('M0,-54 H64 V-49 H0 Z');
    z.F('M64,-58 H86 C94,-58 97,-48 100,-36 C105,-34 106,-30 106,-16 H64 Z'); z.C('M69,-53 H85 C89,-53 91,-46 93,-37 H69 Z'); z.K([[66, -30], [102, -30]], 1.8); z.Q(102, -24, 2.4);
    z.F('M2,-15 H107 V-9 H2 Z'); for (const x of [20, 84]) { z.Q(x, -8, 11); z.O(x, -8, 9); z.Q(x, -8, 3.4); }
    z.O(79, -44, 5.4, 5.6); z.F('M73,-46 C72,-53 85,-53 85,-46 L90,-45 V-43.5 H73 Z'); z.F('M71,-37 C72,-40 86,-40 88,-37 Z'); z.K([[80, -43], [84, -43]], 1.4);
  }
  function cabina(z, sube) {
    z.F('M-20,0 H20 V8 H-20 Z'); for (const x of [-12, 0, 12]) z.K(sube ? [[x - 3.4, 5.6], [x, 2.4], [x + 3.4, 5.6]] : [[x - 3.4, 2.4], [x, 5.6], [x + 3.4, 2.4]], 1.7);
  }
  function rayo(z) { z.F('M0,-30 L12,-32 L6,-20 L14,-20 L-2,0 L2,-14 L-6,-13 Z'); }
  // nombre: [ancho, alto, ancla x, ancla y, cómo se dibuja] en sus propias unidades
  const FIG = { caca: [46, 42, 23, 40, caca], plof: [76, 42, 38, 40, plof], camion: [110, 64, 1, 61, camion], baja: [44, 11, 22, 1, z => cabina(z, false)], sube: [44, 11, 22, 1, z => cabina(z, true)], rayo: [26, 36, 10, 34, rayo],
    quieta: [112, 100, 2, 95, z => briska(z, false)], aprieta: [112, 104, 2, 99, z => briska(z, true)] };
  for (const p in POSE) FIG['r-' + p] = [76, 112, 38, 106, z => raquel(z, POSE[p])];
  const cache = new Map();
  function hoja(n, s) {
    const q = n + s.toFixed(3); let c = cache.get(q); if (c) return c;
    const [w, h, ax, ay, f] = FIG[n], k = s * esc * dpr; c = document.createElement('canvas'); c.width = Math.ceil(w * k) + 2; c.height = Math.ceil(h * k) + 2;
    const x = c.getContext('2d'); x.scale(k, k); x.translate(ax, ay); f(pluma(x)); cache.set(q, c); return c;
  }
  /** Enciende un segmento con su ancla en (x, y). tenue: apagado (el fantasma). */
  function pon(n, x, y, s = 1, { esp = false, tenue = 0, giro = 0, alto = 1 } = {}, c = g) {
    const i = hoja(n, s), [, , ax, ay] = FIG[n], w = i.width / dpr / esc, h = i.height / dpr / esc;
    const dib = (dx, dy, a) => { c.save(); c.globalAlpha = a; c.translate(x + dx, y + dy); if (giro) c.rotate(giro * Math.PI / 180); c.scale(esp ? -1 : 1, alto); c.drawImage(i, -ax * s, -ay * s, w, h); c.restore(); };
    if (tenue) return dib(0, 0, tenue); dib(1.6, 2.2, .13); dib(0, 0, .94);
  }

  // ---------- Medidas (en un ancho de 400) ----------
  const X = [89, 134, 178.5, 221.5, 266, 311], xT = k => k ? 369 : 31, lado = k => k ? 1 : -1;
  const TEJADO = 122, Y = h => TEJADO + 34 + h * R, calle = () => Y(4) + 46, alta = () => Math.min(80, R - 15);   // Y(h): suelo de esa altura
  const altoT = () => Math.min(88, R - 20), base = f => Y(2 + f) - 12, hueco = () => (altoT() - 15) / 3;
  const RAMPA = [[108, 0], [84, .24], [59, .52], [38, .84]], pRampa = (k, i) => [200 + lado(k) * (200 - RAMPA[i][0]), TEJADO + 6 + RAMPA[i][1] * (base(0) - altoT() - TEJADO - 6)];
  function medir() {
    dpr = Math.min(3, devicePixelRatio || 1); const m = cv.parentElement.getBoundingClientRect(), aw = m.width - 12, ah = m.height - 12;
    const quiere = 400 * ah / aw; R = Math.max(82, Math.min(122, (quiere - 212) / 4)); V = calle() + 10; esc = Math.min(aw / 400, ah / V); W = 400 * esc; H = V * esc;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cache.clear(); fondo = null;
  }

  // ---------- Pantalla ----------
  const caja = (c, x, y, w, h, r, f, b, a = 1.5) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (b) { c.strokeStyle = b; c.lineWidth = a; c.stroke(); } };
  const trazo = (c, p, a, f = TINTA) => { c.strokeStyle = f; c.lineWidth = a; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); };
  const letra = (c, t, x, y, q, al = 'center', a = .94, halo = 0) => { c.save(); c.globalAlpha = a; c.font = `900 ${q}px "Nunito",system-ui,sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; if (halo) { c.lineJoin = 'round'; c.lineWidth = halo; c.strokeStyle = '#cdd4bb'; c.strokeText(t, x, y); } c.fillStyle = TINTA; c.fillText(t, x, y); c.restore(); };
  function tolva(c, f, k) {
    const x = xT(k), y = base(f), h = altoT(), w = 21; c.save(); c.globalAlpha = .94;
    trazo(c, [[x - w - 5, y - h - 5], [x - w, y - h + 3], [x - w, y - 13], [x - 8, y - 2]], 4.5); trazo(c, [[x + w + 5, y - h - 5], [x + w, y - h + 3], [x + w, y - 13], [x + 8, y - 2]], 4.5); c.restore();
  }
  const ejeAp = k => [X[k ? 4 : 1] + lado(k) * 35, Y(4) - 12 - altoT() * .42];   // eje de la palanca del apeadero: a la misma distancia de Raquel que las otras
  function palancaDib(c, f, k, abajo, a = .94, ap = false) {
    const [x, y] = ap ? ejeAp(k) : [xT(k) - lado(k) * 23, base(f) - altoT() * .42], d = -lado(k); c.save(); c.globalAlpha = a; trazo(c, [[x, y], [x + d * 13, y + (abajo ? 9 : -11)]], 3.6); c.fillStyle = TINTA; c.beginPath(); c.arc(x + d * 14, y + (abajo ? 10 : -12), 4.4, 0, 7); c.fill(); c.restore();
  }
  function compuerta(c, f, k, abierta, a = .94) { const x = xT(k), y = base(f), d = -lado(k); c.save(); c.globalAlpha = a; trazo(c, abierta ? [[x + d * 8, y], [x + d * 12, y + 11]] : [[x - 6, y + 1], [x + 6, y + 1]], 3.6); c.restore(); }
  // Dónde y cómo se ve a Raquel en cada casilla: como en las maquinitas, cada sitio tiene su dibujo fijo
  function dondeR(x, h, tira) {
    const s = alta() / 100, y = Y(h); if (x === 0 || x === 5) return [tira ? 'r-baja' : 'r-sube', X[x], y - 4, s, { esp: x === 0 }];
    if (enApeadero(x, h)) return [tira ? 'r-baja' : 'r-sube', X[x], y - 4, s, { esp: x === 1 }];
    if (x === 2 || x === 3) return ['r-viaja', X[x], y - 4, s, { esp: x === 2 }];
    return [h === 2 || h === 3 ? 'r-anda' : 'r-espera', X[x], y - 4, s, { esp: h !== 1 && x === 4 }];
  }
  function pintaFondo() {
    fondo = document.createElement('canvas'); fondo.width = cv.width; fondo.height = cv.height; const c = fondo.getContext('2d'); c.scale(dpr * esc, dpr * esc);
    caja(c, 0, 0, 400, V, 7, '#cdd4bb'); c.save(); c.beginPath(); c.roundRect(0, 0, 400, V, 7); c.clip();
    // Lo impreso: colores planos y suaves
    const S = calle(), li = 'rgba(96,98,78,.38)', caja2 = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
    caja2(0, 50, 400, S - 50, '#c2d1c8'); c.fillStyle = '#d9e0cd'; for (const [x, y, r] of [[40, 92, 13], [56, 86, 17], [74, 93, 12], [330, 80, 12], [347, 74, 16], [365, 81, 12]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.fillStyle = '#b3c6bd'; for (const [x, w, h] of [[-4, 34, 150], [30, 30, 110], [342, 28, 130], [370, 36, 175]]) c.fillRect(x, S - h - 60, w, h + 60);
    caja2(67, TEJADO, 266, S - TEJADO, '#dccfae'); c.strokeStyle = 'rgba(150,120,80,.20)'; c.lineWidth = 1; for (let y = TEJADO + 12, n = 0; y < S; y += 12, n++) { c.beginPath(); c.moveTo(67, y); c.lineTo(333, y); for (let x = 67 + (n % 2) * 14; x < 333; x += 28) { c.moveTo(x, y); c.lineTo(x, y + 12); } c.stroke(); }
    for (const x of [71, 245]) { caja2(x, Y(2) - R + 14, 84, R - 14, '#e2c9b4'); caja2(x, Y(2) + 5, 84, R - 5, '#c4d3c0'); }
    { const y = TEJADO + 30, h = R * .62; caja(c, 100, y, 40, h, 2, '#c6d5cd', li); trazo(c, [[120, y], [120, y + h]], 1.2, li); trazo(c, [[100, y + h / 2], [140, y + h / 2]], 1.2, li); caja2(96, y + h, 48, 5, '#a9785c'); }
    caja2(156, TEJADO + 6, 88, S - TEJADO - 6, '#b8bfab'); trazo(c, [[200, TEJADO + 6], [200, S]], 1.5, li); for (const [x, d] of [[178.5, 1], [221.5, -1]]) { trazo(c, [[x, TEJADO + 6], [x, S]], 1.2, li); c.fillStyle = 'rgba(236,238,220,.75)'; for (const h of [.55, 1.55, 2.55, 3.55]) { const y = Y(h); c.beginPath(); c.moveTo(x - 9, y - d * 5); c.lineTo(x + 9, y - d * 5); c.lineTo(x, y + d * 7); c.fill(); } }
    caja2(156, S - 9, 88, 9, '#d8b65c'); for (let x = 156; x < 244; x += 16) { c.fillStyle = '#8d8a70'; c.beginPath(); c.moveTo(x, S); c.lineTo(x + 8, S); c.lineTo(x + 14, S - 9); c.lineTo(x + 6, S - 9); c.fill(); }
    caja2(0, S, 400, 12, '#a3a58c'); caja2(67, TEJADO - 1, 266, 7, '#a9785c');
    // escaleras de mano (hasta el techo de los camiones) y rótulo de los apeaderos (impresas)
    for (const x of [82, 318]) { trazo(c, [[x - 6, Y(3) + 6], [x - 6, S - 54]], 2, '#94967c'); trazo(c, [[x + 6, Y(3) + 6], [x + 6, S - 54]], 2, '#94967c'); for (let y = Y(3) + 14; y < S - 54; y += 11) trazo(c, [[x - 6, y], [x + 6, y]], 1.6, '#94967c'); }
    c.font = '900 6.8px "Nunito",system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(80,82,62,.8)'; for (const k of [0, 1]) c.fillText('APEADERO', X[k ? 4 : 1], Y(4) + 17); c.fillText('APEADERO', X[4], Y(1) + 17);
    // Lo fijo en negro: tejado, suelos, apeaderos, rampas y tolvas
    const suelo = (a, b, y) => { c.fillStyle = TINTA; c.globalAlpha = .94; c.fillRect(a, y, b - a, 3); c.fillRect(a, y + 5, b - a, 1.6); c.globalAlpha = 1; };
    for (const h of [2, 3]) { suelo(66, 155, Y(h)); suelo(245, 334, Y(h)); } suelo(114, 155, Y(4)); suelo(245, 286, Y(4)); suelo(245, 286, Y(1)); c.globalAlpha = .94; c.fillStyle = TINTA; c.fillRect(104, TEJADO - 1, 192, 3.4); c.globalAlpha = 1;
    for (const k of [0, 1]) {
      const p = [0, 1, 2, 3].map(i => pRampa(k, i)); trazo(c, p.map(([x, y], i) => [x - lado(k) * [4, 11, 12, 11][i], y + [0, 1, 2, 3][i]]), 3, TINTA);
      for (const f of [0, 1]) { tolva(c, f, k); for (const a of [0, 1]) { palancaDib(c, f, k, a, .06); compuerta(c, f, k, a, .06); } for (let i = 0; i < 3; i++) pon('caca', xT(k), ySlot(f, i), hueco() / 40, { tenue: .06 }, c); pon('caca', xT(k), yCae(f), .5, { tenue: .05 }, c); }
      for (const [x, y] of p) pon('caca', x, y, .5, { tenue: .055 }, c); pon('camion', k ? 398 : 2, S, .98, { esp: !!k }, c); pon('plof', k ? 317 : 83, S - 52, .8, { tenue: .05 }, c);
      for (const n of ['quieta', 'aprieta']) pon(n, 200 + lado(k) * 87, TEJADO - 1, .8, { esp: !!k, tenue: .035 }, c);
    }
    // el cable que va de la tolva de abajo a la palanca del apeadero, por una polea en la esquina de la casa
    for (const k of [0, 1]) {
      const [x, y] = ejeAp(k), q = xT(k) - lado(k) * 33, yp = base(1) + 28; trazo(c, [[xT(k) - lado(k) * 9, base(1) + 2], [q, yp], [x, y]], 1.6); caja(c, x - 4, y - 5, 8, 10, 2, TINTA);
      c.fillStyle = TINTA; c.beginPath(); c.arc(q, yp, 4.6, 0, 7); c.fill(); c.fillStyle = '#cdd4bb'; c.beginPath(); c.arc(q, yp, 1.7, 0, 7); c.fill(); for (const a of [0, 1]) palancaDib(c, 1, k, a, .06, true);
    }
    // todos los sitios donde puede verse a Raquel y a las cabinas, apagados
    for (const [x, h] of SITIOS) for (const t of x === 0 || x === 5 || enApeadero(x, h) ? [0, 1] : [0]) { const [n, a, b, s, o] = dondeR(x, h, t); pon(n, a, b, s, { ...o, tenue: .032 }, c); }
    for (const x of [2, 3]) for (let h = 0; h < 5; h++) { if (h) { const [n, a, b, s, o] = dondeR(x, h); pon(n, a, b, s, { ...o, tenue: .032 }, c); } pon(x === 2 ? 'baja' : 'sube', X[x], Y(h) - 4, 1, { tenue: .09 }, c); }
    pon('r-ko', X[3], TEJADO + 29, .86, { tenue: .04, alto: .3 }, c); pon('r-ko', 158, S - 22, alta() / 116, { giro: 90, tenue: .04 }, c);
    c.restore(); caja(c, .75, .75, 398.5, V - 1.5, 7, null, 'rgba(40,44,34,.35)', 1.5);
  }
  const ySlot = (f, i) => base(f) - 9 - i * hueco(), yCae = f => base(f) + (f ? R * .62 : R * .19 + 10);
  // Números de siete segmentos (con el 8 apagado detrás)
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  function cifras(t, x, y, h) {
    const w = h * .5, a = h * .15, q = a * .16, G = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] };
    [...t].forEach((d, i) => { for (const s of 'abcdefg') { let [x1, y1, x2, y2] = G[s]; const X0 = x + i * (w + h * .27), v = x1 === x2, m = a / 2; x1 = X0 + x1 * w; x2 = X0 + x2 * w; y1 = y + y1 * h; y2 = y + y2 * h; g.globalAlpha = d !== ' ' && SEG[+d].includes(s) ? .94 : .055; g.fillStyle = TINTA; g.beginPath();
      (v ? [[x1, y1 + q], [x1 + m, y1 + m + q], [x1 + m, y2 - m - q], [x1, y2 - q], [x1 - m, y2 - m - q], [x1 - m, y1 + m + q]] : [[x1 + q, y1], [x1 + m + q, y1 - m], [x2 - m - q, y1 - m], [x2 - q, y1], [x2 - m - q, y1 + m], [x1 + m + q, y1 + m]]).forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](...p)); g.fill(); } }); g.globalAlpha = 1;
  }

  function pinta(ahora) {
    if (!E) return; if (!fondo) pintaFondo();
    const e = E, r = e.r, luz = Math.floor(ahora / 170) % 2 === 0, S = calle(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fondo, 0, 0); g.setTransform(dpr * esc, 0, 0, dpr * esc, 0, 0);
    // marcador
    cifras(String(e.puntos % 10000).padStart(4, ' '), 16, 11, 29); letra(g, 'JUEGO A', 172, 16, 11, 'center', e.modo === 'A' ? .94 : .09); letra(g, 'JUEGO B', 172, 32, 11, 'center', e.modo === 'B' ? .94 : .09); letra(g, '×2', 220, 24, 19, 'center', e.doble && luz ? .94 : .07);
    letra(g, 'FALLOS', 278, 25, 10.5); for (let i = 0; i < AJ.vidas; i++) { const on = i < AJ.vidas - e.vidas, ult = golpe && i === AJ.vidas - e.vidas - 1; pon('caca', 318 + i * 29, 38, .62, on && (!ult || luz) ? {} : { tenue: .08 }); }
    // Briska (o las dos), y lo que baja por las rampas
    const dos = cuantas(e) === 2, b = e.briska;
    for (const k of dos ? [0, 1] : [b.k]) { const ya = b.t > 0 && b.k === k; pon(ya ? 'aprieta' : 'quieta', 200 + lado(k) * 87 + (ya && b.t === 1 && Math.floor(ahora / 60) % 2 ? 1.5 : 0), TEJADO - 1, .8, { esp: k === 1 }); }
    for (const k of [0, 1]) for (const i of e.rampa[k]) { const [x, y] = pRampa(k, i); pon('caca', x, y, .5); }
    for (const l of [0, 1]) for (const c of e.asc[l]) { const h = altura(l, c); if (h !== null) pon(l ? 'sube' : 'baja', X[l + 2], Y(h) - 4, 1); }
    // tolvas
    const mano = palanca(r);
    for (const f of [0, 1]) for (const k of [0, 1]) {
      const n = e.tolva[f][k], tira = r.tira > 0 && mano?.f === f && mano.k === k, llena = n === AJ.cap && (f ? e.tolva[0][k] > 0 : e.rampa[k].length > 0), roto = golpe?.tipo === 'desborda' && golpe.f === f && golpe.k === k;
      for (let i = 0; i < n; i++) if (!llena || luz || golpe) pon('caca', xT(k), ySlot(f, i), hueco() / 40);
      palancaDib(g, f, k, tira && !mano.ap); if (f) palancaDib(g, f, k, tira && mano.ap, .94, true); compuerta(g, f, k, tira); if (roto && luz) for (const d of [-1, 1]) pon('caca', xT(k) + d * (d === lado(k) ? 16 : 30), base(f) - altoT() - 2 + (d === lado(k) ? -9 : 12), .42);
    }
    const caer = [[0, 0], [0, 0]]; for (const c of e.caen) { const i = caer[c.f][c.k]++; pon('caca', xT(c.k) + i * 3, yCae(c.f) + i * 7, .5); }
    for (const k of [0, 1]) { if (ahora < destello[k]) letra(g, '+' + cuesta[k], k ? 390 - 58 : 68, S - 72, 17); if (golpe?.tipo === 'desborda' && golpe.k === k && luz) { pon('plof', k ? 317 : 83, S - 52, .8); letra(g, '¡PLOF!', k ? 331 : 69, S - 96, 17, 'center', .94, 5); } }
    // Raquel
    if (golpe && golpe.tipo !== 'desborda') {
      if (luz) {
        if (golpe.tipo === 'techo') { pon('r-ko', X[3], TEJADO + 29, .86, { alto: .3 }); letra(g, '¡CHOF!', 296, TEJADO + 26, 17, 'center', .94, 5); }
        else { pon('r-ko', 158, S - 22, alta() / 116, { giro: 90 }); pon('rayo', 122 + 124, S - 8, .9); pon('rayo', 262, S - 14, .75); letra(g, golpe.tipo === 'hueco' ? '¡CATAPLÁN!' : '¡BZZZT!', 200, S - 62, 17, 'center', .94, 5); }
      }
    } else {
      const h = alturaR(e), [n, x, y, s, o] = dondeR(r.x, h, r.tira > 0); pon(n, x, y, s, o);
      if (((r.x === 2 && h === 4) || (r.x === 3 && h === 1)) && luz) letra(g, '!', x + (r.x === 2 ? -19 : 19), y - alta() - 3, 19);
    }
  }

  // ---------- Bucle: el ritmo lo da el motor; Raquel va al instante ----------
  function bucle(ahora) {
    if (!E) return;
    if (!pausa && ahora >= congela) {
      if (golpe) { golpe = null; if (E.fin) { pinta(ahora); terminar(); return; } }
      if (ahora >= proximo) { ultTic = ahora; proximo = Math.max(proximo + msTic(E), ahora + 40); tic(E); S.tic(E.t % 2); eventos(ahora); }
      if (pendiente && ahora - ultimoMov >= AJ.minMs && ahora >= congela) { const p = pendiente; if (!p.tras || E.t > p.tras) { pendiente = null; aplica(p.a, ahora); } }
    }
    pinta(ahora); pedido = requestAnimationFrame(bucle);
  }
  function eventos(ahora) {
    const ev = E.ev; E.ev = [];
    for (const v of ev) {
      if (v === 'caca') S.caca(); else if (v.startsWith('cubo')) S.cubo();
      else if (v === 'perdon') { S.premio(); texto('¡Fallos borrados!'); } else if (v === 'doble') { S.premio(); texto('¡Puntos dobles!'); }
      else if (v.startsWith('fallo')) { golpe = { ...E.fallo }; congela = ahora + AJ.congelaMs; proximo = congela + 250; pendiente = null; S.ay(); vibra([80, 60, 80, 60, 80]); }
    }
    if (!golpe && ev.includes('cae') && [0, 1].some(k => (E.tolva[0][k] === AJ.cap && E.rampa[k].length) || (E.tolva[1][k] === AJ.cap && E.tolva[0][k]))) S.alarma();
  }
  function aplica(a, ahora) {
    ultimoMov = ahora;
    if (a === 'soltar') {
      const x = soltar(E); if (x === 'suelta') { S.suelta(); vibra(12); const { f, k } = palanca(E.r); if (f) { destello[k] = ahora + 500; cuesta[k] = AJ.puntos.cubo * (E.doble ? 2 : 1); } } else if (x === 'vacio') S.vacio(); else S.bloq();
      eventos(ahora); return;
    }
    // manga ancha: la cabina que acaba de irse vale, y a la que está llegando se la espera
    const h = alturaR(E), l = E.r.x + (a === 'izq' ? -1 : 1) - 2; let tarde = false;
    if ((l === 0 || l === 1) && cabinaEn(E, l, h) < 0) {
      if (E.t % 2 === 0 && ahora - ultTic < AJ.gracia) tarde = E.r.cab < 0; else if (E.t % 2 && proximo - ahora < AJ.gracia && E.r.cab < 0 && cabinaEn(E, l, h, 1) >= 0) { pendiente = { a, tras: E.t }; return; }
    } else if (E.r.cab >= 0 && l !== 0 && l !== 1 && !haySitio(l + 2, h) && E.t % 2 && proximo - ahora < AJ.gracia * 1.6) { pendiente = { a, tras: E.t }; return; }   // ya casi está en la planta
    const x = mover(E, a, tarde);
    if (x === 'bloq') S.bloq(); else if (x === 'entra' || x === 'sale') S.entra(); else if (x === 'paso') S.paso();
    eventos(ahora);
  }
  function entrada(a) {
    if (!E || E.fin) return; audio(); if (pausa) { alternaPausa(); return; }
    const ahora = performance.now(); if (ahora < congela) return;
    if (ahora - ultimoMov >= AJ.minMs) { pendiente = null; aplica(a, ahora); } else pendiente = { a };
  }
  let textoT = 0;
  function texto(t, ms = 1300) { const el = $('ccb-texto'); el.textContent = t; el.hidden = false; clearTimeout(textoT); textoT = setTimeout(() => { el.hidden = true; }, ms); }

  // ---------- Controles ----------
  for (const b of document.querySelectorAll('.ccb-btn')) {
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); entrada(b.dataset.dir); }, { passive: false });
    b.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'soltar', ArrowDown: 'soltar', w: 'soltar', W: 'soltar', s: 'soltar', S: 'soltar', ' ': 'soltar' };
  document.addEventListener('keydown', ev => {
    if (pant.hidden || ev.repeat) return;
    if (!aviso.hidden && E?.fin) { if (ev.key === 'Escape') cerrar(); return; }
    const d = TECLAS[ev.key];
    if (d) { ev.preventDefault(); entrada(d); }
    else if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Enter') { ev.preventDefault(); alternaPausa(); }
    else if (ev.key === 'Escape') cerrar();
  });
  let queda = [0, 0];
  function alternaPausa() {
    if (!E || E.fin) return;
    const ahora = performance.now(); pausa = !pausa;
    if (pausa) { queda = [proximo - ahora, congela - ahora]; avisar('<b>Pausa</b><small>Toca cualquier botón para seguir</small>'); }
    else { aviso.hidden = true; proximo = ahora + Math.max(200, queda[0]); congela = ahora + queda[1]; }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && E && !E.fin && !pausa) alternaPausa(); });
  $('ccb-pausa').addEventListener('click', alternaPausa);
  $('ccb-salir').addEventListener('click', cerrar);
  addEventListener('resize', () => { if (!pant.hidden) { medir(); pinta(performance.now()); } });

  function avisar(html, botones) {
    aviso.innerHTML = `<div>${html}</div>`; aviso.hidden = false;
    for (const [t, fn, cl] of botones || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn adv-btn ' + (cl || ''); b.textContent = t; b.addEventListener('click', fn); aviso.appendChild(b); }
  }
  function empezar(m) {
    audio(); modo = m; pant.hidden = false; document.body.classList.add('ccb-jugando'); medir();
    E = nuevo(undefined, modo); pausa = false; congela = 0; pendiente = golpe = null; destello = [0, 0]; aviso.hidden = true; $('ccb-texto').hidden = true;
    proximo = performance.now() + 800; cancelAnimationFrame(pedido); pedido = requestAnimationFrame(bucle); S.listo(); texto('¡Briska tiene ganas!', 1200);
  }
  function cerrar() { cancelAnimationFrame(pedido); E = null; pant.hidden = true; document.body.classList.remove('ccb-jugando'); }
  async function terminar() {
    S.fin(); const p = E.puntos, reto = +pant.dataset.reto || 100, cubos = E.cubos[0] + E.cubos[1];
    avisar(`<b>${p} puntos</b><small>${cubos} ${cubos === 1 ? 'caca' : 'cacas'} al camión · ${p >= reto ? '¡reto cumplido!' : `el dado, con ${reto} puntos`}</small>`, [['Otra vez', () => empezar(modo), 'primario'], [modo === 'A' ? 'Probar el juego B' : 'Volver al juego A', () => empezar(modo === 'A' ? 'B' : 'A')], ['Salir', cerrar]]);
    const r = await window.marcaJuego?.('cacas', p, p >= reto, 1800);
    if (r?.record) aviso.insertAdjacentHTML('afterbegin', '<p class="ccb-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) aviso.querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${r.mejor}`);
  }
  document.querySelectorAll('[data-juego]').forEach(b => b.addEventListener('click', () => empezar(b.dataset.juego)));
  if (location.hash === '#prueba') window.cacasPrueba = { get E() { return E; }, set E(v) { E = v; }, pinta, para: () => cancelAnimationFrame(pedido), golpe: x => { golpe = x; } };
})();
