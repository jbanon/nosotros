// «Croquetas al vapor» (Briska por el mundo · China): el juego en el móvil. El motor (croquetas-motor.js) lleva las reglas y
// croquetas-pinta.js, el dibujo; aquí van el bucle, los mandos, el sonido, los carteles y el aviso al servidor de cada pantalla pasada.
(() => {
  const M = window.CroquetasMotor, P = window.CroquetasPinta, AJ = M.AJ;
  const caja = document.getElementById('cq');
  if (!caja || !M || !P) return;
  const $ = id => document.getElementById(id);
  const niveles = JSON.parse($('cq-datos').textContent).pantallas;
  const pantalla = $('cq-pantalla'), lienzo = $('cq-canvas'), c = lienzo.getContext('2d'), cartel = $('cq-cartel');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[k]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const TOTAL_H = P.H + P.SUELO;
  let pasadas = +caja.dataset.pasadas || 0, cambio = false;
  const PRUEBA = +caja.dataset.prueba || niveles.length;   // con estas pantallas se supera la prueba; las demás son el camino largo

  // ---------- miniaturas de la lista ----------
  for (const m of document.querySelectorAll('canvas[data-fondo]')) {
    const k = m.width / P.W, g = m.getContext('2d');
    g.scale(k, k); g.translate(0, -(TOTAL_H - m.height / k)); P.fondo(g, m.dataset.fondo);
  }

  // ---------- Briska ----------
  const perra = new Image(); perra.src = caja.dataset.briska || '';

  // ---------- sonido: campanitas en escala pentatónica ----------
  let AC = null, mudo = localStorage.getItem('cq-mudo') === '1';
  const NOTAS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  function nota(f, dur = .16, tipo = 'sine', vol = .12, cuando = 0, hasta = null) {
    if (mudo || !AC) return;
    const t = AC.currentTime + cuando, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  const SON = {
    tira: () => nota(700, .09, 'triangle', .06, 0, 1500),
    pum: s => { nota(NOTAS[4 - s] , .2, 'sine', .13); nota(NOTAS[4 - s] * 2, .1, 'triangle', .04); },
    bote: s => { if (s >= 2) nota(90 + s * 10, .07, 'sine', .05, 0, 60); },
    crac: () => { nota(220, .12, 'square', .05, 0, 90); },
    premio: () => { nota(NOTAS[2], .12, 'triangle', .1); nota(NOTAS[4], .12, 'triangle', .1, .08); nota(NOTAS[5], .2, 'triangle', .1, .16); },
    petardo: () => { for (let i = 0; i < 6; i++) nota(300 + Math.random() * 900, .06, 'square', .05, i * .05, 80); },
    escudo: () => { nota(NOTAS[5], .25, 'sine', .1, 0, NOTAS[1]); },
    ay: () => { nota(300, .32, 'sawtooth', .09, 0, 70); },
    ole: () => { [0, 1, 2, 4, 5].forEach((n, i) => nota(NOTAS[n], .22, 'triangle', .11, i * .1)); nota(NOTAS[6], .5, 'sine', .1, .5); },
    fin: () => { [4, 2, 1, 0].forEach((n, i) => nota(NOTAS[n] / 2, .3, 'triangle', .1, i * .16)); },
    cae: s => { nota(NOTAS[5], .3, 'sine', .08, 0, NOTAS[1] / (1 + s * .2)); },
    reloj: () => { nota(NOTAS[6], .05, 'square', .04); },
    gong: () => { nota(110, 1.4, 'sine', .16); nota(164, 1.1, 'sine', .07); nota(277, .7, 'triangle', .03); },
  };

  // ---------- estado ----------
  let st = null, nivel = null, fondo = null, fase = 'fuera';   // fuera | cartel | juego | pausa | final
  let raf = 0, antes = 0, acum = 0, reloj = 0, tiembla = 0;
  const mando = { izq: false, der: false, arr: false, aba: false, pide: -1 };
  let chispas = [], rotulos = [];

  function medidas() {
    const marco = lienzo.parentElement, k = Math.min(marco.clientWidth / P.W, marco.clientHeight / TOTAL_H), dpr = Math.min(3, window.devicePixelRatio || 1);
    lienzo.style.width = Math.floor(P.W * k) + 'px'; lienzo.style.height = Math.floor(TOTAL_H * k) + 'px';
    lienzo.width = Math.round(P.W * k * dpr); lienzo.height = Math.round(TOTAL_H * k * dpr);
    c.setTransform(lienzo.width / P.W, 0, 0, lienzo.height / TOTAL_H, 0, 0);
    if (nivel) pintaFondo();
  }
  function pintaFondo() {
    fondo = document.createElement('canvas'); fondo.width = lienzo.width; fondo.height = lienzo.height;
    const g = fondo.getContext('2d'); g.setTransform(lienzo.width / P.W, 0, 0, lienzo.height / TOTAL_H, 0, 0); P.fondo(g, nivel.id);
  }

  // ---------- HUD ----------
  const hud = { vidas: $('cq-vidas'), tiempo: $('cq-tiempo'), puntos: $('cq-puntos'), nombre: $('cq-nombre') };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let hudAntes = '', quedaAntes = -1;
  function pintaHud() {
    const clave = `${st.vidas}|${Math.floor(st.t)}|${st.puntos}`;
    if (clave === hudAntes) return;
    const queda = nivel.limite ? Math.max(0, Math.ceil(nivel.limite - st.t)) : 0;
    if (nivel.limite && fase === 'juego' && queda !== quedaAntes && queda <= 10 && queda > 0) SON.reloj();   // los últimos diez segundos, tic a tic
    hudAntes = clave; quedaAntes = queda;
    [...hud.vidas.children].forEach((f, i) => f.classList.toggle('apagado', i >= st.vidas));
    // contrarreloj: el marcador cuenta hacia atrás lo que queda
    hud.tiempo.textContent = nivel.limite ? 'quedan ' + mmss(queda) : mmss(st.t); hud.tiempo.classList.toggle('tarde', nivel.limite ? queda <= 15 : st.t > nivel.par);
    hud.puntos.textContent = (enReto ? base : 0) + st.puntos;
  }

  // ---------- efectos ----------
  function vapor(x, y, n, fuerza) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = fuerza * (.3 + Math.random()); chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: 3 + Math.random() * fuerza * .08, vida: .5 + Math.random() * .4, t: 0, tipo: 'vapor' }); }
  }
  function miga(x, y, n, col) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120; chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 1.5 + Math.random() * 2, vida: .5 + Math.random() * .3, t: 0, tipo: 'miga', col }); }
  }
  const NOMBRES = { doble: 'Palillo doble', gancho: 'Palillo con gancho', te: 'Té: todo despacio', farol: 'Farolillo protector', petardo: '¡Petardo!', vida: 'Un farolillo más' };
  function eventos() {
    for (const e of st.ev) {
      if (e.k === 'pum') { vapor(e.x, e.y, 5 + e.s * 3, 50 + e.s * 22); rotulos.push({ x: e.x, y: e.y, txt: '+' + AJ.PUNTOS[e.s], t: 0 }); SON.pum(e.s); }
      else if (e.k === 'bote') SON.bote(e.s);
      else if (e.k === 'tira') { mando.pide = -1; SON.tira(); }
      else if (e.k === 'crac') { miga(e.x, e.y + 6, 12, '#cfae66'); rotulos.push({ x: e.x, y: e.y, txt: '+' + AJ.ROMPE, t: 0 }); SON.crac(); }
      else if (e.k === 'cae') { vapor(e.x, 18, 8, 60); SON.cae(e.s); }
      else if (e.k === 'premio') { rotulos.push({ x: st.jug.x, y: st.jug.y - 52, txt: NOMBRES[e.tipo] || '', t: 0, gordo: true }); SON.premio(); }
      else if (e.k === 'petardo') { tiembla = .35; SON.petardo(); }
      else if (e.k === 'escudo') { vapor(st.jug.x, st.jug.y - 20, 10, 90); SON.escudo(); }
      else if (e.k === 'ay') { tiembla = .4; miga(st.jug.x, st.jug.y - 20, 10, '#f6e7c6'); SON.ay(); navigator.vibrate?.(80); }
    }
  }

  // ---------- dibujo ----------
  function pinta() {
    const t = reloj, j = st.jug;
    c.save();
    if (tiembla > 0) c.translate((Math.random() - .5) * 8 * tiembla, (Math.random() - .5) * 8 * tiembla);
    if (fondo) c.drawImage(fondo, 0, 0, P.W, TOTAL_H);
    if (st.te > 0) { c.fillStyle = `rgba(47,111,115,${.16 * Math.min(1, st.te)})`; c.fillRect(0, 0, P.W, TOTAL_H); }
    for (const p of st.tablas) P.tabla(c, p);
    for (const e of st.escaleras) P.escalera(c, e);
    for (const l of st.lluvia) if (l.a - st.t < AJ.AVISO) P.vaporera(c, l.x, AJ.R[l.s], 1 - (l.a - st.t) / AJ.AVISO, t);
    for (const p of st.palillos) P.palillo(c, p, p.pie - 6, t);
    for (const q of st.premios) P.ayuda(c, q.tipo, q.x, q.y, AJ.PREMIO.r, t, q.suelo && q.vida < 2);
    // Briska
    const alto = 54, ancho = perra.naturalWidth ? alto * perra.naturalWidth / perra.naturalHeight : 40, pies = j.y, trepa = !!j.esc && mando.arr !== mando.aba && fase === 'juego';
    const anda = (trepa || (!j.esc && mando.izq !== mando.der)) && fase === 'juego';
    if (!j.esc) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(j.x, pies + 1, 15, 3.5, 0, 0, Math.PI * 2); c.fill(); }
    if (j.escudo) { P.halo(c, j.x, pies - 24, 44, 'rgba(255,150,80,.55)'); c.strokeStyle = 'rgba(214,60,40,.8)'; c.lineWidth = 1.6; c.setLineDash([4, 4]); c.lineDashOffset = -t * 20; c.beginPath(); c.arc(j.x, pies - 24, 27, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
    P.halo(c, j.x, pies - 24, 36, 'rgba(255,238,205,.5)');   // un poco de luz detrás: Briska es negra y hay fondos oscuros
    if (!(j.invul > 0 && Math.floor(t * 12) % 2)) {
      c.save(); c.translate(j.x, pies + 3 - (anda ? Math.abs(Math.sin(t * 16)) * 2.5 : 0)); c.scale(j.mira < 0 ? -1 : 1, 1); if (anda) c.rotate(Math.sin(t * 16) * .05);
      if (perra.naturalWidth) c.drawImage(perra, -ancho / 2, -alto, ancho, alto);
      else { c.fillStyle = '#1c1a17'; c.fillRect(-10, -30, 20, 30); }
      c.restore();
    }
    for (const b of st.bolas) P.croqueta(c, b.x, b.y, AJ.R[b.s], b.x / AJ.R[b.s]);
    for (const k of chispas) {
      const u = k.t / k.vida;
      if (k.tipo === 'vapor') { c.fillStyle = `rgba(255,255,255,${.6 * (1 - u)})`; c.beginPath(); c.arc(k.x, k.y, k.r * (1 + u * 2.2), 0, Math.PI * 2); c.fill(); }
      else { c.fillStyle = k.col; c.globalAlpha = 1 - u; c.fillRect(k.x - k.r / 2, k.y - k.r / 2, k.r, k.r); c.globalAlpha = 1; }
    }
    c.textAlign = 'center';
    for (const r of rotulos) {
      const u = r.t / (r.gordo ? 1.3 : .8);
      c.globalAlpha = 1 - u * u; c.font = `800 ${r.gordo ? 13 : 12}px Nunito, system-ui, sans-serif`;
      const x = Math.max(60, Math.min(P.W - 60, r.x));
      c.lineWidth = 3; c.strokeStyle = 'rgba(40,20,10,.8)'; c.strokeText(r.txt, x, r.y - u * 26); c.fillStyle = r.gordo ? '#ffe9a6' : '#fff'; c.fillText(r.txt, x, r.y - u * 26);
    }
    c.globalAlpha = 1;
    // lo que lleva puesto, arriba a la izquierda
    let x = 16;
    for (const [tipo, si] of [['doble', j.doble], ['gancho', j.gancho], ['farol', j.escudo], ['te', st.te > 0]]) if (si) { P.ayuda(c, tipo, x, 16, 9, 0, tipo === 'te' && st.te < 1.5 && Math.floor(t * 8) % 2); x += 24; }
    c.restore();
  }

  // ---------- bucle ----------
  function tic(ahora) {
    if (fase === 'fuera') return;
    raf = requestAnimationFrame(tic);
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; reloj += dt;
    if (fase === 'juego') {
      acum += dt;
      while (acum >= AJ.DT && st.estado === 'jugando') {
        M.paso(st, { izq: mando.izq, der: mando.der, arr: mando.arr, aba: mando.aba, tira: mando.pide >= 0 && reloj - mando.pide < .16 });
        eventos(); acum -= AJ.DT;
      }
      pintaHud();
      if (st.estado !== 'jugando') { if (enReto) sigueReto(); else final(); }
    }
    if (tiembla > 0) tiembla -= dt;
    for (const k of chispas) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.tipo === 'miga') k.vy += 500 * dt; else { k.vx *= .94; k.vy *= .94; } }
    chispas = chispas.filter(k => k.t < k.vida);
    for (const r of rotulos) r.t += dt;
    rotulos = rotulos.filter(r => r.t < (r.gordo ? 1.3 : .8));
    pinta();
  }

  // ---------- el reto en vivo (reto-vivo.js): oleadas sin fin, sin carteles ni premios ----------
  let enReto = null, pideSalir = null, semillaReto = 0, oleada = 0, base = 0;
  function monta(n) {
    const antes = st, pasadasYa = n - 1;
    nivel = M.oleada(n, semillaReto); nivel.nombre = 'Oleada ' + n; nivel.par = 999;
    nivel.id = niveles[pasadasYa % niveles.length].id; oleada = n;
    st = M.crear(nivel); hudAntes = '';
    if (antes) { st.jug.x = antes.jug.x; st.jug.mira = antes.jug.mira; st.lento = antes.lento; }
    st.jug.invul = 1.5; hud.nombre.textContent = nivel.nombre;
    mando.pide = -1; medidas(); pintaHud();
  }
  function sigueReto() {
    if (st.estado === 'ganada') {
      base += st.puntos + 100 * oleada; const vidas = st.vidas; SON.ole(); monta(oleada + 1); st.vidas = vidas;
      rotulos.push({ x: P.W / 2, y: 120, txt: `¡Oleada ${oleada}! +${100 * (oleada - 1)}`, t: 0, gordo: true });
    } else { base += st.puntos; st.puntos = 0; fase = 'final'; SON.fin(); enReto(); }
  }

  // ---------- carteles ----------
  // Los botones van en un pie que no se va con el desplazamiento: con una Briska nueva el cartel no cabe y se quedaban debajo, sin verse.
  function muestra(html) {
    cartel.innerHTML = html; cartel.hidden = false;
    const bs = [...cartel.children].filter(x => x.tagName === 'BUTTON'); if (bs.length) { const d = document.createElement('div'); d.className = 'cq-acciones'; cartel.append(d); d.append(...bs); } cartel.scrollTop = 0;
    cartel.querySelector('button')?.focus({ preventScroll: true });
  }
  const estrellas = (n, anim) => `<p class="cq-estrellas ${anim ? 'anim' : ''}" aria-label="${n} de 3 estrellas">${[1, 2, 3].map(i => `<span class="${i <= n ? 'si' : ''}">★</span>`).join('')}</p>`;

  function abre(n) {
    nivel = niveles.find(x => x.n === n); if (!nivel) return;
    audio();
    st = M.crear(nivel); chispas = []; rotulos = []; acum = 0; tiembla = 0; hudAntes = ''; mando.izq = mando.der = mando.arr = mando.aba = false; mando.pide = -1;
    const conEscalera = !!nivel.escaleras?.length;
    pantalla.classList.toggle('cq-con-escalera', conEscalera);   // los botones ▲ ▼ solo salen donde hay por dónde subir
    pantalla.hidden = false; document.body.classList.add('cq-jugando');
    hud.nombre.textContent = `${nivel.n} · ${nivel.nombre}`;
    medidas(); pintaHud();
    fase = 'cartel';
    muestra(`<p class="cq-sobre">Pantalla ${nivel.n} de ${niveles.length}</p><h2>${esc(nivel.nombre)}</h2><p class="cq-frase">${esc(nivel.frase)}</p>
      ${nivel.limite ? `<p class="cq-aviso">Contrarreloj: tienes <b>${nivel.limite} segundos</b>.</p>` : ''}${conEscalera ? '<p class="cq-aviso">Con <b>▲</b> y <b>▼</b> se sube y se baja por la escalera. En la escalera no se tira.</p>' : ''}${nivel.lluvia?.length ? '<p class="cq-aviso">Caen más del cielo: la <b>vaporera</b> avisa por dónde.</p>' : ''}
      <p class="cq-meta">Segunda estrella: en menos de <b>${nivel.par} s</b>. Tercera: sin un solo croquetazo.</p>
      <button type="button" class="mu-boton" data-ir="empieza">¡A por ellas!</button>`);
    cancelAnimationFrame(raf); antes = performance.now(); raf = requestAnimationFrame(tic);
  }
  function empieza() { cartel.hidden = true; fase = 'juego'; antes = performance.now(); SON.gong(); }
  function pausa(si) {
    if (enReto) return;
    if (si && fase === 'juego') { fase = 'pausa'; mando.izq = mando.der = mando.arr = mando.aba = false; muestra(`<h2>Pausa</h2><p class="cq-frase">Las croquetas esperan. Flotando. Con muy mala cara.</p><button type="button" class="mu-boton" data-ir="sigue">Seguir</button><button type="button" class="cq-otro" data-ir="repite">Empezar de nuevo</button><button type="button" class="cq-otro" data-ir="salir">Salir</button>`); }
    else if (!si && fase === 'pausa') { cartel.hidden = true; fase = 'juego'; antes = performance.now(); }
  }
  function sal() {
    if (enReto) return pideSalir?.();
    fase = 'fuera'; cancelAnimationFrame(raf); pantalla.hidden = true; cartel.hidden = true; document.body.classList.remove('cq-jugando');
    if (cambio) location.reload();
  }

  const SHI = [
    '«Las croquetas, tres. La cachorra, cero. Otra vez.»',
    '«Pasada está. Con dignidad, lo que se dice dignidad… otro día.»',
    '«Bien. He visto piedras más lentas. Yo, por ejemplo.»',
    '«Impecable. No pienso repetirlo.»',
  ];
  async function final() {
    fase = 'final'; mando.izq = mando.der = mando.arr = mando.aba = false;
    if (st.estado === 'perdida') {
      SON.fin();
      const sinTiempo = st.vidas > 0;   // con farolillos encendidos, lo que se ha acabado es el tiempo
      muestra(`<p class="cq-sobre">${esc(nivel.nombre)}</p><h2>${sinTiempo ? 'Se acabó el incienso' : 'Croquetazo final'}</h2><p class="cq-frase">${sinTiempo ? '«El tiempo no espera a nadie. Yo sí, pero yo soy de piedra.»' : SHI[0]}</p>
        <button type="button" class="mu-boton" data-ir="repite">Otra vez</button><button type="button" class="cq-otro" data-ir="salir">Salir</button>`);
      return;
    }
    SON.ole();
    for (let i = 0; i < 40; i++) miga(Math.random() * P.W, 40 + Math.random() * 120, 1, ['#f6c343', '#c62f25', '#7fd3b5', '#fff4dc'][i % 4]);
    const seg = st.t, golpes = st.golpes, puntos = M.puntosFinales(nivel, st), e = M.estrellas(nivel, seg, golpes), n = nivel.n;
    const pinta = (extra, guardado, arriba = '') => muestra(`<p class="cq-sobre">${esc(nivel.nombre)}</p><h2>¡Pantalla superada!</h2>${arriba}${estrellas(e, !guardado)}
      <ul class="cq-cuenta"><li class="si">Pasada</li><li class="${seg <= nivel.par ? 'si' : ''}">${mmss(Math.ceil(seg))} <small>(había ${nivel.par} s)</small></li><li class="${golpes === 0 ? 'si' : ''}">${golpes === 0 ? 'Ni un croquetazo' : golpes === 1 ? '1 croquetazo' : golpes + ' croquetazos'}</li></ul>
      <p class="cq-puntos"><b>${puntos}</b> puntos</p><p class="cq-frase">${SHI[e]}</p>${extra}`);
    pinta('<p class="cq-meta">Apuntando en el pasaporte…</p>', false);
    const r = await manda({ n, seg, golpes, puntos });
    if (r) { cambio = true; pasadas = Math.max(pasadas, n); }
    if (fase === 'fuera') { if (r) location.reload(); return; }   // salió antes de que contestara el servidor: la lista se pone al día
    if (fase !== 'final' || nivel.n !== n) return;
    if (!r) { pinta(`<p class="cq-meta mal">No se ha podido apuntar (¿sin conexión?).</p><button type="button" class="mu-boton" data-ir="reenvia">Reintentar</button><button type="button" class="cq-otro" data-ir="salir">Salir sin apuntar</button>`, true); pendiente = { n, seg, golpes, puntos }; return; }
    apuntada(r, pinta);
  }
  let pendiente = null;
  function apuntada(r, pinta) {
    cambio = true; pasadas = Math.max(pasadas, nivel.n);
    const nuevas = (r.briskas || []).map(b => `<div class="cq-briska">${b.img ? `<img src="${esc(b.img)}" alt="" />` : ''}<p><small>¡Briska nueva!</small><b>${esc(b.nombre)}</b><span>${esc(b.frase)}</span></p></div>`).join('');
    const hay = nivel.n < niveles.length;
    const hito = nivel.n === PRUEBA && r.superada ? `<p class="cq-meta">Prueba de los reflejos, <b>superada</b>.${hay ? ' Quedan ' + (niveles.length - PRUEBA) + ' pantallas más, por si te has quedado con hambre.' : ''}</p>`
      : !hay ? `<p class="cq-meta">Las ${niveles.length} pantallas. ${r.estrellasTotal} estrellas de ${niveles.length * 3}.</p>` : '';
    pinta(`${hito}
      ${hay ? '<button type="button" class="mu-boton" data-ir="sigue-pantalla">Siguiente pantalla</button>' : '<button type="button" class="mu-boton" data-ir="salir">Volver con el maestro</button>'}
      <button type="button" class="cq-otro" data-ir="repite">Repetir esta</button>${hay ? '<button type="button" class="cq-otro" data-ir="salir">Salir</button>' : ''}`, true, nuevas);   // la Briska nueva, arriba: que se vea aunque el cartel no quepa entero
    if (nuevas) SON.premio();
    if (r.dado) setTimeout(() => window.dadoBriska?.(r.dado), 1600);
  }
  async function manda(m) {
    for (let k = 0; k < 2; k++) {
      try {
        const r = await fetch('/Mundo/Croquetas?handler=Pasada', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify(m) });
        if (r.ok) return await r.json();
        if (r.status >= 400 && r.status < 500) return null;
      } catch { /* se reintenta */ }
      await new Promise(t => setTimeout(t, 1200));
    }
    return null;
  }

  cartel.addEventListener('click', async e => {
    const ir = e.target.closest('[data-ir]')?.dataset.ir; if (!ir) return;
    if (ir === 'empieza') empieza();
    else if (ir === 'sigue') pausa(false);
    else if (ir === 'salir') sal();
    else if (ir === 'repite') abre(nivel.n);
    else if (ir === 'sigue-pantalla') abre(nivel.n + 1);
    else if (ir === 'reenvia' && pendiente) { e.target.disabled = true; const p = pendiente; const r = await manda(p); if (r) { pendiente = null; reFinal(r, p); } else e.target.disabled = false; }
  });
  function reFinal(r, p) {
    const e = M.estrellas(nivel, p.seg, p.golpes);
    apuntada(r, (extra, _, arriba = '') => muestra(`<p class="cq-sobre">${esc(nivel.nombre)}</p><h2>¡Pantalla superada!</h2>${arriba}${estrellas(e, false)}<p class="cq-puntos"><b>${p.puntos}</b> puntos</p><p class="cq-frase">${SHI[e]}</p>${extra}`));
  }

  // ---------- mandos ----------
  // Cada dedo pulsa el botón que tiene debajo en cada momento: se puede deslizar el pulgar de ◀ a ▶ sin levantarlo
  // (el navegador captura el toque en el primer botón, así que se suelta la captura y se mira qué hay debajo al moverse).
  const botones = [...pantalla.querySelectorAll('[data-mando]')], dedos = new Map();
  const debajo = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-mando]')?.dataset.mando || null;
  function mandos() {
    const v = new Set(dedos.values());
    mando.izq = v.has('izq'); mando.der = v.has('der'); mando.arr = v.has('arr'); mando.aba = v.has('aba');
    for (const b of botones) b.classList.toggle('pulsado', v.has(b.dataset.mando));
  }
  function toca(e, k) {
    if (dedos.get(e.pointerId) === k) return;
    if (k) dedos.set(e.pointerId, k); else dedos.delete(e.pointerId);
    if (k === 'tira') mando.pide = reloj;
    mandos();
  }
  const zona = pantalla.querySelector('.cq-mandos');
  zona.addEventListener('pointerdown', e => { const k = debajo(e); if (!k) return; e.preventDefault(); audio(); try { e.target.releasePointerCapture(e.pointerId); } catch { /* sin captura */ } toca(e, k); });
  pantalla.addEventListener('pointermove', e => { if (dedos.has(e.pointerId)) toca(e, debajo(e)); });
  for (const x of ['pointerup', 'pointercancel']) window.addEventListener(x, e => { if (dedos.has(e.pointerId)) toca(e, null); });
  zona.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (fase === 'fuera') return;
    if (e.key === 'ArrowLeft' || e.key === 'a') mando.izq = true;
    else if (e.key === 'ArrowRight' || e.key === 'd') mando.der = true;
    else if (nivel?.escaleras?.length && (e.key === 'ArrowUp' || e.key === 'w')) mando.arr = true;   // donde hay escalera, la flecha de arriba es para subir
    else if (e.key === 'ArrowDown' || e.key === 's') mando.aba = true;
    else if (e.key === ' ' || e.key === 'ArrowUp') { if (fase === 'juego') { if (!e.repeat) mando.pide = reloj; } else if (fase === 'cartel') empieza(); else return; }   // en pausa y al final, el espacio es del botón enfocado
    else if (e.key === 'p' || e.key === 'P') pausa(fase === 'juego');
    else if (e.key === 'Escape') { if (fase === 'juego') pausa(true); else if (fase !== 'final') sal(); }
    else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'a') mando.izq = false; else if (e.key === 'ArrowRight' || e.key === 'd') mando.der = false; else if (e.key === 'ArrowUp' || e.key === 'w') mando.arr = false; else if (e.key === 'ArrowDown' || e.key === 's') mando.aba = false; });
  $('cq-pausa').addEventListener('click', () => pausa(fase === 'juego'));
  $('cq-salir').addEventListener('click', () => { if (fase === 'juego' && !enReto) pausa(true); else sal(); });
  const bMudo = $('cq-mudo');
  const pintaMudo = () => { bMudo.classList.toggle('callado', mudo); bMudo.setAttribute('aria-pressed', mudo); };
  bMudo.addEventListener('click', () => { mudo = !mudo; localStorage.setItem('cq-mudo', mudo ? '1' : '0'); pintaMudo(); audio(); });
  pintaMudo();
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); });
  window.addEventListener('resize', () => { if (fase !== 'fuera') medidas(); });

  window.RetoJuego = {
    empezar: (semilla, alMorir) => {
      abre(1); enReto = alMorir; semillaReto = semilla; base = 0; st = null; monta(1); cartel.hidden = true; fase = 'juego'; antes = performance.now(); acum = 0; SON.gong();
    },
    revive: () => { monta(oleada); mando.izq = mando.der = mando.arr = mando.aba = false; fase = 'juego'; antes = performance.now(); acum = 0; },
    puntos: () => base + (st ? st.puntos : 0),
    ralentizar: seg => { if (st && fase === 'juego') st.lento = seg; },
    para: () => { fase = 'pausa'; },
    pantalla: () => pantalla,
    alSalir: f => { pideSalir = f; },
  };

  for (const b of document.querySelectorAll('[data-pantalla]')) b.addEventListener('click', () => { if (+b.dataset.pantalla <= pasadas + 1) abre(+b.dataset.pantalla); });
})();
