// Cacas al cubo: arcade de pantalla única al estilo de las maquinitas LCD de los 80 (diseño propio, no copia ningún juego).
// La casa en corte: 3 plantas × 5 habitaciones (x 0..4), el montacargas a la izquierda (x = -1, sube y baja solo) y la escalera a
// la derecha (x = 5, libre). Briska pasea por la casa y, cuando se agacha (aviso de 2 tics), deja una caca. Los niños aparecen en
// la escalera de una planta (aviso: esperan unos tics), cruzan la planta hacia la izquierda y se meten en el cuarto del fondo:
// si pisan una caca, pisotón (vida). Raquel recoge cacas al pasar por encima (bolsita de 3) y las vacía en el cubo del recibidor
// (planta baja, x = 0). Todo se mueve «a golpe de tic»; Raquel se mueve al instante, una posición por pulsación.
// El motor es puro (window.cacasMotor) y lo usa también el simulador (bot) del scratchpad; la interfaz solo si hay #ccb-canvas.
(() => {
  const AJ = {
    plantas: 3, ancho: 5, bolsa: 3, vidas: 3,
    ascPausa: 3,            // tics que el montacargas para en cada planta (recorrido 2 → 1 → 0 → 1 → 2…)
    briskaPaso: 2,          // tics entre pasos de Briska
    briskaAgacha: 2,        // tics agachada antes de soltar la caca (el aviso)
    briskaGana: 0.5,        // probabilidad por tic de que le entren ganas (cuando puede)
    minMs: 70,              // mínimo entre dos movimientos de Raquel (los toques más rápidos se guardan, uno)
    msMov: 170, msReaccion: 220,   // lo que se le concede al jugador para reaccionar y por cada movimiento al comprobar que un niño es salvable
    respiroTics: 24, respiroK: 0.35,   // tras un pisotón: el tic se alarga un 35 % y vuelve a su ritmo en 24 tics
    hitoTics: 12, hitoK: 0.2, hito: 100, // cada 100 puntos: fanfarria y respiro corto
    congelaMs: 900,         // pausa (en ms reales) tras un pisotón
    // Curva del tic (ms) según puntos: tramos [puntos, ms]; entre dos tramos, lineal (rampas suaves y mesetas)
    curva: [[0, 520], [12, 520], [30, 440], [50, 440], [80, 360], [110, 360], [160, 300], [220, 300], [300, 250], [450, 230]],
    nivel: p => Math.min(8, 1 + Math.floor(p / 60)),
    // Por nivel (índice = nivel): cada cuántos tics llega un niño, tics que espera en la escalera, tics por paso, cacas a la vez,
    // tics mínimos entre caca y caca y probabilidad de que el niño vaya a una planta con caca
    ninoCada:   [0, 14, 13, 12, 11, 10, 9, 8, 8],
    ninoEspera: [0, 3, 3, 3, 3, 3, 3, 3, 3],
    ninoPaso:   [0, 3, 3, 3, 2, 2, 2, 2, 2],
    maxCacas:   [0, 2, 3, 3, 3, 4, 4, 4, 5],
    cacaCada:   [0, 8, 7, 7, 6, 6, 5, 5, 5],
    atrae:      [0, .5, .6, .7, .75, .8, .8, .85, .85],
    puntos: { coge: 1, cubo: 2, llena: 3 },   // por recoger, por cada caca vaciada y por vaciar la bolsita llena
  };
  const NINOS = [['Miranda', '#2fbf71'], ['Aroa', '#a26bff'], ['Elsa', '#f5a524'], ['Marcos', '#ff7a45'], ['Naia', '#1fb5c9'], ['Una visita', '#e8b84a']];
  const CUBO = { f: 2, x: 0 };

  // ---------- Motor ----------
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function nuevo(semilla) {
    const e = {
      al: rng(semilla || (Date.now() & 0xffff)), tics: 0, puntos: 0, vidas: AJ.vidas, bolsa: 0, fin: false, ev: [],
      r: { f: 2, x: 2, mira: 1, rie: 0 }, asc: { f: 2, t: 0, i: 0 },
      b: { f: 0, x: 2, mira: 1, t: 2, agacha: 0, cd: 6, obj: { f: 0, x: 4 } },
      cacas: [], ninos: [], nino: 0, respiro: 0, hito: 0, pulga: 0,
    };
    return e;
  }
  const curva = p => { const c = AJ.curva; if (p >= c[c.length - 1][0]) return c[c.length - 1][1]; let i = 1; while (c[i][0] < p) i++; const [p0, m0] = c[i - 1], [p1, m1] = c[i]; return m0 + (m1 - m0) * (p - p0) / (p1 - p0); };
  const msTic = e => Math.round(curva(e.puntos) * (1 + AJ.respiroK * e.respiro / AJ.respiroTics + AJ.hitoK * e.hito / AJ.hitoTics));
  const cacaEn = (e, f, x) => e.cacas.find(c => c.f === f && c.x === x);
  const nivel = e => AJ.nivel(e.puntos);
  const tabla = (e, k) => AJ[k][nivel(e)];
  // Movimientos de Raquel para ir de (f,x) a (f2,x2) por la escalera (sin contar con el montacargas: conservador)
  const dist = (f, x, f2, x2) => f === f2 ? (x === x2 ? 2 : Math.abs(x - x2)) : (5 - Math.max(x, 0)) + Math.abs(f - f2) + (5 - Math.max(x2, 0)) + (x < 0 ? 1 : 0);

  /// Amenazas pendientes: cada caca (también la que Briska está anunciando agachada) con un niño en su planta a su derecha,
  /// con los tics que faltan para que la pise. Si se da «f», se añade un niño nuevo en la escalera de esa planta (el que va a salir).
  function amenazas(e, f) {
    const espera = tabla(e, 'ninoEspera'), paso = tabla(e, 'ninoPaso'), res = [];
    const cacas = e.b.agacha > 0 && !cacaEn(e, e.b.f, e.b.x) ? [...e.cacas, { f: e.b.f, x: e.b.x, pend: e.b.agacha }] : e.cacas;
    for (const c of cacas) {
      let n = e.ninos.find(n => n.f === c.f && n.x > c.x), tics;
      if (n) tics = (n.x === 5 ? espera : paso) - n.t + (n.x - c.x - 1) * paso;
      else if (c.f === f) tics = espera + (4 - c.x) * paso;
      else continue;
      res.push({ c, tics });
    }
    return res.sort((a, b) => a.tics - b.tics);
  }
  /// Holgura (ms) del mejor plan: recoger las cacas amenazadas por orden de plazo (pasando por el cubo cuando la bolsita se
  /// llena), concediendo AJ.msMov por movimiento de Raquel. Negativa = no da tiempo. Con «f», contando un niño nuevo en esa planta.
  function holgura(e, f) {
    const ms = msTic(e);
    let r = { f: e.r.f, x: e.r.x }, mov = 0, bolsa = e.bolsa, peor = Infinity;
    for (const { c, tics } of amenazas(e, f)) {
      if (bolsa >= AJ.bolsa) { mov += dist(r.f, r.x, CUBO.f, CUBO.x); r = CUBO; bolsa = 0; }
      mov += dist(r.f, r.x, c.f, c.x); r = c; bolsa++;
      peor = Math.min(peor, (tics - (c.pend || 0)) * ms - AJ.msReaccion - mov * AJ.msMov);   // la anunciada no se puede coger hasta que cae
    }
    return peor;
  }
  const salvable = (e, f) => holgura(e, f) >= 0;

  function tic(e) {
    if (e.fin) return;
    e.tics++; e.ev.length = 0;
    if (e.respiro > 0) e.respiro--;
    if (e.hito > 0) e.hito--;
    if (e.r.rie > 0) e.r.rie--;
    // Montacargas: para AJ.ascPausa tics en cada planta y salta a la siguiente (Raquel va encima si está en él)
    const a = e.asc, RUTA = [2, 1, 0, 1];
    if (++a.t >= AJ.ascPausa) { a.t = 0; a.i = (a.i + 1) % 4; a.f = RUTA[a.i]; if (e.r.x === -1) e.r.f = a.f; e.ev.push('asc'); }
    // Niños: esperan en la escalera y luego cruzan la planta hacia la izquierda
    const espera = tabla(e, 'ninoEspera'), paso = tabla(e, 'ninoPaso');
    for (const n of [...e.ninos]) {
      n.t++;
      if (n.x === 5 ? n.t < espera : n.t < paso) continue;
      n.t = 0; n.x--;
      if (n.x < 0) { e.ninos.splice(e.ninos.indexOf(n), 1); continue; }
      const c = cacaEn(e, n.f, n.x);
      if (c) { e.cacas.splice(e.cacas.indexOf(c), 1); e.vidas--; e.respiro = AJ.respiroTics; n.ay = 2; e.ev.push('pisoton:' + n.nombre); if (e.vidas <= 0) { e.fin = true; return; } }
    }
    // Briska: se agacha (aviso), suelta la caca, pasea
    const b = e.b;
    if (b.cd > 0) b.cd--;
    if (b.agacha > 0) {
      if (--b.agacha === 0) {
        if (e.r.f === b.f && e.r.x === b.x && e.bolsa < AJ.bolsa) { e.bolsa++; suma(e, AJ.puntos.coge); e.r.rie = 3; e.ev.push('coge'); }   // le cae en la bolsita
        else if (!cacaEn(e, b.f, b.x)) { e.cacas.push({ f: b.f, x: b.x, t: e.tics }); e.ev.push('caca'); }
        b.cd = tabla(e, 'cacaCada'); b.t = AJ.briskaPaso;
      }
    } else {
      const puede = b.x >= 0 && b.x <= 4 && b.cd === 0 && !cacaEn(e, b.f, b.x) && e.cacas.length < tabla(e, 'maxCacas') && !e.ninos.some(n => n.f === b.f) && !(b.f === CUBO.f && b.x === CUBO.x);
      if (puede && e.al() < AJ.briskaGana) { b.agacha = AJ.briskaAgacha; e.ev.push('agacha'); }
      else if (--b.t <= 0) {
        b.t = AJ.briskaPaso;
        if (b.f !== b.obj.f) { if (b.x < 5) { b.x++; b.mira = 1; } else b.f += Math.sign(b.obj.f - b.f); }
        else if (b.x !== b.obj.x) { const d = Math.sign(b.obj.x - b.x); b.x += d; b.mira = d; }
        if (b.f === b.obj.f && b.x === b.obj.x) { b.obj = { f: Math.floor(e.al() * 3), x: Math.floor(e.al() * 5) }; b.t = 1 + Math.floor(e.al() * 3); }
      }
    }
    // Llega un niño: prefiere una planta con cacas (si da tiempo a salvarlas), si no otra; si ninguna vale, espera al tic siguiente
    if (++e.nino >= tabla(e, 'ninoCada')) {
      const libres = [0, 1, 2].filter(f => !e.ninos.some(n => n.f === f));
      const conCaca = libres.filter(f => e.cacas.some(c => c.f === f));
      let f = -1;
      if (conCaca.length && e.al() < tabla(e, 'atrae')) f = conCaca[Math.floor(e.al() * conCaca.length)];
      if (f < 0 && libres.length) f = libres[Math.floor(e.al() * libres.length)];
      if (f >= 0 && !salvable(e, f)) e.retrasos = (e.retrasos || 0) + 1;
      else if (f >= 0) {
        e.nino = 0;
        const usados = e.ninos.map(n => n.nombre), cand = NINOS.filter(n => !usados.includes(n[0]));
        const [nombre, color] = cand[Math.floor(e.al() * cand.length)];
        e.ninos.push({ f, x: 5, t: 0, nombre, color, ay: 0 }); e.ev.push('nino');
      }
    }
    if (e.pulga > 0) e.pulga--;
    else if (e.al() < 0.004) e.pulga = 8;   // guiño: Bripulgosa asoma en el lomo de Briska
  }

  /// Mueve a Raquel una posición: 'izq' | 'der' | 'arr' | 'aba'. Devuelve qué ha pasado: 'mov' | 'bloq' | 'coge' | 'llena' | 'cubo'
  function mover(e, dir) {
    if (e.fin) return 'bloq';
    const r = e.r; let f = r.f, x = r.x;
    if (dir === 'izq') { if (x > 0) x--; else if (x === 0 && e.asc.f === f) x = -1; else return 'bloq'; r.mira = -1; }
    else if (dir === 'der') { if (x < 5) x++; else return 'bloq'; r.mira = 1; }
    else if (dir === 'arr') { if (x === 5 && f > 0) f--; else return 'bloq'; }
    else if (dir === 'aba') { if (x === 5 && f < 2) f++; else return 'bloq'; }
    r.f = f; r.x = x;
    const c = cacaEn(e, f, x);
    if (c) {
      if (e.bolsa >= AJ.bolsa) return 'llena';
      e.cacas.splice(e.cacas.indexOf(c), 1); e.bolsa++; suma(e, AJ.puntos.coge); r.rie = 3; return 'coge';
    }
    if (f === CUBO.f && x === CUBO.x && e.bolsa > 0) {
      suma(e, AJ.puntos.cubo * e.bolsa + (e.bolsa >= AJ.bolsa ? AJ.puntos.llena : 0)); e.bolsa = 0; r.rie = 3; return 'cubo';
    }
    return 'mov';
  }
  function suma(e, p) { const antes = Math.floor(e.puntos / AJ.hito); e.puntos += p; if (Math.floor(e.puntos / AJ.hito) > antes) { e.hito = AJ.hitoTics; e.ev.push('hito'); } }

  window.cacasMotor = { AJ, NINOS, CUBO, nuevo, tic, mover, msTic, nivel, dist, salvable, holgura, amenazas, cacaEn };

  // ---------- Interfaz ----------
  const cv = document.getElementById('ccb-canvas');
  if (!cv) return;
  const $ = id => document.getElementById(id);
  let g = cv.getContext('2d');   // «let»: el fondo se dibuja cambiando el contexto
  const pant = $('ccb-pantalla'), aviso = $('ccb-aviso');
  let E = null, fondo = null, W = 0, H = 0, dpr = 1, cw = 0, rh = 0, ox = 0, oy = 0, hudH = 0;
  let proximo = 0, congela = 0, pausa = false, ultimoMov = -1e9, pendiente = null, pedido = 0;

  // ---------- Sonido (pitidos de maquinita) ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('ccb-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('ccb-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function bip(f, dur, vol = 0.08, ret = 0, tipo = 'square', fFin) {
    if (!AC || mudo) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), gn = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.setValueAtTime(vol, t + dur - 0.01); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const S = {
    paso: () => bip(1760, 0.025, 0.04),
    bloq: () => bip(110, 0.06, 0.08),
    coge: () => { bip(880, 0.05); bip(1320, 0.07, 0.08, 0.05); },
    llena: () => { bip(300, 0.08); bip(220, 0.1, 0.08, 0.08); },
    cubo: n => [660, 880, 1100, 1320].slice(0, 2 + n).forEach((f, i) => bip(f, 0.08, 0.09, i * 0.07)),
    caca: () => bip(180, 0.12, 0.1, 0, 'square', 70),
    agacha: () => bip(240, 0.05, 0.05),
    nino: () => { bip(1568, 0.07, 0.08); bip(2093, 0.1, 0.08, 0.09); },
    ay: () => { bip(600, 0.12, 0.12, 0, 'square', 150); bip(400, 0.2, 0.1, 0.14, 'square', 90); },
    hito: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => bip(f, 0.09, 0.09, i * 0.08, 'triangle')),
    fin: () => [440, 415, 392, 370, 349, 330].forEach((f, i) => bip(f, 0.16, 0.09, i * 0.17, 'triangle')),
    tic: () => bip(90, 0.012, 0.03),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Medidas ----------
  function medir() {
    dpr = Math.min(2, devicePixelRatio || 1);
    // El panel LCD ocupa el ancho; de alto, solo lo que pide la casa (lo que sobra es carcasa, y las flechas quedan abajo)
    const marco = cv.parentElement.getBoundingClientRect(); W = marco.width - 16;
    hudH = 44; cw = (W - 10) / 7; rh = cw * 1.7;
    H = Math.min(marco.height - 16, Math.round(hudH + rh * 3.55 + 14));
    if (H < hudH + rh * 3.55 + 14) { rh = (H - hudH - 14) / 3.55; cw = Math.min(cw, rh / 1.3); }
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ox = (W - cw * 7) / 2; oy = H - 8 - rh * 3;
    fondo = null;
  }
  const cx = x => ox + (x + 1.5) * cw;        // centro de la columna (x: -1 montacargas … 5 escalera)
  const fy = f => oy + (f + 1) * rh;           // línea del suelo de la planta f

  // ---------- Dibujos (en un marco de 100 de alto con los pies en y = 0) ----------
  function fig(x, y, s, mira, fn) { g.save(); g.translate(x, y); g.scale(s * (mira || 1), s); fn(); g.restore(); }
  const P = (c, w = 3.5) => { g.fillStyle = c; g.strokeStyle = '#1c1b2a'; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
  const ovalo = (x, y, rx, ry, c) => { P(c); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); };
  const caja = (x, y, w, h, r, c) => { P(c); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); };
  const linea = (pts, w = 3.5, c = '#1c1b2a') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };

  // Raquel: pelo castaño largo y liso con raya al lado, sonrisa amplia; cuando ríe, los ojos se achinan
  function raquel(bolsa, rie) {
    P('#6b3f24'); g.beginPath(); g.roundRect(-24, -98, 48, 60, [22, 22, 8, 8]); g.fill(); g.stroke();   // melena por detrás
    linea([[-18, 0], [-18, -32]], 11, '#1c1b2a'); linea([[18, 0], [18, -32]], 11, '#1c1b2a');            // piernas
    linea([[-18, 0], [-18, -32]], 7, '#4c6fb1'); linea([[18, 0], [18, -32]], 7, '#4c6fb1');
    caja(-27, -6, 18, 8, 4, '#e24a6b'); caja(9, -6, 18, 8, 4, '#e24a6b');                                 // zapatillas
    caja(-21, -64, 42, 36, 10, '#ff7ab0');                                                                 // camiseta
    linea([[-21, -58], [-34, -36]], 9); linea([[-21, -58], [-34, -36]], 5, '#f7d1b2');                     // brazo izq.
    linea([[21, -58], [34, -40]], 9); linea([[21, -58], [34, -40]], 5, '#f7d1b2');                         // brazo der. (la bolsita)
    P('#f7d1b2'); g.beginPath(); g.arc(0, -78, 19, 0, 7); g.fill(); g.stroke();                            // cara
    P('#6b3f24'); g.beginPath(); g.moveTo(-19, -82); g.quadraticCurveTo(-18, -104, 2, -100); g.quadraticCurveTo(20, -100, 19, -80);   // flequillo con raya al lado
    g.quadraticCurveTo(10, -92, -6, -90); g.quadraticCurveTo(-13, -89, -19, -82); g.fill(); g.stroke();
    linea([[-18, -72], [-22, -46], [-18, -40]], 7, '#6b3f24'); linea([[18, -72], [22, -46], [18, -40]], 7, '#6b3f24');   // mechones delante
    if (rie) { linea([[-11, -79], [-7, -83], [-3, -79]], 2.5); linea([[3, -79], [7, -83], [11, -79]], 2.5); }           // ojos achinados
    else { g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-7, -80, 2.4, 0, 7); g.arc(7, -80, 2.4, 0, 7); g.fill(); }
    g.fillStyle = '#e2566f'; g.beginPath(); g.arc(-13, -71, 3, 0, 7); g.arc(13, -71, 3, 0, 7); g.fill();          // coloretes
    P('#fff', 2.5); g.beginPath(); g.moveTo(-11, -71); g.quadraticCurveTo(0, rie ? -56 : -62, 11, -71); g.closePath(); g.fill(); g.stroke();   // sonrisa amplia
    // bolsita en la mano: nudo y cacas dentro
    caja(28, -40, 20, 24, [4, 4, 9, 9], bolsa >= AJ.bolsa ? '#c9a66b' : '#efe3c8'); linea([[34, -40], [38, -47], [42, -40]], 3);
    g.fillStyle = '#5a3a1e'; for (let i = 0; i < bolsa; i++) { g.beginPath(); g.arc(33 + (i % 2) * 10, -24 - Math.floor(i / 2) * 9, 3.2, 0, 7); g.fill(); }
  }
  // Briska: labradora negra, de lado; agachada = aviso
  function briska(agacha, pulga) {
    const y = agacha ? 10 : 0;
    linea([[-30, -40 + y], [-45, -62 + y]], 7); linea([[-30, -40 + y], [-45, -62 + y]], 3.5, agacha ? '#333' : '#222');   // cola (arriba cuando se agacha)
    linea([[-22, 0], [-22, -30 + y]], 9); linea([[-6, 0], [-6, -30 + y]], 9); linea([[12, 0], [12, -30 + y]], 9); linea([[26, 0], [26, -30 + y]], 9);
    ovalo(0, -40 + y, 34, 19, '#222');                                                                  // cuerpo
    g.fillStyle = '#3b3b45'; g.beginPath(); g.ellipse(2, -46 + y, 22, 7, 0, 0, 7); g.fill();            // lomo con luz
    P('#222'); g.beginPath(); g.arc(34, -62 + y * 0.6, 17, 0, 7); g.fill(); g.stroke();                 // cabeza
    ovalo(48, -56 + y * 0.6, 10, 7, '#222');                                                             // hocico
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.ellipse(55, -59 + y * 0.6, 4, 3.5, 0, 0, 7); g.fill();     // nariz
    P('#222'); g.beginPath(); g.ellipse(24, -62 + y * 0.6, 7, 13, 0.3, 0, 7); g.fill(); g.stroke();      // oreja
    g.fillStyle = '#d7a86e'; g.beginPath(); g.arc(40, -66 + y * 0.6, 3.2, 0, 7); g.fill();               // ojo marrón
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(41, -66 + y * 0.6, 1.6, 0, 7); g.fill();
    g.fillStyle = '#d63a3a'; g.beginPath(); g.roundRect(26, -50 + y * 0.6, 20, 5, 2); g.fill();          // collar rojo
    if (agacha) { g.fillStyle = '#1c1b2a'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('…', 0, -70); }
    if (pulga) { g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-8, -74 - (pulga % 2) * 6, 3, 0, 7); g.fill(); linea([[-11, -72], [-13, -68]], 1.5); linea([[-5, -72], [-3, -68]], 1.5); }
  }
  function nino(color, ay) {
    linea([[-9, 0], [-9, -24]], 7, '#1c1b2a'); linea([[9, 0], [9, -24]], 7, '#1c1b2a'); linea([[-9, 0], [-9, -24]], 3.5, '#3b4a8a'); linea([[9, 0], [9, -24]], 3.5, '#3b4a8a');
    caja(-15, -4, 11, 6, 3, '#fff'); caja(4, -4, 11, 6, 3, '#fff');
    caja(-15, -50, 30, 28, 8, color);
    linea([[-15, -46], [-24, -28]], 6); linea([[15, -46], [24, -28]], 6);
    P('#f7d1b2'); g.beginPath(); g.arc(0, -64, 15, 0, 7); g.fill(); g.stroke();
    P('#3a2616'); g.beginPath(); g.arc(0, -68, 15, Math.PI, 2 * Math.PI); g.lineTo(15, -66); g.lineTo(-15, -66); g.fill(); g.stroke();
    g.fillStyle = '#1c1b2a';
    if (ay) { g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('¡AY!', 0, -88); g.beginPath(); g.arc(0, -58, 4, 0, 7); g.fill(); linea([[-7, -64], [-3, -62]], 2); linea([[7, -64], [3, -62]], 2); }
    else { g.beginPath(); g.arc(-5, -64, 2, 0, 7); g.arc(5, -64, 2, 0, 7); g.fill(); linea([[-5, -56], [0, -53], [5, -56]], 2); }
  }
  function caca() {
    ovalo(0, -9, 17, 9, '#7a4a1e'); ovalo(0, -20, 12, 7, '#8a5526'); ovalo(1, -29, 7, 5, '#8a5526');
    linea([[2, -34], [6, -40]], 3.5, '#8a5526'); g.fillStyle = '#fff'; g.beginPath(); g.arc(-5, -20, 2.2, 0, 7); g.arc(5, -20, 2.2, 0, 7); g.fill();
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-5, -20, 1.1, 0, 7); g.arc(5, -20, 1.1, 0, 7); g.fill();
    g.strokeStyle = '#8fa36b'; g.lineWidth = 2; [-10, 0, 10].forEach(x => { g.beginPath(); g.moveTo(x, -44); g.quadraticCurveTo(x + 3, -50, x, -56); g.stroke(); });
  }
  function cubo(lleno) {
    caja(-20, -46, 40, 46, [3, 3, 8, 8], '#4c9a5a'); linea([[-24, -46], [24, -46]], 7, '#1c1b2a'); linea([[-24, -46], [24, -46]], 3, '#3d7d49');
    linea([[-10, -36], [-10, -8]], 2.5, '#2f6a3a'); linea([[0, -36], [0, -8]], 2.5, '#2f6a3a'); linea([[10, -36], [10, -8]], 2.5, '#2f6a3a');
    if (lleno) { g.fillStyle = '#fde047'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('+' + lleno, 0, -56); }
  }

  // Fondo (se dibuja una vez por tamaño): panel LCD, casa, montacargas, escalera y «segmentos fantasma»
  function pintaFondo() {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const g0 = g, gg = c.getContext('2d'); gg.scale(dpr, dpr);
    g = gg;
    gg.fillStyle = '#cfd9c3'; gg.beginPath(); gg.roundRect(2, 2, W - 4, H - 4, 14); gg.fill();
    gg.strokeStyle = 'rgba(28,27,42,.25)'; gg.lineWidth = 2; gg.stroke();
    const izq = cx(-1) - cw / 2, der = cx(5) + cw / 2, techo = fy(-1) - 6;
    // tejado y paredes
    gg.fillStyle = '#b66b55'; gg.beginPath(); gg.moveTo(izq - 8, techo + 4); gg.lineTo((izq + der) / 2, techo - rh * 0.42); gg.lineTo(der + 8, techo + 4); gg.closePath(); gg.fill();
    gg.strokeStyle = '#1c1b2a'; gg.lineWidth = 3; gg.stroke();
    gg.fillStyle = 'rgba(255,255,255,.35)'; gg.fillRect(izq, techo, der - izq, fy(2) - techo);
    for (let f = 0; f < 3; f++) {
      // habitaciones con papel de colores suaves
      gg.fillStyle = ['#efe3c6', '#dbe7f2', '#f4dcd6'][f]; gg.fillRect(cx(0) - cw / 2, fy(f) - rh + 4, 5 * cw, rh - 4);
      // muebles de la planta: camas arriba, sofá en medio, cocina abajo
      gg.fillStyle = 'rgba(28,27,42,.12)';
      if (f === 0) for (const x of [1, 3]) { gg.fillRect(cx(x) - cw * .36, fy(f) - rh * .34, cw * .72, rh * .3); gg.fillRect(cx(x) - cw * .36, fy(f) - rh * .5, cw * .12, rh * .46); }
      if (f === 1) { gg.fillRect(cx(2) - cw * 1.0, fy(f) - rh * .36, cw * 2, rh * .32); gg.fillRect(cx(3.6) - cw * .18, fy(f) - rh * .9, cw * .36, rh * .5); }
      if (f === 2) { gg.fillRect(cx(3) - cw * .9, fy(f) - rh * .44, cw * 1.8, rh * .4); gg.fillRect(cx(4) - cw * .25, fy(f) - rh * .95, cw * .5, rh * .4); }
      // suelo
      gg.strokeStyle = '#1c1b2a'; gg.lineWidth = 3; gg.beginPath(); gg.moveTo(izq, fy(f)); gg.lineTo(der, fy(f)); gg.stroke();
      // escalera (zig-zag) en la columna derecha
      if (f < 2) { gg.strokeStyle = 'rgba(28,27,42,.55)'; gg.lineWidth = 2.5; gg.beginPath(); gg.moveTo(cx(5) - cw * .42, fy(f + 1)); for (let i = 0; i < 7; i++) { const t = i / 7, t2 = (i + 1) / 7; gg.lineTo(cx(5) - cw * .42 + t * cw * .84, fy(f + 1) - t2 * rh); gg.lineTo(cx(5) - cw * .42 + t2 * cw * .84, fy(f + 1) - t2 * rh); } gg.stroke(); }
      // hueco del montacargas
      gg.strokeStyle = 'rgba(28,27,42,.35)'; gg.setLineDash([4, 5]); gg.lineWidth = 2; gg.beginPath(); gg.moveTo(cx(-1) - cw * .42, fy(f) - rh); gg.lineTo(cx(-1) - cw * .42, fy(f)); gg.moveTo(cx(-1) + cw * .42, fy(f) - rh); gg.lineTo(cx(-1) + cw * .42, fy(f)); gg.stroke(); gg.setLineDash([]);
    }
    gg.fillStyle = '#1c1b2a'; gg.font = `bold ${Math.round(cw * .17)}px sans-serif`;
    gg.textAlign = 'left'; gg.fillText('MONTACARGAS', izq + 2, techo + rh * .24); gg.textAlign = 'right'; gg.fillText('ESCALERA', der - 2, techo + rh * .24);
    // segmentos fantasma (como en las LCD: todo lo que puede aparecer, en tenue)
    gg.globalAlpha = 0.06;
    const s = rh * 0.0082;
    for (let f = 0; f < 3; f++) for (let x = -1; x <= 5; x++) { fig(cx(x), fy(f) - 2, s, 1, () => raquel(0, false)); if (x >= 0 && x <= 4) fig(cx(x) + cw * .28, fy(f) - 2, s * .9, 1, caca); }
    gg.globalAlpha = 1;
    fig(cx(CUBO.x) - cw * .3, fy(CUBO.f) - 2, s, 1, () => cubo(0));
    g = g0; fondo = c;
  }

  function pinta() {
    if (!E) return;
    if (!fondo) pintaFondo();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(fondo, 0, 0, W, H);
    const s = rh * 0.0082, e = E;
    // montacargas
    const ya = fy(e.asc.f);
    g.fillStyle = '#8c6b4a'; g.strokeStyle = '#1c1b2a'; g.lineWidth = 3; g.beginPath(); g.roundRect(cx(-1) - cw * .4, ya - 7, cw * .8, 9, 3); g.fill(); g.stroke();
    linea([[cx(-1) - cw * .3, ya - 7], [cx(-1) - cw * .3, fy(-1)], [cx(-1) + cw * .3, fy(-1)], [cx(-1) + cw * .3, ya - 7]], 2, 'rgba(28,27,42,.5)');
    for (const c of e.cacas) fig(cx(c.x) + cw * .28, fy(c.f) - 2, s * .9, 1, caca);
    for (const n of e.ninos) {
      fig(cx(n.x) - (n.x === 5 ? 0 : cw * .22), fy(n.f) - 2, s * .95, -1, () => nino(n.color, n.ay > 0));
      if (n.x === 5) { g.fillStyle = '#1c1b2a'; g.font = `bold ${Math.round(cw * .17)}px sans-serif`; g.textAlign = 'center'; g.fillText(n.nombre.toUpperCase(), cx(5), fy(n.f) - rh * .93); }
    }
    fig(cx(e.b.x) + (e.b.x === 5 ? 0 : cw * .05), fy(e.b.f) - 2, s * .9, e.b.mira, () => briska(e.b.agacha, e.pulga));
    fig(cx(e.r.x) - (e.r.x === 5 ? 0 : cw * .1), fy(e.r.f) - 2, s, e.r.mira, () => raquel(e.bolsa, e.r.rie > 0));
    if (flash > 0) fig(cx(CUBO.x) - cw * .3, fy(CUBO.f) - 2, s, 1, () => cubo(flash));
    // HUD: puntos, vidas (zapatillas) y nivel
    g.fillStyle = '#1c1b2a'; g.font = `900 ${Math.round(hudH * .5)}px 'Nunito', system-ui, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(String(e.puntos).padStart(4, '0'), 14, hudH / 2 + 2);
    g.textAlign = 'center'; g.font = `800 ${Math.round(hudH * .34)}px 'Nunito', system-ui, sans-serif`; g.fillText('NIVEL ' + nivel(e), W / 2, hudH / 2 + 2);
    for (let i = 0; i < AJ.vidas; i++) { g.save(); g.translate(W - 18 - i * hudH * .62, hudH / 2 + 2); g.scale(hudH * .011, hudH * .011); g.globalAlpha = i < e.vidas ? 1 : 0.18; corazon(); g.restore(); }
    g.textBaseline = 'alphabetic';
  }
  function corazon() { P('#e2566f', 2.5); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-24, -4, -16, -22, 0, -10); g.bezierCurveTo(16, -22, 24, -4, 0, 14); g.fill(); g.stroke(); }

  // ---------- Bucle: paso fijo por tics (el intervalo lo da el motor), Raquel al instante ----------
  let flash = 0, flashT = 0;
  function bucle(ahora) {
    if (!E) return;
    if (!pausa && !congelaHasta(ahora)) {
      let n = 0;
      while (ahora >= proximo && n++ < 4) { avanza(); proximo += msTic(E); if (E.fin) break; }
      if (ahora - proximo > 300) proximo = ahora;   // tras una parada larga no se acumulan tics
    }
    if (pendiente && !pausa && ahora - ultimoMov >= AJ.minMs && !congelaHasta(ahora)) { const d = pendiente; pendiente = null; aplica(d, ahora); }
    if (flash && ahora > flashT) flash = 0;
    pinta();
    pedido = requestAnimationFrame(bucle);
  }
  const congelaHasta = ahora => congela > ahora;
  function avanza() {
    const e = E; tic(e);
    for (const ev of e.ev) {
      if (ev === 'caca') S.caca(); else if (ev === 'coge') S.coge(); else if (ev === 'agacha') S.agacha(); else if (ev === 'nino') S.nino();
      else if (ev === 'hito') { S.hito(); texto('¡' + e.puntos + ' puntos!'); }
      else if (ev.startsWith('pisoton:')) { S.ay(); vibra([60, 40, 60]); congela = performance.now() + AJ.congelaMs; proximo = congela + 1; texto(e.vidas > 0 ? `¡${ev.slice(8)} la ha pisado!` : `¡${ev.slice(8)} la ha pisado!`); }
    }
    for (const n of e.ninos) if (n.ay > 0) n.ay--;
    if (e.fin) terminar();
  }
  function aplica(dir, ahora) {
    ultimoMov = ahora;
    const r = mover(E, dir);
    if (r === 'bloq') { S.bloq(); return; }
    if (r === 'coge') { S.coge(); vibra(12); }
    else if (r === 'llena') { S.llena(); texto('¡Bolsita llena! Al cubo'); }
    else if (r === 'cubo') { S.cubo(3); vibra(20); flash = E.puntos - puntosAntes; flashT = ahora + 700; }
    else S.paso();
  }
  let puntosAntes = 0;
  function entrada(dir) {
    if (!E || E.fin) return;
    audio();
    if (pausa) { pausa = false; proximo = performance.now() + msTic(E); aviso.hidden = true; return; }
    const ahora = performance.now();
    puntosAntes = E.puntos;
    if (ahora - ultimoMov >= AJ.minMs && !congelaHasta(ahora)) { pendiente = null; aplica(dir, ahora); pinta(); }
    else pendiente = dir;   // como mucho una pulsación guardada (la última)
  }
  let textoT = 0;
  function texto(t, ms = 1300) { const el = $('ccb-texto'); el.textContent = t; el.hidden = false; clearTimeout(textoT); textoT = setTimeout(() => { el.hidden = true; }, ms); }

  // ---------- Controles ----------
  for (const b of document.querySelectorAll('.ccb-btn')) {
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); entrada(b.dataset.dir); }, { passive: false });
    b.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'aba', s: 'aba', S: 'aba' };
  document.addEventListener('keydown', ev => {
    if (pant.hidden) { if (ev.key === ' ' || ev.key === 'Enter') { if (document.activeElement?.tagName !== 'BUTTON') { ev.preventDefault(); empezar(); } } return; }
    if (ev.repeat) return;
    const d = TECLAS[ev.key];
    if (d) { ev.preventDefault(); entrada(d); }
    else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (E?.fin) empezar(); else if (E) alternaPausa(); }
    else if (ev.key === 'Escape') cerrar();
  });
  function alternaPausa() {
    if (!E || E.fin) return;
    pausa = !pausa;
    if (pausa) avisar('<b>Pausa</b><small>Toca una flecha para seguir</small>'); else { aviso.hidden = true; proximo = performance.now() + msTic(E); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && E && !E.fin && !pausa) alternaPausa(); });
  $('ccb-pausa').addEventListener('click', alternaPausa);
  $('ccb-salir').addEventListener('click', cerrar);
  addEventListener('resize', () => { if (!pant.hidden) { medir(); pinta(); } });

  function avisar(html, botones) {
    aviso.innerHTML = `<div>${html}</div>`; aviso.hidden = false;
    for (const [t, fn, cl] of botones || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn adv-btn ' + (cl || ''); b.textContent = t; b.addEventListener('click', fn); aviso.appendChild(b); }
  }
  function empezar() {
    audio();
    pant.hidden = false; document.body.classList.add('ccb-jugando');
    medir();
    E = nuevo(); pausa = false; congela = 0; pendiente = null; flash = 0;
    aviso.hidden = true; $('ccb-texto').hidden = true;
    proximo = performance.now() + 600;
    cancelAnimationFrame(pedido); pedido = requestAnimationFrame(bucle);
    texto('¡Briska anda suelta!', 1500);
  }
  function cerrar() { cancelAnimationFrame(pedido); E = null; pant.hidden = true; document.body.classList.remove('ccb-jugando'); }
  async function terminar() {
    S.fin(); vibra([80, 60, 120]);
    const p = E.puntos, reto = +$('ccb-pantalla').dataset.reto || 150;
    avisar(`<b>${p} puntos</b><small>${p >= reto ? '¡Reto cumplido!' : `El reto del dado: ${reto} puntos`}</small>`, [['Otra', empezar, 'primario'], ['Salir', cerrar]]);
    const r = await window.marcaJuego?.('cacas', p, p >= reto, 1800);
    if (r?.record) aviso.insertAdjacentHTML('afterbegin', '<p class="ccb-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) aviso.querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${r.mejor}`);
  }
  $('ccb-empezar').addEventListener('click', empezar);
})();
