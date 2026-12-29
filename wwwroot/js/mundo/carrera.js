// «La carrera de Briska»: el juego en el navegador (las reglas, en carrera-motor.js): dibujo, botones, sonido, carteles y el
// aviso al servidor de cada carrera. Para el duelo queda `window.Carrera`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('cr'); if (!raiz) return;
  const M = window.CarreraMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('cr-pantalla'), marco = $('cr-marco'), lienzo = $('cr-canvas'), cartel = $('cr-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 600, PENDIENTE = 'cr-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const K = window.Mimo;
  const guia = K.guia(marco, 'cr-guia', [['salta', 'Toca «Salta». Si no sueltas, planeo.'], ['rueda', 'Bajo las ramas, «Croqueta».', 6000]], 'kenia');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 8000)) return; charlaT = Date.now(); K.globo(marco, 'kenia', K.uno(frases), 2200, animo); };

  // ---------- sonido: cascabeles ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('cr-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .2, 'triangle', .09, i * .07));
  const SON = { salta: () => { nota(440, .1, 'sine', .07); nota(660, .12, 'sine', .05, .05); }, planea: () => nota(520, .3, 'sine', .03), rueda: () => nota(180, .14, 'triangle', .07), hueso: () => nota(1320, .08, 'triangle', .06), cura: () => arpegio([784, 1047, 1319]),
    golpe: () => nota(90, .35, 'sawtooth', .13), fin: () => arpegio([330, 262, 196, 131]), reto: () => arpegio([784, 784, 784, 659, 784, 988]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, hito = false, aviso = null, chispas = [], siguienteMarca = 500, tiembla = 0;
  const teclas = new Set();
  let salta = false, rueda = false, mantiene = new Set();

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const m = M.metros(st), clave = m + '|' + st.huesos + '|' + st.vidas; if (clave === hudAntes) return; hudAntes = clave;
    $('cr-metros').textContent = m; $('cr-huesos').textContent = st.huesos; $('cr-vidas').textContent = '♥'.repeat(Math.max(0, st.vidas)) + '♡'.repeat(AJ.VIDAS - Math.max(0, st.vidas));
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const raya = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const hueso = (x, y) => { c.save(); c.translate(x, y); c.rotate(-.6); caja(-8, -3, 16, 6, 3, '#fff6e0'); for (const [dx, dy] of [[-8, -3.5], [-8, 3.5], [8, -3.5], [8, 3.5]]) bola(dx, dy, 4, '#fff6e0'); c.restore(); };
  /** Cada obstáculo, con la x de su borde izquierdo y el suelo en AJ.SUELO. */
  const COSA = {
    roca(x, s) { c.fillStyle = '#8a6f5e'; c.beginPath(); c.moveTo(x, s); c.lineTo(x + 5, s - 22); c.lineTo(x + 18, s - 31); c.lineTo(x + 30, s - 19); c.lineTo(x + 34, s); c.fill(); raya('#b39a86', 3, x + 8, s - 20, x + 17, s - 26); },
    termitero(x, s) { c.fillStyle = '#a5542a'; c.beginPath(); c.moveTo(x - 2, s); c.quadraticCurveTo(x + 5, s - 20, x + 9, s - 42); c.quadraticCurveTo(x + 15, s - 68, x + 20, s - 44); c.quadraticCurveTo(x + 24, s - 22, x + 32, s); c.fill(); for (const [dx, dy] of [[11, -20], [18, -36], [20, -10], [13, -47]]) bola(x + dx, s + dy, 2, '#5f2a10'); },
    tronco(x, s) { caja(x, s - 26, 62, 26, 13, '#7a4a28'); bola(x + 49, s - 13, 13, '#d9a86a'); c.strokeStyle = '#7a4a28'; c.lineWidth = 1.5; for (const r of [8, 4]) { c.beginPath(); c.arc(x + 49, s - 13, r, 0, TAU); c.stroke(); } raya('#5a341a', 3, x + 8, s - 18, x + 30, s - 18); },
    rama(x, s) { raya('#5a3a1e', 9, x + 70, -10, x + 46, s - 120, x + 28, s - 52); raya('#5a3a1e', 6, x + 46, s - 120, x + 6, s - 60); for (const [dx, dy, r] of [[8, -52, 17], [30, -46, 20], [50, -56, 16], [30, -72, 18]]) elipse(x + dx, s + dy, r, r * .62, '#4f7a2c'); },
    buitre(x, s) { const b = Math.sin(reloj * 11) * 13, y = s - 54; raya('#2c2320', 7, x + 20, y, x - 4, y - b); raya('#2c2320', 7, x + 20, y, x + 44, y - b); elipse(x + 20, y + 2, 15, 9, '#3a2d28'); bola(x + 2, y - 2, 7, '#d98a80'); raya('#e8a12a', 4, x - 3, y - 1, x - 9, y + 3); bola(x + 1, y - 4, 1.6, '#111'); elipse(x + 9, y + 2, 6, 7, '#efe6d8'); },
    charca(x, s) { elipse(x + 65, s + 8, 68, 14, '#3f8fb8'); elipse(x + 65, s + 6, 56, 9, '#6fc0dc'); raya('#d9f2fa', 2, x + 30, s + 5, x + 52, s + 5); raya('#d9f2fa', 2, x + 74, s + 10, x + 96, s + 10); elipse(x + 100, s + 4, 9, 4, '#6b8f3a'); },
  };
  function perra() {
    const x = AJ.X, y = AJ.SUELO - st.y, corre = st.y <= 0 && st.rueda <= 0, p = Math.sin(st.d / 11);
    elipse(x, AJ.SUELO + 4, 22 - Math.min(12, st.y / 9), 5, 'rgba(50,20,10,.25)');
    if (st.gracia > 0 && Math.sin(reloj * 24) > 0) return;
    c.save(); c.translate(x, y);
    if (st.rueda > 0) {   // croqueta
      c.translate(0, -15); c.rotate(reloj * 17); bola(0, 0, 16, '#2b272e'); elipse(7, -9, 6, 11, '#17151a', .9); bola(9, 3, 3, '#fff'); bola(9.6, 3, 1.6, '#3a200c'); raya('#b5271d', 4, -13, 8, 0, 15); c.restore(); return;
    }
    raya('#2b272e', 5, -18, -24, -30, -34 + p * 6);
    for (const [px, q] of [[-11, 1], [-5, -1], [8, -1], [14, 1]]) raya('#2b272e', 6, px, -16, px + (corre ? p * q * 9 : st.planea ? q * 12 : q * 4), corre ? -Math.max(0, p * q) * 5 : st.planea ? -8 : -3);
    elipse(0, -23, 20, 13, '#2b272e'); raya('#b5271d', 6, 8, -34, 16, -21);
    bola(17, -37, 13, '#2b272e'); elipse(27, -33, 9, 7, '#3a353e'); elipse(34, -35, 4, 3, '#0b0a0d'); bola(21, -41, 3.6, '#fff'); bola(22, -41, 2, '#3a200c');
    // las orejas: al viento corriendo; abiertas como alas al planear
    const vuela = st.planea ? Math.sin(reloj * 20) * 3 : p * 3;
    if (st.planea) { elipse(-1, -52 + vuela, 19, 7, '#17151a', .35); elipse(26, -55 - vuela, 17, 6.5, '#17151a', -.45); }
    else elipse(8, -41 + vuela, 12, 6, '#17151a', -.35 + (st.vy < 0 ? .5 : 0));
    raya('#f2a51e', 3, 12, -49, 9, -58); raya('#f2a51e', 3, 18, -50, 19, -60); raya('#b5271d', 4, 9, -47, 22, -48);
    c.restore();
  }
  const mezcla = (a, b, q) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * q)).join(',') + ')';
  function pinta() {
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 12 * tiembla, (Math.random() - .5) * 12 * tiembla);
    const noche = oscuro(), q = Math.min(1, M.metros(st) / 1500);
    const g = c.createLinearGradient(0, 0, 0, AJ.SUELO);
    g.addColorStop(0, noche ? mezcla([22, 22, 54], [8, 6, 24], q) : mezcla([126, 196, 232], [92, 58, 112], q)); g.addColorStop(1, noche ? mezcla([96, 52, 70], [40, 30, 60], q) : mezcla([255, 222, 160], [255, 138, 84], q));
    c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    bola(270, 110 + q * 150, 34, noche ? '#f4efe0' : mezcla([255, 236, 140], [255, 90, 50], q));
    const pasa = (v, f, ancho) => ((v - st.d * f) % ancho + ancho) % ancho - 80;
    c.fillStyle = noche ? '#2e2444' : '#b58aa0'; c.beginPath(); c.moveTo(-10, AJ.SUELO); for (let x = -10; x <= W + 10; x += 20) c.lineTo(x, 300 - 30 * Math.sin((x + st.d * .08) / 70) - 12 * Math.sin((x + st.d * .08) / 29)); c.lineTo(W + 10, AJ.SUELO); c.fill();
    const lejos = noche ? '#1c1726' : '#6e4a3a';
    for (let i = 0; i < 3; i++) { const x = pasa(i * 210, .25, W + 220), y = AJ.SUELO - 8; raya(lejos, 6, x, y, x + 2, y - 46, x - 14, y - 68); raya(lejos, 4, x + 2, y - 46, x + 18, y - 66); elipse(x - 16, y - 72, 34, 8, lejos); elipse(x + 18, y - 69, 27, 7, lejos); }
    // una jirafa al fondo, que mira pasar
    { const x = pasa(520, .16, 900), y = AJ.SUELO - 10; raya(lejos, 5, x, y, x + 3, y - 34); raya(lejos, 5, x + 24, y, x + 21, y - 34); elipse(x + 12, y - 40, 20, 11, lejos); raya(lejos, 8, x + 26, y - 44, x + 42, y - 90); elipse(x + 47, y - 92, 9, 5, lejos, .3); }
    c.fillStyle = noche ? '#4a2f1e' : '#d99a4a'; c.fillRect(-10, AJ.SUELO, W + 20, H - AJ.SUELO + 10);
    c.fillStyle = noche ? '#3a2416' : '#c4843a'; c.fillRect(-10, AJ.SUELO + 22, W + 20, H);
    for (let i = 0; i < 14; i++) { const x = pasa(i * 47, 1, W + 140), y = AJ.SUELO + 16 + (i * 29) % 60; raya(noche ? '#6a5030' : '#9a7a2a', 2, x, y, x - 4, y - 8); raya(noche ? '#6a5030' : '#9a7a2a', 2, x, y, x + 4, y - 9); }
    for (const o of st.cosas) { const x = o.x - st.d; if (x < W + 90 && x + o.w > -20) COSA[o.k](x, AJ.SUELO); }
    for (const p of st.premios) if (!p.cogido) { const x = p.x - st.d; if (x < W + 20) hueso(x, AJ.SUELO - p.y + Math.sin(reloj * 5 + p.x) * 2); }
    perra();
    for (const e of chispas) { c.globalAlpha = 1 - e.t / e.vida; if (e.txt) { c.font = '800 16px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = e.col; c.fillText(e.txt, e.x, e.y); } else bola(e.x, e.y, e.r, e.col); }
    c.globalAlpha = 1;
    if (aviso) { c.textAlign = 'center'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#3a1c22'; c.strokeText(aviso.txt, W / 2, 130); c.fillStyle = '#fff'; c.fillText(aviso.txt, W / 2, 130); }
    c.restore();
  }
  const di = (txt, seg = 1.4) => aviso = { txt, t: seg };
  const polvo = (x, y, n, col, fuerza = 80) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * fuerza; chispas.push({ x, y, vx: Math.cos(a) * v - 60, vy: Math.sin(a) * v - 30, g: 180, r: 1.5 + Math.random() * 3, vida: .3 + Math.random() * .4, t: 0, col }); } };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'salta') { polvo(AJ.X, AJ.SUELO, 5, '#e8c07a'); guia.paso('salta'); }
      else if (e.k === 'rueda') { polvo(AJ.X, AJ.SUELO, 6, '#e8c07a'); guia.paso('rueda'); }
      else if (e.k === 'planea') comenta(['¡Soy un avión! Un avión con pulgas.', 'Orejas desplegadas.'], 'feliz');
      else if (e.k === 'hueso') polvo(AJ.X + 14, AJ.SUELO - e.y, 4, '#fff6e0', 50);
      else if (e.k === 'cura') { di('¡Como nueva!', 1); navigator.vibrate?.(20); }
      else if (e.k === 'golpe') { tiembla = .5; polvo(AJ.X, AJ.SUELO - st.y - 20, 18, '#e8c07a', 150); navigator.vibrate?.(130);
        comenta({ charca: ['No era un suelo. Era sopa de barro.'], buitre: ['¡Mira por dónde vuelas, calvo!'], rama: ['Esa rama estaba más baja de lo que decía.'], termitero: ['Cien mil termitas preguntan qué ha sido eso.'], roca: ['La roca, muy quieta, se hace la inocente.'], tronco: ['He saludado al tronco con la cara.'] }[e.que], 'mareo', true); }
      else if (e.k === 'fin') { fase = 'final'; suelta(); setTimeout(acaba, 900); }
      SON[e.k]?.();
    }
    const m = M.metros(st);
    if (m >= siguienteMarca) { di(siguienteMarca + ' m'); K.confeti(marco, 14, ['#c73a2b', '#f2a51e', '#fff']); siguienteMarca += 500; }
    if (!hito && m >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡${PRUEBA} metros! Reto superado`, 2.4); } }
  }

  // ---------- bucle ----------
  function mandos() {
    const m = { salta, rueda, mantiene: mantiene.size > 0 };
    return m;
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += (g.g || 0) * dt; } chispas = chispas.filter(g => g.t < g.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
      if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        const m = mandos();
        M.paso(st, m); acum -= AJ.DT; salta = rueda = false; eventos();
      }
      hud();
    }
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function suelta() { salta = rueda = false; mantiene.clear(); teclas.clear(); $('cr-salta').classList.remove('pulsado'); }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; hito = false; aviso = null; chispas = []; siguienteMarca = 500; tiembla = 0; hudAntes = ''; suelta();
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('cr-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && M.metros(st) > 30;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('cr-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; suelta(); muestra('<h2>Pausa</h2><p>El olor no se va a ninguna parte. Creo.</p><button type="button" class="cr-boton" data-va="sigue">Seguir</button><button type="button" class="cr-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="cr-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Carrera?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { metros: M.metros(st), huesos: st.huesos, seg: Math.max(1, Math.round(st.t)) };
    if (p.metros < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = M.metros(st);
    const frase = K.uno(n >= PRUEBA ? ['El olor era una salchicha. Ha merecido la pena.', 'Un corredor de aquí le ha pedido consejo. Briska ha dicho: orejas.'] : ['Se ha parado a oler una cosa. La cosa era un tronco, a la tercera.', 'Dice que iba reservando fuerzas.', 'Tumbada patas arriba. Muy digna.']);
    const cab = `<p class="cr-sobre">Sin aliento</p><h2><span data-cuenta>${n}</span> metros</h2>${K.escena('kenia', n >= PRUEBA ? 'feliz' : 'mareo', frase)}<p><b>${M.puntos(st)}</b> puntos · ${st.huesos} ${st.huesos === 1 ? 'hueso' : 'huesos'}</p>`;
    const botones = '<button type="button" class="cr-boton" data-va="otra">Otra vez</button><button type="button" class="cr-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    muestra(cab + '<p>Apuntando…</p>' + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta carrera no cuenta: a la sabana no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras la carrera.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto de la carrera, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} metros.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA) || (r.briskas || []).length > 0;
    mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="cr-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba del maestro, <b>superada</b>.</p>`).join('');
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + botones);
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

  // ---------- botones y dedo: «Salta» (dejándolo, planea) y «Croqueta»; en el dibujo, toque salta y hacia abajo rueda ----------
  const pulsa = id => { if (fase !== 'juego') return; audio(); salta = true; mantiene.add(id); $('cr-salta').classList.add('pulsado'); };
  const deja = id => { mantiene.delete(id); if (!mantiene.size) $('cr-salta').classList.remove('pulsado'); };
  const croqueta = () => { if (fase !== 'juego') return; audio(); rueda = true; salta = false; mantiene.clear(); $('cr-salta').classList.remove('pulsado'); };
  $('cr-salta').addEventListener('pointerdown', e => { e.preventDefault(); try { $('cr-salta').setPointerCapture(e.pointerId); } catch { } pulsa(e.pointerId); });
  $('cr-rueda').addEventListener('pointerdown', e => { e.preventDefault(); croqueta(); });
  let desde = null;
  marco.addEventListener('pointerdown', e => { if (e.target.closest('.cr-cartel') || fase !== 'juego') return; e.preventDefault(); desde = { id: e.pointerId, y: e.clientY }; try { marco.setPointerCapture(e.pointerId); } catch { } pulsa(e.pointerId); });
  marco.addEventListener('pointermove', e => { if (desde && e.pointerId === desde.id && e.clientY - desde.y > 34) { desde = null; croqueta(); } });
  for (const n of ['pointerup', 'pointercancel']) for (const el of [marco, $('cr-salta')]) el.addEventListener(n, e => { if (desde?.id === e.pointerId) desde = null; deja(e.pointerId); });
  for (const el of [marco, $('cr-salta'), $('cr-rueda')]) el.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) pulsa('tecla'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) croqueta(); }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'ArrowUp') deja('tecla'); });
  $('cr-salir').addEventListener('click', sal);
  $('cr-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('cr-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('cr-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('cr-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Carrera = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    estado: () => (st ? { fase, metros: M.metros(st), puntos: M.puntos(st), vidas: st.vidas, viva: st.estado === 'jugando' } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
