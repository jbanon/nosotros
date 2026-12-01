// El caso de la estrella robada: capítulos con decisión + tarjeta de rasca (pista y, a veces, mini-vale),
// cuaderno de detective con sospechosos que se tachan, y acusación final que abre la carta de Javi.
(() => {
  const D = JSON.parse(document.getElementById('mi-datos')?.textContent || '{}');
  const R = document.getElementById('mi');
  if (!R || !D.capitulos) return;
  const $ = s => R.querySelector(s);
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';
  const q = D.fecha ? `&fecha=${D.fecha}` : '';
  const post = async (h, body) => {
    const r = await fetch(`/Misterio?handler=${h}${q}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: JSON.stringify(body || {}) });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  const esc = s => (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const parrafos = s => (s || '').split('\n').filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fechaLarga = f => { const [, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };
  const caps = D.capitulos;
  const tachados = new Set(D.tachados || []);
  const fallos = D.fallos || [];
  const hecho = c => c.acusacion ? !!D.final : c.op != null && c.rascado;

  // ---------- Sonido ----------
  let AC = null, ruido = null, rascando = null;
  const audio = () => {
    try {
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        ruido = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
        const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (AC.state === 'suspended') AC.resume();
    } catch { AC = null; }
  };
  const nota = (f, dur, vol, ret = 0) => {
    if (!AC) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  };
  const tachan = () => [783.99, 1046.5, 1318.5, 1568].forEach((f, i) => nota(f, 0.6, 0.18, i * 0.09));
  // Rascado: ruido filtrado cuyo volumen sigue a la velocidad del dedo
  function sonRascar(vel) {
    if (!AC) return;
    if (!rascando) {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.8; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
      rascando = { s, g };
    }
    rascando.g.gain.setTargetAtTime(Math.min(0.22, vel * 0.012), AC.currentTime, 0.03);
  }
  const callarRascar = () => { if (rascando) rascando.g.gain.setTargetAtTime(0, AC.currentTime, 0.05); };

  const confeti = () => {
    const colores = ['#facc15', '#f43f5e', '#34d399', '#60a5fa', '#f9a8d4', '#fff'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
    if (navigator.vibrate) navigator.vibrate([20, 40, 20, 40, 60]);
  };

  // ---------- Pestañas ----------
  R.querySelectorAll('.mi-pestanas button').forEach(b => b.addEventListener('click', () => {
    R.querySelectorAll('.mi-pestanas button').forEach(x => x.classList.toggle('activa', x === b));
    const v = b.dataset.vista;
    $('#mi-caso').hidden = v !== 'caso'; $('#mi-linea').hidden = v !== 'caso'; $('#mi-cuaderno').hidden = v !== 'cuaderno';
    if (v === 'cuaderno') pintaCuaderno();
  }));

  // ---------- Línea de capítulos ----------
  // Se abre el primer capítulo sin terminar (o el último publicado)
  let actual = (caps.find(c => !hecho(c)) || caps[caps.length - 1])?.n || 0;
  const disponible = c => caps.filter(x => x.n < c.n).every(hecho);
  function pintaLinea() {
    let h = '';
    for (let n = 1; n <= D.total; n++) {
      const c = caps.find(x => x.n === n);
      const cls = !c ? 'cerrado' : hecho(c) ? 'hecho' : disponible(c) ? 'nuevo' : 'cerrado';
      h += `<button type="button" class="mi-chip ${cls} ${n === actual ? 'actual' : ''}" data-n="${n}" ${c && disponible(c) ? '' : 'disabled'} aria-label="Capítulo ${n}">${cls === 'hecho' ? '✓' : cls === 'cerrado' ? '🔒' : n}</button>`;
    }
    $('#mi-linea').innerHTML = h;
    $('#mi-linea').querySelectorAll('.mi-chip:not([disabled])').forEach(b => b.addEventListener('click', () => { actual = +b.dataset.n; pintaLinea(); pintaCaso(); }));
  }

  // ---------- Capítulo ----------
  function pintaCaso() {
    const cont = $('#mi-caso');
    const c = caps.find(x => x.n === actual);
    if (!c) {
      cont.innerHTML = `<article class="mi-hoja"><p class="mi-cap">Expediente abierto</p><h2>Todavía no ha pasado nada…</h2>
        <p>Pero algo va a pasar. El primer capítulo llega el <b>${D.siguiente ? fechaLarga(D.siguiente.fecha) : 'pronto'}</b>.</p></article>`;
      return;
    }
    let h = `<article class="mi-hoja">
      <p class="mi-cap">Capítulo ${c.n} de ${D.total} · ${fechaLarga(c.fecha)}</p>
      <h2>${esc(c.titulo)}</h2>
      <div class="mi-texto">${parrafos(c.texto)}</div>`;
    if (c.acusacion) h += acusacionHtml(c);
    else if (c.op == null) {
      h += `<p class="mi-pregunta">${esc(c.pregunta)}</p><div class="mi-opciones">${c.opciones.map((o, i) => `<button type="button" class="mi-opcion" data-op="${i}"><span>${i === 0 ? '🅰️' : '🅱️'}</span>${esc(o)}</button>`).join('')}</div>`;
    } else {
      h += `<p class="mi-eleccion">Elegiste: <b>${esc(c.opciones[c.op])}</b></p>`;
      if (!c.rascado) h += `<p class="mi-rasca-ayuda">Rasca la tarjeta para descubrir qué pasa 👇</p>`;
      h += tarjetaHtml(c);
      h += `<div class="mi-resultado" ${c.rascado ? '' : 'hidden'}><p class="mi-cap">Lo que pasó</p>${parrafos(c.resultado)}</div>`;
    }
    h += `</article>`;
    if (hecho(c) && !c.acusacion) {
      const sig = caps.find(x => x.n === c.n + 1);
      h += sig ? `<button type="button" class="btn mi-btn" id="mi-sig">Siguiente capítulo ›</button>`
        : D.siguiente ? `<p class="mi-proximo">🕵️‍♀️ El capítulo ${D.siguiente.n} llega el <b>${fechaLarga(D.siguiente.fecha)}</b>. Mientras, repasa tu cuaderno.</p>` : '';
    }
    cont.innerHTML = h;
    cont.querySelectorAll('.mi-opcion').forEach(b => b.addEventListener('click', () => elegir(c, +b.dataset.op)));
    cont.querySelector('#mi-sig')?.addEventListener('click', () => { actual = c.n + 1; pintaLinea(); pintaCaso(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    if (c.op != null && !c.rascado) prepararRasca(c);
    cont.querySelector('.mi-canjear')?.addEventListener('click', () => canjear(c));
    if (c.acusacion) engancharAcusacion(c);
  }

  function extraHtml(c) {
    if (!c.extra) return '';
    if (c.extra.tipo === 'vale') {
      const canj = c.canjeado ? `<span class="mi-sello">Canjeado</span>` : (c.rascado ? `<button type="button" class="mi-canjear">Canjear</button>` : '');
      return `<div class="mi-extra vale"><span class="mi-extra-ico">🎟️</span><span><b>¡Premio!</b> ${esc(c.extra.texto)}</span>${canj}</div>`;
    }
    return `<div class="mi-extra"><span class="mi-extra-ico">😜</span><span>${esc(c.extra.texto)}</span></div>`;
  }
  const tarjetaHtml = c => `<div class="mi-tarjeta ${c.rascado ? 'rascada' : ''}">
      <div class="mi-fondo"><p class="mi-pista-tit">🔎 Pista</p><p class="mi-pista">${esc(c.pista)}</p>${extraHtml(c)}</div>
      ${c.rascado ? '' : '<canvas class="mi-lamina" aria-label="Tarjeta para rascar"></canvas>'}
    </div>`;

  async function elegir(c, op) {
    audio();
    R.querySelectorAll('.mi-opcion').forEach(b => b.disabled = true);
    try {
      const r = await post('Elegir', { n: c.n, op });
      Object.assign(c, { op: r.op, resultado: r.resultado, pista: r.pista, extra: r.extra });
      pintaCaso();
    } catch { R.querySelectorAll('.mi-opcion').forEach(b => b.disabled = false); alert('No se ha podido guardar. Prueba otra vez.'); }
  }

  // ---------- Rasca ----------
  function prepararRasca(c) {
    const cv = R.querySelector('.mi-lamina'), caja = cv.parentElement;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = caja.clientWidth, H = caja.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.scale(dpr, dpr);
    // Lámina dorada con brillo, estrellitas y el letrero
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#b7791f'); g.addColorStop(0.25, '#fde68a'); g.addColorStop(0.5, '#d69e2e'); g.addColorStop(0.75, '#fef3c7'); g.addColorStop(1, '#b7791f');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`; x.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); }
    x.font = '18px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let fy = 18; fy < H; fy += 38) for (let fx = (fy / 38 % 2) * 30 + 16; fx < W; fx += 60) { x.globalAlpha = 0.35; x.fillText('⭐', fx, fy); }
    x.globalAlpha = 1;
    x.fillStyle = 'rgba(120,53,15,.85)'; x.font = '900 22px Nunito, system-ui, sans-serif';
    x.fillText('RASCA AQUÍ', W / 2, H / 2 - 10);
    x.font = '700 13px Nunito, system-ui, sans-serif'; x.fillText('con el dedo, sin miedo', W / 2, H / 2 + 14);
    x.globalCompositeOperation = 'destination-out';
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 46;

    let ant = null, movs = 0, terminado = false;
    const punto = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    const raspa = (a, b) => { x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); };
    cv.addEventListener('pointerdown', e => { audio(); cv.setPointerCapture(e.pointerId); ant = punto(e); raspa(ant, { x: ant.x + 0.1, y: ant.y }); });
    cv.addEventListener('pointermove', e => {
      if (!ant || terminado) return;
      const p = punto(e);
      raspa(ant, p);
      sonRascar(Math.hypot(p.x - ant.x, p.y - ant.y) / Math.max(1, p.t - ant.t) * 16);
      // Virutas doradas que saltan
      if (Math.random() < 0.35) viruta(e.clientX, e.clientY);
      ant = p;
      if (++movs % 10 === 0 && limpio() > 0.5) acabar();
    });
    const suelta = () => { ant = null; callarRascar(); if (!terminado && limpio() > 0.5) acabar(); };
    cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);

    function limpio() {
      const d = x.getImageData(0, 0, cv.width, cv.height).data;
      let vacio = 0, total = 0;
      for (let i = 3; i < d.length; i += 4 * 24) { total++; if (d[i] < 40) vacio++; }
      return vacio / total;
    }
    async function acabar() {
      terminado = true; callarRascar();
      cv.classList.add('fuera'); tachan();
      setTimeout(() => cv.remove(), 700);
      c.rascado = true;
      caja.classList.add('rascada');
      R.querySelector('.mi-rasca-ayuda')?.remove();
      const res = R.querySelector('.mi-resultado');
      setTimeout(() => { res.hidden = false; res.classList.add('aparece'); }, 500);
      if (c.extra?.tipo === 'vale') { confeti(); const v = R.querySelector('.mi-extra.vale'); v.insertAdjacentHTML('beforeend', '<button type="button" class="mi-canjear">Canjear</button>'); v.querySelector('.mi-canjear').addEventListener('click', () => canjear(c)); }
      let guardado = false;
      for (let k = 0; k < 4 && !guardado; k++) { try { await post('Rascar', { n: c.n }); guardado = true; } catch { await new Promise(r => setTimeout(r, 1500)); } }
      if (!guardado) { c.rascado = false; alert('No se ha podido guardar el rasca (¿sin cobertura?). Recarga la página cuando tengas conexión.'); return; }
      pintaLinea();
      setTimeout(() => { if (c.n === actual) { const art = R.querySelector('.mi-hoja'); const sig = caps.find(k => k.n === c.n + 1); art.insertAdjacentHTML('afterend', sig ? `<button type="button" class="btn mi-btn" id="mi-sig">Siguiente capítulo ›</button>` : D.siguiente ? `<p class="mi-proximo">🕵️‍♀️ El capítulo ${D.siguiente.n} llega el <b>${fechaLarga(D.siguiente.fecha)}</b>. Pista apuntada en tu cuaderno.</p>` : ''); R.querySelector('#mi-sig')?.addEventListener('click', () => { actual = c.n + 1; pintaLinea(); pintaCaso(); window.scrollTo({ top: 0, behavior: 'smooth' }); }); } }, 900);
    }
  }
  function viruta(cx, cy) {
    const v = document.createElement('i'); v.className = 'mi-viruta';
    v.style.left = cx + 'px'; v.style.top = cy + 'px';
    v.style.setProperty('--dx', (Math.random() - 0.5) * 80 + 'px'); v.style.setProperty('--dy', (20 + Math.random() * 60) + 'px');
    document.body.appendChild(v); setTimeout(() => v.remove(), 700);
  }

  async function canjear(c) {
    if (!confirm('¿Canjear este vale ahora? A Javi le llegará el aviso.')) return;
    try { const r = await post('Canjear', { n: c.n }); c.canjeado = r.canjeado; pintaCaso(); if (!$('#mi-cuaderno').hidden) pintaCuaderno(); }
    catch { alert('No se ha podido canjear. Prueba otra vez.'); }
  }

  // ---------- Acusación ----------
  function acusacionHtml(c) {
    if (D.final) return `<div class="mi-final">${parrafos(D.final)}</div>` + cartaHtml();
    const ultimo = fallos[fallos.length - 1];
    let h = '';
    if (ultimo) h += `<div class="mi-fallo"><p class="mi-cap">Veredicto: ${esc(nombre(ultimo.id))}</p>${parrafos(ultimo.texto)}<p class="mi-reintenta">Repasa tu cuaderno y vuelve a intentarlo.</p></div>`;
    h += `<p class="mi-pregunta">${esc(c.pregunta)}</p><div class="mi-acusados">${D.sospechosos.map(s => {
      const fallado = fallos.some(f => f.id === s.id);
      return `<button type="button" class="mi-acusa ${fallado ? 'fallado' : ''}" data-id="${s.id}" ${fallado ? 'disabled' : ''}><span class="mi-emoji">${s.emoji}</span>${esc(s.nombre)}</button>`;
    }).join('')}</div>`;
    return h;
  }
  const nombre = id => D.sospechosos.find(s => s.id === id)?.nombre || id;
  const cartaHtml = () => D.carta == null ? '' : `<div class="mi-sobre" id="mi-sobre"><button type="button" class="mi-sobre-btn" id="mi-abrir">💌<span>Abrir la carta</span></button>
      <div class="mi-carta" hidden>${D.carta ? parrafos(D.carta) : '<p><i>(Javi todavía está escribiendo esta carta. Vuelve pronto.)</i></p>'}<p class="mi-firma">Javi ♥</p></div></div>`;
  function engancharAcusacion(c) {
    R.querySelectorAll('.mi-acusa:not([disabled])').forEach(b => b.addEventListener('click', async () => {
      if (!confirm(`¿Acusas a ${nombre(b.dataset.id)}? Una inspectora no se retracta.`)) return;
      audio();
      try {
        const r = await post('Acusar', { id: b.dataset.id });
        if (r.ok) { D.final = r.texto; D.carta = r.carta ?? ''; tachan(); confeti(); }
        else { fallos.push({ id: b.dataset.id, texto: r.texto }); tachados.add(b.dataset.id); nota(220, 0.5, 0.15); }
        pintaLinea(); pintaCaso();
        R.querySelector('.mi-final, .mi-fallo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch { alert('No se ha podido guardar. Prueba otra vez.'); }
    }));
    R.querySelector('#mi-abrir')?.addEventListener('click', e => {
      const s = R.querySelector('#mi-sobre'); s.classList.add('abierto'); e.currentTarget.remove();
      s.querySelector('.mi-carta').hidden = false; tachan();
    });
  }

  // ---------- Cuaderno ----------
  function pintaCuaderno() {
    const pistas = caps.filter(c => c.rascado && c.pista);
    const vales = caps.filter(c => c.rascado && c.extra?.tipo === 'vale');
    let h = `<article class="mi-hoja cuaderno"><p class="mi-cap">Sospechosos</p><p class="mi-ayuda">Toca a un sospechoso para descartarlo (o para volver a sospechar).</p>
      <div class="mi-sospechosos">${D.sospechosos.map(s => `<button type="button" class="mi-sosp ${tachados.has(s.id) ? 'tachado' : ''}" data-id="${s.id}">
        <span class="mi-emoji">${s.emoji}</span><b>${esc(s.nombre)}</b><small>${esc(s.ficha)}</small><span class="mi-descartado">DESCARTADO</span></button>`).join('')}</div></article>`;
    h += `<article class="mi-hoja cuaderno"><p class="mi-cap">Pistas</p>${pistas.length ? `<ol class="mi-pistas">${pistas.map(c => `<li><small>Cap. ${c.n} · ${esc(c.titulo)}</small>${esc(c.pista)}</li>`).join('')}</ol>` : '<p class="mi-ayuda">Aún no tienes pistas. Rasca, inspectora, rasca.</p>'}</article>`;
    if (vales.length) h += `<article class="mi-hoja cuaderno"><p class="mi-cap">Premios</p>${vales.map(c => extraHtml(c).replace('class="mi-canjear"', `class="mi-canjear" data-n="${c.n}"`)).join('')}</article>`;
    const cont = $('#mi-cuaderno');
    cont.innerHTML = h;
    cont.querySelectorAll('.mi-sosp').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.id;
      if (tachados.has(id)) tachados.delete(id); else tachados.add(id);
      b.classList.toggle('tachado', tachados.has(id));
      clearTimeout(pintaCuaderno.t);
      pintaCuaderno.t = setTimeout(() => post('Tachar', { ids: [...tachados] }).catch(() => { }), 600);
    }));
    cont.querySelectorAll('.mi-canjear').forEach(b => b.addEventListener('click', () => canjear(caps.find(c => c.n === +b.dataset.n))));
  }

  pintaLinea();
  pintaCaso();
})();
