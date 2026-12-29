// «La ceremonia del café»: la pantalla (las reglas, en cafe-motor.js), los dibujos, el sonido, los carteles y el aviso al
// servidor de cada día superado. Queda `window.Cafe`.
(function () {
  const raiz = document.getElementById('cf'); if (!raiz) return;
  const M = window.CafeMotor, R = M.R;
  const ROTULOS = ['abol', 'tona', 'tercera'];   // la tercera taza no se nombra en el juego (Arq): su nombre solo va en las reglas
  const $ = id => document.getElementById(id);
  const pantalla = $('cf-pantalla'), marco = $('cf-marco'), sala = $('cf-sala'), cartel = $('cf-cartel'), fila = $('cf-invitados'), briska = $('cf-briska');
  const D = JSON.parse($('cf-datos').textContent), DIAS = D.dias, hechos = D.hechos || {};
  const PRUEBA = +raiz.dataset.prueba || 4, PENDIENTE = 'cf-pendiente' + (raiz.dataset.u || '');
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'cf-guia', [['sarten', 'Toca la sartén para tostar.'], ['dorado', 'Cuando se dore, tócala otra vez.'], ['mortero', 'Muele: toca el mortero varias veces.'], ['jebena', 'Toca el mortero y va a la jebena.'], ['sirve', 'Ya hierve. Toca a quien espera.']], 'etiopia');

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('cf-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = {
    tuesta: () => nota(220, .2, 'sawtooth', .04), tostado: () => arpegio([520, 660]), golpe: () => nota(110, .07, 'square', .1), molido: () => arpegio([440, 550]), jebena: () => nota(300, .25, 'sine', .08), agua: () => nota(420, .3, 'sine', .07),
    lista: () => arpegio([660, 880, 990]), rebosa: () => nota(140, .3, 'sawtooth', .07), quemado: () => nota(100, .35, 'sawtooth', .09), tira: () => nota(160, .1, 'square', .06), pone: () => nota(380, .08, 'triangle', .06), estalla: () => arpegio([900, 1300, 1000, 1500]),
    sirve: () => arpegio([784, 1047]), bereka: () => arpegio([523, 659, 784, 1047]), llega: () => nota(590, .1, 'triangle', .05), adios: () => nota(700, .08, 'sine', .05), marcha: () => arpegio([330, 247]), acecha: () => nota(250, .12, 'triangle', .08), zampa: () => arpegio([180, 140, 180]), fus: () => nota(520, .1, 'square', .07), no: () => nota(120, .08, 'square', .05), ganado: () => arpegio([523, 659, 784, 1047, 784, 1047]), perdido: () => arpegio([330, 262, 196]),
  };

  // ---------- dibujos ----------
  const svg = (s, vb) => `<svg viewBox="${vb || '0 0 60 60'}" aria-hidden="true">${s}</svg>`;
  const ojos = (y, d) => `<circle cx="${30 - d}" cy="${y}" r="2.6" fill="#140c08"/><circle cx="${30 + d}" cy="${y}" r="2.6" fill="#140c08"/>`;
  const boca = (y, humor) => (humor === 'mal' ? `<path d="M24 ${y + 3}q6-6 12 0" fill="none" stroke="#140c08" stroke-width="2"/>` : humor === 'bien' ? `<path d="M23 ${y}q7 8 14 0z" fill="#140c08"/>` : `<path d="M25 ${y}q5 4 10 0" fill="none" stroke="#140c08" stroke-width="2"/>`);
  const BICHOS = {
    gelada: h => `<circle cx="30" cy="30" r="27" fill="#8a5a34"/><ellipse cx="30" cy="31" rx="15" ry="19" fill="#d9a577"/>${ojos(25, 6)}<ellipse cx="30" cy="34" rx="5" ry="3" fill="#6b3f22"/>${boca(40, h)}<path d="M22 52l8 8 8-8z" fill="#d2321e"/>`,
    walia: h => `<path d="M22 20Q4-4 2 24M38 20Q56-4 58 24" fill="none" stroke="#6b4a2a" stroke-width="5" stroke-linecap="round"/><ellipse cx="11" cy="28" rx="8" ry="4" fill="#a5774a"/><ellipse cx="49" cy="28" rx="8" ry="4" fill="#a5774a"/><path d="M15 22q15-10 30 0l-5 30q-10 8-20 0z" fill="#a5774a"/><ellipse cx="30" cy="46" rx="10" ry="8" fill="#e8d2b0"/>${ojos(29, 8)}<circle cx="30" cy="42" r="3" fill="#3a2414"/>${boca(48, h)}`,
    lobo: h => `<path d="M10 4l16 18-18 8zM50 4L34 22l18 8z" fill="#c0622a"/><path d="M8 26q22-20 44 0l-10 24q-12 12-24 0z" fill="#c0622a"/><path d="M16 38q14-8 28 0l-7 14q-7 6-14 0z" fill="#fff1dc"/>${ojos(29, 9)}<ellipse cx="30" cy="41" rx="4.5" ry="3" fill="#140c08"/>${boca(47, h)}`,
    cachorro: h => `<ellipse cx="11" cy="30" rx="8" ry="17" fill="#6b4626" transform="rotate(14 11 30)"/><ellipse cx="49" cy="30" rx="8" ry="17" fill="#6b4626" transform="rotate(-14 49 30)"/><circle cx="30" cy="31" r="21" fill="#e0b070"/>${ojos(27, 8)}<ellipse cx="30" cy="37" rx="5" ry="3.5" fill="#140c08"/>${boca(43, h)}`,
  };
  const BRISKA = svg(`<ellipse cx="10" cy="30" rx="8" ry="18" fill="#161318" transform="rotate(16 10 30)"/><ellipse cx="50" cy="30" rx="8" ry="18" fill="#161318" transform="rotate(-16 50 30)"/><circle cx="30" cy="30" r="21" fill="#26222a"/><circle cx="22" cy="26" r="4.5" fill="#fff"/><circle cx="38" cy="26" r="4.5" fill="#fff"/><circle cx="20" cy="27" r="2.4" fill="#000"/><circle cx="36" cy="27" r="2.4" fill="#000"/><ellipse cx="30" cy="37" rx="5.5" ry="4" fill="#000"/><path d="M25 44q5 12 10 0z" fill="#ff7f9e"/>`);
  const humo = (n, x, col) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 9} 16q-5-6 0-10t0-8" fill="none" stroke="${col}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`).join('');
  const DIBUJO = {
    sarten: (e, q) => svg(`${e === 'quemado' ? humo(3, 18, '#666') : e === 'fuego' && q >= R.tueste ? humo(1, 27, '#c9913a') : ''}<path d="M8 38h36l-5 9H13z" fill="#33292a"/><path d="M42 39l16-6" stroke="#33292a" stroke-width="4" stroke-linecap="round"/>${e === 'vacia' ? '' : [14, 21, 28, 35, 18, 31].map((x, i) => `<ellipse cx="${x}" cy="${36 - (i > 3 ? 5 : 0)}" rx="4" ry="3" fill="${e === 'quemado' ? '#1a1210' : q >= R.tueste ? '#8a4a1c' : q > R.tueste * .6 ? '#b98a3a' : '#8fae4a'}"/>`).join('')}<path d="M16 58q4-10 8-2 3-9 7 1 4-7 7 1z" fill="${e === 'fuego' ? '#ff8a1f' : '#7a6a60'}"/>`),
    mortero: (e) => svg(`<path d="M16 24h28l-5 30H21z" fill="#8a5a34"/><ellipse cx="30" cy="24" rx="14" ry="4.5" fill="#5a3a20"/>${e === 'grano' ? '<circle cx="25" cy="23" r="3" fill="#8a4a1c"/><circle cx="32" cy="24" r="3" fill="#6b3410"/><circle cx="37" cy="22" r="3" fill="#8a4a1c"/>' : e === 'molido' ? '<path d="M19 24q11-10 22 0z" fill="#5a2c0c"/>' : ''}<path d="M42 4L32 22" stroke="#b98a5a" stroke-width="6" stroke-linecap="round"/>`),
    jebena: (e, q, J) => svg(`${e === 'lista' ? humo(2, 20, '#fff') : ''}<path d="M24 22V12h8v10q14 6 14 18 0 14-18 14T10 40q0-12 14-18z" fill="#3a241c"/><path d="M32 16l14-6-9 14" fill="#3a241c"/><path d="M10 34q-9 4 0 14" fill="none" stroke="#3a241c" stroke-width="5"/><rect x="21" y="8" width="14" height="5" rx="2" fill="#d9a441"/><path d="M14 40h28" stroke="#d9a441" stroke-width="3"/><path d="M16 60q4-9 8-2 4-8 8 0 4-8 8 2z" fill="${e === 'fuego' ? '#ff8a1f' : '#7a6a60'}"/>${e === 'lista' ? Array.from({ length: J.tazas }, (_, i) => `<circle cx="${52}" cy="${20 + i * 13}" r="5.5" fill="#fff" stroke="#6b3410" stroke-width="2"/>`).join('') : ''}`),
    palomitas: (e, q, P) => svg(`<path d="M8 32h44q-4 22-22 22T8 32z" fill="#a5521c"/><path d="M11 39h38" stroke="#f3e0bd" stroke-width="3"/>${(e === 'lista' ? [[16, 30], [26, 26], [37, 29], [45, 31], [31, 33], [20, 22], [39, 20], [30, 16]].slice(0, 2 + P.n * 2) : e === 'fuego' ? [[18, 30 - (q * 40) % 18], [30, 30 - (q * 57 + 7) % 22], [42, 30 - (q * 49 + 3) % 16]] : []).map(([x, y]) => `<g fill="#fff6d0" stroke="#c9a24a"><circle cx="${x}" cy="${y}" r="5"/><circle cx="${x + 4}" cy="${y - 3}" r="3.5"/></g>`).join('')}`),
  };

  // ---------- estado ----------
  let st = null, dia = 0, fase = 'fuera', raf = 0, antes = 0, pausado = false, dibujado = {}, tDice = 0;
  briska.innerHTML = BRISKA;
  const puesto = id => sala.querySelector(`.cf-puesto[data-id="${id}"]`);
  const pon = (el, clave, html) => { if (dibujado[clave] !== html) { dibujado[clave] = html; el.innerHTML = html; } };
  const barra = (el, f, tono) => { const b = el.querySelector('.cf-barra'); b.style.visibility = f == null ? 'hidden' : 'visible'; b.className = 'cf-barra ' + (tono || ''); b.firstElementChild.style.width = Math.max(0, Math.min(1, f || 0)) * 100 + '%'; };
  function dice(t) { $('cf-dice').textContent = t; tDice = 2; }
  function flota(el, txt) { const a = sala.getBoundingClientRect(), r = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'cf-flota'; f.textContent = txt; f.style.left = Math.max(56, Math.min(a.width - 56, r.left - a.left + r.width / 2)) + 'px'; f.style.top = Math.max(2, r.top - a.top + 4) + 'px'; sala.appendChild(f); setTimeout(() => f.remove(), 900); }
  const PALABRA = { sarten: { vacia: () => 'Tostar', fuego: s => (s.t >= R.tueste ? '¡Dorado!' : 'Verde…'), quemado: () => 'Quemado' }, mortero: { vacio: () => '', grano: m => `${m.n}/${R.golpes} golpes`, molido: () => 'A la jebena' },
    jebena: { vacia: () => 'Vacía', fuego: j => ROTULOS[j.ronda] + '…', lista: j => `${ROTULOS[j.ronda]} ×${j.tazas}`, posos: () => 'Echar agua' }, palomitas: { vacia: () => 'Hacer', fuego: () => '¡Pop! ¡Pop!', lista: p => `×${p.n}` } };
  /** El siguiente toque que tendría sentido (para señalarlo mientras se aprende). */
  function sugiere() {
    const { sarten: S, mortero: Mo, jebena: J } = st;
    if (J.e === 'lista') { const i = st.sitios.findIndex(g => g && g.e === 'cafe'); return i < 0 ? null : 'g' + i; }
    if (J.e === 'posos') return 'jebena';
    if (J.e === 'fuego') return null;
    if (Mo.e !== 'vacio') return 'mortero';
    return S.e === 'vacia' || S.e === 'quemado' || S.t >= R.tueste ? 'sarten' : null;
  }
  function pinta() {
    const S = st.sarten, Mo = st.mortero, J = st.jebena, P = st.palomitas;
    for (const [id, o] of [['sarten', S], ['mortero', Mo], ['jebena', J], ['palomitas', P]]) {
      const el = puesto(id), q = o.t ? Math.floor(o.t * 5) / 5 : 0;
      pon(el.querySelector('.cf-dibujo'), id, DIBUJO[id](o.e, id === 'sarten' ? (S.t >= R.tueste ? R.tueste : S.t > R.tueste * .6 ? R.tueste * .7 : 0) : q, o));
      el.querySelector('small').textContent = PALABRA[id][o.e](o);
    }
    barra(puesto('sarten'), S.e === 'fuego' ? S.t / R.pasado : null, S.t >= R.tueste ? (S.t > R.pasado - 1.2 ? 'mal' : '') : 'ojo');
    barra(puesto('mortero'), Mo.e === 'grano' ? Mo.n / R.golpes : null);
    barra(puesto('jebena'), J.e === 'fuego' ? J.t / R.hierve[J.ronda] : J.e === 'lista' ? 1 - J.t / R.rebosa : null, J.e === 'fuego' ? 'ojo' : J.t > R.rebosa - 2 ? 'mal' : '');
    barra(puesto('palomitas'), P.e === 'fuego' ? P.t / R.estalla : null, 'ojo');
    puesto('palomitas').classList.toggle('apagado', !st.dia.palomitas);
    const s = guia.activa ? sugiere() : null;
    for (const el of sala.querySelectorAll('[data-id]')) el.classList.toggle('toca', el.dataset.id === s);
    st.sitios.forEach((g, i) => {
      const el = fila.children[i];
      el.classList.toggle('libre', !g);
      if (!g) { pon(el.firstElementChild, 'g' + i, svg('')); el.querySelector('.cf-pide').hidden = true; barra(el, null); return; }
      const humor = g.e === 'bebe' ? 'bien' : g.pac < g.max * .3 ? 'mal' : '';
      pon(el.firstElementChild, 'g' + i, svg(BICHOS[g.quien](humor)));
      const p = el.querySelector('.cf-pide'); p.hidden = false;
      p.textContent = g.e === 'palomitas' ? '🍿 palomitas' : g.e === 'bebe' ? 'mmm… ' + ROTULOS[g.ronda - 1] : `☕ ${g.ronda + 1} de ${g.rondas}`;
      barra(el, g.e === 'bebe' ? null : g.pac / g.max, g.pac < g.max * .3 ? 'mal' : g.pac < g.max * .6 ? 'ojo' : '');
    });
    briska.hidden = st.briska.e !== 'acecha';
    $('cf-puntos').textContent = st.puntos; $('cf-quedan').textContent = st.cola.length - st.servidos - st.marchados;
  }
  const elemento = id => (id === 'briska' ? briska : id[0] === 'g' && id.length === 2 ? fila.children[+id[1]] : puesto(id));
  const PASOS = { tuesta: 'sarten', tostado: 'dorado', molido: 'mortero', jebena: 'jebena', sirve: 'sirve' };
  function eventos() {
    for (const e of st.ev.splice(0)) {
      SON[e.k]?.();
      const el = e.en && elemento(e.en);
      if (PASOS[e.k]) guia.paso(PASOS[e.k]);
      if (e.k === 'sirve') { flota(el, `+${e.v}`); navigator.vibrate?.(20); }
      else if (e.k === 'bereka') { flota(el, '¡Tercera ronda! +40'); K.confeti(marco, 25, ['#ffd23f', '#1f7a4a', '#d2321e']); navigator.vibrate?.([30, 40, 30]); }
      else if (e.k === 'golpe') { el.classList.add('golpe'); setTimeout(() => el.classList.remove('golpe'), 80); navigator.vibrate?.(12); }
      else if (e.k === 'quemado') dice('Huele a chamusquina.');
      else if (e.k === 'rebosa') { flota(el, '¡Se sale!'); }
      else if (e.k === 'marcha') { flota(el, 'Se va…'); dice(K.uno(['Se ha ido sin café. Eso aquí es muy serio.', 'Alguien se marcha murmurando.'])); }
      else if (e.k === 'acecha') dice('¡Briska va a por las palomitas! Tócala.');
      else if (e.k === 'zampa') { navigator.vibrate?.(80); K.globo(marco, 'etiopia', K.uno(['Yo no he sido. El cuenco ya venía vacío.', 'Control de calidad. Estaban buenas todas.', 'Se iban a enfriar.']), 2000, 'feliz'); }
      else if (e.k === 'fus') flota(el, '¡Fus! +5');
      else if (e.k === 'fin') { fase = 'cartel'; setTimeout(acaba, 700); }
    }
  }
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(.1, (ahora - antes) / 1000 || 0); antes = ahora;
    if (!st || pausado || fase !== 'juego') return;
    st.enseñando = guia.activa;
    M.paso(st, dt); eventos(); pinta();
    if (tDice > 0 && (tDice -= dt) <= 0) $('cf-dice').textContent = '';
  }
  function toca(id) {
    if (fase !== 'juego' || pausado) return false;
    const no = M.toca(st, id);
    if (no) { dice(no); SON.no(); return false; }
    eventos(); pinta(); return true;
  }
  sala.addEventListener('pointerdown', e => { const b = e.target.closest('[data-id]'); if (!b) return; e.preventDefault(); audio(); toca(b.dataset.id); });
  sala.addEventListener('keydown', e => { const b = e.target.closest('[data-id]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toca(b.dataset.id); } });
  sala.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- días, carteles y servidor ----------
  const total = () => Object.values(hechos).reduce((a, b) => a + b, 0);
  function lista() {
    $('cf-niveles').innerHTML = DIAS.map((d, k) => `<li><button type="button" class="${k in hechos ? 'hecho' : ''}" data-n="${k}"${k && !(k - 1 in hechos) ? ' disabled' : ''}>${k + 1}<small>${d.nombre}</small><i>${k in hechos ? '✓ ' + hechos[k] : '&nbsp;'}</i></button></li>`).join('');
    $('cf-total').textContent = total(); $('cf-hechos').textContent = Object.keys(hechos).length + '/' + DIAS.length;
  }
  $('cf-niveles').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b || b.disabled) return; audio(); abre(+b.dataset.n); });
  function monta(k) {
    dia = k; st = M.crear(DIAS[k], k + 1); fase = 'juego'; pausado = false; dibujado = {}; tDice = 0; cartel.hidden = true; $('cf-pausa').classList.remove('puesta');
    fila.innerHTML = Array.from({ length: R.sitios }, (_, i) => `<button type="button" class="cf-invitado libre" data-id="g${i}" aria-label="Invitado ${i + 1}"><span style="display:contents"></span><span class="cf-pide" hidden></span><i class="cf-barra"><u></u></i></button>`).join('');
    sala.querySelectorAll('.cf-flota').forEach(f => f.remove()); $('cf-dice').textContent = ''; $('cf-meta').textContent = 'meta ' + DIAS[k].meta;
    $('cf-cual').textContent = `Día ${k + 1} · ${DIAS[k].nombre}`; K.callaGlobo(marco); guia.quita(); if (k === 0) guia.empieza(); else K.globo(marco, 'etiopia', ['Hoy piden palomitas. Qué casualidad.', 'Yo vigilo las palomitas. De muy cerca.', 'Hoy hay tercera ronda. Echa agua.', 'Vienen los vecinos. Todos a la vez, claro.', 'Hoy hay mercado y sed.', 'Fiesta. Que no falte café.', 'Ha venido el barrio entero. Respira.'][k - 1], 2600);
    pinta();
  }
  function abre(k) { pantalla.hidden = false; document.documentElement.classList.add('cf-jugando'); monta(k); cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(cuadro); }
  function sal() { cancelAnimationFrame(raf); fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('cf-jugando'); lista(); }
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Cafe?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
        if (r.ok && !r.redirected) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      if (k < veces - 1) await new Promise(ok => setTimeout(ok, 900 * (k + 1)));
    }
    return null;
  }
  // lo que no llegó se manda por orden (cada nivel necesita el anterior)
  const pendientes = () => { try { return JSON.parse(localStorage.getItem(PENDIENTE)) || []; } catch { return []; } };
  const guarda = l => { try { localStorage.setItem(PENDIENTE, JSON.stringify(l)); } catch { } };
  async function vacia(veces) {
    let ultimo = null;
    for (const p of pendientes()) {
      const r = await manda1(p, veces); if (!r) return null;
      guarda(pendientes().filter(q => JSON.stringify(q) !== JSON.stringify(p))); ultimo = r;
    }
    return ultimo;
  }
  async function acaba() {
    guia.quita(); K.callaGlobo(marco);
    const k = dia, d = DIAS[k], gana = st.puntos >= d.meta, pts = st.puntos, seg = Math.round(st.t), antesHechos = Object.keys(hechos).length, ultimo = k === DIAS.length - 1;
    const frase = K.uno(gana ? (st.marchados === 0 ? ['Nadie se ha ido sin su café. Briska pide la cuarta ronda.', 'Una ceremonia redonda. Huele a café hasta en la calle.'] : ['Se ha celebrado. Con algún hueco en la alfombra.']) : ['El café se ha enfriado y las visitas también.', 'Briska dice que las palomitas, al menos, estaban muy bien.']);
    const cab = `<p class="cf-sobre">Día ${k + 1} · ${d.nombre}</p><h2>${pts} puntos</h2>${K.escena('etiopia', gana ? 'feliz' : 'mareo', frase)}<p><b>${st.servidos}</b> atendidos · ${st.marchados} se han ido${gana ? '' : `. Hacen falta <b>${d.meta}</b> puntos.`}</p>`;
    const pie = (gana && !ultimo ? '<button type="button" class="cf-boton" data-va="sigue">Siguiente día</button>' : '') + `<button type="button" class="${gana ? 'cf-otro' : 'cf-boton'}" data-va="repite">${gana ? 'Repetirlo' : 'Otra vez'}</button><button type="button" class="cf-otro" data-va="sal">Los días</button>`;
    muestra(cab + pie); SON[gana ? 'ganado' : 'perdido']();
    if (!gana) return;
    hechos[k] = Math.max(hechos[k] || 0, pts);
    K.confeti(marco, 50, ['#ffd23f', '#1f7a4a', '#d2321e', '#fff']);
    guarda([...pendientes(), { dia: k, puntos: pts, segundos: seg }]);
    const r = await vacia(3);
    if (fase !== 'cartel' || dia !== k) return;
    const extra = !r ? 'Sin conexión: se apuntará la próxima vez que abras el juego.' : r.rechazada ? 'Este no se ha podido apuntar.'
      : [r.record ? `<b>¡Récord!</b> ${r.total} puntos en total.` : `${r.total} puntos en total.`, antesHechos < PRUEBA && r.superada ? 'Reto del café, <b>superado</b>.' : ''].join(' ');
    const premio = (r?.briskas || []).map(b => `<p class="cf-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}<br>Prueba de la maestra, <b>superada</b>.</p>`).join('');
    muestra(cab + premio + `<p>${extra}</p>` + pie);
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'sigue') monta(dia + 1); else if (va === 'repite') monta(dia); else if (va === 'vuelve') pausa(false); else sal();
  });
  function pausa(v) {
    if (fase !== 'juego') return;
    pausado = v; $('cf-pausa').classList.toggle('puesta', v);
    if (v) muestra('<p class="cf-sobre">En pausa</p><h2>El café espera</h2><button type="button" class="cf-boton" data-va="vuelve">Seguir</button><button type="button" class="cf-otro" data-va="repite">Empezar el día</button><button type="button" class="cf-otro" data-va="sal">Los días</button>');
    else cartel.hidden = true;
  }
  $('cf-salir').addEventListener('click', sal);
  $('cf-pausa').addEventListener('click', () => pausa(!pausado));
  const bMudo = $('cf-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('cf-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });

  window.Cafe = {
    empezar: n => abre(Math.max(0, Math.min(DIAS.length - 1, n | 0))),
    puntos: () => total(),
    partida: () => st,
    toca,
    estado: () => (st ? { fase, dia, t: st.t, puntos: st.puntos, servidos: st.servidos, marchados: st.marchados } : null),
  };
  lista();
  if (pendientes().length) vacia(1);
})();
