// «Rally a lo loco»: la pantalla (las reglas, en rally-motor.js): dibujo, mandos, sonido y bocadillos. Queda `window.Rally`.
(function () {
  const raiz = document.getElementById('ry'); if (!raiz) return;
  const M = window.RallyMotor, AJ = M.AJ, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('ry-pantalla'), lienzo = $('ry-canvas'), cartel = $('ry-cartel'), dice = $('ry-dice'), c = lienzo.getContext('2d');
  const D = JSON.parse($('ry-datos').textContent);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const caras = {};
  for (const [k, u] of Object.entries(D.caras || {})) if (u) { const i = new Image(); i.src = u; caras[k] = i; }
  const yoSoy = M.PILOTOS[D.yo] ? D.yo : 'javi';
  let camara = localStorage.getItem('ry-camara') === 'fija' ? 'fija' : 'gira';
  const pintaCamara = () => { for (const b of $('ry-camara').querySelectorAll('[data-c]')) b.classList.toggle('puesta', b.dataset.c === camara); };
  $('ry-camara').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; camara = b.dataset.c; localStorage.setItem('ry-camara', camara); pintaCamara(); });
  pintaCamara();

  // ---------- lo que dicen: [al adelantarte, al comerse un pedo] ----------
  const FRASES = {
    javi: ['Paso, que llevo prisa.', 'He olido cosas peores. No muchas.'], raquel: ['Adelante se va por aquí.', 'Esto va al grupo de casa.'],
    naia: ['Perdona, estaba en la parra. Y aun así te paso.', 'Puaj. Se me ha desafinado la guitarra.'], marcos: ['¡Canasta! Digo, adelantamiento.', 'Eso es falta personal.'],
    elsa: ['¡Como un gamo!', 'No respiro, no respiro, no respiro.'], miranda: ['¿Te he saludado? Es que iba rápida.', '¡Esto se lo cuento a todo el mundo!'],
    aroa: ['Te adelanto bailando.', '¡Puaj! Esto no entra en mi baile.'], jefe: ['Guau.', 'Ese es de los míos.'],
  };

  // ---------- sonido ----------
  let AC = null, mudo = localStorage.getItem('ry-mudo') === '1', motor = null;
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'square', vol = .06, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  function ronroneo(v) {
    if (!AC) return;
    if (!motor) { const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; o.connect(f).connect(g).connect(AC.destination); g.gain.value = 0; o.start(); motor = { o, g }; }
    motor.o.frequency.setTargetAtTime(48 + v * .42, AC.currentTime, .05); motor.g.gain.setTargetAtTime(mudo || fase !== 'juego' ? 0 : .045, AC.currentTime, .08);
  }
  const SON = {
    croqueta: () => nota(520, .1, 'square', .05, 0, 180), pum: () => nota(150, .25, 'sawtooth', .1, 0, 50), caca: () => nota(220, .12, 'sine', .08, 0, 90),
    plof: () => { nota(120, .3, 'sawtooth', .1, 0, 40); nota(500, .2, 'sine', .05, .05, 120); }, pedo: () => { nota(95, .55, 'sawtooth', .14, 0, 55); nota(70, .3, 'square', .07, .18, 45); },
    moneda: () => { nota(990, .08, 'sine', .08); nota(1320, .15, 'sine', .08, .07); }, caja: () => [523, 659, 784].forEach((f, i) => nota(f, .12, 'triangle', .1, i * .06)),
    pared: () => nota(90, .12, 'square', .07), choque: () => nota(180, .08, 'square', .05), luz: () => nota(440, .18, 'square', .07), ya: () => nota(880, .4, 'square', .08),
    vuelta: () => { nota(660, .12, 'triangle', .1); nota(880, .2, 'triangle', .1, .1); }, gana: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, .25, 'triangle', .12, i * .12)), pierde: () => [392, 330, 262].forEach((f, i) => nota(f, .3, 'triangle', .1, i * .18)),
  };

  // ---------- estado ----------
  let st = null, fase = 'fuera', raf = 0, antes = 0, acum = 0, reloj = 0, camA = 0, camX = 0, camY = 0, escala = 1, decorado = [], chispas = [], tiembla = 0, puestoAntes = 4, habla = 0, luz = 4, carrera = 0;
  const mando = { giro: 0, freno: false, croqueta: false, caca: false, pedo: false };
  const K = window.Mimo;
  const guia = K.guia(pantalla, 'ry-guia', [['gira', 'Pulgar izquierdo de lado para girar. Acelera solo.'], ['tira', 'La croqueta, al de delante. La caca, para el de detrás.', 6000]], 'italia');

  function medidas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = pantalla.clientWidth, h = pantalla.clientHeight;
    lienzo.width = w * dpr; lienzo.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); escala = w / (camara === 'gira' ? 360 : 440);
  }
  /** Tejados, pinos y fuentes a los lados, donde no estorben (siempre los mismos). */
  function decora() {
    let z = 7; const r = () => (z = (z * 48271) % 2147483647) / 2147483647, lejos = (x, y, d) => st.L.every(p => Math.hypot(p.x - x, p.y - y) > d);
    decorado = [];
    for (let x = -100; x < 2000; x += 74) for (let y = -100; y < 1750; y += 74) {
      const px = x + r() * 24, py = y + r() * 24, q = r(), t = 24 + r() * 20;
      if (!lejos(px, py, AJ.PARED + t * .75)) continue;
      if (Math.hypot(px - 780, py - 760) < 210) continue;   // la plaza del Coliseo
      decorado.push({ x: px, y: py, t, tipo: q < .62 ? 'casa' : q < .86 ? 'pino' : q < .9 ? 'fuente' : 'plaza', col: ['#c8603c', '#d98a4a', '#b9503a', '#e0a860', '#a86a48'][Math.floor(r() * 5)], g: r() * .3 - .15 });
    }
  }
  function empieza() {
    st = M.crear({ semilla: 11 + carrera++ * 7 + (Date.now() % 1000), yo: yoSoy });
    decora(); chispas = []; tiembla = 0; acum = 0; puestoAntes = 4; luz = 4; cartel.hidden = true; dice.hidden = true;
    const yo = st.coches[3], p = st.L[yo.k]; camA = camara === 'gira' ? p.a : -Math.PI / 2; camX = yo.x; camY = yo.y; fase = 'juego'; antes = performance.now();
    medidas(); guia.empieza();
  }
  function abre() { audio(); pantalla.hidden = false; document.documentElement.classList.add('ry-jugando'); empieza(); cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro); }
  function sal() { fase = 'fuera'; ronroneo(0); cancelAnimationFrame(raf); pantalla.hidden = true; document.documentElement.classList.remove('ry-jugando'); guia.quita(); }

  function dicen(quien, k) {
    if (reloj < habla) return; habla = reloj + 3.2;
    dice.innerHTML = `${caras[quien] ? `<img src="${caras[quien].src}" alt="">` : '<span aria-hidden="true">🐶</span>'}<span><b>${esc(M.PILOTOS[quien].nombre)}:</b> ${esc(FRASES[quien][k])}</span>`; dice.hidden = false;
  }
  const chispa = (x, y, col, n, v = 130, r = 4) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (.3 + Math.random()); chispas.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, vida: .35 + Math.random() * .35, col, r: r * (.5 + Math.random()) }); } };
  function sucesos() {
    const yo = st.coches[3];
    for (const e of st.ev) {
      const o = e.i != null ? st.coches[e.i] : null;
      if (e.k === 'ya') SON.ya();
      else if (e.k === 'croqueta') { if (o.mio) { SON.croqueta(); guia.paso('tira'); } }
      else if (e.k === 'caca') { if (o.mio) SON.caca(); }
      else if (e.k === 'pedo') { SON.pedo(); chispa(o.x, o.y, '#8fc93a', 14, 70, 9); }
      else if (e.k === 'pum') { SON.pum(); chispa(e.x, e.y, '#e0a44a', 16); if (o.mio) { tiembla = .35; navigator.vibrate?.(60); } }
      else if (e.k === 'plof') { SON.plof(); chispa(e.x, e.y, '#7a4a22', 18); if (o.mio) { tiembla = .4; navigator.vibrate?.([40, 40, 80]); } }
      else if (e.k === 'olor') { if (!o.mio && e.de === 3) dicen(o.quien, 1); else if (o.mio) navigator.vibrate?.(40); }
      else if (e.k === 'pared') { if (o.mio) { SON.pared(); chispa(o.x, o.y, '#fff3c0', 6, 90, 3); tiembla = .15; } }
      else if (e.k === 'choque') { if (e.i === 3 || e.j === 3) SON.choque(); }
      else if (e.k === 'moneda') { SON.moneda(); chispa(e.x, e.y, '#ffd23f', 10); }
      else if (e.k === 'caja') { SON.caja(); chispa(e.x, e.y, '#7fd4f5', 14); }
      else if (e.k === 'taller') { chispa(o.x, o.y, '#ff9a3c', 26, 180, 6); if (o.mio) { tiembla = .6; navigator.vibrate?.(250); SON.pum(); } }
      else if (e.k === 'vuelta' && o.mio && e.n < st.vueltas) SON.vuelta();
    }
    const puesto = M.puesto(st);
    if (puesto > puestoAntes && st.t > 3 && !yo.llegado) { const q = st.coches[st.orden[puesto - 2]]; if (!q.mio) dicen(q.quien, 0); }
    puestoAntes = puesto;
  }

  // ---------- dibujo ----------
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  function camino() { c.beginPath(); st.L.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); }
  function coliseo() {
    c.save(); c.translate(780, 760); c.rotate(-.3);
    for (const [rx, ry, col] of [[175, 140, '#8a6a46'], [165, 130, '#d9b98a'], [135, 104, '#b8956a'], [108, 80, '#cfae7e'], [70, 48, '#e8d2a0']]) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; bola(Math.cos(a) * 150, Math.sin(a) * 117, 7, '#5a4028'); }
    c.restore();
  }
  function coche(o) {
    const P = M.PILOTOS[o.quien], col = o.mio ? '#f2c230' : P.color;
    c.save(); c.translate(o.x, o.y);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(3, 5, 19, 14, o.a, 0, TAU); c.fill();
    c.rotate(o.a);
    for (const [x, y] of [[-12, -13], [-12, 9], [7, -13], [7, 9]]) caja(x, y, 9, 4.5, 2, '#111');
    caja(-18, -11, 36, 22, 9, col); c.strokeStyle = o.quien === 'jefe' ? '#d9342b' : 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke();
    caja(6, -8, 6, 16, 3, '#bfe4f4'); bola(16, -6, 2.4, '#fff8c0'); bola(16, 6, 2.4, '#fff8c0'); caja(-19, -9, 3, 5, 1, '#d9342b'); caja(-19, 4, 3, 5, 1, '#d9342b');
    if (o.mio) { caja(-15, -7, 9, 14, 2, '#8a5a2a'); c.fillStyle = '#5a3a18'; c.fillRect(-12, -7, 2, 14); }   // la maleta de Beppe
    if (o.quien === 'jefe') { c.save(); c.translate(-22, 0); c.rotate(Math.PI / 2); caja(-14, -4, 28, 8, 2, '#fff'); c.fillStyle = '#111'; c.font = '900 7px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('BRISKA', 0, 2.6); c.restore(); }
    c.restore();
    // la cara al volante, siempre derecha en pantalla
    c.save(); c.translate(o.x - Math.cos(o.a) * 1, o.y - Math.sin(o.a) * 1); c.rotate(camA + Math.PI / 2);
    const img = caras[o.quien];
    if (img?.complete && img.naturalWidth) { c.save(); c.beginPath(); c.arc(0, 0, 9.5, 0, TAU); c.clip(); c.drawImage(img, -9.5, -9.5, 19, 19); c.restore(); }
    else { bola(0, 0, 9, o.quien === 'jefe' ? '#26222a' : '#fde0c0'); bola(-3, -1, 1.5, o.quien === 'jefe' ? '#fff' : '#222'); bola(3, -1, 1.5, o.quien === 'jefe' ? '#fff' : '#222'); }
    c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.stroke();
    if (o.lento > 0) bola(0, 0, 17, 'rgba(120,190,40,.45)');
    c.restore();
    if (o.vida < 45 && !o.taller) for (let i = 0; i < 2; i++) { const u = (reloj * 1.6 + i * .5) % 1; bola(o.x - Math.cos(o.a) * (16 + u * 24), o.y - Math.sin(o.a) * (16 + u * 24), 4 + u * 8, `rgba(60,60,60,${.5 * (1 - u)})`); }
  }
  function pinta() {
    const w = pantalla.clientWidth, h = pantalla.clientHeight, yo = st.coches[3];
    c.fillStyle = '#8f8676'; c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2 + (tiembla > 0 ? (Math.random() - .5) * tiembla * 18 : 0), h * (camara === 'gira' ? .6 : .46) + (tiembla > 0 ? (Math.random() - .5) * tiembla * 18 : 0));
    c.scale(escala, escala); c.rotate(-Math.PI / 2 - camA); c.translate(-camX, -camY);
    const vista = Math.hypot(w, h) / escala;
    const cerca = (x, y) => Math.abs(x - camX) < vista && Math.abs(y - camY) < vista;
    // la calle: acera con bordillo, adoquín y línea
    c.lineJoin = 'round'; c.lineCap = 'round';
    camino(); c.strokeStyle = '#e9e0cc'; c.lineWidth = (AJ.PARED + AJ.R) * 2 + 10; c.stroke();
    camino(); c.strokeStyle = '#c9b998'; c.lineWidth = (AJ.PARED + AJ.R) * 2; c.stroke();
    camino(); c.strokeStyle = '#f4efe2'; c.lineWidth = AJ.ANCHO * 2 + 12; c.stroke();
    camino(); c.setLineDash([18, 18]); c.strokeStyle = '#c8452c'; c.stroke(); c.setLineDash([]);
    camino(); c.strokeStyle = '#55545a'; c.lineWidth = AJ.ANCHO * 2; c.stroke();
    camino(); c.setLineDash([16, 22]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
    const s = st.L[0]; c.save(); c.translate(s.x, s.y); c.rotate(s.a);
    for (let i = 0; i < 2; i++) for (let j = -AJ.ANCHO; j < AJ.ANCHO; j += 12) { c.fillStyle = ((j + AJ.ANCHO) / 12 + i) % 2 ? '#fff' : '#111'; c.fillRect(i * 10 - 10, j, 10, 12); }
    c.restore();
    if (cerca(780, 760)) coliseo();
    for (const d of decorado) {
      if (!cerca(d.x, d.y)) continue;
      c.save(); c.translate(d.x, d.y); c.rotate(d.g);
      if (d.tipo === 'casa') { caja(-d.t + 5, -d.t + 7, d.t * 2, d.t * 2, 4, 'rgba(0,0,0,.25)'); caja(-d.t, -d.t, d.t * 2, d.t * 2, 4, d.col); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-d.t, -d.t, d.t * 2, d.t); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-d.t, -1.5, d.t * 2, 3); caja(d.t * .25, -d.t * .6, 8, 8, 1, '#6a3a28'); }
      else if (d.tipo === 'pino') { bola(4, 6, d.t * .8, 'rgba(0,0,0,.22)'); bola(0, 0, d.t * .8, '#2f6a3c'); bola(-d.t * .25, -d.t * .2, d.t * .45, '#3f8a4c'); }
      else if (d.tipo === 'fuente') { bola(0, 0, d.t * .8, '#e8e0cc'); bola(0, 0, d.t * .6, '#5fb4e8'); bola(0, 0, d.t * .2, '#e8e0cc'); bola(Math.cos(reloj * 3) * d.t * .3, Math.sin(reloj * 3) * d.t * .3, 3, '#fff'); }
      else { caja(-d.t, -d.t, d.t * 2, d.t * 2, d.t, '#bfae8c'); bola(0, 0, 5, '#8a7a5c'); }
      c.restore();
    }
    for (const q of st.cosas) if (q.vuelve <= st.t) {
      const b = Math.sin(reloj * 5 + q.k) * 2;
      if (q.tipo === 'moneda') { bola(q.x, q.y + b, 9, '#ffd23f'); bola(q.x, q.y + b, 5.5, '#e0a800'); }
      else { c.save(); c.translate(q.x, q.y + b); c.rotate(reloj * 1.5); caja(-10, -10, 20, 20, 4, '#3fa9dd'); c.fillStyle = '#fff'; c.fillRect(-2, -10, 4, 20); c.fillRect(-10, -2, 20, 4); c.restore(); }
    }
    for (const m of st.minas) { bola(m.x, m.y + 2, 8, '#5a3416'); bola(m.x, m.y - 3, 5.5, '#6e421e'); bola(m.x + 1, m.y - 8, 3, '#80502a'); bola(m.x - 2, m.y - 3, 1.4, '#fff'); bola(m.x + 3, m.y - 3, 1.4, '#fff'); }
    for (const t of st.tiros) { bola(t.x, t.y, 6.5, '#c9852e'); bola(t.x - 1.5, t.y - 1.5, 2.5, '#f0c36a'); }
    for (const o of st.coches) if (!o.taller) coche(o); else { bola(o.x, o.y, 16, 'rgba(40,40,40,.8)'); c.save(); c.translate(o.x, o.y); c.rotate(camA + Math.PI / 2); c.font = '18px system-ui'; c.textAlign = 'center'; c.fillText('🔧', 0, 6); c.restore(); }
    for (const n of st.nubes) { const a = Math.max(0, 1 - n.t / 3); for (let i = 0; i < 7; i++) { const g = i * .9 + reloj; bola(n.x + Math.cos(g) * n.r * .55, n.y + Math.sin(g * 1.3) * n.r * .55, n.r * .5, `rgba(130,180,50,${.28 * a})`); } }
    for (const p of chispas) { c.globalAlpha = Math.max(0, 1 - p.t / p.vida); bola(p.x, p.y, p.r, p.col); } c.globalAlpha = 1;
    c.restore();
    if (st.estado === 'salida' || st.t < .9) {
      const n = Math.ceil(-st.t); c.textAlign = 'center'; c.font = '900 72px Nunito, system-ui, sans-serif'; c.lineWidth = 10; c.strokeStyle = '#1a1a1a'; c.fillStyle = n > 0 ? '#ffd23f' : '#5fd068';
      const txt = n > 0 ? String(n) : '¡Ya!'; c.strokeText(txt, w / 2, h * .34); c.fillText(txt, w / 2, h * .34);
    }
  }
  function hud() {
    const yo = st.coches[3];
    $('ry-puesto').textContent = M.puesto(st) + 'º'; $('ry-vuelta').textContent = `${Math.max(1, Math.min(st.vueltas, yo.vuelta + 1))}/${st.vueltas}`; $('ry-dinero').textContent = yo.dinero;
    const v = $('ry-vida'); v.style.width = yo.vida + '%'; v.style.background = yo.vida > 55 ? '#5fd068' : yo.vida > 25 ? '#ffb23c' : '#ff5a48';
    $('ry-n-croq').textContent = yo.croquetas; $('ry-n-caca').textContent = yo.cacas; const carga = yo.pedo / AJ.PEDO; $('ry-n-pedo').textContent = carga >= 1 ? '¡ya!' : Math.round(carga * 100) + '%';
    for (const [m, hay] of [['croqueta', yo.croquetas > 0], ['caca', yo.cacas > 0], ['pedo', carga >= 1]]) pantalla.querySelector(`[data-m="${m}"]`).classList.toggle('vacio', !hay);
  }

  function cuadro(ahora) {
    if (fase === 'fuera') return;
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora; reloj += dt;
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && st.estado !== 'fin') {
        const n = Math.ceil(-st.t); if (st.estado === 'salida' && n > 0 && n < luz) { luz = n; SON.luz(); }
        const giro = teclas.izq || teclas.der ? (teclas.der ? 1 : 0) - (teclas.izq ? 1 : 0) : mando.giro;
        M.paso(st, { ...mando, giro }); mando.caca = mando.pedo = false; sucesos(); acum -= AJ.DT;
        if (Math.abs(giro) > .5 && st.t > .5) guia.paso('gira');
      }
      hud(); if (st.estado === 'fin') acaba();
    }
    const yo = st.coches[3];
    ronroneo(Math.hypot(yo.vx, yo.vy));
    // la cámara: girando con la calle (no con el coche, para que «izquierda» siga siendo izquierda) o fija con el norte arriba
    let meta = -Math.PI / 2;
    if (camara === 'gira') { const a = st.L[(yo.k + 9) % st.N].a, b = st.L[(yo.k + 2) % st.N].a; meta = Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)); }
    camA += Math.atan2(Math.sin(meta - camA), Math.cos(meta - camA)) * Math.min(1, dt * 3.2);
    const ax = camara === 'gira' ? 0 : yo.vx * .45, ay = camara === 'gira' ? 0 : yo.vy * .45;
    camX += (yo.x + ax - camX) * Math.min(1, dt * 9); camY += (yo.y + ay - camY) * Math.min(1, dt * 9);
    for (const p of chispas) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; } chispas = chispas.filter(p => p.t < p.vida);
    tiembla = Math.max(0, tiembla - dt); if (reloj > habla) dice.hidden = true;
    pinta();
  }
  function acaba() {
    fase = 'final'; ronroneo(0); guia.quita(); dice.hidden = true;
    const yo = st.coches[3], puesto = M.puesto(st), premio = M.PREMIOS[puesto - 1];
    const frase = ['Briska exige champán. Se conforma con agua del cuenco.', 'Segunda. Briska dice que ha sido por el tráfico.', 'Tercera. Hay foto, pero sale de espaldas.', 'Última. El coche de Beppe pide jubilación.'][puesto - 1];
    cartel.innerHTML = `<p><b>${esc(st.c.nombre)}</b></p><h2>${puesto === 1 ? '¡Has ganado!' : puesto + 'º puesto'}</h2><p><i>${frase}</i></p>
      <ol>${st.orden.map((i, n) => { const o = st.coches[i]; return `<li class="${o.mio ? 'yo' : ''}">${n + 1}º ${caras[o.quien] ? `<img src="${caras[o.quien].src}" alt="">` : ''}<span>${esc(M.PILOTOS[o.quien].nombre)}${o.mio ? ' (tú)' : ''}</span></li>`; }).join('')}</ol>
      <p>Premio ${premio} € + ${yo.dinero} € recogidos</p><button type="button" class="ry-boton" data-va="otra">Otra carrera</button><button type="button" class="ry-otro" data-va="sal">Salir</button>`;
    setTimeout(() => { if (fase === 'final') cartel.hidden = false; }, 700); SON[puesto === 1 ? 'gana' : 'pierde']();
    if (puesto === 1) K.confeti(pantalla, 60, ['#2f8a4a', '#fff', '#c8452c', '#ffd23f']);
  }
  cartel.addEventListener('click', e => { const va = e.target.closest('[data-va]')?.dataset.va; if (va === 'otra') { audio(); empieza(); } else if (va === 'sal') sal(); });

  // ---------- mandos: volante analógico a la izquierda, botones a la derecha (cada dedo, lo suyo) ----------
  const volante = $('ry-volante'), pomo = $('ry-pomo'); let dedo = null;
  const gira = x => { mando.giro = Math.max(-1, Math.min(1, (x - dedo.x) / 46)); pomo.style.transform = `translateX(${mando.giro * 60}px)`; };
  volante.addEventListener('pointerdown', e => { e.preventDefault(); audio(); const r = $('ry-volante').querySelector('.ry-riel').getBoundingClientRect(); dedo = { id: e.pointerId, x: r.left + r.width / 2 }; try { volante.setPointerCapture(e.pointerId); } catch { } gira(e.clientX); });
  volante.addEventListener('pointermove', e => { if (dedo?.id === e.pointerId) gira(e.clientX); });
  const suelta = e => { if (dedo?.id !== e.pointerId) return; dedo = null; mando.giro = 0; pomo.style.transform = ''; };
  volante.addEventListener('pointerup', suelta); volante.addEventListener('pointercancel', suelta);
  for (const b of pantalla.querySelectorAll('[data-m]')) {
    const m = b.dataset.m;
    b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); try { b.setPointerCapture(e.pointerId); } catch { } mando[m] = true; b.classList.add('pulsado'); });
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { if (m === 'freno' || m === 'croqueta') mando[m] = false; b.classList.remove('pulsado'); });
  }
  pantalla.addEventListener('contextmenu', e => e.preventDefault());
  const teclas = { izq: false, der: false };
  const TECLAS = { ArrowDown: 'freno', ' ': 'croqueta', z: 'caca', x: 'pedo' };
  addEventListener('keydown', e => { if (fase !== 'juego') return; if (e.key === 'ArrowLeft') teclas.izq = true; else if (e.key === 'ArrowRight') teclas.der = true; else if (TECLAS[e.key]) mando[TECLAS[e.key]] = true; else return; e.preventDefault(); });
  addEventListener('keyup', e => { if (e.key === 'ArrowLeft') teclas.izq = false; else if (e.key === 'ArrowRight') teclas.der = false; else if (TECLAS[e.key]) mando[TECLAS[e.key]] = false; });
  $('ry-jugar').addEventListener('click', abre);
  $('ry-salir').addEventListener('click', sal);
  const bMudo = $('ry-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; localStorage.setItem('ry-mudo', mudo ? '1' : '0'); bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'juego') { fase = 'pausa'; ronroneo(0); cartel.innerHTML = '<h2>Pausa</h2><p>Los demás también paran. Por una vez.</p><button type="button" class="ry-boton" id="ry-sigue">Seguir</button>'; cartel.hidden = false; $('ry-sigue').onclick = () => { cartel.hidden = true; fase = 'juego'; antes = performance.now(); acum = 0; }; } });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  window.Rally = { empezar: abre, partida: () => st, estado: () => st && { fase, t: st.t, puesto: M.puesto(st), vuelta: st.coches[3].vuelta, giro: mando.giro } };
})();
