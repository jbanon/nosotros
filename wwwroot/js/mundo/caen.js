// «La leñera de Briska»: el juego en el navegador (las reglas, en caen-motor.js): dibujo, dedo, botones, sonido, carteles y el
// aviso al servidor de cada partida. Para el duelo queda `window.Lenera`: empezar(semilla), puntos(), estado() y ensuciar(n).
(function () {
  const raiz = document.getElementById('le'); if (!raiz) return;
  const M = window.CaenMotor, AJ = M.AJ, COLS = AJ.COLS, FILAS = AJ.FILAS, L = 40;
  const $ = id => document.getElementById(id);
  const pantalla = $('le-pantalla'), marco = $('le-marco'), lienzo = $('le-canvas'), cartel = $('le-cartel'), c = lienzo.getContext('2d'), cs = $('le-sigue').getContext('2d');
  const PRUEBA = +raiz.dataset.prueba || 25, PENDIENTE = 'le-pendiente' + (raiz.dataset.u || '');
  let mejor = +raiz.dataset.mejor || 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'le-guia', [['gira', 'Toca la leñera: el tarugo gira.'], ['mueve', 'Ahora arrástralo de lado.'], ['suelta', 'Latigazo hacia abajo (o ⤓) y al suelo.'], ['fila', 'Fila entera, a la estufa. Si se apaga, me hielo.', 4000]], 'rusia');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 9000)) return; charlaT = Date.now(); K.globo(marco, 'rusia', K.uno(frases), 2400, animo); };
  const tiembla = () => { lienzo.classList.remove('mm-tiembla'); void lienzo.offsetWidth; lienzo.classList.add('mm-tiembla'); };

  // ---------- sonido: una balalaica de juguete ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('le-mudo') === '1'; } catch { }
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .22, 'triangle', .1, i * .08));
  const SON = { mueve: () => nota(330, .05, 'square', .025), gira: () => nota(494, .07), golpe: () => nota(110, .12, 'sine', .14), asienta: () => nota(150, .08, 'sine', .08),
    lineas: n => arpegio([440, 523, 659, 880, 988].slice(0, Math.min(5, n + 1))), nieve: () => nota(220, .4, 'sine', .1), nivel: () => arpegio([523, 659, 784, 1047]), llena: () => arpegio([392, 330, 262, 196]), reto: () => arpegio([440, 554, 659, 880, 1109]) };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, enviada = true, hito = false, aviso = null, chispas = [];
  const tecla = {};

  // ---------- dibujo: tarugos pintados (negro, rojo y oro) en una pared de troncos, y la ventana con nieve ----------
  const PINTA = [['#c0392b', '#7d1f16'], ['#e2a020', '#8d5d08'], ['#2f7d4f', '#17472b'], ['#8e3b76', '#571f47'], ['#d4601f', '#86360b'], ['#2d5f8f', '#163553'], ['#b0303f', '#6b1521'], ['#3d7a78', '#1f4443'], ['#8a5a2f', '#4a2d14'], ['#b9d2e6', '#7895b0']];
  function tarugo(g, x, y, l, k) {
    const [a, b] = PINTA[k];
    g.fillStyle = b; g.beginPath(); g.roundRect(x + .5, y + .5, l - 1, l - 1, l * .2); g.fill();
    g.fillStyle = a; g.beginPath(); g.roundRect(x + l * .1, y + l * .07, l * .8, l * .78, l * .16); g.fill();
    if (k === M.NIEVE) { g.fillStyle = '#eef6fc'; g.beginPath(); g.roundRect(x + l * .08, y + l * .05, l * .84, l * .42, l * .2); g.fill(); return; }
    if (k === M.PINA) {   // la piña: escamas
      g.strokeStyle = '#f0c27a'; g.lineWidth = l * .06;
      for (let f = 0; f < 3; f++) for (let i = 0; i <= f % 2 + 1; i++) { g.beginPath(); g.arc(x + l * (.5 + (i - (f % 2 + 1) / 2) * .24), y + l * (.24 + f * .2), l * .13, .15, Math.PI - .15); g.stroke(); }
      return;
    }
    g.fillStyle = 'rgba(255,222,130,.85)';   // florecilla
    for (let i = 0; i < 5; i++) { const an = i * Math.PI * .4 + k; g.beginPath(); g.arc(x + l / 2 + Math.cos(an) * l * .16, y + l * .46 + Math.sin(an) * l * .16, l * .075, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = b; g.beginPath(); g.arc(x + l / 2, y + l * .46, l * .07, 0, Math.PI * 2); g.fill();
  }
  function medidas() {
    const k = Math.min(marco.clientWidth / (COLS * L), marco.clientHeight / (FILAS * L)), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(COLS * L * k) + 'px'; lienzo.style.height = Math.floor(FILAS * L * k) + 'px';
    lienzo.width = Math.round(COLS * L * k * dpr); lienzo.height = Math.round(FILAS * L * k * dpr);
    c.setTransform(lienzo.width / (COLS * L), 0, 0, lienzo.width / (COLS * L), 0, 0);
  }
  let hudAntes = '';
  function hud() {
    const clave = st.puntos + '|' + st.lineas + '|' + st.siguiente + '|' + st.piezas + '|' + st.fuego; if (clave === hudAntes) return; hudAntes = clave;
    $('le-puntos').textContent = st.puntos; $('le-filas').textContent = st.lineas; $('le-nivel').textContent = st.nivel;
    cs.clearRect(0, 0, 80, 44);
    const cas = M.GIROS[st.siguiente][0], xs = cas.map(v => v[0]), ys = cas.map(v => v[1]), l = 18;
    const x0 = (80 - (Math.max(...xs) - Math.min(...xs) + 1) * l) / 2 - Math.min(...xs) * l, y0 = (44 - (Math.max(...ys) - Math.min(...ys) + 1) * l) / 2 - Math.min(...ys) * l;
    for (const [x, y] of cas) tarugo(cs, x0 + x * l, y0 + y * l, l, st.siguiente);
  }
  const di = (txt, seg = 1.6) => aviso = { txt, t: seg };
  function pinta() {
    const W = COLS * L, H = FILAS * L;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#2b1a12'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < FILAS; y += 2) { c.fillStyle = y % 4 ? '#34200f' : '#3a2413'; c.beginPath(); c.roundRect(0, y * L + 2, W, L * 2 - 4, L * .6); c.fill(); }
    c.fillStyle = 'rgba(240,248,255,.35)';
    for (let i = 0; i < 40; i++) { const x = (i * 97 + Math.sin(reloj * .6 + i) * 14) % W, y = (i * 53 + reloj * (10 + i % 5 * 5)) % H; c.beginPath(); c.arc(x, y, 1 + i % 3 * .5, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = 'rgba(255,235,200,.07)'; c.lineWidth = 1;
    for (let x = 1; x < COLS; x++) { c.beginPath(); c.moveTo(x * L, 0); c.lineTo(x * L, H); c.stroke(); }
    const arde = st.borrando ? st.borrando.filas : [];
    for (let y = 0; y < FILAS; y++) for (let x = 0; x < COLS; x++) if (st.tablero[y * COLS + x]) tarugo(c, x * L, y * L, L, st.tablero[y * COLS + x] - 1);
    for (const y of arde) { const q = st.borrando.t / AJ.BORRADO; c.fillStyle = `rgba(255,${120 + Math.round(120 * q)},40,.85)`; c.fillRect(0, y * L, W, L); }
    if (st.pieza) {
      const cas = M.casillas(st.pieza), abajo = M.casillas(M.fondo(st));
      c.fillStyle = 'rgba(255,200,110,.09)'; for (const x of new Set(cas.map(v => v[0]))) c.fillRect(x * L, 0, L, H);
      c.fillStyle = 'rgba(255,200,110,.55)'; for (const x of new Set(abajo.map(v => v[0]))) c.fillRect(x * L + L * .2, (Math.max(...abajo.filter(v => v[0] === x).map(v => v[1])) + 1) * L - 4, L * .6, 3);
      c.globalAlpha = 1; for (const [x, y] of M.casillas(st.pieza)) if (y >= 0) tarugo(c, x * L, y * L, L, st.pieza.k);
    }
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; c.beginPath(); c.arc(g.x, g.y, g.r, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
    // el calor de la estufa, arriba: cuando se acaba, nieva
    const frio = st.calor < .25 && Math.sin(reloj * 10) > 0;
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, W, 7);
    c.fillStyle = frio ? '#bfe0ff' : st.calor < .25 ? '#7fb4e6' : '#ff9a2e'; c.fillRect(0, 0, W * Math.max(0, st.calor), 7);
    if (st.fuego > 1) { c.textAlign = 'right'; c.textBaseline = 'top'; c.font = '800 18px Nunito, system-ui, sans-serif'; c.fillStyle = '#ffd98a'; c.fillText('fuego ×' + st.fuego, W - 6, 12); }
    if (aviso) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 22px Nunito, system-ui, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#2b1a12'; c.strokeText(aviso.txt, W / 2, H * .3); c.fillStyle = '#ffe6a8'; c.fillText(aviso.txt, W / 2, H * .3); }
  }
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'lineas') {
        SON.lineas(e.filas.length); navigator.vibrate?.(30 * e.filas.length);
        for (const y of e.filas) for (let i = 0; i < 16; i++) chispas.push({ x: Math.random() * COLS * L, y: (y + .5) * L, vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 90, r: 1.5 + Math.random() * 2.5, vida: .4 + Math.random() * .4, t: 0, col: i % 2 ? '#ffb03a' : '#ffe27a' });
        if (e.filas.length > 1) comenta(['¡Así! Me tumbo delante y no me muevo hasta mayo.', 'Calorcito en la barriga. Sigue.', 'Se me está poniendo cara de samovar.'], 'feliz');
        else if (Math.random() < .2) comenta(['Ese tarugo lo quería yo para morderlo.', 'Muy bien apilado. Mi abuela no lo haría mejor.', 'Uno más a la estufa.'], 'feliz');
        if (e.filas.length > 2) K.confeti(marco, 30, ['#ffb03a', '#ffe27a', '#ff7a2e']);
        if (e.pina) di('¡La piña prende!'); else if (e.filas.length > 2) di('¡Menuda hoguera!');
      } else if (e.k === 'nivel') { SON.nivel(); di('Nivel ' + e.n); }
      else if (e.k === 'apagada') { di('¡La estufa se apaga! Entra nieve', 2.2); comenta(['Se me ha congelado el rabo. En serio. Mira.', '¡Cierra la puerta! Digo... quema algo.'], 'mareo', true); tiembla(); }
      else if (e.k === 'golpe') { SON.golpe(); tiembla(); navigator.vibrate?.(14); guia.paso('suelta'); }
      else if (e.k === 'llena') { SON.llena(); navigator.vibrate?.(120); fase = 'final'; acaba(); }
      else SON[e.k]?.();
    }
    st.ev.length = 0;
    if (!hito && st.lineas >= PRUEBA) { hito = true; if (mejor < PRUEBA) { SON.reto(); di(`¡${PRUEBA} filas! Reto superado`, 2.4); } }
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora;
    if (fase !== 'pausa') {
      reloj += dt;
      for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 160 * dt; } chispas = chispas.filter(g => g.t < g.vida);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
    }
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && fase === 'juego') {
        for (const k in tecla) if ((tecla[k] -= AJ.DT) <= 0) { tecla[k] = k === 'baja' ? .05 : .07; M.manda(st, k); }
        M.paso(st); acum -= AJ.DT; eventos();
      }
      hud();
    }
    pinta();
  }
  function manda(a) {
    if (fase !== 'juego' || !M.manda(st, a)) return;
    if (a === 'gira') guia.paso('gira'); else if (a === 'izq' || a === 'der') guia.paso('mueve');
    eventos(); hud();
  }

  // ---------- partidas y carteles ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? (Math.random() * 2 ** 31) | 0 }); fase = 'juego'; acum = 0; enviada = false; hito = false; aviso = null; chispas = []; hudAntes = '';
    for (const k in tecla) delete tecla[k];
    cartel.hidden = true; hud(); K.callaGlobo(marco); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('le-jugando'); medidas(); nueva(semilla); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  const empezada = () => st && !enviada && st.puntos > 0;
  function sal() {
    if (empezada()) envia(1);
    cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('le-jugando');
    setTimeout(() => location.reload(), 250);
  }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; for (const k in tecla) delete tecla[k]; muestra('<h2>Pausa</h2><p>La estufa espera.</p><button type="button" class="le-boton" data-va="sigue">Seguir</button><button type="button" class="le-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="le-otro" data-va="sal">Salir</button>'); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; antes = performance.now(); }
  }
  async function manda1(p, veces) {
    for (let i = 0; i < veces; i++) {
      try {
        const r = await fetch('/Juegos/Lenera?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      await new Promise(res => setTimeout(res, 800 * (i + 1)));
    }
    return null;
  }
  async function envia(veces) {
    enviada = true;
    const p = { puntos: st.puntos, filas: st.lineas, piezas: st.piezas, seg: Math.max(1, Math.round(st.t)) };
    if (p.puntos < 1) return null;
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, veces);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    const partida = st, n = st.lineas;
    const cab = `<p class="le-sobre">Hasta el techo</p><h2><span data-cuenta>${n}</span> ${n === 1 ? 'fila' : 'filas'}</h2>${K.escena('rusia', n >= PRUEBA ? 'dormida' : 'mareo', K.uno(n >= PRUEBA ? ['Estufa llena. Briska ronca en tres idiomas.', 'Con esta leña se calienta toda Siberia y sobra para un caldo.'] : n < 5 ? ['Eso no calienta ni un bigote.', 'Briska se ha puesto dos bufandas y te mira.'] : ['La pila ha ganado. Briska exige una manta.', 'Había un hueco. Siempre hay un hueco. Briska lo vio.', 'Sepultada en leña, pero muy digna.']))}<p><b>${st.puntos}</b> puntos · nivel ${st.nivel}</p>`;
    const botones = '<button type="button" class="le-boton" data-va="otra">Otra vez</button><button type="button" class="le-otro" data-va="sal">Salir</button>';
    guia.quita(); K.callaGlobo(marco);
    if (st.puntos < 1) return muestra(cab + botones);   // una partida en blanco no se apunta
    muestra(cab + '<p>Apuntando…</p>' + botones); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    const r = await envia(3);
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta partida no cuenta: a la estufa no le salen las cuentas.' : 'Sin conexión: se apuntará la próxima vez que abras la leñera.'}</p>` + botones);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (n >= PRUEBA && mejor < PRUEBA) lineas.push('Reto de la leñera, <b>superado</b>.'); else if (Math.max(mejor, n) < PRUEBA) lineas.push(`El reto son ${PRUEBA} filas.`);
    const fiesta = r.record || (n >= PRUEBA && mejor < PRUEBA);
    mejor = Math.max(mejor, n);
    const premios = (r.briskas || []).map(b => `<p class="le-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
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

  // ---------- el dedo sobre la leñera: toque gira, arrastrar mueve, latigazo abajo suelta ----------
  let dedo = null;
  marco.addEventListener('pointerdown', e => {
    if (e.target.closest('.le-cartel') || fase !== 'juego' || dedo) return;
    e.preventDefault(); audio();
    dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), movido: false, pieza: st.piezas };
    try { marco.setPointerCapture(e.pointerId); } catch { }
  });
  marco.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id || fase !== 'juego') return;
    const paso = lienzo.clientWidth / COLS;
    if (Math.hypot(e.clientX - dedo.x0, e.clientY - dedo.y0) > 10) dedo.movido = true;
    while (Math.abs(e.clientX - dedo.x) >= paso) { const s = Math.sign(e.clientX - dedo.x); manda(s < 0 ? 'izq' : 'der'); dedo.x += s * paso; dedo.y = e.clientY; }
    // hacia abajo y despacio: fila a fila (y solo la pieza que se estaba tocando)
    if (performance.now() - dedo.t > 220) while (e.clientY - dedo.y >= paso && st.piezas === dedo.pieza) { manda('baja'); dedo.y += paso; }
  });
  marco.addEventListener('pointerup', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const d = dedo; dedo = null;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0, ms = performance.now() - d.t;
    if (!d.movido && ms < 400) manda('gira');
    else if (ms <= 300 && dy > 50 && dy > Math.abs(dx) * 1.5 && st.piezas === d.pieza) manda('suelta');
  });
  marco.addEventListener('pointercancel', () => dedo = null);
  marco.addEventListener('contextmenu', e => e.preventDefault());

  for (const b of pantalla.querySelectorAll('[data-m]')) {
    const m = b.dataset.m, repite = m === 'izq' || m === 'der' || m === 'baja';
    b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); manda(m); if (repite) tecla[m] = m === 'baja' ? .12 : .22; });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => delete tecla[m]);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { if (e.detail === 0) manda(m); });   // con el teclado
  }
  const TECLAS = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowDown: 'baja', ArrowUp: 'gira', ' ': 'suelta' };
  addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    const m = TECLAS[e.key];
    if (m) { e.preventDefault(); if (e.repeat) return; audio(); manda(m); if (m === 'izq' || m === 'der' || m === 'baja') tecla[m] = m === 'baja' ? .12 : .18; }
    else if (e.key === 'p' || e.key === 'Escape') pausa(fase === 'juego');
  });
  addEventListener('keyup', e => { const m = TECLAS[e.key]; if (m) delete tecla[m]; });
  $('le-salir').addEventListener('click', sal);
  $('le-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('le-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('le-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('pagehide', () => { if (fase !== 'fuera' && empezada()) envia(1); });
  addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('le-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Lenera = {
    partida: () => st,
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, puntos: st.puntos, filas: st.lineas, nivel: st.nivel, viva: st.estado === 'jugando' } : null),
    ensuciar: n => { if (st && fase === 'juego') M.ensucia(st, n); },
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
