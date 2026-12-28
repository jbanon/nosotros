// «El awalé de Briska»: el tablero en el navegador (las reglas y la cabeza de Briska, en awale-motor.js): la siembra semilla
// a semilla, los toques, el sonido, los carteles y el aviso al servidor. Para el duelo queda `window.Awale`.
(function () {
  const raiz = document.getElementById('aw'); if (!raiz) return;
  const M = window.AwaleMotor;
  const $ = id => document.getElementById(id);
  const pantalla = $('aw-pantalla'), marco = $('aw-marco'), tabla = $('aw-tabla'), cartel = $('aw-cartel'), dice = $('aw-dice');
  const PENDIENTE = 'aw-pendiente' + (raiz.dataset.u || '');
  let superado = raiz.dataset.superado === '1';
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';

  const K = window.Mimo;
  const guia = K.guia(marco, 'aw-guia', [['toca', 'Toca un hoyo tuyo (abajo): se siembra de uno en uno.'], ['come', 'Si la última cae en uno suyo y quedan 2 o 3, te las llevas.', 5200]], 'senegal');
  let charlaT = 0;
  const comenta = (frases, animo, siempre) => { if (guia.activa || (!siempre && Date.now() - charlaT < 7000)) return; charlaT = Date.now(); K.globo(marco, 'senegal', K.uno(frases), 2300, animo); };

  // ---------- sonido ----------
  let ctx = null, mudo = false;
  try { mudo = localStorage.getItem('aw-mudo') === '1'; } catch { }
  function audio() { if (mudo) return null; if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  function nota(f, dur, tipo = 'triangle', vol = .08, cuando = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + cuando, o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
  const arpegio = n => n.forEach((f, i) => nota(f, .25, 'triangle', .09, i * .08));
  const SON = { semilla: k => nota(300 + k * 22, .07, 'sine', .09), come: () => arpegio([523, 659, 784]), comida: () => arpegio([392, 330]), gana: () => arpegio([523, 659, 784, 1047, 784, 1047]), pierde: () => arpegio([330, 262, 196]), no: () => nota(110, .14, 'square', .05) };

  // ---------- el tablero ----------
  let st = null, fase = 'fuera';   // fuera | juego | pausa | final
  let ocupado = false, partidaN = 0, enviada = true, t0 = 0, nivel = 2;
  try { nivel = +localStorage.getItem('aw-nivel') || 2; } catch { }
  const hoyos = [];
  for (const i of [11, 10, 9, 8, 7, 6, 0, 1, 2, 3, 4, 5]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'aw-hoyo ' + (i < 6 ? 'mio' : 'suyo'); b.dataset.i = i; b.innerHTML = '<span class="aw-semillas"></span><b></b>';
    tabla.appendChild(b); hoyos[i] = b;
  }
  /** Las semillas de un hoyo, amontonadas siempre igual (en espiral). */
  const monton = n => Array.from({ length: Math.min(n, 18) }, (_, k) => { const a = k * 2.4, r = Math.sqrt(k + .4) * 9.5; return `<i style="left:${(50 + r * Math.cos(a)).toFixed(0)}%;top:${(50 + r * Math.sin(a) * .8).toFixed(0)}%"></i>`; }).join('');
  function pon(i, n) { const b = hoyos[i]; if (b.dataset.n === String(n)) return; b.dataset.n = n; b.firstChild.innerHTML = monton(n); b.lastChild.textContent = n; b.setAttribute('aria-label', `${i < 6 ? 'Tu hoyo' : 'Hoyo de Briska'}: ${n} semillas`); }
  function granero(j, n) { $(j ? 'aw-suyas' : 'aw-tuyas').textContent = n; $(j ? 'aw-granero-s' : 'aw-granero-t').innerHTML = monton(n); }
  function pinta() {
    for (let i = 0; i < 12; i++) pon(i, st.h[i]);
    granero(0, st.granero[0]); granero(1, st.granero[1]);
    const l = !ocupado && fase === 'juego' && st.turno === 0 ? M.legales(st) : [];
    hoyos.forEach((b, i) => b.classList.toggle('vale', l.includes(i)));
    $('aw-turno').textContent = st.estado === 'fin' ? 'Fin' : st.turno ? 'Briska piensa…' : 'Te toca';
  }
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  const quieto = () => new Promise(ok => { const mira = () => fase === 'juego' ? ok() : setTimeout(mira, 150); mira(); });
  /** Juega el hoyo y lo enseña semilla a semilla. */
  async function mueve(o) {
    const esta = partidaN, antes = st.h.slice(), graneros = st.granero.slice();
    if (!M.juega(st, o)) return;
    ocupado = true;
    const p = st.pasos, viva = () => esta === partidaN && fase !== 'fuera';
    hoyos.forEach(b => b.classList.remove('vale', 'ultima', 'come')); hoyos[o].classList.add('sale'); pon(o, 0);
    const va = antes.slice(); va[o] = 0;
    await espera(p.j ? 450 : 120);
    const paso = Math.max(80, Math.min(170, 1500 / p.ruta.length));
    for (let k = 0; k < p.ruta.length; k++) {
      await quieto(); if (!viva()) return;
      const h = p.ruta[k]; pon(h, ++va[h]); SON.semilla(k % 14); hoyos[h].classList.remove('cae'); void hoyos[h].offsetWidth; hoyos[h].classList.add('cae');
      await espera(paso);
    }
    hoyos[o].classList.remove('sale'); hoyos[p.ruta.at(-1)].classList.add('ultima');
    if (p.capturas.length) {
      for (const h of p.capturas) hoyos[h].classList.add('come');
      await espera(450); await quieto(); if (!viva()) return;
      (p.j ? SON.comida : SON.come)(); navigator.vibrate?.(p.j ? 90 : [20, 40, 20]);
      for (const h of p.capturas) pon(h, 0);
      granero(p.j, graneros[p.j] + p.gana);
      if (p.j) comenta(p.gana >= 5 ? ['¡Me las como todas! Bueno, me las guardo.', 'Esto es mejor que las croquetas. Casi.'] : ['Mías. No llores.', 'Gracias por la merienda.'], 'feliz');
      else { guia.paso('come'); comenta(p.gana >= 5 ? ['¡Eh! Esas estaban contadas.', 'Voy a pedir que repasen el tablero.'] : ['Te las presto. Con intereses.', 'Uy. No lo había visto. Miento: no lo había visto.'], 'mareo'); }
      await espera(350);
    }
    if (!viva()) return;
    ocupado = false; pinta();
    if (st.estado === 'fin') return acaba();
    if (st.turno === 1) briska();
  }
  async function briska() {
    const esta = partidaN; ocupado = true; pinta();
    await espera(500); await quieto(); if (esta !== partidaN || fase !== 'juego') return;
    const o = M.piensa(st);
    ocupado = false;
    if (o != null) mueve(o);
  }

  // ---------- carteles y servidor ----------
  function muestra(html) { cartel.innerHTML = html; cartel.hidden = false; cartel.scrollTop = 0; }
  const boton = (va, txt, otro) => `<button type="button" class="${otro ? 'aw-otro' : 'aw-boton'}" data-va="${va}">${txt}</button>`;
  async function manda1(p, veces = 1) {
    for (let k = 0; k < veces; k++) {
      try {
        const r = await fetch('/Juegos/Awale?handler=Fin', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(p), keepalive: true });
        if (r.ok && !r.redirected) return await r.json();
        if (r.status >= 400 && r.status < 500) return { rechazada: true };
      } catch { }
      if (k < veces - 1) await new Promise(ok => setTimeout(ok, 900 * (k + 1)));
    }
    return null;
  }
  async function envia() {
    enviada = true;
    const p = { nivel: st.nivel, tuyas: st.granero[0], suyas: st.granero[1], jugadas: st.jugadas, seg: Math.max(1, Math.round((Date.now() - t0) / 1000)) };
    try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch { }
    const r = await manda1(p, 3);
    if (r) try { localStorage.removeItem(PENDIENTE); } catch { }
    return r;
  }
  async function acaba() {
    fase = 'final'; guia.quita(); K.callaGlobo(marco);
    const partida = st, gano = st.ganador === 0, tablas = st.ganador === -1, n = M.puntos(st);
    const frase = K.uno(gano ? ['Briska exige la revancha, un abogado y una siesta.', 'Briska dice que las semillas estaban de tu parte.'] : tablas ? ['Empate. Briska propone repartir las semillas y comérselas.'] : ['Briska ha enterrado las semillas en el jardín. Para que no haya pruebas.', 'Ha ganado y ahora no hay quien la aguante.']);
    const cab = `<p class="aw-sobre">${gano ? '¡Has ganado!' : tablas ? 'Tablas' : 'Gana Briska'}</p><h2>${st.granero[0]} – ${st.granero[1]}</h2>${K.escena('senegal', gano ? 'mareo' : tablas ? 'normal' : 'feliz', frase)}<p><b><span data-cuenta>${n}</span></b> puntos · ${M.NIVELES[st.nivel - 1].nombre}</p>`;
    const pie = boton('otra', 'Revancha') + (gano && st.nivel < 3 ? boton('sube', 'Contra ' + M.NIVELES[st.nivel].nombre, true) : '') + boton('sal', 'Salir', true);
    muestra(cab + '<p>Apuntando…</p>' + pie); K.cuenta(cartel.querySelector('[data-cuenta]'), n);
    if (gano) { SON.gana(); K.confeti(marco, 50, ['#0f8a5f', '#f4c430', '#c8362f', '#fff']); } else SON.pierde();
    const r = await envia();
    if (st !== partida || fase !== 'final') return;
    if (!r || r.rechazada) return muestra(cab + `<p>${r ? 'Esta partida no cuenta: faltan semillas en el recuento.' : 'Sin conexión: se apuntará la próxima vez que abras el awalé.'}</p>` + pie);
    const lineas = [r.record ? '<b>¡Récord tuyo!</b>' : r.mejor ? `Tu récord: ${r.mejor} puntos.` : ''];
    if (gano && st.nivel >= 2 && !superado) lineas.push('Reto del awalé, <b>superado</b>.'); else if (!superado) lineas.push('El reto: ganar a Briska espabilada.');
    superado = superado || (gano && st.nivel >= 2);
    const premio = (r.briskas || []).map(b => `<p class="aw-premio">${b.img ? `<img src="${b.img}" alt="">` : ''}<b>¡${b.nombre}!</b><br>${b.frase}</p>`).join('');
    if (premio) { lineas.push('Prueba de la maestra, <b>superada</b>.'); K.confeti(marco, 40); }
    muestra(cab + premio + `<p>${lineas.join(' ')}</p>` + pie);
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1200);
  }

  // ---------- partidas ----------
  function nueva(semilla) {
    partidaN++; const s = semilla ?? (Math.random() * 2 ** 31) | 0;
    st = M.crear({ semilla: s, nivel }); fase = 'juego'; ocupado = false; enviada = false; t0 = Date.now(); cartel.hidden = true; K.callaGlobo(marco);
    hoyos.forEach(b => b.classList.remove('vale', 'ultima', 'come', 'sale', 'cae'));
    $('aw-cual').textContent = M.NIVELES[nivel - 1].nombre; pinta(); guia.empieza();
  }
  function abre(semilla) { pantalla.hidden = false; document.documentElement.classList.add('aw-jugando'); nueva(semilla); }
  function sal() { partidaN++; fase = 'fuera'; pantalla.hidden = true; document.documentElement.classList.remove('aw-jugando'); setTimeout(() => location.reload(), 250); }
  function pausa(si) {
    if (si && fase === 'juego') { fase = 'pausa'; muestra('<h2>Pausa</h2><p>Briska aprovecha para contar semillas. Le salen distintas cada vez.</p>' + boton('vuelve', 'Seguir') + boton('otra', 'Empezar de nuevo', true) + boton('sal', 'Salir', true)); }
    else if (!si && fase === 'pausa') { fase = 'juego'; cartel.hidden = true; pinta(); }
  }
  cartel.addEventListener('click', e => {
    const va = e.target.closest('[data-va]')?.dataset.va; if (!va) return;
    audio();
    if (va === 'vuelve') pausa(false);
    else if (va === 'sal') sal();
    else if (va === 'sube') { elige(st.nivel + 1); nueva(); }
    else if (va === 'otra') nueva();
  });
  tabla.addEventListener('click', e => {
    const b = e.target.closest('.aw-hoyo'); if (!b || fase !== 'juego' || ocupado || st.turno !== 0) return;
    audio();
    const i = +b.dataset.i;
    if (!M.legales(st).includes(i)) {
      SON.no(); b.classList.remove('mm-tiembla'); void b.offsetWidth; b.classList.add('mm-tiembla');
      if (i >= 6) comenta(['Esos son míos. Las patas quietas.'], 'normal', true); else if (st.h[i]) comenta(['Tienes que darme de comer: elige uno que me llegue.'], 'normal', true);
      return;
    }
    guia.paso('toca'); mueve(i);
  });
  const chips = [...raiz.querySelectorAll('[data-nivel]')];
  function elige(n) { nivel = n; try { localStorage.setItem('aw-nivel', n); } catch { } chips.forEach(c => c.setAttribute('aria-pressed', +c.dataset.nivel === n)); }
  chips.forEach(c => c.addEventListener('click', () => elige(+c.dataset.nivel)));
  elige(nivel);
  $('aw-salir').addEventListener('click', sal);
  $('aw-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  const bMudo = $('aw-mudo'); bMudo.classList.toggle('callado', mudo);
  bMudo.addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('aw-mudo', mudo ? '1' : '0'); } catch { } bMudo.classList.toggle('callado', mudo); audio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  addEventListener('keydown', e => { if (fase !== 'fuera' && (e.key === 'p' || e.key === 'Escape')) pausa(fase === 'juego'); });
  $('aw-jugar').addEventListener('click', () => { audio(); abre(); });

  window.Awale = {
    empezar: semilla => abre(semilla),
    puntos: () => (st ? M.puntos(st) : 0),
    partida: () => st,
    repinta: () => pinta(),
    estado: () => (st ? { fase, turno: st.turno, ocupado, granero: st.granero.slice(), estado: st.estado } : null),
  };
  try { const p = JSON.parse(localStorage.getItem(PENDIENTE)); if (p) manda1(p, 1).then(r => { if (r) localStorage.removeItem(PENDIENTE); }); } catch { }
  const q = new URLSearchParams(location.search);
  if (q.has('semilla')) abre(+q.get('semilla') | 0);
})();
