// «Solitario del café»: la mesa, los dedos y los carteles. Las reglas están en solitario-motor.js. Cada carta es un div que se
// mueve con transform, así que repartir, robar, voltear y deshacer se animan solos. La partida a medias se guarda en el móvil.
// Para el duelo queda `window.Solitario`: empezar(semilla, roba), estado().
(function () {
  const raiz = document.getElementById('so'); if (!raiz) return;
  const deMundo = new URLSearchParams(location.search).get('de') === 'mundo';   // se viene de la prueba de Francia
  const M = window.SolitarioMotor, D = JSON.parse(document.getElementById('so-datos').textContent);
  const $ = id => document.getElementById(id);
  const mesa = $('so-mesa'), velo = $('so-velo'), cartel = $('so-cartel'), aviso = $('so-aviso');
  const VALOR = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], PALO = ['picas', 'corazones', 'tréboles', 'rombos'];
  const FIGURA = { 10: 'sota', 11: 'dama', 12: 'rey' };
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const guarda = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');
  const yo = raiz.dataset.u || '';
  const CLAVE = 'so-partida' + yo, HECHOS = 'so-hechos' + yo;

  let st = null, antes = [], seg = 0, empezada = false, acabada = false, delDia = null, roba = lee('so-roba') === 3 ? 3 : 1, auto = false;

  // ---------- sonido: cartas sobre el mármol y una cucharilla ----------
  let AC = null, mudo = lee('so-mudo') === true;
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function roce(dur = .05, vol = .12, agudo = 2500, cuando = 0) {
    if (mudo || !AC) return;
    const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = agudo; g.gain.value = vol;
    s.connect(f).connect(g).connect(AC.destination); s.start(AC.currentTime + cuando);
  }
  function nota(fr, dur = .3, vol = .07, cuando = 0) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'triangle'; o.frequency.value = fr; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
  }
  const SON = {
    pone: () => roce(.06, .2, 1800), roba: () => roce(.07, .14, 3200), no: () => nota(150, .12, .08),
    base: n => { roce(.05, .16, 2200); nota(523 * 2 ** (n / 12), .22, .05); },
    reparte: () => { for (let i = 0; i < 14; i++) roce(.04, .09, 3000, i * .035); },
    gana: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => nota(f, .45, .09, i * .13)),
  };

  // ---------- las 52 cartas y los huecos ----------
  const palo = p => `<svg class="so-p" aria-hidden="true"><use href="#so-p${p}"/></svg>`;
  const cartas = Array.from({ length: 52 }, (_, c) => {
    const p = M.palo(c), v = M.valor(c), e = document.createElement('div');
    e.className = 'so-carta' + (M.roja(c) ? ' roja' : ''); e.dataset.c = c;
    const centro = FIGURA[v] ? `<img src="/img/solitario/${FIGURA[v]}.webp" alt="" draggable="false">` : palo(p);
    e.innerHTML = `<div class="so-giro"><div class="so-cara${FIGURA[v] ? ' figura' : ''}${v === 0 ? ' as' : ''}"><span class="so-indice"><b>${VALOR[v]}</b>${palo(p)}</span><span class="so-centro">${centro}</span></div><div class="so-dorso"></div></div>`;
    e.setAttribute('aria-label', VALOR[v] + ' de ' + PALO[p]);
    mesa.appendChild(e);
    return e;
  });
  const hueco = (cls, html = '') => { const e = document.createElement('div'); e.className = 'so-hueco ' + cls; e.innerHTML = html; mesa.prepend(e); return e; };
  const hMazo = hueco('so-mazo', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.2-5.1M7 3v4h4"/></svg>');
  const hDesc = hueco('so-desc');
  const hBases = [0, 1, 2, 3].map(p => hueco('so-base', palo(p)));
  const hCols = [0, 1, 2, 3, 4, 5, 6].map(() => hueco('so-col', '<b>K</b>'));

  // ---------- dónde va cada cosa ----------
  let G = { cw: 45, ch: 66, x: i => i * 48, y1: 6, y2: 86, alto: 500 };
  function medidas() {
    const w = mesa.clientWidth, h = mesa.clientHeight;
    const hueco = w < 360 ? 3 : w < 500 ? 5 : 9, lado = w < 360 ? 4 : 8;
    let cw = (w - 2 * lado - 6 * hueco) / 7;
    cw = Math.min(cw, 78, h / 5.2);   // en apaisado manda el alto
    const x0 = (w - (7 * cw + 6 * hueco)) / 2, ch = Math.round(cw * (h > cw * 9 ? 1.6 : 1.45));   // con mesa de sobra, cartas más altas
    G = { cw, ch, x: i => x0 + i * (cw + hueco), y1: 6, y2: 6 + ch + Math.max(10, ch * .2), alto: h };
    mesa.style.setProperty('--cw', cw + 'px'); mesa.style.setProperty('--ch', ch + 'px');
  }
  const pon = (e, x, y, z) => { e.style.transform = `translate3d(${x}px,${y}px,0)`; e.style.zIndex = z; e._x = x; e._y = y; };
  /** Los escalones de una columna: se aprietan si no cabe en la mesa. */
  function escalones(k) {
    let abajo = G.ch * .17, arriba = G.alto > G.cw * 9 ? G.ch * .42 : G.ch * .36;
    const libre = G.alto - G.y2 - G.ch - 6, pide = k.o.length * abajo + Math.max(0, k.v.length - 1) * arriba;
    if (pide > libre && pide > 0) { const f = Math.max(.45, libre / pide); abajo *= f; arriba = Math.max(G.ch * .2, arriba * f); }
    return { abajo, arriba };
  }
  const dónde = new Array(52);   // de qué montón y en qué puesto está cada carta
  function pinta() {
    const vista = (c, x, y, z, arriba, de, n) => { const e = cartas[c]; e.classList.toggle('tapada', !arriba); pon(e, x, y, z); dónde[c] = { de, n, arriba }; };
    pon(hMazo, G.x(0), G.y1, 0); pon(hDesc, G.x(1), G.y1, 0);
    hMazo.classList.toggle('vacio', !st.mazo.length); hMazo.classList.toggle('sin', !st.mazo.length && !st.desc.length);
    st.mazo.forEach((c, i) => vista(c, G.x(0) - Math.min(2, i / 8), G.y1 - Math.min(2, i / 8), i + 1, false, 'm', 1));
    const ver = Math.min(st.abanico, 3, st.desc.length), paso = G.cw * .36;
    st.desc.forEach((c, i) => {
      const p = Math.max(0, i - (st.desc.length - Math.max(1, ver)));
      vista(c, G.x(1) + p * paso, G.y1, 30 + i, true, 'd', i === st.desc.length - 1 ? 1 : 0);
    });
    st.bases.forEach((b, p) => { pon(hBases[p], G.x(3 + p), G.y1, 0); b.forEach((c, i) => vista(c, G.x(3 + p), G.y1, 90 + i, true, 'b' + p, i === b.length - 1 ? 1 : 0)); });
    st.col.forEach((k, i) => {
      pon(hCols[i], G.x(i), G.y2, 0);
      const e = escalones(k); let y = G.y2;
      k.o.forEach((c, j) => { vista(c, G.x(i), y, 110 + j, false, 't' + i, 0); y += e.abajo; });
      k.v.forEach((c, j) => { vista(c, G.x(i), y, 130 + j, true, 't' + i, k.v.length - j); y += e.arriba; });
    });
    $('so-movs').textContent = st.movs;
    $('so-deshacer').disabled = !antes.length || acabada || auto;
    $('so-auto').hidden = acabada || auto || !M.autocompletar(st);
  }

  // ---------- la partida ----------
  function salva() {
    if (!st || acabada) return guarda(CLAVE, null);
    guarda(CLAVE, { st, antes: antes.slice(-200), seg, empezada, delDia });
  }
  function empezar(semilla, r, dia = null) {
    roba = r; guarda('so-roba', r);
    st = M.crear(semilla, r); antes = []; seg = 0; empezada = false; acabada = false; auto = false; delDia = dia;
    cierra(); quitaFiesta(); hora();
    // todas al mazo y de ahí, una a una, a su sitio
    medidas();
    cartas.forEach(e => { e.style.transition = 'none'; e.classList.add('tapada'); pon(e, G.x(0), G.y1, 1); });
    mesa.offsetWidth;
    cartas.forEach(e => e.style.transition = '');
    let orden = 0;
    for (let fila = 0; fila < 7; fila++) for (let i = fila; i < 7; i++) { const k = st.col[i], c = fila < k.o.length ? k.o[fila] : k.v[0]; cartas[c].style.transitionDelay = (orden++ * 22) + 'ms'; }
    pinta(); SON.reparte(); salva();
    setTimeout(() => cartas.forEach(e => e.style.transitionDelay = ''), 900);
  }
  function juega(m) {
    if (acabada) return false;
    const previo = M.clonar(st), c = m.robar ? null : M.cartas(st, m.de, m.n || 1);
    if (!M.mueve(st, m)) return false;
    antes.push(previo); if (antes.length > 400) antes.shift();
    empezada = true; apaga();
    if (m.robar) SON.roba(); else if (m.a[0] === 'b') SON.base(M.valor(c[0])); else SON.pone();
    pinta(); salva();
    if (M.ganada(st)) gana();
    else if (!auto && !M.pista(st)) di('No queda ninguna jugada que sirva. Deshaz o reparte otra vez.', 6000);
    return true;
  }
  function deshaz() {
    if (!antes.length || acabada || auto) return;
    const movs = st.movs; st = antes.pop(); st.movs = movs + 1; apaga(); SON.pone(); pinta(); salva();
  }
  function termina() {
    const lista = M.autocompletar(st); if (!lista) return;
    auto = true; pinta();
    const sigue = () => { const m = lista.shift(); if (!m || acabada) { auto = false; return; } juega(m); setTimeout(sigue, m.robar ? 40 : 85); };
    sigue();
  }

  // ---------- pista y avisos ----------
  let avisoT = 0, apagaT = 0;
  function di(texto, ms = 2600) { aviso.textContent = texto; aviso.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => aviso.hidden = true, ms); }
  function apaga() { clearTimeout(apagaT); aviso.hidden = true; mesa.querySelectorAll('.pista').forEach(e => e.classList.remove('pista')); }
  function pista() {
    apaga();
    const p = M.pista(st);
    if (!p) return di('No queda ninguna jugada que sirva. Deshaz o reparte otra vez.', 5000);
    let origen, destino;
    if (p.robar) origen = [st.mazo.length ? cartas[st.mazo[st.mazo.length - 1]] : hMazo];
    else {
      origen = M.cartas(st, p.de, p.n || 1).map(c => cartas[c]);
      const k = +p.a.slice(1), monton = p.a[0] === 'b' ? st.bases[k] : st.col[k].v;
      destino = monton.length ? cartas[monton[monton.length - 1]] : (p.a[0] === 'b' ? hBases[k] : hCols[k]);
    }
    origen.forEach(e => e.classList.add('pista')); destino?.classList.add('pista');
    apagaT = setTimeout(apaga, 1800);
  }
  function meneo(e) { e.classList.remove('no'); e.offsetWidth; e.classList.add('no'); SON.no(); }

  // ---------- dedos: un toque manda la carta a su sitio; arrastrando va donde se suelte ----------
  let dedo = null;
  mesa.addEventListener('pointerdown', ev => {
    if (acabada || auto || dedo || !velo.hidden) return;
    audio();
    const e = ev.target.closest('.so-carta');
    if (!e) { if (ev.target.closest('.so-mazo')) juega({ robar: true }); return; }
    ev.preventDefault();
    const d = dónde[+e.dataset.c];
    if (d.de === 'm') { juega({ robar: true }); return; }
    if (!d.arriba || !d.n) return;
    const grupo = M.cartas(st, d.de, d.n).map(c => cartas[c]);
    dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, de: d.de, n: d.n, grupo, arrastra: false };
    try { mesa.setPointerCapture(ev.pointerId); } catch { }
  });
  mesa.addEventListener('pointermove', ev => {
    if (!dedo || ev.pointerId !== dedo.id) return;
    const dx = ev.clientX - dedo.x, dy = ev.clientY - dedo.y;
    if (!dedo.arrastra && Math.hypot(dx, dy) < 7) return;
    if (!dedo.arrastra) { dedo.arrastra = true; apaga(); dedo.grupo.forEach(e => e.classList.add('vuela')); }
    dedo.grupo.forEach((e, i) => { e.style.transform = `translate3d(${e._x + dx}px,${e._y + dy}px,0)`; e.style.zIndex = 500 + i; });
    dedo.dx = dx; dedo.dy = dy;
  });
  const suelta = ev => {
    if (!dedo || ev.pointerId !== dedo.id) return;
    const d = dedo; dedo = null;
    d.grupo.forEach(e => e.classList.remove('vuela'));
    if (ev.type === 'pointercancel') return pinta();
    if (!d.arrastra) {
      const m = d.de[0] !== 'b' && M.destino(st, d.de, d.n);   // de una base solo se baja arrastrando: un toque sin querer no la deshace
      if (!m || !juega(m)) meneo(d.grupo[0]);
      return;
    }
    // la columna o la base que más pisa la carta de abajo del montón que se arrastra
    const cx = d.grupo[0]._x + d.dx, cy = d.grupo[0]._y + d.dy;
    const sitios = [];
    st.col.forEach((k, i) => { const u = k.v.length ? cartas[k.v[k.v.length - 1]] : hCols[i]; sitios.push({ a: 't' + i, x: G.x(i), y: u._y }); });
    st.bases.forEach((b, p) => sitios.push({ a: 'b' + p, x: G.x(3 + p), y: G.y1 }));
    const pisa = s => Math.max(0, G.cw - Math.abs(cx - s.x)) * Math.max(0, G.ch * 1.2 - Math.abs(cy - s.y));
    const cerca = sitios.map(s => ({ s, v: pisa(s) })).filter(o => o.v > 0).sort((a, b) => b.v - a.v);
    for (const o of cerca) {
      // soltar en cualquier base vale: la carta va a la de su palo
      const a = o.s.a[0] === 'b' ? 'b' + M.palo(M.cartas(st, d.de, d.n)[0]) : o.s.a;
      if (juega({ de: d.de, a, n: d.n })) return;
    }
    pinta();
  };
  mesa.addEventListener('pointerup', suelta);
  mesa.addEventListener('pointercancel', suelta);

  // ---------- tiempo ----------
  function hora() { $('so-tiempo').textContent = mmss(seg); }
  let tic = Date.now();
  setInterval(() => {
    const ahora = Date.now(), dt = (ahora - tic) / 1000; tic = ahora;
    if (!st || !empezada || acabada || document.hidden || !velo.hidden) return;
    seg += Math.min(dt, 1.5); hora();
  }, 250);
  document.addEventListener('visibilitychange', () => { tic = Date.now(); if (document.hidden) salva(); });
  addEventListener('pagehide', salva);

  // ---------- carteles ----------
  function muestra(html) { cartel.innerHTML = html; velo.hidden = false; }
  function cierra() { velo.hidden = true; }
  const hechos = () => { const h = lee(HECHOS); return h && h.hoy === D.hoy ? h : { hoy: D.hoy }; };
  const alAzar = r => { const l = D.lista['r' + r]; let s; do s = l[Math.floor(Math.random() * l.length)]; while (st && s === st.semilla); return s; };
  function menu() {
    const h = hechos(), enJuego = st && !acabada && empezada;
    muestra(`<img class="so-mozo" src="/img/solitario/sota.webp" alt="">
      <p class="so-sobre">El café de la Briska</p><h2>Solitario</h2>
      <div class="so-roba" role="radiogroup" aria-label="Cuántas cartas se roban">
        <button type="button" role="radio" aria-checked="${roba === 1}" data-roba="1">Robar 1<small>tranquilo</small></button>
        <button type="button" role="radio" aria-checked="${roba === 3}" data-roba="3">Robar 3<small>de los de antes</small></button>
      </div>
      <button type="button" class="so-boton" data-va="dia">Reparto del día${h['r' + roba] ? ' <span>✓ ' + mmss(h['r' + roba]) + '</span>' : ''}</button>
      <button type="button" class="so-boton dos" data-va="azar">Reparto nuevo</button>
      ${enJuego ? '<button type="button" class="so-enlace" data-va="sigue">Seguir con esta partida</button><button type="button" class="so-enlace" data-va="repite">Volver a empezar este reparto</button>' : ''}
      <details class="so-reglas"><summary>Cómo se juega</summary>
        <p>Sube las cuatro escaleras, del as al rey, cada una de su palo. En las columnas las cartas van bajando y alternando rojo y negro, y a un hueco solo entra un rey.</p>
        <p>Toca una carta y va sola a su sitio; o arrástrala a donde quieras. Todos los repartos de este café tienen solución.</p>
      </details>`);
  }
  cartel.addEventListener('click', e => {
    audio();
    const r = e.target.closest('[data-roba]');
    if (r) { roba = +r.dataset.roba; guarda('so-roba', roba); const abierto = cartel.querySelector('details')?.open; menu(); if (abierto) cartel.querySelector('details').open = true; return; }
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    if (va === 'dia') empezar(D.dia['r' + roba], roba, D.hoy);
    else if (va === 'azar') empezar(alAzar(roba), roba);
    else if (va === 'repite') empezar(st.semilla, st.roba, delDia);
    else if (va === 'sigue') cierra();
    else if (va === 'menu') menu();
  });
  velo.addEventListener('click', e => { if (e.target === velo && st && !acabada) cierra(); });

  // ---------- ganar ----------
  let lluvia = [];
  function quitaFiesta() { lluvia.forEach(e => e.remove()); lluvia = []; }
  function fiesta() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < 36; i++) {
      const e = document.createElement('div');
      e.className = 'so-confeti' + (i % 2 ? ' roja' : ''); e.innerHTML = i % 6 === 0 ? '🥐' : palo(i % 4);
      e.style.left = (Math.random() * 94) + '%'; e.style.animationDelay = (Math.random() * 1.6) + 's'; e.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
      raiz.appendChild(e); lluvia.push(e);
    }
    setTimeout(quitaFiesta, 6000);
  }
  async function gana() {
    acabada = true; auto = false; salva(); pinta(); SON.gana(); fiesta();
    const t = Math.round(seg), res = { semilla: st.semilla, roba: st.roba, seg: Math.max(t, 1), jugadas: st.movs };
    if (delDia === D.hoy) { const h = hechos(); h['r' + st.roba] = Math.min(t, h['r' + st.roba] || t); guarda(HECHOS, h); }
    const cab = `<img class="so-mozo" src="/img/solitario/rey.webp" alt=""><p class="so-sobre">${delDia ? 'Reparto del día' : 'Partida ganada'} · robando ${res.roba}</p>
      <h2>¡Redondo!</h2><p class="so-cifra"><b>${mmss(t)}</b> en ${res.jugadas} jugadas</p>`;
    const botones = `<button type="button" class="so-boton" data-va="menu">Otra partida</button><a class="so-enlace" href="/Juegos/Records">Ver los récords</a>${deMundo ? '<a class="so-enlace" href="/Mundo/Francia">Volver a Francia</a>' : ''}`;
    setTimeout(() => muestra(cab + '<p class="so-nota">Apuntando…</p>' + botones), 900);
    const r = await manda(res);
    setTimeout(() => {
      if (velo.hidden || !acabada) return;
      const premios = (r?.briskas || []).map(b => `<p class="so-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
      muestra(cab + premios + `<p class="so-nota">${r?.rechazada ? 'Esta no cuenta para los récords: no le han salido las cuentas al café.' : !r ? 'No se ha podido apuntar. Se apuntará la próxima vez que abras el solitario.' : r.record ? '<b>¡Récord tuyo!</b>' : 'Tu mejor tiempo: ' + mmss(r.mejor) + '.'}</p>` + botones);
      if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
    }, 950);
  }
  /** Manda una victoria. Sin conexión, se queda guardada para la próxima visita. */
  async function manda(res) {
    try {
      const x = await fetch('/Juegos/Solitario?handler=Ganada', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(res) });
      if (x.ok) { guarda('so-pendiente' + yo, null); return await x.json(); }
      if (x.status < 500) { guarda('so-pendiente' + yo, null); return { rechazada: true }; }
    } catch { /* sin red */ }
    guarda('so-pendiente' + yo, res); return null;
  }

  // ---------- botones y teclas ----------
  $('so-menu').addEventListener('click', () => { audio(); menu(); });
  $('so-deshacer').addEventListener('click', () => { audio(); deshaz(); });
  $('so-pista').addEventListener('click', () => { audio(); if (!acabada && !auto) pista(); });
  $('so-auto').addEventListener('click', () => { audio(); termina(); });
  const bMudo = $('so-mudo'), pintaMudo = () => { bMudo.classList.toggle('callado', mudo); bMudo.setAttribute('aria-pressed', !mudo); };
  bMudo.addEventListener('click', () => { mudo = !mudo; guarda('so-mudo', mudo); audio(); pintaMudo(); SON.pone(); });
  addEventListener('keydown', e => {
    if (!velo.hidden) { if (e.key === 'Escape' && st && !acabada) cierra(); return; }
    if (e.ctrlKey || e.metaKey ? e.key !== 'z' : e.altKey) return;
    if (e.key === 'z') deshaz(); else if (e.key === 'h') pista(); else if (e.key === 'n') menu();
    else if (e.key === ' ') { e.preventDefault(); if (!auto) juega({ robar: true }); }
  });
  addEventListener('resize', () => { if (!st) return; medidas(); pinta(); });

  // ---------- al entrar ----------
  window.Solitario = { empezar: (semilla, r = roba) => empezar(semilla, r), estado: () => st && { semilla: st.semilla, roba: st.roba, seg, jugadas: st.movs, arriba: st.bases.reduce((a, b) => a + b.length, 0), ganada: acabada }, partida: () => st };
  pintaMudo(); medidas();
  const g = lee(CLAVE);
  if (g?.st?.col?.length === 7) {
    st = g.st; antes = g.antes || []; seg = g.seg || 0; empezada = !!g.empezada; delDia = g.delDia || null; roba = st.roba;
    cartas.forEach(e => e.style.transition = 'none'); pinta(); mesa.offsetWidth; cartas.forEach(e => e.style.transition = ''); hora();
  } else {
    const q = +new URLSearchParams(location.search).get('semilla') | 0;
    empezar(q || D.dia['r' + roba], roba, q ? null : D.hoy);
    menu();
  }
  const pendiente = lee('so-pendiente' + yo);
  if (pendiente) manda(pendiente).then(r => { if (r && !r.rechazada) di('La partida que ganaste sin conexión ya está apuntada.', 4000); });
})();
