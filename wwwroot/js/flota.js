// Hundir la flota para dos móviles. El servidor es el árbitro y manda por SSE la vista de cada uno ("estado") y
// eventos para animar (tiro, olfato, colocar, batalla…). Aquí solo se pinta, se coloca la flota y se dispara.
(() => {
  const R = document.getElementById('fl');
  if (!R) return;
  const $ = id => document.getElementById(id);
  const YO = +R.dataset.yo, N = 10;
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';
  const enviar = m => fetch('/Juegos/Flota?handler=Enviar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(m) }).catch(() => { });
  const esc = s => (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const azar = a => a[Math.floor(Math.random() * a.length)];

  let E = null, pendiente = [], vistaFase = null;

  // ---------- Tableros ----------
  function crearTablero(el) {
    if (el.childElementCount) return;
    let h = '<span class="fl-esq"></span>';
    for (let k = 0; k < N; k++) h += `<span class="fl-et">${'ABCDEFGHIJ'[k]}</span>`;
    for (let f = 0; f < N; f++) {
      h += `<span class="fl-et">${f + 1}</span>`;
      for (let k = 0; k < N; k++) h += `<button type="button" class="fl-c" data-c="${f * N + k}"></button>`;
    }
    el.innerHTML = h;
  }
  const celda = (el, c) => el.querySelector(`.fl-c[data-c="${c}"]`);
  // Pinta un tablero: cada celda con su clase y su contenido
  function pinta(el, info) {
    el.querySelectorAll('.fl-c').forEach(b => {
      const c = +b.dataset.c, d = info(c) || {};
      b.className = 'fl-c ' + (d.cls || '');
      b.innerHTML = d.html || '';
    });
  }

  // ---------- Colocación (local hasta confirmar) ----------
  let flota = [], sel = null;
  const tipos = () => E.flotaTipos;
  const celdasDe = (c, largo, vert) => Array.from({ length: largo }, (_, i) => vert ? c + i * N : c + i);
  function dentro(c, largo, vert) { const f = Math.floor(c / N), k = c % N; return vert ? f + largo <= N : k + largo <= N; }
  function libre(celdas, menos) {
    const ocup = new Set(flota.filter((_, i) => i !== menos).flatMap(b => b.celdas));
    return celdas.every(c => { const f = Math.floor(c / N), k = c % N; for (let df = -1; df <= 1; df++) for (let dk = -1; dk <= 1; dk++) { const ff = f + df, kk = k + dk; if (ff >= 0 && ff < N && kk >= 0 && kk < N && ocup.has(ff * N + kk)) return false; } return true; });
  }
  function alAzar() {
    for (let intento = 0; intento < 200; intento++) {
      flota = []; let ok = true;
      for (const t of tipos()) {
        let puesto = false;
        for (let k = 0; k < 300 && !puesto; k++) {
          const vert = Math.random() < 0.5, c = Math.floor(Math.random() * N * N);
          if (!dentro(c, t.largo, vert)) continue;
          const cs = celdasDe(c, t.largo, vert);
          if (libre(cs, -1)) { flota.push({ celdas: cs, vert }); puesto = true; }
        }
        if (!puesto) { ok = false; break; }
      }
      if (ok) break;
    }
    sel = null; pintaColocar();
  }
  function pintaColocar() {
    const el = $('fl-tab-colocar'); crearTablero(el);
    const de = new Map(); flota.forEach((b, i) => b.celdas.forEach((c, j) => de.set(c, [i, j])));
    pinta(el, c => {
      const x = de.get(c); if (!x) return null;
      const [i, j] = x, b = flota[i];
      return { cls: `barco ${b.vert ? 'v' : 'h'} ${j === 0 ? 'ini' : ''} ${j === b.celdas.length - 1 ? 'fin' : ''} ${sel === i ? 'sel' : ''}`, html: j === Math.floor(b.celdas.length / 2) ? tipos()[i].emoji : '' };
    });
    const puesta = E && E.colocado;
    $('fl-confirmar').textContent = puesta ? 'Cambiar mi flota' : '¡Flota lista!';
    $('fl-azar').disabled = !!puesta;
    el.classList.toggle('bloqueado', !!puesta);
    $('fl-estado-colocar').textContent = puesta ? (E.otro?.colocado ? '¡Empieza la batalla!' : `Esperando a que ${E.otro?.nombre || 'el otro'} coloque su flota… ⚓`) : (E.otro?.colocado ? `${E.otro.nombre} ya tiene su flota lista. ¡Date prisa!` : '');
  }
  $('fl-tab-colocar').addEventListener('click', e => {
    const b = e.target.closest('.fl-c'); if (!b || !E || E.colocado) return;
    audio();
    const c = +b.dataset.c, i = flota.findIndex(x => x.celdas.includes(c));
    if (i >= 0 && sel === i) {   // girar desde su primera casilla
      const s = flota[i], vert = !s.vert, ini = s.celdas[0], cs = celdasDe(ini, s.celdas.length, vert);
      if (dentro(ini, s.celdas.length, vert) && libre(cs, i)) { flota[i] = { celdas: cs, vert }; tic(900); } else noCabe(b);
    } else if (i >= 0) { sel = i; tic(700); }
    else if (sel != null) {   // mover el elegido aquí (con su orientación o, si no cabe, girado)
      const s = flota[sel], largo = s.celdas.length;
      for (const vert of [s.vert, !s.vert]) {
        if (dentro(c, largo, vert)) { const cs = celdasDe(c, largo, vert); if (libre(cs, sel)) { flota[sel] = { celdas: cs, vert }; tic(800); pintaColocar(); return; } }
      }
      noCabe(b);
    }
    pintaColocar();
  });
  function noCabe(b) { b.classList.add('mal'); setTimeout(() => b.classList.remove('mal'), 400); osc(180, 0.15, 0.15, 'square'); }
  $('fl-azar').addEventListener('click', () => { audio(); alAzar(); tic(600); });
  $('fl-confirmar').addEventListener('click', () => {
    audio();
    if (E.colocado) { enviar({ tipo: 'recolocar' }); return; }
    enviar({ tipo: 'flota', barcos: flota.map(b => b.celdas) });
    campanas();
  });

  // ---------- Batalla ----------
  let modoOlfato = false;
  function pintaBatalla() {
    const suyo = $('fl-tab-suyo'), mio = $('fl-tab-mio'); crearTablero(suyo); crearTablero(mio);
    const disp = new Map(E.disparos.map(d => [d.c, d.r]));
    const hund = new Map(); E.hundidos.forEach(b => b.celdas.forEach((c, j) => hund.set(c, [b, j])));
    const resto = new Map(); (E.restoOtro || []).forEach(b => b.celdas.forEach((c, j) => resto.set(c, [b, j])));
    const olf = new Map(E.olfatos.map(o => [o.c, o.n]));
    const zonas = new Set(E.olfatos.flatMap(o => vecinas(o.c)));
    pinta(suyo, c => {
      if (hund.has(c)) { const [b, j] = hund.get(c); return { cls: 'hundido', html: j === Math.floor(b.celdas.length / 2) ? b.emoji : '🔥' }; }
      if (disp.get(c) === 'tocado') return { cls: 'tocado', html: '🔥' };
      if (disp.get(c) === 'agua') return { cls: 'agua', html: '<i></i>' };
      if (resto.has(c)) { const [b, j] = resto.get(c); return { cls: 'revelado', html: j === Math.floor(b.celdas.length / 2) ? b.emoji : '' }; }
      if (olf.has(c)) return { cls: 'olfato', html: `<b>${olf.get(c)}</b>` };
      return { cls: zonas.has(c) ? 'zona' : '' };
    });
    const rec = new Map(E.recibidos.map(d => [d.c, d.r]));
    const mios = new Map(); (E.misBarcos || []).forEach(b => b.celdas.forEach((c, j) => mios.set(c, [b, j])));
    const olfateado = new Set(E.olfateado);
    pinta(mio, c => {
      const m = mios.get(c), r = rec.get(c);
      if (m) { const [b, j] = m; return { cls: `barco ${b.hundido ? 'hundido' : ''} ${r ? 'tocado' : ''}`, html: r ? '🔥' : j === Math.floor(b.celdas.length / 2) ? b.emoji : '' }; }
      if (r === 'agua') return { cls: 'agua', html: '<i></i>' };
      return { cls: olfateado.has(c) ? 'olfateado' : '', html: olfateado.has(c) ? '👃' : '' };
    });
    const mia = E.turno === YO && E.fase === 'batalla';
    const t = $('fl-turno');
    t.className = 'fl-turno ' + (E.fase === 'fin' ? 'fin' : mia ? 'mio' : 'suyo');
    t.innerHTML = E.fase === 'fin' ? (E.ganador === YO ? '🏆 ¡Has ganado!' : `⚓ Ha ganado ${esc(E.otro?.nombre)}`) : E.turno === -1 ? '💣 Disparando…' : mia ? (modoOlfato ? '🐾 Elige dónde olfatea Briska' : '🎯 ¡Te toca! Dispara en su mar') : `⏳ Dispara ${esc(E.otro?.nombre || 'el otro')}…`;
    suyo.classList.toggle('activo', mia);
    suyo.classList.toggle('olfateando', mia && modoOlfato);
    const vivos = b => b.filter(x => !x.hundido).length;
    const mis = vivos(E.misBarcos || []), suyos = E.flotaTipos.length - E.hundidos.length;
    $('fl-marcador').innerHTML = `<span>Tu flota: <b>${mis}</b> ${'🚢'.repeat(0)}</span><span>${esc(E.otro?.nombre || 'Rival')}: <b>${suyos}</b> barcos</span>`;
    const ob = $('fl-olfato');
    ob.disabled = E.olfatoUsado || !mia; ob.classList.toggle('activo', modoOlfato);
    ob.textContent = E.olfatoUsado ? '🐾 Olfato gastado' : modoOlfato ? '🐾 Cancelar olfato' : '🐾 Olfato de Briska';
  }
  const vecinas = c => { const f = Math.floor(c / N), k = c % N, r = []; for (let df = -1; df <= 1; df++) for (let dk = -1; dk <= 1; dk++) { const ff = f + df, kk = k + dk; if (ff >= 0 && ff < N && kk >= 0 && kk < N) r.push(ff * N + kk); } return r; };
  $('fl-tab-suyo').addEventListener('click', e => {
    const b = e.target.closest('.fl-c'); if (!b || !E || E.fase !== 'batalla' || E.turno !== YO) return;
    audio();
    const c = +b.dataset.c;
    if (modoOlfato) { modoOlfato = false; enviar({ tipo: 'olfato', celda: c }); olisqueo(); return; }
    if (E.disparos.some(d => d.c === c)) { noCabe(b); return; }
    E.turno = -1;   // hasta que conteste el servidor, no se puede volver a disparar
    b.classList.add('apuntado'); silbido(); pintaTurno();
    enviar({ tipo: 'disparo', celda: c });
  });
  $('fl-olfato').addEventListener('click', () => { audio(); modoOlfato = !modoOlfato; pintaBatalla(); });
  let ultEmoji = 0;
  $('fl-emojis').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || performance.now() - ultEmoji < 1200) return;
    ultEmoji = performance.now(); audio(); popSon(); vuela(b.dataset.e, true); enviar({ tipo: 'emoji', e: b.dataset.e });
  });

  // ---------- Sala y final ----------
  function pintaSala() {
    const js = E.jugadores, otro = js.find(j => j.id !== YO), yo = js.find(j => j.id === YO);
    window.pintaMesas?.($('fl-mesas'), E, YO, n => fetch(`/Juegos/Flota?handler=Cambiar&mesa=${n}`, { method: 'POST', headers: { 'RequestVerificationToken': token } }).catch(() => { }));
    $('fl-jugadores').innerHTML = `
      <div class="pp-jug yo ${yo?.listo ? 'listo' : ''}"><span class="pp-ava">⚓</span><b>Tú</b><small>${yo?.listo ? '¡Listo!' : 'Aquí'}</small></div>
      <span class="pp-vs">VS</span>
      <div class="pp-jug ${otro ? '' : 'falta'} ${otro?.listo ? 'listo' : ''}"><span class="pp-ava">${otro ? '🏴‍☠️' : '⏳'}</span><b>${otro ? esc(otro.nombre) : '¿Quién?'}</b><small>${otro ? (otro.listo ? '¡Listo!' : 'Aquí') : 'Esperando…'}</small></div>`;
    const b = $('fl-listo');
    b.textContent = yo?.listo ? 'Esperando al otro… (cancelar)' : '¡Estoy listo!';
    b.classList.toggle('esperando', !!yo?.listo);
    $('fl-estado-sala').textContent = !otro ? 'Dile al otro que abra Juegos › Hundir la flota en su móvil.' : yo?.listo && !otro.listo ? `Esperando a que ${otro.nombre} pulse «listo»…` : !yo?.listo && otro.listo ? `${otro.nombre} ya está listo. ¡Te toca!` : '';
  }
  $('fl-listo').addEventListener('click', () => { audio(); const yo = E.jugadores.find(j => j.id === YO); enviar({ tipo: 'listo', listo: !yo?.listo }); });

  const avisoEl = $('fl-aviso');
  function avisar(html, botones, dur) {
    avisoEl.innerHTML = html; avisoEl.hidden = false;
    if (botones) {
      const fila = document.createElement('div'); fila.className = 'pp-botones';
      for (const [t, fn, cl] of botones) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn pp-btn ' + (cl || ''); b.textContent = t; b.addEventListener('click', fn); fila.appendChild(b); }
      avisoEl.appendChild(fila);
    }
    clearTimeout(avisar.t);
    if (dur) avisar.t = setTimeout(() => { avisoEl.hidden = true; }, dur);
  }
  let finPintado = 0;
  function pintaFin() {
    const gano = E.ganador === YO;
    const f = E.final;
    const clave = E.partida * 10 + (f ? 1 : 0);
    if (finPintado === clave) return;
    finPintado = clave;
    if (!f) { if (gano) { victoria(); confeti(); } else derrota(); }
    avisar(`<p class="pp-grande">${gano ? '🏆' : '⚓'}</p><p class="gl-titulo">${gano ? '¡Has hundido toda su flota!' : `${esc(E.otro?.nombre)} ha hundido tu flota`}</p>
      <p class="pp-castigo">${f ? (gano ? '😏 ' : '😬 ') + esc(f.castigo) : 'Sorteando castigo… 🎲'}</p>
      <p class="suave2">${f ? `Histórico: Tú ${f.victorias[YO] || 0} – ${f.victorias[E.otro?.id] || 0} ${esc(E.otro?.nombre)}` : ''}</p>`,
      [['Revancha', () => { audio(); enviar({ tipo: 'listo', listo: true }); avisoEl.querySelector('.pp-revancha').textContent = 'Esperando al otro…'; }, 'primario pp-revancha'], ['Ver tableros', () => { avisoEl.hidden = true; }]]);
  }

  // ---------- Mensajes ----------
  function recibir(m) {
    if (m.tipo === 'estado') { E = m; render(); return; }
    if (m.tipo === 'dado') { setTimeout(() => window.dadoBriska?.(m.dado), 3500); return; }
    if (m.tipo === 'emoji') { vuela(m.e, false); popSon(); return; }
    if (m.tipo === 'error') { avisar(`<p>${esc(m.texto)}</p>`, null, 2500); return; }
    if (m.tipo === 'seFue') { avisar(`<p class="pp-grande">🚪</p><p class="gl-titulo">${esc(m.nombre)} se ha ido</p><p>La partida se queda sin terminar.</p>`, [['Vale', () => { avisoEl.hidden = true; }, 'primario']]); return; }
    pendiente.push(m);   // tiro, olfato, colocar, batalla: se animan tras pintar el estado que llega justo después
  }
  function render() {
    $('fl-cargando').hidden = true;
    const fase = E.fase === 'fin' ? 'batalla' : E.fase;
    $('fl-sala').hidden = fase !== 'espera'; $('fl-colocar').hidden = fase !== 'colocar'; $('fl-batalla').hidden = fase !== 'batalla';
    if (fase === 'espera') { pintaSala(); if (vistaFase && vistaFase !== 'espera') avisoEl.hidden = true; }
    if (fase === 'colocar') {
      if (vistaFase !== 'colocar' || !flota.length) { avisoEl.hidden = true; if (E.misBarcos) { flota = E.misBarcos.map(b => ({ celdas: b.celdas, vert: b.celdas.length > 1 && b.celdas[1] - b.celdas[0] === N })); } else alAzar(); }
      pintaColocar();
    }
    if (fase === 'batalla') { if (E.turno !== YO) modoOlfato = false; pintaBatalla(); }
    vistaFase = fase;
    for (const ev of pendiente.splice(0)) animar(ev);
    if (E.fase === 'fin') setTimeout(pintaFin, 900);
  }
  function animar(ev) {
    if (ev.tipo === 'colocar') { campanas(); return; }
    if (ev.tipo === 'batalla') { campanas(); avisar(`<p class="pp-grande">⚔️</p><p class="gl-titulo">¡Empieza la batalla!</p><p>${ev.turno === YO ? 'Empiezas tú. ¡Apunta bien!' : `Empieza ${esc(E.otro?.nombre)}.`}</p>`, null, 2200); return; }
    if (ev.tipo === 'olfato') {
      if (ev.de === YO) avisar(`<p class="pp-grande">🐾</p><p class="gl-titulo">Briska olfatea…</p><p>${ev.n ? `¡Huele <b>${ev.n}</b> ${ev.n === 1 ? 'casilla' : 'casillas'} de barco por ahí!` : 'Nada. Solo huele a mar (y a croqueta, pero eso es ella).'}</p>`, null, 2600);
      else { avisar(`<p class="pp-grande">👃</p><p>La Briska de ${esc(E.otro?.nombre)} ha olfateado tu mar…</p>`, null, 2200); olisqueo(); }
      return;
    }
    if (ev.tipo !== 'tiro') return;
    const mio = ev.de === YO, el = mio ? $('fl-tab-suyo') : $('fl-tab-mio'), b = celda(el, ev.celda);
    if (b) { b.classList.add('fx-' + ev.res); setTimeout(() => b.classList.remove('fx-' + ev.res), 900); }
    if (ev.res === 'agua') {
      splash();
      if (mio) frase(azar(['¡Agua! Ni los peces se han enterado 🐟', 'Plof. Al agua patos 🦆', 'Agua… Briska dice que ahí solo hay algas', 'Fallo. El mar es muy grande 🌊']));
      else frase(azar(['¡Agua! Uf, por los pelos 😅', 'Ha dado en el agua. ¡Te toca!', 'Fallo suyo 😏 ¡Te toca!']));
    } else if (ev.res === 'tocado') {
      boom(false);
      if (navigator.vibrate) navigator.vibrate(mio ? 20 : [60, 40, 60]);
      frase(mio ? azar(['¡Tocado! 🔥 ¡Repites!', '¡Le has dado! Sigue, sigue 🎯', '¡Pum! Algo arde por ahí 🔥']) : azar(['¡Ay! Te han tocado 🔥', 'Tocado… y repite 😬', '¡Te han dado!']));
    } else if (ev.res === 'hundido') {
      boom(true);
      if (navigator.vibrate) navigator.vibrate(mio ? [20, 40, 20] : [100, 50, 100]);
      const n = ev.barco ? `${ev.barco.emoji} ${esc(ev.barco.nombre)}` : 'un barco';
      if (!ev.fin) avisar(`<p class="pp-grande">${ev.barco?.emoji || '💥'}</p><p class="gl-titulo">${mio ? '¡Hundido!' : '¡Te han hundido!'}</p><p>${mio ? `Adiós a su ${n}. ${azar(['Glu, glu, glu 🫧', 'Que descanse en el fondo del mar', 'Briska aplaude con las patas 👏'])}` : `Tu ${n} se va a pique 🫧`}</p>`, null, 2200);
    }
  }
  function pintaTurno() { const t = $('fl-turno'); t.className = 'fl-turno suyo'; t.innerHTML = '💣 Disparando…'; }
  function frase(t) {
    R.querySelectorAll('.fl-frase').forEach(x => x.remove());   // una frase cada vez
    const s = document.createElement('div'); s.className = 'fl-frase'; s.textContent = t;
    R.appendChild(s); setTimeout(() => s.remove(), 2200);
  }
  function vuela(e, mio) {
    const s = document.createElement('span'); s.className = 'pp-emoji-vuela fl-vuela ' + (mio ? 'mio' : 'suyo'); s.textContent = e;
    s.style.left = (20 + Math.random() * 60) + 'vw';
    document.body.appendChild(s); setTimeout(() => s.remove(), 2200);
  }

  // ---------- Sonido ----------
  let AC = null, ruido = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('fl-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('fl-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() {
    try {
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
    } catch { AC = null; }
  }
  const ok = () => AC && !mudo;
  function osc(f, dur, vol, tipo = 'sine', ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function soplo(dur, tipo, f, vol, ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = ruido; fl.type = tipo; fl.frequency.setValueAtTime(f, t); if (fFin) fl.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + dur + 0.02);
  }
  const tic = (f = 800) => osc(f, 0.06, 0.15, 'triangle');
  const silbido = () => osc(1400, 0.35, 0.08, 'sine', 0, 500);
  const splash = () => { soplo(0.5, 'lowpass', 1800, 0.5, 0, 300); osc(500, 0.25, 0.1, 'sine', 0.05, 200); };
  const boom = gordo => { soplo(gordo ? 1.1 : 0.6, 'lowpass', 900, 0.8, 0, 80); osc(120, gordo ? 0.9 : 0.5, 0.4, 'sine', 0, 40); if (gordo) [0.5, 0.7, 0.85, 1].forEach(r => osc(300 + Math.random() * 300, 0.12, 0.1, 'sine', r, 900)); };
  const olisqueo = () => [0, 0.16, 0.32].forEach(r => soplo(0.1, 'bandpass', 2500, 0.3, r));
  const popSon = () => osc(500, 0.12, 0.25, 'sine', 0, 1400);
  const campanas = () => [1319, 1568, 2093, 1568].forEach((f, i) => osc(f, 0.45, 0.1, 'sine', i * 0.12));
  const victoria = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => osc(f, 0.35, 0.2, 'triangle', i * 0.12));
  const derrota = () => [392, 370, 349, 330].forEach((f, i) => osc(f, 0.4, 0.16, 'sawtooth', i * 0.22));
  function confeti() {
    const colores = ['#facc15', '#f43f5e', '#34d399', '#60a5fa', '#f9a8d4', '#fff'];
    for (let i = 0; i < 80; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  // Ordenador: flechas + Intro por el tablero que toca (colocar o disparar)
  window.cursorTeclas?.('#fl-tab-colocar .fl-c, #fl-tab-suyo .fl-c', 'click');

  // ---------- Conexión ----------
  const fuente = new EventSource('/Juegos/Flota?handler=Canal');
  fuente.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch { } };
  fuente.onerror = () => { if (!E) $('fl-cargando').textContent = 'Reconectando… 📡'; };
  window.flota = { estado: () => E };   // para las pruebas
})();
