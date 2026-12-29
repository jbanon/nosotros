// «Las piñatas de Briska»: el juego en el navegador (las reglas, en pinatas-motor.js): dibujo, dedo, sonido, carteles y el
// aviso al servidor de cada partida. Para el duelo queda `window.Pinatas`: empezar(semilla), puntos() y estado().
(function () {
  const raiz = document.getElementById('pn'); if (!raiz) return;
  const M = window.PinatasMotor, AJ = M.AJ, W = AJ.W, H = AJ.H, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const pantalla = $('pn-pantalla'), marco = $('pn-marco'), lienzo = $('pn-canvas'), cartel = $('pn-cartel'), c = lienzo.getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 4, PENDIENTE = 'pn-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const oscuro = () => matchMedia('(prefers-color-scheme: dark)').matches;

  const K = window.Mimo;
  const guia = K.guia(marco, 'pn-guia', [['mueve', 'Arrastra el dedo. La pelota la tiro yo sola.'], ['dulce', 'Coge los dulces que caen.', 4000], ['chile', 'El chile, ni olerlo.', 3500]], 'mexico');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 8000)) return; charlaT = Date.now(); K.globo(marco, 'mexico', K.uno(frases), 2200, animo); };

  // ---------- sonido: trompetilla de fiesta ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('pn-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .2, 'triangle', .09, i * .07));
  const SON = { golpe: () => nota(180, .08, 'square', .05), rota: () => arpegio([523, 784, 1047]), dulce: () => nota(1319, .1, 'sine', .08), paleta: () => arpegio([659, 784, 988, 1319]),
    chile: () => { nota(120, .35, 'sawtooth', .13); nota(900, .2, 'square', .05, .1); }, tanda: () => arpegio([523, 659, 784, 1047, 784, 1047]), fin: () => arpegio([330, 262, 196, 131]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, aviso = null, tiembla = 0, chispas = [], dedo = null;
  const teclas = new Set();

  // ---------- dibujo ----------
  function medidas() {
    const k = Math.min(marco.clientWidth / W, marco.clientHeight / H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(W * k) + 'px'; lienzo.style.height = Math.floor(H * k) + 'px';
    lienzo.width = Math.round(W * k * dpr); lienzo.height = Math.round(H * k * dpr);
    c.setTransform(lienzo.width / W, 0, 0, lienzo.width / W, 0, 0);
  }
  const bola = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const elipse = (x, y, rx, ry, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const texto = (t, x, y, tam, col = '#fff', borde = '#3b1240') => { c.font = `800 ${tam}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = tam / 4; c.strokeStyle = borde; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  const COLORES = ['#e83e8c', '#f7931e', '#19a974', '#7b4fd6', '#1ea7e1'];
  /** Una estrella de papel: cinco conos con flecos; si le han dado, se le ven las grietas. */
  function pinata(x, y, p) {
    const r = p.r, col = COLORES[p.c];
    c.strokeStyle = 'rgba(120,70,30,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(p.x0, -10); c.quadraticCurveTo((p.x0 + x) / 2, y * .6, x, y - r); c.stroke();
    c.save(); c.translate(x, y); c.rotate(Math.cos(st.t * p.w + p.f) * -.18);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 - Math.PI / 2, col2 = COLORES[(p.c + 1 + i % 2) % 5];
      c.fillStyle = col2; c.beginPath(); c.moveTo(Math.cos(a - .5) * r * .6, Math.sin(a - .5) * r * .6); c.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); c.lineTo(Math.cos(a + .5) * r * .6, Math.sin(a + .5) * r * .6); c.fill();
      bola(Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32, r * .11, '#ffd23f');
    }
    bola(0, 0, r * .72, col);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * .09; for (const dy of [-.35, .05, .45]) { c.beginPath(); for (let i = -4; i <= 4; i++) { const px = i * r * .14, py = dy * r + (i % 2 ? 2 : -2); Math.hypot(px, py) < r * .68 && (c.lineTo(px, py)); } c.stroke(); }
    if (p.gorda) { bola(-r * .22, -r * .08, 4, '#fff'); bola(r * .22, -r * .08, 4, '#fff'); bola(-r * .22, -r * .06, 2, '#222'); bola(r * .22, -r * .06, 2, '#222'); c.strokeStyle = '#3b1240'; c.lineWidth = 3; c.beginPath(); c.arc(0, r * .32, r * .2, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    const rota = p.max - p.hp;
    if (rota) { c.strokeStyle = '#3b1240'; c.lineWidth = 2; for (let i = 0; i < Math.min(5, p.gorda ? Math.ceil(rota / p.max * 5) : rota); i++) { const a = i * 2.3; c.beginPath(); c.moveTo(Math.cos(a) * r * .1, Math.sin(a) * r * .1); c.lineTo(Math.cos(a + .3) * r * .4, Math.sin(a + .3) * r * .4); c.lineTo(Math.cos(a) * r * .66, Math.sin(a) * r * .66); c.stroke(); } }
    c.restore();
    if (p.max > 1 && !p.gorda) for (let i = 0; i < p.hp; i++) bola(x - (p.hp - 1) * 4 + i * 8, y + r + 7, 2.6, '#fff');
    if (p.gorda) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 40, y + r + 18, 80, 7); c.fillStyle = '#ffd23f'; c.fillRect(x - 40, y + r + 18, 80 * p.hp / p.max, 7); }
  }
  function cosa(o) {
    c.save(); c.translate(o.x, o.y);
    if (o.k === 'chile') { c.rotate(Math.sin(reloj * 6 + o.giro) * .3); c.fillStyle = '#d7261e'; c.beginPath(); c.moveTo(-5, -9); c.quadraticCurveTo(11, -8, 7, 4); c.quadraticCurveTo(4, 13, -8, 15); c.quadraticCurveTo(0, 6, -5, -9); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = '#2f7d32'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-1, -9); c.quadraticCurveTo(-3, -15, 3, -16); c.stroke(); }
    else if (o.k === 'paleta') { c.rotate(reloj * 2); c.fillStyle = '#fff'; c.fillRect(-1.5, 4, 3, 14); bola(0, -2, 11, '#ffd23f'); c.strokeStyle = '#e83e8c'; c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 6, 0, 4.6); c.stroke(); }
    else { c.rotate(o.giro + reloj * 3); const col = COLORES[Math.floor(o.giro * 7) % 5]; elipse(0, 0, 8, 6, col); c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, 0); c.lineTo(s * 14, -6); c.lineTo(s * 14, 6); c.fill(); } elipse(-2, -2, 3, 1.6, 'rgba(255,255,255,.8)', -.4); }
    c.restore();
  }
  function briska() {
    const x = st.x, y = AJ.Y;
    elipse(x, y + 28, 24, 6, 'rgba(0,0,0,.22)');
    if (st.gracia > 0 && Math.sin(reloj * 24) > 0) return;
    const pica = st.gracia > 0;
    c.save(); c.translate(x, y);
    elipse(0, 14, 15, 14, '#2b272e'); for (const s of [-1, 1]) elipse(s * 9, 26, 7, 4, '#17151a');
    elipse(0, -3, 15, 14, '#2b272e'); for (const s of [-1, 1]) elipse(s * 15, -2, 5.5, 10, '#17151a', -s * .35);
    bola(-5.5, -7, 3.2, '#fff'); bola(5.5, -7, 3.2, '#fff'); bola(-5.5, -8, 1.7, '#3a200c'); bola(5.5, -8, 1.7, '#3a200c');
    elipse(0, 2, 7, 5, '#3a353e'); elipse(0, -.5, 3.4, 2.4, '#0b0a0d');
    if (pica) { c.fillStyle = '#e86a7a'; c.beginPath(); c.ellipse(0, 11, 4.5, 8, 0, 0, TAU); c.fill(); }
    // el sombrero
    elipse(0, -14, 27, 6, '#c9902c'); c.fillStyle = '#e0ab45'; c.beginPath(); c.moveTo(-11, -15); c.quadraticCurveTo(-9, -34, 0, -34); c.quadraticCurveTo(9, -34, 11, -15); c.fill(); c.fillStyle = '#c8362f'; c.fillRect(-11, -20, 22, 4);
    c.restore();
  }
  function fondo() {
    const noche = oscuro(), g = c.createLinearGradient(0, 0, 0, H);
    if (noche) { g.addColorStop(0, '#1b1140'); g.addColorStop(1, '#4a1f52'); } else { g.addColorStop(0, '#8fd6f0'); g.addColorStop(1, '#ffe3b0'); }
    c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    // papel picado
    for (let i = 0; i < 9; i++) { const x = i * 42 - 6, y = 6 + Math.sin(i / 8 * Math.PI) * 9; c.fillStyle = COLORES[i % 5]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y + 2); c.lineTo(x + 34, y + 22); for (let k = 4; k >= 0; k--) c.lineTo(x + k * 8.5 - 2, y + (k % 2 ? 28 : 22)); c.fill(); bola(x + 17, y + 11, 3.5, noche ? '#1b1140' : '#8fd6f0'); }
    // las casas del pueblo y el suelo
    for (let i = 0; i < 6; i++) { const x = i * 66 - 10, h = 38 + (i * 37) % 30; c.fillStyle = noche ? ['#5b2a5e', '#2f4a6b', '#6b3a2a'][i % 3] : ['#f4a26c', '#7fc4b0', '#e98aa8'][i % 3]; c.fillRect(x, 566 - h, 60, h); c.fillStyle = noche ? '#ffd23f' : '#fff6e0'; c.fillRect(x + 12, 566 - h + 10, 10, 14); c.fillRect(x + 38, 566 - h + 10, 10, 14); }
    c.fillStyle = noche ? '#3a2340' : '#d9a066'; c.fillRect(0, 563, W, H - 563);
    const cerca = st.pinatas.some(p => p.y + p.r > AJ.SUELO - 55);
    c.setLineDash([8, 8]); c.strokeStyle = cerca && Math.sin(reloj * 10) > 0 ? '#d7261e' : 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, AJ.SUELO); c.lineTo(W, AJ.SUELO); c.stroke(); c.setLineDash([]);
  }
  function pinta() {
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 10 * tiembla, (Math.random() - .5) * 10 * tiembla);
    fondo();
    for (const p of st.pinatas) pinata(M.xDe(st, p), p.y, p);
    for (const b of st.pelotas) { bola(b.x, b.y, 5.5, '#c9e83a'); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, 3.5, -.8, .8); c.stroke(); }
    for (const o of st.cosas) cosa(o);
    briska();
    for (const q of chispas) { c.globalAlpha = 1 - q.t / q.vida; if (q.txt) texto(q.txt, q.x, q.y, 15, q.col); else { c.save(); c.translate(q.x, q.y); c.rotate(q.t * 9); c.fillStyle = q.col; c.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); c.restore(); } }
    c.globalAlpha = 1;
    if (st.triple > 0) texto('¡Triple! ' + Math.ceil(st.triple), W / 2, 588, 14, '#ffd23f');
    if (st.intro > 0) texto(st.tanda % AJ.GORDA_CADA === 0 ? '¡La piñata gorda!' : 'Tanda ' + st.tanda, W / 2, 330, 28);
    else if (aviso) texto(aviso.txt, W / 2, 350, 20);
    c.restore();
  }
  const di = (txt, seg = 1.4) => aviso = { txt, t: seg };
  const flota = (x, y, txt, col) => chispas.push({ x, y, vx: 0, vy: -40, vida: .8, t: 0, txt, col });
  const papeles = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 130; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 260, r: 2 + Math.random() * 3, vida: .4 + Math.random() * .5, t: 0, col: col || COLORES[i % 5] }); } };
  let hudAntes = '';
  function hud() {
    const clave = st.puntos + '|' + st.tanda + '|' + st.vidas; if (clave === hudAntes) return; hudAntes = clave;
    $('pn-puntos').textContent = st.puntos; $('pn-tanda').textContent = st.tanda; $('pn-vidas').textContent = '♥'.repeat(Math.max(0, st.vidas)) || '·';
  }
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'golpe') papeles(e.x, e.y, 4);
      else if (e.k === 'rota') { papeles(e.x, e.y, e.gorda ? 60 : 16); flota(e.x, e.y, '+' + e.puntos, '#fff'); navigator.vibrate?.(e.gorda ? [30, 40, 80] : 12); if (e.gorda) { tiembla = .5; comenta(['¡LLUEVE MERIENDA!', 'La gorda ha caído. Que nadie se la diga a la flaca.'], 'feliz', true); } else if (Math.random() < .07) comenta(['Lo siento, estrellita. Es por los dulces.', '¡Olé mi pata!'], 'feliz'); }
      else if (e.k === 'dulce') { flota(e.x, AJ.Y - 30, '+15', '#ffd23f'); guia.paso('dulce'); }
      else if (e.k === 'paleta') { flota(e.x, AJ.Y - 34, '¡Triple!', '#ffd23f'); comenta(['Con paleta tiro con tres patas.'], 'feliz', true); }
      else if (e.k === 'chile') { tiembla = .5; navigator.vibrate?.(150); papeles(e.x, AJ.Y, 14, '#d7261e'); flota(e.x, AJ.Y - 34, '¡Pica!', '#ff8a70'); comenta(['¡AYYY, QUE PICA! Agua. O croquetas.', 'Me sale humo por las orejas.', 'Eso no era un caramelo alargado.'], 'mareo', true); }
      else if (e.k === 'tanda') { flota(W / 2, 300, 'Tanda limpia +' + e.puntos, '#fff'); K.confeti(marco, 22, COLORES); if (st.superadas === PRUEBA && mejor < PRUEBA) di(`¡${PRUEBA} tandas! Reto superado`, 2.6); }
      else if (e.k === 'fin') { fase = 'final'; dedo = null; setTimeout(acaba, 1000); }
      SON[e.k]?.();
    }
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const q of chispas) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt; } chispas = chispas.filter(q => q.t < q.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
      if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        const giro = (teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('ArrowLeft') ? 1 : 0);
        if (guia.actual === 'mueve' && (giro || dedo?.movido)) guia.paso('mueve');
        M.paso(st, { meta: dedo ? dedo.meta : null, giro }); acum -= AJ.DT; eventos();
      }
      hud();
    }
    pinta();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; aviso = null; chispas = []; hudAntes = ''; dedo = null; teclas.clear();
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('pn-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && st.rotas > 3;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('pn-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; dedo = null; teclas.clear(); muestra('<h2>Pausa</h2><p>Las piñatas se quedan quietas. Con mucho esfuerzo.</p><button type="button" class="pn-boton" data-va="sigue">Seguir</button><button type="button" class="pn-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="pn-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Pinatas?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { puntos: st.puntos, tandas: st.superadas, rotas: st.rotas, dulces: st.dulces, seg: Math.max(1, Math.round(st.t)) };
    if (p.rotas < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    if (fase !== 'final') return;
    const partida = st, n = st.puntos, chile = st.fin === 'chile';
    const frase = K.uno(chile ? ['Briska está bebiendo del abrevadero. Lleva once minutos.', 'Ha jurado no volver a comer nada rojo. Menos el jamón.'] : ['Las piñatas han tocado suelo y se han ido de fiesta sin ella.', 'Una piñata le ha caído de sombrero. Encima del sombrero.']);
    const cab = `<p class="pn-sobre">${chile ? '¡Demasiado picante!' : '¡Han llegado abajo!'}</p><h2><span data-cuenta>${n}</span> puntos</h2>${K.escena('mexico', st.superadas >= PRUEBA ? 'feliz' : 'mareo', frase)}<p>${st.superadas} ${st.superadas === 1 ? 'tanda' : 'tandas'} · ${st.rotas} piñatas · ${st.dulces} dulces</p>`;
    const botones = '<button type="button" class="pn-boton" data-va="otra">Otra vez</button><button type="button" class="pn-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    muestra(cab + (st.rotas ? '<p>Apuntando…</p>' : '') + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (!st.rotas) return;
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta partida no cuenta: faltan caramelos en el recuento.' : 'Sin conexión: se apuntará la próxima vez que abras las piñatas.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    const paso = st.superadas >= PRUEBA;
    if (paso && mejor < PRUEBA) lineas.push('Reto de las piñatas, <b>superado</b>.'); else if (Math.max(mejor, st.superadas) < PRUEBA) lineas.push(`El reto: limpiar ${PRUEBA} tandas.`);
    const fiesta = r.record || (paso && mejor < PRUEBA);
    mejor = Math.max(mejor, st.superadas);
    const premio = (r.briskas || []).map(b => `<p class="pn-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    if (premio) { lineas.push('Prueba del maestro, <b>superada</b>.'); K.confeti(marco, 40, COLORES); }
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + botones);
    if (fiesta) { K.confeti(marco, 50, COLORES); SON.tanda(); }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') pausa(false);
    else if (va === 'sal') sal();
    else if (va === 'otra') { if (fase === 'pausa' && empezada()) envia(1); nueva(); }
  });

  // ---------- el dedo: arrastrar mueve a Briska (de forma relativa, para no taparla) ----------
  const xDe = e => { const r = lienzo.getBoundingClientRect(); return (e.clientX - r.left) * W / r.width; };
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.pn-cartel') || fase !== 'juego') return;
    e.preventDefault(); audio();
    dedo = { id: e.pointerId, x0: xDe(e), base: st.x, meta: st.x, movido: false };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = xDe(e) - dedo.x0; if (Math.abs(dx) > 8) dedo.movido = true;
    dedo.meta = Math.max(20, Math.min(W - 20, dedo.base + dx * 1.5));
  });
  const fuera = e => { if (dedo && e.pointerId === dedo.id) dedo = null; };
  marco.addEventListener('pointerup', fuera); marco.addEventListener('pointercancel', fuera);
  marco.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); audio(); teclas.add(e.key); }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => teclas.delete(e.key));
  $('pn-salir').addEventListener('click', sal);
  $('pn-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('pn-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('pn-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('pn-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Pinatas = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, tanda: st.tanda, puntos: st.puntos, vidas: st.vidas, viva: st.estado === 'juego' } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
