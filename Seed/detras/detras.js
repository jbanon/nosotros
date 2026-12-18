// ¡Elsa, detrás! El servidor manda (Services/Detras.cs); aquí se pinta, se oye y se avisa de lo que hace el dedo.
(() => {
  const $ = id => document.getElementById(id), D = JSON.parse($('dt-datos').textContent), YO = D.yo;
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const token = document.querySelector('input[name=__RequestVerificationToken]').value;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CU = Object.fromEntries(D.cuescos.map(c => [c.id, c])), azar = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const E = { QUIETO: 0, APRIETA: 1, AMAGO: 2, VOLANDO: 3, VERDE: 4, LENTEJAS: 5 };
  const SORPRESAS = { 1: ['🫘 ¡NOCHE DE FABADA!', 'Todo se carga el doble de rápido'], 2: ['💡 ¡SE HA IDO LA LUZ!', '{e} solo ve sombras: ¡a escuchar!'], 3: ['🌀 ¡VENTILADOR!', '{e} puede devolver las nubes a su dueño'] };

  // ---------- Red: lo del dedo va en orden; las posiciones, la última ----------
  let cadena = Promise.resolve(), rtt = 120, moviendo = false, otraPos = null;
  const post = o => { const t = performance.now(); return fetch('/Juegos/Detras?handler=Enviar', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token }, body: JSON.stringify(o) }).then(r => { if (r.ok) rtt = rtt * .8 + Math.min(600, performance.now() - t) * .2; }).catch(() => { }); };
  const manda = o => (cadena = cadena.then(() => post(o)));
  function mandaPos(x, y) { otraPos = { k: 'm', x: +x.toFixed(3), y: +y.toFixed(3) }; if (moviendo) return; moviendo = true; const va = () => { const p = otraPos; otraPos = null; post(p).then(() => setTimeout(() => otraPos ? va() : moviendo = false, 35)); }; va(); }
  let canal = null, conectado = false;
  function conectar() {
    canal?.close(); canal = new EventSource('/Juegos/Detras?handler=Canal');
    canal.onopen = () => { conectado = true; pintaSala(); };
    canal.onerror = () => { conectado = false; pintaSala(); if (canal.readyState === 2) setTimeout(conectar, 1500); };
    canal.onmessage = e => { try { recibe(JSON.parse(e.data)); } catch (x) { console.error(x); } };
  }

  // ---------- Sonido (respeta el silencio general) ----------
  let ac, sal, mudo = false; try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const bufs = {};
  // En iPhone, el Web Audio va por la sesión «ambiente», que el silenciador deja muda: se pide «reproducción» y, para los iOS que no lo
  // admiten, suena en bucle un <audio> de silencio, que cambia la sesión. Todo al primer toque.
  let sesion = false;
  function sesionReproduccion() {
    if (sesion) return; sesion = true;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    try { const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
      const el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); el.loop = true; el.setAttribute('playsinline', ''); el.volume = .01; el.play().catch(() => { sesion = false; }); window.__dtSilencio = el; } catch { }
  }
  const audio = () => { if (mudo) return null; try { sesionReproduccion(); if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)();
      // compresor y, detrás, limitador: alto, sin saturar aunque suenen varios a la vez
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .12;
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .06;
      sal = ac.createGain(); sal.gain.value = 1.3; const fin = ac.createGain(); fin.gain.value = .96; sal.connect(comp).connect(lim).connect(fin).connect(ac.destination); }
    if (ac.state !== 'running') ac.resume(); return ac; } catch { return null; } };
  const voces = [];
  /** Que no se pisen: como mucho tres cuescos a la vez; el más viejo se apaga en 60 ms. */
  function voz(fuente, ganancia, fin) { voces.push({ fuente, ganancia, fin }); while (voces.length > 3) { const v = voces.shift(); try { v.ganancia.gain.setTargetAtTime(0, ac.currentTime, .02); v.fuente.stop(ac.currentTime + .08); } catch { } } fuente.onended = () => { const i = voces.findIndex(v => v.fuente === fuente); if (i >= 0) voces.splice(i, 1); }; }
  // Sintetizar cuesta (100-300 ms cada uno): se preparan antes, en otro hilo, a tres intensidades y en dos versiones, y al soltar se coge
  // el más cercano. Si aún no está, se hace en el momento.
  const banco = {}, NIVELES = [.25, .6, .95]; let obrero = null, cola = [], ocupado = false;
  try { obrero = new Worker(URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(new URL(D.pedos, location.href).href)}); onmessage = e => { const y = Pedos.cuesco(e.data.id, e.data.n); postMessage({ ...e.data, y }, [y.buffer]); };`], { type: 'text/javascript' })));
    obrero.onmessage = e => { const { id, n, y } = e.data; (banco[id] ??= []).push({ n, y }); ocupado = false; siguiente(); }; obrero.onerror = () => { obrero = null; }; } catch { obrero = null; }
  function siguiente() { if (ocupado || !obrero || !cola.length) return; ocupado = true; obrero.postMessage(cola.shift()); }
  function prepara(id, veces = 2) { if (!window.Pedos || id === 'letal' || (D.sonido[id] || 'n') === 'v' || banco[id]?.preparando) return; if (D.sonido[id] === 'r') { carga(id, null, true); return; } (banco[id] ??= []).preparando = true; for (let v = 0; v < veces; v++) for (const n of NIVELES) cola.push({ id, n }); siguiente(); }
  function sacaDelBanco(id, nivel) { const l = banco[id]; if (!l?.length) return null; const cerca = Math.min(...l.map(x => Math.abs(x.n - nivel))), ops = l.filter(x => Math.abs(x.n - nivel) <= cerca + .01); return ops[Math.floor(Math.random() * ops.length)].y; }
  function sintetizado(id, nivel, vol, cuando = 0) {
    const c = ac, y = sacaDelBanco(id, nivel) || window.Pedos?.cuesco(id, nivel); if (!y) return false;
    const b = c.createBuffer(1, y.length, Pedos.SR); b.copyToChannel(y, 0); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(sal); s.start(c.currentTime + .005 + cuando); voz(s, g); return true;
  }
  const carga = (id, u, real = false) => { const k = real ? id + ':r' : id; return bufs[k] ??= fetch(u || CU[id].u + (real ? '&real=true' : '&vieja=true')).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => audio() ? ac.decodeAudioData(b, ok, no) : no())).then(b => (bufs[k] = b)).catch(() => { delete bufs[k]; return null; }); };
  /** Un cuesco. nivel 0-1: cuanto más se ha aguantado, más grave, más fuerte y más largo. Cada vez sale un poco distinto. */
  async function tirar(id, nivel = .5, vol = 1, modo = D.sonido[id] || 'n') {
    const c = audio(); if (!c) return;
    if (modo !== 'v' && modo !== 'r' && sintetizado(id, nivel, vol * (modo === 'm' ? .8 : 1)) && modo === 'n') return;
    const real = modo === 'r'; let b = bufs[real ? id + ':r' : id]; if (!(b instanceof AudioBuffer)) b = await carga(id, null, real); if (!b) return; if (modo === 'm') vol *= .6;
    const t = c.currentTime + .005, r = (1.13 - .24 * nivel) * (.93 + Math.random() * .14), g = c.createGain(); g.gain.value = vol * (.75 + .5 * nivel); g.connect(sal);
    const dur = b.duration / r, corto = nivel < .14 && b.duration > .5 ? Math.max(.3, dur * .4) : dur;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (.75 + .5 * nivel), t + .006);   // sin chasquido al empezar
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.setValueAtTime(r, t); if (nivel > .5) s.playbackRate.linearRampToValueAtTime(r * (.86 + Math.random() * .1), t + dur); s.connect(g); s.start(t); voz(s, g);
    if (corto < dur) { g.gain.setValueAtTime(g.gain.value, t + corto - .06); g.gain.linearRampToValueAtTime(0, t + corto); s.stop(t + corto + .02); }
    if (nivel > .55 && id !== 'letal') {   // y la propina
      const n = nivel > .85 ? 2 + Math.floor(Math.random() * 2) : 1; let en = t + dur * .93;
      for (let i = 0; i < n; i++) { const de = b.duration * (.15 + Math.random() * .45), d = Math.min(b.duration - de, .18 + Math.random() * .3), k = r * (.95 - i * .12), q = c.createBufferSource(), h = c.createGain(); q.buffer = b; q.playbackRate.value = k; h.gain.setValueAtTime(0, en); h.gain.linearRampToValueAtTime(.95 - i * .18, en + .012); h.gain.setValueAtTime(.95 - i * .18, en + d / k * .75); h.gain.linearRampToValueAtTime(0, en + d / k); q.connect(h).connect(g); q.start(en, de, d); en += d / k + .05 + Math.random() * .13; }
    }
  }
  const nota = (f, d, o = {}) => { const c = audio(); if (!c) return; const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + (o.en || 0); s.type = o.tipo || 'triangle'; s.frequency.setValueAtTime(f, t); if (o.a) s.frequency.exponentialRampToValueAtTime(o.a, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(sal); s.start(t); s.stop(t + d + .02); };
  const ruido = (d, f, vol, en = 0, q = 1) => { const c = audio(); if (!c) return; const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; g.gain.value = vol; s.connect(w).connect(g).connect(sal); s.start(c.currentTime + en); };
  const SON = {
    pito: () => { for (let i = 0; i < 9; i++) nota(i % 2 ? 2350 : 2550, .07, { en: i * .055, vol: .16, tipo: 'square' }); nota(2450, .5, { en: .55, vol: .16, tipo: 'square' }); },
    escoba: () => ruido(.16, 900, .7, 0, .6), zasca: () => { ruido(.1, 2200, 1.3); ruido(.2, 380, 1.2, .01); nota(190, .18, { a: 60, vol: .5 }); },
    estampa: () => { ruido(.14, 600, 1.2); nota(300, .25, { a: 90, vol: .3 }); nota(1500, .9, { a: 420, vol: .07, en: .45, tipo: 'sine' }); },
    atasco: () => { nota(160, .14, { vol: .3, tipo: 'square' }); nota(120, .28, { en: .15, vol: .3, tipo: 'square' }); }, noLlega: () => nota(700, .22, { a: 260, vol: .14 }),
    silba: () => [[1319, .2], [1568, .2], [1175, .34]].forEach(([f, d], i) => nota(f, d, { en: i * .19, vol: .12, tipo: 'sine' })), escape: () => nota(900, .7, { a: 110, vol: .2 }),
    plof: () => { nota(260, .2, { a: 120, vol: .14 }); ruido(.12, 420, .25); }, sorpresa: () => [392, 523, 659, 784, 1047].forEach((f, i) => nota(f, .28, { en: i * .09, vol: .2, tipo: 'square' })), lentejada: () => { ruido(1.3, 260, 1.5, 0, .5); [0, .12, .24, .36, .5, .66].forEach(t => tirarPronto(azar(['clasico', 'trompetilla', 'timido', 'metralleta', 'volcan']), .8, t)); },
    fin: () => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, .5, { en: i * .12, vol: .16 })), cuenta: () => nota(880, .12, { vol: .16, tipo: 'square' }), viento: () => ruido(.7, 700, .8, 0, .4),
  };
  const tirarPronto = (id, n, en) => setTimeout(() => tirar(id, n), en * 1000);
  let tripa = null;
  async function tripaOn() { const c = audio(); if (!c) return; let b = bufs._tripa; if (!(b instanceof AudioBuffer)) b = await carga('_tripa', D.tripa); if (!b || !apretando) return; tripaOff(); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - .03; g.gain.value = .05; s.connect(g).connect(sal); s.start(c.currentTime, Math.random() * 2); tripa = { s, g }; }
  function tripaOff() { if (tripa) { try { tripa.g.gain.setTargetAtTime(0, ac.currentTime, .02); tripa.s.stop(ac.currentTime + .1); } catch { } tripa = null; } }
  const pintaMudo = () => { $('dt-mudo').textContent = mudo ? '🔇' : '🔊'; }; pintaMudo();
  $('dt-mudo').onclick = () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); };

  // ---------- Caras: se hinchan, enrojecen o se ponen verdes ----------
  const CARAS = {}, NIV = 7, TAM = 200;
  for (const [slug, c] of Object.entries(D.caras)) {
    const im = new Image(); im.onload = () => {
      const base = document.createElement('canvas'); base.width = base.height = TAM; const b = base.getContext('2d', { willReadFrequently: true }); b.drawImage(im, 0, 0, TAM, TAM); const O = b.getImageData(0, 0, TAM, TAM).data, r = TAM / 2;
      const hace = (k, tinte, fuerza) => { const q = document.createElement('canvas'); q.width = q.height = TAM; const x = q.getContext('2d'), I = x.createImageData(TAM, TAM), P = I.data;
        for (let j = 0; j < TAM; j++) for (let i = 0; i < TAM; i++) { const dx = (i - r) / r, dy = (j - r) / r, d = Math.hypot(dx, dy), o = (j * TAM + i) * 4; if (d > 1) continue;
          // mofletes: dos bultos a los lados de la boca, y un poco la cara entera
          let sx = dx, sy = dy; for (const [cx, cy, R, f] of [[-.34, .3, .5, .62], [.34, .3, .5, .62], [0, .05, 1, .18]]) { const ux = sx - cx, uy = sy - cy, e = Math.hypot(ux, uy) / R; if (e < 1) { const w = 1 - f * k * (1 - e * e) ** 1.5; sx = cx + ux * w; sy = cy + uy * w; } }
          const a = (clamp(Math.round(sy * r + r), 0, TAM - 1) * TAM + clamp(Math.round(sx * r + r), 0, TAM - 1)) * 4, g = (O[a] * .3 + O[a + 1] * .6 + O[a + 2] * .1) / 255;
          for (let z = 0; z < 3; z++) P[o + z] = O[a + z] * (1 - fuerza) + tinte[z] * (.35 + .8 * g) * fuerza; P[o + 3] = d > .98 ? 255 * (1 - d) / .02 : 255; }
        x.putImageData(I, 0, 0); return q; };
      CARAS[slug] = { n: Array.from({ length: NIV }, (_, i) => hace(i / (NIV - 1), [255, 45, 25], .62 * (i / (NIV - 1)) ** 1.4)), verde: hace(.35, [120, 205, 70], .62) };
    }; im.src = c.u;
  }

  // ---------- Sala ----------
  let sala = null, P = null, fase = 'sala', miCuesco = 'clasico', partidas = 0;
  const cara = s => D.caras[s]?.u || '';
  function pintaSala() {
    const b = $('dt-empezar'); if (!sala || !conectado) { b.disabled = true; b.textContent = conectado ? 'Entrando…' : 'Conectando…'; return; }
    const e = sala.escoba, hay = sala.gente.some(g => g.id === e), yo = sala.gente.find(g => g.id === YO), soy = e === YO;
    $('dt-gente').innerHTML = sala.gente.map(g => `<div class="${g.id === e ? 'esc' : ''} ${g.on ? '' : 'no'}"><img src="${cara(g.s)}" alt="">${g.id === e ? '🧹 ' : ''}${esc(g.n)}</div>`).join('') + (hay ? '' : `<div class="esc"><img src="${cara('elsa')}" alt="">🧹 Elsa<br><small>la máquina</small></div>`);
    miCuesco = yo?.c || miCuesco; prepara(miCuesco); const c = CU[miCuesco]; $('dt-nom').textContent = c.n; $('dt-fra').textContent = c.f; $('dt-cuantos').textContent = `Puedes tirarte cualquiera. Coleccionados: ${sala.tiene.length} de ${D.cuescos.length} (jugando caen más).`;
    const otros = sala.gente.filter(g => g.on && g.id !== e).length, o = [];
    if (sala.mando) o.push(`<div class="dt-fila"><button data-r="-1" aria-label="Menos">−</button><b>${sala.rivales} contra ${hay ? esc(sala.gente.find(g => g.id === e).n) : 'Elsa'}</b><button data-r="1" aria-label="Más">+</button></div>${sala.rivales > otros ? `<small>${sala.rivales - otros} ${sala.rivales - otros === 1 ? 'lo pone' : 'los pone'} la máquina</small>` : ''}`);
    if (sala.prueba && !sala.gente.some(g => g.s === 'elsa')) o.push(`<button data-e="${sala.quiero ? 0 : 1}" class="${sala.quiero ? 'si' : ''}">${sala.quiero ? '🧹 Llevas tú la escoba (cambiar)' : '🧹 Probar a llevar la escoba'}</button>`);
    if (yo?.s === 'elsa' && sala.partidas > 0 && sala.gente.length > 1) o.push(`<small>La escoba es tuya, pero puedes prestarla:</small><div class="dt-fila" style="flex-wrap:wrap">${sala.gente.filter(g => g.id !== YO).map(g => `<button data-c="${g.id === e ? 0 : g.id}" class="${g.id === e ? 'si' : ''}">${esc(g.n)}</button>`).join('')}</div>`);
    $('dt-opciones').innerHTML = o.join('');
    b.disabled = !sala.mando; b.textContent = sala.mando ? (soy ? '🧹 ¡Que empiece!' : '💨 ¡Empezar!') : 'Elsa dice cuándo se empieza…';
    const f = $('dt-otra'); if (f) { f.disabled = !sala.mando; f.textContent = sala.mando ? 'Otra partida' : 'Elsa dice cuándo…'; }
  }
  $('dt-opciones').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.r) manda({ k: 'rivales', n: sala.rivales + +b.dataset.r }); if (b.dataset.e) manda({ k: 'escoba', si: b.dataset.e === '1' }); if (b.dataset.c) manda({ k: 'cede', a: +b.dataset.c }); };
  const gira = d => { if (!sala) return; const l = D.cuescos, i = l.findIndex(c => c.id === miCuesco); miCuesco = l[(i + d + l.length) % l.length].id; const y = sala.gente.find(g => g.id === YO); if (y) y.c = miCuesco; pintaSala(); manda({ k: 'cuesco', id: miCuesco }); tirar(miCuesco, .5); };
  $('dt-ant').onclick = () => gira(-1); $('dt-sig').onclick = () => gira(1);
  $('dt-prueba').onclick = () => { tirar(miCuesco, .3 + Math.random() * .7); const b = $('dt-prueba'); b.classList.remove('suena'); void b.offsetWidth; b.classList.add('suena'); };
  $('dt-empezar').onclick = () => { audio(); despierta(); manda({ k: 'empezar' }); };
  $('dt-irse').onclick = () => { fetch('/Juegos/Detras?handler=Irse', { method: 'POST', keepalive: true, headers: { RequestVerificationToken: token } }); };
  const todos = $('dt-todos');
  if (todos) {
    const pinta = () => { todos.innerHTML = D.cuescos.map((c, i) => `<div><b>${i + 1}. ${esc(c.n)}</b>${[...(D.reales.includes(c.id) ? [['r', 'Real']] : []), ['v', 'Grabación'], ['n', 'Nueva'], ['m', 'Las dos']].map(([k, t]) => `<button type="button" data-id="${c.id}" data-m="${k}" class="${D.sonido[c.id] === k ? 'si' : ''}">${D.sonido[c.id] === k ? '✓ ' : '▶ '}${t}</button>`).join('')}</div>`).join(''); };
    pinta();
    todos.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const { id, m } = b.dataset; tirar(id, Math.random() < .5 ? .35 : .9, 1, m);
      if (D.sonido[id] !== m) { D.sonido[id] = m; pinta(); fetch(`/Juegos/Detras?handler=Sonido&id=${id}&modo=${m}`, { method: 'POST', headers: { RequestVerificationToken: token } }); } };
  }
  $('dt-nooigo').onclick = () => { $('dt-ayuda').hidden = false; sesion = false; audio(); tirar(miCuesco, .6); };

  // ---------- Lo que llega ----------
  let buf = [], llegada = 0, tServ = 0, desf = null, efectos = [], aprietoDesde = 0, apretando = false, fuera = false, sigo = null, demo = 0, activa = 0, ultimo = null, finalMsg = null, dado = null, repe = null;
  const mio = () => P ? P.corro.findIndex(c => c.id === YO) : -1, soyElsa = () => P?.escoba.id === YO;
  function recibe(m) {
    if (m.k === 'e') { const a = performance.now(), d = m.t - a; desf = desf == null || Math.abs(d - desf) > 400 ? d : Math.max(desf - .4, d > desf ? desf + (d - desf) * .25 : desf); buf.push(m); if (buf.length > 30) buf.shift(); ultimo = m; activa = m.s; hud(m); return; }
    if (m.k === 'v') { for (const v of m.v) suceso(v); return; }
    if (m.k === 'c') { rotulo(m.t); return; }
    if (m.k === 'sala') { sala = m; partidas = m.partidas; if (m.fase === 'sala' && fase !== 'sala' && fase !== 'final') aSala(); pintaSala(); return; }
    if (m.k === 'partida') { P = m; despierta(); for (const c of m.corro) if (c.id === YO || !c.id && m.altavoz === YO) prepara(c.c, c.id === YO ? 2 : 1); finalMsg = null; repe = null; $('dt-final').hidden = true; $('dt-sala').hidden = true; $('dt-juego').hidden = false; buf = []; ultimo = null; desf = null; efectos = []; activa = 0; marcador(m.marcador); preparaMandos(); for (const c of P.corro) if (c.id === YO || !c.id && P.altavoz === YO) carga(c.c); carga('_tripa', D.tripa); if (m.fase === 'ronda') { fase = 'ronda'; $('dt-cartel').hidden = true; } medir(); return; }
    if (m.k === 'fase') { pasaFase(m); return; }
    if (m.k === 'cambia') { const c = P?.corro[m.i]; if (!c) return; c.c = m.c; if (c.id === YO || !c.id && P.altavoz === YO) prepara(m.c, c.id === YO ? 2 : 1); if (c.id === YO) { ojeo = null; pintaMio(); } return; }
    if (m.k === 'confisca') { const c = P?.corro[m.i]; if (!c) return; (c.x ??= []).push(m.antes); c.c = m.c; if (c.id === YO) { ojeo = null; pintaMio(); } if (c.id === YO || !c.id && P.altavoz === YO) { if (D.sonido[m.c] !== 'r') carga(m.c); prepara(m.c, 1); } if (c.id === YO) toast(`Te han confiscado «${CU[m.antes].n}». Ahora llevas «${CU[m.c].n}».`); return; }
    if (m.k === 'dado') { dado = m.dado; if (!$('dt-final').hidden && !repe) sacaDado(); return; }
    if (m.k === 'final') { finalMsg = m; suelta(true); fase = 'final'; if (m.repe?.e?.length > 8) verRepe(m); else pintaFinal(m); }
  }
  // que no se apague la pantalla a mitad
  let luzFija = null; const despierta = async () => { try { luzFija ??= await navigator.wakeLock?.request('screen'); luzFija?.addEventListener('release', () => { luzFija = null; }); } catch { } };
  function aSala() { fase = 'sala'; P = null; suelta(true); $('dt-juego').hidden = true; $('dt-final').hidden = true; $('dt-sala').hidden = false; }
  const marcador = a => { $('dt-marcador').innerHTML = `<span>🧹${a[0]}</span><span>💨${a[1]}</span>`; };
  let tCartel = 0;
  function cartel(html, ms, abajo) { const c = $('dt-cartel'); c.innerHTML = html; c.className = 'dt-cartel' + (abajo ? ' abajo' : ''); c.hidden = false; clearTimeout(tCartel); if (ms) tCartel = setTimeout(() => { c.hidden = true; }, ms); }
  function pasaFase(m) {
    fase = m.f; marcador(m.marcador); const el = P?.escoba.n || 'Elsa';
    if (m.f === 'cuenta') {
      demo = performance.now();
      const yoE = soyElsa();
      cartel(yoE ? `<p>🧹 <b>Tú llevas la escoba.</b><br>Arrastra para moverte y toca a quien apriete.<br>El círculo amarillo es hasta donde llegas: en el centro, a todos por los pelos; <b>arrimada, pegas antes… pero no llegas a los de enfrente.</b></p>` : `<p>💨 <b>Deja el dedo en el botón</b> para apretar y suelta para tirártelo.<br>Saca el dedo antes de soltar y será un <b>amago</b>.<br>El círculo amarillo es hasta donde llega ${esc(el)}: <b>si estás fuera, ¡aprovecha!</b></p>`, m.ms - 100, true);
      [m.ms - 3000, m.ms - 2000, m.ms - 1000].forEach(t => setTimeout(() => fase === 'cuenta' && SON.cuenta(), t));
    } else if (m.f === 'ronda') { $('dt-cartel').hidden = true; SON.pito(); briska('pita', 900); cartel(`<h2>Ronda ${m.ronda}</h2>`, 900); buf = []; desf = null; }
    else if (m.f === 'entre') { suelta(true); const ultima = m.ronda >= 3; if (!ultima) setTimeout(() => { if (fase === 'entre') cartel(`<img src="${D.arbitra}" alt=""><h2>${m.marcador[0]} – ${m.marcador[1]}</h2><p>🧹 ${esc(el)} · 💨 la banda</p><p>Ventilad un poco. Sigue la ronda ${m.ronda + 1}…</p>`, 0); }, 1700); }
  }
  function hud(m) {
    const q = Math.ceil(m.q / 1000), t = $('dt-tiempo'); t.textContent = q; t.classList.toggle('ya', q <= 10); $('dt-pinza').style.width = m.p * 100 + '%'; $('dt-pinza').parentElement.parentElement.classList.toggle('poca', m.p < .3);
    $('dt-lenteja').hidden = !(soyElsa() && m.l); $('dt-ventila').hidden = $('dt-briska').hidden = false; $('dt-ventila').hidden = !(soyElsa() && m.s === 3); $('dt-briska').hidden = !$('dt-ventila').hidden;
    const i = mio(); if (i >= 0) { const e = m.a[i][0], b = $('dt-boton'); b.classList.toggle('no', e >= 3); if (e >= 3 && apretando) suelta(true, true); if (!apretando) $('dt-bt').textContent = e === 3 ? '¡Plaf!' : e === 4 ? '🤢' : e === 5 ? '🫘' : 'APRIETA'; }
  }
  let tRot = 0, tToast = 0, tBri = 0;
  function rotulo(t) { const r = $('dt-rotulo'); r.hidden = true; void r.offsetWidth; r.textContent = t; r.hidden = false; clearTimeout(tRot); tRot = setTimeout(() => { r.hidden = true; }, 3300); }
  function toast(t) { const r = $('dt-toast'); r.textContent = t; r.hidden = false; clearTimeout(tToast); tToast = setTimeout(() => { r.hidden = true; }, 2600); }
  function briska(c, ms) { const b = $('dt-briska'); b.src = c === 'cae' ? D.desmayo : D.arbitra; b.className = 'dt-briska ' + c; clearTimeout(tBri); tBri = setTimeout(() => { b.className = 'dt-briska'; b.src = D.arbitra; }, ms); }
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };
  function suceso([t, a, b, v], rep) {
    const A = P?.corro[a], yoE = soyElsa(), ahora = performance.now();
    if (t === 'suelta' && !rep) { if (!A.id && P.altavoz === YO && A.c !== 'letal') tirar(A.c, v, .9); }
    else if (t === 'llega') { if (yoE) { SON.plof(); vibra(40); } efectos.push({ t: 'mas', i: a, v: b, d: ahora }); const p = $('dt-pinza').parentElement.parentElement; p.classList.remove('golpe'); void p.offsetWidth; p.classList.add('golpe'); if (v > .7) briska('uf', 700); }
    else if (t === 'sincro') { briska('cae', 3200); efectos.push({ t: 'sincro', i: a, j: b, d: ahora }); }
    else if (t === 'golpe') { if (yoE) SON.escoba(); }
    else if (t === 'escobazo') { efectos.push({ t: 'vuela', i: a, d: ahora, g: (Math.random() - .5) * 1.4, x: (Math.random() - .5) * .3 }); if (yoE) SON.zasca(); if (A.id === YO || !yoE) setTimeout(SON.estampa, 330); if (A.id === YO) { vibra([60, 40, 120]); suelta(true, true); } }
    else if (t === 'atasco') { efectos.push({ t: 'texto', x: '¡ATASCADA!', i: a, d: ahora, c: '#ffe14d' }); if (yoE) { SON.atasco(); vibra(180); } }
    else if (t === 'noLlega') { efectos.push({ t: 'texto', x: '¡No llegas!', i: a, d: ahora, c: '#9fd6ff' }); if (yoE) SON.noLlega(); }
    else if (t === 'escape') { efectos.push({ t: 'escape', i: a, d: ahora }); if (A.id === YO) { suelta(true, true); tirar(A.c, 1); vibra([200]); } else if (!A.id && P.altavoz === YO) tirar(A.c, 1, .9); }
    else if (t === 'lentejada') { SON.lentejada(); briska('cae', 2600); efectos.push({ t: 'lentejas', d: ahora }); vibra([80, 40, 80, 40, 200]); suelta(true, true); }
    else if (t === 'devuelta') { efectos.push({ t: 'texto', x: '¡Devuelto!', i: a, d: ahora, c: '#7be0ff' }); SON.viento(); if (A.id === YO) suelta(true, true); }
    else if (t === 'ventilador') { if (yoE) SON.viento(); efectos.push({ t: 'aire', d: ahora }); }
    else if (t === 'sorpresa') { const [x, y] = SORPRESAS[a], s = $('dt-sorpresa'); s.innerHTML = `${x}<small>${esc(y.replace('{e}', P.escoba.n))}</small>`; s.hidden = true; void s.offsetWidth; s.hidden = false; SON.sorpresa(); setTimeout(() => { s.hidden = true; }, 2000); }
    else if (t === 'finRonda') { if (!rep) { SON.pito(); cartel(a ? `<h2>¡Aguantó la pinza!</h2><p>Ronda para ${esc(P.escoba.n)} 🧹</p>` : `<h2>¡Saltó la pinza!</h2><p>Ronda para la banda 💨</p>`, 1700); if (!a) briska('cae', 3000); } }
  }

  // ---------- Mandos ----------
  const cv = $('dt-lienzo'), cx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, G = { x: 0, y: 0, rx: 1, ry: 1, f: 30 };
  // Cámara: el campo con la misma escala a lo ancho y a lo largo (las distancias son las de verdad), girado para que cada uno se vea abajo,
  // y encuadrado entero: siempre se ven todos los rivales.
  function medir() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !P) return; dpr = Math.min(2.5, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    const at = !soyElsa() && mio() >= 0, f = Math.min(W * .098, H * .056), arr = 92 + f * 1.25, aba = at ? Math.min(W * .44, H * .24, 190) + 40 + f * 1.6 : 24 + f * 1.9;
    // si el campo, girado del todo, quedara pequeño (los de los lados lo ven atravesado), se inclina menos: tú, siempre en la mitad de abajo
    const enc = th => {
      const c = Math.cos(th), s = Math.sin(th), rot = (x, y) => [x * c - y * s, x * s + y * c];
      const pts = []; for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283; pts.push(rot(Math.sin(a) * P.ancho, Math.cos(a) * P.alto)); }
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
      const esc = Math.min((W - f * 2.7) / bw, (H - arr - aba - f * .6) / bh);
      return { c, s, k: esc, x: W / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * esc, y: (arr + H - aba) / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * esc, f, th };
    };
    G = enc(0);
    if (at) {
      const a = P.corro[mio()].a, th0 = Math.atan2(Math.sin(a) * P.ancho, Math.cos(a) * P.alto);
      let mejor = enc(th0); for (let k = 1; k <= 12; k++) for (const z of [-1, 1]) { const g = enc(th0 + z * k * .065); if (g.k > mejor.k * 1.03) mejor = g; } G = mejor;
    }
  }
  addEventListener('resize', medir);
  // el cuesco que llevas, a mano durante la partida: ◀ ▶ (los confiscados salen tachados y no se pueden poner)
  let ojeo = null;
  function pintaMio() {
    const i = mio(), b = $('dt-mio'); if (!P || i < 0 || soyElsa()) { b.hidden = true; return; } b.hidden = false;
    const c = P.corro[i], id = ojeo ?? c.c, no = (c.x || []).includes(id), n = $('dt-mnom');
    n.textContent = CU[id]?.n || id; n.classList.toggle('no', no); $('dt-mnota').textContent = no ? 'confiscado' : id === c.c ? 'puesto' : '…';
  }
  function giraMio(d) {
    const i = mio(); if (!P || i < 0 || soyElsa() || apretando) return; const c = P.corro[i], l = D.cuescos, k = l.findIndex(x => x.id === (ojeo ?? c.c));
    const id = l[(k + d + l.length) % l.length].id; ojeo = id; pintaMio(); if ((c.x || []).includes(id)) return;
    audio(); manda({ k: 'cuesco', id }); if (id !== 'letal') tirar(id, .25, .3); else nota(220, .25, { vol: .05 });
  }
  $('dt-mant').addEventListener('pointerdown', e => { e.preventDefault(); giraMio(-1); }); $('dt-msig').addEventListener('pointerdown', e => { e.preventDefault(); giraMio(1); });
  function preparaMandos() { W = 0; $('dt-boton').hidden = soyElsa() || mio() < 0; ojeo = null; pintaMio(); $('dt-briska').style.cssText = soyElsa() ? '' : 'width:78px'; }
  const boton = $('dt-boton');
  function aprieta(id) { if (fase !== 'ronda' || apretando || !ultimo) return; const i = mio(); if (i < 0 || ultimo.a[i][0] >= 3) return; apretando = true; fuera = false; sigo = id; aprietoDesde = performance.now(); boton.classList.add('on'); manda({ k: 'p' }); tripaOn(); vibra(15); }
  function suelta(nada, callado) {
    if (!apretando) return; const d = performance.now() - aprietoDesde, i = mio(); apretando = false; sigo = null; tripaOff(); boton.classList.remove('on', 'lejos', 'lim'); $('dt-aro').setAttribute('stroke-dasharray', '0 100');
    if (callado) return; if (nada) { manda({ k: 's', a: true, d: Math.round(d) }); return; }
    const a = fuera; manda({ k: 's', a, d: Math.round(d) });
    if (a) SON.silba(); else if (i >= 0 && P.corro[i].c !== 'letal') { const n = clamp(d / cargaMs(i), 0, 1); if (n >= .04) tirar(P.corro[i].c, n); }
  }
  const cargaMs = i => P.carga * (P.corro[i].c === 'letal' ? 1.5 : 1) * (activa === 1 ? .5 : 1);
  boton.addEventListener('pointerdown', e => { e.preventDefault(); audio(); aprieta(e.pointerId); try { boton.setPointerCapture(e.pointerId); } catch { } });
  boton.addEventListener('pointermove', e => { if (!apretando || e.pointerId !== sigo) return; const r = boton.getBoundingClientRect(), k = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2); const f = k > 1.3; if (f !== fuera) { fuera = f; boton.classList.toggle('lejos', f); } });
  boton.addEventListener('pointerup', e => { if (e.pointerId === sigo) suelta(); }); boton.addEventListener('pointercancel', e => { if (e.pointerId === sigo) suelta(true); });
  // Elsa
  const local = { x: 0, y: 0, mx: 0, my: 0 }; let arrastra = null;
  const aMundo = (px, py) => { const x = (px - G.x) / G.k, y = (py - G.y) / G.k; return [x * G.c + y * G.s, -x * G.s + y * G.c]; };
  function aMargen(x, y) { const m = Math.hypot(x / P.ancho, y / P.alto), k = P.margen; return m > k ? [x / m * k, y / m * k] : [x, y]; }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); audio(); if (!P || !soyElsa() || fase !== 'ronda' || !ultimo) return;
    let mejor = -1, md = G.f * 1.55; P.corro.forEach((c, i) => { const [x, y] = sitio(i), d = Math.hypot(e.clientX - x, e.clientY - y); if (d < md) { md = d; mejor = i; } });
    if (mejor >= 0) { if (ultimo.a[mejor][0] < 3) manda({ k: 'g', i: mejor, v: Math.round(RETARDO + rtt) }); return; }
    arrastra = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch { } lleva(e);
  });
  const lleva = e => { const [x, y] = aMargen(...aMundo(e.clientX, e.clientY)); local.mx = x; local.my = y; mandaPos(x, y); };
  cv.addEventListener('pointermove', e => { if (e.pointerId === arrastra) lleva(e); }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, e => { if (e.pointerId === arrastra) arrastra = null; }));
  $('dt-lenteja').addEventListener('pointerdown', e => { e.preventDefault(); manda({ k: 'l' }); }); $('dt-ventila').addEventListener('pointerdown', e => { e.preventDefault(); manda({ k: 'v' }); });
  ['contextmenu', 'selectstart', 'gesturestart', 'dblclick'].forEach(k => $('dt-juego').addEventListener(k, e => e.preventDefault())); $('dt-juego').addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && P && mio() >= 0) { e.preventDefault(); audio(); aprieta('tecla'); } }); addEventListener('keyup', e => { if (e.code === 'Space') suelta(); });

  // ---------- Dibujo ----------
  const RETARDO = 70; let tAntes = 0, corre = { x: 0, y: 0, v: 0, dx: 0, dy: 1, polvo: [] };
  const giro = () => { const i = mio(); return soyElsa() || i < 0 ? 0 : P.corro[i].a; };
  const aPant = (x, y) => [G.x + (x * G.c - y * G.s) * G.k, G.y + (x * G.s + y * G.c) * G.k];
  function sitio(i, rad = 1) { const a = P.corro[i].a; return aPant(Math.sin(a) * P.ancho * rad, Math.cos(a) * P.alto * rad); }
  function interpola(t) { if (!buf.length) return null; let b = buf[buf.length - 1], a = b; for (let i = buf.length - 1; i > 0; i--) if (buf[i - 1].t <= t) { a = buf[i - 1]; b = buf[i]; break; } const k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1, L = (p, q) => p + (q - p) * k; return { ...b, x: L(a.x, b.x), y: L(a.y, b.y), a: b.a.map((v, i) => [v[0], v[0] === 1 && a.a[i][0] === 1 ? L(a.a[i][1], v[1]) : v[1], v[2]]), n: b.n.map(n => { const z = a.n.find(q => q[0] === n[0]); return z ? [n[0], n[1], L(z[2], n[2]), ...n.slice(3)] : n; }) }; }
  const texto = (s, x, y, t, c = '#fff', g = 5) => { cx.font = `900 ${t}px Nunito, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round'; cx.lineWidth = g; cx.strokeStyle = '#2a1240'; cx.strokeText(s, x, y); cx.fillStyle = c; cx.fillText(s, x, y); };
  const emoji = (s, x, y, t) => { cx.font = `${t}px sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#000'; cx.fillText(s, x, y); };
  function carita(slug, x, y, r, o = {}) {
    const C = CARAS[slug]; cx.save(); cx.translate(x, y); if (o.gira) cx.rotate(o.gira); cx.scale(o.sx || 1, o.sy || 1); if (o.alfa != null) cx.globalAlpha = o.alfa;
    cx.beginPath(); cx.arc(0, 0, r + Math.max(2.5, r * .075), 0, 7); cx.fillStyle = o.borde || '#1b1030'; cx.fill();
    if (C && !o.sombra) cx.drawImage(o.verde ? C.verde : C.n[clamp(Math.round((o.nivel || 0) * (NIV - 1)), 0, NIV - 1)], -r, -r, r * 2, r * 2); else { cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fillStyle = o.sombra ? '#07040f' : D.caras[slug]?.c || '#888'; cx.fill(); } cx.restore();
  }
  function fondo(t) {
    const g = cx.createRadialGradient(G.x, G.y, 10, G.x, G.y, Math.max(W, H) * .75); g.addColorStop(0, activa === 1 ? '#b5662a' : '#7a4fc0'); g.addColorStop(1, activa === 1 ? '#4a1f0c' : '#221443'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(G.x, G.y); cx.rotate(G.th); cx.scale(G.k * P.ancho, G.k * P.alto); cx.beginPath(); cx.arc(0, 0, 1.02, 0, 7); cx.fillStyle = '#e9b87a'; cx.fill(); cx.beginPath(); cx.arc(0, 0, .97, 0, 7); cx.fillStyle = '#c9444f'; cx.fill(); for (const [r, c] of [[.84, '#e8c15a'], [.8, '#b83645'], [.42, '#e8c15a'], [.39, '#c9444f']]) { cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fillStyle = c; cx.fill(); } cx.restore();   // la alfombra
    if (activa === 1 && !QUIETO) for (let i = 0; i < 12; i++) emoji('🫘', (i * 97 + t * .02 * (i % 3 + 1)) % W, (i * 173 + t * .12) % (H + 40) - 20, 18);
  }
  function escobaDe(m, ex, ey, t) {
    const R = G.f * 1.28; let ang = Math.sin(t / 500) * .25 - 2.3, largo = R * 1.75, k = 0;
    if (m.b > 0) { cx.save(); cx.translate(ex + R * 1.15, ey + R * .2); cx.rotate(Math.sin(t / 40) * .06); palo(0, -R * 1.5, 0, R * .9, R); cx.restore(); return; }
    if (m.g) { const [tx, ty] = sitio(m.g[0]), d = Math.hypot(tx - ex, ty - ey), a = Math.atan2(ty - ey, tx - ex); k = clamp(1 - (m.g[1] - RETARDO * 0) / m.g[2], 0, 1); const llega = alcanza(m, m.g[0]); ang = a - (1 - k) * 2.1; largo = R + (d - R) * (llega ? .4 + .6 * k : .4 + .28 * k); }
    palo(ex + Math.cos(ang) * R * .5, ey + Math.sin(ang) * R * .5, ex + Math.cos(ang) * largo, ey + Math.sin(ang) * largo, R, k);
  }
  function palo(x1, y1, x2, y2, R) {
    const a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1); cx.save(); cx.translate(x1, y1); cx.rotate(a); cx.lineCap = 'round'; cx.strokeStyle = '#2a1240'; cx.lineWidth = R * .26; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(l - R * .5, 0); cx.stroke(); cx.strokeStyle = '#c98a4b'; cx.lineWidth = R * .15; cx.stroke();
    cx.beginPath(); cx.moveTo(l - R * .55, -R * .2); cx.lineTo(l + R * .22, -R * .5); cx.quadraticCurveTo(l + R * .34, 0, l + R * .22, R * .5); cx.lineTo(l - R * .55, R * .2); cx.closePath(); cx.fillStyle = '#f0c552'; cx.fill(); cx.lineWidth = R * .07; cx.strokeStyle = '#2a1240'; cx.stroke(); cx.strokeStyle = '#c08a22'; cx.lineWidth = R * .04; for (const q of [-.28, -.1, .1, .28]) { cx.beginPath(); cx.moveTo(l - R * .4, q * R * .6); cx.lineTo(l + R * .2, q * R * 1.2); cx.stroke(); } cx.fillStyle = '#e0263c'; cx.fillRect(l - R * .6, -R * .22, R * .14, R * .44); cx.restore();
  }
  const alcanza = (m, i) => { const a = P.corro[i].a; return Math.hypot(m.x - Math.sin(a) * P.ancho, m.y - Math.cos(a) * P.alto) <= P.alcance; };
  function nube(x, y, r, o) { cx.save(); cx.globalAlpha = o.alfa; for (let i = 0; i < 6; i++) { const a = i * 1.05 + o.t / 700, q = r * (.55 + .12 * Math.sin(o.t / 160 + i * 2)); cx.beginPath(); cx.arc(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .42, q, 0, 7); cx.fillStyle = o.triple ? ['#ffd23f', '#ff8fd0', '#8fe36b'][i % 3] : ['#a6cf4a', '#8bb93a', '#c0dd6a'][i % 3]; cx.fill(); } cx.restore(); }

  function escenaDe(m, t) {
    const yoE = soyElsa(), ciega = yoE && m.s === 2, luzFuera = m.s === 2; cx.setTransform(dpr, 0, 0, dpr, 0, 0); fondo(t);
    let [ex, ey] = aPant(m.x, m.y);
    // hasta dónde llega la escoba
    cx.save(); cx.translate(ex, ey); cx.beginPath(); cx.arc(0, 0, G.k * P.alcance, 0, 7); cx.fillStyle = 'rgba(255,225,77,.17)'; cx.fill(); cx.setLineDash([12, 9]); cx.lineDashOffset = -t / 40; cx.lineWidth = 4; cx.strokeStyle = 'rgba(255,225,77,.95)'; cx.stroke(); cx.restore();
    P.corro.forEach((c, i) => {
      const [e, q, pts] = m.a[i], [x, y] = sitio(i), k = q / 100, llega = alcanza(m, i), yo = c.id === YO; let r = G.f;
      if (e === E.VOLANDO) { emoji('💫', x, y, r * 1.1); } else {
        const tem = QUIETO ? 0 : k > .2 ? (k - .1) * r * .16 : 0, dx = Math.sin(t / 13 + i) * tem, dy = Math.cos(t / 11 + i * 2) * tem * .7;
        if (llega && !ciega) { cx.beginPath(); cx.arc(x, y, r * 1.28, 0, 7); cx.strokeStyle = '#ffe14d'; cx.lineWidth = 4; cx.stroke(); }
        const s = 1 + .34 * k; carita(c.s, x + dx, y + dy, r, { nivel: k, sx: s * (1 + .08 * k * Math.sin(t / 60)), sy: s * .98, verde: e === E.VERDE || e === E.LENTEJAS, sombra: ciega, borde: yo ? '#fff' : '#1b1030' });
        if (!llega && !ciega) { cx.beginPath(); cx.arc(x, y, r * s * 1.08, 0, 7); cx.fillStyle = 'rgba(40,50,120,.36)'; cx.fill(); }
        if (!ciega) {
          if (k > .55) for (const z of [-1, 1]) emoji('💨', x + z * r * (1.35 + .15 * Math.sin(t / 90)), y - r * .5, r * .55);
          if (k > .35) emoji('💦', x + r * .75, y - r * .85, r * .5);
          if (e === E.AMAGO) { emoji('😇', x, y - r * 1.35, r * .8); emoji('🎵', x + r * 1.15, y - r * .7 + Math.sin(t / 120) * 4, r * .55); }
          if (e === E.VERDE) emoji('🤢', x + r * .8, y - r * .8, r * .8); if (e === E.LENTEJAS) emoji('🫘', x + r * .8, y - r * .8, r * .8);
        }
      }
      texto(yo ? 'TÚ' : c.n, x, y + G.f * 1.5, Math.max(12, G.f * .38), yo ? '#ffe14d' : '#fff', 4); if (!yoE || fase === 'final') texto(String(pts), x, y + G.f * 1.95, Math.max(10, G.f * .3), '#cfc3ff', 3);
    });
    for (const n of m.n) { const [x, y] = sitio(n[1], .86), p = n[2] / 100, c = n[3] / 100, wx = Math.sin(t / 130 + n[0]) * 9; nube(x + (ex - x) * p + wx, y + (ey - y) * p, G.f * (.45 + 1.0 * c) * (n[5] ? 1.3 : 1) * (.7 + .5 * p), { alfa: n[4] ? .13 : .8, triple: n[5], t: t + n[0] * 99 }); }
    // ella: si corre, polvo, balanceo y la escoba arrastrando por detrás
    const R = G.f * 1.28, mal = m.p < .3, vx = ex - corre.x, vy = ey - corre.y, dl = Math.hypot(vx, vy); corre.x = ex; corre.y = ey;
    corre.v = corre.v * .8 + Math.min(dl, 30) * .2; if (dl > .3) { corre.dx = vx / dl; corre.dy = vy / dl; }
    const corriendo = corre.v > .9 && !QUIETO;
    if (corriendo && Math.random() < .7) corre.polvo.push({ x: ex - corre.dx * R * .6 + (Math.random() - .5) * R * .7, y: ey + R * .9 + (Math.random() - .5) * 8, t, r: R * (.2 + Math.random() * .2) });
    corre.polvo = corre.polvo.filter(p => t - p.t < 650); for (const p of corre.polvo) { const k = (t - p.t) / 650; cx.beginPath(); cx.arc(p.x, p.y - k * 14, p.r * (1 + k * 1.6), 0, 7); cx.fillStyle = `rgba(226,205,170,${.55 * (1 - k)})`; cx.fill(); }
    const bota = corriendo ? Math.abs(Math.sin(t / 70)) * R * .14 : 0; ey -= bota; cx.beginPath(); cx.ellipse(ex, ey + R * 1.02, R * .85, R * .25, 0, 0, 7); cx.fillStyle = '#0004'; cx.fill();
    if (!m.g) { if (corriendo && !m.b) { const a = Math.atan2(-corre.dy, -corre.dx), l = R * 1.9; palo(ex + Math.cos(a) * R * .4, ey + Math.sin(a) * R * .4 + R * .3, ex + Math.cos(a) * l, ey + Math.sin(a) * l + R * .75, R); for (const z of [-1, 1]) { cx.strokeStyle = 'rgba(120,70,40,.35)'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(ex + Math.cos(a) * l + z * 6, ey + Math.sin(a) * l + R * .8); cx.lineTo(ex + Math.cos(a) * l * 1.5 + z * 6, ey + Math.sin(a) * l * 1.5 + R * .8); cx.stroke(); } } else escobaDe(m, ex, ey, t); }
    carita(P.escoba.s, ex, ey, R, { borde: '#ffe14d', verde: mal && Math.sin(t / 110) > .2, gira: m.b > 0 && !QUIETO ? Math.sin(t / 50) * .08 : corriendo ? clamp(corre.dx, -1, 1) * .15 + Math.sin(t / 70) * .06 : 0 }); emoji('👑', ex, ey - R * 1.18, R * .95); pinza(ex, ey + R * .14, R * .25, mal ? Math.sin(t / 40) * .2 : 0); if (m.g) escobaDe(m, ex, ey, t); if (m.b > 0) emoji('💢', ex - R, ey - R * .8, R * .6);
    if (m.h >= 2) texto(`${m.h} seguidos`, ex, ey + R * 1.5, G.f * .4, '#ffe14d', 4);
    if (luzFuera) { const g = cx.createRadialGradient(ex, ey, R, ex, ey, G.k * (yoE ? 1.65 : 3.6)); g.addColorStop(0, 'rgba(5,3,20,0)'); g.addColorStop(1, yoE ? 'rgba(5,3,20,.9)' : 'rgba(5,3,20,.72)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); if (yoE) P.corro.forEach((c, i) => { const [x, y] = sitio(i); cx.beginPath(); cx.arc(x, y, G.f, 0, 7); cx.fillStyle = '#000'; cx.fill(); cx.strokeStyle = '#6a5aa8'; cx.lineWidth = 2; cx.stroke(); texto('?', x, y, G.f, '#6a5aa8', 0.1); texto(c.n, x, y + G.f * 1.5, Math.max(12, G.f * .38), '#a99be0', 4); }); }
    pintaEfectos(t, ex, ey, R, yoE);
  }
  function pinza(x, y, r, g) { cx.save(); cx.translate(x, y); cx.rotate(g); cx.lineWidth = r * .16; cx.strokeStyle = '#2a1240'; for (const s of [-1, 1]) { cx.beginPath(); cx.moveTo(s * r * .12, -r * .1); cx.lineTo(s * r * .42, -r * 1.25); cx.lineTo(s * r * .8, -r * 1.2); cx.lineTo(s * r * .52, r * .75); cx.lineTo(s * r * .1, r * .75); cx.closePath(); cx.fillStyle = s < 0 ? '#f7c04a' : '#e59a2a'; cx.fill(); cx.stroke(); } cx.restore(); }
  const durV = (e, yoE) => yoE ? 1150 : P.corro[e.i].id === YO || repe ? 2200 : 1450;
  function pintaEfectos(t, ex, ey, R, yoE) {
    efectos = efectos.filter(e => t - e.d < (e.t === 'vuela' ? durV(e, yoE) : e.t === 'lentejas' ? 1500 : e.t === 'aire' ? 450 : 1150));
    for (const e of efectos) {
      const k = t - e.d; let x = 0, y = 0; if (e.i != null) [x, y] = sitio(e.i);
      if (e.t === 'mas') texto('+' + e.v, x, y - G.f * (1.5 + k / 700), G.f * (.5 + Math.min(.5, e.v / 300)), e.v > 100 ? '#ffd23f' : '#b9f07a');
      if (e.t === 'texto') texto(e.x, x, y - G.f * 1.6 - k / 40, G.f * .62, e.c);
      if (e.t === 'sincro') { const [x2, y2] = sitio(e.j); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 6 * (1 - k / 1150); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x2, y2); cx.stroke(); texto('¡x3 SINCRONIZADO!', W / 2, G.y - G.k * P.alto * .45, Math.min(34, W * .085), '#ffd23f', 7); }
      if (e.t === 'escape') { nube(x, y, G.f * (1 + k / 500), { alfa: .7 * (1 - k / 1150), t }); texto('¡Ay!', x, y - G.f * 1.6, G.f * .7, '#b9f07a'); }
      if (e.t === 'lentejas') { for (let i = 0; i < 46; i++) { const a = i * 2.4, d = (k / 1500) ** .6 * Math.max(W, H) * (.4 + (i % 7) / 9); cx.beginPath(); cx.ellipse(ex + Math.cos(a) * d, ey + Math.sin(a) * d, 8, 6, a, 0, 7); cx.fillStyle = ['#a0622d', '#7b4218', '#c98a4b'][i % 3]; cx.fill(); } texto('¡LENTEJADA!', W / 2, G.y, Math.min(54, W * .13), '#ffe14d', 9); }
      if (e.t === 'aire') { cx.strokeStyle = `rgba(160,225,255,${.8 * (1 - k / 450)})`; cx.lineWidth = 7; cx.beginPath(); cx.arc(ex, ey, R + k / 2, 0, 7); cx.stroke(); }
    }
    // los que salen volando se estampan contra el cristal, por encima de todo
    for (const e of efectos) if (e.t === 'vuela') {
      const k = t - e.d, soy = P.corro[e.i].id === YO, dur = durV(e, yoE), [x, y] = sitio(e.i), gx = W * (.5 + e.x), gy = H * (yoE ? .24 : .36), grande = Math.min(W, H) * (yoE ? .15 : soy || repe ? .34 : .2), v = Math.min(1, k / 330), s = P.corro[e.i].s;
      if (k < 330) { const r = G.f + (grande - G.f) * v * v; carita(s, x + (gx - x) * v, y + (gy - y) * v - Math.sin(v * 3.14) * 60, r, { gira: QUIETO ? 0 : e.g * 9 * (1 - v), nivel: .4 }); }
      else { const q = k - 330, ap = Math.min(1, q / 90), cae = Math.max(0, q - 420) / (dur - 750), yy = gy + cae * cae * H * .5, al = clamp((dur - k) / 260, 0, 1); cx.save(); cx.globalAlpha = al; cx.strokeStyle = '#ffffffb0'; cx.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = i * .7 + e.g; cx.beginPath(); cx.moveTo(gx + Math.cos(a) * grande * .9, gy + Math.sin(a) * grande * .9); cx.lineTo(gx + Math.cos(a + .12) * grande * 1.35, gy + Math.sin(a + .12) * grande * 1.35); cx.stroke(); } cx.restore(); carita(s, gx, yy, grande, { gira: e.g * .5, sx: 1 + .26 * ap - .12 * cae, sy: 1 - .2 * ap + .25 * cae, alfa: al, nivel: .25 }); if (q < 420) texto('¡PLAF!', gx, gy - grande * 1.15, grande * .42, '#ffe14d', 7); }
    }
  }

  function cuadro(t) {
    requestAnimationFrame(cuadro); const dt = Math.min(60, t - tAntes); tAntes = t; if (!P || $('dt-juego').hidden) return; if (!W || cv.clientWidth !== W || cv.clientHeight !== H) medir();
    if (repe) { repe.t += dt * .34; const a = repe.e; let i = 0; while (i < a.length - 1 && a[i + 1].t - a[0].t <= repe.t) i++; buf = a.slice(0, i + 2); const m = interpola(a[0].t + repe.t); if (m) escenaDe({ ...m, s: 0 }, t); if (!repe.ya && a[i].a[repe.de][0] === 3) { repe.ya = 1; efectos.push({ t: 'vuela', i: repe.de, d: t, g: .5, x: 0 }); SON.zasca(); setTimeout(SON.estampa, 330); } if (i >= a.length - 1) { const m2 = finalMsg; repe = null; setTimeout(() => pintaFinal(m2), 700); } return; }
    let m = desf != null ? interpola(t + desf - RETARDO) : null;
    if (!m || fase === 'cuenta') { const k = (t - demo) / 1000, v = clamp(Math.sin(Math.max(0, k - .6) * 1.7) * .62, -.6, .6); m = { x: 0, y: 0, p: 1, b: 0, h: 0, s: 0, g: null, n: [], a: P.corro.map(() => [0, 0, 0]) }; if (fase === 'cuenta' && P.corro.length) { const a = P.corro[mio() >= 0 ? mio() : 0].a; m.x = Math.sin(a) * v * P.ancho; m.y = Math.cos(a) * v * P.alto; } local.x = local.y = local.mx = local.my = 0; }
    else if (soyElsa() && fase === 'ronda') { const dx = local.mx - local.x, dy = local.my - local.y, d = Math.hypot(dx, dy), p = P.vel * dt / 1000 * (m.b > 0 ? .35 : 1); if (d <= p) { local.x = local.mx; local.y = local.my; } else { local.x += dx / d * p; local.y += dy / d * p; } local.x += (m.x - local.x) * .03; local.y += (m.y - local.y) * .03; m.x = local.x; m.y = local.y; }
    const i = mio(); if (apretando && i >= 0) { const c = clamp((t - aprietoDesde) / cargaMs(i), 0, 1.05); if (m.a[i][0] < 3) m.a[i] = [1, c * 100, m.a[i][2]]; $('dt-aro').setAttribute('stroke-dasharray', `${Math.min(100, c * 100)} 100`); boton.classList.toggle('lim', c > .8); $('dt-bt').textContent = fuera ? 'Suelta: amago 😇' : c > .85 ? '¡¡SUELTA!!' : c > .5 ? 'Aguanta…' : 'Nnngh…'; if (tripa) tripa.g.gain.value = .05 + .3 * c; }
    escenaDe(m, t);
  }
  requestAnimationFrame(cuadro);

  // ---------- Final ----------
  function verRepe(m) { $('dt-cartel').hidden = true; efectos = []; repe = { e: m.repe.e, de: m.repe.de, t: 0 }; rotulo(`🎬 REPETICIÓN · El escobazo de la partida: ${P.corro[m.repe.de].n}`); $('dt-boton').hidden = $('dt-lenteja').hidden = $('dt-ventila').hidden = true; setTimeout(() => { if (repe) { repe = null; pintaFinal(m); } }, 11000); }
  function pintaFinal(m) {
    if (fase !== 'final' || !$('dt-final').hidden) return; SON.fin(); const t = m.tabla, pod = [t[1], t[0], t[2]], f = $('dt-final'), mios = m.regalos[YO] || [];
    f.innerHTML = `<h2>${m.gana ? `¡Gana ${esc(m.escoba.n)}!` : '¡Gana la banda!'}</h2><p><b>${m.marcador[0]} – ${m.marcador[1]}</b> · ${m.gana ? 'La pinza ha aguantado. El sofá, no.' : 'La pinza ha saltado por los aires.'}</p>
      <div class="dt-podio">${pod.map((x, i) => x ? `<div class="p${[2, 1, 3][i]}"><img src="${cara(x.s)}" alt=""><span>${esc(x.n)}<br>${x.p}<small>${esc(x.titulo)}</small></span></div>` : '').join('')}</div>
      <ul class="dt-lista"><li class="reina"><img src="${cara(m.escoba.s)}" alt=""><div><b>${esc(m.escoba.n)}</b><small>${esc(m.escoba.titulo)} · mejor racha, ${m.escoba.racha}</small></div><i>🧹 ${m.escoba.escobazos}</i></li>
      ${t.map(x => `<li><img src="${cara(x.s)}" alt=""><div><b>${esc(x.n)}</b><small>${esc(x.titulo)} · ${x.colados} colados · ${x.escobazos} ${x.escobazos === 1 ? 'escobazo' : 'escobazos'}</small></div><i>${x.p}</i></li>`).join('')}</ul>
      ${mios.length ? `<div class="dt-nuevos">🎁 ${mios.length === 1 ? '¡Un cuesco nuevo!' : `¡${mios.length} cuescos nuevos!`}<br>${mios.map(c => `<button type="button" data-id="${c}">💨 ${esc(CU[c].n)}</button>`).join('')}<br><a href="/Juegos/Salon#cuescos" style="color:inherit">Ver la colección</a></div>` : ''}
      <button type="button" class="dt-empezar" id="dt-otra" style="width:min(62%,290px);left:62%">Otra partida</button><button type="button" class="dt-empezar" id="dt-sala2" style="width:min(26%,130px);left:17%;background:#6a5aa8;box-shadow:0 6px 0 #3b2f6b">Sala</button>`;
    if (m.pedorra) {   // BriskaPedorra: momento grande para quien ganó con la escoba (Javier, 2026-12-18)
      const mia = m.pedorra.id === YO, ov = document.createElement('div'); ov.className = 'dt-pedorra';
      ov.innerHTML = `<div class="dt-pedorra-c">${'<i></i>'.repeat(14)}<img src="${D.pedorra}" alt="BriskaPedorra"><h3>${mia ? '¡BriskaPedorra es tuya!' : `¡${esc(m.pedorra.n)} se lleva la BriskaPedorra!`}</h3>
        <p>${mia ? 'Ganada a escobazos 🧹 Ya está en tu colección de Briskas.' : 'Ganada a escobazos 🧹 Coge tú la escoba y gana, que también hay una para ti.'}${m.prueba || sala?.prueba ? '<br><small>(De prueba: no se guarda)</small>' : ''}</p><button type="button">¡Toma ya!</button></div>`;
      f.appendChild(ov); ov.onclick = ev => { if (ev.target.closest('button') || ev.target === ov) ov.remove(); ev.stopPropagation(); };
      setTimeout(() => tirar(D.reales?.includes('trompetilla') ? 'trompetilla' : 'clasico', .95), 500);
    }
    f.hidden = false; $('dt-juego').hidden = true; f.scrollTop = 0; f.onclick = ev => { const b = ev.target.closest('[data-id]'); if (b) tirar(b.dataset.id, .7); }; $('dt-otra').onclick = () => { audio(); manda({ k: 'empezar' }); }; $('dt-sala2').onclick = () => { aSala(); sacaDado(); }; pintaSala(); sacaDado();
  }
  function sacaDado() { if (dado && window.dadoBriska) { const d = dado; dado = null; setTimeout(() => P && fase !== 'final' ? (dado = d) : window.dadoBriska(d), 8000); } }

  document.addEventListener('visibilitychange', () => { if (document.hidden) suelta(true); else { audio(); if (!canal || canal.readyState === 2) conectar(); } });
  addEventListener('blur', () => suelta(true));
  conectar();
})();
