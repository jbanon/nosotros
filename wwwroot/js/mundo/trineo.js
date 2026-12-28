// «El trineo de Briska»: el juego en el navegador (las reglas, en trineo-motor.js): dibujo, dedo, sonido, carteles y el aviso
// al servidor de cada bajada. Para el duelo queda `window.Trineo`: empezar(semilla), puntos(), estado() y ensuciar(n).
(function () {
  const raiz = document.getElementById('tn'); if (!raiz) return;
  const M = window.TrineoMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('tn-pantalla'), marco = $('tn-marco'), lienzo = $('tn-canvas'), cartel = $('tn-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 1000, PENDIENTE = 'tn-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const K = window.Mimo;
  const guia = K.guia(marco, 'tn-guia', [['mueve', 'Arrastra el dedo: el trineo va detrás.'], ['salta', 'Un toque y salta. Las rocas, por encima.'], ['bola', 'Cada golpe acerca la bola. Los regalos la alejan.', 4500]], 'laponia');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 8000)) return; charlaT = Date.now(); K.globo(marco, 'laponia', K.uno(frases), 2300, animo); };

  // ---------- sonido: cascabeles ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('tn-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .2, 'triangle', .09, i * .07));
  const SON = { salta: () => { nota(440, .1, 'sine', .07); nota(660, .14, 'sine', .06, .06); }, cae: () => nota(130, .08, 'sine', .1), regalo: () => arpegio([1047, 1319, 1568]), pirueta: () => nota(880, .12),
    rampa: () => arpegio([523, 659, 784, 1047]), hielo: () => nota(1800, .25, 'sine', .04), golpe: () => nota(90, .35, 'sawtooth', .13), fin: () => arpegio([330, 262, 196, 131]), reto: () => arpegio([784, 784, 784, 659, 784, 988]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, hito = false, aviso = null, tiembla = 0, chispas = [], estela = [], siguienteMarca = 500, cascabel = 0;
  const teclas = new Set();
  let dedo = null, salta = false;

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const m = M.metros(st), clave = m + '|' + st.regalos + '|' + st.saltos; if (clave === hudAntes) return; hudAntes = clave;
    $('tn-metros').textContent = m; $('tn-regalos').textContent = st.regalos; $('tn-puntos').textContent = M.puntos(st);
  }
  const bola2 = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const sombra = (x, y, rx) => { c.fillStyle = 'rgba(30,60,110,.22)'; c.beginPath(); c.ellipse(x, y, rx, rx * .36, 0, 0, TAU); c.fill(); };
  const COSA = {
    abeto(x, y) { sombra(x + 4, y + 12, 18); c.fillStyle = '#6a4426'; c.fillRect(x - 3, y + 2, 6, 12);
      for (const [dy, an] of [[8, 20], [-6, 16], [-19, 12]]) { c.fillStyle = '#2c6b4a'; c.beginPath(); c.moveTo(x - an, y + dy); c.lineTo(x, y + dy - 22); c.lineTo(x + an, y + dy); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - an * .55, y + dy - 9); c.lineTo(x, y + dy - 22); c.lineTo(x + an * .55, y + dy - 9); c.stroke(); } },
    roca(x, y) { sombra(x + 3, y + 9, 17); c.fillStyle = '#7d8794'; c.beginPath(); c.moveTo(x - 15, y + 8); c.lineTo(x - 10, y - 8); c.lineTo(x + 4, y - 11); c.lineTo(x + 15, y + 2); c.lineTo(x + 12, y + 9); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 10, y - 8); c.lineTo(x + 4, y - 11); c.lineTo(x + 9, y - 5); c.lineTo(x - 4, y - 3); c.fill(); },
    tronco(x, y) { sombra(x + 2, y + 8, 28); c.fillStyle = '#8a5a34'; c.beginPath(); c.roundRect(x - 25, y - 8, 50, 16, 8); c.fill(); bola2(x + 20, y, 8, '#d9b37a'); c.strokeStyle = '#8a5a34'; c.lineWidth = 1.5; c.beginPath(); c.arc(x + 20, y, 4, 0, TAU); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 20, y - 9, 30, 4); },
    muneco(x, y) { sombra(x + 3, y + 12, 15); bola2(x, y + 4, 12, '#fff'); bola2(x, y - 10, 8, '#fff'); c.strokeStyle = '#8fa8c4'; c.lineWidth = 1; c.beginPath(); c.arc(x, y + 4, 12, 0, TAU); c.stroke(); bola2(x - 3, y - 12, 1.4, '#222'); bola2(x + 3, y - 12, 1.4, '#222'); c.fillStyle = '#e8792a'; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 9, y - 8); c.lineTo(x, y - 6); c.fill(); c.fillStyle = '#2a2a33'; c.fillRect(x - 6, y - 24, 12, 8); c.fillRect(x - 9, y - 17, 18, 2.5); },
    reno(x, y, o) { const s = o.vx > 0 ? 1 : -1, pata = Math.sin(reloj * 12) * 3; sombra(x, y + 12, 20); c.save(); c.translate(x, y); c.scale(s, 1);
      c.strokeStyle = '#5a3a22'; c.lineWidth = 3; for (const [px, q] of [[-10, 1], [-4, -1], [6, 1], [11, -1]]) { c.beginPath(); c.moveTo(px, 4); c.lineTo(px + pata * q, 14); c.stroke(); }
      c.fillStyle = '#9a6a42'; c.beginPath(); c.ellipse(0, 0, 15, 8, 0, 0, TAU); c.fill(); bola2(15, -8, 6.5, '#9a6a42'); bola2(20, -6, 3, '#c4362f');
      c.strokeStyle = '#e8d4ae'; c.lineWidth = 2; c.beginPath(); c.moveTo(13, -13); c.lineTo(8, -22); c.moveTo(10, -19); c.lineTo(4, -20); c.moveTo(16, -14); c.lineTo(20, -24); c.moveTo(19, -20); c.lineTo(25, -21); c.stroke(); bola2(17, -10, 1.3, '#111'); c.restore(); },
    rampa(x, y) { c.fillStyle = '#b9d4ee'; c.beginPath(); c.moveTo(x - 22, y - 10); c.lineTo(x + 22, y - 10); c.lineTo(x + 16, y + 11); c.lineTo(x - 16, y + 11); c.fill(); c.strokeStyle = '#4f86bd'; c.lineWidth = 2.5; for (const dy of [-4, 3]) { c.beginPath(); c.moveTo(x - 8, y + dy - 3); c.lineTo(x, y + dy + 3); c.lineTo(x + 8, y + dy - 3); c.stroke(); } },
    hielo(x, y) { c.fillStyle = 'rgba(120,190,235,.55)'; c.beginPath(); c.ellipse(x, y, 29, 17, .1, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y - 4); c.lineTo(x - 4, y - 9); c.moveTo(x + 4, y + 7); c.lineTo(x + 16, y + 1); c.stroke(); },
    regalo(x, y) { const b = Math.sin(reloj * 4 + x) * 2; sombra(x, y + 10, 11); c.fillStyle = ['#c4362f', '#2f7d4f', '#3f6fb5'][Math.round(x) % 3]; c.fillRect(x - 10, y - 8 + b, 20, 17); c.fillStyle = '#ffd65c'; c.fillRect(x - 2.5, y - 8 + b, 5, 17); c.fillRect(x - 10, y - 3 + b, 20, 4); bola2(x - 4, y - 11 + b, 3.4, '#ffd65c'); bola2(x + 4, y - 11 + b, 3.4, '#ffd65c'); },
  };
  /** Las cosas se pintan algo más grandes de lo que golpean: se ven bien y perdonan. */
  const cosa = o => { const x = o.x, y = o.y - st.d, k = o.k === 'hielo' || o.k === 'rampa' ? 1.1 : 1.25; c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); COSA[o.k](x, y, o); c.restore(); };
  function trineo() {
    const x = st.x, alto = st.salto > 0 ? Math.sin((1 - st.salto / st.saltoT) * Math.PI) * (st.saltoT > 1 ? 56 : 30) : 0, y = AJ.Y - alto;
    sombra(x, AJ.Y + 12, 20 - alto * .15);
    if (st.gracia > 0 && Math.sin(reloj * 24) > 0) return;
    c.save(); c.translate(x, y); c.scale(1.4, 1.4); c.rotate(st.parado > 0 ? Math.sin(reloj * 20) * .25 : -st.vx / 900);
    c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 13, -14); c.lineTo(s * 13, 16); c.quadraticCurveTo(s * 13, 26, s * 5, 24); c.stroke(); }
    c.fillStyle = '#a8352c'; c.beginPath(); c.roundRect(-12, -15, 24, 30, 7); c.fill(); c.strokeStyle = '#5a1712'; c.lineWidth = 1.5; c.stroke();
    if (st.parado > 0) { bola2(0, -2, 12, '#fff'); bola2(-5, 9, 4, '#17151a'); bola2(5, 9, 4, '#17151a'); }   // de cabeza en la nieve
    else {
      for (const s of [-1, 1]) { c.fillStyle = '#17151a'; c.beginPath(); c.ellipse(s * 9, -3 + Math.sin(reloj * 14 + s) * 1.5, 4, 7, s * (.5 + st.v / 700), 0, TAU); c.fill(); }   // las orejas al viento
      bola2(0, 1, 9, '#2b272e'); bola2(0, 7, 4.5, '#3a353e'); bola2(0, 9.5, 2.2, '#0b0a0d'); bola2(-3.5, 2, 1.6, '#fff'); bola2(3.5, 2, 1.6, '#fff');
      c.fillStyle = '#c4362f'; c.beginPath(); c.moveTo(-9, -3); c.quadraticCurveTo(0, -22, 12, -18); c.lineTo(9, -3); c.fill(); bola2(12, -18, 3.5, '#fff'); c.fillStyle = '#fff'; c.fillRect(-9, -5, 18, 3.5);
    }
    c.restore();
  }
  /** La bola: cuanto más cerca, más baja asoma por arriba; y va engordando con los metros. */
  function alud() {
    const r = 70 + Math.min(80, M.metros(st) / 25), y = -r + 14 + (1 - st.bola / 100) * (AJ.Y - 6);
    const x = W / 2 + (st.x - W / 2) * .7 + Math.sin(reloj * 3) * 6;
    c.fillStyle = 'rgba(30,60,110,.18)'; c.beginPath(); c.ellipse(x, y + r * .7, r * 1.05, r * .42, 0, 0, TAU); c.fill();
    bola2(x, y, r, '#f4faff'); c.strokeStyle = '#9fbdda'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.save(); c.translate(x, y); c.rotate(reloj * 3);
    c.strokeStyle = '#c4dbf0'; c.lineWidth = 5; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(0, 0, r * (.28 + i * .13), i * 1.7, i * 1.7 + 1.3); c.stroke(); }
    c.fillStyle = '#6a4426'; c.fillRect(r * .5, -r * .2, 5, 22); c.fillStyle = '#c4362f'; c.fillRect(-r * .65, r * .3, 14, 12);   // lo que ya se ha tragado
    c.restore();
  }
  function pinta() {
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 10 * tiembla, (Math.random() - .5) * 10 * tiembla);
    const noche = oscuro();
    c.fillStyle = noche ? '#a9bfdd' : '#eef6ff'; c.fillRect(-10, -10, W + 20, H + 20);
    c.fillStyle = noche ? 'rgba(70,100,160,.18)' : 'rgba(150,190,235,.2)';
    for (let i = 0; i < 12; i++) { const y = ((i * 97 - st.d * .9) % (H + 80) + H + 80) % (H + 80) - 40; c.beginPath(); c.ellipse((i * 137) % W, y, 46, 9, 0, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(100,140,190,.45)'; c.lineWidth = 2.5;
    for (const s of [-11, 11]) { c.beginPath(); estela.forEach((p, i) => { const px = p.x + s, py = AJ.Y - (st.d - p.d); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); }
    const vivos = st.cosas.filter(o => o.y - st.d < H + 40).sort((a, b) => a.y - b.y);
    for (const o of vivos) if (o.k === 'hielo' || o.k === 'rampa') cosa(o);
    let puesto = false;
    for (const o of vivos) { if (o.k === 'hielo' || o.k === 'rampa') continue; if (!puesto && o.y - st.d > AJ.Y && st.salto <= 0) { trineo(); puesto = true; } cosa(o); }
    if (!puesto) trineo();
    alud();
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; if (g.txt) { c.font = '800 16px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(g.txt, g.x, g.y); } else { c.beginPath(); c.arc(g.x, g.y, g.r, 0, TAU); c.fill(); } }
    c.globalAlpha = 1;
    for (let i = 0; i < 34; i++) bola2((i * 83 + Math.sin(reloj + i) * 12) % W, (i * 61 + reloj * (30 + i % 4 * 12)) % H, 1 + i % 3 * .6, noche ? 'rgba(255,255,255,.8)' : 'rgba(140,180,225,.55)');
    if (noche) { const g = c.createRadialGradient(st.x, AJ.Y + 40, 40, st.x, AJ.Y + 40, 330); g.addColorStop(0, 'rgba(8,16,44,0)'); g.addColorStop(1, 'rgba(8,16,44,.6)'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20); }
    if (aviso) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#12314f'; c.strokeText(aviso.txt, W / 2, H * .55); c.fillStyle = '#fff'; c.fillText(aviso.txt, W / 2, H * .55); }
    c.restore();
  }
  const di = (txt, seg = 1.4) => aviso = { txt, t: seg };
  const flota = (x, y, txt, col) => chispas.push({ x, y, vx: 0, vy: -40, g: 0, r: 0, vida: .8, t: 0, txt, col });
  const polvo = (x, y, n, col, fuerza = 100) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * fuerza; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 160, r: 1.5 + Math.random() * 3, vida: .3 + Math.random() * .4, t: 0, col }); } };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'regalo') { polvo(e.x, AJ.Y, 8, '#ffd65c'); flota(e.x, AJ.Y - 20, '+25', '#b8860b'); navigator.vibrate?.(15); if (Math.random() < .15) comenta(['Este huele a salchicha. Me lo pido.', 'Uno para mí, otro para mí.', 'Joulupukki me debe una.'], 'feliz'); }
      else if (e.k === 'pirueta') { flota(e.x, AJ.Y - 30, '+10', '#2f6f9f'); if (e.que === 'reno') comenta(['¡Perdón, señor reno!', 'He saltado un reno. Que conste en acta.'], 'feliz', true); }
      else if (e.k === 'rampa') { di('¡A volaaar!', 1); comenta(['¡Soy un pájaro! Un pájaro gordo.', '¡Mamá, sin patas!'], 'feliz'); }
      else if (e.k === 'hielo') comenta(['No obedece. Como yo en el parque.'], 'mareo');
      else if (e.k === 'golpe') { polvo(st.x, AJ.Y, 26, '#ffffff', 160); tiembla = .5; navigator.vibrate?.(130);
        comenta(e.que === 'muneco' ? ['He atropellado a un señor de nieve. Me llevo la zanahoria.'] : e.que === 'reno' ? ['El reno ni se ha inmutado.'] : e.que === 'abeto' ? ['Ese árbol no estaba ahí. Lo juro.', 'Me como una piña. Literal.'] : ['¡Pfff! Nieve en el hocico.', 'La roca ha empezado ella.'], 'mareo', true); }
      else if (e.k === 'cae') polvo(st.x, AJ.Y + 12, 10, '#ffffff', 60);
      else if (e.k === 'fin') { fase = 'final'; dedo = null; setTimeout(acaba, 1100); }
      SON[e.k]?.();
    }
    const m = M.metros(st);
    if (m >= siguienteMarca) { di(siguienteMarca + ' m'); K.confeti(marco, 16, ['#c4362f', '#2f7d4f', '#ffd65c']); siguienteMarca += 500; }
    if (!hito && m >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡${PRUEBA} metros! Reto superado`, 2.4); } }
    if (st.bola < 30 && st.estado === 'jugando') comenta(['La bola me está mirando.', '¡Que viene, que viene!', 'Huelo su aliento. La nieve no tiene aliento. Ay.'], 'mareo');
  }

  // ---------- bucle ----------
  function mandos() {
    const m = { salta: salta || teclas.has(' ') || teclas.has('ArrowUp'), meta: dedo ? dedo.meta : null, giro: 0 };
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
      if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        const m = mandos();
        if (guia.activa) { st.bola = Math.max(st.bola, 60); if (Math.abs(st.vx) > 80) guia.paso('mueve'); if (m.salta) guia.paso('salta'); }
        M.paso(st, m); acum -= AJ.DT; salta = false; eventos();
      }
      estela.push({ x: st.x, d: st.d }); while (estela.length && st.d - estela[0].d > AJ.Y) estela.shift();
      if (st.salto <= 0 && st.parado <= 0) { if (Math.abs(st.vx) > 120 && Math.random() < .5) polvo(st.x - Math.sign(st.vx) * 12, AJ.Y + 10, 1, '#cfe4f8', 40); if ((cascabel -= dt) <= 0) { cascabel = .42; nota(2200 + Math.random() * 200, .05, 'sine', .012); } }
      hud();
    }
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function suelta() { dedo = null; salta = false; teclas.clear(); }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; hito = false; aviso = null; chispas = []; estela = []; siguienteMarca = 500; hudAntes = ''; suelta();
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('tn-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && M.metros(st) > 20;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('tn-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; suelta(); muestra('<h2>Pausa</h2><p>La bola también descansa. Por cortesía.</p><button type="button" class="tn-boton" data-va="sigue">Seguir</button><button type="button" class="tn-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="tn-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Trineo?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { metros: M.metros(st), regalos: st.regalos, saltos: st.saltos, seg: Math.max(1, Math.round(st.t)) };
    if (p.metros < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = M.metros(st);
    const frase = K.uno(n >= PRUEBA ? ['Briska es ahora parte de la bola. Dice que se está muy a gusto.', 'La bola le ha pedido un autógrafo antes de comérsela.'] : ['Briska sale de la bola con un reno, dos abetos y un buzón.', 'Rebozada entera. Solo falta freírla.', 'Dice que se ha dejado alcanzar por educación.']);
    const cab = `<p class="tn-sobre">¡La bola!</p><h2><span data-cuenta>${n}</span> metros</h2>${K.escena('laponia', n >= PRUEBA ? 'feliz' : 'mareo', frase)}<p><b>${M.puntos(st)}</b> puntos · ${st.regalos} ${st.regalos === 1 ? 'regalo' : 'regalos'}</p>`;
    const botones = '<button type="button" class="tn-boton" data-va="otra">Otra vez</button><button type="button" class="tn-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    muestra(cab + '<p>Apuntando…</p>' + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta bajada no cuenta: a la maestra no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras el trineo.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto del trineo, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} metros.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premios = (r.briskas || []).map(b => `<p class="tn-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    muestra(cab + premios + `<p>${lineas.join(' ')}</p>` + botones);
    if (fiesta || premios) { K.confeti(marco, 50); SON.reto(); }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') pausa(false);
    else if (va === 'sal') sal();
    else if (va === 'otra') { if (fase === 'pausa' && empezada()) envia(1); nueva(); }
  });

  // ---------- el dedo: arrastrar guía el trineo (de forma relativa, para no taparlo); un toque salta ----------
  const xDe = e => { const r = lienzo.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.tn-cartel') || fase !== 'juego') return;
    e.preventDefault(); audio();
    if (dedo) { salta = true; return; }
    dedo = { id: e.pointerId, x0: xDe(e), base: st.x, meta: st.x, t: performance.now(), movido: false };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = xDe(e) - dedo.x0; if (Math.abs(dx) > 8) dedo.movido = true;
    dedo.meta = Math.max(14, Math.min(W - 14, dedo.base + dx * 1.5));
  });
  marco.addEventListener('pointerup', e => { if (!dedo || e.pointerId !== dedo.id) return; if (!dedo.movido && performance.now() - dedo.t < 280) salta = true; dedo = null; });
  marco.addEventListener('pointercancel', () => dedo = null);
  marco.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if ([' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (fase === 'juego') { audio(); teclas.add(e.key); } }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  $('tn-salir').addEventListener('click', sal);
  $('tn-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('tn-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('tn-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('tn-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Trineo = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    estado: () => (st ? { fase, metros: M.metros(st), puntos: M.puntos(st), bola: Math.round(st.bola), viva: st.estado === 'jugando' } : null),
    ensuciar: n => { if (st && fase === 'juego') M.ensucia(st, n); },
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
