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
    const en = E.fase === 'gala' && ['presenta', 'escribir', 'emparejar', 'desvelar', 'marcador'].includes(E.etapa.tipo);
    hud.hidden = !en; marca.hidden = en;
    if (!en) { hudClave = ''; return; }
    const reloj = ['escribir', 'emparejar'].includes(E.etapa.tipo) && E.etapa.hasta > 0;
    const saltar = esAnfitrion() && ['escribir', 'emparejar'].includes(E.etapa.tipo);
    const clave = [E.etapa.n, reloj, saltar, puntosDe(YO)].join('|');
    if (clave === hudClave) return;
    hudClave = clave;
    hud.innerHTML = `<span class="fi-pill">Pregunta ${E.etapa.ronda}<small>/${E.etapa.rondas}</small></span>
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
    $('fi-reloj').classList.toggle('urge', s <= 10);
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
      $('fi-reacciones').hidden = !['titulo', 'desvelar', 'marcador', 'podio'].includes(tipo);
    }
    vista.actualizar?.();
    pintaHud();
  }

  function monta(html) { const el = nodo(html); escena.appendChild(el); return el; }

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
          <li><b>¿Quién ha dicho qué?</b> Sale una pregunta y cada uno escribe su respuesta, en secreto.</li>
          <li>Luego se ven todas mezcladas: adivina <b>quién ha escrito cada una</b>.</li>
          <li>+100 por cada acierto. Y si te despistan, el autor se lleva +50 por cada uno que no le pilló: ¡sé imprevisible! 🎭</li>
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
                  <button type="button" data-d="expres"><b>⚡ Exprés</b><small>3 preguntas · 8 min</small></button>
                  <button type="button" data-d="normal"><b>🎉 Normal</b><small>5 preguntas · 15 min</small></button></div>
                <button type="button" class="fi-btn grande" id="fi-empezar"></button>`;
              mando.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { S.pop(); enviar({ tipo: 'duracion', valor: b.dataset.d }); }));
              $('fi-empezar').addEventListener('click', () => { audio(); enviar({ tipo: 'empezar' }); });
            }
            mando.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.d === E.duracion)));
            const b = $('fi-empezar');
            b.disabled = faltan > 0;
            b.textContent = faltan > 0 ? `Faltan ${faltan} para empezar` : '¡Que empiece la fiesta! 🎉';
          } else {
            mando.innerHTML = `<p class="fi-suave">Fiesta ${E.duracion === 'expres' ? '<b>exprés</b> (3 preguntas)' : '<b>normal</b> (5 preguntas)'}. ${anf ? `Manda ${esc(anf.nombre)} 👑` : ''}</p>`;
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
