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
  let flota = [], sel = null, arr = null;   // arr: el barco que se está arrastrando ({ i, celdas, vert, ok })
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
    // El barco que se arrastra se dibuja donde caería (verde si cabe, rojo si no) y deja su sitio libre
    const de = new Map(); flota.forEach((b, i) => { const cs = arr && arr.i === i ? arr.celdas : b.celdas; cs.forEach((c, j) => de.set(c, [i, j])); });
    pinta(el, c => {
      const x = de.get(c); if (!x) return null;
      const [i, j] = x, b = flota[i], n = b.celdas.length, v = arr && arr.i === i ? arr.vert : b.vert;
      const aire = arr && arr.i === i ? (arr.ok ? 'arrastrando' : 'arrastrando mal') : '';
      return { cls: `barco ${v ? 'v' : 'h'} ${j === 0 ? 'ini' : ''} ${j === n - 1 ? 'fin' : ''} ${sel === i ? 'sel' : ''} ${aire}`, html: j === Math.floor(n / 2) ? tipos()[i].emoji : '' };
    });
    $('fl-briefing').textContent = `${ESC().emoji} ${ESC().colocar}`;
    // Los barcos con su nombre (cambian con el escenario); tocar uno lo elige
    $('fl-leyenda').innerHTML = tipos().map((t, i) => `<button type="button" class="fl-ley ${sel === i ? 'on' : ''}" data-i="${i}"><span>${t.emoji}</span> ${esc(t.nombre)} <small>${t.largo}</small></button>`).join('');
    const puesta = E && E.colocado;
    $('fl-confirmar').textContent = puesta ? 'Cambiar mi flota' : '¡Flota lista!';
    $('fl-azar').disabled = !!puesta;
    el.classList.toggle('bloqueado', !!puesta);
    $('fl-estado-colocar').textContent = puesta ? (E.otro?.colocado ? '¡Empieza la batalla!' : `Esperando a que ${E.otro?.nombre || 'el otro'} coloque su flota… ⚓`) : (E.otro?.colocado ? `${E.otro.nombre} ya tiene su flota lista. ¡Date prisa!` : '');
  }
  $('fl-tab-colocar').addEventListener('click', e => {
    const b = e.target.closest('.fl-c'); if (!b || !E || E.colocado || huboArrastre) return;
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
  // Arrastrar un barco: se agarra por una casilla y se suelta donde cabe (si no cabe, vuelve a su sitio). Un toque sin mover sigue eligiéndolo/girándolo.
  let agarre = null, huboArrastre = false;
  const tabCol = $('fl-tab-colocar');
  tabCol.addEventListener('pointerdown', e => {
    const b = e.target.closest('.fl-c'); if (!b || !E || E.colocado || e.button > 0) return;
    const c = +b.dataset.c, i = flota.findIndex(x => x.celdas.includes(c)); if (i < 0) return;
    agarre = { id: e.pointerId, i, j: flota[i].celdas.indexOf(c), x: e.clientX, y: e.clientY, mov: false };
  });
  tabCol.addEventListener('pointermove', e => {
    if (!agarre || e.pointerId !== agarre.id) return;
    if (!agarre.mov) {
      if (Math.hypot(e.clientX - agarre.x, e.clientY - agarre.y) < 8) return;
      agarre.mov = true; sel = agarre.i; audio(); tic(700);
      try { tabCol.setPointerCapture(e.pointerId); } catch { }
    }
    e.preventDefault();
    const sobre = document.elementFromPoint(e.clientX, e.clientY)?.closest('.fl-c');
    if (!sobre || !tabCol.contains(sobre)) return;
    const s = flota[agarre.i], largo = s.celdas.length, vert = s.vert, objetivo = +sobre.dataset.c;
    const ini = objetivo - agarre.j * (vert ? N : 1);
    // en horizontal la fila tiene que ser la misma; en vertical, la columna
    const filaOk = vert || Math.floor((ini + agarre.j) / N) === Math.floor(ini / N) || ini < 0;
    const celdas = celdasDe(ini, largo, vert);
    const ok = ini >= 0 && filaOk && dentro(ini, largo, vert) && libre(celdas, agarre.i);
    arr = { i: agarre.i, celdas: ini >= 0 && dentro(ini, largo, vert) ? celdas : s.celdas, vert, ok };
    pintaColocar();
  });
  const sueltaBarco = e => {
    if (!agarre || e.pointerId !== agarre.id) return;
    const era = agarre; agarre = null;
    if (!era.mov) return;
    huboArrastre = true; setTimeout(() => { huboArrastre = false; }, 60);   // el «click» que viene detrás no cuenta
    if (arr && arr.ok && e.type === 'pointerup') { flota[arr.i] = { celdas: arr.celdas, vert: arr.vert }; tic(800); }
    else if (arr) { const c = celda(tabCol, flota[era.i].celdas[0]); if (c) noCabe(c); }
    arr = null; pintaColocar();
  };
  tabCol.addEventListener('pointerup', sueltaBarco); tabCol.addEventListener('pointercancel', sueltaBarco);
  $('fl-leyenda').addEventListener('click', e => {
    const b = e.target.closest('.fl-ley'); if (!b || !E || E.colocado) return;
    audio(); tic(700); sel = sel === +b.dataset.i ? null : +b.dataset.i; pintaColocar();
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
  let modoPoder = null;   // el truco que se está apuntando (objeto del escenario) o null
  const ESC = () => E.escenario;
  function pintaBatalla() {
    const suyo = $('fl-tab-suyo'), mio = $('fl-tab-mio'); crearTablero(suyo); crearTablero(mio);
    const disp = new Map(E.disparos.map(d => [d.c, d.r]));
    const hund = new Map(); E.hundidos.forEach(b => b.celdas.forEach((c, j) => hund.set(c, [b, j])));
    const resto = new Map(); (E.restoOtro || []).forEach(b => b.celdas.forEach((c, j) => resto.set(c, [b, j])));
    const olf = new Map(E.pistas.map(o => [o.c, o]));
    const zonas = new Set(E.pistas.flatMap(o => o.zona));
    pinta(suyo, c => {
      if (hund.has(c)) { const [b, j] = hund.get(c); return { cls: 'hundido', html: j === Math.floor(b.celdas.length / 2) ? b.emoji : '🔥' }; }
      if (disp.get(c) === 'tocado') return { cls: 'tocado', html: '🔥' };
      if (disp.get(c) === 'agua') return { cls: 'agua', html: '<i></i>' };
      if (resto.has(c)) { const [b, j] = resto.get(c); return { cls: 'revelado', html: j === Math.floor(b.celdas.length / 2) ? b.emoji : '' }; }
      if (olf.has(c)) return { cls: 'olfato', html: `<b>${olf.get(c).n}</b>` };
      return { cls: zonas.has(c) ? 'zona' : '' };
    });
    const rec = new Map(E.recibidos.map(d => [d.c, d.r]));
    const mios = new Map(); (E.misBarcos || []).forEach(b => b.celdas.forEach((c, j) => mios.set(c, [b, j])));
    const olfateado = new Map(E.olfateado.map(o => [o.c, o.e]));
    pinta(mio, c => {
      const m = mios.get(c), r = rec.get(c);
      if (m) { const [b, j] = m; return { cls: `barco ${b.hundido ? 'hundido' : ''} ${r ? 'tocado' : ''}`, html: r ? '🔥' : j === Math.floor(b.celdas.length / 2) ? b.emoji : '' }; }
      if (r === 'agua') return { cls: 'agua', html: '<i></i>' };
      return { cls: olfateado.has(c) ? 'olfateado' : '', html: olfateado.has(c) ? '👃' : '' };
    });
    const mia = E.turno === YO && E.fase === 'batalla';
    const t = $('fl-turno');
    t.className = 'fl-turno ' + (E.fase === 'fin' ? 'fin' : mia ? 'mio' : 'suyo');
    t.innerHTML = E.fase === 'fin' ? (E.ganador === YO ? '🏆 ¡Has ganado!' : `⚓ Ha ganado ${esc(E.otro?.nombre)}`) : E.turno === -1 ? '💣 Disparando…' : mia ? (modoPoder ? `${modoPoder.emoji} ${esc(modoPoder.nombre)}: toca dónde` : '🎯 ¡Te toca! Dispara en su mar') : `⏳ Dispara ${esc(E.otro?.nombre || 'el otro')}…`;
    suyo.classList.toggle('activo', mia);
    suyo.classList.toggle('olfateando', mia && !!modoPoder);
    const vivos = b => b.filter(x => !x.hundido).length;
    const mis = vivos(E.misBarcos || []), suyos = E.flotaTipos.length - E.hundidos.length;
    $('fl-marcador').innerHTML = `<span>Tu flota: <b>${mis}</b> ${'🚢'.repeat(0)}</span><span>${esc(E.otro?.nombre || 'Rival')}: <b>${suyos}</b> barcos</span>`;
    pintaFlotas();
    pintaPoderes(mia);
  }
  // Las dos flotas con sus nombres: los hundidos, tachados (los barcos son los mismos del escenario para los dos)
  function pintaFlotas() {
    const ch = (t, hundido) => `<span class="fl-fl ${hundido ? 'hundido' : ''}">${t.emoji} ${esc(t.nombre)}</span>`;
    const mios = E.misBarcos || [], suyos = new Set(E.hundidos.map(b => b.nombre));
    $('fl-flotas').innerHTML = `<div><b>Tu flota</b>${mios.map(b => ch(b, b.hundido)).join('')}</div><div><b>${esc(E.otro?.nombre || 'Rival')}</b>${E.flotaTipos.map(t => ch(t, suyos.has(t.nombre))).join('')}</div>`;
  }
  // Los trucos del escenario: un botón por cada uno (se gasta al usarlo)
  function pintaPoderes(mia) {
    const cont = $('fl-poderes');
    const clave = ESC().poderes.map(p => p.id + (p.usado ? 'x' : '')).join('|') + '|' + (mia ? 1 : 0) + '|' + (modoPoder?.id || '');
    if (cont.dataset.clave === clave) return;
    cont.dataset.clave = clave;
    cont.innerHTML = ESC().poderes.map(p => `<button type="button" class="fl-poder ${modoPoder?.id === p.id ? 'activo' : ''}" data-id="${p.id}" title="${esc(p.desc)}" ${p.usado || !mia ? 'disabled' : ''}>${p.emoji} ${esc(p.nombre)}${p.usado ? ' · gastado' : modoPoder?.id === p.id ? ' · cancelar' : ''}</button>`).join('');
  }
  $('fl-poderes').addEventListener('click', e => {
    const b = e.target.closest('.fl-poder'); if (!b || !E || E.turno !== YO || E.fase !== 'batalla') return;
    audio();
    const p = ESC().poderes.find(x => x.id === b.dataset.id); if (!p || p.usado) return;
    if (p.tipo === 'azar') { modoPoder = null; E.turno = -1; pintaTurno(); enviar({ tipo: 'poder', poder: p.id }); return; }   // no hace falta apuntar
    modoPoder = modoPoder?.id === p.id ? null : p;
    $('fl-poderes').dataset.clave = ''; pintaBatalla();
  });
  const vecinas = c => { const f = Math.floor(c / N), k = c % N, r = []; for (let df = -1; df <= 1; df++) for (let dk = -1; dk <= 1; dk++) { const ff = f + df, kk = k + dk; if (ff >= 0 && ff < N && kk >= 0 && kk < N) r.push(ff * N + kk); } return r; };
  $('fl-tab-suyo').addEventListener('click', e => {
    const b = e.target.closest('.fl-c'); if (!b || !E || E.fase !== 'batalla' || E.turno !== YO) return;
    audio();
    const c = +b.dataset.c;
    if (modoPoder) { const p = modoPoder; modoPoder = null; $('fl-poderes').dataset.clave = ''; enviar({ tipo: 'poder', poder: p.id, celda: c }); (p.tipo === 'olfato' || p.tipo === 'bombardero' ? olisqueo : silbido)(); return; }
    if (E.disparos.some(d => d.c === c)) { noCabe(b); return; }
    E.turno = -1;   // hasta que conteste el servidor, no se puede volver a disparar
    b.classList.add('apuntado'); silbido(); pintaTurno();
    enviar({ tipo: 'disparo', celda: c });
  });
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
    pintaEscenarios();
    const b = $('fl-listo');
    b.textContent = yo?.listo ? 'Esperando al otro… (cancelar)' : '¡Estoy listo!';
    b.classList.toggle('esperando', !!yo?.listo);
    $('fl-estado-sala').textContent = !otro ? 'Dile al otro que abra Juegos › Hundir la flota en su móvil.' : yo?.listo && !otro.listo ? `Esperando a que ${otro.nombre} pulse «listo»…` : !yo?.listo && otro.listo ? `${otro.nombre} ya está listo. ¡Te toca!` : '';
  }
  // Elegir escenario (los dos lo ven; al cambiarlo hay que volver a decir «listo») y leer su historia
  function pintaEscenarios() {
    const lista = $('fl-escenarios'), sel = ESC().id;
    const clave = sel + (E.escenarios || []).map(x => x.id).join();
    if (lista.dataset.clave !== clave) {
      lista.dataset.clave = clave;
      lista.innerHTML = (E.escenarios || []).map(x => `<button type="button" class="fl-esc ${x.id === sel ? 'on' : ''}" data-id="${x.id}"><span class="fl-esc-e">${x.emoji}</span><span class="fl-esc-t"><b>${esc(x.nombre)}</b><small>${esc(x.lema)}</small></span></button>`).join('');
      const e = ESC();
      $('fl-historia').innerHTML = `<h3>${e.emoji} ${esc(e.nombre)}</h3>${e.historia.map(p => `<p>${esc(p)}</p>`).join('')}
        <div class="fl-ficha"><b>Tu flota</b><ul>${E.flotaTipos.map(t => `<li>${t.emoji} ${esc(t.nombre)} <small>(${t.largo})</small></li>`).join('')}</ul></div>
        <div class="fl-ficha"><b>Trucos (una vez por partida)</b><ul>${e.poderes.map(p => `<li>${p.emoji} <b>${esc(p.nombre)}</b>: ${esc(p.desc)}</li>`).join('')}</ul></div>`;
    }
  }
  $('fl-escenarios').addEventListener('click', e => {
    const b = e.target.closest('.fl-esc'); if (!b || !E || b.classList.contains('on')) return;
    audio(); tic(700); enviar({ tipo: 'escenario', id: b.dataset.id });
  });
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
      <p class="fl-epilogo">${esc(gano ? ESC().gana : ESC().pierde)}</p>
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
    R.dataset.esc = E.escenario.id;   // el tablero y el mar cambian de aspecto según el escenario
    const fase = E.fase === 'fin' ? 'batalla' : E.fase;
    $('fl-sala').hidden = fase !== 'espera'; $('fl-colocar').hidden = fase !== 'colocar'; $('fl-batalla').hidden = fase !== 'batalla';
    if (fase === 'espera') { pintaSala(); if (vistaFase && vistaFase !== 'espera') avisoEl.hidden = true; }
    if (fase === 'colocar') {
      if (vistaFase !== 'colocar' || !flota.length) { avisoEl.hidden = true; if (E.misBarcos) { flota = E.misBarcos.map(b => ({ celdas: b.celdas, vert: b.celdas.length > 1 && b.celdas[1] - b.celdas[0] === N })); } else alAzar(); }
      pintaColocar();
    }
    if (fase === 'batalla') { if (E.turno !== YO) modoPoder = null; pintaBatalla(); }
    vistaFase = fase;
    for (const ev of pendiente.splice(0)) animar(ev);
    if (E.fase === 'fin') setTimeout(pintaFin, 900);
  }
  // La historia va saliendo mientras se juega: una línea de narrador que se queda hasta el siguiente hito
  let relatoT = 0;
  function relato(t) {
    if (!t) return;
    const el = $('fl-relato'); el.textContent = '📖 ' + t; el.hidden = false;
    el.classList.remove('nuevo'); void el.offsetWidth; el.classList.add('nuevo');
    clearTimeout(relatoT); relatoT = setTimeout(() => { el.classList.remove('nuevo'); }, 6000);
  }
  const frases = k => ESC().frases[k] || [];
  // Resultado de un disparo en una celda (con animación y sonido); devuelve true si ha hundido algo
  function efectoTiro(mio, celdaN, res) {
    const el = mio ? $('fl-tab-suyo') : $('fl-tab-mio'), b = celda(el, celdaN);
    if (b) { b.classList.add('fx-' + res); setTimeout(() => b.classList.remove('fx-' + res), 900); }
    if (res === 'agua') splash(); else boom(res === 'hundido');
  }
  function animar(ev) {
    if (ev.tipo === 'colocar') { campanas(); return; }
    if (ev.tipo === 'batalla') {
      campanas();
      relato(ev.relato);
      avisar(`<p class="pp-grande">${ESC().emoji}</p><p class="gl-titulo">¡Empieza la batalla!</p><p>${ev.turno === YO ? 'Empiezas tú. ¡Apunta bien!' : `Empieza ${esc(E.otro?.nombre)}.`}</p>`, null, 2600); return;
    }
    if (ev.tipo === 'poder') { animaPoder(ev); return; }
    if (ev.tipo !== 'tiro') return;
    const mio = ev.de === YO;
    efectoTiro(mio, ev.celda, ev.res);
    if (ev.res === 'agua') frase(azar(frases(mio ? 'aguaMio' : 'aguaSuyo')));
    else if (ev.res === 'tocado') {
      if (navigator.vibrate) navigator.vibrate(mio ? 20 : [60, 40, 60]);
      frase(azar(frases(mio ? 'tocadoMio' : 'tocadoSuyo')));
    } else if (ev.res === 'hundido') {
      if (navigator.vibrate) navigator.vibrate(mio ? [20, 40, 20] : [100, 50, 100]);
      if (!ev.fin) avisar(avisoHundido(mio, ev.barco), null, 3200);
    }
    relato(ev.relato);
  }
  const avisoHundido = (mio, b) => `<p class="pp-grande">${b?.emoji || '💥'}</p><p class="gl-titulo">${mio ? '¡Hundido!' : '¡Te han hundido!'}</p><p><b>${esc(b?.nombre || 'Un barco')}</b></p><p class="fl-frase-hundido">${esc(b?.frase || '')}</p>`;
  // Un truco: avisa de qué se ha usado y anima, una a una, las casillas que ha alcanzado
  function animaPoder(ev) {
    const mio = ev.de === YO, p = ev.poder, otro = esc(E.otro?.nombre);
    const info = p.tipo === 'olfato' || p.tipo === 'fila';
    if (info || p.tipo === 'bombardero') olisqueo();
    const hundidos = ev.tiros.filter(t => t.res === 'hundido'), tocados = ev.tiros.filter(t => t.res !== 'agua');
    let texto;
    if (info) texto = mio
      ? (ev.n ? `¡Hay <b>${ev.n}</b> ${ev.n === 1 ? 'casilla' : 'casillas'} de barco por ahí!` : 'Nada. Solo agua (y, con suerte, una pista de lo que no hay).')
      : `${p.emoji} ${otro} ha usado <b>${esc(p.nombre)}</b> en tu mar…`;
    else if (p.tipo === 'bombardero' && !ev.tiros.length) texto = mio ? 'Briska huele… y no huele nada. Se queda sin bomba.' : `${p.emoji} ${otro} ha olfateado tu mar y no ha encontrado nada. ¡Uf!`;
    else texto = tocados.length
      ? `${mio ? '¡Han dado' : `${otro} ha dado`} en <b>${tocados.length}</b> de ${ev.tiros.length}${hundidos.length ? ` y ${hundidos.length === 1 ? 'ha hundido un barco' : 'ha hundido ' + hundidos.length}` : ''}!`
      : `Todo agua. ${mio ? 'Qué desperdicio de bombas 😅' : '¡Respira!'}`;
    avisar(`<p class="pp-grande">${p.emoji}</p><p class="gl-titulo">${esc(p.nombre)}</p><p>${texto}</p>`, null, 2800);
    ev.tiros.forEach((t, i) => setTimeout(() => {
      efectoTiro(mio, t.celda, t.res);
      if (t.res === 'hundido' && !ev.fin) setTimeout(() => avisar(avisoHundido(mio, t.barco), null, 3200), 700);
    }, 500 + i * 450));
    if (tocados.length && navigator.vibrate) navigator.vibrate(mio ? [20, 30, 20] : [80, 40, 80]);
    relato(ev.relato);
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
