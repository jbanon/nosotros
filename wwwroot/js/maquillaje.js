// «Atrapa el maquillaje» (idea y dibujos de Elsa y Miranda). La partida corre aquí; el premio de la ruleta lo sortea el servidor.
(function () {
  const raiz = document.getElementById('mq'); if (!raiz) return;
  const A = window.MaquillajeArte, D = JSON.parse(document.getElementById('mq-datos').textContent);
  const $ = id => document.getElementById(id);
  const u = raiz.dataset.u || '';
  const guarda = (k, v) => { try { localStorage.setItem(`mq-${k}-${u}`, v); } catch { } };
  const lee = k => { try { return localStorage.getItem(`mq-${k}-${u}`); } catch { return null; } };
  const azar = l => l[Math.floor(Math.random() * l.length)];
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const envia = async h => { const r = await fetch('/Juegos/Maquillaje?handler=' + h, { method: 'POST', headers: { 'RequestVerificationToken': token() } }); if (!r.ok) throw Object.assign(new Error(r.status), { estado: r.status }); return r.json(); };

  const COSAS = {
    bueno: [['pintalabios', 'Pintalabios'], ['polvos', 'Polvos compactos'], ['brocha', 'Brocha'], ['mascara', 'Máscara'], ['paleta', 'Paleta'], ['perfume', 'Perfume']],
    malo: [['zapato', 'Zapato'], ['brocoli', 'Brócoli'], ['calcetin', 'Calcetín'], ['llaves', 'Llaves'], ['taza', 'Taza']],
  };
  const DICE = {
    pintalabios: ['¡Qué rojo!', 'Morritos.'], polvos: ['¡Puf!', 'Nariz sin brillos.'], brocha: ['¡Cosquillas!', 'Brocha va.'], mascara: ['Pestañazo.', '¡Qué mirada!'], paleta: ['¡Todos los colores!', 'El verde también.'], perfume: ['Huelo a flores.', 'Fsss. Fsss.'],
    zapato: ['¡Eso no va en la cara!', 'Huele a pie.'], brocoli: ['¡Brócoli NO!', 'Puaj. Verde.'], calcetin: ['¿De quién es esto?', 'Se me ha pegado.'], llaves: ['¡Au, las llaves!', 'Alguien las estará buscando.'], taza: ['¡Mi delantal!', 'Café encima, no.'],
  };

  // ---------- qué cae (pestaña Objetos) ----------
  let fuera = new Set();
  try { fuera = new Set(JSON.parse(lee('fuera') || '[]')); } catch { }
  const activos = tipo => { const l = COSAS[tipo].map(x => x[0]).filter(id => !fuera.has(id)); return l.length ? l : [COSAS[tipo][0][0]]; };

  function mini(id, lado) {
    const cv = document.createElement('canvas'); cv.width = cv.height = lado; cv.setAttribute('aria-hidden', 'true');
    A.cosa(cv.getContext('2d'), id, lado / 2, lado / 2, lado * .9); return cv;
  }
  function pintaObjetos() {
    for (const tipo of ['bueno', 'malo']) {
      const caja = raiz.querySelector(`[data-lista="${tipo}"]`); caja.textContent = '';
      for (const [id, nombre] of COSAS[tipo]) {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', !fuera.has(id));
        b.append(mini(id, 104), nombre);
        b.onclick = () => {
          if (!fuera.has(id) && activos(tipo).length <= 1) return;   // siempre queda uno
          fuera.has(id) ? fuera.delete(id) : fuera.add(id);
          guarda('fuera', JSON.stringify([...fuera])); pintaObjetos();
        };
        caja.append(b);
      }
      const ley = $('mq-ley-' + tipo); ley.textContent = ''; activos(tipo).forEach(id => ley.append(mini(id, 52)));
    }
    raiz.querySelectorAll('[data-dibujo]').forEach(cv => { const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); A.cosa(c, cv.dataset.dibujo, 40, 40, 72); });
  }

  // ---------- pestañas, dificultad y neceser ----------
  raiz.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    raiz.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-selected', x === b));
    raiz.querySelectorAll('[data-s]').forEach(s => s.hidden = s.dataset.s !== b.dataset.p);
  });
  const pestana = p => raiz.querySelector(`[data-p="${p}"]`).click();
  let modo = lee('modo') === 'normal' ? 'normal' : 'dificil';
  const marcaModo = () => raiz.querySelectorAll('[data-modo]').forEach(b => { b.classList.toggle('on', b.dataset.modo === modo); b.setAttribute('aria-pressed', b.dataset.modo === modo); });
  raiz.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => { modo = b.dataset.modo; guarda('modo', modo); marcaModo(); });

  const fecha = f => f.replace(/^(\d+)-(\d+)-(\d+) (.*)$/, '$3/$2/$1 · $4');
  function pintaNeceser() {
    $('mq-puntos').textContent = D.puntos; $('mq-euros').textContent = (D.puntos / D.porEuro).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; $('mq-ganadas').textContent = D.ganadas; $('mq-ganadas-txt').textContent = D.ganadas === 1 ? 'partida ganada' : 'partidas ganadas';
    const combo = +lee('combo') || 0; $('mq-combo').textContent = combo > 1 ? `Tu mejor racha: ${combo} aciertos seguidos.` : '';
    const l = $('mq-historial'); l.textContent = '';
    for (const p of D.historial) { const li = document.createElement('li'); const a = document.createElement('span'), b = document.createElement('b'); a.textContent = fecha(p.f); b.textContent = `+${p.p}`; li.append(a, b); l.append(li); }
    if (!D.historial.length) { const li = document.createElement('li'); li.textContent = 'Todavía no hay premios. La ruleta está esperando.'; l.append(li); }
    $('mq-borrar').hidden = !D.historial.length;
    $('mq-tiradas').textContent = D.quedan > 0 ? `Hoy te ${D.quedan === 1 ? 'queda 1 tirada' : `quedan ${D.quedan} tiradas`} de ruleta.` : `Hoy ya has girado la ruleta ${D.tiradas} veces. Puedes seguir jugando; mañana vuelve.`;
  }
  $('mq-borrar').onclick = async () => { if (!confirm('¿Vaciar el historial de premios? Los puntos se quedan.')) return; try { await envia('Borrar'); D.historial = []; pintaNeceser(); } catch { alert('No se ha podido. Prueba otra vez.'); } };

  // ---------- sonido y vibración ----------
  let ac = null, mudo = lee('mudo') === '1';
  function tono(f, dur = .12, tipo = 'sine', ret = 0, vol = .09, hasta = 0) {
    if (mudo) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + ret, o = ac.createOscillator(), g = ac.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
    } catch { }
  }
  const SON = {
    bien: n => { tono(620 + Math.min(n, 15) * 30, .09, 'sine'); tono(930 + Math.min(n, 15) * 30, .14, 'triangle', .06); },
    mal: () => tono(240, .28, 'sawtooth', 0, .07, 90),
    combo: () => [784, 988, 1175, 1568].forEach((f, i) => tono(f, .16, 'triangle', i * .07)),
    ayuda: () => { tono(440, .3, 'sine', 0, .08, 1320); tono(1320, .2, 'sine', .25, .06); },
    escudo: () => tono(300, .22, 'square', 0, .05, 700),
    fiesta: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(f, .22, 'triangle', i * .11)),
    tic: () => tono(1700, .03, 'square', 0, .03),
  };
  const vibra = p => { if (!mudo) try { navigator.vibrate?.(p); } catch { } };
  const pintaMudo = () => { $('mq-mudo').classList.toggle('callado', mudo); $('mq-mudo').setAttribute('aria-pressed', mudo); };
  $('mq-mudo').onclick = () => { mudo = !mudo; guarda('mudo', mudo ? '1' : '0'); pintaMudo(); };

  // ---------- la partida ----------
  const pantalla = $('mq-pantalla'), marco = $('mq-marco'), lienzo = $('mq-lienzo'), cartel = $('mq-cartel'), c = lienzo.getContext('2d');
  const W = 360; let H = 560, escala = 1, J = null, raf = 0, antes = 0;
  const SUELO = () => H - 14;

  function ajusta() {
    const r = marco.getBoundingClientRect(); if (!r.width || !r.height) return;
    H = Math.max(440, Math.min(720, Math.round(W * (r.height - 6) / (r.width - 6))));
    escala = Math.min((r.width - 6) / W, (r.height - 6) / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    lienzo.style.width = W * escala + 'px'; lienzo.style.height = H * escala + 'px';
    lienzo.width = Math.round(W * escala * dpr); lienzo.height = Math.round(H * escala * dpr);
    c.setTransform(escala * dpr, 0, 0, escala * dpr, 0, 0);
  }
  addEventListener('resize', () => { if (!pantalla.hidden) ajusta(); });

  function nueva() {
    J = {
      n: 0, max: 0, racha: 0, x: W / 2, destino: W / 2, caen: [], chispas: [], textos: [], t: 0, hueco: .5, animo: 'normal', animoT: 0, salto: 0,
      calcetin: 0, mancha: 0, iman: 0, soplo: 0, escudo: false, temblor: 0, parada: false, fin: false, meta: false, apuntado: 0, desde: Date.now(), dice: null, proximaAyuda: 6,
    };
    cartel.hidden = true; $('mq-n').textContent = '0';
    J.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    registra(J).catch(() => { });
  }
  /** Avisa al servidor de que la partida ha empezado; la cuenta del móvil arranca cuando él contesta, no antes. */
  async function registra(partida) { await envia('Empezar&p=' + partida.id); partida.desde = Date.now(); }
  function empieza() {
    pantalla.hidden = false; document.documentElement.classList.add('mq-jugando'); window.sueltaFoco?.();
    pintaObjetos(); ajusta(); nueva(); antes = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(bucle);
    tono(660, .1); tono(990, .14, 'sine', .1);
  }
  /** Lo que se guarda en Récords: el máximo de la partida, al salir de la ruleta, al terminar y al cerrar la página. */
  async function apunta() {
    if (!J || J.max < 1 || J.max <= J.apuntado) return;
    J.apuntado = J.max;
    // sin marcaJuego: aquí hace falta saber cuándo se cierra el dado, para que no salga encima de una partida en marcha
    try {
      const r = await fetch('/Juegos/Records?handler=Apuntar', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify({ juego: 'maquillaje', valor: J.max, exito: J.max >= D.meta }) });
      const j = r.ok ? await r.json() : null;
      if (j?.dado) await window.dadoBriska?.(j.dado);
    } catch { }
  }
  function sal() {
    apunta(); J = null; cancelAnimationFrame(raf); clearTimeout(esperaMeta);
    pantalla.hidden = true; cartel.hidden = true; document.documentElement.classList.remove('mq-jugando'); pintaNeceser();
  }
  addEventListener('pagehide', () => { apunta(); });

  // ---- lo que cae ----
  function suelta() {
    J.proximaAyuda--;
    let tipo, id;
    if (J.proximaAyuda <= 0) { tipo = 'ayuda'; id = azar(['espejo', 'secador', 'lazo'].filter(a => a !== 'lazo' || !J.escudo)); J.proximaAyuda = 9 + Math.floor(Math.random() * 7); }
    else if (Math.random() < .05) { tipo = 'oro'; id = azar(activos('bueno')); }
    else { tipo = Math.random() < .58 ? 'bueno' : 'malo'; id = azar(activos(tipo)); }
    const dificil = modo === 'dificil';
    const v = (dificil ? 165 + Math.min(J.n, 40) * 6.5 : 150) * (tipo === 'oro' ? 1.25 : 1) * (.9 + Math.random() * .2);
    const x = 30 + Math.random() * (W - 60);
    J.caen.push({ tipo, id, x, x0: x, y: -30, v, fase: Math.random() * 7, vaiven: dificil ? 14 + Math.min(J.n, 30) : 0, giro: (Math.random() - .5) * .5, emp: 0 });
  }

  const polvo = (x, y, color, n = 14, fuerza = 150) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = (.3 + Math.random()) * fuerza; J.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, vida: .5 + Math.random() * .5, t: 0, color, r: 2 + Math.random() * 4, estrella: Math.random() < .4 }); } };
  const texto = (x, y, t, color, tam = 20) => J.textos.push({ x, y, t: 0, texto: t, color, tam });
  const animo = (a, s) => { J.animo = a; J.animoT = s; };
  const di = t => J.dice = { texto: t, t: 1.6 };

  function atrapa(o) {
    const y = SUELO() - 100;
    if (o.tipo === 'ayuda') {
      SON.ayuda(); vibra(25); animo('contenta', .8); polvo(o.x, y, '#8fd0ff', 20);
      if (o.id === 'espejo') { J.iman = 5; texto(W / 2, H * .34, '¡Espejito, imán!', '#8fe0ff', 26); }
      else if (o.id === 'secador') { J.soplo = 5; texto(W / 2, H * .34, '¡Secador a tope!', '#8fe0ff', 26); }
      else { J.escudo = true; texto(W / 2, H * .34, '¡Lazo protector!', '#ff9ec4', 26); }
      return;
    }
    if (o.tipo === 'malo') {
      if (J.escudo) { J.escudo = false; SON.escudo(); vibra(20); polvo(o.x, y, '#ff5d9e', 24, 200); texto(J.x, y - 40, '¡El lazo lo para!', '#ff9ec4', 18); return; }
      J.n = Math.max(0, J.n - 1); J.racha = 0; J.temblor = .3; SON.mal(); vibra([40, 30, 40]); polvo(o.x, y, '#9fbf5a', 10, 110); texto(o.x, y, '−1', '#ff8080', 28); di(azar(DICE[o.id]));
      animo(o.id === 'brocoli' ? 'asco' : o.id === 'zapato' || o.id === 'llaves' ? 'mareo' : 'triste', 1.1);
      if (o.id === 'calcetin') J.calcetin = 1.6;
      if (o.id === 'taza') J.mancha = 2.5;
    } else {
      const vale = o.tipo === 'oro' ? 3 : 1;
      J.n += vale; J.racha++;
      if (J.racha > (+lee('combo') || 0)) guarda('combo', J.racha); J.salto = .35; animo('contenta', .7); SON.bien(J.n); vibra(12);
      polvo(o.x, y, o.tipo === 'oro' ? '#ffd23f' : azar(['#ff8fb8', '#f4cf6a', '#c9a0f0']), o.tipo === 'oro' ? 34 : 14);
      texto(o.x, y, '+' + vale, o.tipo === 'oro' ? '#ffd23f' : '#8dffb0', o.tipo === 'oro' ? 34 : 26);
      if (o.tipo === 'oro') di('¡DORADO!'); else if (Math.random() < .4) di(azar(DICE[o.id]));
      if (J.racha % 5 === 0) { SON.combo(); vibra([20, 30, 20, 30, 40]); texto(W / 2, H * .42, `¡COMBO ×${J.racha}!`, '#ffd76a', 34); polvo(J.x, y - 30, '#fff6c4', 40, 240); }
    }
    J.max = Math.max(J.max, J.n); $('mq-n').textContent = J.n;
    if (J.n >= D.meta && !J.meta) meta();
  }

  function paso(dt) {
    J.t += dt; J.hueco -= dt;
    if (J.hueco <= 0) { suelta(); J.hueco = (modo === 'dificil' ? Math.max(.42, .8 - J.n * .014) : .85) * (.75 + Math.random() * .5); }
    const dir = (window.teclaDir?.() || 0) + teclaAD;
    if (dir) J.destino = J.x + Math.sign(dir) * 40;
    J.destino = Math.max(40, Math.min(W - 40, J.destino));
    const d = J.destino - J.x, vmax = 620 * dt;
    J.x += Math.max(-vmax, Math.min(vmax, d));
    J.incl = Math.max(-.12, Math.min(.12, d / 300));
    for (const k of ['animoT', 'calcetin', 'mancha', 'iman', 'soplo', 'temblor', 'salto']) J[k] = Math.max(0, J[k] - dt);
    if (!J.animoT) J.animo = J.n >= D.meta ? 'contenta' : 'normal';
    if (J.dice && (J.dice.t -= dt) <= 0) J.dice = null;
    const boca = SUELO() - 92;
    for (const o of J.caen) {
      o.y += o.v * dt;
      const bueno = o.tipo === 'bueno' || o.tipo === 'oro';
      if (J.iman && bueno && o.y > 40) o.x0 += (J.x - o.x0) * Math.min(1, dt * 3.2);
      if (J.soplo && o.tipo === 'malo' && o.y > 60) o.emp += (o.x0 + o.emp < J.x ? -1 : 1) * 260 * dt;
      o.x = o.x0 + o.emp + Math.sin(J.t * 3 + o.fase) * o.vaiven;
      if (o.tipo !== 'malo' || !J.soplo) o.x = Math.max(16, Math.min(W - 16, o.x));
      if (!o.fuera && o.y > boca - 34 && o.y < boca + 52 && Math.abs(o.x - J.x) < 46) { o.fuera = true; atrapa(o); if (!J || J.parada) return; }
      else if (o.y > H + 40 || o.x < -40 || o.x > W + 40) o.fuera = true;
    }
    J.caen = J.caen.filter(o => !o.fuera);
  }
  function efectos(dt) {
    for (const p of J.chispas) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 280 * dt; }
    J.chispas = J.chispas.filter(p => p.t < p.vida);
    for (const t of J.textos) { t.t += dt; t.y -= 36 * dt; }
    J.textos = J.textos.filter(t => t.t < 1.1);
  }

  // ---- pintar ----
  function tocador() {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4a1540'); g.addColorStop(1, '#2a0c2e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.035)'; for (let x = 8; x < W; x += 36) c.fillRect(x, 0, 14, H);
    // el espejo del tocador, con una bombilla por cada punto que falta para la meta
    const x0 = 24, x1 = W - 24, y0 = 26, y1 = H - 96, r = 90;
    c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0 + r); c.arcTo(x0, y0, x0 + r, y0, r); c.lineTo(x1 - r, y0); c.arcTo(x1, y0, x1, y0 + r, r); c.lineTo(x1, y1); c.closePath();
    const e = c.createLinearGradient(0, y0, W, y1); e.addColorStop(0, '#6d3a6e'); e.addColorStop(.5, '#8a5a92'); e.addColorStop(1, '#5a2c62'); c.fillStyle = e; c.fill();
    c.lineWidth = 10; c.strokeStyle = '#c9962a'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffe39a'; c.stroke();
    c.save(); c.globalAlpha = .12; c.strokeStyle = '#fff'; c.lineWidth = 18; c.beginPath(); c.moveTo(60, 190); c.lineTo(150, 70); c.moveTo(70, 250); c.lineTo(110, 196); c.stroke(); c.restore();
    const luces = Math.min(J.n, D.meta), lado = y1 - y0 - r - 20;
    for (let i = 0; i < D.meta; i++) {
      // se encienden de abajo arriba, alternando lados; la última, arriba en el centro
      const izq = i % 2 === 0, k = Math.floor(i / 2);
      let x, y;
      if (i === D.meta - 1) { x = W / 2; y = y0; } else if (k < 4) { x = izq ? x0 : x1; y = y1 - 20 - k * lado / 4; }
      else { const a = [[36, 62], [68, 36], [118, y0]][k - 4]; x = izq ? a[0] : W - a[0]; y = a[1]; }
      const on = i < luces;
      if (on) { const h = c.createRadialGradient(x, y, 2, x, y, 22); h.addColorStop(0, 'rgba(255,236,150,.9)'); h.addColorStop(1, 'rgba(255,236,150,0)'); c.fillStyle = h; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); }
      c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = on ? '#fff6c4' : '#5c4a58'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#8a6a20'; c.stroke();
    }
    // la encimera, con sus frascos
    c.fillStyle = '#7a3f2a'; c.fillRect(0, H - 40, W, 40); c.fillStyle = '#f4cf6a'; c.fillRect(0, H - 40, W, 4);
    [['#e0518c', 14, 26], ['#8fd0ff', 32, 18], ['#c9a0f0', 326, 24], ['#f4cf6a', 344, 16]].forEach(([col, x, h]) => { c.fillStyle = col; c.fillRect(x - 6, H - 40 - h, 12, h); c.fillStyle = '#fff6'; c.fillRect(x - 3, H - 36 - h, 3, h - 8); });
  }
  function pinta() {
    c.save();
    if (J.temblor) c.translate((Math.random() - .5) * 14 * J.temblor / .3, (Math.random() - .5) * 8 * J.temblor / .3);
    tocador();
    const y = SUELO();
    for (const o of J.caen) {
      const halo = o.tipo === 'malo' ? '#ff4d4d' : o.tipo === 'oro' ? '#ffd23f' : o.tipo === 'ayuda' ? '#6fd4ff' : '#4ade80';
      A.cosa(c, o.id, o.x, o.y, o.tipo === 'oro' ? 62 : 50, { giro: o.giro + Math.sin(J.t * 3 + o.fase) * .18, halo, oro: o.tipo === 'oro' });
      if (o.tipo === 'oro') A.estrella(c, o.x + 24, o.y - 22, 8 + Math.sin(J.t * 12) * 3, '#fff');
    }
    if (J.iman) { c.save(); c.strokeStyle = 'rgba(143,224,255,.7)'; c.lineWidth = 3; c.setLineDash([8, 10]); c.lineDashOffset = -J.t * 60; c.beginPath(); c.arc(J.x, y - 76, 90, 0, 7); c.stroke(); c.restore(); }
    if (J.soplo) { c.save(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, ox = J.x + s * (60 + (J.t * 190 + i * 37) % 110), oy = y - 150 + i * 22; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + s * 26, oy - 4); c.stroke(); } c.restore(); }
    const salto = Math.sin(J.salto / .35 * Math.PI) * 18;
    A.briska(c, J.x, y, 1, { animo: J.animo, maq: Math.min(5, Math.floor(J.n / (D.meta / 5))), t: J.t, salto, inclina: J.incl || 0, calcetin: J.calcetin > 0, mancha: J.mancha > 0 });
    if (J.escudo) { c.save(); c.strokeStyle = 'rgba(255,110,170,.85)'; c.lineWidth = 3; c.beginPath(); c.ellipse(J.x, y - 76 - salto, 66, 84, 0, 0, 7); c.stroke(); c.restore(); A.cosa(c, 'lazo', J.x + 52, y - 148 - salto, 30); }
    for (const p of J.chispas) { c.globalAlpha = 1 - p.t / p.vida; if (p.estrella) A.estrella(c, p.x, p.y, p.r * 2, p.color); else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (J.dice && !J.fin) {
      c.font = '800 14px Nunito, system-ui, sans-serif';
      const w = c.measureText(J.dice.texto).width + 22, bx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, J.x)), by = y - 190 - salto;
      A.caja(c, bx - w / 2, by - 15, w, 30, 15); c.fillStyle = '#fff4f8'; c.fill(); c.beginPath(); c.moveTo(J.x - 6, by + 14); c.lineTo(J.x, by + 24); c.lineTo(J.x + 6, by + 14); c.fill();
      c.fillStyle = '#3b1027'; c.fillText(J.dice.texto, bx, by + 1);
    }
    for (const t of J.textos) {
      c.globalAlpha = Math.min(1, (1.1 - t.t) * 2.5);
      c.font = `900 ${Math.round(t.tam * Math.min(1, .5 + t.t * 4))}px Nunito, system-ui, sans-serif`;
      c.lineWidth = 5; c.strokeStyle = '#2a0c2e'; c.strokeText(t.texto, t.x, t.y); c.fillStyle = t.color; c.fillText(t.texto, t.x, t.y);
    }
    c.restore();
  }

  function bucle(ms) {
    if (!J) return;
    raf = requestAnimationFrame(bucle);
    try {
      const dt = antes ? Math.min(.05, (ms - antes) / 1000) : .016; antes = ms;
      if (!J.parada) paso(dt);
      if (!J) return;
      if (!J.parada || J.fin) efectos(dt);
      if (J.fin) { J.t += dt; J.salto = J.salto > dt ? J.salto - dt : .35; }
      pinta();
    } catch (e) { console.error('maquillaje', e); }
  }

  // ---- controles ----
  const apunta_x = e => { if (!J || J.parada) return; const r = lienzo.getBoundingClientRect(); J.destino = (e.clientX - r.left) / escala; };
  lienzo.addEventListener('pointerdown', e => { e.preventDefault(); try { lienzo.setPointerCapture(e.pointerId); } catch { } apunta_x(e); });
  lienzo.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) apunta_x(e); });
  let teclaAD = 0; const ad = new Set();
  const miraAD = () => teclaAD = (ad.has('d') ? 1 : 0) - (ad.has('a') ? 1 : 0);
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'a' || k === 'd') { ad.add(k); miraAD(); } if (!pantalla.hidden && (k === 'arrowleft' || k === 'arrowright')) e.preventDefault(); });
  addEventListener('keyup', e => { ad.delete(e.key.toLowerCase()); miraAD(); });
  addEventListener('blur', () => { ad.clear(); miraAD(); });

  // ---------- carteles ----------
  function panel(...hijos) { cartel.textContent = ''; cartel.append(...hijos); cartel.hidden = false; cartel.scrollTop = 0; }
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const boton = (txt, fn, cls = 'mq-boton') => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const botones = (...b) => { const d = el('div', null, 'mq-botones'); d.append(...b); return d; };

  function pausa() {
    if (!J || J.parada) return;
    J.parada = true;
    panel(el('h2', 'Descanso'), el('p', 'La mascarilla se está secando.'), botones(
      boton('Seguir', sigue), boton('Terminar la partida', sal, 'mq-otro')));
  }
  function sigue() { if (!J) return; cartel.hidden = true; J.parada = false; antes = 0; window.sueltaFoco?.(); }
  $('mq-pausa').onclick = () => J?.parada ? (J.fin ? null : sigue()) : pausa();
  $('mq-salir').onclick = sal;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });

  // ---------- la meta y la ruleta ----------
  let esperaMeta = 0;
  function meta() {
    J.meta = true; SON.fiesta(); vibra([60, 40, 60, 40, 120]);
    J.parada = true; J.fin = true; J.caen = []; J.animo = 'contenta'; J.animoT = 99; J.calcetin = J.mancha = 0; J.dice = null;
    for (let i = 0; i < 6; i++) polvo(40 + Math.random() * 280, 80 + Math.random() * 260, azar(['#ff8fb8', '#ffd23f', '#c9a0f0', '#8fd0ff']), 18, 220);
    texto(W / 2, H * .3, '¡GUAPÍSIMA!', '#ffd76a', 44);
    panel(el('h2', '¡Guapísima!'), el('p', 'Preparando la ruleta…'));
    cartel.hidden = true;
    const partida = J;
    // el servidor pide que la partida lleve un rato empezada: si ha ido muy deprisa, se espera lo que falte
    const falta = Math.max(1700, D.segundos * 1000 + 2500 - (Date.now() - partida.desde));
    setTimeout(() => { if (J === partida) panel(el('h2', '¡Guapísima!'), el('p', 'Preparando la ruleta…')); }, 1700);
    esperaMeta = setTimeout(() => pide(partida), falta);
  }
  async function pide(partida, repetida) {
    if (J !== partida) return;
    try {
      const r = await envia('Meta&p=' + partida.id);
      if (J !== partida) return;
      D.puntos = r.puntos; D.ganadas = r.ganadas; D.quedan = r.quedan;
      if (r.premio == null) return sinTiradas();
      D.historial.unshift({ f: r.fecha, p: r.premio });
      ruleta(r.premio);
    } catch (e) {
      if (J !== partida) return;
      // 400: el servidor no tiene apuntada esta partida (se empezó sin cobertura): se apunta ahora y se espera lo que pide
      if (e.estado === 400 && !repetida) {
        try {
          await registra(partida);
          if (J !== partida) return;
          panel(el('h2', '¡Guapísima!'), el('p', 'La ruleta se está calentando. Un momentito…'), botones(boton('Seguir sin ruleta', seguir, 'mq-otro')));
          esperaMeta = setTimeout(() => { if (J === partida && !cartel.hidden) pide(partida, true); }, D.segundos * 1000 + 2500);
          return;
        } catch { }
      }
      if (e.estado === 400) return panel(el('h2', '¡Guapísima!'), el('p', 'Esta partida no se ha podido apuntar para la ruleta. La próxima, sí.'), botones(boton('Seguir jugando', seguir), boton('Partida nueva', otra, 'mq-otro')));
      panel(el('h2', '¡Guapísima!'), el('p', 'La ruleta no contesta. Comprueba la conexión.'), botones(boton('Probar otra vez', () => { panel(el('p', 'Probando…')); pide(partida, repetida); }), boton('Seguir jugando', seguir, 'mq-otro')));
    }
  }

  async function seguir() {
    const partida = J; if (!partida) return;
    clearTimeout(esperaMeta); cartel.hidden = true; await apunta();
    if (J !== partida) return;
    J.fin = J.parada = false; antes = 0; J.animoT = 0; J.hueco = .8; window.sueltaFoco?.();
  }
  async function otra() {
    const partida = J; if (!partida) return;
    cartel.hidden = true; await apunta();
    if (J !== partida) return;
    nueva(); window.sueltaFoco?.();
  }
  const finales = () => botones(boton('Seguir jugando', seguir), boton('Partida nueva', otra, 'mq-otro'), boton('Ver mi neceser', () => { sal(); pestana('neceser'); }, 'mq-otro'));

  function sinTiradas() {
    panel(el('h2', '¡Guapísima!'), neceser(), el('p', `Hoy ya has girado la ruleta ${D.tiradas} veces. La partida cuenta igual como ganada, y puedes seguir jugando.`), finales());
  }
  function neceser() {
    const cv = document.createElement('canvas'); cv.width = 660; cv.height = 310; cv.style.width = '290px'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Briska antes y después de maquillarse, con el neceser lleno');
    const g = cv.getContext('2d');
    A.briska(g, 70, 268, 1.05, { maq: 0, t: 1 });
    g.font = '800 24px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#8a1f4e'; g.fillText('antes', 70, 302); g.fillText('después', 260, 302);
    g.translate(140, 0); g.lineWidth = 6; g.strokeStyle = '#8a1f4e';
    A.caja(g, 250, 60, 250, 110, 24); g.fillStyle = '#f7a8c8'; g.fill(); g.stroke();
    activos('bueno').slice(0, 6).forEach((id, i) => A.cosa(g, id, 285 + (i % 3) * 90, i < 3 ? 140 : 180, 100, { giro: (i - 2) * .12 }));
    A.caja(g, 236, 184, 278, 100, 24); g.fillStyle = '#e0518c'; g.fill(); g.stroke();
    g.fillStyle = '#f4cf6a'; g.fillRect(240, 204, 270, 10); g.beginPath(); g.arc(375, 210, 16, 0, 7); g.fill(); g.stroke();
    A.briska(g, 120, 278, 1.6, { animo: 'contenta', maq: 5, t: 1 });
    return cv;
  }

  function ruleta(premio) {
    const gajos = [...D.premios, ...D.premios], N = gajos.length, paso = Math.PI * 2 / N;
    const COL = ['#e0518c', '#f4cf6a', '#9b59b6', '#35b5c9', '#f08a3c'];
    const cv = document.createElement('canvas'); cv.width = cv.height = 560; cv.style.width = 'min(250px, 72vw)'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ruleta de premios, de 5 a 25 puntos');
    const g = cv.getContext('2d');
    const dibuja = (ang, punta = 0) => {
      g.clearRect(0, 0, 560, 560); g.save(); g.translate(280, 290);
      gajos.forEach((p, i) => {
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 250, ang + i * paso, ang + (i + 1) * paso); g.closePath(); g.fillStyle = COL[i % COL.length]; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff4f8'; g.stroke();
        g.save(); g.rotate(ang + (i + .5) * paso); g.fillStyle = '#2a0c2e'; g.font = '900 46px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p, 180, 0); g.restore();
      });
      g.lineWidth = 16; g.strokeStyle = '#d9a520'; g.beginPath(); g.arc(0, 0, 254, 0, 7); g.stroke();
      for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; g.fillStyle = (i + Math.floor(ang * 3)) % 2 ? '#fff6c4' : '#8a5a00'; g.beginPath(); g.arc(Math.cos(a) * 254, Math.sin(a) * 254, 6, 0, 7); g.fill(); }
      g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fillStyle = '#fff4f8'; g.fill(); g.lineWidth = 8; g.stroke();
      A.cosa(g, 'lazo', 0, 2, 82);
      g.restore();
      g.save(); g.translate(280, 30); g.rotate(punta); g.beginPath(); g.moveTo(-28, -24); g.lineTo(28, -24); g.lineTo(0, 44); g.closePath(); g.fillStyle = '#b4245f'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    };
    dibuja(-Math.PI / 2);
    const titulo = el('h2', '¡A la ruleta!'), nota = el('p', 'Siempre toca algo.'), partida = J;
    const girar = boton('¡Girar!', () => {
      girar.disabled = true; girar.textContent = 'Girando…';
      const cuales = gajos.map((p, i) => p === premio ? i : -1).filter(i => i >= 0), i = azar(cuales);
      // que el gajo elegido quede bajo la flecha (arriba), con alguna vuelta de más
      const fin = -Math.PI / 2 - (i + .2 + Math.random() * .6) * paso + Math.PI * 2 * 6, ini = -Math.PI / 2, dur = 5200;
      let t0 = 0, ultimo = 0, golpe = 0;
      const gira = ms => {
        if (J !== partida) return;
        t0 = t0 || ms; const k = Math.min(1, (ms - t0) / dur), ang = ini + (fin - ini) * (1 - Math.pow(1 - k, 3.4));
        const n = Math.floor((ang - ini) / paso); if (n !== ultimo) { ultimo = n; golpe = .35; SON.tic(); vibra(4); }
        golpe *= .85; dibuja(ang, -golpe);
        if (k < 1) requestAnimationFrame(gira); else gana(ang);
      };
      requestAnimationFrame(gira);
    });
    const confeti = () => {
      const capa = document.createElement('canvas'); capa.width = W; capa.height = 640; capa.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
      marco.append(capa); const k = capa.getContext('2d');
      const p = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * 300, v: 140 + Math.random() * 200, a: Math.random() * 7, col: azar(COL) }));
      let antes = 0, vida = 0;
      const cae = ms => {
        const dt = antes ? Math.min(.05, (ms - antes) / 1000) : .016; antes = ms; vida += dt; k.clearRect(0, 0, W, 640);
        for (const q of p) { q.y += q.v * dt; q.a += dt * 6; k.save(); k.translate(q.x + Math.sin(q.a) * 14, q.y); k.rotate(q.a); k.fillStyle = q.col; k.fillRect(-4, -7, 8, 14 * Math.abs(Math.cos(q.a)) + 3); k.restore(); }
        if (vida < 4 && J === partida) requestAnimationFrame(cae); else capa.remove();
      };
      requestAnimationFrame(cae);
    };
    const gana = () => {
      SON.fiesta(); vibra([80, 50, 160]); confeti();
      panel(el('h2', `¡+${premio} puntos!`), neceser(), el('p', `Briska lo guarda en el neceser. Llevas ${D.puntos} Puntos Compactos.` + (D.quedan > 1 ? ` Te quedan ${D.quedan} tiradas hoy.` : D.quedan ? ' Te queda otra tirada hoy.' : ' Era la última tirada de hoy.')), finales());
    };
    panel(titulo, cv, nota, botones(girar));
  }

  // ---------- arranque ----------
  const retrato = $('mq-retrato'), rc = retrato.getContext('2d');
  let tr = 0;
  function posa(ms) {
    try {
      if (pantalla.hidden && retrato.offsetParent) { rc.clearRect(0, 0, 480, 420); A.briska(rc, 240, 405, 2.4, { animo: ms % 5000 < 1200 ? 'contenta' : 'normal', maq: 2 + Math.floor(ms / 5000) % 4, t: ms / 1000 }); }
    } catch (e) { console.error('maquillaje', e); }
    tr = requestAnimationFrame(posa);
  }
  $('mq-jugar').onclick = empieza;
  A.carga(D.sprites, pintaObjetos);
  pintaObjetos(); marcaModo(); pintaNeceser(); pintaMudo(); tr = requestAnimationFrame(posa);
})();
