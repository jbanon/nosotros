// Cacas al cubo: arcade de pantalla única al estilo de las maquinitas LCD de los 80 (disposición, dibujos y reglas propios).
// La casa en corte: en la AZOTEA pasean perros (Briska y los del barrio) que, cuando se agachan (aviso), hacen caca en uno de
// los dos canalones. Cada canalón baja por la casa con un DEPÓSITO en cada planta (3 plantas × 2 columnas): la caca cae al
// depósito de arriba y Raquel, con la palanca, va vaciando cada depósito en el de abajo hasta los CUBOS del sótano (puntos).
// Un depósito aguanta 3 cacas: con la 4.ª se desborda (fallo). Raquel no tiene escalera: para cambiar de planta solo hay dos
// ASCENSORES que no paran: el de la izquierda siempre sube y el de la derecha siempre baja. Se entra y se sale cuando la
// cabina está a tu altura; si entras al hueco sin cabina, te caes; si te quedas en la cabina hasta el final, coscorrón o sótano.
// Todo se mueve «a golpe de tic»; Raquel se mueve al instante, una casilla por pulsación.
// El motor es puro (window.cacasMotor) y lo usa también el simulador (tools/cacas); la interfaz solo si hay #ccb-canvas.
(() => {
  const AJ = {
    plantas: 3, cap: 3, vidas: 3,
    dep: [2, 5],            // casilla desde la que se tira de la palanca de cada columna (el depósito queda a su lado, hacia el centro)
    ancho: 8,               // x: 0 ascensor que sube · 1..6 suelo · 7 ascensor que baja
    ciclo: 6,               // posiciones del recorrido de cada cabina (5 visibles, de media en media planta, y 1 fuera)
    cabinas: [0, 3],        // dos cabinas por ascensor, separadas medio recorrido
    desfase: 1,             // el de bajada va un paso por detrás del de subida
    agacha: 2,              // tics agachado antes de la caca (el aviso)
    minMs: 70,              // mínimo entre dos acciones de Raquel (los toques más rápidos se guardan, uno)
    congelaMs: 1000,        // pausa (ms reales) tras un fallo
    respiroTics: 20, respiroK: 0.35,   // tras un fallo, el tic se alarga un 35 % y vuelve a su ritmo en 20 tics
    hitoTics: 12, hitoK: 0.2, hito: 100,
    // Curva del tic (ms) según puntos: tramos [puntos, ms], lineal entre tramos (rampas y mesetas)
    curva: [[0, 540], [10, 540], [30, 450], [60, 450], [100, 370], [140, 370], [200, 310], [280, 310], [380, 265], [500, 250]],
    nivel: p => Math.min(8, 1 + Math.floor(p / 40)),
    // Por nivel: perros a la vez en la azotea, tics entre perro y perro, tics por paso del perro y tics mínimos entre dos cacas
    perros:    [0, 1, 2, 2, 3, 3, 3, 3, 3],
    perroCada: [0, 13, 11, 10, 9, 8, 8, 7, 7],
    perroPaso: [0, 2, 2, 2, 2, 1, 1, 1, 1],
    cacaCada:  [0, 10, 8, 7, 7, 6, 6, 5, 5],
    puntos: { baja: 1, cubo: 2, lleno: 5 },   // por cada caca que baja una planta, por cada una que llega al cubo y por vaciar 3 de golpe en el cubo
  };
  const PERROS = [['Briska', '#222', '#d63a3a'], ['un perro del barrio', '#d9a441', '#2f6fb3'], ['un perro del barrio', '#f1e4d0', '#2fbf71'], ['un perro del barrio', '#8a8f99', '#f5a524']];
  const GENTE = ['Miranda', 'Aroa', 'Elsa', 'Marcos', 'Naia', 'Javi', 'una visita'];
  const NIVEL_SUBE = [2, 1.5, 1, 0.5, 0, null], NIVEL_BAJA = [0, 0.5, 1, 1.5, 2, null];

  // ---------- Motor ----------
  function rnd(e) { e.semilla = (e.semilla * 1103515245 + 12345) & 0x7fffffff; return e.semilla / 0x7fffffff; }
  function nuevo(semilla) {
    return {
      semilla: semilla ?? Math.floor(Math.random() * 1e9), t: 0, puntos: 0, vidas: AJ.vidas, fin: false, ev: [],
      r: { f: 1, x: 3, lado: null, cab: -1, mira: 1, tira: 0, rie: 0 },
      asc: { s: AJ.cabinas.slice(), b: AJ.cabinas.map(c => (c + AJ.ciclo - AJ.desfase) % AJ.ciclo) },
      dep: [[0, 0], [0, 0], [0, 0]],
      caen: [],         // cacas cayendo por el tubo: { f (planta de la que salen, -1 = canalón), k, n }
      perros: [], sigPerro: 3, ultimaCaca: -99, perroN: 0,   // perros en la azotea: x de media en media casilla
      respiro: 0, hito: 0, fallo: null,
    };
  }
  const nivel = e => AJ.nivel(e.puntos);
  const altura = (lado, c) => (lado === 's' ? NIVEL_SUBE : NIVEL_BAJA)[c];
  // ¿Hay una cabina del ascensor «lado» a la altura de la planta f? (devuelve su índice o -1)
  const cabinaEn = (e, lado, f) => e.asc[lado].findIndex(c => altura(lado, c) === f);
  function msTic(e) {
    const p = e.puntos, cu = AJ.curva; let ms = cu[cu.length - 1][1];
    for (let i = 1; i < cu.length; i++) if (p < cu[i][0]) { const [p0, m0] = cu[i - 1], [p1, m1] = cu[i]; ms = m0 + (m1 - m0) * (p - p0) / (p1 - p0); break; }
    if (e.respiro > 0) ms *= 1 + AJ.respiroK * e.respiro / AJ.respiroTics;
    if (e.hito > 0) ms *= 1 + AJ.hitoK * e.hito / AJ.hitoTics;
    return ms;
  }
  function suma(e, p) { const antes = Math.floor(e.puntos / AJ.hito); e.puntos += p; if (Math.floor(e.puntos / AJ.hito) > antes) { e.hito = AJ.hitoTics; e.ev.push('hito'); } }

  function fallo(e, tipo, k, f) {
    e.vidas--; e.respiro = AJ.respiroTics;
    const quien = GENTE[Math.floor(rnd(e) * GENTE.length)];
    e.fallo = { tipo, k, f, quien, t: 3 };
    e.ev.push('fallo:' + tipo + ':' + quien);
    if (tipo === 'hueco' || tipo === 'techo' || tipo === 'sotano') Object.assign(e.r, { f: 1, x: 3, lado: null, cab: -1 });
    if (e.vidas <= 0) e.fin = true;
  }
  // Llegan n cacas a un depósito: si pasa de 3, se desborda (y se vacía)
  function llena(e, f, k, n) {
    e.dep[f][k] += n;
    if (e.dep[f][k] > AJ.cap) { e.dep[f][k] = 0; fallo(e, 'desborda', k, f); return false; }
    return true;
  }

  function tic(e) {
    e.ev = []; e.t++;
    if (e.respiro > 0) e.respiro--; if (e.hito > 0) e.hito--;
    if (e.r.tira > 0) e.r.tira--; if (e.r.rie > 0) e.r.rie--;
    if (e.fallo && --e.fallo.t <= 0) e.fallo = null;
    // 1. Los ascensores avanzan; si Raquel va dentro y la cabina sale del recorrido: coscorrón (arriba) o sótano (abajo)
    for (const lado of ['s', 'b']) e.asc[lado] = e.asc[lado].map(c => (c + 1) % AJ.ciclo);
    if (e.r.lado) {
      const h = altura(e.r.lado, e.asc[e.r.lado][e.r.cab]);
      if (h === null) { fallo(e, e.r.lado === 's' ? 'techo' : 'sotano'); if (e.fin) return; }
      else e.r.f = h;
    }
    // 2. Lo que caía por los tubos llega a su depósito (o al cubo)
    const caen = e.caen; e.caen = [];
    for (const c of caen) {
      const f = c.f + 1;
      if (f >= AJ.plantas) { suma(e, c.n * AJ.puntos.cubo + (c.n >= AJ.cap ? AJ.puntos.lleno : 0)); e.ev.push('cubo:' + c.n + ':' + c.k); e.r.rie = 3; continue; }
      if (c.f >= 0) suma(e, c.n * AJ.puntos.baja);
      e.ev.push('cae');
      if (!llena(e, f, c.k, c.n) && e.fin) return;
    }
    // 3. Los perros de la azotea
    const nv = nivel(e);
    for (const p of e.perros) {
      if (p.estado === 'anda') {
        if (++p.paso < AJ.perroPaso[nv]) continue;
        p.paso = 0;
        if (p.x !== p.meta) { p.x += p.dir / 2; continue; }
        if (e.t - e.ultimaCaca < AJ.cacaCada[nv]) continue;   // olisquea hasta que «le toca»
        p.estado = 'agacha'; p.t = AJ.agacha; e.ultimaCaca = e.t; e.ev.push('agacha');
      } else if (p.estado === 'agacha') {
        if (--p.t > 0) continue;
        e.caen.push({ f: -1, k: p.k, n: 1 }); e.ev.push('caca');
        p.estado = 'vete'; p.paso = 0;
      } else if (p.estado === 'vete') {
        if (++p.paso < AJ.perroPaso[nv]) continue;
        p.paso = 0; p.x += p.dir / 2;
      }
    }
    e.perros = e.perros.filter(p => p.x >= -1 && p.x <= AJ.ancho);
    // 4. Llega otro perro (entra por un lado y va al canalón que le toque; no dos al mismo a la vez)
    if (--e.sigPerro <= 0 && e.perros.filter(p => p.estado !== 'vete').length < AJ.perros[nv]) {
      const libres = [0, 1].filter(k => !e.perros.some(p => p.estado !== 'vete' && p.k === k));
      if (libres.length) {
        const k = libres[Math.floor(rnd(e) * libres.length)], dir = rnd(e) < 0.5 ? 1 : -1;
        const tipo = e.perroN++ % 3 === 0 ? 0 : 1 + Math.floor(rnd(e) * 3);
        e.perros.push({ x: dir > 0 ? -1 : AJ.ancho, dir, meta: k === 0 ? 2.5 : 4.5, k, estado: 'anda', paso: 0, t: 0, tipo, pulga: tipo === 0 && rnd(e) < 0.3 });
        e.sigPerro = AJ.perroCada[nv];
      } else e.sigPerro = 2;
    }
  }

  // Raquel: izquierda / derecha (devuelve lo que ha pasado, para el sonido)
  function mover(e, dir) {
    const r = e.r, d = dir === 'izq' ? -1 : 1;
    r.mira = d;
    if (r.lado) {   // dentro de un ascensor: solo se sale hacia la casa y con la cabina a la altura de una planta
      if ((r.lado === 's' && d < 0) || (r.lado === 'b' && d > 0) || !Number.isInteger(r.f)) return 'bloq';
      r.x = r.lado === 's' ? 1 : AJ.ancho - 2; r.lado = null; r.cab = -1;
      return 'sale';
    }
    const nx = r.x + d;
    if (nx === 0 || nx === AJ.ancho - 1) {
      const lado = nx === 0 ? 's' : 'b', cab = cabinaEn(e, lado, r.f);
      if (cab < 0) { r.x = nx; fallo(e, 'hueco'); return 'cae'; }
      r.x = nx; r.lado = lado; r.cab = cab;
      return 'entra';
    }
    r.x = nx;
    return 'paso';
  }
  // Raquel tira de la palanca del depósito que tiene al lado
  function vaciar(e) {
    const r = e.r;
    if (r.lado) return 'bloq';
    const k = AJ.dep.indexOf(r.x);
    if (k < 0) return 'bloq';
    r.tira = 2; r.mira = k === 0 ? 1 : -1;
    const n = e.dep[r.f][k];
    if (!n) return 'vacio';
    e.dep[r.f][k] = 0; e.caen.push({ f: r.f, k, n });
    return 'vacia';
  }

  window.cacasMotor = { AJ, nuevo, tic, mover, vaciar, msTic, nivel, altura, cabinaEn };

  // ---------- Interfaz ----------
  const cv = document.getElementById('ccb-canvas');
  if (!cv) return;
  const $ = id => document.getElementById(id);
  let g = cv.getContext('2d');   // «let»: el fondo se dibuja cambiando el contexto
  const pant = $('ccb-pantalla'), aviso = $('ccb-aviso');
  let E = null, fondo = null, W = 0, H = 0, dpr = 1, cw = 0, rh = 0, ox = 0, oy = 0, hudH = 0, techoH = 0;
  let proximo = 0, congela = 0, pausa = false, ultimoMov = -1e9, pendiente = null, pedido = 0, ticT = 0;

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
    entra: () => { bip(990, 0.04); bip(1480, 0.05, 0.07, 0.04); },
    palanca: () => { bip(520, 0.04); bip(360, 0.08, 0.08, 0.04, 'square', 200); },
    cae: () => bip(260, 0.07, 0.06, 0, 'square', 140),
    cubo: n => [660, 880, 1100, 1320, 1568].slice(0, 2 + n).forEach((f, i) => bip(f, 0.08, 0.09, i * 0.07)),
    caca: () => bip(180, 0.12, 0.1, 0, 'square', 70),
    agacha: () => bip(240, 0.05, 0.05),
    ay: () => { bip(600, 0.12, 0.12, 0, 'square', 150); bip(400, 0.2, 0.1, 0.14, 'square', 90); },
    hito: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => bip(f, 0.09, 0.09, i * 0.08, 'triangle')),
    fin: () => [440, 415, 392, 370, 349, 330].forEach((f, i) => bip(f, 0.16, 0.09, i * 0.17, 'triangle')),
    tic: () => bip(90, 0.012, 0.03),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Medidas ----------
  function medir() {
    dpr = Math.min(2, devicePixelRatio || 1);
    const marco = cv.parentElement.getBoundingClientRect(); W = marco.width - 16;
    hudH = 40; cw = (W - 12) / 8; rh = cw * 1.55; techoH = rh * 0.85;
    const pide = r => hudH + r * 0.85 + r * 3 + r * 0.62 + 10;
    H = Math.min(marco.height - 16, Math.round(pide(rh)));
    if (H < pide(rh)) { rh = (H - hudH - 10) / 4.47; techoH = rh * 0.85; cw = Math.min(cw, rh / 1.2); }
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ox = (W - cw * 8) / 2; oy = hudH + techoH;
    fondo = null;
  }
  const cx = x => ox + (x + 0.5) * cw;        // centro de la casilla x (0 ascensor de subida … 7 ascensor de bajada)
  const fy = f => oy + (f + 1) * rh;          // suelo de la planta f (f puede ser fraccionaria: cabinas entre plantas)
  const tx = k => cx(k === 0 ? 2.5 : 4.5);    // eje del tubo de cada columna (depósitos, canalón y cubo)

  // ---------- Dibujos (en un marco de 100 de alto con los pies en y = 0) ----------
  function fig(x, y, s, mira, fn) { g.save(); g.translate(x, y); g.scale(s * (mira || 1), s); fn(); g.restore(); }
  const P = (c, w = 3.5) => { g.fillStyle = c; g.strokeStyle = '#1c1b2a'; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
  const ovalo = (x, y, rx, ry, c) => { P(c); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); };
  const caja = (x, y, w, h, r, c) => { P(c); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); };
  const linea = (pts, w = 3.5, c = '#1c1b2a') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };

  // Raquel: pelo castaño largo y liso con raya al lado, sonrisa amplia; cuando ríe, los ojos se achinan. «tira»: brazo arriba (palanca)
  function raquel(rie, tira) {
    P('#6b3f24'); g.beginPath(); g.roundRect(-24, -98, 48, 60, [22, 22, 8, 8]); g.fill(); g.stroke();   // melena por detrás
    linea([[-18, 0], [-18, -32]], 11, '#1c1b2a'); linea([[18, 0], [18, -32]], 11, '#1c1b2a');            // piernas
    linea([[-18, 0], [-18, -32]], 7, '#4c6fb1'); linea([[18, 0], [18, -32]], 7, '#4c6fb1');
    caja(-27, -6, 18, 8, 4, '#e24a6b'); caja(9, -6, 18, 8, 4, '#e24a6b');                                 // zapatillas
    caja(-21, -64, 42, 36, 10, '#ff7ab0');                                                                 // camiseta
    linea([[-21, -58], [-34, -36]], 9); linea([[-21, -58], [-34, -36]], 5, '#f7d1b2');                     // brazo izq.
    const mano = tira ? [[21, -58], [40, -92]] : [[21, -58], [36, -40]];
    linea(mano, 9); linea(mano, 5, '#f7d1b2');                                                             // brazo der. (la palanca)
    P('#f7d1b2'); g.beginPath(); g.arc(0, -78, 19, 0, 7); g.fill(); g.stroke();                            // cara
    P('#6b3f24'); g.beginPath(); g.moveTo(-19, -82); g.quadraticCurveTo(-18, -104, 2, -100); g.quadraticCurveTo(20, -100, 19, -80);   // flequillo con raya al lado
    g.quadraticCurveTo(10, -92, -6, -90); g.quadraticCurveTo(-13, -89, -19, -82); g.fill(); g.stroke();
    linea([[-18, -72], [-22, -46], [-18, -40]], 7, '#6b3f24'); linea([[18, -72], [22, -46], [18, -40]], 7, '#6b3f24');   // mechones delante
    if (rie) { linea([[-11, -79], [-7, -83], [-3, -79]], 2.5); linea([[3, -79], [7, -83], [11, -79]], 2.5); }           // ojos achinados
    else { g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-7, -80, 2.4, 0, 7); g.arc(7, -80, 2.4, 0, 7); g.fill(); }
    g.fillStyle = '#e2566f'; g.beginPath(); g.arc(-13, -71, 3, 0, 7); g.arc(13, -71, 3, 0, 7); g.fill();          // coloretes
    P('#fff', 2.5); g.beginPath(); g.moveTo(-11, -71); g.quadraticCurveTo(0, rie ? -56 : -62, 11, -71); g.closePath(); g.fill(); g.stroke();   // sonrisa amplia
  }
  // Un perro de lado (Briska: labradora negra con collar rojo); agachado = aviso
  function perro(agacha, pulga, pelo, collar) {
    const y = agacha ? 10 : 0, luz = pelo === '#222' ? '#3b3b45' : 'rgba(255,255,255,.35)';
    linea([[-30, -40 + y], [-45, -62 + y]], 7); linea([[-30, -40 + y], [-45, -62 + y]], 3.5, pelo);   // cola (arriba cuando se agacha)
    for (const x of [-22, -6, 12, 26]) { linea([[x, 0], [x, -30 + y]], 9); linea([[x, -2], [x, -30 + y]], 5, pelo); }
    ovalo(0, -40 + y, 34, 19, pelo);                                                                    // cuerpo
    g.fillStyle = luz; g.beginPath(); g.ellipse(2, -46 + y, 22, 7, 0, 0, 7); g.fill();                  // lomo con luz
    P(pelo); g.beginPath(); g.arc(34, -62 + y * 0.6, 17, 0, 7); g.fill(); g.stroke();                   // cabeza
    ovalo(48, -56 + y * 0.6, 10, 7, pelo);                                                               // hocico
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.ellipse(55, -59 + y * 0.6, 4, 3.5, 0, 0, 7); g.fill();     // nariz
    P(pelo); g.beginPath(); g.ellipse(24, -62 + y * 0.6, 7, 13, 0.3, 0, 7); g.fill(); g.stroke();        // oreja
    g.fillStyle = '#d7a86e'; g.beginPath(); g.arc(40, -66 + y * 0.6, 3.2, 0, 7); g.fill();               // ojo
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(41, -66 + y * 0.6, 1.6, 0, 7); g.fill();
    g.fillStyle = collar; g.beginPath(); g.roundRect(26, -50 + y * 0.6, 20, 5, 2); g.fill();             // collar
    if (agacha) { g.fillStyle = '#1c1b2a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('…', -6, -66); }
    if (pulga) { g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-8, -74 - (E.t % 2) * 6, 3, 0, 7); g.fill(); linea([[-11, -72], [-13, -68]], 1.5); linea([[-5, -72], [-3, -68]], 1.5); }
  }
  function caca() {
    ovalo(0, -9, 17, 9, '#7a4a1e'); ovalo(0, -20, 12, 7, '#8a5526'); ovalo(1, -29, 7, 5, '#8a5526');
    linea([[2, -34], [6, -40]], 3.5, '#8a5526'); g.fillStyle = '#fff'; g.beginPath(); g.arc(-5, -20, 2.2, 0, 7); g.arc(5, -20, 2.2, 0, 7); g.fill();
    g.fillStyle = '#1c1b2a'; g.beginPath(); g.arc(-5, -20, 1.1, 0, 7); g.arc(5, -20, 1.1, 0, 7); g.fill();
  }
  function cubo(mas) {
    caja(-24, -50, 48, 50, [3, 3, 8, 8], '#4c9a5a'); linea([[-28, -50], [28, -50]], 7, '#1c1b2a'); linea([[-28, -50], [28, -50]], 3, '#3d7d49');
    for (const x of [-12, 0, 12]) linea([[x, -40], [x, -8]], 2.5, '#2f6a3a');
    if (mas) { g.fillStyle = '#fde047'; g.strokeStyle = '#1c1b2a'; g.lineWidth = 4; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.strokeText('+' + mas, 0, -60); g.fillText('+' + mas, 0, -60); }
  }
  // Depósito colgado del techo de la planta f, columna k: tolva con 3 huecos y palanca hacia la casilla de Raquel
  function deposito(f, k, n, tirada, avisa) {
    const x = tx(k), top = fy(f) - rh + 3, w = cw * 0.78, h = rh * 0.42, lado = k === 0 ? -1 : 1;
    g.save();
    P(avisa ? '#fca5a5' : '#c9d3dc', 3);
    g.beginPath(); g.moveTo(x - w / 2, top); g.lineTo(x + w / 2, top); g.lineTo(x + w * 0.22, top + h); g.lineTo(x - w * 0.22, top + h); g.closePath(); g.fill(); g.stroke();
    // compuerta
    linea([[x - w * 0.22, top + h], [x + (tirada ? -w * 0.05 : w * 0.22), top + h + (tirada ? 6 : 0)]], 4);
    // palanca hacia el lado de Raquel
    const px = x + lado * w * 0.45, py = top + h * 0.55;
    linea([[px, py], [px + lado * cw * 0.12, py + (tirada ? rh * 0.16 : -rh * 0.12)]], 3.5);
    g.fillStyle = '#e24a6b'; g.beginPath(); g.arc(px + lado * cw * 0.12, py + (tirada ? rh * 0.16 : -rh * 0.12), cw * 0.06, 0, 7); g.fill(); g.stroke();
    // cacas dentro (de abajo arriba)
    const s = rh * 0.0042;
    for (let i = 0; i < n; i++) fig(x + (i === 1 ? -w * 0.17 : i === 2 ? w * 0.17 : 0), top + h - 2 - (i ? h * 0.42 : 0), s, 1, caca);
    g.restore();
  }

  // Fondo (se dibuja una vez por tamaño): panel LCD, azotea, plantas, tubos, huecos de los ascensores y «segmentos fantasma»
  function pintaFondo() {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const g0 = g, gg = c.getContext('2d'); gg.scale(dpr, dpr);
    g = gg;
    gg.fillStyle = '#cfd9c3'; gg.beginPath(); gg.roundRect(2, 2, W - 4, H - 4, 14); gg.fill();
    gg.strokeStyle = 'rgba(28,27,42,.25)'; gg.lineWidth = 2; gg.stroke();
    const izq = ox + cw, der = ox + 7 * cw, suelo = fy(2);
    // azotea: barandilla y canalones
    gg.strokeStyle = '#1c1b2a'; gg.lineWidth = 3; gg.beginPath(); gg.moveTo(ox, oy); gg.lineTo(ox + 8 * cw, oy); gg.stroke();
    gg.strokeStyle = 'rgba(28,27,42,.35)'; gg.lineWidth = 2;
    for (let x = ox + 4; x < ox + 8 * cw; x += cw / 3) { gg.beginPath(); gg.moveTo(x, oy); gg.lineTo(x, oy - techoH * 0.28); gg.stroke(); }
    gg.beginPath(); gg.moveTo(ox, oy - techoH * 0.28); gg.lineTo(ox + 8 * cw, oy - techoH * 0.28); gg.stroke();
    gg.fillStyle = '#1c1b2a'; gg.font = `bold ${Math.round(cw * .17)}px sans-serif`; gg.textAlign = 'left'; gg.fillText('AZOTEA', ox + 4, hudH + techoH * 0.22);
    // la casa
    gg.fillStyle = 'rgba(255,255,255,.35)'; gg.fillRect(izq, oy, der - izq, suelo - oy);
    for (let f = 0; f < 3; f++) {
      gg.fillStyle = ['#efe3c6', '#dbe7f2', '#f4dcd6'][f]; gg.fillRect(izq, fy(f) - rh + 3, der - izq, rh - 3);
      gg.strokeStyle = '#1c1b2a'; gg.lineWidth = 3; gg.beginPath(); gg.moveTo(izq, fy(f)); gg.lineTo(der, fy(f)); gg.stroke();
    }
    // tubos (del canalón a los cubos)
    for (const k of [0, 1]) {
      gg.strokeStyle = 'rgba(28,27,42,.28)'; gg.lineWidth = cw * 0.16; gg.beginPath(); gg.moveTo(tx(k), oy - 4); gg.lineTo(tx(k), suelo + rh * 0.12); gg.stroke();
      // embudo del canalón en la azotea
      gg.fillStyle = '#9aa7b3'; gg.strokeStyle = '#1c1b2a'; gg.lineWidth = 2.5; gg.beginPath();
      gg.moveTo(tx(k) - cw * 0.3, oy - 5); gg.lineTo(tx(k) + cw * 0.3, oy - 5); gg.lineTo(tx(k) + cw * 0.1, oy + 4); gg.lineTo(tx(k) - cw * 0.1, oy + 4); gg.closePath(); gg.fill(); gg.stroke();
    }
    // huecos de los ascensores (sube a la izquierda, baja a la derecha), con flechas
    for (const [x, flecha] of [[0, '▲'], [7, '▼']]) {
      gg.strokeStyle = 'rgba(28,27,42,.45)'; gg.setLineDash([4, 5]); gg.lineWidth = 2; gg.beginPath();
      gg.moveTo(cx(x) - cw * .42, oy - techoH * 0.5); gg.lineTo(cx(x) - cw * .42, suelo + rh * 0.5); gg.moveTo(cx(x) + cw * .42, oy - techoH * 0.5); gg.lineTo(cx(x) + cw * .42, suelo + rh * 0.5); gg.stroke(); gg.setLineDash([]);
      gg.fillStyle = 'rgba(28,27,42,.55)'; gg.font = `bold ${Math.round(cw * .3)}px sans-serif`; gg.textAlign = 'center';
      for (let f = 0; f < 3; f++) gg.fillText(flecha, cx(x), fy(f) - rh * 0.5);
    }
    gg.fillStyle = '#1c1b2a'; gg.font = `bold ${Math.round(cw * .15)}px sans-serif`; gg.textAlign = 'center';
    gg.fillText('SUBE', cx(0), suelo + rh * 0.58); gg.fillText('BAJA', cx(7), suelo + rh * 0.58);
    // segmentos fantasma (como en las LCD: todo lo que puede aparecer, en tenue)
    gg.globalAlpha = 0.06;
    const s = rh * 0.0062;
    for (let f = 0; f < 3; f++) for (let x = 1; x <= 6; x++) fig(cx(x), fy(f) - 2, s, 1, () => raquel(false, false));
    gg.globalAlpha = 1;
    for (const k of [0, 1]) fig(tx(k), suelo + rh * 0.6, rh * 0.0062, 1, () => cubo(0));
    g = g0; fondo = c;
  }

  function pinta(ahora) {
    if (!E) return;
    if (!fondo) pintaFondo();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.drawImage(fondo, 0, 0, W, H);
    const e = E, s = rh * 0.0062, suelo = fy(2);
    // cabinas de los ascensores
    g.save(); g.beginPath(); g.rect(ox, oy - techoH * 0.5, 8 * cw, suelo - oy + techoH * 0.5 + rh * 0.42); g.clip();
    for (const [lado, x] of [['s', 0], ['b', 7]]) for (const c of e.asc[lado]) {
      const h = altura(lado, c); if (h === null) continue;
      const y = fy(h);
      g.fillStyle = '#8c6b4a'; g.strokeStyle = '#1c1b2a'; g.lineWidth = 3; g.beginPath(); g.roundRect(cx(x) - cw * .42, y - 6, cw * .84, 9, 3); g.fill(); g.stroke();
      linea([[cx(x) - cw * .34, y - 6], [cx(x) - cw * .34, y - rh * 0.9], [cx(x) + cw * .34, y - rh * 0.9], [cx(x) + cw * .34, y - 6]], 2, 'rgba(28,27,42,.5)');
    }
    g.restore();
    // depósitos
    const vaFallo = e.fallo && e.fallo.tipo === 'desborda' ? e.fallo : null;
    for (let f = 0; f < 3; f++) for (const k of [0, 1]) {
      const n = e.dep[f][k], tirada = e.r.tira > 0 && !e.r.lado && e.r.f === f && AJ.dep[k] === e.r.x;
      const lleno = n >= AJ.cap && Math.floor((ahora || 0) / 250) % 2 === 0;
      deposito(f, k, n, tirada, lleno || (vaFallo && vaFallo.f === f && vaFallo.k === k));
    }
    // cacas cayendo por el tubo (a medio camino entre su depósito y el de abajo)
    for (const c of e.caen) {
      const y = c.f < 0 ? oy + rh * 0.05 : fy(c.f) + (c.f + 1 >= 3 ? rh * 0.1 : -rh * 0.3);
      for (let i = 0; i < c.n; i++) fig(tx(c.k) + (i - (c.n - 1) / 2) * cw * 0.22, y, s * 0.75, 1, caca);
    }
    // desbordamiento: chorretón y el nombre de a quién le ha caído
    if (vaFallo) {
      const x = tx(vaFallo.k), y = fy(vaFallo.f);
      for (let i = 0; i < 4; i++) fig(x + (i - 1.5) * cw * 0.25, y - 2, s * 0.8, 1, caca);
      g.fillStyle = '#b91c1c'; g.font = `900 ${Math.round(cw * .2)}px sans-serif`; g.textAlign = 'center'; g.fillText('¡PLOF!', x, y - rh * 0.5);
    }
    // perros
    for (const p of e.perros) {
      const [, pelo, collar] = PERROS[p.tipo];
      fig(cx(p.x) + p.dir * 30 * rh * 0.0052, oy - 2, rh * 0.0052, p.dir, () => perro(p.estado === 'agacha', p.pulga, pelo, collar));
    }
    // Raquel (de pie en su planta o en la cabina)
    const rx = e.r.lado ? cx(e.r.x) : cx(e.r.x), ry = fy(e.r.f) - (e.r.lado ? 3 : 2);
    if (!(e.fallo && ['hueco', 'techo', 'sotano'].includes(e.fallo.tipo))) fig(rx, ry, s, e.r.mira, () => raquel(e.r.rie > 0, e.r.tira > 0));
    else { g.fillStyle = '#b91c1c'; g.font = `900 ${Math.round(cw * .24)}px sans-serif`; g.textAlign = 'center'; g.fillText({ hueco: '¡AAAH!', techo: '¡TOC!', sotano: '¡CATAPLOF!' }[e.fallo.tipo], W / 2, fy(1) - rh * 0.5); }
    // los cubos del sótano: +puntos al llegar
    for (const k of [0, 1]) if (flash[k] && ahora < flash[k].t) fig(tx(k), suelo + rh * 0.6, rh * 0.0062, 1, () => cubo(flash[k].n));
    // HUD: puntos, nivel y vidas
    g.fillStyle = '#1c1b2a'; g.font = `900 ${Math.round(hudH * .5)}px 'Nunito', system-ui, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(String(e.puntos).padStart(4, '0'), 14, hudH / 2 + 2);
    g.textAlign = 'center'; g.font = `800 ${Math.round(hudH * .34)}px 'Nunito', system-ui, sans-serif`; g.fillText('NIVEL ' + nivel(e), W / 2, hudH / 2 + 2);
    for (let i = 0; i < AJ.vidas; i++) { g.save(); g.translate(W - 18 - i * hudH * .62, hudH / 2 + 2); g.scale(hudH * .011, hudH * .011); g.globalAlpha = i < e.vidas ? 1 : 0.18; corazon(); g.restore(); }
    g.textBaseline = 'alphabetic';
  }
  function corazon() { P('#e2566f', 2.5); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-24, -4, -16, -22, 0, -10); g.bezierCurveTo(16, -22, 24, -4, 0, 14); g.fill(); g.stroke(); }

  // ---------- Bucle: paso fijo por tics (el intervalo lo da el motor), Raquel al instante ----------
  const flash = [null, null];
  function bucle(ahora) {
    if (!E) return;
    if (!pausa && congela <= ahora) {
      let n = 0;
      while (ahora >= proximo && n++ < 4) { avanza(ahora); proximo += msTic(E); if (E.fin) break; }
      if (ahora - proximo > 300) proximo = ahora;   // tras una parada larga no se acumulan tics
    }
    if (pendiente && !pausa && ahora - ultimoMov >= AJ.minMs && congela <= ahora) { const d = pendiente; pendiente = null; aplica(d, ahora); }
    pinta(ahora);
    if (E && !E.fin) pedido = requestAnimationFrame(bucle);
  }
  function avanza(ahora) {
    const e = E; tic(e);
    for (const ev of e.ev) {
      if (ev === 'caca') S.caca(); else if (ev === 'agacha') S.agacha(); else if (ev === 'cae') S.cae();
      else if (ev.startsWith('cubo:')) { const [, n, k] = ev.split(':'); S.cubo(+n); flash[+k] = { n: +n * AJ.puntos.cubo + (+n >= AJ.cap ? AJ.puntos.lleno : 0), t: ahora + 700 }; }
      else if (ev === 'hito') { S.hito(); texto('¡' + e.puntos + ' puntos!'); }
      else if (ev.startsWith('fallo:')) {
        const [, tipo, quien] = ev.split(':');
        S.ay(); vibra([60, 40, 60]); congela = ahora + AJ.congelaMs; proximo = congela + 1; pendiente = null;
        texto({ desborda: `¡Se ha desbordado! Le ha caído a ${quien} 💩`, hueco: '¡Raquel se ha caído por el hueco!', techo: '¡Coscorrón contra el techo!', sotano: '¡Raquel ha acabado en el sótano!' }[tipo] || '¡Ay!', 1800);
      }
    }
    if (e.fin) terminar();
  }
  function aplica(acc, ahora) {
    ultimoMov = ahora;
    if (acc === 'vaciar') {
      const r = vaciar(E);
      if (r === 'vacia') { S.palanca(); vibra(15); } else if (r === 'vacio') S.palanca(); else S.bloq();
      return;
    }
    const r = mover(E, acc);
    if (r === 'bloq') S.bloq();
    else if (r === 'entra' || r === 'sale') { S.entra(); vibra(10); }
    else if (r === 'cae') { S.ay(); vibra([60, 40, 60]); congela = ahora + AJ.congelaMs; proximo = congela + 1; texto('¡Raquel se ha caído por el hueco! Espera a la cabina', 1800); if (E.fin) terminar(); }
    else S.paso();
  }
  function entrada(acc) {
    if (!E || E.fin) return;
    audio();
    if (pausa) { alternaPausa(); return; }
    const ahora = performance.now();
    if (ahora - ultimoMov >= AJ.minMs && congela <= ahora) { pendiente = null; aplica(acc, ahora); pinta(ahora); }
    else pendiente = acc;   // como mucho una pulsación guardada (la última)
  }
  let textoT = 0;
  function texto(t, ms = 1300) { const el = $('ccb-texto'); el.textContent = t; el.hidden = false; clearTimeout(textoT); textoT = setTimeout(() => { el.hidden = true; }, ms); }

  // ---------- Controles ----------
  for (const b of document.querySelectorAll('.ccb-btn')) {
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); entrada(b.dataset.dir); }, { passive: false });
    b.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'vaciar', ArrowDown: 'vaciar', w: 'vaciar', W: 'vaciar', s: 'vaciar', S: 'vaciar', ' ': 'vaciar' };
  document.addEventListener('keydown', ev => {
    if (pant.hidden) { if (ev.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { ev.preventDefault(); empezar(); } return; }
    if (ev.repeat) return;
    if (E?.fin) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); empezar(); } else if (ev.key === 'Escape') cerrar(); return; }
    const d = TECLAS[ev.key];
    if (d) { ev.preventDefault(); entrada(d); }
    else if (ev.key === 'p' || ev.key === 'P' || ev.key === 'Enter') { ev.preventDefault(); alternaPausa(); }
    else if (ev.key === 'Escape') cerrar();
  });
  function alternaPausa() {
    if (!E || E.fin) return;
    pausa = !pausa;
    if (pausa) avisar('<b>Pausa</b><small>Toca cualquier botón para seguir</small>');
    else { aviso.hidden = true; proximo = performance.now() + msTic(E); cancelAnimationFrame(pedido); pedido = requestAnimationFrame(bucle); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && E && !E.fin && !pausa) alternaPausa(); });
  $('ccb-pausa').addEventListener('click', alternaPausa);
  $('ccb-salir').addEventListener('click', cerrar);
  addEventListener('resize', () => { if (!pant.hidden) { medir(); pinta(performance.now()); } });

  function avisar(html, botones) {
    aviso.innerHTML = `<div>${html}</div>`; aviso.hidden = false;
    for (const [t, fn, cl] of botones || []) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn adv-btn ' + (cl || ''); b.textContent = t; b.addEventListener('click', fn); aviso.appendChild(b); }
  }
  function empezar() {
    audio();
    pant.hidden = false; document.body.classList.add('ccb-jugando');
    medir();
    E = nuevo(); pausa = false; congela = 0; pendiente = null; flash[0] = flash[1] = null;
    aviso.hidden = true; $('ccb-texto').hidden = true;
    proximo = performance.now() + 700;
    cancelAnimationFrame(pedido); pedido = requestAnimationFrame(bucle);
    texto('¡Los perros han subido a la azotea!', 1600);
  }
  function cerrar() { cancelAnimationFrame(pedido); E = null; pant.hidden = true; document.body.classList.remove('ccb-jugando'); }
  async function terminar() {
    S.fin(); vibra([80, 60, 120]);
    const p = E.puntos, reto = +$('ccb-pantalla').dataset.reto || 100;
    avisar(`<b>${p} puntos</b><small>${p >= reto ? '¡Reto cumplido!' : `El reto del dado: ${reto} puntos`}</small>`, [['Otra', empezar, 'primario'], ['Salir', cerrar]]);
    const r = await window.marcaJuego?.('cacas', p, p >= reto, 1800);
    if (r?.record) aviso.insertAdjacentHTML('afterbegin', '<p class="ccb-nuevo">🏆 ¡Nuevo récord!</p>');
    else if (r?.mejor) aviso.querySelector('small')?.insertAdjacentHTML('beforeend', ` · tu récord: ${r.mejor}`);
  }
  $('ccb-empezar').addEventListener('click', empezar);
})();
