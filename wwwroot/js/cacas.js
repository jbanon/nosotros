// Cacas al cubo: arcade de pantalla única al estilo de las maquinitas LCD de los 80 (Javier, 2026-12-27). Dibujos, casa y nombres propios.
// Briska, en la azotea, hace caca en dos CINTAS, una por lado. Cada cinta la lleva a la TOLVA de arriba; con la palanca cae a la de
// abajo, y de esa al CUBO. Cada tolva aguanta 3: con la 4.ª se desborda (fallo). Raquel trabaja en medio, con dos ASCENSORES que no
// paran: el izquierdo sube y el derecho baja. Entrar al hueco sin cabina es caerse; quedarse dentro hasta el final, aplastarse. 3 fallos.
// Todo va «a golpe de tic» (en los pares se mueve el lado izquierdo; en los impares, el derecho) y Raquel, al instante, una casilla por toque.
// El motor es puro (window.cacasMotor) y lo usa también el simulador (tools/cacas); la interfaz solo si hay #ccb-canvas.
(() => {
  const AJ = {
    cap: 3, vidas: 3, cinta: 4,      // cacas por tolva · fallos · casillas de cada cinta
    ciclo: 6, cabinas: [0, 2, 4],    // recorrido de cada ascensor (5 alturas a la vista y 1 fuera) y sus tres cabinas
    planta: [1, 3],                  // alturas del ascensor que coinciden con las dos plantas (0 arriba del todo · 4 abajo del todo)
    agacha: 3,                       // tics agachada antes de la caca (el aviso)
    gracia: 95,                      // ms de manga ancha al subirse a una cabina que acaba de irse o está al llegar
    minMs: 45, congelaMs: 1500,      // entre dos toques · parón (con parpadeo) tras un fallo
    respiroTics: 26, respiroK: .35,  // tras un fallo, más despacio un rato
    dos: 60,                         // puntos con los que sube otra Briska a la azotea
    premio: 300, dobleTics: 90,      // cada 300 puntos: se borran los fallos o, si no hay, puntos dobles un rato
    modoB: 140,                      // el juego B empieza como si ya llevaras estos puntos
    // [puntos, ms por tic, tics entre caca y caca]; lineal entre tramos. Al pasar de cada centena afloja un poco y vuelve a apretar
    curva: [[0, 300, 15], [30, 270, 13], [100, 235, 11], [200, 205, 10], [300, 185, 9], [500, 160, 8.4], [800, 140, 7.8], [1200, 122, 7.2]],
    afloja: .12, aflojaPts: 30,
    puntos: { suelta: 1, cubo: 2 },
  };

  // ---------- Motor ----------
  // r.x: 0 balcón izquierdo · 1 ascensor que sube · 2 rellano · 3 ascensor que baja · 4 balcón derecho. r.f: planta (0 arriba, 1 abajo)
  function rnd(e) { e.semilla = (e.semilla * 1103515245 + 12345) & 0x7fffffff; return e.semilla / 0x7fffffff; }
  function nuevo(semilla, modo = 'A') {
    return {
      semilla: semilla ?? Math.floor(Math.random() * 1e9), modo, t: 0, puntos: 0, vidas: AJ.vidas, fin: false, ev: [],
      r: { x: 2, f: 1, cab: -1, mira: 1, tira: 0 },
      asc: [AJ.cabinas.slice(), AJ.cabinas.slice()],   // [sube, baja]
      cinta: [[], []], tolva: [[0, 0], [0, 0]], caen: [],   // tolva[planta][lado] · caen: { f: tolva de la que sale, k }
      briska: { k: 0, t: 0 }, sig: 3, seguidas: 0, cubos: [0, 0],
      respiro: 0, doble: 0, fallo: null,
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
  /** Altura de una cabina (0 arriba … 4 abajo), o null si está fuera. */
  const altura = (l, c) => c === AJ.ciclo - 1 ? null : l === 0 ? 4 - c : c;
  /** Cabina del ascensor l a la altura de la planta f; pasos: -1, la que estaba ahí un paso antes; 1, la que llega en el siguiente. */
  const cabinaEn = (e, l, f, pasos = 0) => e.asc[l].findIndex(c => altura(l, (c + pasos + AJ.ciclo) % AJ.ciclo) === AJ.planta[f]);
  const enAscensor = r => r.x === 1 ? 0 : r.x === 3 ? 1 : -1;
  /** Altura a la que está Raquel (la de su cabina o la de su planta). */
  const alturaR = e => { const l = enAscensor(e.r); return l < 0 ? AJ.planta[e.r.f] : altura(l, e.asc[l][e.r.cab]); };

  function suma(e, p) {
    const antes = Math.floor(e.puntos / AJ.premio); e.puntos += e.doble > 0 ? p * 2 : p;
    if (Math.floor(e.puntos / AJ.premio) > antes) { if (e.vidas < AJ.vidas) { e.vidas = AJ.vidas; e.ev.push('perdon'); } else { e.doble = AJ.dobleTics; e.ev.push('doble'); } }
  }
  function fallo(e, tipo, k = 0, f = 0) {
    e.vidas--; e.respiro = AJ.respiroTics; e.doble = 0; e.sig = Math.max(e.sig, 8);
    e.fallo = { tipo, k, f, x: e.r.x, h: tipo === 'desborda' ? 0 : tipo === 'hueco' ? AJ.planta[e.r.f] : k ? 4 : 0 }; e.ev.push('fallo:' + tipo);
    if (tipo !== 'desborda') Object.assign(e.r, { x: 2, f: 1, cab: -1, tira: 0 });
    if (e.vidas <= 0) e.fin = true;
  }
  function llega(e, f, k) {
    if (++e.tolva[f][k] <= AJ.cap) { e.ev.push('cae'); return; }
    e.tolva[f][k] = 0; if (!f) e.cinta[k] = [];   // se vacía, y con la de arriba también su cinta: un respiro
    fallo(e, 'desborda', k, f);
  }

  function tic(e) {
    e.ev = []; e.t++; e.fallo = null;
    if (e.respiro > 0) e.respiro--; if (e.doble > 0) e.doble--; if (e.r.tira > 0) e.r.tira--;
    const l = e.t % 2;   // lado que se mueve en este tic
    // 1. El ascensor de ese lado; quien siga dentro al salir del recorrido, aplastado
    e.asc[l] = e.asc[l].map(c => (c + 1) % AJ.ciclo);
    if (enAscensor(e.r) === l && altura(l, e.asc[l][e.r.cab]) === null) { fallo(e, 'aplasta', l); if (e.fin) return; }
    // 2. Lo que se ha soltado llega a la tolva de abajo o al cubo
    const caen = e.caen; e.caen = [];
    for (const c of caen) { if (c.f === 1) { e.cubos[c.k]++; e.ev.push('cubo:' + c.k); } else { llega(e, 1, c.k); if (e.fin) return; } }
    // 3. La cinta de ese lado
    const llegan = e.cinta[l].filter(p => p + 1 >= AJ.cinta).length; e.cinta[l] = e.cinta[l].map(p => p + 1).filter(p => p < AJ.cinta);
    for (let i = 0; i < llegan; i++) { llega(e, 0, l); if (e.fin) return; }
    // 4. Briska: se agacha (aviso) y suelta
    const b = e.briska;
    if (b.t > 0) { if (--b.t === 0) { e.cinta[b.k].push(0); e.ev.push('caca'); } }
    else if (--e.sig <= 0) {
      let k = rnd(e) < .5 ? 0 : 1; if (k === b.k && ++e.seguidas >= 3) k = 1 - k; if (k !== b.k) e.seguidas = 0;
      b.k = k; b.t = AJ.agacha; e.sig = Math.max(1, Math.round(curva(e, 2) + (rnd(e) - .5) * 4 - AJ.agacha)); e.ev.push('agacha');
    }
  }

  /** Raquel, una casilla: 'izq' / 'der'. «tarde»: vale la cabina que acaba de irse. Devuelve lo que ha pasado, para el sonido. */
  function mover(e, dir, tarde = false) {
    const r = e.r, d = dir === 'izq' ? -1 : 1, l = enAscensor(r); e.fallo = null; r.mira = d; r.tira = 0;
    if (l >= 0) {   // se baja si la cabina está en una planta, o de un salto si acaba de pasarse de la última
      const h = altura(l, e.asc[l][r.cab]), f = h <= 1 ? 0 : h >= 3 ? 1 : -1;
      if (f < 0) return 'bloq';
      const pelos = h !== AJ.planta[f]; r.f = f; r.x += d; r.cab = -1;
      return pelos ? 'pelos' : 'sale';
    }
    const nx = r.x + d;
    if (nx < 0 || nx > 4) return 'bloq';
    const a = nx === 1 ? 0 : 1; let cab = cabinaEn(e, a, r.f); if (cab < 0 && tarde) cab = cabinaEn(e, a, r.f, -1);
    r.x = nx;
    if (cab < 0) { fallo(e, 'hueco'); return 'cae'; }
    r.cab = cab; return 'entra';
  }
  /** Raquel tira de la palanca del balcón: suelta una caca. */
  function soltar(e) {
    const r = e.r; if (r.x !== 0 && r.x !== 4) return 'bloq';
    const k = r.x ? 1 : 0; r.mira = k ? 1 : -1; r.tira = 2;
    if (!e.tolva[r.f][k]) return 'vacio';
    e.tolva[r.f][k]--; e.caen.push({ f: r.f, k }); e.ev = []; suma(e, r.f ? AJ.puntos.cubo : AJ.puntos.suelta);
    return 'suelta';
  }
  const motor = { AJ, nuevo, tic, mover, soltar, msTic, curva, altura, alturaR, cabinaEn, enAscensor, cuantas };
  if (typeof window === 'undefined') { module.exports = motor; return; }
  window.cacasMotor = motor;

  // ---------- Interfaz ----------
  const cv = document.getElementById('ccb-canvas');
  if (!cv) return;
  const $ = id => document.getElementById(id), g = cv.getContext('2d'), pant = $('ccb-pantalla'), aviso = $('ccb-aviso');
  let E = null, modo = 'A', W = 0, H = 0, dpr = 1, px = 3, cw = 0, ox = 0, rh = 0, yCinta = 0, y0 = 0, yF = 0, fondo = null;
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
    entra: () => { bip(1397, .03, .05); bip(1865, .035, .05, .03); }, pelos: () => [1397, 1865, 2489].forEach((f, i) => bip(f, .035, .06, i * .035)),
    suelta: () => { bip(620, .03, .07); bip(930, .04, .07, .03); }, vacio: () => bip(300, .03, .04), cubo: () => { bip(1175, .045, .07); bip(1568, .07, .07, .045); },
    caca: () => bip(210, .13, .08, 0, 75), alarma: () => { bip(1760, .05, .06); bip(1760, .05, .06, .09); },
    ay: () => [0, 1, 2, 3].forEach(i => { bip(392, .12, .1, i * .3); bip(277, .14, .1, i * .3 + .13); }),
    premio: () => [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => bip(f, .08, .07, i * .08)),
    listo: () => [1047, 1047, 1568].forEach((f, i) => bip(f, .09, .07, i * .16)),
    fin: () => [523, 494, 440, 392, 330, 262].forEach((f, i) => bip(f, .17, .08, i * .18)),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Dibujos de píxel (propios) ----------
  const TINTA = { k: '#1d2622', h: '#7a3f26', s: '#efb893', g: '#7b8580', G: '#59625e', w: '#f7f5e6', b: '#41618c', r: '#c83a3a', t: '#c9a877', T: '#9a7d50', d: '#4d4440', m: '#8a5526', M: '#5f3614', n: '#27407e', o: '#e98a2e', y: '#f0c23c', c: '#d8dee0', v: '#4f8a55', V: '#35653c', p: '#353c3a' };
  const SP = {
    raquel: ['.....ggggg......', '...ggggggggg....', '..gggGgggggGg...', '..gggggggGGGGGG.', '..hhhsssssskk...', '..hhsskssksh....', '..hhsskssksh....', '..hhsssssssh....', '.hhhsswwwwsh....', '.hhhhsssssh.....', '.hhhkksskkh.....', '..hkkkkkkkk.....', '...kkkpkkkkk....', '...skkkpkkks....', '...s.kkkkk.s....', '.....bbbbb......', '....bbbbbb......', '....bbb.bbb.....', '....bb...bb.....', '....bb...bb.....', '...www...www....'],
    tira:   ['.....ggggg......', '...ggggggggg....', '..gggGgggggGg...', '..gggggggGGGGGG.', '..hhhsssssskk...', '..hhsskssksh....', '..hhsskssksh..ss', '..hhsssssssh.kss', '.hhhsswwwwsh.kk.', '.hhhhsssssh.kk..', '.hhhkksskkhkkk..', '..hkkkkkkkkkk...', '...kkkpkkkkk....', '...skkkpkkk.....', '...s.kkkkk......', '.....bbbbb......', '....bbbbbb......', '....bbb..bbb....', '...bb.....bb....', '...bb.....bb....', '..www.....www...'],
    cae:    ['....ggggggg.....', '...gGgggggGg....', '..ggggggggggg...', 's.hhkssskshhh.s.', 's.hhsskksskhh.s.', 'kkhhssssssshhkk.', '.kkhhskkkshhkk..', '..kkhskkkshkk...', '...kkhsssshk....', '...hkkkkkkkh....', '..h.kkkpkkk.h...', '....kkkpkkk.....', '....bbbbbbb.....', '..bbbb...bbbb...', '.wbb.......bbw..', '.w...........w..'],
    javi:   ['...tttttt...', '..ttttttttt.', '..tttttTTTT.', '..ssksskss..', '..ssssssss..', '..ddwwwwdd..', '...dddddd...', '..rrrkkrrr..', '.rrrrkkrrrr.', '.s.rrkkrr.s.', '...bbbbbb...', '...bb..bb...', '..kkk..kkk..'],
    marcos: ['...dddddd...', '..dddddddd..', '..dddddddd..', '..ssksskss..', '..ssssssss..', '...sswwss...', '....ssss....', '..wnnnnnnw..', '.s.nnoonn.s.', '.s.nnoonn.s.', '...nnnnnn...', '...ss..ss...', '..www..www..'],
    briska: ['...............kkkk.....', '.............kkkkkkkk...', '.kk.........kkkkkkwkkk..', '.kk........kkkpkkkkkkkkk', '..kk.......kkppkkkkkkkkk', '..kkk.....kkkppkkkkkkkr.', '...kkkkkkkkkkppkkkkkkr..', '...kkkkkkkkkkkkkrrrr....', '...kkppkkkkkkkkkyk......', '...kkkkkkkkkkkkkkk......', '...kkkkkkkkkkkkkkk......', '...kkk.kkk..kkk.kkk.....', '...kk...kk..kk...kk.....', '...kk...kk..kk...kk.....', '...kkk..kkk.kkk..kkk....'],
    aprieta: ['........................', '.kk............kkkk.....', '.kk..........kkkkkkkk...', '.kkk........kkkkkwwkkk..', '..kkk......kkkpkkkkkkkkk', '...kk......kkppkkkkkkkkk', '...kkkk...kkkppkkkkkkkr.', '....kkkkkkkkkppkkkkkkr..', '...kkkkkkkkkkkkkrrrr....', '..kkkkppkkkkkkkkyk......', '..kkkkkkkkkkkkkkkk......', '..kkkkkkkkkkkkkkkk......', '...kkkkkkkk.kkk.kkk.....', '....kkkkkkk.kk...kk.....', '....kkkkkkk.kkk..kkk....'],
    caca:   ['....M....', '...MmM...', '..MmmmM..', '..MmmmmM.', '.MmmMmmM.', 'MmwkmwkmM', 'MmmmmmmmM', '.MMMMMMM.'],
    plof:   ['M...M..M..M', '.M..mM.mM..', '..Mmmmmmm.M', 'M.mmMmmmmM.', '.mmmmmMmmm.', '..mmMmmmmmM', '.M.mmm.mM..', 'M..M..M..M.'],
    cubo:   ['..vvvvvvvvvv..', '.VVVVVVVVVVVV.', '.vvvvvvvvvvvv.', '..vVvvVVvvVv..', '..vVvVvvVvVv..', '..vVvVvvVvVv..', '..vVvvVVvvVv..', '..vvvvvvvvvv..', '...kk....kk...'],
  };
  const cache = new Map();
  /** Un dibujo ya pintado a su tamaño: n (nombre), espejo, y modo «fantasma» (el segmento apagado de la LCD). */
  function hoja(n, esp, fantasma) {
    const q = n + esp + fantasma + px; let c = cache.get(q); if (c) return c;
    const f = SP[n], w = Math.max(...f.map(r => r.length)), u = Math.round(px * dpr); c = document.createElement('canvas'); c.width = w * u; c.height = f.length * u; const x = c.getContext('2d');
    f.forEach((r, j) => [...r].forEach((l, i) => { if (l === '.') return; x.fillStyle = fantasma ? '#1d2622' : TINTA[l]; x.fillRect((esp ? w - 1 - i : i) * u, j * u, u, u); }));
    cache.set(q, c); return c;
  }
  /** Pone un dibujo con los pies en (x, y). Con sombra corrida, como en las pantallas de cristal líquido. */
  function pon(n, x, y, { esp = false, alto = 1, tenue = 0, vuelta = false } = {}, c = g) {
    const i = hoja(n, esp, !!tenue), w = i.width / dpr, h = i.height / dpr, X = Math.round((x - w / 2) * dpr) / dpr, Y = Math.round((y - h * alto) * dpr) / dpr;
    c.save(); c.imageSmoothingEnabled = false;
    if (vuelta) { c.translate(x, y - h / 2); c.rotate(Math.PI); c.translate(-x, -y + h / 2); }
    if (tenue) { c.globalAlpha = tenue; c.drawImage(i, X, Y, w, h * alto); }
    else { c.globalAlpha = .16; c.drawImage(hoja(n, esp, true), X + 2.5, Y + 3, w, h * alto); c.globalAlpha = 1; c.drawImage(i, X, Y, w, h * alto); }
    c.restore();
  }

  // ---------- Medidas ----------
  const col = i => ox + (i + .5) * cw;                    // siete columnas: tolva · balcón · sube · rellano · baja · balcón · tolva
  const cxR = x => col(x + 1), colT = k => col(k ? 6 : 0);
  const yAlt = h => y0 + h * rh;                         // suelo de la altura h del ascensor (las plantas son la 1 y la 3)
  const xCinta = (k, p) => col(3) + (k ? 1 : -1) * cw * (1.47 + p * .43);
  const yRanura = (f, i) => fondoTolva(f) - px * 7 - i * px * 8;   // cada caca de la tolva, de abajo arriba
  const fondoTolva = f => yAlt(AJ.planta[f]) - px * 5;
  function medir() {
    dpr = Math.min(3, devicePixelRatio || 1);
    const m = cv.parentElement.getBoundingClientRect(), aw = m.width - 12, ah = m.height - 12;
    for (let u = Math.round(6 * dpr); u >= 1; u--) {      // el píxel gordo más grande que quepa
      px = u / dpr; cw = px * 17; const hud = px * 15;
      if (cw * 7 + 4 > aw && u > 1) continue;
      yCinta = hud + px * 20; rh = px * 23; y0 = yCinta + px * 14; yF = y0 + rh * 3 + px * 27;
      if (yF + px * 4 <= ah || u === 1) { const sobra = Math.max(0, ah - yF - px * 4), e = Math.min(sobra, px * 52); rh += e * .24; y0 = yCinta + px * 14 + e * .1; yF = y0 + rh * 3 + px * 27 + e * .18; break; }
    }
    W = Math.min(aw, cw * 7 + px * 14); cw = Math.min((W - 4) / 7, px * 18.5); H = Math.min(ah, yF + px * 4); ox = (W - cw * 7) / 2;
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cache.clear(); fondo = null;
  }

  // ---------- Pantalla ----------
  const caja = (c, x, y, w, h, r, f, b, a = 2) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (b) { c.strokeStyle = b; c.lineWidth = a; c.stroke(); } };
  const raya = (c, P, a, f, tapa = 'butt') => { c.strokeStyle = f; c.lineWidth = a; c.lineCap = tapa; c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); };
  // Lo impreso en el cristal: la casa partida por la mitad, cintas, tolvas, huecos y los segmentos apagados
  function pintaFondo() {
    fondo = document.createElement('canvas'); fondo.width = cv.width; fondo.height = cv.height; const c = fondo.getContext('2d'), K = '#1d2622', suelos = [yAlt(1), yAlt(3)]; c.scale(dpr, dpr);
    const l = c.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#cdd8c0'); l.addColorStop(1, '#bcc9ae'); caja(c, 0, 0, W, H, 10, l);
    c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 10); c.clip();
    // cielo, nubes y tejados del barrio
    const hud = px * 15; c.fillStyle = 'rgba(110,170,205,.34)'; c.fillRect(0, hud, W, yCinta - hud);
    c.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y, r] of [[.13, .34, 1], [.86, .3, 1.15]]) for (const [a, b, q] of [[-7, 0, 4], [0, -2, 6], [7, 0, 4.5]]) { c.beginPath(); c.arc(W * x + a * px * r, hud + (yCinta - hud) * y + b * px, q * px * r * .8, 0, 7); c.fill(); }
    // fachada en sección: papel pintado arriba, azulejo abajo, portal
    const izq = col(1) - cw / 2, der = col(5) + cw / 2, techo = yCinta + px * 5;
    c.fillStyle = 'rgba(214,140,110,.30)'; c.fillRect(0, techo, W, yF - techo);
    c.strokeStyle = 'rgba(120,60,45,.13)'; c.lineWidth = 1; for (let y = techo, n = 0; y < yF; y += px * 4, n++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); for (let x = (n % 2) * px * 5; x < W; x += px * 10) { c.moveTo(x, y); c.lineTo(x, y + px * 4); } c.stroke(); }
    const pared = (y1, y2, f, m) => { for (const [a, b] of [[izq, col(1) + cw / 2], [col(3) - cw / 2, col(3) + cw / 2], [col(5) - cw / 2, der]]) { c.fillStyle = f; c.fillRect(a, y1, b - a, y2 - y1); m(a, b, y1, y2); } };
    pared(techo + px * 3, suelos[0], '#e9dcb6', (a, b, y1, y2) => { c.fillStyle = 'rgba(190,110,90,.25)'; for (let x = a + px * 2; x < b; x += px * 4) c.fillRect(x, y1, px, y2 - y1); });
    pared(suelos[0] + px * 2, suelos[1], '#cfe0df', (a, b, y1, y2) => { c.strokeStyle = 'rgba(60,110,120,.22)'; c.beginPath(); for (let x = a; x < b; x += px * 5) { c.moveTo(x, y1); c.lineTo(x, y2); } for (let y = y2; y > y1; y -= px * 5) { c.moveTo(a, y); c.lineTo(b, y); } c.stroke(); });
    // un cuadro y una ventana en el rellano
    const m = col(3); caja(c, m - px * 6, suelos[0] - rh * 1.35, px * 12, px * 8, 1, '#f5efda', 'rgba(29,38,34,.5)', px * .7); pon('caca', m, suelos[0] - rh * 1.35 + px * 8, { tenue: .28 }, c);
    caja(c, m - px * 6, suelos[1] - rh * 1.5, px * 12, px * 10, 1, 'rgba(110,170,205,.55)', 'rgba(29,38,34,.5)', px * .7); raya(c, [[m, suelos[1] - rh * 1.5], [m, suelos[1] - rh * 1.5 + px * 10]], px * .6, 'rgba(29,38,34,.45)');
    // huecos de los ascensores con sus flechas
    for (const [i, s] of [[2, -1], [4, 1]]) {
      const x = col(i), a = techo + px * 2, b = yF - px * 2; c.fillStyle = 'rgba(40,52,58,.30)'; c.fillRect(x - cw / 2, a, cw, b - a);
      raya(c, [[x - cw / 2 + 1, a], [x - cw / 2 + 1, b]], 2, 'rgba(29,38,34,.55)'); raya(c, [[x + cw / 2 - 1, a], [x + cw / 2 - 1, b]], 2, 'rgba(29,38,34,.55)');
      raya(c, [[x, a], [x, b]], px * .5, 'rgba(29,38,34,.35)');
      c.fillStyle = 'rgba(247,245,230,.5)'; for (const h of [.35, 2, 3.7]) { const y = yAlt(h) - rh * .45; c.beginPath(); c.moveTo(x - px * 4, y - s * px * 2); c.lineTo(x + px * 4, y - s * px * 2); c.lineTo(x, y + s * px * 3); c.fill(); }
      // pinchos no: un muelle arriba o abajo, que es donde uno se aplasta
      c.fillStyle = '#c83a3a'; const yy = s < 0 ? a : b - px * 2; for (let q = 0; q < 6; q++) { c.fillStyle = q % 2 ? '#f0c23c' : K; c.fillRect(x - cw / 2 + q * cw / 6, yy, cw / 6, px * 2); }
    }
    // forjados
    const losa = (a, b, y) => { c.fillStyle = K; c.fillRect(a, y, b - a, px * 1.6); c.fillStyle = 'rgba(29,38,34,.3)'; c.fillRect(a, y + px * 1.6, b - a, px); };
    for (const y of suelos) { losa(izq - px, col(1) + cw / 2, y); losa(col(3) - cw / 2, col(3) + cw / 2, y); losa(col(5) - cw / 2, der + px, y); }
    // la calle
    c.fillStyle = 'rgba(29,38,34,.8)'; c.fillRect(0, yF, W, px * 1.6); c.fillStyle = 'rgba(29,38,34,.22)'; c.fillRect(0, yF + px * 1.6, W, px * 4);
    // azotea y cintas
    c.fillStyle = K; c.fillRect(col(3) - cw * .98, yCinta - px * 1.2, cw * 1.96, px * 6.2); c.fillStyle = '#d8b98a'; c.fillRect(col(3) - cw * .98 + px, yCinta - px * .2, cw * 1.96 - px * 2, px * 4);
    c.fillStyle = K; c.font = `900 ${Math.round(px * 4)}px "Nunito",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WC BRISKA', col(3), yCinta + px * 2, cw * 1.7);
    for (const k of [0, 1]) {
      const a = col(3) + (k ? 1 : -1) * cw, b = colT(k) + (k ? -1 : 1) * cw * .06, x1 = Math.min(a, b), x2 = Math.max(a, b);
      caja(c, x1, yCinta, x2 - x1, px * 4.4, px * 2.2, '#59625e', K, px * .8); for (let x = x1 + px * 2.4; x < x2 - px; x += px * 4) { c.fillStyle = '#cdd8c0'; c.beginPath(); c.arc(x, yCinta + px * 2.2, px, 0, 7); c.fill(); }
      // tolvas: cristal con tres huecos, embudo y soporte
      for (const f of [0, 1]) {
        const x = colT(k), y = fondoTolva(f), h = px * 26, w = px * 6.4;
        c.fillStyle = 'rgba(247,245,230,.62)'; c.strokeStyle = K; c.lineWidth = px * .9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - w - px * 1.4, y - h - px * 2.4); c.lineTo(x - w, y - h + px); c.lineTo(x - w, y - px * 5.5); c.lineTo(x - px * 2.8, y); c.lineTo(x + px * 2.8, y); c.lineTo(x + w, y - px * 5.5); c.lineTo(x + w, y - h + px); c.lineTo(x + w + px * 1.4, y - h - px * 2.4); c.fill(); c.stroke();
        for (let i = 0; i < 3; i++) pon('caca', x, yRanura(f, i) + px * 7.4, { tenue: .07 }, c);
        raya(c, [[x + (k ? -1 : 1) * w, y - px * 9], [col(k ? 5 : 1) + (k ? 1 : -1) * cw * .5, y - px * 9]], px * 1.2, K);
      }
      pon('cubo', colT(k), yF, { tenue: .06 }, c);
    }
    // segmentos apagados: todos los sitios donde puede estar cada cosa
    for (const k of [0, 1]) { for (let p = 0; p < AJ.cinta; p++) pon('caca', xCinta(k, p), yCinta, { tenue: .06 }, c); for (const y of [fondoTolva(0) + px * 9, fondoTolva(1) + px * 11]) pon('caca', colT(k), y, { tenue: .05 }, c); }
    for (const f of [0, 1]) for (const x of [0, 2, 4]) pon('raquel', cxR(x), suelos[f], { tenue: .055, esp: x === 0 }, c);
    for (const l of [0, 1]) for (let h = 0; h < 5; h++) cabina(c, l, h, .08);
    c.restore(); caja(c, 1, 1, W - 2, H - 2, 10, null, 'rgba(29,38,34,.45)', 2);
  }
  function cabina(c, l, h, alfa = 1) {
    const x = col(l ? 4 : 2), y = yAlt(h), w = cw * .44; c.save(); c.globalAlpha = alfa;
    c.fillStyle = '#1d2622'; c.fillRect(x - w, y, w * 2, px * 2); c.fillStyle = l ? '#e98a2e' : '#4f8a55'; c.fillRect(x - w + px, y + px * .5, w * 2 - px * 2, px);
    raya(c, [[x - w + px * .5, y], [x - w + px * .5, y - px * 5]], px * .7, '#1d2622'); raya(c, [[x + w - px * .5, y], [x + w - px * .5, y - px * 5]], px * .7, '#1d2622'); c.restore();
  }
  // Números de siete segmentos (con el 8 apagado detrás)
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  function cifras(t, x, y, h) {
    const w = h * .52, a = h * .13, G = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] };
    [...t].forEach((d, i) => { for (const s of 'abcdefg') { const [x1, y1, x2, y2] = G[s], on = d !== ' ' && SEG[+d].includes(s), X = x + i * (w + h * .26), v = x1 === x2; g.globalAlpha = on ? 1 : .07; raya(g, [[X + x1 * w + (v ? 0 : a * .7), y + y1 * h + (v ? a * .7 : 0)], [X + x2 * w - (v ? 0 : a * .7), y + y2 * h - (v ? a * .7 : 0)]], a, '#1d2622'); } }); g.globalAlpha = 1;
  }
  const letra = (t, x, y, q, f = '#1d2622', al = 'center') => { g.font = `900 ${Math.round(px * q)}px "Nunito",system-ui,sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, x, y); };
  function bocadillo(t, x, y) { g.font = `900 ${Math.round(px * 6)}px "Nunito",system-ui,sans-serif`; const w = g.measureText(t).width + px * 6; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); caja(g, x - w / 2, y - px * 5, w, px * 10, px * 3, '#f7f5e6', '#c83a3a', px); letra(t, x, y + px * .3, 6, '#c83a3a'); }

  function pinta(ahora) {
    if (!E) return; if (!fondo) pintaFondo();
    const e = E, r = e.r, luz = Math.floor(ahora / 170) % 2 === 0; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fondo, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // marcador: modo, puntos y fallos
    cifras(String(e.puntos % 10000).padStart(4, ' '), W / 2 - px * 17, px * 3, px * 9.5);
    letra('JUEGO ' + e.modo, px * 4, px * 5.5, 4.4, '#1d2622', 'left'); if (e.doble > 0 && luz) letra('¡DOBLE!', px * 4, px * 11, 4.8, '#c83a3a', 'left');
    letra('FALLOS', W - px * 4, px * 3.6, 3.6, 'rgba(29,38,34,.75)', 'right');
    for (let i = 0; i < AJ.vidas; i++) { const on = i < AJ.vidas - e.vidas, nuevo = golpe && i === AJ.vidas - e.vidas - 1; pon('caca', W - px * (9 + i * 10), px * 14.6, on && (!nuevo || luz) ? {} : { tenue: .1 }); }
    // Briska (o las dos), la que va a soltar, agachada
    const dos = cuantas(e) === 2, b = e.briska;
    for (const k of dos ? [0, 1] : [b.k]) { const ya = b.t > 0 && b.k === k, tiembla = ya && b.t === 1 ? (Math.floor(ahora / 60) % 2 ? 1 : -1) * px * .5 : 0; pon(ya ? 'aprieta' : 'briska', col(3) + (k ? 1 : -1) * cw * (dos ? .68 : .5) + tiembla, yCinta - px * 1.2, { esp: k === 1 }); }
    if (b.t > 0) letra('!', col(3) + (b.k ? 1 : -1) * cw * 1.55, yCinta - px * 15, 8, '#c83a3a');
    for (const k of [0, 1]) for (const p of e.cinta[k]) pon('caca', xCinta(k, p), yCinta);
    // ascensores
    for (const l of [0, 1]) for (const c of e.asc[l]) { const h = altura(l, c); if (h !== null) cabina(g, l, h); }
    // tolvas, compuertas y palancas
    for (const f of [0, 1]) for (const k of [0, 1]) {
      const n = e.tolva[f][k], x = colT(k), y = fondoTolva(f), d = k ? -1 : 1, tira = r.tira > 0 && r.f === f && r.x === (k ? 4 : 0);
      const roto = golpe?.tipo === 'desborda' && golpe.f === f && golpe.k === k, peligro = f === 0 ? n + e.cinta[k].length > AJ.cap : n === AJ.cap && e.tolva[0][k] > 0;
      if (n === AJ.cap && (peligro || roto) && luz) caja(g, x - px * 6.4, y - px * 25, px * 12.8, px * 19.5, 2, 'rgba(200,58,58,.5)');
      for (let i = 0; i < n; i++) pon('caca', x, yRanura(f, i) + px * 7.4);
      raya(g, tira ? [[x - d * px * 2.8, y], [x - d * px * 4, y + px * 4]] : [[x - px * 3.4, y], [x + px * 3.4, y]], px * 1.2, '#1d2622');
      const X = col(k ? 5 : 1) - d * cw * .5, Y = y - px * 9; raya(g, [[X, Y], [X + d * px * 2.4, Y + (tira ? px * 4 : -px * 4)]], px * 1.2, '#1d2622', 'round'); g.fillStyle = '#c83a3a'; g.beginPath(); g.arc(X + d * px * 2.4, Y + (tira ? px * 4 : -px * 4), px * 1.7, 0, 7); g.fill();
    }
    // lo que va cayendo
    const caer = [[0, 0], [0, 0]]; for (const c of e.caen) { const i = caer[c.f][c.k]++; pon('caca', colT(c.k) + (i % 2 ? px * 2 : 0), fondoTolva(c.f) + px * (c.f ? 11 : 9) + i * px * 5); }
    // los de la calle, con su cubo
    for (const k of [0, 1]) {
      const plof = golpe?.tipo === 'desborda' && golpe.k === k; pon('cubo', colT(k), yF); pon(k ? 'marcos' : 'javi', col(k ? 5 : 1), yF, { esp: k === 0 });
      if (ahora < destello[k]) letra('+' + cuesta[k], colT(k), yF - px * 13.5, 6.5, '#c83a3a');
      if (plof && luz) { pon('plof', col(k ? 5 : 1), yF - px * 8); pon('plof', colT(k), yF - px * 4); }
    }
    // Raquel
    const l = enAscensor(r);
    if (golpe && golpe.tipo !== 'desborda') {
      if (luz) { if (golpe.tipo === 'hueco') pon('cae', cxR(golpe.x), yAlt(golpe.h) + rh * .95, { vuelta: true }); else pon('raquel', col(golpe.k ? 4 : 2), yAlt(golpe.h) + (golpe.k ? px * 2 : -px * 2), { alto: .42 }); }
      bocadillo(golpe.tipo === 'hueco' ? '¡AAAAH!' : '¡CHOF!', cxR(golpe.x), yAlt(golpe.h) + (golpe.tipo === 'hueco' ? -px * 6 : golpe.k ? -px * 18 : px * 7));
    } else {
      const alto = Math.min(1, (yAlt(alturaR(e)) - yCinta - px * 6) / (px * 21));   // arriba del todo ya no cabe: se encoge
      pon(r.tira > 0 ? 'tira' : 'raquel', cxR(r.x), yAlt(alturaR(e)), { esp: r.mira < 0, alto });
      if (l >= 0) { const h = alturaR(e); if ((l === 0 ? h === 0 : h === 4) && luz) letra('¡!', cxR(r.x) + cw * .1, h ? yAlt(h) - px * 25 : yAlt(0) + px * 7, 7, '#c83a3a'); }
    }
    if (golpe?.tipo === 'desborda') bocadillo('¡PLOF!', colT(golpe.k), yF - px * 24);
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
    if (!golpe && ev.includes('cae') && [0, 1].some(k => E.tolva[0][k] === AJ.cap || E.tolva[1][k] === AJ.cap)) S.alarma();
  }
  function aplica(a, ahora) {
    ultimoMov = ahora;
    if (a === 'soltar') {
      const x = soltar(E); if (x === 'suelta') { S.suelta(); vibra(12); if (E.r.f) { const k = E.r.x ? 1 : 0; destello[k] = ahora + 500; cuesta[k] = AJ.puntos.cubo * (E.doble > 0 ? 2 : 1); } } else if (x === 'vacio') S.vacio(); else S.bloq();
      eventos(ahora); return;
    }
    // manga ancha: la cabina que acaba de irse vale, y a la que está llegando se la espera
    const r = E.r, l = enAscensor(r), d = a === 'izq' ? -1 : 1, nx = r.x + d, falta = proximo - ahora < AJ.gracia; let tarde = false;
    if (l < 0 && (nx === 1 || nx === 3)) {
      const s = nx === 1 ? 0 : 1;
      if (cabinaEn(E, s, r.f) < 0) { if (E.t % 2 === s && ahora - ultTic < AJ.gracia) tarde = true; else if ((E.t + 1) % 2 === s && falta && cabinaEn(E, s, r.f, 1) >= 0) { pendiente = { a, tras: E.t }; return; } }
    } else if (l >= 0 && alturaR(E) === 2 && (E.t + 1) % 2 === l && proximo - ahora < AJ.gracia * 1.6) { pendiente = { a, tras: E.t }; return; }
    const x = mover(E, a, tarde);
    if (x === 'bloq') S.bloq(); else if (x === 'entra' || x === 'sale') S.entra(); else if (x === 'pelos') { S.pelos(); texto('¡Por los pelos!', 700); } else if (x === 'paso') S.paso();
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
    avisar(`<b>${p} puntos</b><small>${cubos} ${cubos === 1 ? 'caca' : 'cacas'} al cubo · ${p >= reto ? '¡reto cumplido!' : `el dado, con ${reto} puntos`}</small>`, [['Otra vez', () => empezar(modo), 'primario'], [modo === 'A' ? 'Probar el juego B' : 'Volver al juego A', () => empezar(modo === 'A' ? 'B' : 'A')], ['Salir', cerrar]]);
    const r = await window.marcaJuego?.('cacas', p, p >= reto, 1800);
    if (r?.record) aviso.insertAdjacentHTML('afterbegin', '<p class="ccb-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) aviso.querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${r.mejor}`);
  }
  document.querySelectorAll('[data-juego]').forEach(b => b.addEventListener('click', () => empezar(b.dataset.juego)));
  if (location.hash === '#prueba') window.cacasPrueba = { get E() { return E; }, set E(v) { E = v; }, pinta, para: () => cancelAnimationFrame(pedido), golpe: x => { golpe = x; } };
})();
