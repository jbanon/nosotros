// Los mil besitos: las mañanas en que Javi le da mil besitos a Raquel antes de levantarse. Los besos los da él; ella toca y los recibe.
// Datos en #be-datos (frases incluidas). Manda al servidor por dónde va; no se puede perder.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('be-datos').textContent), META = D.meta;
  const be = $('be'), svg = $('be-svg'), marcas = $('be-marcas'), rescate = $('be-rescate');
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const azar = a => a[Math.floor(Math.random() * a.length)];

  // Ajustes: con toques variados o con el dedo puesto, unos tres minutos
  const AJ = {
    toque: { nuevo: 3, otro: 2, mismo: 1 },   // por sitio: no está entre los dos últimos, no es el último, repetido
    espera: 350, cada: 180, tanda: 900,       // ráfaga: cuándo empieza, cada cuánto suena un beso y cada cuánto suma
    rafaga: { nuevo: 10, mismo: 5 }, mordisco: 50,
  };

  // ---------- Dónde cae el beso (en las medidas del dibujo) ----------
  const ZONAS = [   // de arriba abajo: gana la primera
    ['despertador', 336, 246, 42, 42, () => ev?.id === 'despertador'], ['briska', 320, 712, 78, 66, () => ev?.id === 'briska'], ['nino', 50, 690, 64, 72, () => ev?.id === 'nino'],
    ['chichita', 194, 668, 84, 48, () => ev?.id === 'chichita'],
    ['nariz', 213, 364, 17, 20], ['labios', 209, 402, 32, 17], ['ojos', 174, 344, 24, 15], ['ojos', 256, 350, 24, 15], ['moflete', 163, 376, 30, 28], ['moflete', 259, 383, 30, 28], ['frente', 215, 296, 56, 34],
    ['cuello', 210, 462, 38, 32], ['mano', 262, 590, 50, 34], ['hombro', 122, 522, 62, 36], ['hombro', 312, 520, 60, 42], ['pelo', 210, 360, 138, 144],
  ];
  const zonaDe = (x, y) => (ZONAS.find(([, cx, cy, rx, ry, si]) => (!si || si()) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) || ['aire'])[0];
  const REACCION = {
    frente: ['sonrie', ['Mmm…', 'Cinco minutitos…', 'Ahí me quedo']], ojos: ['sonrie', ['Que no veo nada', 'Sigo dormida, ¿eh?']],
    nariz: ['nariz', ['¡La nariz no, que estornudo!', 'Brrr… cosquillas', '¡Achís! Casi']], moflete: ['sonrie', ['Ese ha sonado', 'Ahora el otro, que se pone celoso', 'Jijiji']],
    labios: ['sonrie', ['Mmm… otro', 'Ese cuenta doble']], cuello: ['risa', ['¡Cosquillas, cosquillas!', '¡Ahí no! Bueno… ahí sí', '¡Jajaja, para! No pares']],
    hombro: ['sonrie', ['Ahí, ahí…', 'Mmm… qué calentito']], mano: ['sonrie', ['Qué caballero', 'La otra está debajo del edredón']], pelo: ['sonrie', ['Cuidado, que hay nudos', 'Estoy fatal de pelos']],
    aire: ['dormida', ['Ese se lo queda la almohada', 'Uno al aire. También vale']],
  };

  // ---------- Sonido (respeta el silencio general) ----------
  let ac, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('be-mudo').textContent = mudo ? '🔇' : '🔊'; $('be-mudo').setAttribute('aria-label', mudo ? 'Activar sonido' : 'Quitar sonido'); };
  const audio = () => { if (mudo) return null; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  function nota(f, d, o = {}) {
    const c = audio(); if (!c) return;
    const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + (o.en || 0);
    s.type = o.tipo || 'sine'; s.frequency.setValueAtTime(f, t); if (o.a) s.frequency.exponentialRampToValueAtTime(o.a, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.vol || .12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(g).connect(c.destination); s.start(t); s.stop(t + d + .02);
  }
  function ruido(d, f, vol, en = 0) {
    const c = audio(); if (!c) return;
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 1.6; g.gain.value = vol; s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + en);
  }
  const TONO = { frente: 520, ojos: 620, nariz: 880, moflete: 560, labios: 470, cuello: 700, hombro: 420, mano: 480, pelo: 380, aire: 320, despertador: 760, briska: 300, nino: 660, chichita: 360 };
  const SON = {   // «mmm-uac»: los labios se juntan (sube) y se despegan (chasquido)
    muac: z => { const f = TONO[z] * (.94 + Math.random() * .12); nota(f * .6, .07, { a: f * 1.15, vol: .07 }); nota(f * 1.9, .05, { a: f * 1.1, vol: .06, en: .065 }); ruido(.045, 2100 + f, .22, .065); },
    nam: () => { [0, .13].forEach(t => { ruido(.09, 700, .4, t); nota(190, .1, { a: 110, vol: .16, tipo: 'triangle', en: t }); }); },
    risa: () => [0, .13, .25, .36, .47, .6].forEach((t, i) => nota(640 - i * 28, .1, { a: 820 - i * 34, vol: .07, tipo: 'triangle', en: t })),
    alarma: () => [0, .12, .24, .36].forEach((t, i) => nota(i % 2 ? 1180 : 1480, .1, { vol: .04, tipo: 'square', en: t })),
    calla: () => nota(900, .3, { a: 200, vol: .06, tipo: 'triangle' }),
    guau: () => { nota(260, .12, { a: 150, vol: .14, tipo: 'sawtooth' }); ruido(.1, 500, .2); },
    frase: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, .6, { en: i * .09, vol: .06 })),
    manana: () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => nota(f, .8, { en: i * .19, vol: .08 })); [2, 2.15, 2.5, 2.62, 3.2, 3.32].forEach(t => nota(2600, .09, { a: 3300, vol: .025, en: t })); },
  };

  // ---------- Estado ----------
  let n = Math.min(D.n, META - 1), vez = D.vez, guardado = n, total = D.total, abierto = false, fin = false;
  let ultimas = [], cara = 'dormida', caraHasta = 0, diceHasta = 0, libreDesde = 0, ultimoBeso = 0, ev = null, colas = [];
  const pon = c => { if (cara !== c) { cara = c; be.dataset.cara = c; } };
  function poner(c, ms) { pon(c); caraHasta = Date.now() + ms; }
  function decir(t, ms = 2300, sitio = '') { const d = $('be-dice'); d.hidden = true; void d.offsetWidth; d.className = 'be-bocadillo ' + sitio; d.textContent = t; d.hidden = false; diceHasta = Date.now() + ms; }

  // La luz va con la cuenta: noche, primera claridad, amanecer
  const CIELO = [[0, [15, 22, 56], [44, 52, 112]], [.4, [58, 62, 128], [190, 112, 140]], [.7, [120, 150, 210], [255, 178, 130]], [1, [110, 193, 238], [255, 227, 176]]];
  function luz() {
    const p = n / META; let i = 0; while (i < CIELO.length - 2 && p > CIELO[i + 1][0]) i++;
    const [a, A1, A2] = CIELO[i], [b, B1, B2] = CIELO[i + 1], k = (p - a) / (b - a), mez = (u, v) => `rgb(${u.map((x, j) => Math.round(x + (v[j] - x) * k))})`;
    be.style.setProperty('--luz', p.toFixed(3)); be.style.setProperty('--c1', mez(A1, B1)); be.style.setProperty('--c2', mez(A2, B2));
    $('be-hora').textContent = '7:' + String(Math.floor(p * 15)).padStart(2, '0');
  }
  const miles = x => x >= 1000 ? Math.floor(x / 1000) + '.' + String(x % 1000).padStart(3, '0') : String(x);
  function cuenta() { const b = $('be-n'); b.textContent = miles(n); b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta'); luz(); }

  // ---------- Guardar ----------
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  let enviando = false;
  async function guardar() {
    if (enviando || n <= guardado || D.admin) return;
    enviando = true; const va = n;
    try {
      const r = await fetch(D.url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify({ n: va, vez }) });
      if (r.ok) { const j = await r.json(); guardado = va; total = j.total; if (fin) pintaTotal(); }
    } catch { }
    enviando = false;
  }

  // ---------- Besos ----------
  function pieza(el, x, y, ms) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); g.appendChild(el); marcas.appendChild(g); if (ms) setTimeout(() => g.remove(), ms); return g; }
  function marca(x, y, o = {}) {
    if (marcas.childElementCount > 45 && !o.queda) marcas.firstElementChild.remove();
    const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#be-beso'); u.setAttribute('class', 'be-marca' + (o.queda ? ' queda' : '')); if (o.en) u.style.animationDelay = o.en + 's';
    const g = pieza(u, x, y, o.queda ? 0 : 1900); g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${o.giro ?? Math.random() * 50 - 25}) scale(${o.tam ?? .85 + Math.random() * .4})`);
  }
  function mas(k, x, y, gordo) { const t = document.createElementNS(NS, 'text'); t.textContent = '+' + k; t.setAttribute('class', 'be-mas' + (gordo ? ' gordo' : '')); pieza(t, Math.max(30, Math.min(360, x)), y - 18, 1000); }
  let vuelve = 0;
  function acercaJavi(x, y) {
    const j = $('be-javi'); if (!QUIETO) { j.style.setProperty('--jx', Math.max(-14, Math.min(62, (x - 84) * .3)) + 'px'); j.style.setProperty('--jy', Math.max(-50, Math.min(70, (y - 400) * .3)) + 'px'); }
    j.classList.add('va'); clearTimeout(vuelve); vuelve = setTimeout(() => { j.classList.remove('va'); j.style.setProperty('--jx', '0px'); j.style.setProperty('--jy', '0px'); }, 420);
  }
  function sumar(k, x, y, gordo) { if (fin) return; n = Math.min(META, n + k); if (k > 1) mas(k, x, y, gordo); cuenta(); ultimoBeso = Date.now(); atasco(false); pasos(); }
  function reacciona(z) {
    const [c, textos] = REACCION[z]; poner(c, c === 'risa' ? 900 : 1300); be.classList.toggle('risas', c === 'risa');
    if (Date.now() > diceHasta + 1600 && !ev && Math.random() < .6) decir(azar(textos));
  }
  /** Un beso en (x, y). Devuelve la zona, o null si se lo ha llevado una visita. */
  function beso(x, y) {
    const z = zonaDe(x, y); SON.muac(z); acercaJavi(x, y);
    if (z === 'chichita') { mordisco(x, y); return null; }
    marca(x, y);
    if (z === 'despertador' || z === 'briska' || z === 'nino') { visita(z, x, y); return null; }
    reacciona(z); return z;
  }
  const frescura = z => z === 'aire' || ultimas.at(-1) === z ? 'mismo' : ultimas.slice(-2).includes(z) ? 'otro' : 'nuevo';
  const apunta = z => { if (ultimas.at(-1) !== z) ultimas = ultimas.concat(z).slice(-2); };

  // ---------- Lo que va pasando ----------
  const GUION = [[70, 'chichita'], [150, 'despertador', 1], [260, 'briska'], [330, 'chichita'], [440, 'despertador', 3], [500, 'nino'], [560, 'chichita'], [660, 'despertador', 6], [720, 'briska'], [760, 'chichita'], [880, 'chichita'], [940, 'briska']];
  let paso = 0, dichas = 0, primerMordisco = n > 70;
  function retomar() { paso = GUION.findIndex(g => g[0] > n); if (paso < 0) paso = GUION.length; dichas = D.frases.filter(f => f.a <= n).length; }
  function pasos() {
    while (dichas < D.frases.length && n >= D.frases[dichas].a) colas.push(D.frases[dichas++].frase);
    if (n >= META) { amanece(); return; }
    siguiente();
  }
  function siguiente() {
    if (fin || ev || Date.now() < libreDesde) return;
    if (colas.length) { frase(colas.shift()); return; }
    if (paso < GUION.length && n >= GUION[paso][0]) entra(GUION[paso++]);
  }
  function frase(t) {
    const f = $('be-frase'); f.hidden = true; void f.offsetWidth; f.textContent = t; f.hidden = false; $('be-dice').hidden = true; diceHasta = Date.now() + 2500;
    libreDesde = Date.now() + 4300; SON.frase(); poner('sonrie', 3000);
    for (let i = 0; i < 7; i++) setTimeout(() => !fin && marca(i % 2 ? 350 + Math.random() * 20 : 20 + Math.random() * 20, 610 + i * 20), i * 160);
    setTimeout(() => { f.hidden = true; siguiente(); }, 4200);
  }
  const PESADO = { 1: ['Son las siete y…', 'Shhh. Muac. Nadie ha oído nada.'], 3: ['¡Que son las siete! ¡Y pico!', 'Vale, vale… me callo un ratito.'], 6: ['¡¡ARRIBA TODO EL MUNDO!!', 'Con tanto beso se me ha olvidado la hora.'] };
  function entra([, id, veces = 1]) {
    ev = { id, quedan: veces, veces, hasta: Date.now() + (id === 'chichita' ? 16000 : 13000) };
    if (id === 'despertador') { $('be-despertador').classList.add('suena'); $('be-desp-boca').setAttribute('d', 'M330 258q6-6 12 0'); SON.alarma(); decir(PESADO[veces][0], 3000, 'der'); }
    else if (id === 'briska') { $('be-briska').classList.add('sale'); SON.guau(); decir('¿Y el mío?', 3000, 'der abajo'); }
    else if (id === 'nino') { $('be-nino').classList.add('sale'); decir('¿Qué hay de desayunar?', 3500, 'izq abajo'); }
    else { $('be-chichita').classList.add('sale'); decir('Uy. Se ha destapado la barriguita…', 3000); }
  }
  function sale(ms = 900) {
    const id = ev?.id; ev = null; libreDesde = Date.now() + ms + 600;
    setTimeout(() => { if (id === 'despertador') $('be-despertador').classList.remove('suena'); else if (id) $('be-' + id).classList.remove('sale', 'gelatina'); be.classList.remove('mordisco'); }, id === 'despertador' ? 0 : ms);
    setTimeout(siguiente, ms + 700);
  }
  function visita(z, x, y) {
    if (z === 'despertador') {
      ev.quedan--; sumar(2, x, y);
      if (!ev || ev.quedan > 0) { if (ev) { SON.alarma(); if (ev.quedan === 2) decir('¡Rrrring! Otro, otro', 1500, 'der'); } return; }
      $('be-desp-boca').setAttribute('d', 'M331 256q5 4 10 0'); SON.calla(); decir(PESADO[ev.veces][1], 2600, 'der'); sale(0);
    } else if (z === 'briska') { sumar(5, x, y); if (!ev) return; SON.guau(); decir('Lametón de vuelta. Con babas.', 2400, 'der abajo'); poner('nariz', 1400); sale(1100); }
    else { sumar(5, x, y); if (!ev) return; decir('Puaj, besos. ¿Y tostadas, hay?', 2600, 'izq abajo'); poner('risa', 1200); sale(1500); }
  }
  function mordisco(x, y) {
    if (!ev || ev.hecho) return; ev.hecho = true;
    SON.nam(); setTimeout(SON.risa, 260); be.classList.add('mordisco', 'risas'); $('be-chichita').classList.add('gelatina'); poner('risa', 2000);
    try { navigator.vibrate?.([40, 40, 60]); } catch { }
    decir(D.grito, 2200); if (!primerMordisco) { primerMordisco = true; colas.unshift(D.mordisco); }
    sumar(AJ.mordisco, x, y - 10, true); if (ev) sale(1700);
  }

  // ---------- Los mil ----------
  function amanece() {
    if (fin) return; fin = true; dedos.clear(); ev = null; colas = [];
    ['be-briska', 'be-nino', 'be-chichita'].forEach(i => $(i).classList.remove('sale', 'gelatina')); $('be-despertador').classList.remove('suena'); $('be-frase').hidden = true; $('be-dice').hidden = true;
    be.classList.remove('risas', 'mordisco'); be.classList.add('manana'); pon('sonrie'); guardar(); SON.manana();
    setTimeout(() => pon('abierta'), 700);
    // los besos se juntan en un corazón alrededor de los dos
    const N = 30, curva = [...Array(361)].map((_, i) => { const t = i / 180 * Math.PI; return [196 + 166 * Math.sin(t) ** 3, 345 - 11.2 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
    const largo = [0]; for (let i = 1; i < curva.length; i++) largo.push(largo[i - 1] + Math.hypot(curva[i][0] - curva[i - 1][0], curva[i][1] - curva[i - 1][1]));
    marcas.replaceChildren();
    for (let i = 0; i < N; i++) { const k = largo.findIndex(l => l >= largo[360] * i / N); marca(...curva[k], { queda: true, en: .9 + i * .06, giro: Math.sin(i * 2.4) * 16, tam: 1.05 }); }
    setTimeout(() => { $('be-final').hidden = false; pintaTotal(); const reintento = setInterval(() => { if (guardado >= META || D.admin) clearInterval(reintento); else guardar(); }, 2500); }, QUIETO ? 1500 : 4200);
  }
  function pintaTotal() { const t = $('be-total'); if (t) t.textContent = D.admin ? 'De prueba: no se guardan' : `Y ya van ${total.toLocaleString('de-DE')} desde el primer día`; }

  // ---------- Dedos ----------
  const dedos = new Map();
  function punto(e) { const m = svg.getScreenCTM(); return m ? [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d] : [195, 380]; }
  let ultimoToque = 0;
  svg.addEventListener('pointerdown', e => {
    e.preventDefault(); if (fin) return; audio();
    const [x, y] = punto(e), t = Date.now(), z = beso(x, y);
    if (z && !fin) { const rapido = t - ultimoToque < 90; ultimoToque = t; if (!rapido) { sumar(AJ.toque[frescura(z)], x, y); } apunta(z); }
    if (!fin && dedos.size < 2) { dedos.set(e.pointerId, { x, y, d: t, beso: t, tanda: t + AJ.espera, zona: z, fresca: false }); try { svg.setPointerCapture(e.pointerId); } catch { } }
  });
  svg.addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (d) [d.x, d.y] = punto(e); });
  const suelta = e => dedos.delete(e.pointerId);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => svg.addEventListener(k, suelta));
  ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'dblclick'].forEach(k => be.addEventListener(k, e => e.preventDefault()));
  be.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  svg.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  function latido() {
    if (!abierto || fin) return;
    const t = Date.now();
    let primero = true;   // dos dedos dan más besos, pero suma uno
    for (const d of dedos.values()) {
      if (t - d.d < AJ.espera || t - d.beso < AJ.cada) continue;
      d.beso = t; const x = d.x + Math.random() * 64 - 32, y = d.y + Math.random() * 48 - 24, z = beso(x, y); if (fin) return;
      const zona = zonaDe(d.x, d.y);
      if (primero && REACCION[zona] && t - d.tanda >= AJ.tanda) { d.tanda = t; sumar(AJ.rafaga[frescura(zona) === 'nuevo' ? 'nuevo' : 'mismo'], d.x, d.y); apunta(zona); if (fin) return; }
      primero = false;
    }
    if (t > caraHasta && cara !== 'dormida') { pon('dormida'); be.classList.remove('risas'); }
    if (t > diceHasta) $('be-dice').hidden = true;
    if (ev && !ev.hecho && t > ev.hasta) { if (ev.id === 'despertador') decir('Ya lo apago yo. Tú sigue durmiendo.', 2200, 'der'); sale(200); }
    if (n > guardado && t - ultimoBeso > 1200 || n - guardado >= 40) guardar();
    if (t - ultimoBeso > 45000) atasco(true);
  }
  function atasco(si) { const a = $('be-atasco'); if (a && a.hidden === si) a.hidden = !si; }

  // ---------- Entrar y salir ----------
  function abrir() {
    document.body.appendChild(be); be.hidden = false; abierto = true; document.documentElement.style.overflow = 'hidden'; ultimoBeso = Date.now();
    pon('dormida'); be.dataset.cara = cara; retomar(); cuenta(); pintaMudo(); audio(); libreDesde = Date.now() + 1500; decir(n ? 'Mmm… ¿por dónde íbamos?' : 'Zzz…', 2500);
    try { history.pushState({ be: 1 }, ''); } catch { }
  }
  function cerrar() { guardar(); abierto = false; dedos.clear(); be.hidden = true; document.documentElement.style.overflow = ''; const b = $('be-empezar'); if (!fin) b.textContent = n ? `Seguir: llevas ${n} besitos` : b.textContent; else location.reload(); }
  const verVale = () => { if (rescate) rescate.submit(); };
  $('be-empezar').addEventListener('click', abrir);
  $('be-salir').addEventListener('click', () => { if (history.state?.be) history.back(); else cerrar(); });
  window.addEventListener('popstate', () => { if (abierto) cerrar(); });
  $('be-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  $('be-ver')?.addEventListener('click', verVale); $('be-atasco')?.addEventListener('click', verVale);
  $('be-otra')?.addEventListener('click', () => {
    n = 0; guardado = 0; if (!D.admin) vez++; fin = false; ultimas = []; primerMordisco = false; marcas.replaceChildren(); $('be-final').hidden = true; be.classList.remove('manana'); pon('dormida'); retomar(); cuenta(); ultimoBeso = Date.now();
  });
  $('be-prueba')?.addEventListener('click', () => { if (!fin) sumar(100, 195, 300); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { dedos.clear(); guardar(); } });
  window.addEventListener('pagehide', guardar);
  // si algo se rompe, que el vale quede a mano
  window.addEventListener('error', e => { if (/besitos/.test(e.filename || '')) { if (rescate) rescate.className = 'be-rescate ya'; atasco(true); } });
  setInterval(latido, 60);
  $('be-empezar').disabled = false; rescate?.classList.add('no');
})();
