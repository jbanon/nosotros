// La Gran Fiesta de Briska. El servidor lleva la gala (fases, reloj, puntos) y manda por SSE la vista de cada uno
// ("estado", con su hora para sincronizar relojes). Aquí se pinta cada escena y se animan el desvelado, el marcador
// y el podio con el reloj del servidor, así todos los móviles van a la vez.
(() => {
  const R = document.getElementById('fi'), escena = document.getElementById('fi-escena');
  if (!R || !escena) return;
  const $ = id => document.getElementById(id);
  const YO = +R.dataset.yo;
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';
  const enviar = m => fetch('/Juegos/Fiesta?handler=Enviar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(m) }).catch(() => { });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const nodo = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const BRISKA = '/img/briska/presentadora.webp';

  let E = null;            // último estado
  let desfase = null;      // hora del servidor − hora del móvil (ms)
  const ahora = () => Date.now() + (desfase || 0);

  // ---------- Jugadores ----------
  const jug = id => E?.jugadores.find(j => j.id === id);
  const nombre = id => id === YO ? 'Tú' : (jug(id)?.nombre ?? 'Alguien');
  const nombreDe = id => jug(id)?.nombre ?? 'Alguien';
  const inicial = n => (n || '?').trim().charAt(0).toUpperCase();
  const ava = (id, cls = '') => { const j = jug(id); return `<span class="fi-ava ${cls} ${j && !j.conectado ? 'fuera' : ''}" style="--c:${j?.color || '#888'}" title="${esc(j?.nombre)}">${esc(inicial(j?.nombre))}</span>`; };
  const esAnfitrion = () => E && E.anfitrion === YO;
  // En el desvelado, los puntos de antes de la pregunta (que no se destripe nada)
  const puntosDe = id => (E?.etapa.tipo === 'desvelar' && E.antes?.[id] != null) ? E.antes[id] : (jug(id)?.puntos ?? 0);

  // ---------- Sonido ----------
  let AC = null, ruido = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('fi-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  $('fi-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() {
    try {
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (AC.state === 'suspended') AC.resume();
    } catch { AC = null; }
  }
  document.addEventListener('pointerdown', audio, { passive: true });
  const ok = () => AC && !mudo && AC.state === 'running';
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
  const S = {
    tic: () => osc(1100, 0.05, 0.12, 'triangle'),
    pop: () => osc(520, 0.12, 0.2, 'sine', 0, 1400),
    zas: () => soplo(0.35, 'bandpass', 600, 0.25, 0, 3000),
    ding: () => { osc(1319, 0.5, 0.14, 'sine'); osc(1976, 0.6, 0.08, 'sine', 0.08); },
    mec: () => osc(180, 0.3, 0.12, 'sawtooth', 0, 120),
    redoble: dur => { if (!ok()) return; for (let t = 0; t < dur; t += 0.045) soplo(0.05, 'bandpass', 1800, 0.06 + 0.22 * (t / dur), t); },
    platillo: () => { soplo(1.4, 'highpass', 5000, 0.35); osc(110, 0.4, 0.2, 'sine', 0, 55); },
    fanfarria: () => [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.62], [1047, 0.76]].forEach(([f, r]) => { osc(f, 0.32, 0.16, 'triangle', r); osc(f / 2, 0.32, 0.06, 'square', r); }),
    entrada: () => [784, 988, 1175].forEach((f, i) => osc(f, 0.25, 0.1, 'triangle', i * 0.09)),
    nota: f => osc(f, 0.28, 0.16, 'triangle'),
  };
  const vibra = p => { try { navigator.vibrate?.(p); } catch { } };

  function confeti(n = 90) {
    const colores = ['#fcd34d', '#f472b6', '#a78bfa', '#34d399', '#60a5fa', '#fff', '#fb7185'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.4 + Math.random() * 2.4 + 's'; s.style.animationDelay = Math.random() * 0.7 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  // ---------- Cabecera: reloj, pregunta y puntos ----------
  const hud = $('fi-hud'), marca = $('fi-marca');
  let hudClave = '';
  function pintaHud() {
    const en = E.fase === 'gala' && !['titulo', 'podio', ''].includes(E.etapa.tipo);
    hud.hidden = !en; marca.hidden = en;
    if (!en) { hudClave = ''; return; }
    const conReloj = ['escribir', 'emparejar', 'disney', 'final', 'final-apuesta'];
    const reloj = conReloj.includes(E.etapa.tipo) && E.etapa.hasta > 0;
    const saltar = esAnfitrion() && ['escribir', 'emparejar', 'duelo', 'final-apuesta'].includes(E.etapa.tipo);
    const clave = [E.etapa.n, reloj, saltar, puntosDe(YO), E.etapa.cartel].join('|');
    if (clave === hudClave) return;
    hudClave = clave;
    const [nombreCartel, num] = (E.etapa.cartel || '').split(/ (?=\d+\/\d+$)/);
    hud.innerHTML = `<span class="fi-pill">${E.etapa.cartel ? `${esc(nombreCartel)}${num ? ` <small>${esc(num)}</small>` : ''}` : (E.etapa.tipo === 'marcador' ? 'Clasificación' : '🎉')}</span>
      <span class="fi-crece"></span>
      ${saltar ? '<button type="button" class="fi-mini fi-saltar" id="fi-saltar" title="Seguir sin esperar más">⏭</button>' : ''}
      ${reloj ? '<span class="fi-reloj" id="fi-reloj"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="f"/><circle cx="20" cy="20" r="17" class="v" id="fi-reloj-v"/></svg><b id="fi-reloj-s"></b></span>' : ''}
      <span class="fi-pill oro">⭐ ${puntosDe(YO)}</span>`;
    $('fi-saltar')?.addEventListener('click', () => { if (confirm('¿Seguir ya, sin esperar a los que faltan?')) enviar({ tipo: 'saltar' }); });
  }
  let ultSeg = null;
  function pintaReloj() {
    const v = $('fi-reloj-v'); if (!v || !E) return;
    const tot = Math.max(1, E.etapa.hasta - E.etapa.desde), queda = Math.max(0, E.etapa.hasta - ahora());
    v.style.strokeDashoffset = String(106.8 * (1 - queda / tot));
    const s = Math.ceil(queda / 1000);
    $('fi-reloj-s').textContent = s;
    $('fi-reloj').classList.toggle('urge', s <= Math.min(10, Math.ceil(tot / 3000)));
    if (s !== ultSeg) { if (s <= 5 && s > 0 && ultSeg !== null) S.tic(); ultSeg = s; }
  }

  // ---------- Escenas ----------
  // Cada escena se monta una vez por etapa (clave) y luego se actualiza con cada estado; las animadas tienen frame().
  let vista = { clave: null };
  function render() {
    const tipo = E.fase === 'sala' ? 'sala' : E.etapa.tipo;
    const clave = tipo === 'sala' ? 'sala:' + E.gala : tipo + ':' + E.etapa.n;
    if (clave !== vista.clave) {
      vista.salir?.();
      escena.innerHTML = '';
      escena.scrollTop = 0; R.scrollTop = 0;
      const crear = ESCENAS[tipo];
      vista = crear ? crear() || {} : {};
      vista.clave = clave;
      R.dataset.escena = tipo;
      $('fi-reacciones').hidden = !['titulo', 'desvelar', 'marcador', 'podio', 'resultado', 'disney-sol', 'final-sol', 'final-intro'].includes(tipo);
    }
    vista.actualizar?.();
    pintaHud();
  }

  function monta(html) { const el = nodo(html); escena.appendChild(el); return el; }


  // ---------- Duelos: ayudas ----------
  const fmtDuelo = (j, v) => v == null ? '—'
    : j.id === 'cifras' ? (v === 0 ? '¡exacto!' : `a ${v}`)
    : j.id === 'globos' ? `${v} pts`
    : j.id === 'secuencia' ? `nivel ${v}`
    : j.id === 'desenfunda' ? `${(v / 1000).toFixed(2)} s`
    : `${v}/5`;
  // Botones para apostar (los que miran): quién gana cada pareja
  const apuestasHtml = d => d.parejas.map((p, k) => `<div class="fi-apuesta" data-k="${k}"><small>¿Quién gana?</small>
      ${p.map(id => `<button type="button" data-k="${k}" data-por="${id}">${ava(id)}<b>${esc(nombreDe(id))}</b></button>`).join('<i>vs</i>')}</div>`).join('');
  function atarApuestas(el) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-por]'); if (!b) return;
      if (!['ruleta', 'duelo'].includes(E.etapa.tipo)) return;
      S.pop(); vibra(8);
      E.duelo.misApuestas[b.dataset.k] = +b.dataset.por;
      pintaApuestas(el);
      enviar({ tipo: 'apuesta', pareja: +b.dataset.k, por: +b.dataset.por });
    });
    pintaApuestas(el);
  }
  function pintaApuestas(el) {
    const mias = E.duelo?.misApuestas || {};
    el.querySelectorAll('[data-por]').forEach(b => b.classList.toggle('elegida', mias[b.dataset.k] === +b.dataset.por));
  }
  // Resultado de «todos contra todos»: se descubre de abajo arriba, el oro al final
  function resultadoTodos(d, r, j) {
    const medalla = p => ['🥇', '🥈', '🥉'][p - 1] || `${p}.º`;
    const filas = [...r.ranking].reverse();
    const el = monta(`<section class="fi-resultado">
      <p class="fi-etiqueta">${j.emoji} ${esc(j.nombre)} · todos contra todos</p>
      ${r.mult > 1 ? '<p class="fi-efecto">💰 Puntos dobles</p>' : ''}
      <div class="fi-res-parejas fi-res-todos">${filas.map(f => `<div class="fi-res-pareja fi-res-fila"><div class="fi-res-lado ${f.pos === 1 ? 'gana' : ''}">
        <span class="fi-medalla">${medalla(f.pos)}</span>${ava(f.id)}<b>${esc(nombre(f.id))}</b><span>${esc(fmtDuelo(j, f.v))}</span>${f.pts ? `<em>+${f.pts}</em>` : ''}</div></div>`).join('')}</div>
    </section>`);
    const caja = el.querySelector('.fi-res-todos');
    // en pantalla salen de arriba (oro) abajo, pero se van mostrando desde el último
    caja.style.display = 'flex'; caja.style.flexDirection = 'column-reverse';
    const desde = E.etapa.desde, vistos = new Set(), paso = 1000;
    return {
      frame(t) {
        el.querySelectorAll('.fi-res-fila').forEach((c, k) => {
          if (vistos.has(k) || t - desde < 600 + k * paso) return;
          vistos.add(k); c.classList.add('ver');
          if (t - desde > 600 + k * paso + 1500) return;
          const f = filas[k];
          if (f.id === YO) { if (f.pos === 1) { S.fanfarria(); confeti(60); vibra([20, 50, 20]); } else if (f.pts) S.ding(); else S.mec(); }
          else if (k === filas.length - 1) S.platillo();
        });
      },
    };
  }
  // Los que no juegan este duelo: lo siguen en directo y apuestan
  function mirarDuelo() {
    const d = E.duelo, j = d.juego, yoMiro = d.miran.includes(YO);
    const el = monta(`<section class="fi-mirar">
      <p class="fi-etiqueta">${j.emoji} ${esc(j.nombre)} · en directo</p>
      <div class="fi-barra-tiempo"><i id="fi-bt"></i></div>
      <div class="fi-vivo">${d.modo === 'todos' ? `<div class="fi-vivo-pareja fi-vivo-todos">${d.todos.map(id => `<div class="fi-vivo-lado" data-id="${id}">${ava(id)}<b>${esc(nombre(id))}</b><span data-v>—</span></div>`).join('')}</div>` : ''}${d.parejas.map((p, k) => `<div class="fi-vivo-pareja" data-k="${k}">
        ${p.map(id => `<div class="fi-vivo-lado" data-id="${id}">${ava(id)}<b>${esc(nombre(id))}</b><span data-v>—</span></div>`).join('<i>vs</i>')}</div>`).join('')}</div>
      ${yoMiro && d.modo !== 'todos' ? `<p class="fi-tu-duelo">👀 Apuesta quién gana (+150 si aciertas). Puedes cambiarla hasta que acabe.</p><div>${apuestasHtml(d)}</div>` : '<p class="fi-suave">Esta vez te toca mirar. ¡Ánimo a los duelistas! 📣</p>'}
    </section>`);
    if (yoMiro && d.modo !== 'todos') atarApuestas(el);
    const pon = (id, v, fin) => { const x = el.querySelector(`.fi-vivo-lado[data-id="${id}"] [data-v]`); if (x) x.textContent = fmtDuelo(j, v) + (fin ? ' ✓' : ''); };
    const todo = () => Object.entries(E.duelo.marcas).forEach(([id, m]) => pon(+id, m.v, m.fin));
    todo();
    return {
      frame(t) { const q = d.inicio + d.ms - t; $('fi-bt').style.width = Math.max(0, Math.min(100, 100 * q / d.ms)) + '%'; },
      progreso(id, v) { pon(id, v, false); },
      actualizar() { todo(); if (yoMiro) pintaApuestas(el); },
    };
  }

  // ---------- Disney: pregunta y solución ----------
  const COLOR_OP = ['#ef4444', '#3b82f6', '#eab308', '#22c55e'], FORMA_OP = ['◆', '●', '▲', '■'];
  function preguntaDisney() {
    const q = E.disney, fin = !!q.final;
    const el = monta(`<section class="fi-disney">
      <p class="fi-etiqueta">${fin ? `🏆 Gran final · te juegas ${q.miApuesta} pts` : `🏰 Disney · ${q.num} de ${q.total}`}</p>
      <div class="fi-tarjeta fi-pregunta entra-ya">${esc(q.pregunta)}</div>
      <div class="fi-opciones">${q.opciones.map((o, i) => `<button type="button" class="fi-op" data-i="${i}" style="--oc:${COLOR_OP[i]}"><span>${FORMA_OP[i]}</span>${esc(o)}</button>`).join('')}</div>
      <p class="fi-suave fi-centro" id="fi-dq-txt">${fin ? '¡A todo o nada!' : 'Cuanto antes, más puntos ⚡'}</p>
      <div class="fi-estado-fila" id="fi-dq-hechos"></div>
    </section>`);
    el.querySelectorAll('.fi-op').forEach(b => b.addEventListener('click', () => {
      if (E.disney.mia != null) return;
      E.disney.mia = +b.dataset.i; S.pop(); vibra(10);
      enviar({ tipo: 'disney', op: +b.dataset.i });
      pinta();
    }));
    function pinta() {
      const qq = E.disney;
      el.classList.toggle('respondida', qq.mia != null);
      el.querySelectorAll('.fi-op').forEach(b => b.classList.toggle('mia', +b.dataset.i === qq.mia));
      if (qq.mia != null) $('fi-dq-txt').textContent = '¡Respuesta enviada! A ver si has acertado… 🤞';
      $('fi-dq-hechos').innerHTML = E.jugadores.filter(j => j.conectado).map(j => `<span class="fi-hecho ${qq.respondidos.includes(j.id) ? 'si' : ''}">${ava(j.id)}<i>✓</i></span>`).join('');
    }
    pinta();
    S.zas();
    let n = q.respondidos.length;
    return { actualizar() { if (E.disney.respondidos.length > n) S.pop(); n = E.disney.respondidos.length; pinta(); } };
  }
  function solucionDisney() {
    const q = E.disney, mia = q.respuestas?.[YO], bien = mia && mia.op === q.correcta;
    const quien = i => Object.entries(q.respuestas || {}).filter(([, r]) => r.op === i).map(([id]) => ava(+id)).join('');
    monta(`<section class="fi-disney sol">
      <p class="fi-etiqueta">🏰 Disney · ${q.num} de ${q.total}</p>
      <div class="fi-tarjeta fi-pregunta peq">${esc(q.pregunta)}</div>
      <div class="fi-opciones">${q.opciones.map((o, i) => `<div class="fi-op ${i === q.correcta ? 'buena' : mia?.op === i ? 'mala' : 'otra'}" style="--oc:${COLOR_OP[i]}"><span>${i === q.correcta ? '✓' : FORMA_OP[i]}</span><em>${esc(o)}</em><div class="fi-op-quien">${quien(i)}</div></div>`).join('')}</div>
      <p class="fi-veredicto-disney ${bien ? 'bien' : ''}">${!mia ? `Sin respuesta… era «${esc(q.opciones[q.correcta])}»` : bien ? `¡Bien! <b>+${mia.pts}</b>` : '¡Oh! Esta no era 😅'}</p>
    </section>`);
    S.platillo();
    setTimeout(() => { if (bien) { S.ding(); vibra([15, 40, 15]); } else if (mia) S.mec(); }, 350);
  }

  const ESCENAS = {
    // ----- Sala de espera -----
    sala() {
      const el = monta(`<section class="fi-sala">
        <div class="fi-cartel"><span class="fi-cartel-a">La Gran Fiesta</span><span class="fi-cartel-b">de Briska</span></div>
        <div class="fi-presenta"><img class="fi-presentadora" src="${BRISKA}" alt="Briska presentadora" /><p class="fi-bocadillo" id="fi-boca"></p></div>
        <h2 class="fi-sub">Concursantes <span id="fi-cuenta"></span></h2>
        <div class="fi-butacas" id="fi-butacas"></div>
        <div class="fi-mando" id="fi-mando"></div>
        <details class="fi-reglas"><summary>¿Cómo se juega?</summary>
          <ol><li>Cada uno en su móvil, con esta página abierta. Hace falta un mínimo de 3.</li>
          <li>🎤 <b>¿Quién ha dicho qué?</b> Cada uno escribe su respuesta en secreto; luego, adivina quién ha escrito cada una. +100 por acierto y +50 por cada uno al que despistes.</li>
          <li>⚔️ <b>Duelos</b>: la ruleta elige el minijuego. <b>Por parejas</b>, los dos jugáis el mismo reto a la vez: ganar, +200 (si sois impares, uno mira y apuesta: +150 si acierta). <b>Todos contra todos</b>, el mismo reto para todos: 🥇 +300, 🥈 +150, 🥉 +50.</li>
          <li>🏰 <b>Disney</b>: 4 opciones; cuanto antes aciertes, más puntos.</li>
          <li>🏆 <b>Gran final «Todo o nada»</b>: apuesta hasta la mitad de tus puntos a la última pregunta.</li>
          <li>Al final, podio, premios… y el dado de la BriskaFama para quien gane.</li></ol>
        </details>
      </section>`);
      let antes = null;
      return {
        actualizar() {
          const js = E.jugadores, n = js.filter(j => j.conectado).length, faltan = Math.max(0, E.min - n);
          if (antes !== null && js.length > antes) S.entrada();
          antes = js.length;
          $('fi-cuenta').textContent = `${js.length}/${E.max}`;
          const huecos = Math.max(0, Math.min(E.max, Math.max(E.min, js.length + 1)) - js.length);
          $('fi-butacas').innerHTML = js.map(j => `<div class="fi-butaca ${j.conectado ? '' : 'fuera'} ${j.id === YO ? 'yo' : ''}">
              ${j.id === E.anfitrion ? '<span class="fi-corona" title="Anfitrión">👑</span>' : ''}${ava(j.id, 'grande')}<b>${esc(j.id === YO ? 'Tú' : j.nombre)}</b><small>${j.conectado ? (j.id === E.anfitrion ? 'anfitrión' : '¡aquí!') : 'desconectado'}</small></div>`).join('')
            + Array.from({ length: huecos }, () => '<div class="fi-butaca vacia"><span class="fi-ava grande">?</span><b>¿Quién?</b><small>libre</small></div>').join('');
          const anf = jug(E.anfitrion);
          $('fi-boca').innerHTML = faltan > 0
            ? `¡Bienvenidos! Para empezar necesito <b>${faltan === 1 ? 'un concursante más' : faltan + ' concursantes más'}</b>. Que entren desde <b>Juegos › La Gran Fiesta</b>.`
            : esAnfitrion() ? '¿Estamos todos? ¡Cuando quieras, das la señal! 🎤' : `¡Todo listo! Esperando a que <b>${esc(anf?.nombre)}</b> dé la señal…`;
          const mando = $('fi-mando');
          if (esAnfitrion()) {
            if (!mando.querySelector('#fi-empezar')) {
              mando.innerHTML = `<div class="fi-duracion" role="radiogroup" aria-label="Duración">
                  <button type="button" data-d="expres"><b>⚡ Exprés</b><small>≈ 10 min · 2 preguntas, 1 duelo (parejas o todos), Disney y final</small></button>
                  <button type="button" data-d="normal"><b>🎉 Normal</b><small>≈ 20 min · 3 preguntas, duelo por parejas y duelo de todos, Disney y final</small></button></div>
                <button type="button" class="fi-btn grande" id="fi-empezar"></button>`;
              mando.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { S.pop(); enviar({ tipo: 'duracion', valor: b.dataset.d }); }));
              $('fi-empezar').addEventListener('click', () => { audio(); enviar({ tipo: 'empezar' }); });
            }
            mando.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === E.duracion)));
            const b = $('fi-empezar');
            b.disabled = faltan > 0;
            b.textContent = faltan > 0 ? `Faltan ${faltan} para empezar` : '¡Que empiece la fiesta! 🎉';
          } else {
            mando.innerHTML = `<p class="fi-suave">Fiesta ${E.duracion === 'expres' ? '<b>exprés</b> (≈ 10 min)' : '<b>normal</b> (≈ 20 min)'}. ${anf ? `Manda ${esc(anf.nombre)} 👑` : ''}</p>`;
          }
        },
      };
    },

    // ----- Presentación de la gala -----
    titulo() {
      const js = E.jugadores;
      monta(`<section class="fi-gala-titulo">
        <div class="fi-cartel grande"><span class="fi-cartel-a">La Gran Fiesta</span><span class="fi-cartel-b">de Briska</span></div>
        <img class="fi-presentadora entra" src="${BRISKA}" alt="" />
        <p class="fi-bocadillo">¡Buenas noches y bienvenidos! Esta noche, <b>${js.length} concursantes</b> se juegan la gloria… y el dado de la BriskaFama. ¡Un aplauso! 👏</p>
        <div class="fi-desfile">${js.map((j, i) => `<span class="fi-desfila" style="animation-delay:${1.2 + i * 0.25}s">${ava(j.id, 'grande')}<small>${esc(j.nombre)}</small></span>`).join('')}</div>
      </section>`);
      S.fanfarria();
      js.forEach((_, i) => setTimeout(S.pop, 1200 + i * 250));
    },

    // ----- Presenta la pregunta -----
    presenta() {
      const r = E.ronda, primera = r.num === 1;
      monta(`<section class="fi-prueba">
        <p class="fi-etiqueta">Pregunta ${r.num} de ${r.total}</p>
        <div class="fi-prueba-nombre"><span>🎤</span> ¿Quién ha dicho qué?</div>
        <div class="fi-tarjeta fi-pregunta entra">${esc(r.pregunta)}</div>
        ${primera ? `<ol class="fi-pasos"><li><b>1</b>Escribe tu respuesta en secreto</li><li><b>2</b>Adivina de quién es cada una</li><li><b>3</b>+100 por acierto · +50 por cada despistado</li></ol>` : `<p class="fi-suave">${azar(['Piensa algo que te delate… o que despiste 😏', 'Ojo, que te conocen…', '¡Sé original!', 'La más rara siempre es de alguien…'])}</p>`}
      </section>`);
      S.zas(); setTimeout(S.entrada, 400);
    },

    // ----- Escribir la respuesta -----
    escribir() {
      const r = E.ronda;
      const el = monta(`<section class="fi-escribir">
        <div class="fi-tarjeta fi-pregunta peq">${esc(r.pregunta)}</div>
        <form class="fi-form" id="fi-form" autocomplete="off">
          <textarea id="fi-texto" maxlength="60" rows="2" placeholder="Tu respuesta…" enterkeyhint="send"></textarea>
          <div class="fi-fila"><span class="fi-cuenta" id="fi-cuenta-t">0/60</span><button class="fi-btn" id="fi-enviar">Enviar</button></div>
        </form>
        <div class="fi-enviada" id="fi-enviada" hidden><span class="fi-check">✓</span><div class="fi-crece"><small>Tu respuesta</small><p id="fi-mia"></p></div><button type="button" class="fi-btn fantasma" id="fi-cambiar">Cambiar</button></div>
        <p class="fi-suave" id="fi-pista">Nadie sabrá que es tuya… hasta el final 🤫</p>
        <div class="fi-estado-fila" id="fi-hechos"></div>
      </section>`);
      const ta = $('fi-texto'), form = $('fi-form');
      let editando = !r.mia;
      if (r.mia) ta.value = r.mia;
      const cuenta = () => { $('fi-cuenta-t').textContent = `${ta.value.length}/60`; };
      ta.addEventListener('input', cuenta); cuenta();
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const t = ta.value.replace(/\s+/g, ' ').trim();
        if (!t) { ta.focus(); return; }
        editando = false; S.pop(); vibra(10);
        enviar({ tipo: 'respuesta', texto: t });
        E.ronda.mia = t; pinta();
        ta.blur();
      });
      $('fi-cambiar').addEventListener('click', () => { editando = true; pinta(); ta.focus(); });
      function pinta() {
        const rr = E.ronda;
        if (!rr.juego) {
          form.hidden = true; $('fi-enviada').hidden = true;
          $('fi-pista').textContent = 'Has llegado con la pregunta empezada: entras en la siguiente 😉 Mientras, ¡mira quién va acabando!';
        } else {
          const enviada = !!rr.mia && !editando;
          form.hidden = enviada; $('fi-enviada').hidden = !enviada;
          if (rr.mia) $('fi-mia').textContent = `«${rr.mia}»`;
        }
        $('fi-hechos').innerHTML = rr.juegan.map(id => `<span class="fi-hecho ${rr.hechos.includes(id) ? 'si' : ''}">${ava(id)}<i>✓</i></span>`).join('');
      }
      let hechos = r.hechos.length;
      if (r.juego && !r.mia) setTimeout(() => ta.focus(), 300);
      return { actualizar() { if (E.ronda.hechos.length > hechos) S.pop(); hechos = E.ronda.hechos.length; pinta(); } };
    },

    // ----- Emparejar respuestas y autores -----
    emparejar() {
      const r = E.ronda;
      const votos = { ...(r.misVotos || {}) };
      let listo = r.listos.includes(YO), sel = null;
      const el = monta(`<section class="fi-emparejar">
        <p class="fi-etiqueta">¿Quién ha escrito cada una?</p>
        <div class="fi-tarjeta fi-pregunta peq">${esc(r.pregunta)}</div>
        <ol class="fi-respuestas" id="fi-resp">${r.respuestas.map((x, i) => `<li><button type="button" class="fi-resp" data-k="${x.k}"><span class="fi-letra">${'ABCDEFGH'[i]}</span><span class="fi-resp-txt">«${esc(x.texto)}»</span><span class="fi-hueco" data-hueco></span></button></li>`).join('')}</ol>
        ${r.mia ? `<p class="fi-mia">La tuya, que no sale: «${esc(r.mia)}»</p>` : ''}
        <div class="fi-bandeja" id="fi-bandeja">
          <p class="fi-bandeja-txt" id="fi-bandeja-txt"></p>
          <div class="fi-chips" id="fi-chips">${r.candidatos.map(id => `<button type="button" class="fi-chip" data-id="${id}">${ava(id)}<b>${esc(nombreDe(id))}</b></button>`).join('')}</div>
          <button type="button" class="fi-btn ancho" id="fi-listo"></button>
        </div>
        <div class="fi-estado-fila" id="fi-listos"></div>
      </section>`);
      const siguienteLibre = () => r.respuestas.find(x => votos[x.k] == null)?.k ?? null;
      sel = siguienteLibre();
      let t = null;
      const manda = () => { clearTimeout(t); t = setTimeout(() => enviar({ tipo: 'emparejar', votos, listo }), 200); };
      el.querySelectorAll('.fi-resp').forEach(b => b.addEventListener('click', () => {
        if (listo) return;
        S.tic(); sel = b.dataset.k; pinta();
      }));
      el.querySelectorAll('.fi-chip').forEach(b => b.addEventListener('click', () => {
        if (listo) return;
        const id = +b.dataset.id;
        if (sel == null) sel = siguienteLibre() ?? r.respuestas[0].k;
        if (votos[sel] === id) delete votos[sel];
        else {
          for (const k of Object.keys(votos)) if (votos[k] === id) delete votos[k];   // cada uno escribió una sola
          votos[sel] = id;
          S.pop(); vibra(8);
          const resp = el.querySelector(`.fi-resp[data-k="${sel}"]`);
          resp?.classList.remove('pum'); void resp?.offsetWidth; resp?.classList.add('pum');
        }
        sel = siguienteLibre() ?? sel;
        manda(); pinta();
      }));
      $('fi-listo').addEventListener('click', () => {
        const faltan = r.respuestas.filter(x => votos[x.k] == null).length;
        if (!listo && faltan > 0 && !confirm(`Te ${faltan === 1 ? 'falta 1 respuesta' : `faltan ${faltan} respuestas`} por emparejar. ¿Lo dejas así?`)) return;
        listo = !listo; if (listo) { S.ding(); sel = null; } else sel = siguienteLibre();
        clearTimeout(t); enviar({ tipo: 'emparejar', votos, listo }); pinta();
      });
      function pinta() {
        el.classList.toggle('cerrado', listo);
        el.querySelectorAll('.fi-resp').forEach(b => {
          const k = b.dataset.k, id = votos[k];
          b.classList.toggle('sel', k === sel); b.classList.toggle('puesto', id != null);
          b.querySelector('[data-hueco]').innerHTML = id != null ? ava(id) : '<span class="fi-ava vacio">?</span>';
        });
        const usados = new Set(Object.values(votos));
        el.querySelectorAll('.fi-chip').forEach(b => b.classList.toggle('usado', usados.has(+b.dataset.id)));
        const faltan = r.respuestas.filter(x => votos[x.k] == null).length;
        $('fi-bandeja-txt').innerHTML = listo ? '¡Hecho! Esperando a los demás… 🍿' : sel != null ? `¿De quién es la <b>${'ABCDEFGH'[r.respuestas.findIndex(x => x.k === sel)]}</b>?` : 'Toca una respuesta para cambiarla';
        $('fi-chips').hidden = listo;
        const b = $('fi-listo');
        b.textContent = listo ? 'Cambiar' : faltan ? `¡Listo! (faltan ${faltan})` : '¡Listo!';
        b.classList.toggle('fantasma', listo || faltan > 0);
        const ls = E.ronda.listos;
        $('fi-listos').innerHTML = E.ronda.emparejan.map(id => `<span class="fi-hecho ${ls.includes(id) ? 'si' : ''}">${ava(id)}<i>✓</i></span>`).join('');
      }
      let nListos = r.listos.length;
      return { actualizar() { if (E.ronda.listos.length > nListos) S.pop(); nListos = E.ronda.listos.length; pinta(); }, salir() { clearTimeout(t); } };
    },

    // ----- Desvelado con suspense, respuesta a respuesta -----
    desvelar() {
      const r = E.ronda, res = r.resultado, lista = res?.respuestas || [];
      const el = monta(`<section class="fi-desvelar">
        <p class="fi-etiqueta" id="fi-dv-num"></p>
        <div class="fi-tarjeta fi-pregunta peq">${esc(r.pregunta)}</div>
        <div id="fi-dv"></div>
      </section>`);
      const dv = $('fi-dv');
      if (r.noCuenta) {
        dv.innerHTML = `<div class="fi-panel fi-centro"><p class="fi-grande">😅</p><p class="fi-titulo">Pocas respuestas…</p><p class="fi-suave">Con menos de dos no hay nada que adivinar: esta pregunta no cuenta.</p></div>`;
        S.mec();
        return {};
      }
      const autores = [...new Set(lista.map(x => x.autor))];
      let paso = -1, nivel = -1, ruleta = null, resumen = false;
      const desde = E.etapa.desde;
      function montaPaso(i) {
        const x = lista[i];
        $('fi-dv-num').textContent = `Respuesta ${i + 1} de ${lista.length}`;
        dv.innerHTML = `<div class="fi-dv-paso">
          <blockquote class="fi-cita">«${esc(x.texto)}»</blockquote>
          <div class="fi-votos">${x.votos.length ? x.votos.map(v => `<span class="fi-voto" data-bien="${v.bien}">${ava(v.de)}<i>→</i>${ava(v.dijo)}</span>`).join('') : '<span class="fi-suave">Nadie se atrevió con esta</span>'}</div>
          <div class="fi-ruleta"><div class="fi-ruleta-ava" id="fi-ruleta"></div><p class="fi-ruleta-txt" id="fi-ruleta-txt">¿Quién la escribió…?</p></div>
          <p class="fi-veredicto" id="fi-veredicto"></p>
        </div>`;
      }
      function ponNivel(i, n, vivo) {
        const x = lista[i], caja = dv.querySelector('.fi-dv-paso');
        if (!caja) return;
        if (n >= 1) caja.classList.add('votos');
        if (n === 1 && vivo && x.votos.length) x.votos.forEach((_, k) => setTimeout(S.pop, k * 140));
        if (n === 2) {
          caja.classList.add('ruleta');
          let k = 0;
          clearInterval(ruleta);
          ruleta = setInterval(() => { $('fi-ruleta').innerHTML = ava(autores[k++ % autores.length], 'enorme'); }, 95);
          if (vivo) S.redoble(1.7);
        }
        if (n >= 3) {
          clearInterval(ruleta);
          caja.classList.add('desvelado');
          $('fi-ruleta').innerHTML = ava(x.autor, 'enorme');
          $('fi-ruleta-txt').innerHTML = x.autor === YO ? '¡Era <b>la tuya</b>!' : `¡Era <b>${esc(nombreDe(x.autor))}</b>!`;
          const v = $('fi-veredicto');
          v.innerHTML = !x.votos.length ? ''
            : x.pillado === 0 ? `🎭 ¡Nadie la pilló! <b>+${x.puntosAutor}</b> para ${esc(nombre(x.autor))}`
            : x.engano === 0 ? `🎯 ¡Demasiado fácil! ${x.pillado === 1 ? 'La pilló' : `La pillaron los ${x.pillado}`}`
            : `🎯 ${x.pillado} ${x.pillado === 1 ? 'la pilló' : 'la pillaron'} · 🎭 ${x.engano} ${x.engano === 1 ? 'despistado' : 'despistados'} (+${x.puntosAutor} para ${esc(nombre(x.autor))})`;
          if (vivo) {
            S.platillo();
            const mio = x.votos.find(v => v.de === YO);
            if (mio?.bien) { setTimeout(S.ding, 300); vibra([15, 40, 15]); }
            else if (mio) setTimeout(S.mec, 300);
            if (x.autor === YO && x.engano > 0) setTimeout(S.ding, 300);
          }
        }
      }
      function montaResumen() {
        clearInterval(ruleta);
        $('fi-dv-num').textContent = 'Puntos de esta pregunta';
        const filas = Object.entries(res.delta).map(([id, p]) => [+id, p]).filter(([id]) => jug(id)).sort((a, b) => b[1] - a[1]);
        dv.innerHTML = `<div class="fi-panel">
          ${res.conozco.length ? `<p class="fi-conozco">🎯 ¡Te conozco! Todo bien: ${res.conozco.map(id => `<b>${esc(nombre(id))}</b>`).join(', ')} <span>+100</span></p>` : ''}
          <ul class="fi-deltas">${filas.map(([id, p]) => `<li>${ava(id)}<b>${esc(nombre(id))}</b><span class="${p > 0 ? 'mas' : ''}">${p > 0 ? '+' + p : '—'}</span></li>`).join('')}</ul>
        </div>`;
        if (res.conozco.includes(YO)) { S.fanfarria(); confeti(40); }
      }
      return {
        frame(t) {
          const e = t - desde, i = Math.floor(e / r.paso);
          if (i >= lista.length) { if (!resumen) { resumen = true; montaResumen(); } return; }
          if (i < 0) return;
          const sub = e - i * r.paso, n = sub < 900 ? 0 : sub < 2400 ? 1 : sub < 4300 ? 2 : 3;
          const vivo = paso !== -1 || sub < 600;   // al entrar a mitad, sin sonidos de lo ya pasado
          if (i !== paso) { paso = i; nivel = -1; montaPaso(i); if (vivo) S.zas(); }
          if (n > nivel) { for (let k = nivel + 1; k <= n; k++) ponNivel(i, k, vivo && k === n); nivel = n; }
        },
        salir() { clearInterval(ruleta); },
      };
    },

    // ----- Clasificación entre preguntas -----
    marcador() {
      const antes = E.antes || {}, js = E.jugadores;
      const filaAlto = 56;
      const ordenAntes = [...js].sort((a, b) => (antes[b.id] ?? 0) - (antes[a.id] ?? 0));
      const ordenAhora = [...js].sort((a, b) => b.puntos - a.puntos);
      const max = Math.max(1, ...js.map(j => j.puntos));
      // puesto con empates: 1 + cuántos tienen más puntos
      const puesto = (id, pts) => 1 + js.filter(j => pts(j) > pts(js.find(x => x.id === id))).length;
      const ptsAntes = j => antes[j.id] ?? 0, ptsAhora = j => j.puntos;
      const lider = l => l.length > 1 && (l[0].puntos ?? 0) === (l[1].puntos ?? 0) ? null : l[0];
      const lAntes = ordenAntes.length > 1 && (antes[ordenAntes[0].id] ?? 0) === (antes[ordenAntes[1].id] ?? 0) ? null : ordenAntes[0];
      const lAhora = lider(ordenAhora);
      const comentario = !lAhora ? '¡Empate en cabeza! Esto está que arde 🔥'
        : (antes[lAhora.id] ?? 0) === 0 && lAhora.puntos > 0 && !lAntes ? `¡${esc(lAhora.nombre)} abre el marcador!`
        : lAntes && lAntes.id === lAhora.id ? azar([`${esc(lAhora.nombre)} sigue mandando 👑`, `Nadie puede con ${esc(lAhora.nombre)}… de momento`, `${esc(lAhora.nombre)} defiende el trono 👑`])
        : `¡${esc(lAhora.nombre)} se pone en cabeza! 🚀`;
      monta(`<section class="fi-marcador">
        <p class="fi-etiqueta">Clasificación</p>
        <div class="fi-tabla" id="fi-tabla" style="height:${js.length * filaAlto}px">${ordenAntes.map((j, i) => {
          const d = j.puntos - (antes[j.id] ?? 0);
          return `<div class="fi-fila-pts ${j.id === YO ? 'yo' : ''}" data-id="${j.id}" style="top:${i * filaAlto}px;--c:${j.color}">
            <span class="fi-pos">${puesto(j.id, ptsAntes)}</span>${ava(j.id)}<b class="fi-crece">${esc(nombre(j.id))}</b>
            <span class="fi-barra"><i style="width:${100 * (antes[j.id] ?? 0) / max}%"></i></span>
            <span class="fi-num" data-num>${antes[j.id] ?? 0}</span>${d > 0 ? `<span class="fi-mas">+${d}</span>` : ''}</div>`;
        }).join('')}</div>
        <div class="fi-presenta peq"><img class="fi-presentadora" src="${BRISKA}" alt="" /><p class="fi-bocadillo">${comentario}</p></div>
      </section>`);
      const t1 = setTimeout(() => {
        S.zas();
        ordenAhora.forEach((j, i) => {
          const f = escena.querySelector(`.fi-fila-pts[data-id="${j.id}"]`); if (!f) return;
          f.style.top = i * filaAlto + 'px';
          f.querySelector('.fi-pos').textContent = puesto(j.id, ptsAhora);
          f.querySelector('.fi-barra i').style.width = 100 * j.puntos / max + '%';
          f.classList.add('movida');
          const num = f.querySelector('[data-num]'), de = antes[j.id] ?? 0, a = j.puntos, t0 = performance.now();
          const paso = t => { const k = Math.min(1, (t - t0) / 900); num.textContent = Math.round(de + (a - de) * k); if (k < 1) requestAnimationFrame(paso); };
          requestAnimationFrame(paso);
        });
      }, 900);
      return { salir() { clearTimeout(t1); } };
    },

    // ----- Duelos: ruleta, parejas y apuestas -----
    ruleta() {
      const d = E.duelo, ops = d.opciones, n = ops.length, seg = 360 / n;
      const i = Math.max(0, ops.findIndex(o => o.id === d.juego.id));
      const todos = d.modo === 'todos', yoJuego = todos ? d.todos.includes(YO) : null;
      const mia = todos ? (yoJuego ? d.todos : null) : d.parejas.find(p => p.includes(YO)), rival = todos ? null : mia?.find(x => x !== YO), yoMiro = !todos && d.miran.includes(YO);
      const pt = d.premiosTodos || [300, 150, 50];
      const el = monta(`<section class="fi-ruleta-esc">
        <p class="fi-etiqueta">Duelo ${d.num} de ${d.total}</p>
        <div class="fi-rueda-caja"><span class="fi-rueda-flecha">▼</span>
          <div class="fi-rueda" id="fi-rueda" style="--n:${n}">${ops.map((o, k) => `<span style="--k:${k}"><i>${o.emoji}</i></span>`).join('')}</div>
          <span class="fi-rueda-centro"><img src="${BRISKA}" alt="" /></span></div>
        <div class="fi-sale" id="fi-sale">
          <p class="fi-sale-nombre">${d.juego.emoji} ${esc(d.juego.nombre)}</p>
          ${d.efectoTexto ? `<p class="fi-efecto">${esc(d.efectoTexto)}</p>` : ''}
          <p class="fi-reglas-duelo">${esc(d.juego.reglas)}</p>
          ${todos ? `<p class="fi-modo-todos">⚔️ ¡Todos contra todos!</p>
          <div class="fi-todos">${d.todos.map(id => `<span class="${id === YO ? 'mia' : ''}">${ava(id)}<b>${esc(nombre(id))}</b></span>`).join('')}</div>
          <p class="fi-tu-duelo">${yoJuego ? `Todos el mismo reto a la vez: 🥇 +${pt[0]} · 🥈 +${pt[1]} · 🥉 +${pt[2]}. ¡A por el oro!` : ''}</p>
          ${d.miran.length ? `<p class="fi-suave">👀 Miran: ${d.miran.map(id => `<b>${esc(nombre(id))}</b>`).join(', ')}</p>` : ''}` : `
          <div class="fi-parejas">${d.parejas.map(p => `<div class="fi-pareja ${p.includes(YO) ? 'mia' : ''}">${ava(p[0])}<b>${esc(nombre(p[0]))}</b><i>vs</i><b>${esc(nombre(p[1]))}</b>${ava(p[1])}</div>`).join('')}</div>
          <p class="fi-tu-duelo">${rival ? `¡Te toca contra <b>${esc(nombreDe(rival))}</b>! Prepárate…` : yoMiro ? '👀 Te toca mirar: apuesta quién gana cada duelo (+150 si aciertas)' : ''}</p>
          ${yoMiro ? `<div id="fi-apuestas">${apuestasHtml(d)}</div>` : d.miran.length ? `<p class="fi-suave">👀 Miran y apuestan: ${d.miran.map(id => `<b>${esc(nombre(id))}</b>`).join(', ')}</p>` : ''}`}
        </div>
      </section>`);
      atarApuestas(el);
      const rueda = $('fi-rueda'), desde = E.etapa.desde, giro = 360 * 6 - (i * seg + seg / 2);
      const tarde = ahora() - desde > 3800, tics = [];
      if (tarde) { rueda.style.transition = 'none'; rueda.style.transform = `rotate(${giro}deg)`; }
      else {
        requestAnimationFrame(() => requestAnimationFrame(() => { rueda.style.transform = `rotate(${giro}deg)`; }));
        let t = 0, paso = 55;
        while (t < 3700) { tics.push(setTimeout(S.tic, t)); t += paso; paso *= 1.09; }
      }
      let salio = false;
      return {
        frame(t) { if (!salio && t - desde >= 4100) { salio = true; $('fi-sale').classList.add('ver'); if (!tarde) { S.platillo(); if (mia) vibra([20, 40, 20]); } } },
        actualizar() { pintaApuestas(el); },
        salir() { tics.forEach(clearTimeout); },
      };
    },

    duelo() {
      const d = E.duelo, todos = d.modo === 'todos';
      const mia = todos ? (d.todos.includes(YO) ? d.todos : null) : d.parejas.find(p => p.includes(YO));
      if (!mia) return mirarDuelo();
      const rival = todos ? null : mia.find(x => x !== YO), j = d.juego, otros = mia.filter(x => x !== YO);
      monta(`<section class="fi-duelo-esc">
        <div class="fi-duelo-cab">
          <span class="fi-dc yo">${ava(YO)}<span><small>Tú</small><b id="fi-dc-yo">—</b></span></span>
          <span class="fi-dc-vs">${j.emoji}</span>
          ${todos ? `<span class="fi-dc fi-dc-todos">${otros.map(id => `<span>${ava(id)}<b data-o="${id}">—</b></span>`).join('')}</span>`
            : `<span class="fi-dc">${ava(rival)}<span><small>${esc(nombreDe(rival))}</small><b data-o="${rival}">—</b></span></span>`}
        </div>
        <div class="fi-barra-tiempo"><i id="fi-bt"></i></div>
        <div class="fi-juego" id="fi-juego"></div>
        <div class="fi-cuentatras" id="fi-cuentatras"><span id="fi-cuenta-n"></span><small>${esc(j.nombre)}</small></div>
        <div class="fi-hecho-duelo" id="fi-hecho" hidden></div>
      </section>`);
      const crear = window.FiestaDuelos?.[j.id];
      const ya = d.marcas[YO];
      let acabado = !!ya?.fin, empezado = false, ultProg = null, tProg = 0, ultN = null;
      const cont = $('fi-juego');
      const api = crear ? crear(cont, { semilla: d.semilla, datos: d.datos, ms: d.ms, S, vibra, alAcabar: () => terminar() }) : null;
      if (!api) cont.innerHTML = '<p class="fi-suave">Este minijuego no ha cargado 😕</p>';
      const fmt = v => fmtDuelo(j, v);
      function terminar() {
        if (acabado || !api) return;
        acabado = true;
        const r = api.parar();
        enviar({ tipo: 'marca', valor: r.valor, ms: Math.round(r.ms) });
        $('fi-dc-yo').textContent = fmt(r.valor);
        mostrarHecho(r.valor);
      }
      function mostrarHecho(v) {
        const h = $('fi-hecho'); h.hidden = false;
        const listos = otros.filter(id => E.duelo.marcas[id]?.fin).length;
        const txt = todos ? (listos === otros.length ? 'Han acabado todos.' : `Esperando a los demás… (${listos} de ${otros.length} han acabado)`)
          : listos ? `${esc(nombreDe(rival))} también ha acabado.` : `Esperando a ${esc(nombreDe(rival))}…`;
        h.innerHTML = `<p class="fi-grande">🏁</p><p class="fi-titulo">¡Hecho! Tu marca: ${esc(fmt(v))}</p><p class="fi-suave">${txt}</p>`;
      }
      if (acabado) { $('fi-dc-yo').textContent = fmt(ya.v); mostrarHecho(ya.v); $('fi-cuentatras').hidden = true; }
      const ponOtro = (id, v, fin) => { const x = document.querySelector(`.fi-duelo-cab [data-o="${id}"]`); if (x) x.textContent = fmt(v) + (fin ? ' ✓' : ''); };
      otros.forEach(id => { const m = d.marcas[id]; if (m) ponOtro(id, m.v, m.fin); });
      return {
        frame(t) {
          if (acabado || !api) return;
          if (!empezado) {
            const falta = d.inicio - t;
            if (falta > 0) {
              const n = Math.ceil(falta / 1000);
              if (n !== ultN) { ultN = n; $('fi-cuenta-n').textContent = n; if (n <= 3) S.tic(); }
              return;
            }
            empezado = true; $('fi-cuentatras').hidden = true; S.zas();
            // si se ha recargado a mitad, se juega lo que queda
            api.empezar(Math.max(0, t - d.inicio));
          }
          const queda = d.inicio + d.ms - t;
          $('fi-bt').style.width = Math.max(0, 100 * queda / d.ms) + '%';
          $('fi-bt').classList.toggle('urge', queda < 5000);
          if (queda <= 0) { terminar(); return; }
          const v = api.valor();
          if (v !== ultProg && t - tProg > 700) { ultProg = v; tProg = t; enviar({ tipo: 'progreso', valor: v }); $('fi-dc-yo').textContent = fmt(v); }
        },
        progreso(id, v) { if (otros.includes(id)) ponOtro(id, v, false); },
        actualizar() {
          otros.forEach(id => { const m = E.duelo.marcas[id]; if (m) ponOtro(id, m.v, m.fin); });
          if (acabado && E.duelo.marcas[YO]) mostrarHecho(E.duelo.marcas[YO].v);
        },
        salir() { if (!acabado && api) { acabado = true; const r = api.parar(); enviar({ tipo: 'marca', valor: r.valor, ms: Math.round(r.ms) }); } api?.destruir?.(); },
      };
    },

    resultado() {
      const d = E.duelo, r = d.resultado, j = d.juego;
      if (r.modo === 'todos') return resultadoTodos(d, r, j);
      const el = monta(`<section class="fi-resultado">
        <p class="fi-etiqueta">${j.emoji} ${esc(j.nombre)} · resultado</p>
        ${r.mult > 1 ? '<p class="fi-efecto">💰 Puntos dobles</p>' : ''}
        <div class="fi-res-parejas">${r.parejas.map((p, k) => {
          const linea = (id, v, gana) => `<div class="fi-res-lado ${gana ? 'gana' : ''}">${ava(id)}<b>${esc(nombre(id))}</b><span>${esc(fmtDuelo(j, v))}</span>${gana ? `<em>+${200 * r.mult}</em>` : p.ganador == null ? `<em>+${100 * r.mult}</em>` : ''}</div>`;
          const apuestas = r.apuestas.filter(a => a.pareja === k);
          return `<div class="fi-res-pareja" data-k="${k}">
            ${linea(p.a, p.va, p.ganador === p.a)}${linea(p.b, p.vb, p.ganador === p.b)}
            <p class="fi-res-txt">${p.ganador == null ? '🤝 ¡Empate!' : `🏆 Gana ${esc(nombre(p.ganador))}`}</p>
            ${apuestas.length ? `<p class="fi-res-apuestas">${apuestas.map(a => `🎲 ${esc(nombre(a.de))} apostó por ${esc(nombreDe(a.por))} ${a.por === p.ganador ? '<b>✓ +150</b>' : '✗'}`).join('<br>')}</p>` : ''}
          </div>`;
        }).join('')}</div>
      </section>`);
      const desde = E.etapa.desde, vistos = new Set();
      return {
        frame(t) {
          el.querySelectorAll('.fi-res-pareja').forEach((c, k) => {
            if (vistos.has(k) || t - desde < 600 + k * 2600) return;
            vistos.add(k); c.classList.add('ver');
            const p = r.parejas[k], vivo = t - desde < 600 + k * 2600 + 1500;
            if (!vivo) return;
            if (p.ganador === YO) { S.fanfarria(); confeti(50); vibra([20, 50, 20]); }
            else if (p.a === YO || p.b === YO) p.ganador == null ? S.ding() : S.mec();
            else S.platillo();
          });
        },
      };
    },

    // ----- Disney -----
    'disney-intro'() {
      const q = E.disney;
      monta(`<section class="fi-prueba">
        <p class="fi-etiqueta">Nueva prueba</p>
        <div class="fi-prueba-nombre"><span>🏰</span> Preguntas Disney</div>
        <div class="fi-presenta"><img class="fi-presentadora" src="${BRISKA}" alt="" /><p class="fi-bocadillo">¡${q.total} preguntas de películas Disney! Cuatro opciones y 15 segundos. <b>Cuanto antes aciertes, más puntos</b>: de 100 a 200. ✨</p></div>
      </section>`);
      S.entrada();
    },
    disney() { return preguntaDisney(); },
    final() { return preguntaDisney(); },
    'disney-sol'() { return solucionDisney(); },

    'final-intro'() {
      const js = [...E.jugadores].sort((a, b) => b.puntos - a.puntos);
      monta(`<section class="fi-prueba">
        <p class="fi-etiqueta">La última</p>
        <div class="fi-prueba-nombre"><span>🏆</span> Gran final: Todo o nada</div>
        <div class="fi-presenta"><img class="fi-presentadora" src="${BRISKA}" alt="" /><p class="fi-bocadillo">Una última pregunta Disney… pero antes, <b>cada uno apuesta</b> hasta la mitad de sus puntos. ¡Si aciertas los ganas y si fallas los pierdes! Aún se puede dar la vuelta 😱</p></div>
        <ol class="fi-mini-ranking">${js.map(j => `<li>${ava(j.id)}<b>${esc(nombre(j.id))}</b><span>${j.puntos}</span></li>`).join('')}</ol>
      </section>`);
      S.redoble(1.5); setTimeout(S.platillo, 1500);
    },

    'final-apuesta'() {
      const q = E.disney, max = q.maximo, misPuntos = jug(YO)?.puntos ?? 0;
      const el = monta(`<section class="fi-apuesta-final">
        <p class="fi-etiqueta">Gran final</p>
        <p class="fi-titulo">¿Cuánto te juegas?</p>
        <p class="fi-suave">Tienes <b>${misPuntos}</b> puntos y puedes apostar hasta <b>${max}</b>. Si aciertas la última pregunta los ganas; si fallas, los pierdes.</p>
        <div class="fi-ap-num" id="fi-ap-num">0</div>
        <input type="range" class="fi-ap-rango" id="fi-ap" min="0" max="${max}" step="10" value="${q.mia ?? Math.round(max / 2 / 10) * 10}" />
        <div class="fi-ap-rapidas"><button type="button" data-v="0">Nada</button><button type="button" data-v="${Math.round(max / 2 / 10) * 10}">La mitad</button><button type="button" data-v="${max}">¡Todo!</button></div>
        <button type="button" class="fi-btn grande" id="fi-ap-ok">Apostar</button>
        <div class="fi-enviada" id="fi-ap-hecha" hidden><span class="fi-check">✓</span><div class="fi-crece"><small>Tu apuesta</small><p id="fi-ap-mia"></p></div><button type="button" class="fi-btn fantasma" id="fi-ap-cambiar">Cambiar</button></div>
        <div class="fi-estado-fila" id="fi-ap-hechos"></div>
      </section>`);
      const r = $('fi-ap'), num = $('fi-ap-num');
      let editando = q.mia == null;
      const pinta = () => { num.textContent = r.value; num.classList.toggle('todo', +r.value === max && max > 0); };
      r.addEventListener('input', () => { pinta(); if (+r.value % 50 === 0) S.tic(); });
      el.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { r.value = b.dataset.v; pinta(); S.pop(); }));
      $('fi-ap-ok').addEventListener('click', () => { editando = false; S.ding(); enviar({ tipo: 'apuesta-final', valor: +r.value }); E.disney.mia = +r.value; actualizar(); });
      $('fi-ap-cambiar').addEventListener('click', () => { editando = true; actualizar(); });
      pinta();
      function actualizar() {
        const qq = E.disney, hecha = qq.mia != null && !editando;
        ['fi-ap-num', 'fi-ap', 'fi-ap-ok'].forEach(id => { $(id).hidden = hecha; });
        el.querySelector('.fi-ap-rapidas').hidden = hecha;
        $('fi-ap-hecha').hidden = !hecha;
        if (qq.mia != null) $('fi-ap-mia').textContent = `${qq.mia} puntos ${qq.mia === max && max > 0 ? '¡a todo o nada! 😱' : ''}`;
        $('fi-ap-hechos').innerHTML = E.jugadores.filter(j => j.conectado).map(j => `<span class="fi-hecho ${qq.apostados.includes(j.id) ? 'si' : ''}">${ava(j.id)}<i>✓</i></span>`).join('');
      }
      return { actualizar };
    },

    'final-sol'() {
      const q = E.disney, res = [...q.resultado].sort((a, b) => b.puntos - a.puntos);
      const el = monta(`<section class="fi-disney sol">
        <p class="fi-etiqueta">Gran final · solución</p>
        <div class="fi-tarjeta fi-pregunta peq">${esc(q.pregunta)}</div>
        <div class="fi-op buena ver"><span>✓</span>${esc(q.opciones[q.correcta])}</div>
        <ul class="fi-final-res">${res.map((x, k) => `<li class="${x.bien ? 'bien' : 'mal'}" style="animation-delay:${0.8 + k * 0.35}s">${ava(x.id)}<b>${esc(nombre(x.id))}</b>
          <small>${x.op == null ? 'sin responder' : x.bien ? '¡acertó!' : 'falló'} · apostó ${x.apuesta}</small><span>${x.delta > 0 ? '+' : ''}${x.delta}</span></li>`).join('')}</ul>
      </section>`);
      const yo = q.resultado.find(x => x.id === YO);
      S.platillo();
      setTimeout(() => { if (yo?.bien) { S.fanfarria(); vibra([20, 40, 20]); } else if (yo) S.mec(); }, 700);
    },

    // ----- Podio final -----
    podio() {
      const p = E.podio, rk = p.ranking;
      const pos = id => 1 + rk.filter(x => x.puntos > (rk.find(y => y.id === id)?.puntos ?? 0)).length;
      const top = rk.slice(0, 3);
      const huecos = [top[1], top[0], top[2]];   // plata, oro, bronce
      const el = monta(`<section class="fi-podio">
        <div class="fi-presenta"><img class="fi-presentadora" src="${BRISKA}" alt="" /><p class="fi-bocadillo" id="fi-pd-boca">Y quien gana la Gran Fiesta de Briska es…</p></div>
        <div class="fi-pedestales">${huecos.map((x, k) => x ? `<div class="fi-pedestal p${pos(x.id)}" data-id="${x.id}" data-orden="${[2, 1, 3][k]}">
            ${pos(x.id) === 1 ? '<span class="fi-corona">👑</span>' : ''}${ava(x.id, 'grande')}<b>${esc(nombre(x.id))}</b><small>${x.puntos} pts</small>
            <div class="fi-peana"><span>${pos(x.id)}</span></div></div>` : '<div class="fi-pedestal nada"></div>').join('')}</div>
        <div class="fi-final" id="fi-final" hidden>
          ${p.premios.length ? `<h3 class="fi-sub">Premios de la noche</h3><div class="fi-premios">${p.premios.map(x => `<div class="fi-premio"><span class="fi-premio-e">${x.emoji}</span><div><b>${esc(x.titulo)}</b><small>${esc(x.texto)}</small></div>${ava(x.id)}</div>`).join('')}</div>` : ''}
          ${rk.length > 3 ? `<ol class="fi-resto">${rk.slice(3).map(x => `<li><span class="fi-pos">${pos(x.id)}</span>${ava(x.id)}<b>${esc(nombre(x.id))}</b><span>${x.puntos} pts</span></li>`).join('')}</ol>` : ''}
          <div class="fi-botones">${esAnfitrion() ? '<button type="button" class="fi-btn grande" id="fi-otra">🎉 Otra fiesta</button>' : `<p class="fi-suave">Si queréis otra, ${esc(nombreDe(E.anfitrion))} 👑 puede empezarla.</p>`}<a class="fi-btn fantasma" href="/Juegos">Volver a Juegos</a></div>
        </div>
      </section>`);
      $('fi-otra')?.addEventListener('click', () => enviar({ tipo: 'otra' }));
      const desde = E.etapa.desde, hechos = new Set();
      const g = p.ganadores, gano = g.includes(YO);
      const momentos = [
        [0, vivo => { if (vivo) S.redoble(2.4); }],
        [2600, vivo => { muestra(3); if (vivo) S.pop(); }],
        [3700, vivo => { muestra(2); if (vivo) S.pop(); }],
        [4900, vivo => {
          muestra(1);
          $('fi-pd-boca').innerHTML = !g.length ? '¡Qué empate más raro! Nadie ha sumado puntos… ¿otra? 😅'
            : g.length > 1 ? `¡Empate en lo más alto! Ganan ${g.map(id => `<b>${esc(nombreDe(id))}</b>`).join(' y ')} 🏆`
            : gano ? '¡Has ganado la Gran Fiesta de Briska! 🏆' : `¡<b>${esc(nombreDe(g[0]))}</b>! ¡Un aplauso! 🏆`;
          if (vivo) { S.platillo(); S.fanfarria(); confeti(gano ? 140 : 80); if (gano) vibra([30, 60, 30, 60, 80]); }
        }],
        [6600, () => { $('fi-final').hidden = false; if (dadoPendiente) { window.dadoBriska?.(dadoPendiente); dadoPendiente = null; } }],
      ];
      function muestra(n) { el.querySelectorAll(`.fi-pedestal[data-orden="${n}"]`).forEach(x => x.classList.add('ver')); }
      return {
        frame(t) {
          const e = t - desde;
          momentos.forEach(([ms, fn], i) => { if (e >= ms && !hechos.has(i)) { hechos.add(i); fn(e - ms < 1500); } });
        },
      };
    },
  };

  // ---------- Reacciones ----------
  $('fi-reacciones').addEventListener('click', e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    audio(); enviar({ tipo: 'reaccion', e: b.dataset.e });
    b.classList.remove('pulsa'); void b.offsetWidth; b.classList.add('pulsa');
  });
  function reaccion(m) {
    const j = jug(m.de);
    const s = document.createElement('span'); s.className = 'fi-flota';
    s.innerHTML = `${esc(m.e)}<small style="--c:${j?.color || '#888'}">${esc(inicial(j?.nombre))}</small>`;
    s.style.left = (8 + Math.random() * 78) + 'vw';
    s.style.setProperty('--deriva', (Math.random() * 60 - 30) + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 2600);
    if (m.de !== YO) S.pop();
  }

  // ---------- Avisos ----------
  const avisoEl = $('fi-aviso');
  function avisar(html, ms = 3500) {
    avisoEl.innerHTML = html; avisoEl.hidden = false;
    clearTimeout(avisar.t); avisar.t = setTimeout(() => { avisoEl.hidden = true; }, ms);
  }

  // ---------- Salir ----------
  $('fi-volver').addEventListener('click', e => {
    if (E?.fase === 'gala' && !(E.etapa.tipo === 'podio') && !confirm('¿Salir de la fiesta? Te guardamos los puntos por si vuelves.')) { e.preventDefault(); return; }
    fetch('/Juegos/Fiesta?handler=Irse', { method: 'POST', headers: { 'RequestVerificationToken': token }, keepalive: true }).catch(() => { });
  });

  // ---------- Bucle de animación ----------
  function bucle() {
    requestAnimationFrame(bucle);
    if (!E) return;
    pintaReloj();
    vista.frame?.(ahora());
  }
  requestAnimationFrame(bucle);

  // ---------- Conexión ----------
  let dadoPendiente = null, fallos = 0;
  function recibir(m) {
    if (m.tipo === 'estado') {
      const d = m.ahora - Date.now();
      // la muestra con menos retraso es la buena; si el reloj del móvil salta, se empieza de nuevo
      desfase = desfase == null || d > desfase || Math.abs(d - desfase) > 3000 ? d : desfase;
      E = m; fallos = 0; render(); return;
    }
    if (m.tipo === 'reaccion') { reaccion(m); return; }
    if (m.tipo === 'progreso') { if (E?.duelo?.marcas) E.duelo.marcas[m.id] = { v: m.valor, fin: false }; vista.progreso?.(m.id, m.valor); return; }
    if (m.tipo === 'aviso') { avisar(`<p>${esc(m.texto)}</p>`); return; }
    if (m.tipo === 'dado') { dadoPendiente = m.dado; if (E?.etapa.tipo === 'podio' && !$('fi-final')?.hidden) { window.dadoBriska?.(m.dado); dadoPendiente = null; } return; }
  }
  const fuente = new EventSource('/Juegos/Fiesta?handler=Canal');
  fuente.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  fuente.onerror = () => {
    fallos++;
    if (!E && fallos >= 3) escena.innerHTML = `<section class="fi-panel fi-centro"><img class="fi-presentadora" src="${BRISKA}" alt="" /><p class="fi-titulo">No consigo entrar en la fiesta</p><p class="fi-suave">Puede que esté completa (${8} como máximo) o que falle la conexión. Lo sigo intentando… 📡</p></section>`;
    else if (E) avisar('<p>Reconectando… 📡</p>', 2500);
  };
})();
