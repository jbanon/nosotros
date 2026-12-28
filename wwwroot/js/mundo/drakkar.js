// «El drakkar de Briska»: el juego en el navegador (las reglas, en drakkar-motor.js): dibujo, dedo, sonido, carteles y el aviso
// al servidor de cada travesía. Para el duelo queda `window.Drakkar`: empezar(semilla), puntos(), estado() y ensuciar(n).
(function () {
  const raiz = document.getElementById('dr'); if (!raiz) return;
  const M = window.DrakkarMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('dr-pantalla'), marco = $('dr-marco'), lienzo = $('dr-canvas'), cartel = $('dr-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 4, PENDIENTE = 'dr-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'dr-guia', [['vira', 'Arrastra el dedo: hacia allí va el barco.'], ['hacha', 'Ahora dale al botón del hacha.'], ['vuelve', 'Vuelve sola. Varias dianas de un tiro valen más.', 4000]], 'noruega');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 8000)) return; charlaT = Date.now(); K.globo(marco, 'noruega', K.uno(frases), 2400, animo); };

  // ---------- sonido: un cuerno de juguete ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('dr-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .22, 'triangle', .1, i * .08));
  const SON = { hacha: () => nota(260, .09, 'sawtooth', .04), recoge: () => nota(520, .05, 'sine', .05), raja: () => nota(170, .08, 'square', .05), parte: () => nota(120, .18, 'square', .06),
    barril: () => arpegio([392, 523, 659]), vida: () => arpegio([523, 659, 784, 1047]), sierpe: () => nota(70, .8, 'sawtooth', .09), sierpeFuera: () => arpegio([784, 659, 523, 392, 784]),
    choque: () => nota(80, .45, 'sawtooth', .12), ola: () => arpegio([196, 294]), fin: () => arpegio([294, 247, 196, 147]), reto: () => arpegio([392, 494, 587, 784, 988]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, hito = false, aviso = null, tiembla = 0, chispas = [];
  const teclas = new Set();
  let dedo = null, tira = false;

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const clave = st.puntos + '|' + st.ola + '|' + st.vidas; if (clave === hudAntes) return; hudAntes = clave;
    $('dr-puntos').textContent = st.puntos; $('dr-ola').textContent = st.ola; $('dr-vidas').textContent = Math.max(0, st.vidas);
  }
  /** Lo que asoma por un borde se ve también por el de enfrente. */
  function repite(x, y, r, dibuja) {
    for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) if (x + dx > -r && x + dx < W + r && y + dy > -r && y + dy < H + r) dibuja(x + dx, y + dy);
  }
  function fondo() {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1d38'); g.addColorStop(1, '#123a52'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let b = 0; b < 3; b++) {   // la aurora
      c.fillStyle = ['rgba(95,214,176,.13)', 'rgba(120,230,140,.09)', 'rgba(170,120,230,.09)'][b];
      c.beginPath(); c.moveTo(0, 40 + b * 46);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, 50 + b * 46 + Math.sin(x * .017 + reloj * .35 + b * 2) * 30);
      for (let x = W; x >= 0; x -= 20) c.lineTo(x, 120 + b * 52 + Math.sin(x * .021 - reloj * .28 + b) * 34);
      c.fill();
    }
    c.strokeStyle = 'rgba(200,230,255,.14)'; c.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) { const x = (i * 131) % W, y = (i * 89 + Math.sin(reloj + i) * 3) % H; c.beginPath(); c.arc(x, y, 7, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  }
  function tempano(t, x, y) {
    c.save(); c.translate(x, y); c.rotate(t.giro * reloj);
    const n = 9, forma = i => t.r * (.82 + .26 * (((t.forma + i * 37) % 17) / 17));
    const traza = k => { c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * forma(i) * k, Math.sin(a) * forma(i) * k); } c.closePath(); };
    c.fillStyle = '#9cc8e2'; traza(1); c.fill(); c.fillStyle = '#e8f6ff'; traza(.72); c.fill();
    c.strokeStyle = '#d4ecfa'; c.lineWidth = 2; traza(1); c.stroke();
    if (t.talla === 2 && t.golpes < 2) { c.strokeStyle = '#3f7ea6'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-t.r * .8, -t.r * .2); c.lineTo(-t.r * .2, t.r * .1); c.lineTo(t.r * .1, -t.r * .3); c.lineTo(t.r * .75, t.r * .25); c.stroke(); }
    c.restore();
  }
  function hacha(x, y, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = '#b98a54'; c.fillRect(-2, -10, 4, 20);
    c.fillStyle = '#dfe8ee'; c.strokeStyle = '#2a3b48'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, -10); c.quadraticCurveTo(13, -12, 11, -1); c.lineTo(2, -4); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function barco(x, y) {
    const b = st.barco;
    c.save(); c.translate(x, y); c.rotate(b.a);
    if (b.remando) { c.strokeStyle = 'rgba(220,240,255,.5)'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-14, s * 4); c.lineTo(-24 - Math.random() * 7, s * 7); c.stroke(); } }
    const rema = b.remando ? Math.sin(reloj * 10) * 4 : 0;
    c.strokeStyle = '#d9b37a'; c.lineWidth = 2; for (const i of [-6, 2]) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i, s * 7); c.lineTo(i - 3 + rema, s * 15); c.stroke(); }
    c.fillStyle = '#7a4a24'; c.strokeStyle = '#2e1a0c'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(17, 0); c.quadraticCurveTo(6, -11, -15, -7); c.lineTo(-15, 7); c.quadraticCurveTo(6, 11, 17, 0); c.fill(); c.stroke();
    c.fillStyle = '#c0392b'; for (const i of [-7, 1]) for (const s of [-1, 1]) { c.beginPath(); c.arc(i, s * 7.5, 2.6, 0, TAU); c.fill(); }
    c.fillStyle = '#e2a020'; c.beginPath(); c.arc(17, 0, 3.4, 0, TAU); c.fill();   // la cabeza de dragón
    c.fillStyle = '#1d1a1a'; c.beginPath(); c.arc(-2, 0, 5, 0, TAU); c.fill();   // Briska, al mando
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(-3, s * 5, 3.4, 2.2, s * .5, 0, TAU); c.fill(); }
    c.fillStyle = '#c9d3da'; c.beginPath(); c.arc(-3, 0, 2.8, 0, TAU); c.fill();
    c.restore();
  }
  function sierpe(s, x, y) {
    const a = Math.atan2(s.vy, s.vx);
    c.save(); c.translate(x, y); c.rotate(a);
    if (s.asoma) {
      c.fillStyle = '#3f8f5f'; c.strokeStyle = '#173d28'; c.lineWidth = 2;
      for (let i = 3; i > 0; i--) { c.beginPath(); c.arc(-i * 15, Math.sin(reloj * 6 + i) * 5, 9 - i, 0, TAU); c.fill(); c.stroke(); }
      c.beginPath(); c.ellipse(0, 0, 17, 12, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#ffe27a'; for (const k of [-1, 1]) { c.beginPath(); c.arc(7, k * 5, 2.6, 0, TAU); c.fill(); }
      c.strokeStyle = '#ff6b6b'; c.lineWidth = 2; c.beginPath(); c.moveTo(17, 0); c.lineTo(24, -3); c.moveTo(17, 0); c.lineTo(24, 3); c.stroke();
    } else {   // sumergida: solo la sombra y las ondas
      c.fillStyle = 'rgba(0,10,20,.45)'; c.beginPath(); c.ellipse(-8, 0, 30, 10, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(200,230,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 14 + (reloj * 20 % 12), -1, 1); c.stroke();
    }
    c.restore();
  }
  function pinta() {
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 10 * tiembla, (Math.random() - .5) * 10 * tiembla);
    fondo();
    for (const f of st.flota) if (f.t > 2 || Math.sin(reloj * 14) > 0) repite(f.x, f.y, 20, (x, y) => {
      c.fillStyle = '#a86a32'; c.strokeStyle = '#ffd98a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, AJ.BARRIL.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#bfe0ff'; c.beginPath(); c.ellipse(x - 1, y, 6, 3.4, 0, 0, TAU); c.moveTo(x + 4, y); c.lineTo(x + 9, y - 4); c.lineTo(x + 9, y + 4); c.fill();
    });
    for (const t of st.tempanos) repite(t.x, t.y, t.r * 1.2, (x, y) => tempano(t, x, y));
    if (st.sierpe) repite(st.sierpe.x, st.sierpe.y, 60, (x, y) => sierpe(st.sierpe, x, y));
    if (st.fuera <= 0 && !(st.barco.gracia > 0 && Math.sin(reloj * 24) > 0)) repite(st.barco.x, st.barco.y, 30, barco);
    for (const h of st.hachas) repite(h.x, h.y, 14, (x, y) => hacha(x, y, reloj * 18));
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; if (g.txt) { c.font = '800 15px Nunito, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(g.txt, g.x, g.y); continue; } c.beginPath(); c.arc(g.x, g.y, g.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    if (dedo) {   // el timón bajo el dedo
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(dedo.ox, dedo.oy, 44, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.3)'; const d = Math.hypot(dedo.x - dedo.ox, dedo.y - dedo.oy) || 1, q = Math.min(1, 44 / d); c.beginPath(); c.arc(dedo.ox + (dedo.x - dedo.ox) * q, dedo.oy + (dedo.y - dedo.oy) * q, 15, 0, TAU); c.fill();
    }
    if (aviso) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#071022'; c.strokeText(aviso.txt, W / 2, H * .28); c.fillStyle = '#d8fff0'; c.fillText(aviso.txt, W / 2, H * .28); }
    c.restore();
  }
  const di = (txt, seg = 1.6) => aviso = { txt, t: seg };
  const flota = (x, y, txt) => chispas.push({ x, y, vx: 0, vy: -34, r: 0, vida: .8, t: 0, txt, col: '#fff3c4' });
  const salta = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 25 + Math.random() * 90; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 2.5, vida: .35 + Math.random() * .4, t: 0, col }); } };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'parte') { salta(e.x, e.y, 8 + e.talla * 6, '#e8f6ff'); if (e.golpe) flota(e.x, e.y, '+' + AJ.TEMPANO[e.talla].pts); navigator.vibrate?.(10); if (e.talla === 2) tiembla = Math.max(tiembla, .15); }
      else if (e.k === 'raja') salta(e.x, e.y, 5, '#9cc8e2');
      else if (e.k === 'combo') { di('¡En cadena ×' + e.n + '!', 1); if (e.n > 2) comenta(['¡Eso lo he enseñado yo! Con un palo.', 'Skol. Digo guau.'], 'feliz'); }
      else if (e.k === 'barril') { di('¡Bacalao! +' + AJ.BARRIL.pts, 1); comenta(['Bacalao. El viaje ya ha merecido la pena.', 'No es para comer. Bueno, este trocito.', 'Huele fatal. Me encanta.'], 'feliz', true); }
      else if (e.k === 'vida') di('¡Una vida más!');
      else if (e.k === 'sierpe') { di('¡La serpiente!', 2); comenta(['Eso NO es un palo.', 'Le he ladrado. No se ha ido. Te toca.'], 'mareo', true); }
      else if (e.k === 'sierpeFuera') { salta(e.x, e.y, 30, '#7fe0a0'); di('¡La serpiente se vuelve al fondo!', 2); }
      else if (e.k === 'choque') { salta(e.x, e.y, 28, '#ffb03a'); tiembla = .5; navigator.vibrate?.(110); }
      else if (e.k === 'ola' && st.ola > 1) { di('Mar ' + e.n); K.confeti(marco, 18, ['#5fd6b0', '#bfe0ff', '#b98cf0']); comenta(['Me estoy mareando un poquito.', '¿Ya hemos llegado? ¿Y ahora?', 'Veo tierra. No, es un témpano.'], 'mareo'); }
      else if (e.k === 'fin') { fase = 'final'; dedo = null; setTimeout(acaba, 900); }
      SON[e.k]?.();
    }
    if (!hito && st.ola >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡Mar ${PRUEBA}! Reto superado`, 2.4); } }
  }

  // ---------- bucle ----------
  function mandos() {
    const m = { tira: tira || teclas.has(' '), rumbo: null, giro: 0, remo: teclas.has('ArrowUp') };
    if (teclas.has('ArrowLeft')) m.giro -= 1;
    if (teclas.has('ArrowRight')) m.giro += 1;
    if (dedo) { const dx = dedo.x - dedo.ox, dy = dedo.y - dedo.oy, d = Math.hypot(dx, dy); if (d > 10) m.rumbo = Math.atan2(dy, dx); if (d > 34) m.remo = true; }
    return m;
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; } chispas = chispas.filter(g => g.t < g.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
      if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        const m = mandos();
        if (guia.activa) { st.barco.gracia = Math.max(st.barco.gracia, .5); if (m.remo || m.giro) guia.paso('vira'); if (m.tira) guia.paso('hacha'); }
        M.paso(st, m); acum -= AJ.DT; tira = false; eventos();
      }
      $('dr-hacha').classList.toggle('pide', guia.actual === 'hacha');
      hud();
    }
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function suelta() { dedo = null; tira = false; teclas.clear(); }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; hito = false; aviso = null; chispas = []; hudAntes = ''; suelta();
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('dr-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && st.puntos > 0;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('dr-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; suelta(); muestra('<h2>Pausa</h2><p>El mar espera.</p><button type="button" class="dr-boton" data-va="sigue">Seguir</button><button type="button" class="dr-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="dr-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Drakkar?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { puntos: st.puntos, olas: st.ola, barriles: st.barriles, seg: Math.max(1, Math.round(st.t)) };
    if (p.puntos < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = st.ola;
    const cab = `<p class="dr-sobre">Al agua</p><h2>Mar ${n}</h2>${K.escena('noruega', n >= PRUEBA ? 'feliz' : 'mareo', K.uno(n >= PRUEBA ? ['Briska exige que la llamen «la Terrible».', 'Los escaldos cantarán esto. Desafinando.'] : ['Briska sabe nadar. Lo que no sabe es salir con dignidad.', 'El casco se queda. Eso no se negocia.', 'Hundida, pero oliendo a bacalao.']))}<p><b>${st.puntos}</b> puntos · ${st.barriles} ${st.barriles === 1 ? 'barril' : 'barriles'}</p>`;
    const botones = '<button type="button" class="dr-boton" data-va="otra">Otra vez</button><button type="button" class="dr-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    muestra(cab + '<p>Apuntando…</p>' + botones);
    const r = st.puntos < 1 ? { nada: true } : await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (r?.nada) return muestra(cab + botones);
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta travesía no cuenta: no le salen las cuentas al cartógrafo.' : 'Sin conexión: se apuntará la próxima vez que abras el drakkar.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto del drakkar, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto es llegar al mar ${PRUEBA}.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premios = (r.briskas || []).map(b => `<p class="dr-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    muestra(cab + premios + `<p>${lineas.join(' ')}</p>` + botones);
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

  // ---------- el dedo: en el mar es el timón; el botón (u otro dedo) lanza el hacha ----------
  const donde = e => { const r = lienzo.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.dr-cartel') || fase !== 'juego') return;
    e.preventDefault(); audio();
    if (dedo) { tira = true; return; }
    const p = donde(e); dedo = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => { if (dedo && e.pointerId === dedo.id) Object.assign(dedo, donde(e)); });
  for (const ev of ['pointerup', 'pointercancel']) marco.addEventListener(ev, e => { if (dedo && e.pointerId === dedo.id) dedo = null; });
  marco.addEventListener('contextmenu', e => e.preventDefault());
  const bHacha = $('dr-hacha');
  bHacha.addEventListener('pointerdown', e => { e.preventDefault(); audio(); tira = true; });
  bHacha.addEventListener('click', e => { if (e.detail === 0) tira = true; });
  bHacha.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if ([' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (fase === 'juego') { audio(); teclas.add(e.key); if (e.key === ' ' && !e.repeat) tira = true; } }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  $('dr-salir').addEventListener('click', sal);
  $('dr-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('dr-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('dr-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('dr-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Drakkar = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, puntos: st.puntos, ola: st.ola, vidas: st.vidas, viva: st.estado === 'jugando' } : null),
    ensuciar: n => { if (st && fase === 'juego') M.ensucia(st, n); },
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
