// «Safari de Briska»: el juego en el navegador (las reglas, en safari-motor.js): dibujo, visor, sonido, álbum y el aviso al
// servidor de cada paseo. Para el duelo queda `window.Safari`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('sf'); if (!raiz) return;
  const M = window.SafariMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('sf-pantalla'), marco = $('sf-marco'), lienzo = $('sf-canvas'), cartel = $('sf-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 550, PENDIENTE = 'sf-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const K = window.Mimo;
  const guia = K.guia(marco, 'sf-guia', [['foto', 'Pon el dedo, encuadra y suelta: ¡clic!'], ['zoom', 'Si el animal es pequeño, usa «Cerca».', 4500]], 'sudafrica');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 6000)) return; charlaT = Date.now(); K.globo(marco, 'sudafrica', K.uno(frases), 2200, animo); };

  // ---------- sonido: cascabeles ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('sf-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .2, 'triangle', .09, i * .07));
  const SON = { clic: () => { nota(1800, .03, 'square', .07); nota(900, .05, 'square', .06, .05); }, buena: () => arpegio([784, 1047]), genial: () => arpegio([784, 988, 1319]), nada: () => nota(200, .12, 'sine', .05), fin: () => arpegio([523, 659, 784, 1047]), reto: () => arpegio([784, 784, 784, 659, 784, 988]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, objetivo = 0, visor = null, destello = 0, aviso = null, pegada = null, fotos = {};

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const raya = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const ojo = (x, y, r = 2.6) => { bola(x, y, r, '#fff'); bola(x + .6, y, r * .55, '#1a120a'); };
  const patas = (xs, y, col, w, paso) => xs.forEach((x, i) => raya(col, w, x, y, x + (i % 2 ? paso : -paso), 0));
  /** Cada animal mide 100 de alto con los pies en (0,0) y mira a la derecha. */
  const ANIMAL = {
    cebra(posa, p) { patas([-26, -14, 16, 28], -34, '#f4f1ea', 7, p); elipse(0, -46, 36, 21, '#f4f1ea'); for (const x of [-24, -12, 0, 12, 22]) raya('#231f20', 5, x, -65, x - 5, -30);
      raya('#f4f1ea', 17, 24, -52, 40, -78); for (const q of [.3, .6, .9]) raya('#231f20', 4, 17 + 16 * q, -50 - 26 * q, 32 + 16 * q, -57 - 26 * q); elipse(45, -82, 17, 11, '#f4f1ea', .35); elipse(56, -76, 8, 7, '#2b2628'); ojo(43, -86);
      raya('#231f20', 5, 32, -92, 30, -101); raya('#231f20', 5, 42, -93, 44, -102); raya('#231f20', 4, -35, -50, -46, -30); if (posa) { caja(48, -77, 17, 9, 3, '#8a3b34'); caja(50, -76, 13, 4, 1, '#fff'); } },
    jirafa(posa, p) { patas([-20, -10, 10, 20], -34, '#e8b64c', 6, p); elipse(-2, -40, 27, 15, '#e8b64c'); raya('#e8b64c', 13, 14, -44, 30, -84); elipse(36, -88, 13, 9, '#e8b64c', .3); elipse(45, -84, 6, 5, '#f5d99a'); ojo(35, -91, 2.2);
      raya('#7a4a1c', 2.5, 30, -95, 28, -102); raya('#7a4a1c', 2.5, 37, -96, 38, -103); bola(28, -102, 2.4, '#7a4a1c'); bola(38, -103, 2.4, '#7a4a1c'); for (const [x, y, r] of [[-16, -44, 5], [-3, -34, 5], [8, -46, 4.5], [18, -56, 3.5], [23, -68, 3], [-18, -33, 3.5]]) bola(x, y, r, '#a8692a'); if (posa) raya('#8a5a9a', 4.5, 47, -81, 53, -72, 50, -66); },
    elefante(posa, p) { patas([-30, -12, 8, 24], -30, '#8f96a3', 13, p * .6); elipse(-4, -52, 44, 32, '#9aa1ae'); bola(34, -64, 24, '#9aa1ae'); elipse(20, -66, 17, 24, '#848b99', -.2); ojo(42, -70, 3);
      if (posa) { raya('#9aa1ae', 11, 52, -62, 66, -78, 62, -96, 46, -100); for (let i = 0; i < 9; i++) { const q = (reloj * 1.6 + i / 9) % 1; bola(46 - q * 62, -100 + q * q * 66 - q * 16, 3, '#6fc3ef'); } }
      else raya('#9aa1ae', 11, 52, -62, 62, -40, 58, -16, 66, -10); raya('#fdf6e3', 5, 46, -52, 58, -42); raya('#848b99', 4, -46, -54, -56, -32); },
    hipo(posa) { elipse(0, -4, 58, 9, 'rgba(70,140,180,.75)'); elipse(-6, -38, 44, 34, '#8d7d97'); const boca = posa ? 1 : 0; elipse(26, -52 - boca * 18, 32, 23, '#9b8aa6', -boca * .25); for (const x of [8, 26]) elipse(x, -76 - boca * 18, 6, 8, '#8d7d97'); ojo(14, -64 - boca * 18, 3.4); ojo(32, -66 - boca * 18, 3.4);
      if (boca) { elipse(34, -26, 26, 17, '#d77f8d'); raya('#fff', 6, 18, -36, 18, -24); raya('#fff', 6, 50, -36, 50, -24); elipse(34, -10, 30, 9, '#9b8aa6'); } else { elipse(40, -38, 25, 19, '#a89ab3'); bola(34, -44, 3, '#4f4258'); bola(48, -42, 3, '#4f4258'); } elipse(0, -2, 62, 7, 'rgba(90,165,200,.8)'); },
    suricata(posa) { elipse(0, -3, 28, 7, '#8a6233'); raya('#b98e52', 7, -8, -8, -30, -6); elipse(0, -38, 17, 33, '#cfa567'); elipse(3, -34, 10, 23, '#ead3a4'); bola(2, -76, 19, '#cfa567'); elipse(13, -72, 11, 8, '#ead3a4'); bola(23, -73, 3, '#2a1c10'); for (const x of [-4, 11]) { elipse(x, -80, 6, 7, '#5a3b1c'); ojo(x, -80, 3); } bola(-15, -90, 5.5, '#8a6233'); bola(12, -93, 5.5, '#8a6233'); patas([-6, 8], -10, '#b98e52', 6, 0);
      if (posa) { raya('#cfa567', 7, 10, -46, 30, -66 + Math.sin(reloj * 12) * 5); raya('#cfa567', 7, -8, -46, -12, -28); } else { raya('#cfa567', 7, 9, -46, 8, -30); raya('#cfa567', 7, -8, -46, -6, -30); } },
    avestruz(posa, p) { patas([-6, 8], -42, '#e3a98c', 5, p * 1.8); const bamba = posa ? Math.sin(reloj * 9) * 6 : 0;
      if (posa) for (const s of [-1, 1]) { const x = s * 34 - 4, y = -62 + s * bamba; elipse(x, y, 24, 11, '#2b2a30', s * (.45 + bamba / 40)); for (let i = 0; i < 4; i++) elipse(x + s * (6 + i * 6), y + 4 + i * 4, 9, 4.5, '#f4f1ea', s * .9); }   // el cortejo: alas abiertas y balanceo
      elipse(-4, -52, posa ? 22 : 30, 20, '#2b2a30'); if (!posa) for (const [x, y] of [[-32, -56], [-28, -46], [-30, -66]]) elipse(x, y, 11, 7, '#f4f1ea', .4);
      const cx = 30 + bamba * 1.4; raya('#e3a98c', 7, 18, -58, 28 - bamba, -76, cx - 2, -92); bola(cx, -94, 9, '#e3a98c'); raya('#e8892a', 5, cx + 8, -93, cx + 17, -90); ojo(cx + 2, -97, 3); raya('#2b2a30', 2, cx - 4, -102, cx - 6, -108); },
    leon(posa, p) { patas([-28, -16, 12, 24], -30, '#d9a54a', 9, p * .7); elipse(-6, -40, 36, 20, '#d9a54a'); raya('#d9a54a', 5, -40, -44, -56, -58, -54, -70); bola(-54, -72, 6, '#8a4a1c'); for (let i = 0; i < 12; i++) bola(30 + Math.cos(i * TAU / 12) * 25, -62 + Math.sin(i * TAU / 12) * 25, 10, '#a3581e'); bola(30, -62, 25, '#a3581e'); bola(31, -61, 19, '#e8bb63'); for (const x of [17, 45]) bola(x, -80, 6, '#e8bb63'); ojo(24, -67, 3); ojo(40, -67, 3); elipse(33, -55, 9, 7, '#f6e2b4'); bola(33, -59, 3.4, '#4a2a14');
      if (posa) { elipse(33, -48, 10, 12, '#5a1c14'); for (const x of [27, 39]) raya('#fff', 3, x, -56, x, -50); raya('#5a1c14', 2.5, 62, -74, 70, -80); raya('#5a1c14', 2.5, 64, -62, 74, -62); raya('#5a1c14', 2.5, 62, -50, 70, -44); } else raya('#4a2a14', 2, 28, -50, 33, -53, 38, -50); },
    leopardo(posa, p) { patas([-30, -18, 16, 28], -34, '#e8b04a', 8, p * 1.6); elipse(-2, -48, 40, 19, '#e8b04a'); raya('#e8b04a', 8, -38, -52, -60, -46, -64, -66); bola(36, -68, 20, '#eebd5c'); for (const x of [23, 49]) { bola(x, -85, 7, '#eebd5c'); bola(x, -85, 3, '#3a2408'); } elipse(40, -61, 11, 8, '#fbeccb'); bola(42, -65, 3.2, '#7a3a2a'); for (const [x, y] of [[-26, -52], [-14, -42], [-6, -56], [8, -46], [18, -55], [-30, -40], [28, -80], [-58, -48], [-62, -60], [2, -38]]) { c.strokeStyle = '#3a2408'; c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, 3.6, .6, 5.6); c.stroke(); }
      ojo(30, -71, 3.2); if (posa) raya('#3a2408', 2.6, 42, -71, 46, -73, 50, -71); else ojo(46, -71, 3.2); },
  };
  function animal(sp, x, y, alto, dir, posa, paso) { c.save(); c.translate(x, y); c.scale(dir * alto / 100, alto / 100); ANIMAL[sp](posa, paso); c.restore(); }
  function acacia(x, y, k, noche) { c.save(); c.translate(x, y); c.scale(k, k); raya(noche ? '#1c140c' : '#7a5530', 7, 0, 0, 2, -34, -16, -56); raya(noche ? '#1c140c' : '#7a5530', 5, 2, -34, 18, -54); elipse(-18, -60, 34, 9, noche ? '#173020' : '#6f8f3c'); elipse(18, -57, 28, 8, noche ? '#1d3a24' : '#7fa044'); c.restore(); }
  function mata(x, y, w, col) { for (const [dx, r] of [[-.34, .24], [0, .32], [.34, .24]]) elipse(x + dx * w, y, r * w, r * w * .5, col); }
  /** La escena sin el visor: es lo que sale en las fotos. */
  function escena() {
    const noche = oscuro(), t = st.t;
    const g = c.createLinearGradient(0, 0, 0, 220); g.addColorStop(0, noche ? '#141a3a' : '#8fd0ec'); g.addColorStop(1, noche ? '#4a3550' : '#ffe6b0'); c.fillStyle = g; c.fillRect(0, 0, W, 230);
    bola(290, 62, 24, noche ? '#eef0ff' : '#ffd45a');
    c.fillStyle = noche ? '#2a2748' : '#b9a6c4'; c.beginPath(); c.moveTo(0, 215); for (let x = 0; x <= W; x += 40) c.lineTo(x, 185 - 22 * Math.sin((x + t * 4) / 60)); c.lineTo(W, 215); c.fill();
    c.fillStyle = noche ? '#4a3c22' : '#e0b765'; c.fillRect(0, 205, W, H - 205);
    c.fillStyle = noche ? '#41341e' : '#d3a552'; for (let i = 0; i < 4; i++) c.fillRect(0, 245 + i * 56, W, 20);
    const pasa = (v, vel, ancho) => ((v - t * vel) % ancho + ancho) % ancho - 60;
    for (let i = 0; i < 4; i++) acacia(pasa(i * 137, 9, W + 130), 222 + (i % 2) * 6, .7 + (i % 3) * .15, noche);
    for (let i = 0; i < 26; i++) { const y = 225 + (i * 53) % 230, x = pasa(i * 89, 14 + (y - 205) * .1, W + 120); raya(noche ? '#6a5830' : '#a8862f', 2, x, y, x - 4, y - 8); raya(noche ? '#6a5830' : '#a8862f', 2, x, y, x + 4, y - 9); }
    const vivos = st.vistas.map(v => ({ v, a: M.donde(v, t) })).filter(x => x.a).sort((p, q) => p.v.y - q.v.y);
    for (const { v, a } of vivos) {
      const suelo = v.y;
      c.save(); c.beginPath(); c.rect(0, 0, W, suelo + 6); c.clip();
      elipse(a.x, suelo + 2, a.alto * .42, 6, 'rgba(60,40,10,.22)');
      animal(v.sp, a.x, a.y + a.alto / 2, a.alto, v.dir, a.posa, M.ESPECIES[v.sp].anda ? Math.sin(t * 7 + v.id) * 4 : 0);
      c.restore();
      if (a.asoma < 1) mata(a.x, suelo, a.alto * 1.2, noche ? '#27401f' : '#8a9a3a');
    }
    // el morro del todoterreno
    c.fillStyle = noche ? '#2c3a1e' : '#5f6f36'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 34); c.quadraticCurveTo(W / 2, H - 62, W, H - 34); c.lineTo(W, H); c.fill(); for (const x of [40, W - 40]) { bola(x, H - 24, 11, '#3a3a30'); bola(x, H - 24, 7, '#fff3b0'); }
    const b = M.briska(st);
    if (b) { c.save(); c.translate(b.x, b.y + 36); for (const s of [-1, 1]) elipse(s * 38, -18 + Math.sin(reloj * 6 + s) * 3, 17, 36, '#17151a', s * .55); bola(0, 0, 40, '#2b272e'); for (const s of [-1, 1]) ojo(s * 15, -12, 9); elipse(0, 8, 18, 13, '#3a353e'); elipse(0, 2, 8, 6, '#0b0a0d'); elipse(0, -36, 34, 8, '#cdb37a'); elipse(0, -44, 19, 13, '#b59a62'); c.restore(); }
  }
  function pinta() {
    c.clearRect(0, 0, W, H); escena();
    if (visor) {
      const o = AJ.OBJETIVOS[objetivo], x = visor.x - o.w / 2, y = visor.y - o.h / 2;
      c.fillStyle = 'rgba(10,6,0,.32)'; c.beginPath(); c.rect(0, 0, W, H); c.roundRect(x, y, o.w, o.h, 8); c.fill('evenodd');
      c.strokeStyle = '#fff'; c.lineWidth = 3; for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + o.w, y, -1, 1], [x, y + o.h, 1, -1], [x + o.w, y + o.h, -1, -1]]) raya('#fff', 3.5, px + sx * 18, py, px, py, px, py + sy * 18);
      raya('#fff', 1.5, visor.x - 7, visor.y, visor.x + 7, visor.y); raya('#fff', 1.5, visor.x, visor.y - 7, visor.x, visor.y + 7);
    }
    if (pegada) {   // la foto recién hecha, en la esquina
      const q = Math.min(1, pegada.t / .18); c.save(); c.translate(70, 66); c.rotate(-.07); c.scale(q, q); caja(-58, -52, 116, 108, 4, '#fff'); if (pegada.img.complete) c.drawImage(pegada.img, -52, -46, 104, 82); c.fillStyle = '#2a1a10'; c.textAlign = 'center'; c.font = '800 13px Nunito, system-ui, sans-serif'; c.fillText(pegada.txt, 0, 49); c.restore();
    }
    if (destello > 0) { c.fillStyle = `rgba(255,255,255,${destello * 4})`; c.fillRect(0, 0, W, H); }
    // lo que queda de paseo
    caja(12, H - 10, W - 24, 5, 3, 'rgba(0,0,0,.35)'); caja(12, H - 10, (W - 24) * Math.max(0, 1 - st.t / AJ.DURA), 5, 3, '#ffd98a');
    if (aviso) { c.textAlign = 'center'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#3a2b14'; c.strokeText(aviso.txt, W / 2, H * .3); c.fillStyle = '#fff'; c.fillText(aviso.txt, W / 2, H * .3); }
  }
  let hudAntes = '';
  function hud() {
    const clave = M.puntos(st) + '|' + M.especies(st) + '|' + st.carrete; if (clave === hudAntes) return; hudAntes = clave;
    $('sf-puntos').textContent = M.puntos(st); $('sf-especies').textContent = M.especies(st) + '/8'; $('sf-carrete').textContent = st.carrete;
  }
  const di = (txt, seg = 1.4) => aviso = { txt, t: seg };
  /** El trozo de escena que cae dentro del encuadre, como imagen. */
  function revela(x, y, o) {
    c.clearRect(0, 0, W, H); escena();
    const k = lienzo.width / W, m = document.createElement('canvas'); m.width = 228; m.height = Math.round(228 * o.h / o.w);
    const g = m.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, m.width, m.height);
    g.drawImage(lienzo, (x - o.w / 2) * k, (y - o.h / 2) * k, o.w * k, o.h * k, 0, 0, m.width, m.height);
    return m.toDataURL('image/jpeg', .8);
  }
  function dispara(x, y) {
    if (fase !== 'juego' || st.carrete <= 0) return;
    const o = AJ.OBJETIVOS[objetivo], url = revela(x, y, o), f = M.foto(st, x, y, objetivo);
    if (!f) return;
    SON.clic(); navigator.vibrate?.(18); destello = .12; guia.paso('foto');
    if (f.mejor) fotos[f.sp] = url;
    const img = new Image(); img.src = url;
    pegada = { img, t: 0, txt: f.sp ? `${M.ESPECIES[f.sp].nombre} · ${f.nota}` : 'Nada' };
    if (f.orejas) comenta(['¡Salgo yo! Qué suerte la tuya.', 'Esa es mi oreja buena.'], 'feliz', true);
    else if (!f.sp || !f.nota) { SON.nada(); comenta(['Una foto preciosa de un sitio sin nadie.', 'Ahí había un animal. Hace un rato.'], 'normal'); }
    else if (f.nota >= 85) { SON.genial(); di(f.posa ? `¡${M.ESPECIES[f.sp].nombre} ${M.ESPECIES[f.sp].pose}!` : '¡Fotón!'); K.confeti(marco, 14, ['#ffd45a', '#fff', '#a8761f']); }
    else { SON.buena(); if (f.ratio < .35) comenta(['Se ve un puntito. Precioso puntito.', 'Prueba con «Cerca».'], 'normal'); else if (f.ratio > 1.1) comenta(['Sale solo un trozo. Un trozo muy bonito.'], 'mareo'); }
    guia.paso('zoom');
    hud(); if (st.carrete === 0) st.estado = 'fin';
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') { reloj += dt; if (aviso && (aviso.t -= dt) <= 0) aviso = null; if (pegada && (pegada.t += dt) > 1.6) pegada = null; if (destello > 0) destello -= dt; }
    if (fase === 'juego') {
      // mientras se aprende, el paseo espera a la primera foto en cuanto hay un animal a la vista
      const espera = guia.activa && st.hechas === 0 && st.t > 3;
      acum += dt;
      while (acum >= AJ.DT) { if (!espera) M.paso(st); acum -= AJ.DT; }
      hud();
      if (st.estado === 'fin') { fase = 'final'; visor = null; setTimeout(acaba, 900); }
    }
    pinta();
  }

  // ---------- paseos y carteles ----------
  function muestra(html, ancho) { cartel.innerHTML = html; cartel.classList.toggle('ancho', !!ancho); cartel.hidden = false; cartel.scrollTop = 0; }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; aviso = null; pegada = null; visor = null; fotos = {}; hudAntes = '';
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('sf-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && M.especies(st) > 0;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('sf-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; visor = null; muestra('<h2>Pausa</h2><p>Los animales esperan. No cuentes con que se repita.</p><button type="button" class="sf-boton" data-va="sigue">Seguir</button><button type="button" class="sf-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="sf-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Safari?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { puntos: M.puntos(st), especies: M.especies(st), fotos: st.hechas, seg: Math.max(3, Math.round(st.t)) };
    if (p.puntos < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = M.puntos(st), e = M.especies(st);
    guia.quita(); K.callaGlobo(marco); SON.fin();
    const album = '<div class="sf-album">' + M.LISTA.map(sp => { const f = st.album[sp]; return `<figure class="sf-foto">${f ? `<img src="${fotos[sp]}" alt="">` : '<span class="sf-sin">?</span>'}<figcaption><b>${M.ESPECIES[sp].nombre}</b>${f ? f.nota + ' pts' + (f.posa ? ' ★' : '') : 'sin foto'}</figcaption></figure>`; }).join('') + '</div>';
    const frase = K.uno(n >= PRUEBA ? ['Una revista quiere tus fotos. Otra quiere las de mis orejas.', 'He posado de maravilla. Ah, ¿no iban de mí?'] : e < 5 ? ['Muchas fotos de hierba. Es una hierba muy fotogénica.'] : ['Para el álbum de casa van que chutan.', 'La jirafa dice que ese no es su lado bueno.']);
    const cab = `<p class="sf-sobre">Fin del paseo</p><h2><span data-cuenta>${n}</span> puntos</h2>${K.escena('sudafrica', n >= PRUEBA ? 'feliz' : 'normal', frase)}${album}`;
    const botones = '<button type="button" class="sf-boton" data-va="otra">Otro paseo</button><button type="button" class="sf-otro" data-va="sal">Salir</button>';
    muestra(cab + botones, true); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (n < 1) return;
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Este paseo no cuenta: al guarda no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras el safari.'}</p>` + botones, true);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto del safari, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} puntos.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="sf-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba del maestro, <b>superada</b>.</p>`).join('');
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + botones, true);
    if (fiesta) { K.confeti(marco, 50); SON.reto(); }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') pausa(false);
    else if (va === 'sal') sal();
    else if (va === 'otra') { if (fase === 'pausa' && empezada()) envia(1); nueva(); }
  });

  // ---------- el visor: va un poco por encima del dedo, para no taparlo; al soltar, dispara ----------
  const punto = e => { const r = lienzo.getBoundingClientRect(), k = W / r.width, sube = e.pointerType === 'mouse' ? 0 : 66; return { x: Math.max(0, Math.min(W, (e.clientX - r.left) * k)), y: Math.max(0, Math.min(H, (e.clientY - r.top) * k - sube)) }; };
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.sf-cartel') || fase !== 'juego') return;
    e.preventDefault(); audio(); visor = { ...punto(e), id: e.pointerId };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => { if (visor && e.pointerId === visor.id) visor = { ...punto(e), id: visor.id }; });
  marco.addEventListener('pointerup', e => { if (!visor || e.pointerId !== visor.id) return; const p = punto(e); visor = null; dispara(p.x, p.y); });
  marco.addEventListener('pointercancel', () => visor = null);
  marco.addEventListener('contextmenu', e => e.preventDefault());
  function lente(n) { objetivo = n; $('sf-ancho').classList.toggle('puesto', !n); $('sf-cerca').classList.toggle('puesto', !!n); nota(n ? 700 : 500, .05, 'sine', .05); }
  $('sf-ancho').addEventListener('click', () => { audio(); lente(0); });
  $('sf-cerca').addEventListener('click', () => { audio(); lente(1); });
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (e.key === 'z') lente(1 - objetivo); else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  $('sf-salir').addEventListener('click', sal);
  $('sf-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('sf-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('sf-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('sf-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Safari = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    estado: () => (st ? { fase, puntos: M.puntos(st), especies: M.especies(st), carrete: st.carrete, viva: st.estado === 'jugando' } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
