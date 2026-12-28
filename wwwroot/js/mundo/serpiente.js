// «Serpiente golosa» (Briska por el mundo · India): el juego en el navegador. El motor (serpiente-motor.js) lleva las reglas y
// serpiente-pinta.js, el dibujo; aquí van el bucle, los mandos (deslizar el dedo o la cruceta), el sonido, los carteles y el
// aviso al servidor de cada partida. Para el duelo queda `window.Serpiente`: semilla, puntos y el susto desde fuera.
(function () {
  const raizEl = document.getElementById('sg'); if (!raizEl) return;
  const M = window.SerpienteMotor, P = window.SerpientePinta, AJ = M.AJ;
  const $ = id => document.getElementById(id);
  const pantalla = $('sg-pantalla'), lienzo = $('sg-canvas'), cartel = $('sg-cartel'), marco = lienzo.parentElement, cruceta = $('sg-cruceta'), c = lienzo.getContext('2d');
  const PRUEBA = +raizEl.dataset.prueba || 5, CHAI = +raizEl.dataset.chai || 150;
  let mejor = +raizEl.dataset.mejor || 0, total = +raizEl.dataset.dulces || 0, jugadas = 0;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  // ---------- sonido: una flauta de juguete en la escala de un raga de la tarde (Bhupali: do, re, mi, sol, la) ----------
  let AC = null, mudo = localStorage.getItem('sg-mudo') === '1';
  const NOTAS = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .16, tipo = 'sine', vol = .1, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  let comp = 0;
  const SON = {
    laddu: () => { nota(NOTAS[comp++ % 5] * 2, .14, 'sine', .1); },
    jalebi: () => { [3, 5, 7].forEach((n, i) => nota(NOTAS[n] * 2, .14, 'triangle', .09, i * .06)); },
    sale: () => nota(880, .1, 'sine', .04, 0, 1320),
    guindilla: () => { nota(300, .3, 'sawtooth', .07, 0, 900); },
    aviso: () => { nota(620, .5, 'sine', .06, 0, 560); nota(655, .5, 'sine', .05, 0, 700); },
    pitido: () => { nota(1480, .45, 'square', .05, 0, 1250); nota(1570, .45, 'sawtooth', .04, 0, 1660); },
    choque: () => { nota(170, .25, 'square', .09, 0, 55); },
    pasada: () => { [0, 2, 3, 4, 5].forEach((n, i) => nota(NOTAS[n] * 2, .22, 'sine', .1, i * .09)); },
    prueba: () => { [0, 2, 4, 5, 7].forEach((n, i) => nota(NOTAS[n] * 2, .26, 'triangle', .1, i * .1)); nota(NOTAS[5] * 4, .5, 'sine', .07, .5); },
    fin: () => { [5, 4, 2, 0].forEach((n, i) => nota(NOTAS[n], .3, 'sine', .1, i * .15)); },
  };

  // ---------- estado ----------
  let st = null, fase = 'fuera';   // fuera | lista | juego | pausa | muda | pasada | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, tiembla = 0, pide = [], espera = 0, aviso = 0, fuera = 0, hitoPrueba = false;
  let chispas = [], rotulos = [];

  function medidas() {
    const conCruceta = marco.clientHeight >= 540; cruceta.hidden = !conCruceta;
    const alto = marco.clientHeight - (conCruceta ? cruceta.offsetHeight + 10 : 0), k = Math.min(Math.min(marco.clientWidth, 520) / P.W, alto / P.H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(P.W * k) + 'px'; lienzo.style.height = Math.floor(P.H * k) + 'px';
    lienzo.width = Math.round(P.W * k * dpr); lienzo.height = Math.round(P.H * k * dpr);
    c.setTransform(lienzo.width / P.W, 0, 0, lienzo.width / P.W, 0, 0);
  }

  // ---------- HUD ----------
  const hud = { pan: $('sg-pan'), dulces: $('sg-dulces'), puntos: $('sg-puntos') };
  let hudAntes = '';
  function pintaHud() {
    const clave = `${st.pantalla}|${st.laddus + st.jalebis}|${st.puntos}`; if (clave === hudAntes) return; hudAntes = clave;
    hud.pan.textContent = st.pantalla; hud.dulces.textContent = st.laddus + st.jalebis; hud.puntos.textContent = st.puntos;
  }

  // ---------- efectos ----------
  function salta(x, y, n, col) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 90; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 1.4 + Math.random() * 2, vida: .35 + Math.random() * .35, t: 0, col }); }
  }
  const CAUSAS = {
    borde: ['¡Contra la tapia!', 'El bazar se acaba donde se acaba. La cobra no lo ha visto venir.'],
    puesto: ['¡Contra un puesto!', 'El tendero dice que los toldos no se comen. La cobra discrepa.'],
    cola: ['¡Se ha mordido la cola!', 'Sabía a laddu. Era ella.'],
  };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'laddu') { SON.laddu(); salta(P.cx(e.c), P.cy(e.r), 8, '#ffd66b'); rotulos.push({ x: P.cx(e.c), y: P.cy(e.r), txt: '+' + AJ.PUNTOS_LADDU, t: 0 }); }
      else if (e.k === 'jalebi') { SON.jalebi(); salta(P.cx(e.c), P.cy(e.r), 14, '#f5861f'); rotulos.push({ x: P.cx(e.c), y: P.cy(e.r), txt: '+' + AJ.PUNTOS_JALEBI, t: 0 }); }
      else if (e.k === 'guindilla') { SON.guindilla(); salta(P.cx(e.c), P.cy(e.r), 12, '#d62419'); rotulos.push({ x: P.cx(e.c), y: P.cy(e.r), txt: '¡Pica!', t: 0 }); }
      else if (e.k === 'sale') SON.sale();
      else if (e.k === 'aviso') { SON.aviso(); aviso = AJ.FLAUTA_AVISO; }
      else if (e.k === 'pitido') { SON.pitido(); aviso = 0; fuera = e.fuera ? 1 : 0; rotulos.push({ x: P.W / 2, y: P.TIRA + 40, txt: e.fuera ? '¡Qué tufo!' : '¡Fiii! Nota falsa', t: 0, gordo: true }); navigator.vibrate?.(40); }
      else if (e.k === 'choque') { SON.choque(); tiembla = .4; navigator.vibrate?.(90); const h = st.cuerpo[0]; salta(P.cx(h.c), P.cy(h.r), 14, '#fbeed6'); }
      else if (e.k === 'pasada') { SON.pasada(); }
    }
  }

  // ---------- dibujo ----------
  const DIR_ANG = { der: 0, aba: Math.PI / 2, izq: Math.PI, arr: -Math.PI / 2 };
  function pinta() {
    c.save();
    c.fillStyle = '#5a2d45'; c.fillRect(0, 0, P.W, P.H);
    if (tiembla > 0) c.translate((Math.random() - .5) * 8 * tiembla, (Math.random() - .5) * 8 * tiembla);
    P.suelo(c); P.puestos(c, st.pantalla);
    if (st.laddu) P.laddu(c, P.cx(st.laddu.c), P.cy(st.laddu.r), reloj);
    if (st.jalebi) P.jalebi(c, P.cx(st.jalebi.c), P.cy(st.jalebi.r), reloj, st.jalebi.t);
    if (st.guindilla) P.guindilla(c, P.cx(st.guindilla.c), P.cy(st.guindilla.r), reloj, st.guindilla.t);
    // la cobra, sin saltos: la cabeza llega a su casilla y la cola sale de la que deja, según lo que lleve andado del paso
    const q = st.cuerpo, k = st.estado === 'jugando' && !st.espera ? Math.min(1, st.avance) : 1, pts = q.map(p => ({ x: P.cx(p.c), y: P.cy(p.r) }));
    if (q.length > 1) { pts[0] = { x: pts[1].x + (pts[0].x - pts[1].x) * k, y: pts[1].y + (pts[0].y - pts[1].y) * k }; }
    if (st.dejada) { const u = pts[pts.length - 1], d = { x: P.cx(st.dejada.c), y: P.cy(st.dejada.r) }; pts.push({ x: d.x + (u.x - d.x) * k, y: d.y + (u.y - d.y) * k }); }
    const parpadea = fase === 'muda' && Math.sin(reloj * 30) > 0;
    if (!parpadea) P.cobra(c, pts, DIR_ANG[st.dir], reloj, st.susto > 0, st.estado === 'muda' || st.estado === 'perdida');
    for (const g of chispas) { c.globalAlpha = 1 - g.t / g.vida; c.fillStyle = g.col; c.beginPath(); c.arc(g.x, g.y, g.r, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const r of rotulos) {
      const u = r.t / (r.gordo ? 1.5 : .8), y = r.y - 14 - u * 22;
      c.globalAlpha = Math.max(0, 1 - u * u); c.font = `800 ${r.gordo ? 22 : 14}px Nunito, system-ui, sans-serif`;
      c.lineWidth = 4; c.strokeStyle = '#3a1c2c'; c.strokeText(r.txt, r.x, y); c.fillStyle = r.gordo ? '#fff3c4' : '#ffe9a8'; c.fillText(r.txt, r.x, y);
    }
    c.globalAlpha = 1;
    if (st.espera && fase === 'juego') {   // quieta hasta el primer gesto
      c.font = "700 15px Nunito, system-ui, sans-serif"; c.lineWidth = 4; c.strokeStyle = 'rgba(251, 238, 214, .9)'; c.fillStyle = '#5a2d45';
      const txt = 'Desliza el dedo para empezar', y = P.TIRA + 3.4 * P.C; c.strokeText(txt, P.W / 2, y); c.fillText(txt, P.W / 2, y);
    }
    if (st.susto > 0) {   // el susto: naranja si es la flauta o la guindilla, verde si es el tufo del duelo
      const f = Math.min(1, st.susto / .5), col = fuera ? '90,150,30' : '226,90,30';
      const g = c.createRadialGradient(P.W / 2, P.H / 2, P.H * .28, P.W / 2, P.H / 2, P.H * .72); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${.42 * f})`);
      c.fillStyle = g; c.fillRect(0, P.TIRA, P.W, P.H - P.TIRA);
    }
    P.tira(c, { pantalla: st.pantalla, nombre: M.plano(st.pantalla).nombre, comidos: st.comidos, cuota: st.cuota, pieles: st.pieles, aviso, susto: st.susto > 0 }, reloj);
    c.restore();
  }

  // ---------- bucle ----------
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.05, (ahora - antes) / 1000 || 0); antes = ahora; reloj += dt;
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && st.estado === 'jugando') { M.paso(st, { dir: pide.shift() }); acum -= AJ.DT; eventos(); }
      if (aviso > 0) aviso = Math.max(0, aviso - dt);
      pintaHud();
      if (st.estado === 'muda') { fase = 'muda'; espera = 0; }
      else if (st.estado === 'perdida') { fase = 'final'; espera = 0; }
      else if (st.estado === 'pasada') { fase = 'pasada'; espera = 0; }
    } else if (fase === 'muda') { espera += dt; if (espera > 1.1) { M.muda(st); pide = []; acum = 0; fase = 'juego'; } }
    else if (fase === 'pasada') { espera += dt; if (espera > .7 && cartel.hidden) pasada(); }
    else if (fase === 'final') { espera += dt; if (espera > .9 && cartel.hidden) acaba(); }
    if (tiembla > 0) tiembla = Math.max(0, tiembla - dt);
    for (const g of chispas) { g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 260 * dt; } chispas = chispas.filter(g => g.t < g.vida);
    for (const r of rotulos) r.t += dt; rotulos = rotulos.filter(r => r.t < (r.gordo ? 1.5 : .8));
    pinta();
  }

  // ---------- carteles ----------
  // Los botones, en un pie fijo del cartel (como en «Croquetas al vapor»): con Briskas nuevas no cabe todo y no pueden quedarse debajo.
  function muestra(html) {
    cartel.innerHTML = html; cartel.hidden = false;
    const bs = [...cartel.children].filter(x => x.tagName === 'BUTTON'); if (bs.length) { const d = document.createElement('div'); d.className = 'cq-acciones'; cartel.append(d); d.append(...bs); } cartel.scrollTop = 0;
  }
  function nueva(semilla) {
    st = M.crear({ semilla: semilla ?? ((Math.random() * 0x7fffffff) | 0) });
    acum = 0; pide = []; aviso = 0; hitoPrueba = false; chispas = []; rotulos = []; hudAntes = ''; comp = 0; pintaHud();
    fase = 'lista'; enviada = true;
    muestra(`<p class="cq-sobre">India · Prueba de los reflejos</p><h2>Serpiente golosa</h2>
      <p class="cq-frase">Desliza el dedo (o usa la cruceta) para girar. Come laddus. No te comas el bazar.</p>
      <p class="cq-meta">${mejor >= PRUEBA ? `Tu mejor partida: <b>${mejor} pantallas</b>.` : `La prueba: pasar <b>${PRUEBA} pantallas</b> de una sentada.${mejor ? ` Llevas ${mejor}.` : ''}`}</p>
      <button type="button" class="mu-boton" data-va="empieza">¡Chalo!</button>`);
  }
  function abre(semilla) {
    pantalla.hidden = false; document.body.classList.add('cq-jugando'); medidas(); nueva(semilla);
    cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro);
  }
  async function sal() {
    const empezada = fase !== 'fuera' && fase !== 'lista';
    fase = 'fuera'; cancelAnimationFrame(raf); pantalla.hidden = true; cartel.hidden = true; document.body.classList.remove('cq-jugando');
    if (empezada && st.laddus > 0) await envia(1);   // salir a media partida también cuenta: lo comido, comido está
    if (jugadas) location.reload();   // la ficha de la página, al día
  }
  function pausa(pon) {
    if (pon && fase === 'juego') { fase = 'pausa'; muestra(`<h2>Pausa</h2><p class="cq-meta">La cobra espera. Los laddus, también: no tienen patas.</p><button type="button" class="mu-boton" data-va="sigue">Seguir</button><button type="button" class="cq-otro" data-va="otra">Empezar de nuevo</button><button type="button" class="cq-otro" data-va="sal">Salir</button>`); }
    else if (!pon && fase === 'pausa') { cartel.hidden = true; fase = 'juego'; antes = performance.now(); acum = 0; }
  }
  const FRASES = ['La maestra Moti ha contado los laddus. Faltan los que te has comido.', 'Briska ha aplaudido con la flauta en la boca. Ha sonado fatal.', 'El tendero pregunta quién va a pagar todo esto.', 'La cobra se ha desabrochado una escama.', 'Moti dice que se acordará de esto. Lo dice de todo.'];
  function pasada() {
    const n = st.pantalla, vuelta = M.vuelta(n + 1), sig = M.plano(n + 1).nombre;
    if (!hitoPrueba && n >= PRUEBA && mejor < PRUEBA) { hitoPrueba = true; SON.prueba(); }
    muestra(`<p class="cq-sobre">Pantalla ${n} · ${esc(M.plano(n).nombre)}</p><h2>${n === PRUEBA && mejor < PRUEBA ? '¡Prueba superada!' : '¡Barriga llena!'}</h2>
      <p class="cq-frase">${esc(FRASES[(n - 1) % FRASES.length])}</p>
      <p class="cq-puntos"><b>+${AJ.PUNTOS_PANTALLA * n}</b> puntos · llevas ${st.puntos}</p>
      <p class="cq-meta">Ahora: <b>${n + 1}. ${esc(sig)}</b>${vuelta && (n % M.PLANOS.length === 0) ? '. El bazar vuelve a empezar, más deprisa' : ''}.${n + 1 === 3 ? ' Ojo: Briska se sabe una canción, pero no entera.' : n + 1 === 4 ? ' Ojo con las guindillas: pican.' : ''}</p>
      <button type="button" class="mu-boton" data-va="sigue-pantalla">Seguir</button>`);
  }
  // Manda la partida al servidor (una vez). Devuelve lo que contesta o null.
  let enviada = true;
  async function envia(intentos) {
    if (enviada) return null; enviada = true; jugadas++;
    const m = { pantallas: st.pasadas, laddus: st.laddus, jalebis: st.jalebis, seg: Math.max(1, Math.round(st.t * 10) / 10) };
    for (let i = 0; i < intentos; i++) {
      try {
        const x = await fetch('/Mundo/India/Serpiente?handler=Fin', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(m) });
        if (x.ok) return await x.json(); if (x.status < 500) return null;
      } catch { /* sin red: se reintenta */ }
      if (i < intentos - 1) await new Promise(ok => setTimeout(ok, 700 * (i + 1)));
    }
    return null;
  }
  async function acaba() {
    const [titulo, frase] = CAUSAS[st.causa] || ['Fin', ''];
    const pasadas = st.pasadas, dulces = st.laddus + st.jalebis, puntos = st.puntos;
    const cab = `<p class="cq-sobre">${esc(titulo)}</p><h2>${pasadas} ${pasadas === 1 ? 'pantalla' : 'pantallas'}</h2><p class="cq-frase">${esc(frase)}</p>
      <p class="cq-puntos"><b>${puntos}</b> puntos · ${dulces} ${dulces === 1 ? 'dulce' : 'dulces'}</p>`;
    const botones = `<button type="button" class="mu-boton" data-va="otra">Otra vez</button><button type="button" class="cq-otro" data-va="sal">Salir</button>`;
    SON.fin();
    if (!st.laddus) return muestra(cab + `<p class="cq-meta">Sin un solo laddu no hay nada que apuntar.</p>` + botones);
    muestra(cab + `<p class="cq-meta">Apuntando…</p>` + botones);
    const partida = st, r = await envia(3);
    if (st !== partida) return;
    if (!r) return muestra(cab + `<p class="cq-meta mal">No se ha podido apuntar (¿sin conexión?). Esta partida no cuenta.</p>` + botones);
    const era = mejor; mejor = Math.max(mejor, pasadas); total = r.dulces;
    const lineas = [];
    if (r.record) lineas.push('<b>¡Récord tuyo!</b>'); else if (r.mejor) lineas.push(`Tu récord: ${r.mejor} puntos.`);
    if (pasadas >= PRUEBA && era < PRUEBA) lineas.push('Prueba de los reflejos, <b>superada</b>.');
    else if (mejor < PRUEBA) lineas.push(`Para la prueba hay que pasar ${PRUEBA} pantallas de una sentada.`);
    if (total < CHAI) lineas.push(`Dulces reunidos: ${total} de ${CHAI}.`);
    const briskas = (r.briskas || []).map(b => `<div class="cq-briska">${b.img ? `<img src="${esc(b.img)}" alt="">` : ''}<p><small>Briska nueva</small><b>${esc(b.nombre)}</b><span>${esc(b.frase)}</span></p></div>`).join('');
    muestra(cab + briskas + `<p class="cq-meta">${lineas.join(' ')}</p>` + botones);
    if (briskas) SON.prueba();
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1400);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'empieza') { cartel.hidden = true; enviada = false; fase = 'juego'; antes = performance.now(); acum = 0; }
    else if (va === 'otra') { const medias = fase === 'pausa' && st.laddus > 0; (medias ? envia(1) : Promise.resolve()).then(() => nueva()); }
    else if (va === 'sigue') pausa(false);
    else if (va === 'sigue-pantalla') { cartel.hidden = true; M.siguiente(st); pide = []; acum = 0; fase = 'juego'; antes = performance.now(); }
    else if (va === 'sal') sal();
  });

  // ---------- mandos: deslizar (se puede encadenar sin levantar el dedo) y cruceta ----------
  function mueve(dir) { if (fase === 'juego' && pide.length < 3) pide.push(dir); }
  let dedo = null;
  marco.addEventListener('pointerdown', e => { if (e.target.closest('.cq-cartel, .sg-cruceta')) return; e.preventDefault(); audio(); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  marco.addEventListener('pointermove', e => {
    if (!dedo || dedo.id !== e.pointerId) return;
    const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y;
    if (Math.hypot(dx, dy) < 20) return;
    const hor = Math.abs(dx) > Math.abs(dy);
    // sin levantar el dedo, el giro siguiente tiene que ir claro por el otro eje: en diagonal no se cuelan giros que nadie pidió
    if (dedo.eje != null && hor !== dedo.eje && Math.max(Math.abs(dx), Math.abs(dy)) < 1.3 * Math.min(Math.abs(dx), Math.abs(dy))) return;
    mueve(hor ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'aba' : 'arr'));
    dedo.x = e.clientX; dedo.y = e.clientY; dedo.eje = hor;
  });
  const suelta = e => { if (dedo && dedo.id === e.pointerId) dedo = null; };
  marco.addEventListener('pointerup', suelta); marco.addEventListener('pointercancel', suelta);
  cruceta.addEventListener('pointerdown', e => { const d = e.target.closest('[data-dir]')?.dataset.dir; if (!d) return; e.preventDefault(); audio(); mueve(d); });
  window.addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    const dir = { ArrowUp: 'arr', ArrowDown: 'aba', ArrowLeft: 'izq', ArrowRight: 'der', w: 'arr', s: 'aba', a: 'izq', d: 'der' }[e.key];
    if (dir) { e.preventDefault(); if (!e.repeat) { audio(); mueve(dir); } }
    else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { if (fase === 'juego') pausa(true); else if (fase === 'pausa') pausa(false); }
    else if (e.key === 'Enter') cartel.querySelector('.mu-boton')?.click();
  });
  $('sg-salir').addEventListener('click', sal);
  $('sg-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('sg-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; localStorage.setItem('sg-mudo', mudo ? '1' : '0'); bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  // cerrar la app a media partida también cuenta (si no, quien pasa la prueba y cierra se queda sin ella)
  window.addEventListener('pagehide', () => { if (fase !== 'fuera' && fase !== 'lista' && st && st.laddus > 0) envia(1); });
  window.addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });
  $('sg-jugar').addEventListener('click', () => { audio(); abre(); });

  // Para el duelo (y para probar): partida con semilla, puntos en vivo y el susto desde fuera (el mismo nombre que en «Cruza»)
  window.Serpiente = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? st.puntos : 0),
    partida: () => st,
    estado: () => (st ? { fase, pantallas: st.pasadas, dulces: st.laddus + st.jalebis, puntos: st.puntos, viva: st.estado !== 'perdida' } : null),
    ralentizar: seg => { if (st && fase === 'juego') M.asustar(st, seg); },
  };
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
