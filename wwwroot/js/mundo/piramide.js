// «Las trampas de la pirámide»: el tablero, los dedos y los carteles. Las reglas están en piramide-motor.js. Un toque pisa (o
// marca, según el interruptor); dejar el dedo quieto marca siempre; tocar un número con sus banderines abre lo que lo rodea.
// La partida a medias se guarda en el móvil. Para el duelo: `window.Piramide` (empezar(semilla, nivel), estado()).
(function () {
  const raiz = document.getElementById('pi'); if (!raiz) return;
  const M = window.PiramideMotor, $ = id => document.getElementById(id);
  const tablero = $('pi-tablero'), mesa = $('pi-mesa'), velo = $('pi-velo'), cartel = $('pi-cartel'), aviso = $('pi-aviso');
  const yo = raiz.dataset.u || '', HOY = +raiz.dataset.hoy || 0;
  const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const guarda = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const CLAVE = 'pi-partida' + yo, HECHOS = 'pi-hechos' + yo, PENDIENTE = 'pi-pendiente' + yo;
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');

  let st = null, losas = [], seg = 0, empezada = false, limpia = true, delDia = false, marcando = false;

  const K = window.Mimo;
  const guia = K.guia(mesa, 'pi-guia', [['pisa', 'Toca la losa que brilla.'], ['marca', 'Ahí hay trampa: deja el dedo quieto y clava un banderín.'], ['num', 'Cada número cuenta las trampas que tiene pegadas. Ya sabes más que yo.', 4500]], 'egipto');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 12000)) return; charlaT = Date.now(); K.globo(mesa, 'egipto', K.uno(frases), 2600, animo); };
  /** Enciende la losa del paso de la guía: una segura para pisar o una trampa para marcar. */
  function ilumina() {
    losas.forEach(b => b.classList.remove('guia'));
    if (!guia.activa || st.estado !== 'jugando') return;
    // en la guía se señala sin más: una losa junto a lo abierto, segura para pisar; o una trampa que ya se puede deducir
    const orilla = j => !st.abierta[j] && !st.marca[j] && M.vecinas(st, j).some(v => st.abierta[v]);
    const i = guia.actual === 'pisa' ? [...st.abierta.keys()].find(j => orilla(j) && !st.trampa[j]) : guia.actual === 'marca' ? M.deduce({ ...st, sabida: st.marca }).trampas.find(j => !st.marca[j]) : undefined;
    if (i !== undefined) losas[i].classList.add('guia');
  }

  // ---------- sonido ----------
  let AC = null, mudo = lee('pi-mudo') === true;
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .15, tipo = 'triangle', vol = .08, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const SON = {
    pisa: () => nota(220, .08, 'square', .04), muchas: () => [330, 415, 494].forEach((f, i) => nota(f, .12, 'triangle', .06, i * .05)),
    marca: () => nota(660, .09), trampa: () => nota(240, .5, 'sawtooth', .08, 0, 50), gana: () => [392, 494, 587, 784, 988].forEach((f, i) => nota(f, .35, 'triangle', .09, i * .11)),
  };

  // ---------- el tablero ----------
  function medidas() {
    const hueco = 2, borde = 12, w = mesa.clientWidth - 12 - borde - (st.cols - 1) * hueco, h = mesa.clientHeight - 8 - borde - (st.filas - 1) * hueco;
    tablero.style.setProperty('--l', Math.floor(Math.min(46, w / st.cols, h / st.filas)) + 'px');
  }
  function monta() {
    tablero.innerHTML = ''; tablero.style.gridTemplateColumns = `repeat(${st.cols}, var(--l))`;
    losas = Array.from({ length: st.n }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; tablero.appendChild(b); return b; });
    medidas(); pinta();
  }
  function pinta(nuevas = []) {
    const fin = st.estado !== 'jugando', gano = st.estado === 'ganada';
    losas.forEach((b, i) => {
      const abierta = !!st.abierta[i], tr = !!st.trampa[i], marcada = !!st.marca[i];
      let c = 'pi-losa', txt = '';
      if (abierta) { c += ' abierta n' + st.num[i]; txt = st.num[i] || ''; }
      else if (gano && tr) c += ' tesoro';
      else if (st.estado === 'caida' && i === st.golpe) c += ' trampa';
      else if (marcada) c += st.estado === 'caida' && !tr ? ' marcada falsa' : ' marcada';
      b.className = c; b.textContent = txt;
      b.setAttribute('aria-label', abierta ? (st.num[i] ? st.num[i] + ' trampas al lado' : 'vacía') : marcada ? 'marcada' : 'losa');
    });
    nuevas.forEach(i => losas[i].classList.add('sale'));
    $('pi-quedan').textContent = st.total - M.marcas(st);
    $('pi-pista').disabled = fin;
    ilumina();
  }
  const hora = () => $('pi-tiempo').textContent = mmss(seg);

  // ---------- la partida ----------
  const salva = () => guarda(CLAVE, !st || st.estado === 'ganada' ? null : { semilla: st.semilla, nivel: st.nivel, abierta: [...st.abierta], marca: [...st.marca], estado: st.estado, golpe: st.golpe, tropiezos: st.tropiezos, seg, empezada, limpia, delDia });
  function empezar(semilla, nivel, dia = false) {
    st = M.crear(semilla, nivel); seg = 0; empezada = false; limpia = true; delDia = dia;
    cierra(); apaga(); hora(); monta(); salva();
    K.callaGlobo(mesa);
    if (guia.activa) { guia.empieza(); ilumina(); } else di('El claro ya está despejado. Los números dicen cuántas trampas hay alrededor.', 3500);
  }
  function recupera(g) {
    st = M.crear(g.semilla, g.nivel);
    if (g.abierta?.length !== st.n) return false;
    st.abierta.set(g.abierta); st.marca.set(g.marca); st.estado = g.estado; st.golpe = g.golpe; st.tropiezos = g.tropiezos;
    seg = g.seg || 0; empezada = !!g.empezada; limpia = !!g.limpia; delDia = !!g.delDia;
    hora(); monta(); return true;
  }
  function marca(i) {
    if (!M.marca(st, i)) return;
    empezada = true; apaga(); SON.marca(); navigator.vibrate?.(25); guia.paso('marca'); pinta(); salva();
    if (st.marca[i]) { losas[i].classList.add('clava'); if (Math.random() < .25) comenta(['Banderín. Yo habría puesto un pis, pero vale.', 'Marcado. Ni la momia lo pisa.', 'Muy profesional. ¿Me das un premio?']); }
    setTimeout(ilumina, 700);
  }
  function pisa(i) {
    const r = M.abre(st, i);
    if (!r.abiertas.length && r.trampa < 0) return;
    empezada = true; apaga(); guia.paso('pisa'); pinta(r.abiertas); salva(); setTimeout(ilumina, 700); navigator.vibrate?.(8);
    if (st.estado === 'caida') { SON.trampa(); navigator.vibrate?.([120, 60, 120]); mesa.classList.remove('mm-tiembla'); void mesa.offsetWidth; mesa.classList.add('mm-tiembla'); limpia = false; salva(); setTimeout(caida, 700); }
    else if (st.estado === 'ganada') gana();
    else if (r.abiertas.length > 4) { SON.muchas(); comenta(['Huelo... momia. O un bocadillo de hace cuatro mil años.', '¡Menudo claro! Aquí cabe mi cama.', 'He despejado yo. Con la mirada.', 'Si encuentras un hueso, es mío. Aunque sea de faraón.'], 'feliz'); }
    else SON.pisa();
  }
  const SUSTOS = [
    ['Una serpiente', 'Briska ha pisado donde no era. La serpiente está más sorprendida que ella.'],
    ['Escarabajos', 'Miles. Briska asegura que solo se ha comido dos.'],
    ['Un foso de arena', 'Ha caído de culo, que es como caen los profesionales.'],
    ['La momia', 'Estaba durmiendo la siesta. Se ha levantado de muy mal humor y sin vendas en condiciones.'],
  ];
  function caida() {
    if (st.estado !== 'caida') return;
    const [que, frase] = K.uno(SUSTOS);
    muestra(`<p class="pi-sobre">¡Trampa!</p><h2>${que}</h2>${K.escena('egipto', 'mareo', frase)}
      <button type="button" class="pi-boton" data-va="levanta">Salir y seguir (sin récord)</button>
      <button type="button" class="pi-enlace" data-va="repite">Repetir esta cámara desde el principio</button>
      <button type="button" class="pi-enlace" data-va="menu">Elegir otra cámara</button>`);
  }
  function pista() {
    apaga();
    const p = M.pista(st); if (!p) return;
    limpia = false; salva();
    const i = p.quita ?? p.abre ?? p.marca;
    losas[i].classList.add('pista');
    di(p.quita !== undefined ? 'Ese banderín está mal puesto.' : p.abre !== undefined ? 'Esa losa es segura.' : 'Ahí hay una trampa: márcala.', 2600);
    apagaT = setTimeout(apaga, 2600);
  }

  // ---------- avisos y carteles ----------
  let avisoT = 0, apagaT = 0;
  function di(t, ms) { aviso.textContent = t; aviso.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => aviso.hidden = true, ms); }
  function apaga() { clearTimeout(apagaT); aviso.hidden = true; losas.forEach(b => b.classList.remove('pista')); }
  function muestra(html) { cartel.innerHTML = html; velo.hidden = false; }
  function cierra() { velo.hidden = true; }
  const hechos = () => { const h = lee(HECHOS); return h && h.hoy === HOY ? h : { hoy: HOY }; };
  function menu() {
    const h = hechos(), enJuego = st && st.estado !== 'ganada' && empezada;
    muestra(`<p class="pi-sobre">Briska por el mundo</p><h2>Las trampas de la pirámide</h2>
      <p>Despeja el suelo de la cámara sin pisar ninguna trampa. Se puede resolver siempre razonando: no hace falta suerte.</p>
      ${[1, 2, 3].map(n => { const L = M.NIVELES[n]; return `<button type="button" class="pi-camara" data-camara="${n}"><span>${L.nombre}<small>${L.cols}×${L.filas} · ${L.trampas} trampas</small></span><em>${h[n] ? '✓ ' + mmss(h[n]) : 'la de hoy'}</em></button>`; }).join('')}
      <button type="button" class="pi-enlace" data-va="otra">Una cámara nueva (no la de hoy)</button>
      ${enJuego ? '<button type="button" class="pi-enlace" data-va="sigue">Seguir con esta partida</button>' : ''}
      <p><small>Un toque pisa; dejar el dedo quieto pone un banderín. Tocar un número con sus banderines puestos abre lo que lo rodea.</small></p>`);
  }
  let azar = false;   // tras «una cámara nueva», los botones reparten al azar
  cartel.addEventListener('click', e => {
    audio();
    const n = e.target.closest('[data-camara]')?.dataset.camara;
    if (n) { const dia = !azar; azar = false; empezar(dia ? HOY : (Math.random() * 0x7fffffff) | 0, +n, dia); return; }
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    if (va === 'levanta') { M.levanta(st); cierra(); pinta(); salva(); }
    else if (va === 'repite') empezar(st.semilla, st.nivel, delDia);
    else if (va === 'sigue') { cierra(); if (st.estado === 'caida') caida(); }
    else if (va === 'menu') { azar = false; menu(); }
    else if (va === 'otra') { azar = true; cartel.querySelectorAll('.pi-camara em').forEach(x => x.textContent = 'al azar'); e.target.textContent = 'Elige la cámara ↑'; }
  });
  velo.addEventListener('click', e => { if (e.target === velo && st?.estado === 'jugando') cierra(); });

  // ---------- salir ----------
  async function manda(res) {
    try {
      const x = await fetch('/Juegos/Piramide?handler=Salida', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(res) });
      if (x.ok) { guarda(PENDIENTE, null); return await x.json(); }
      if (x.status < 500) { guarda(PENDIENTE, null); return { rechazada: true }; }
    } catch { /* sin red */ }
    guarda(PENDIENTE, res); return null;
  }
  async function gana() {
    SON.gana(); salva(); pinta();
    const t = Math.max(1, Math.round(seg)), L = M.NIVELES[st.nivel], partida = st;
    if (delDia && st.semilla === HOY) { const h = hechos(); h[st.nivel] = Math.min(t, h[st.nivel] || t); guarda(HECHOS, h); }
    guia.quita(); K.callaGlobo(mesa); navigator.vibrate?.([30, 40, 30, 40, 80]); K.confeti(document.getElementById('pi'), 60, ['#ffd65c', '#e2a020', '#2c9c92', '#c2417a']);
    const frase = K.uno(['El faraón dice que puedes quedarte una moneda. Briska ya se ha comido dos.', 'Ni un rasguño. La momia está indignada.', 'Briska posa para el jeroglífico de la temporada.', 'Tesoro encontrado: oro, joyas y una pelota de tenis.']);
    const cab = `<p class="pi-sobre">${L.nombre}</p><h2>¡Tesoro a la vista!</h2>${K.escena('egipto', 'feliz', frase)}<p class="pi-cifra"><b>${mmss(t)}</b></p>`;
    const botones = `<button type="button" class="pi-boton" data-va="menu">Otra cámara</button>`;
    const nota = txt => muestra(cab + `<p>${txt}</p>` + botones);
    await new Promise(ok => setTimeout(ok, 900));
    if (st !== partida) return;
    if (!limpia) return nota('Con tropiezos o pistas no cuenta para el récord. La próxima, del tirón.');
    nota('Apuntando…');
    const r = await manda({ nivel: st.nivel, seg: t });
    if (st !== partida || velo.hidden) return;
    nota(!r ? 'Sin conexión: se apuntará la próxima vez que abras la pirámide.' : r.rechazada ? 'Esta no cuenta para los récords: no han salido las cuentas.' : (r.briskas || []).map(b => `<span class="pi-premio">${b.img ? `<img src="${b.img}" alt="" width="96" height="108">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</span>`).join('') + (r.record ? '<b>¡Récord tuyo!</b>' : 'Tu mejor tiempo: ' + mmss(r.mejor) + '.'));
    if (r?.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }

  // ---------- dedos ----------
  let dedo = null;
  tablero.addEventListener('pointerdown', e => {
    const b = e.target.closest('.pi-losa'); if (!b || dedo || !velo.hidden || st.estado !== 'jugando' || e.button > 0) return;
    e.preventDefault(); audio();
    const i = +b.dataset.i;
    dedo = { id: e.pointerId, i, x: e.clientX, y: e.clientY, largo: false, t: setTimeout(() => { if (dedo) { dedo.largo = true; marca(i); } }, 380) };
  });
  const olvida = () => { if (dedo) clearTimeout(dedo.t); dedo = null; };
  tablero.addEventListener('pointermove', e => { if (dedo && e.pointerId === dedo.id && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 14) olvida(); });
  tablero.addEventListener('pointerup', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const d = dedo; olvida();
    if (d.largo) return;
    if (marcando && !st.abierta[d.i]) marca(d.i); else pisa(d.i);
  });
  tablero.addEventListener('pointercancel', olvida);
  tablero.addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('.pi-losa'); if (b && e.pointerType !== 'touch' && !dedo?.largo && velo.hidden && matchMedia('(pointer: fine)').matches) { olvida(); marca(+b.dataset.i); } });
  tablero.addEventListener('keydown', e => { const b = e.target.closest('.pi-losa'); if (!b) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); marcando && !st.abierta[+b.dataset.i] ? marca(+b.dataset.i) : pisa(+b.dataset.i); } else if (e.key === 'f') marca(+b.dataset.i); });

  // ---------- tiempo y botones ----------
  let tic = Date.now();
  setInterval(() => { const ahora = Date.now(), dt = (ahora - tic) / 1000; tic = ahora; if (!st || !empezada || st.estado === 'ganada' || document.hidden || !velo.hidden) return; seg += Math.min(dt, 1.5); hora(); }, 250);
  document.addEventListener('visibilitychange', () => { tic = Date.now(); if (document.hidden) salva(); });
  addEventListener('pagehide', salva);
  addEventListener('resize', () => { if (st) medidas(); });
  const modo = m => { marcando = m; $('pi-pico').setAttribute('aria-checked', !m); $('pi-bandera').setAttribute('aria-checked', m); };
  $('pi-pico').addEventListener('click', () => modo(false));
  $('pi-bandera').addEventListener('click', () => modo(true));
  $('pi-pista').addEventListener('click', () => { audio(); if (st.estado === 'jugando') pista(); });
  $('pi-menu').addEventListener('click', () => { audio(); azar = false; menu(); });
  const bMudo = $('pi-mudo'), pintaMudo = () => { bMudo.textContent = mudo ? '🔇' : '🔊'; bMudo.setAttribute('aria-pressed', !mudo); bMudo.setAttribute('aria-label', mudo ? 'Activar sonido' : 'Quitar sonido'); };
  bMudo.addEventListener('click', () => { mudo = !mudo; guarda('pi-mudo', mudo); audio(); pintaMudo(); });

  window.Piramide = { empezar: (semilla, nivel = 1) => empezar(semilla, nivel), estado: () => st && { semilla: st.semilla, nivel: st.nivel, seg, estado: st.estado, abiertas: st.abierta.reduce((a, x) => a + x, 0), total: st.n - st.total, limpia }, partida: () => st };
  pintaMudo();
  const g = lee(CLAVE);
  if (g && recupera(g)) { if (st.estado === 'caida') caida(); }
  else { const q = new URLSearchParams(location.search); if (q.has('semilla')) empezar(+q.get('semilla') | 0, +q.get('nivel') || 1); else { st = M.crear(HOY, 1); delDia = true; monta(); menu(); } }
  const p = lee(PENDIENTE); if (p) manda(p);
})();
