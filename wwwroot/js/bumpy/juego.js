// Briskabola: la partida (bucle, mandos, cámara, sonido, paneles) y la portada. Reglas en motor.js; dibujo en dibujo.js.
(() => {
  'use strict';
  const B = window.Bumpy, $ = id => document.getElementById(id), caja = $('bb-juego'); if (!B || !caja) return;
  const VW = B.VISTA.cols * B.W, VH = B.VISTA.filas * B.H;
  const canvas = $('bb-canvas'), gv = canvas.getContext('2d'), peque = document.createElement('canvas'), gp = peque.getContext('2d'), token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  peque.width = VW; peque.height = VH;
  let m = null, dib = null, nivel = null, lista = [], prueba = null, fase = 'nada', cam = { x: 0, y: 0 }, mira = 0, cara = '', raf = 0, antes = 0, sobra = 0, espera = 0, desde = 0, muertes = 0, mudo = false, cambios = false, paseo = null, acepta = 0;
  try { mudo = localStorage.getItem('bb-mudo') === '1'; } catch { }

  // ---------- Sonido (chiptune hecho aquí) ----------
  let AC = null;
  const audio = () => { try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } };
  function nota(f, dur, vol = .05, ret = 0, tipo = 'square', fin) {
    if (!AC || mudo) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  function ruido(dur, vol = .06, f = 1200) {
    if (!AC || mudo) return;
    const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / n); }
    const s = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = vol; s.connect(q); q.connect(g); g.connect(AC.destination); s.start();
  }
  const arpegio = (l, d = .07, v = .05, t = 'square') => l.forEach((f, i) => nota(f, d * 1.8, v, i * d, t));
  const ESCALA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  const TONO = { tabla: 196, galleta: 262, rampa: 220, fuego: 196, ladrillo: 147, pegajosa: 131, cojin: 330, cinta: 208, hielo: 392, gatera: 294 };
  const SON = {
    bote: e => e.tipo === 'super' ? nota(TONO[e.s], .34, .055, 0, 'square', TONO[e.s] * 4) : nota(TONO[e.s] * 1.5, .1, .045, 0, 'square', TONO[e.s]),
    super: () => nota(260, .3, .05, 0, 'square', 1000), gira: () => nota(660, .06, .03, 0, 'triangle', 880),
    coco: () => { nota(140, .09, .07, 0, 'square', 90); nota(900, .04, .02); }, choca: () => nota(120, .07, .06, 0, 'square', 80),
    coge: e => { const f = ESCALA[Math.min(9, e.van - 1)]; nota(f, .08, .05); nota(f * 1.5, .14, .05, .06); }, util: () => arpegio([880, 1175], .05, .045, 'triangle'), vida: () => arpegio([523, 659, 784, 1047, 1319], .06),
    abre: () => arpegio([392, 523, 659, 784, 1047], .09, .05, 'triangle'), cruje: () => ruido(.08, .07, 2500), rompe: () => { ruido(.2, .1, 1800); nota(300, .15, .03, 0, 'square', 90); },
    barra: e => e.abierta ? arpegio([700, 930, 1400], .05) : nota(1000, .09, .05, 0, 'square', 700), agrieta: () => ruido(.12, .12, 900), derriba: () => ruido(.4, .16, 700), apaga: () => ruido(.45, .06, 6000), gatera: () => nota(300, .22, .05, 0, 'triangle', 1500),
    muere: () => [494, 440, 392, 330, 247].forEach((f, i) => nota(f, .13, .055, i * .1)), gana: () => arpegio([523, 659, 784, 1047, 784, 1047, 1319, 1568], .1, .06),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  // ---------- Mandos ----------
  // Lo pulsado manda mientras se mantiene; un toque corto se guarda hasta que el motor lo gasta.
  const mando = { lados: new Map(), saltos: new Set(), colaDx: 0, colaUp: false };
  const soltarTodo = () => { mando.lados.clear(); mando.saltos.clear(); mando.colaDx = 0; mando.colaUp = false; pintaMandos(); };
  function lado(id, dx) { if (dx) { if (mando.lados.get(id) !== dx) { mando.lados.delete(id); mando.lados.set(id, dx); mando.colaDx = dx; arranca(); } } else mando.lados.delete(id); pintaMandos(); }
  function salto(id, si) { if (si) { if (!mando.saltos.has(id)) { mando.saltos.add(id); mando.colaUp = true; arranca(); } } else mando.saltos.delete(id); pintaMandos(); }
  const orden = () => ({ dx: [...mando.lados.values()].pop() || mando.colaDx, up: mando.saltos.size > 0 || mando.colaUp });
  function pintaMandos() { const dx = [...mando.lados.values()].pop() || 0; document.querySelectorAll('#bb-lados [data-l]').forEach(s => s.classList.toggle('si', +s.dataset.l === dx)); $('bb-salto').classList.toggle('si', mando.saltos.size > 0); }
  const deLado = (el, x) => { const r = el.getBoundingClientRect(); return x < r.left + r.width / 2 ? -1 : 1; };
  for (const el of [$('bb-lados'), $('bb-marco')]) {   // el mando de los lados y las dos mitades de la pantalla
    el.addEventListener('pointerdown', e => { if (e.target.closest('.bb-panel')) return; e.preventDefault(); audio(); if (fase === 'pausa') return pausa(false); if (fase === 'lista' && el.id === 'bb-marco') return arranca(); lado(e.pointerId, deLado(el, e.clientX)); });
    el.addEventListener('pointermove', e => { if (mando.lados.has(e.pointerId)) lado(e.pointerId, deLado(el, e.clientX)); });
  }
  $('bb-salto').addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (fase === 'pausa') return pausa(false); salto(e.pointerId, true); });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { lado(e.pointerId, 0); salto(e.pointerId, false); });
  caja.addEventListener('contextmenu', e => e.preventDefault());
  const TECLAS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }, SALTOS = ['Space', 'ArrowUp', 'KeyW'];
  window.addEventListener('keydown', e => {
    if (caja.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('bb-panel').hidden) { if (e.code === 'Escape') { e.preventDefault(); salir(); } return; }
    if (TECLAS[e.code]) { e.preventDefault(); audio(); if (fase === 'pausa') pausa(false); if (!e.repeat) lado(e.code, TECLAS[e.code]); }
    else if (SALTOS.includes(e.code)) { e.preventDefault(); audio(); if (fase === 'pausa') pausa(false); if (!e.repeat) salto(e.code, true); }
    else if (e.repeat) return;
    else if (e.code === 'KeyR') rendirse(); else if (e.code === 'KeyP' || e.code === 'Escape') pausa(); else if (e.code === 'KeyM') callar();
  });
  window.addEventListener('keyup', e => { if (TECLAS[e.code]) lado(e.code, 0); else if (SALTOS.includes(e.code)) salto(e.code, false); });
  window.addEventListener('blur', () => { soltarTodo(); if (fase === 'juego') pausa(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'juego') pausa(true); });

  // ---------- Cámara ----------
  const grande = () => m.cols * B.W > VW || m.filas * B.H > VH;
  const tope = (v, t, de) => Math.max(0, Math.min(t - de, v));
  const objetivo = (x, y) => ({ x: tope(x - VW / 2, m.cols * B.W, VW), y: tope(y - VH * .55, m.filas * B.H, VH) });
  function moverCamara(dt) {
    if (paseo) {   // al empezar un nivel grande: de la puerta a Briska
      paseo.t += dt; const k = Math.min(1, Math.max(0, (paseo.t - .5) / paseo.dur)), s = k * k * (3 - 2 * k), a = objetivo(B.cx(m.salida[0]), B.sup(m.salida[1])), b = objetivo(m.x, m.y);
      cam = { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s }; if (k >= 1) paseo = null; return;
    }
    const o = objetivo(m.x + mira * 14, m.y), k = 1 - Math.exp(-dt * 6); cam.x += (o.x - cam.x) * k; cam.y += (o.y - cam.y) * k;
  }

  // ---------- Pintar ----------
  function medir() {
    const r = $('bb-marco').getBoundingClientRect(); if (!r.width) return;
    const s = Math.min(r.width / VW, r.height / VH), dpr = window.devicePixelRatio || 1;
    canvas.style.width = Math.floor(VW * s) + 'px'; canvas.style.height = Math.floor(VH * s) + 'px';
    canvas.width = Math.round(Math.floor(VW * s) * dpr); canvas.height = Math.round(Math.floor(VH * s) * dpr);
  }
  let plano = null;
  function pintar() {
    gv.imageSmoothingEnabled = false;
    if (fase === 'pausa' && grande()) {   // en pausa se ve el nivel entero
      const w = m.cols * B.W, h = m.filas * B.H; plano ??= document.createElement('canvas'); if (plano.width !== w || plano.height !== h) { plano.width = w; plano.height = h; }
      dib.pintar(plano.getContext('2d'), 0, 0, { mira, cara });
      const s = Math.min(canvas.width / w, canvas.height / h); gv.fillStyle = '#120d1c'; gv.fillRect(0, 0, canvas.width, canvas.height); gv.drawImage(plano, (canvas.width - w * s) / 2, (canvas.height - h * s) / 2, w * s, h * s); return;
    }
    dib.pintar(gp, cam.x, cam.y, { mira, cara }); gv.drawImage(peque, 0, 0, canvas.width, canvas.height);
  }
  const reloj = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const ms = () => Math.round(m.n * B.PASO * 1000);
  let ultimoHud = '';
  function hud() {
    const h = [m.vidas, m.faltan, m.llaves, m.martillos, m.gotas, reloj(ms())].join(); if (h === ultimoHud) return; ultimoHud = h;
    $('bb-vidas').textContent = m.vidas > 5 ? '❤️×' + m.vidas : '❤️'.repeat(Math.max(0, m.vidas)) || '💔';
    $('bb-meta').textContent = m.faltan ? `🦴 ${m.total - m.faltan}/${m.total}` : '🚪 ¡abierta!'; $('bb-meta').classList.toggle('si', !m.faltan);
    $('bb-utiles').textContent = [['🔑', m.llaves], ['🔨', m.martillos], ['💧', m.gotas]].filter(([, n]) => n).map(([e, n]) => e + n).join(' ');
    $('bb-tiempo').textContent = reloj(ms());
  }
  let tRot = 0;
  function rotulo(t, seg = 2.2) { const r = $('bb-rotulo'); r.textContent = t; r.hidden = !t; clearTimeout(tRot); if (t && seg) tRot = setTimeout(() => r.hidden = true, seg * 1000); }

  // ---------- Bucle ----------
  function cuadro(t) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.1, (t - antes) / 1000 || 0); antes = t;
    if (fase === 'juego') {
      sobra += dt;
      while (sobra >= B.PASO && fase === 'juego') {
        sobra -= B.PASO; const o = orden(); B.paso(m, o);
        if (m.usoDx) mando.colaDx = 0; if (m.usoUp) mando.colaUp = false;
        if (m.dx) mira = m.dx;
        for (const e of m.ev) { SON[e.t]?.(e); dib.suceso(e); }
        if (m.ev.length) sucesos(m.ev);
      }
    }
    if (espera && (espera -= dt) <= 0) { espera = 0; trasEspera(); }
    if (fase !== 'pausa') { dib.avanzar(dt); moverCamara(dt); }
    pintar(); hud();
  }
  const MUERTES = { caida: ['¡Abajo no había nada!', '¡Al sótano!', '¡Faltaba una tabla!'], fuego: ['¡Ay, ay, ay, que quema!', '¡Sin gota no hay barbacoa!'], pinchos: ['¡Pinchazo!', '¡Eso no era un cojín!'], reinicio: ['Venga, desde el principio.'] };
  const azar = a => a[Math.floor(Math.random() * a.length)];
  function sucesos(ev) {
    for (const e of ev) {
      if (e.t === 'abre') { rotulo('¡Se ha abierto la puerta!'); vibra(30); }
      else if (e.t === 'muere') { fase = 'muerta'; cara = 'x'; muertes++; vibra([40, 40, 80]); rotulo(azar(MUERTES[e.porque] || MUERTES.caida)); soltarTodo(); espera = 1.3; }
      else if (e.t === 'gana') { fase = 'gana'; cara = 'feliz'; vibra([20, 40, 20, 40, 60]); soltarTodo(); espera = 1.1; }
      else if (e.t === 'derriba') vibra(40);
    }
  }
  function trasEspera() {
    if (fase === 'muerta') {
      if (m.vidas <= 0) return panel('Sin corazones', 'Briska se tumba un momento a recuperar el aire. Le dura poco.', 'Otra vez', () => empezar(nivel, prueba));
      // Javier (2026-12-25): al fallar, la pantalla vuelve entera (todo lo recogido y roto, como al principio); solo se conservan los corazones que quedan
      // el reloj (m.n) sigue: el tiempo cuenta también los intentos fallidos
      const v = m.vidas, n = m.n; m = B.crear(nivel); m.vidas = v; m.n = n; dib = B.crearDibujo(m); ultimoHud = ''; cara = ''; listo(nivel.pista || 'Otra vez, enterita');
    } else if (fase === 'gana') ganar();
  }
  /** Quieta en su sitio hasta que se toca algo. */
  function listo(texto = 'Toca para botar') { fase = 'lista'; desde = m.botes; sobra = 0; soltarTodo(); acepta = performance.now() + 250; rotulo(texto, 0); }
  function arranca() { if (fase === 'lista' && performance.now() > acepta) { fase = 'juego'; paseo = null; sobra = 0; rotulo(''); } else if (fase === 'lista') { mando.colaDx = 0; mando.colaUp = false; } }
  function rendirse() {
    if (fase !== 'juego') return;
    m.vidas--; muertes++; fase = 'muerta'; cara = 'x'; m.estado = 'muere'; soltarTodo(); SON.muere(); rotulo(azar(MUERTES.reinicio)); espera = .7;
  }
  function pausa(si = fase !== 'pausa') {
    if (si && fase === 'juego') { fase = 'pausa'; soltarTodo(); rotulo('Pausa', 0); } else if (!si && fase === 'pausa') { fase = 'juego'; antes = performance.now(); sobra = 0; rotulo(''); }
    $('bb-pausa').textContent = fase === 'pausa' ? '▶' : '❚❚';
  }

  // ---------- Paneles ----------
  let alSi = null, alNo = null;
  function panel(t, p, si, fSi, no = 'Salir', fNo = salir) { fase = 'panel'; rotulo(''); $('bb-panel-t').textContent = t; $('bb-panel-p').textContent = p; $('bb-panel-si').textContent = si; $('bb-panel-no').textContent = no; alSi = fSi; alNo = fNo; $('bb-panel').hidden = false; $('bb-panel-si').focus({ preventScroll: true }); }
  $('bb-panel-si').onclick = () => { $('bb-panel').hidden = true; alSi?.(); }; $('bb-panel-no').onclick = () => { $('bb-panel').hidden = true; alNo?.(); };
  async function guardar(d) {
    for (let k = 0; k < 3; k++) {
      try {
        const r = await fetch('/Juegos/Briskabola?handler=Superada', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(d) });
        if (r.status === 400) return null; if (!r.ok) throw 0; return await r.json();
      } catch { await new Promise(r => setTimeout(r, 1200)); }
    }
    return null;
  }
  async function ganar() {
    const tiempo = ms(), botes = m.botes - desde, limpio = !muertes, i = lista.findIndex(n => n.id === nivel.id), sig = !prueba && lista[i + 1];
    const cuenta = `${reloj(tiempo)}${limpio ? ` · ${botes} botes` + (nivel.botes ? (botes < nivel.botes ? ' (¡menos que nadie!)' : botes === nivel.botes ? ' (clavado)' : ` (se puede en ${nivel.botes})`) : '') : ''}`;
    if (prueba) return panel('¡Se puede!', cuenta, 'Otra vez', () => empezar(nivel, prueba), 'Volver al editor');
    panel('¡Pantalla superada!', cuenta, sig ? 'Siguiente' : 'Volver', sig ? () => empezar(sig) : salir, sig ? 'Repetir' : 'Repetir', () => empezar(nivel));
    const esta = m, r = await guardar({ id: nivel.id, ms: tiempo, botes: Math.max(1, m.botes) }); cambios = true;
    if (!r) { if (m === esta && fase === 'panel') $('bb-panel-p').textContent = cuenta + '. No se ha podido guardar: comprueba la conexión y repítela.'; return; }
    if (m === esta && fase === 'panel') {
      if (r.mundo) { $('bb-panel-t').textContent = '¡Mundo completo!'; $('bb-panel-p').textContent = `${cuenta}. Sumando tus mejores tiempos: ${reloj(r.mundo * 1000)}.`; }
      else $('bb-panel-p').textContent = cuenta + (r.mejora ? '. 🏆 ¡Tu mejor tiempo!' : r.nueva ? '' : `. Tu mejor tiempo: ${reloj(r.ms)}.`);
    }
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 900);
  }

  // ---------- Empezar y salir ----------
  function empezar(n, desdeEditor = null) {
    nivel = n; prueba = desdeEditor; m = B.crear(n); dib = B.crearDibujo(m); mira = 0; cara = ''; muertes = 0; espera = 0; ultimoHud = '';
    window.__bb = { get m() { return m; }, get fase() { return fase; }, get cam() { return cam; }, mando };
    $('bb-panel').hidden = true; caja.hidden = false; document.body.classList.add('bb-jugando'); medir();
    paseo = grande() ? { t: 0, dur: 1.8 } : null; cam = paseo ? objetivo(B.cx(m.salida[0]), B.sup(m.salida[1])) : objetivo(m.x, m.y);
    listo(n.pista || 'Toca para botar'); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro);
  }
  function salir() {
    cancelAnimationFrame(raf); fase = 'nada'; caja.hidden = true; document.body.classList.remove('bb-jugando'); rotulo(''); $('bb-panel').hidden = true;
    if (cambios) location.reload();
  }
  function callar() { mudo = !mudo; try { localStorage.setItem('bb-mudo', mudo ? '1' : '0'); } catch { } $('bb-mudo').textContent = mudo ? '🔇' : '🔊'; }
  $('bb-mudo').textContent = mudo ? '🔇' : '🔊';
  $('bb-mudo').onclick = callar; $('bb-salir').onclick = salir; $('bb-otra').onclick = rendirse; $('bb-pausa').onclick = () => pausa();
  window.addEventListener('resize', () => { if (!caja.hidden) medir(); });

  const traidos = {};
  const mundo = n => traidos[n] ??= fetch(`/Juegos/Briskabola?handler=Mundo&n=${n}&v=${caja.dataset.v}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete traidos[n]; throw e; });
  document.querySelectorAll('[data-pantalla]').forEach(b => b.onclick = async () => {
    audio(); b.disabled = true;
    try { const id = b.dataset.pantalla, w = await mundo(id.split('-')[0]); lista = w.pantallas; empezar(lista.find(n => n.id === id)); } catch { alert('No se ha podido cargar la pantalla. Comprueba la conexión y prueba otra vez.'); } finally { b.disabled = false; }
  });
  B.juego = { empezar, mundo };

  // ---------- Portada: Briska botando y la leyenda ----------
  const cartel = $('bb-cartel');
  if (cartel) {
    const n = { id: '1-3', suelo: ['......', '======'], barras: ['......', '......'], cosas: ['......', 'B.....'], salida: [5, 1] }, mm = B.crear(n), d = B.crearDibujo(mm), g = cartel.getContext('2d'); let a = 0, dir = 1, m2 = 0; const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    mm.salida = [9, 9];
    const paso = t => { requestAnimationFrame(paso); if (!caja.hidden || document.hidden) { a = t; return; } const dt = Math.min(.05, (t - a) / 1000 || 0); a = t; for (m2 += dt; m2 >= B.PASO; m2 -= B.PASO) { if (mm.col >= 5) dir = -1; if (mm.col <= 0) dir = 1; B.paso(mm, { dx: dir, up: false }); mm.ev.forEach(e => d.suceso(e)); } d.avanzar(dt); d.pintar(g, 0, 0, { mira: dir }); };
    if (quieto) d.pintar(g, 0, 0); else requestAnimationFrame(paso);
  }
  const ley = $('bb-leyenda');
  if (ley) {
    const F = [['suelo', '3', 'Galleta: 3 botes, luego 2, luego 1… y migas'], ['suelo', 'D', 'Rampa: te echa a un lado'], ['suelo', 'F', 'Fuego: hace falta una gota'], ['cosas', 'w', 'Gota: apaga un fuego'], ['barras', '2', 'Barra: tantos cabezazos con llave como cerraduras'], ['cosas', 'k', 'Llave: un cabezazo a una barra'], ['barras', 'X', 'Barra de rayas: no se abre'], ['suelo', '#', 'Ladrillos: dos supersaltos desde abajo'], ['cosas', 'm', 'Martillo: para una pared de ladrillos'], ['cosas', 'v', 'Un corazón más'], ['suelo', '^', 'Pinchos: ni por arriba ni por abajo'], ['suelo', 'T', 'Cojín: te lanza solo'], ['suelo', '>', 'Cinta: te empuja; contra ella, te quedas'], ['suelo', '*', 'Hielo: sigues como venías'], ['suelo', 'a', 'Gatera: sales por la otra']];
    for (const [t, x, txt] of F) { const d = document.createElement('div'), s = document.createElement('span'); s.textContent = txt; d.append(B.muestra(t, x), s); ley.append(d); }
  }
})();
