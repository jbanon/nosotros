// «Las Olimpiadas de Briska»: el juego en el navegador (las reglas, en olimpiadas-motor.js): dibujo, botones, sonido, carteles
// y el aviso al servidor. Para el duelo queda `window.Olimpiadas`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('ol'); if (!raiz) return;
  const M = window.OlimpiadasMotor, AJ = M.AJ, W = 360, H = 460, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('ol-pantalla'), marco = $('ol-marco'), lienzo = $('ol-canvas'), cartel = $('ol-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 2000, PENDIENTE = 'ol-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const patas = [...pantalla.querySelectorAll('[data-pata]')], bAccion = $('ol-accion');

  const K = window.Mimo;
  const GUIAS = {
    carrera: K.guia(marco, 'ol-guia1', [['uno', 'Toca una pata y luego la otra.'], ['ritmo', 'Al compás del latido. Sin prisas locas.', 3500]], 'grecia'),
    salto: K.guia(marco, 'ol-guia2', [['corre', 'Corre con las patas.'], ['carga', 'Antes de la raya: mantén «Salta» y suelta.']], 'grecia'),
    disco: K.guia(marco, 'ol-guia3', [['gira', 'Toca «Girar».'], ['lanza', 'Suelta cuando la flecha mire al campo verde.']], 'grecia'),
  };
  const comenta = (frases, animo) => K.globo(marco, 'grecia', K.uno(frases), 2000, animo);
  const quitaGuias = () => Object.values(GUIAS).forEach(g => g.quita());

  // ---------- sonido: una lira de juguete ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('ol-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .1, i * .09));
  const SON = { paso: q => nota(220 + 330 * q, .06, 'triangle', .07), tropiezo: () => nota(90, .2, 'sawtooth', .09), ya: () => nota(880, .18, 'square', .06), salta: () => arpegio([440, 660, 880]),
    carga: () => nota(330, .3, 'sine', .06), marca: () => arpegio([523, 659, 784]), nulo: () => arpegio([294, 220]), oro: () => arpegio([523, 659, 784, 1047, 784, 1047]), latido: () => nota(150, .04, 'sine', .05) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | cartel | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, aviso = null, chispas = [], latido = 0, espera = 0;
  let toque = null, apretado = false, soltado = false, zancadas = 0;

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const texto = (t, x, y, tam, col = '#fff', borde = '#16304f') => { c.font = `800 ${tam}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = tam / 4; c.strokeStyle = borde; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  /** Briska de perfil, con su corona de olivo. `z`: fase de la zancada. */
  function briska(x, y, z, k = 1) {
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round';
    c.strokeStyle = '#17151a'; c.lineWidth = 6;
    for (const [px, d] of [[-13, 0], [-7, Math.PI], [9, Math.PI / 2], [15, -Math.PI / 2]]) { c.beginPath(); c.moveTo(px, -10); c.lineTo(px + Math.sin(z + d) * 10, 4 - Math.max(0, Math.cos(z + d)) * 5); c.stroke(); }
    c.lineWidth = 5; c.beginPath(); c.moveTo(-18, -18); c.quadraticCurveTo(-30, -26 + Math.sin(z) * 4, -28, -36); c.stroke();
    elipse(0, -16, 21, 12, '#2b272e'); bola(20, -28, 11, '#2b272e'); elipse(31, -25, 8, 6, '#3a353e'); bola(37, -26, 3, '#0b0a0d');
    elipse(14, -26 + Math.sin(z * 2) * 1.5, 5, 10, '#17151a', .35); bola(23, -31, 2.6, '#fff'); bola(24, -31, 1.4, '#3a200c');
    c.fillStyle = '#e86a7a'; c.beginPath(); c.ellipse(32, -19, 3, 4.5, -.3, 0, TAU); c.fill();
    for (let i = 0; i < 4; i++) elipse(13 + i * 5, -40 + Math.abs(i - 1.5) * 2, 4.5, 2.2, '#7bab42', -.6 + i * .4);
    c.restore();
  }
  function rival(tipo, x, y, z) {
    c.save(); c.translate(x, y); c.lineCap = 'round';
    const anda = (col, xs, amp, alto) => { c.strokeStyle = col; c.lineWidth = 5; xs.forEach((px, i) => { c.beginPath(); c.moveTo(px, -alto); c.lineTo(px + Math.sin(z + i * 1.7) * amp, 3); c.stroke(); }); };
    if (tipo === 'cabra') { anda('#8a7a66', [-12, -5, 8, 14], 8, 12); elipse(0, -18, 18, 11, '#efe6d6'); bola(18, -30, 9, '#efe6d6'); elipse(27, -27, 6, 4.5, '#d9ccb6'); bola(21, -32, 1.8, '#222'); c.strokeStyle = '#8a6a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(16, -38); c.quadraticCurveTo(10, -48, 4, -42); c.stroke(); c.beginPath(); c.moveTo(27, -22); c.lineTo(25, -14); c.stroke(); }
    else if (tipo === 'gata') { anda('#c9822e', [-10, -4, 7, 12], 8, 9); elipse(0, -13, 16, 8, '#e59a3c'); bola(16, -22, 8.5, '#e59a3c'); c.fillStyle = '#e59a3c'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(16 + s * 7, -26); c.lineTo(16 + s * 6, -36); c.lineTo(16 + s, -29); c.fill(); } bola(19, -23, 1.6, '#1d3a1d'); c.strokeStyle = '#e59a3c'; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -15); c.quadraticCurveTo(-26, -22, -22, -34); c.stroke(); }
    else { anda('#6f8f4a', [-10, 10], 4, 6); c.fillStyle = '#7a5a2a'; c.beginPath(); c.arc(0, -7, 17, Math.PI, 0); c.fill(); c.strokeStyle = '#4a3416'; c.lineWidth = 2; for (const q of [-8, 0, 8]) { c.beginPath(); c.moveTo(q, -7); c.lineTo(q * .6, -22); c.stroke(); } bola(20, -12, 7, '#8fae5e'); bola(23, -14, 1.5, '#222'); c.fillStyle = '#fff'; c.fillRect(-6, -18, 12, 9); c.fillStyle = '#222'; c.font = '800 8px sans-serif'; c.textAlign = 'center'; c.fillText('Z', 0, -11); }
    c.restore();
  }
  function paisaje(x) {
    const g = c.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, '#5aa9e6'); g.addColorStop(1, '#cfeaff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    bola(300, 56, 26, '#ffe27a');
    c.fillStyle = '#2b6cb8'; c.fillRect(0, 140, W, 40);
    // el templo, al fondo
    const tx = 180 - (x * .06 % 700);
    for (const bx of [tx, tx + 700]) { c.fillStyle = '#f4efe2'; c.fillRect(bx - 80, 168, 160, 8); c.beginPath(); c.moveTo(bx - 80, 112); c.lineTo(bx, 86); c.lineTo(bx + 80, 112); c.fill(); c.fillRect(bx - 76, 112, 152, 10); for (let i = 0; i < 6; i++) c.fillRect(bx - 68 + i * 26, 122, 10, 46); }
    for (let v = -((x * .25) % 170); v < W + 40; v += 170) { c.fillStyle = '#6a4a2e'; c.fillRect(v + 26, 178, 5, 22); elipse(v + 28, 174, 24, 16, '#7d9c4a'); elipse(v + 16, 180, 14, 10, '#8fae5a'); }
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 196, W, H - 196);
  }
  const ESC = 26;
  function pista(cam, calles) {
    for (let i = 0; i < calles; i++) { const y = 212 + i * 62; c.fillStyle = i % 2 ? '#c9754a' : '#d17f52'; c.fillRect(0, y, W, 60); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, y + 59, W, 2); }
    for (let m = 0; m <= 70; m += 5) { const x = 90 + (m - cam) * ESC; if (x < -20 || x > W + 20) continue; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x, 212, 2, calles * 62); texto(String(m), x, 204, 11); }
  }
  function carrera() {
    paisaje(st.x * ESC); pista(st.x, 4);
    const meta = 90 + (AJ.CARRERA - st.x) * ESC; for (let i = 0; i < 31; i++) { c.fillStyle = i % 2 ? '#222' : '#fff'; c.fillRect(meta, 212 + i * 8, 8, 8); c.fillStyle = i % 2 ? '#fff' : '#222'; c.fillRect(meta + 8, 212 + i * 8, 8, 8); }
    st.rivales.carrera.forEach((t, i) => { const m = Math.min(AJ.CARRERA + 2, AJ.CARRERA * st.reloj / t), y = 262 + i * 62, x = 90 + (m - st.x) * ESC;
      if (x > -30 && x < W + 30) rival(M.RIVALES[i][0], x, y, st.estado === 'listo' ? 0 : reloj * (i === 2 ? 6 : 14)); else texto((x < 0 ? '‹ ' : '› ') + Math.abs(Math.round(m - st.x)) + ' m', x < 0 ? 34 : W - 34, y - 14, 13); });
    briska(90, 262 + 3 * 62, zancadas, 1.05);
    texto(st.reloj.toFixed(2) + ' s', W / 2, 30, 26);
  }
  function salto() {
    const vuela = st.vuelo, q = vuela ? Math.min(1, vuela.t / vuela.dura) : 0, m = vuela ? vuela.x0 + vuela.alcance * q : st.x, alto = vuela ? Math.sin(q * Math.PI) * Math.max(14, vuela.alto * ESC) : 0;
    paisaje(m * ESC); const cam = m;
    c.fillStyle = '#d17f52'; c.fillRect(0, 300, W, 70);
    const raya = 90 + (AJ.PASILLO - cam) * ESC; c.fillStyle = '#e8c887'; c.fillRect(Math.max(0, raya), 300, W, 70); c.fillStyle = '#fff'; c.fillRect(raya - 8, 300, 8, 70);
    for (let d = 1; d <= 9; d++) { const x = raya + d * ESC; if (x > -10 && x < W + 10) { c.fillStyle = 'rgba(90,60,20,.3)'; c.fillRect(x, 300, 1.5, 70); texto(d + ' m', x, 382, 11); } }
    st.rivales.salto.forEach((v, i) => { const x = raya + v * ESC; if (x > 0 && x < W) rival(M.RIVALES[i][0], x, 296, 0); });
    elipse(90, 344, 24 - alto * .1, 6, 'rgba(0,0,0,.2)');
    briska(90, 344 - alto, vuela ? 2 : zancadas, 1.2);
    if (!vuela && st.estado !== 'listo' && AJ.PASILLO - st.x < 12) texto('raya a ' + Math.max(0, AJ.PASILLO - st.x).toFixed(1) + ' m', W / 2, 70, 16, '#ffe27a');
    if (st.manteniendo && !vuela) { c.strokeStyle = '#16304f'; c.lineWidth = 5; c.beginPath(); c.arc(90, 330, 60, -Math.PI / 2, 0); c.stroke(); const a = -st.angulo * Math.PI / 180; c.strokeStyle = '#ffe27a'; c.lineWidth = 6; c.beginPath(); c.moveTo(90, 330); c.lineTo(90 + Math.cos(a) * 68, 330 + Math.sin(a) * 68); c.stroke(); texto(Math.round(st.angulo) + '°', 176, 290, 24, st.angulo > 38 && st.angulo < 52 ? '#b6ff8a' : '#fff'); }
  }
  function disco() {
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, W, H);
    const x = W / 2, y = 360, a = AJ.SECTOR * Math.PI / 180;
    c.fillStyle = '#8fbf6a'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 340, -Math.PI / 2 - a, -Math.PI / 2 + a); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; for (let d = 10; d <= 50; d += 10) { c.beginPath(); c.arc(x, y, d * 6, -Math.PI / 2 - a, -Math.PI / 2 + a); c.stroke(); texto(d + ' m', x, y - d * 6, 11); }
    st.rivales.disco.forEach((v, i) => rival(M.RIVALES[i][0], x + (i - 1) * 62, y - v * 6, 0));
    bola(x, y, 44, '#cfc6ae'); c.strokeStyle = '#8a7f64'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 44, 0, TAU); c.stroke();
    const volando = st.estado === 'visto' || st.estado === 'hecha' || st.estado === 'fin';
    c.save(); c.translate(x, y + 14); c.scale(st.estado === 'va' && Math.cos(st.fase) < 0 ? -1 : 1, 1); briska(0, 0, st.estado === 'va' ? reloj * st.giro : 0, 1.1); c.restore();
    if (st.estado === 'va') { const f = st.fase - Math.PI / 2, dentro = Math.abs(st.fase) < a; c.strokeStyle = dentro ? '#2f7d2f' : '#b3362a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + Math.cos(f) * 48, y + Math.sin(f) * 48); c.lineTo(x + Math.cos(f) * 84, y + Math.sin(f) * 84); c.stroke(); elipse(x + Math.cos(f) * 92, y + Math.sin(f) * 92, 11, 11, '#e2a020'); }
    if (volando && st.marca != null) elipse(x, y - st.marca * 6, 11, 7, '#e2a020');
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(30, 430, 300, 12); c.fillStyle = st.carga > .85 ? '#ffb03a' : '#2b6cb8'; c.fillRect(30, 430, 300 * st.carga, 12); texto('fuerza', W / 2, 418, 12);
  }
  function pinta() {
    c.clearRect(0, 0, W, H);
    ({ carrera, salto, disco })[M.nombre(st)]();
    if (M.nombre(st) !== 'disco' && st.estado !== 'visto' && st.estado !== 'hecha' && !st.vuelo) {   // el latido
      const q = 1 - latido / AJ.RITMO; bola(W / 2, 430, 10 + 8 * Math.max(0, 1 - q * 2.5), '#e2a020'); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, 430, 19, 0, TAU); c.stroke(); texto('compás', W / 2, 404, 11);
    }
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; if (g.txt) texto(g.txt, g.x, g.y, 15, g.col); else bola(g.x, g.y, g.r, g.col); }
    c.globalAlpha = 1;
    if (st.estado === 'listo' && !GUIAS[M.nombre(st)].activa) texto(M.nombre(st) === 'disco' ? 'Toca «Girar»' : '¡A tus marcas! Toca una pata', W / 2, 110, 18);
    if (aviso) texto(aviso.txt, W / 2, 110, 28, '#ffe27a');
  }
  const flota = (x, y, txt, col) => chispas.push({ x, y, vx: 0, vy: -36, vida: .6, t: 0, txt, col });
  const polvo = (x, y, n) => { for (let i = 0; i < n; i++) chispas.push({ x, y, vx: (Math.random() - .5) * 130, vy: -Math.random() * 90, r: 2 + Math.random() * 3, vida: .3 + Math.random() * .4, t: 0, col: '#fff3d0' }); };

  // ---------- mandos ----------
  const ETIQUETA = { carrera: 'Carrera', salto: 'Salto', disco: 'Disco' };
  function mandosDe() {
    const p = M.nombre(st);
    patas.forEach(b => b.hidden = p === 'disco');
    bAccion.hidden = p === 'carrera';
    bAccion.textContent = p === 'salto' ? 'Salta' : st.estado === 'va' ? '¡Lanza!' : 'Girar';
    patas.forEach(b => b.classList.toggle('toca', st.pata ? b.dataset.pata !== st.pata : b.dataset.pata === 'i'));
    $('ol-cual').textContent = ETIQUETA[p];
    $('ol-intento').textContent = AJ.INTENTOS[p] > 1 ? `intento ${Math.min(st.intento + (st.estado === 'visto' || st.estado === 'hecha' ? 0 : 1), AJ.INTENTOS[p])} de ${AJ.INTENTOS[p]}` : `prueba ${st.prueba + 1} de 3`;
    $('ol-puntos').textContent = st.puntos;
  }
  function eventos() {
    const g = GUIAS[M.nombre(st)];
    for (const e of st.ev) {
      if (e.k === 'paso') { SON.paso(e.q); zancadas += 1.6; g.paso('uno'); if (M.nombre(st) === 'salto' && ++pasosSalto > 5) g.paso('corre'); polvo(78, M.nombre(st) === 'salto' ? 344 : 448, 2); flota(130, M.nombre(st) === 'salto' ? 300 : 410, e.q > .85 ? '¡Bien!' : e.q > .5 ? 'vale' : '·', e.q > .85 ? '#b6ff8a' : '#fff'); }
      else if (e.k === 'tropiezo') { SON.tropiezo(); navigator.vibrate?.(60); flota(130, 300, '¡Misma pata!', '#ffb0a0'); }
      else if (e.k === 'carga') { SON.carga(); g.paso('carga'); }
      else if (e.k === 'ya') { SON.ya(); if (M.nombre(st) === 'disco') g.paso('gira'); }
      else if (e.k === 'salta') { SON.salta(); polvo(90, 344, 14); navigator.vibrate?.(25); }
      else if (e.k === 'pisa') comenta(['He pisado la raya. La raya se ha puesto en medio.', 'Nulo. Era una raya muy pequeña.'], 'mareo');
      else if (e.k === 'marca' || e.k === 'nulo') {
        if (M.nombre(st) === 'salto' && e.marca === 0) comenta(['Me he quedado antes de la arena. Salta más cerca de la raya.', 'Cero. Coge más carrerilla y apura hasta la raya.'], 'mareo');
        g.paso('lanza'); SON[e.k](); navigator.vibrate?.(e.k === 'nulo' ? 100 : [30, 40, 30]);
        if (M.nombre(st) === 'salto' && e.k === 'marca') polvo(90, 344, 30);
        aviso = { txt: e.k === 'nulo' ? '¡Nulo!' : M.nombre(st) === 'carrera' ? st.marca.toFixed(2) + ' s' : st.marca.toFixed(2) + ' m', t: 1.4 };
        fase = 'cartel'; espera = 1.5; apretado = false;
      }
    }
  }
  let pasosSalto = 0;

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; } chispas = chispas.filter(g => g.t < g.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
      if ((latido -= dt) <= 0) { latido += AJ.RITMO; if (fase === 'juego' && st.estado === 'va' && M.nombre(st) !== 'disco' && !st.vuelo) SON.latido(); }
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        M.paso(st, { pata: toque, mantiene: apretado, suelta: soltado }); acum -= AJ.DT; toque = null; soltado = false; eventos();
      }
      mandosDe();
    } else if (fase === 'cartel' && (espera -= dt) <= 0) marcador();
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function suelta() { toque = null; apretado = false; soltado = false; }
  function empiezaPrueba() { suelta(); zancadas = 0; pasosSalto = 0; chispas = []; aviso = null; acum = 0; fase = 'juego'; cartel.hidden = true; K.callaGlobo(marco); quitaGuias(); GUIAS[M.nombre(st)].empieza(); mandosDe(); }
  function nueva(semilla) { st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); enviada = false; empiezaPrueba(); }
  const metrica = (p, v) => v == null ? 'nulo' : v.toFixed(2) + (p === 'carrera' ? ' s' : ' m');
  const MEDALLA = ['', '🥇', '🥈', '🥉'];
  /** Después de cada intento: la marca y, al acabar la prueba, la clasificación. */
  function marcador() {
    const p = M.nombre(st);
    quitaGuias(); fase = 'marcador';
    if (st.estado === 'visto') return muestra(`<p class="ol-sobre">${ETIQUETA[p]} · intento ${st.intento}</p><h2>${metrica(p, st.marca)}</h2><p>Te queda otro. Cuenta el mejor.</p><button type="button" class="ol-boton" data-va="sigue">Otro intento</button>`);
    const filas = [['Briska (tú)', st.marcas[p], true], ...M.RIVALES.map((r, i) => [r[1], st.rivales[p][i]])].sort((a, b) => a[1] == null ? 1 : b[1] == null ? -1 : M.gana(p, a[1], b[1]) ? -1 : 1);
    const medalla = st.medallas[p];
    const frase = medalla === 1 ? K.uno(['¡ORO! Briska muerde la medalla. Por comprobar. Varias veces.', 'La cabra pide revisar la foto. No hay foto.']) : medalla ? K.uno(['Medalla. Se la cuelga del rabo.', 'No es oro, pero brilla y se puede morder.']) : K.uno(['La tortuga Zenón te explica que en teoría nunca la habrías alcanzado.', 'Briska dice que iba de entrenamiento.']);
    muestra(`<p class="ol-sobre">${ETIQUETA[p]}</p><h2>${medalla ? MEDALLA[medalla] + ' ' : ''}${metrica(p, st.marcas[p])}</h2>${K.escena('grecia', medalla === 1 ? 'feliz' : medalla ? 'normal' : 'mareo', frase)}
      <table>${filas.map((f, i) => `<tr${f[2] ? ' class="yo"' : ''}><td>${i + 1}. ${f[0]}</td><td>${metrica(p, f[1])}</td></tr>`).join('')}</table>
      <button type="button" class="ol-boton" data-va="sigue">${st.prueba < 2 ? 'Siguiente prueba' : 'Ver el medallero'}</button>`);
    if (medalla === 1) { K.confeti(marco, 40, ['#ffd65c', '#7bab42', '#2b6cb8', '#fff']); SON.oro(); }
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('ol-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() {
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('ol-jugando');
    setTimeout(() => location.reload(), 250);
  }
  let antesPausa = null;
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; suelta(); muestra('<h2>Pausa</h2><p>La tortuga aprovecha para avanzar. No, es broma.</p><button type="button" class="ol-boton" data-va="vuelve">Seguir</button><button type="button" class="ol-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="ol-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Olimpiadas?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const n = k => Object.values(st.medallas).filter(v => v === k).length;
    const p = { puntos: st.puntos, oros: n(1), platas: n(2), bronces: n(3), seg: Math.max(1, Math.round(st.t)) };
    if (p.puntos < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    fase = 'final';
    const partida = st, n = st.puntos, medallas = M.PRUEBAS.map(p => MEDALLA[st.medallas[p]] || '·').join(' ');
    const cab = `<p class="ol-sobre">El medallero</p><h2><span data-cuenta>${n}</span> puntos</h2>${K.escena('grecia', n >= PRUEBA ? 'feliz' : 'mareo', K.uno(n >= PRUEBA ? ['Briska pide una estatua. De tamaño natural. Comiendo.', 'Le han puesto una corona de olivo y ya se la ha comido media.'] : ['Lo importante es participar, dice. Y merendar.', 'Volverá en cuatro años. O en cuatro minutos.']))}<p>${medallas}</p>`;
    const botones = '<button type="button" class="ol-boton" data-va="otra">Otra vez</button><button type="button" class="ol-otro" data-va="sal">Salir</button>';
    muestra(cab + '<p>Apuntando…</p>' + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (n < 1) return muestra(cab + botones);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Estos juegos no cuentan: los jueces no se fían.' : 'Sin conexión: se apuntará la próxima vez que abras el estadio.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto de las Olimpiadas, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} puntos.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="ol-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    if (premio) lineas.push('Prueba de la maestra, <b>superada</b>.');
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + botones);
    if (fiesta || premio) { K.confeti(marco, 50); SON.oro(); }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'vuelve') pausa(false);
    else if (va === 'sigue') { M.sigue(st); if (st.estado === 'fin') { cartel.hidden = true; acaba(); } else empiezaPrueba(); }
    else if (va === 'sal') sal();
    else if (va === 'otra') nueva();
  });

  // ---------- botones ----------
  for (const b of patas) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (fase === 'juego') toque = b.dataset.pata; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const aprieta = () => { if (fase !== 'juego') return; if (M.nombre(st) === 'disco') { if (st.estado === 'listo') apretado = true; else soltado = true; } else apretado = true; };
  const levanta = () => { if (st && M.nombre(st) === 'salto' && apretado) { apretado = false; soltado = true; } };
  bAccion.addEventListener('pointerdown', e => { e.preventDefault(); audio(); try { bAccion.setPointerCapture(e.pointerId); } catch { } aprieta(); });
  bAccion.addEventListener('pointerup', levanta); bAccion.addEventListener('pointercancel', levanta);
  bAccion.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) { e.preventDefault(); if (e.repeat) return; audio(); if (e.key === ' ') aprieta(); else if (fase === 'juego') toque = e.key === 'ArrowLeft' ? 'i' : 'd'; }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => { if (e.key === ' ') levanta(); });
  $('ol-salir').addEventListener('click', sal);
  $('ol-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('ol-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('ol-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('ol-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Olimpiadas = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, prueba: M.nombre(st), estado: st.estado, puntos: st.puntos, medallas: st.medallas } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
