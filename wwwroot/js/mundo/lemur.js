// «El salto del lémur»: el juego en el navegador (las reglas, en lemur-motor.js): dibujo, dedo, sonido, carteles y el aviso
// al servidor de cada subida. Para el duelo queda `window.Lemur`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('lm'); if (!raiz) return;
  const M = window.LemurMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('lm-pantalla'), marco = $('lm-marco'), lienzo = $('lm-canvas'), cartel = $('lm-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 500, PENDIENTE = 'lm-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const K = window.Mimo;
  const guia = K.guia(marco, 'lm-guia', [['mueve', 'Arrastra el dedo: el lémur va detrás.'], ['mango', 'Coge mangos. Con cinco, un toque y ¡guau!', 4500]], 'madagascar');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 8000)) return; charlaT = Date.now(); K.globo(marco, 'madagascar', K.uno(frases), 2300, animo); };

  // ---------- sonido: cascabeles ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('lm-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .2, 'triangle', .09, i * .07));
  const SON = { salto: () => nota(330, .09, 'sine', .06), flor: () => arpegio([523, 784, 1047]), mango: () => arpegio([1047, 1568]), listo: () => arpegio([784, 988, 1175, 1568]), guau: () => { nota(260, .09, 'square', .1); nota(220, .14, 'square', .1, .1); arpegio([523, 659, 784, 1047]); },
    abeja: () => nota(150, .35, 'sawtooth', .1), cruje: () => nota(90, .18, 'square', .09), fin: () => arpegio([330, 262, 196, 131]), reto: () => arpegio([784, 784, 784, 659, 784, 988]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, hito = false, aviso = null, chispas = [], siguienteMarca = 250;
  const teclas = new Set();
  let dedo = null, guau = false;

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const m = M.metros(st), clave = m + '|' + st.recogidos + '|' + st.carga; if (clave === hudAntes) return; hudAntes = clave;
    $('lm-metros').textContent = m; $('lm-mangos').textContent = st.recogidos; $('lm-puntos').textContent = M.puntos(st);
    const barra = $('lm-carga'), lista = st.carga >= AJ.CARGA;
    barra.textContent = lista ? '¡Toca para ladrar!' : `🥭 ${st.carga} de ${AJ.CARGA}`; barra.classList.toggle('lista', lista);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const caja = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const enPantalla = y => H - (y - st.cam);
  const hoja = (x, y, a, col) => elipse(x, y, 11, 5, col, a);
  function rama(p) {
    const x = p.x, y = enPantalla(p.y), w = p.w, cae = p.rota ? Math.pow(st.t - p.rota, 2) * 700 : 0, hunde = p.pisada && st.t - p.pisada < .18 ? Math.sin((st.t - p.pisada) / .18 * Math.PI) * 5 : 0;
    c.save(); c.translate(x, y + cae + hunde); if (p.rota) c.rotate((st.t - p.rota) * .8);
    if (p.k === 'liana') { c.strokeStyle = '#4f8a3a'; c.lineWidth = 2.5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w * .42, 6); c.quadraticCurveTo(s * w * .5 - p.v * .08, -60, s * w * .3, -130); c.stroke(); } caja(-w / 2, 0, w, 11, 6, '#6fae4a'); for (let i = -1; i <= 1; i++) hoja(i * w * .28, 12, i * .5 + .4, '#4f8a3a'); }
    else if (p.k === 'podrida') { caja(-w / 2, 0, w / 2 - 3, 10, 3, '#5d4a3c'); caja(3, 2, w / 2 - 3, 10, 3, '#5d4a3c'); c.fillStyle = '#3c2f26'; bola(-w * .25, 4, 3, '#3c2f26'); bola(w * .2, 7, 2.5, '#3c2f26'); }
    else if (p.k === 'seca') { caja(-w / 2, 0, w, 10, 5, '#c9a36a'); c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(0, 5); c.lineTo(-3, 10); c.moveTo(w * .25, 0); c.lineTo(w * .2, 6); c.stroke(); }
    else { caja(-w / 2, 0, w, 13, 6, '#8a5a34'); caja(-w / 2 + 4, 2, w - 8, 3, 2, '#b07f50'); hoja(-w / 2 + 4, -1, -.6, '#3f8a46'); hoja(w / 2 - 4, -1, .6, '#3f8a46'); hoja(w / 2 - 12, 12, 2.4, '#2f6e38'); }
    if (p.k === 'flor') { const abre = p.pisada ? 1.3 : 1; for (let i = 0; i < 6; i++) elipse(Math.cos(i * TAU / 6) * 11 * abre, -6 + Math.sin(i * TAU / 6) * 6 * abre, 8, 5, '#e8486a', i * TAU / 6); bola(0, -6, 6, '#ffd23f'); }
    c.restore();
  }
  function mango(x, y) { const b = Math.sin(reloj * 4 + x) * 2.5; c.save(); c.translate(x, y + b); elipse(0, 2, 11, 13, '#f29a2e', .5); elipse(-3, -2, 4, 6, '#ffd257', .5); hoja(5, -12, -.5, '#3f8a46'); c.restore(); }
  function abeja(x, y) {
    const b = Math.sin(reloj * 9 + x) * 3; c.save(); c.translate(x, y + b);
    for (const [dx, dy] of [[-13, -6], [2, 7], [13, -4]]) { elipse(dx - 2, dy - 6, 4, 3, 'rgba(255,255,255,.85)', -.6); elipse(dx + 3, dy - 6, 4, 3, 'rgba(255,255,255,.85)', .6); elipse(dx, dy, 7, 5, '#ffd23f'); c.fillStyle = '#2a1c08'; c.fillRect(dx - 2, dy - 5, 2.5, 10); c.fillRect(dx + 3, dy - 4, 2, 8); }
    c.restore();
  }
  /** El lémur de cola anillada, con Briska agarrada a la espalda. */
  function jinete() {
    const x = st.x, y = enPantalla(st.y), sube = st.vy > 0, lado = st.vx >= 0 ? 1 : -1;
    c.save(); c.translate(x, y); c.scale(lado, 1); if (st.aturdido > 0) c.rotate(Math.sin(reloj * 30) * .25);
    c.lineCap = 'round';
    // la cola a rayas
    const cola = i => { const q = i / 10; return [-10 - q * 26, -14 - Math.sin(q * 2.6 + (sube ? 0 : 1.2)) * 22 - q * (sube ? -12 : 26)]; };
    for (let i = 0; i < 10; i++) { c.strokeStyle = i % 2 ? '#f4f4f4' : '#23232b'; c.lineWidth = 7; c.beginPath(); c.moveTo(...cola(i)); c.lineTo(...cola(i + 1)); c.stroke(); }
    c.strokeStyle = '#8d8f9c'; c.lineWidth = 5.5; for (const [px, q] of [[-7, -1], [9, 1]]) { c.beginPath(); c.moveTo(px, -10); c.lineTo(px + (sube ? q * 3 : q * 10), sube ? 0 : -3); c.stroke(); }
    elipse(1, -17, 13, 12, '#9b9daa'); elipse(4, -13, 7, 7, '#e9e9ee');
    bola(12, -30, 10, '#f4f4f4'); for (const s of [-1, 1]) { c.fillStyle = '#23232b'; c.beginPath(); c.moveTo(12 + s * 4, -38); c.lineTo(12 + s * 11, -45); c.lineTo(12 + s * 10, -34); c.fill(); }
    for (const s of [-1, 1]) { elipse(13 + s * 4.5, -31, 3.6, 4.2, '#23232b', s * .4); bola(13 + s * 4.5, -31, 2.2, '#f2a51e'); bola(13 + s * 4.5, -31, 1, '#111'); }
    bola(14, -24, 2.4, '#23232b');
    // Briska encima, con las orejas al viento
    const vuelo = sube ? 1 : -1;
    elipse(-6, -32, 8, 9, '#2b272e');
    for (const s of [-1, 1]) elipse(-5 + s * 9, -44 + vuelo * 4 + Math.sin(reloj * 14 + s) * 1.5, 4, 8, '#17151a', s * (sube ? .5 : 1.5));
    bola(-4, -45, 9, '#2b272e'); elipse(-1, -41, 5, 4, '#3a353e'); bola(1, -43, 2.2, '#0b0a0d'); for (const s of [-1, 1]) { bola(-4 + s * 3.4, -48, 2, '#fff'); bola(-3.6 + s * 3.4, -48, 1.1, '#3a200c'); }
    elipse(-4, -53, 13, 3.5, '#e8c46a'); elipse(-4, -56, 7, 5, '#f2d589');
    c.restore();
  }
  function pinta() {
    const noche = oscuro(), m = st.cam / AJ.PX_METRO, alto = Math.min(1, m / 900);
    const g = c.createLinearGradient(0, 0, 0, H);
    const mezcla = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * alto)).join(',') + ')';
    g.addColorStop(0, noche ? mezcla([14, 40, 46], [8, 8, 30]) : mezcla([170, 224, 236], [255, 190, 140])); g.addColorStop(1, noche ? mezcla([20, 52, 36], [20, 24, 56]) : mezcla([214, 238, 190], [255, 226, 170]));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // el tronco del baobab, que pasa despacio
    c.fillStyle = noche ? 'rgba(10,6,4,.35)' : 'rgba(150,105,70,.28)'; c.fillRect(W * .34, 0, W * .32, H);
    c.fillStyle = noche ? 'rgba(10,6,4,.25)' : 'rgba(120,80,50,.2)';
    for (let i = 0; i < 8; i++) { const y = ((i * 93 + st.cam * .35) % (H + 90)) - 45; c.beginPath(); c.ellipse(W * (.42 + (i % 3) * .08), y, 4, 22, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 16; i++) { const y = ((i * 71 + st.cam * .6) % (H + 80)) - 40, izq = i % 2 === 0; hoja(izq ? 6 + i % 3 * 5 : W - 6 - i % 3 * 5, y, izq ? .7 : -.7, noche ? '#1d4a2a' : '#7fba5c'); }
    if (noche) for (let i = 0; i < 18; i++) bola((i * 83 + Math.sin(reloj * .7 + i) * 20 + W) % W, (i * 67 + st.cam * .2 + Math.cos(reloj + i) * 12) % H, 1.6, `rgba(230,255,140,${.35 + .35 * Math.sin(reloj * 2 + i)})`);
    for (const p of st.ramas) rama(p);
    for (const x of st.mangos) if (!x.cogido) mango(x.x, enPantalla(x.y));
    for (const a of st.abejas) abeja(a.x, enPantalla(a.y));
    jinete();
    for (const q of chispas) { c.globalAlpha = 1 - q.t / q.vida; if (q.txt) { c.font = '800 17px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#123326'; c.strokeText(q.txt, q.x, enPantalla(q.y)); c.fillStyle = q.col; c.fillText(q.txt, q.x, enPantalla(q.y)); } else bola(q.x, enPantalla(q.y), q.r, q.col); }
    c.globalAlpha = 1;
    if (aviso) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#123326'; c.strokeText(aviso.txt, W / 2, H * .35); c.fillStyle = '#fff'; c.fillText(aviso.txt, W / 2, H * .35); c.textBaseline = 'alphabetic'; }
  }
  const di = (txt, seg = 1.4) => aviso = { txt, t: seg };
  const flota = (x, y, txt, col) => chispas.push({ x, y, vx: 0, vy: 45, g: 0, r: 0, vida: .8, t: 0, txt, col });
  const polvo = (x, y, n, col, fuerza = 90) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * fuerza; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -220, r: 1.5 + Math.random() * 3, vida: .3 + Math.random() * .4, t: 0, col }); } };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'mango') { polvo(e.x, e.y, 6, '#ffd257'); flota(e.x, e.y + 14, '+10', '#ffd257'); navigator.vibrate?.(12); guia.paso('mango'); }
      else if (e.k === 'listo') { di('¡Ladrido listo!', 1.1); }
      else if (e.k === 'guau') { polvo(st.x, st.y, 22, '#ffd23f', 170); flota(st.x, st.y + 60, '¡GUAU!', '#fff'); navigator.vibrate?.([30, 40, 60]); K.confeti(marco, 14, ['#f29a2e', '#ffd23f', '#3f8a46']); comenta(['El lémur no sabía que yo tenía ese botón.', 'Le he ladrado en la oreja. Ha funcionado. Demasiado.'], 'feliz', true); }
      else if (e.k === 'flor') { polvo(e.x, e.y, 10, '#ff9ab0'); comenta(['¡Boing! Otra vez, otra vez.', 'Esa flor tiene muelles. Me la llevo a casa.'], 'feliz'); }
      else if (e.k === 'salto') polvo(e.x, e.y, 4, '#d9c08a', 50);
      else if (e.k === 'cruje') { flota(e.x, e.y + 10, '¡crac!', '#fff'); comenta(['Esa rama era de mentira.', 'No he sido yo. Ha sido mi peso, que va aparte.'], 'mareo'); }
      else if (e.k === 'abeja') { polvo(e.x, e.y, 10, '#ffd23f'); navigator.vibrate?.(120); comenta(['¡Me ha picado en la dignidad!', 'Solo quería olerlas.'], 'mareo', true); }
      else if (e.k === 'fin') { fase = 'final'; dedo = null; setTimeout(acaba, 700); }
      SON[e.k]?.();
    }
    const m = M.metros(st);
    if (m >= siguienteMarca) { di(siguienteMarca + ' m'); K.confeti(marco, 14, ['#f29a2e', '#3f8a46', '#e8486a']); siguienteMarca += 250; }
    if (!hito && m >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡${PRUEBA} metros! Reto superado`, 2.4); } }
  }

  // ---------- bucle ----------
  function mandos() {
    const m = { guau: guau || teclas.has(' ') || teclas.has('ArrowUp'), meta: dedo ? dedo.meta : null, giro: 0 };
    if (teclas.has('ArrowLeft')) m.giro -= 1;
    if (teclas.has('ArrowRight')) m.giro += 1;
    return m;
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += (g.g || 0) * dt; } chispas = chispas.filter(g => g.t < g.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        const m = mandos();
        if (guia.activa && Math.abs(st.vx) > 90) guia.paso('mueve');
        M.paso(st, m); acum -= AJ.DT; guau = false; eventos();
      }
      hud();
    }
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function suelta() { dedo = null; guau = false; teclas.clear(); }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; hito = false; aviso = null; chispas = []; siguienteMarca = 250; hudAntes = ''; suelta();
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('lm-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && M.metros(st) > 30;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('lm-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; suelta(); muestra('<h2>Pausa</h2><p>El lémur aguanta colgado. No sabe cuánto.</p><button type="button" class="lm-boton" data-va="sigue">Seguir</button><button type="button" class="lm-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="lm-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Lemur?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { metros: M.metros(st), mangos: st.recogidos, seg: Math.max(1, Math.round(st.t)) };
    if (p.metros < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = M.metros(st);
    const frase = K.uno(n >= PRUEBA ? ['El lémur pide vacaciones. Briska pide otro mango.', 'Desde arriba se veía todo Madagascar. Y un mango más, arriba.'] : ['Briska ha caído de pie. Sobre el lémur.', 'Dice que ha bajado a propósito, a por fuerzas.', 'El baobab lleva mil años ahí. Puede esperar.']);
    const cab = `<p class="lm-sobre">¡Abajo!</p><h2><span data-cuenta>${n}</span> metros</h2>${K.escena('madagascar', n >= PRUEBA ? 'feliz' : 'mareo', frase)}<p><b>${M.puntos(st)}</b> puntos · ${st.recogidos} ${st.recogidos === 1 ? 'mango' : 'mangos'}</p>`;
    const botones = '<button type="button" class="lm-boton" data-va="otra">Otra vez</button><button type="button" class="lm-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    muestra(cab + '<p>Apuntando…</p>' + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta subida no cuenta: al baobab no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras el baobab.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto del lémur, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} metros.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premio = (r.briskas || []).map(b => `<p class="lm-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba de la maestra, <b>superada</b>.</p>`).join('');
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

  // ---------- el dedo: arrastrar guía el lémur (de forma relativa, para no taparlo); un toque ladra ----------
  const xDe = e => { const r = lienzo.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.lm-cartel') || fase !== 'juego') return;
    e.preventDefault(); audio();
    if (dedo) { guau = true; return; }
    dedo = { id: e.pointerId, x0: xDe(e), base: st.x, meta: st.x, t: performance.now(), movido: false };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = xDe(e) - dedo.x0; if (Math.abs(dx) > 8) dedo.movido = true;
    dedo.meta = Math.max(AJ.ANCHO, Math.min(W - AJ.ANCHO, dedo.base + dx * 1.4));
  });
  marco.addEventListener('pointerup', e => { if (!dedo || e.pointerId !== dedo.id) return; if (!dedo.movido && performance.now() - dedo.t < 280) guau = true; dedo = null; });
  marco.addEventListener('pointercancel', () => dedo = null);
  marco.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if ([' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (fase === 'juego') { audio(); teclas.add(e.key); } }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  $('lm-salir').addEventListener('click', sal);
  $('lm-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('lm-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('lm-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('lm-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Lemur = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    estado: () => (st ? { fase, metros: M.metros(st), puntos: M.puntos(st), carga: st.carga, viva: st.estado === 'jugando' } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
