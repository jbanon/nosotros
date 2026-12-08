// La Ruta de Briska: cliente. El servidor (Services/Ruta.cs) es el árbitro: al conectar manda «estado» (vista completa) y después
// solo eventos («evs»: deltas + un «sync» con puntos, totales y turno). Aquí se mantiene E a partir de ellos y se pinta solo lo que cambia.
// Los datos fijos (mapa, misiones, personajes, frases) vienen en el <script id="ru-datos"> de la página (Seed/ruta.json).
(() => {
  const R = document.getElementById('ru');
  if (!R) return;
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('ru-datos').textContent);
  const YO_ID = +R.dataset.yo, NR = 5;
  const token = document.querySelector('input[name=__RequestVerificationToken]')?.value || '';
  const post = (handler, body) => fetch('/Juegos/Ruta?handler=' + handler, { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token }, body: body == null ? '' : JSON.stringify(body) }).catch(() => { });
  const enviar = m => post('Enviar', m);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const frase = (k, v = {}) => (D.frases[k] ? azar(D.frases[k]) : '').replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const REC = D.recursos, LUG = D.lugares, MIS = D.misiones, PER = Object.fromEntries(D.personajes.map(p => [p.id, p]));
  const IDX = Object.fromEntries(LUG.map((l, i) => [l.id, i]));
  const SEN = D.sendas.map(([a, b]) => [IDX[a], IDX[b]].sort((x, y) => x - y));
  const SIDX = new Map(SEN.map((s, i) => [s[0] * 100 + s[1], i]));
  const senda = (a, b) => SIDX.get(Math.min(a, b) * 100 + Math.max(a, b));
  const sendasDe = l => LUG[l].vecinos.map(v => senda(l, IDX[v]));
  const RI = Object.fromEntries(REC.map((r, i) => [r.id, i]));
  const coste = c => REC.map(r => c[r.id] || 0);
  const RG = D.reglas, C = { senda: coste(RG.costes.senda), camp: coste(RG.costes.campamento), casa: coste(RG.costes.casa) };
  const COLOR_REC = ['var(--ru-cro)', 'var(--ru-hue)', 'var(--ru-lan)', 'var(--ru-pal)', 'var(--ru-pel)'];
  const costeTxt = c => c.map((n, i) => REC[i].emoji.repeat(n)).join('');
  const recsTxt = c => c.map((n, i) => n ? `${n} ${REC[i].emoji}` : '').filter(Boolean).join(' · ');

  let E = null, modo = null, vistaFase = null, sel = -1;
  const yo = () => E.yo;
  const J = i => E.jugadores[i];
  const col = i => PER[J(i)?.personaje]?.color || '#999';
  const nombre = i => J(i)?.nombre || '';
  const miTurno = () => E.fase === 'turno' && E.turno === yo();
  const reglas = () => E.jugadores.length === 2 ? { ...RG, ...D.reglasDos } : RG;

  // ---------- Reglas en el cliente (solo para enseñar qué se puede; el servidor manda) ----------
  const llega = (j, l) => E.campEn[l] === j || sendasDe(l).some(s => E.sendaDe[s] === j);
  const paga = (c, r = E.mano.r) => c.every((n, i) => r[i] >= n);
  const sendaPosible = (j, s) => E.sendaDe[s] === -1 && J(j).sendas.length < RG.maximos.sendas && (llega(j, SEN[s][0]) || llega(j, SEN[s][1]));
  const campPosible = (j, l) => E.campEn[l] === -1 && J(j).camps.length < RG.maximos.campamentos && sendasDe(l).some(s => E.sendaDe[s] === j);
  const casaPosible = (j, l) => E.campEn[l] === j && !J(j).casas.includes(l) && J(j).casas.length < RG.maximos.casas;
  const sendaGratis = () => E.mano.gratis > 0 || (PER[J(yo()).personaje].poder === 'intrepida' && E.mano.poder < 1);
  const tasa = r => PER[J(yo()).personaje].poder === 'cifras' || J(yo()).camps.some(l => LUG[l].tienda && RI[LUG[l].recurso] === r) ? RG.tienda : RG.banco;
  const misionPosible = m => llega(yo(), IDX[MIS[m].lugar]) && paga(coste(MIS[m].coste));

  // ---------- Sala ----------
  function pintaSala() {
    $('ru-sala').hidden = false; $('ru-partida').hidden = true; $('ru-hoja').hidden = true; $('ru-capa').hidden = true;
    window.pintaMesas?.($('ru-mesas'), E, YO_ID, n => post('Cambiar&mesa=' + n));
    $('ru-sala-jugs').innerHTML = E.jugadores.map((j, i) => `<span class="ru-chip ${j.listo ? 'listo' : ''} ${j.conectado ? '' : 'off'}" style="--c:${col(i)}"><i class="ru-punto"></i>${esc(j.nombre)} <small>${PER[j.personaje]?.emoji || ''}</small></span>`).join('')
      + (E.jugadores.length < E.maximo ? `<span class="ru-chip" style="opacity:.6">+ sitio libre</span>` : '');
    const mio = J(yo()).personaje;
    $('ru-pers').innerHTML = D.personajes.map(p => {
      const quien = E.jugadores.find(j => j.personaje === p.id);
      const ocupado = quien && quien.personaje !== mio;
      return `<button type="button" class="ru-per ${p.id === mio ? 'mio' : ''} ${ocupado ? 'ocupado' : ''}" data-p="${p.id}" style="--c:${p.color}" ${ocupado ? 'disabled' : ''}>
        <b>${p.emoji} ${esc(p.nombre)}</b>${ocupado ? `<span class="ru-quien">${esc(quien.nombre)}</span>` : p.id === mio ? '<span class="ru-quien">tú</span>' : ''}<small><b style="display:inline">${esc(p.poderNombre)}.</b> ${esc(p.poderDesc)}</small></button>`;
    }).join('');
    const yoL = J(yo()).listo, n = E.jugadores.length;
    const b = $('ru-listo'); b.textContent = yoL ? 'Esperando a los demás…' : '¡Estoy listo!'; b.classList.toggle('esperando', yoL);
    $('ru-estado-sala').textContent = n < E.minimo ? `Hace falta al menos ${E.minimo} jugadores. Cuando entre alguien más, dad a «listo».` : yoL ? `Faltan ${E.jugadores.filter(j => !j.listo).map(j => j.nombre).join(', ') || 'nadie'}.` : `Sois ${n}. Elige personaje y da a «listo»; se empieza cuando lo estéis todos.`;
    if (E.fase === 'fin' && E.ganador >= 0 && vistaFase !== 'fin') setTimeout(pintaFinal, 400);
  }
  $('ru-pers').addEventListener('click', e => { const b = e.target.closest('.ru-per'); if (b && !b.disabled) { audio(); tic(); enviar({ tipo: 'personaje', id: b.dataset.p }); } });
  $('ru-listo').addEventListener('click', () => { audio(); tic(); enviar({ tipo: 'listo', listo: !J(yo()).listo }); });

  // ---------- Mapa (se construye una vez; luego solo se tocan clases y atributos) ----------
  const SVG = $('ru-mapa'); let mapaHecho = false;
  const elS = [], elL = [];
  function construyeMapa() {
    if (mapaHecho) return; mapaHecho = true;
    let h = `<defs>
      <path id="ru-huella" d="M-4.5-1.2a2 2 0 1 0 0-.1M-2-4.5a1.7 1.7 0 1 0 0-.1M2-4.5a1.7 1.7 0 1 0 0-.1M4.5-1.2a2 2 0 1 0 0-.1M0 0.5c-3 0-4.5 2-4.5 3.5 0 1.3 1 2 2.2 2 .9 0 1.6-.5 2.3-.5s1.4.5 2.3.5c1.2 0 2.2-.7 2.2-2C4.5 2.5 3 .5 0 .5z"/>
      <path id="ru-casa" d="M-6 0.5 0-5l6 5.5v6h-4v-4h-4v4h-4z"/>
      <path id="ru-perro" d="M-7-3c-2-5 0-9 2-8l2 3c2-.6 4-.6 6 0l2-3c2-1 4 3 2 8 1 2 1 5-1 7-2 1.5-4 2-6 2s-4-.5-6-2c-2-2-2-5-1-7zM-3-1a1.2 1.2 0 1 0 0 .1M3-1a1.2 1.2 0 1 0 0 .1M0 2.5c-1.5 0-2 .8-2 1.5s1 1.4 2 1.4 2-.7 2-1.4-.5-1.5-2-1.5z"/>
    </defs>
    <g class="ru-zonas"><path class="ru-z-casa" d="M150 118c70 0 95 80 75 150-15 55-60 95-110 95-55 0-95-45-98-105-3-70 50-140 133-140z"/>
      <path class="ru-z-parque" d="M262 150c50-5 90 20 95 70 4 45-20 95-60 110-45 15-90-10-95-55-5-50 15-120 60-125z"/>
      <path class="ru-z-nieve" d="M48 12c30 0 55 15 55 40 0 22-20 36-50 36S0 72 0 50C0 25 20 12 48 12z"/>
      <text class="ru-z-txt" x="40" y="120">la casa</text><text class="ru-z-txt" x="330" y="262">el parque</text></g>
    <g id="ru-g-s">`;
    SEN.forEach(([a, b], i) => { h += `<line class="ru-s" data-s="${i}" x1="${LUG[a].x}" y1="${LUG[a].y}" x2="${LUG[b].x}" y2="${LUG[b].y}"/>`; });
    SEN.forEach(([a, b], i) => { h += `<line class="ru-s-toca" data-s="${i}" x1="${LUG[a].x}" y1="${LUG[a].y}" x2="${LUG[b].x}" y2="${LUG[b].y}"/>`; });
    h += '</g><g id="ru-g-l">';
    LUG.forEach((l, i) => {
      h += `<g class="ru-l" data-l="${i}" data-r="${RI[l.recurso]}" transform="translate(${l.x},${l.y})">
        <circle class="ru-l-anillo ru-oculto" r="21"/><circle class="ru-l-fondo" r="17"/><text class="ru-l-emoji" y="1">${l.emoji}</text>
        <g class="ru-l-num" transform="translate(13,-13)"><circle r="7.5"/><text y="3.4">${l.numero}</text></g>
        ${l.tienda ? '<text class="ru-l-tienda" x="-13" y="-14">2×1</text>' : ''}
        <use class="ru-l-ficha ru-oculto" href="#ru-huella" transform="translate(0,22)"/></g>`;
    });
    h += `</g><g class="ru-briska ru-oculto" id="ru-briska"><use class="ru-perro" href="#ru-perro" transform="translate(-16,-20) scale(1.25)"/></g>`;
    SVG.innerHTML = h;
    SVG.querySelectorAll('.ru-s').forEach(e => elS[+e.dataset.s] = e);
    SVG.querySelectorAll('.ru-l').forEach(e => elL[+e.dataset.l] = e);
  }
  function pintaSenda(s) {
    const d = E.sendaDe[s], e = elS[s];
    e.classList.toggle('de', d >= 0); e.style.stroke = d >= 0 ? col(d) : '';
    e.classList.toggle('puede', modo === 'senda' && miTurno() && sendaPosible(yo(), s));
  }
  function pintaLugar(l) {
    const e = elL[l], d = E.campEn[l], casa = d >= 0 && J(d).casas.includes(l);
    e.style.setProperty('--c', d >= 0 ? col(d) : 'transparent');
    e.querySelector('.ru-l-anillo').classList.toggle('ru-oculto', d < 0);   // (los SVG no tienen .hidden)
    const f = e.querySelector('.ru-l-ficha'); f.classList.toggle('ru-oculto', d < 0); f.setAttribute('href', casa ? '#ru-casa' : '#ru-huella');
    const puede = E.fase === 'colocacion' ? E.coloca === yo() && d === -1
      : E.bp && miTurno() ? l !== E.briska
      : miTurno() && (modo === 'camp' ? campPosible(yo(), l) : modo === 'casa' ? casaPosible(yo(), l) : false);
    e.classList.toggle('puede', !!puede);
    e.classList.toggle('sel', sel === l);
    e.classList.toggle('sombra', E.briska === l);
  }
  function pintaBriska(anim) {
    const b = $('ru-briska'); b.classList.toggle('ru-oculto', E.briska < 0);
    if (E.briska >= 0) { const l = LUG[E.briska]; b.setAttribute('transform', `translate(${l.x - 16},${l.y - 14})`); if (anim) { b.classList.remove('anda'); void b.getBBox; b.classList.add('anda'); } }
  }
  function pintaMapa() { construyeMapa(); SEN.forEach((_, s) => pintaSenda(s)); LUG.forEach((_, l) => pintaLugar(l)); pintaBriska(false); }

  SVG.addEventListener('click', e => {
    const s = e.target.closest('.ru-s-toca'), g = e.target.closest('.ru-l');
    if (s && modo === 'senda' && miTurno()) { const i = +s.dataset.s; if (sendaPosible(yo(), i)) { audio(); enviar({ tipo: 'senda', s: i }); modo = null; return; } }
    if (!g) return;
    const l = +g.dataset.l; audio();
    if (E.fase === 'colocacion' && E.coloca === yo() && E.campEn[l] === -1) { enviar({ tipo: 'colocar', l }); return; }
    if (E.bp && miTurno()) { if (l !== E.briska) enviar({ tipo: 'briska', l }); else aviso('Briska tiene que irse a otro lugar', true); return; }
    if (miTurno() && modo === 'camp' && campPosible(yo(), l)) { enviar({ tipo: 'camp', l }); modo = null; return; }
    if (miTurno() && modo === 'casa' && casaPosible(yo(), l)) { enviar({ tipo: 'casa', l }); modo = null; return; }
    sel = sel === l ? -1 : l; tic(600); pintaInfo(); LUG.forEach((_, x) => pintaLugar(x));
  });
  function pintaInfo() {
    const el = $('ru-info'); el.hidden = sel < 0; if (sel < 0) return;
    const l = LUG[sel], d = E.campEn[sel], r = RI[l.recurso];
    const mis = MIS.filter(m => IDX[m.lugar] === sel).map(m => m.emoji + ' ' + m.titulo);
    el.innerHTML = `<span class="ru-info-e">${l.emoji}</span><div class="crece"><b>${esc(l.nombre)}</b><small>Da ${REC[r].emoji} con el ${l.numero}${l.tienda ? ' · tienda: 2×1 en ' + REC[r].emoji + ' si acampas' : ''}${d >= 0 ? ` · ${J(d).casas.includes(sel) ? 'casa' : 'campamento'} de ${esc(nombre(d))}` : ''}${E.briska === sel ? ' · 🐾 Briska está aquí' : ''}${mis.length ? '<br>Misiones: ' + esc(mis.join(', ')) : ''}</small></div>`;
  }

  // ---------- Paneles ----------
  function pintaJugs() {
    $('ru-jugs').innerHTML = E.jugadores.map((j, i) => `<div class="ru-jug ${i === E.turno && E.fase === 'turno' ? 'activo' : ''} ${j.conectado ? '' : 'off'} ${j.fuera ? 'fuera' : ''} ${i === yo() ? 'yo' : ''}" style="--c:${col(i)}"><b>${PER[j.personaje]?.emoji || ''} ${esc(j.nombre)}</b><span class="ru-pts">${j.pts}</span> <small>pt · ${j.tot} 🎒 · ${j.mis} 📜</small>${(j.hechas || []).length ? `<span class="ru-jug-rec" title="Recuerdos">${j.hechas.map(m => MIS[m].emoji).join('')}</span>` : ''}</div>`).join('');
  }
  let relojT = 0;
  function pintaTurno() {
    const t = $('ru-turno'), p = $('ru-turno-txt'), mio = miTurno() || (E.fase === 'colocacion' && E.coloca === yo());
    t.classList.toggle('mio', mio);
    if (E.fase === 'colocacion') p.textContent = E.coloca === yo() ? '📍 Te toca: elige un lugar libre para tu campamento' : `${nombre(E.coloca)} está eligiendo dónde acampar…`;
    else if (E.fase === 'fin') p.textContent = E.ganador >= 0 ? `🏁 ¡${nombre(E.ganador)} ha ganado la Ruta!` : 'La partida se ha quedado a medias.';
    else if (E.bp) p.textContent = miTurno() ? '🐾 ¡Briska se escapa! Toca el lugar al que se va' : `🐾 Briska se escapa: ${nombre(E.turno)} decide adónde…`;
    else p.textContent = miTurno() ? `Tu turno · ronda ${E.ronda + 1}` : `Turno de ${nombre(E.turno)} · ronda ${E.ronda + 1}`;
    // reloj: una sola transición CSS, sin bucles
    const r = $('ru-reloj'); clearTimeout(relojT);
    r.style.transition = 'none'; r.style.transform = `scaleX(${Math.min(1, (E.seg ?? 0) / RG.relojTurnoSeg)})`;
    if (E.fase !== 'fin' && E.seg > 0) relojT = setTimeout(() => { r.style.transition = `transform ${E.seg}s linear`; r.style.transform = 'scaleX(0)'; }, 30);
  }
  function pintaDados(anim) {
    const d = E.dado; if (!d || !d.d[0]) { $('ru-dados').innerHTML = ''; return; }   // (antes de la primera tirada no hay dados)
    const cara = { huella: '🐾', olfato: '👃', duerme: '😴' }[d.b] || '🐾';
    const PIPS = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]];
    const dado = v => `<div class="ru-dado ${anim ? 'gira' : ''}" aria-label="${v}">${PIPS[v].map(([x, y]) => `<i style="--x:${x};--y:${y}"></i>`).join('')}</div>`;
    $('ru-dados').innerHTML = dado(d.d[0]) + dado(d.d[1]) + `<div class="ru-dado briska ${anim ? 'gira' : ''}">${cara}</div>`;
  }
  let manoAntes = null;
  function pintaMano() {
    const r = E.mano?.r || [0, 0, 0, 0, 0];
    $('ru-mano').innerHTML = r.map((n, i) => `<div class="ru-rec ${manoAntes && n > manoAntes[i] ? 'mas' : manoAntes && n < manoAntes[i] ? 'menos' : ''}" style="--rc:${COLOR_REC[i]}" title="${REC[i].nombre}"><span>${REC[i].emoji}</span><b>${n}</b></div>`).join('');
    manoAntes = r.slice();
  }
  function pintaMisiones() {
    const ms = E.mano?.m || [];
    $('ru-misiones').innerHTML = ms.map(m => { const mi = MIS[m], l = IDX[mi.lugar], aqui = llega(yo(), l), ok = miTurno() && !E.bp && misionPosible(m);
      return `<button type="button" class="ru-mis ${ok ? 'lista' : ''} ${aqui ? 'aqui' : ''}" data-m="${m}"><b>${mi.emoji} ${esc(mi.titulo)}</b><small>${esc(LUG[l].nombre)}</small><span class="ru-coste">${costeTxt(coste(mi.coste))}</span></button>`; }).join('')
      + (ms.length < RG.misionesAbiertas ? `<div class="ru-mis vacia">${E.mazo ? 'Sin misión' : 'Se acabaron las misiones'}</div>` : '');
  }
  $('ru-misiones').addEventListener('click', e => { const b = e.target.closest('.ru-mis[data-m]'); if (b) { audio(); hojaMision(+b.dataset.m); } });
  function pintaAcciones() {
    const a = $('ru-acciones'); if (E.fase !== 'turno') { a.innerHTML = ''; return; }
    const mio = miTurno() && !E.bp, p = J(yo());
    const puedeSenda = mio && (paga(C.senda) || sendaGratis()) && SEN.some((_, s) => sendaPosible(yo(), s));
    const puedeCamp = mio && paga(C.camp) && LUG.some((_, l) => campPosible(yo(), l));
    const puedeCasa = mio && paga(C.casa) && p.camps.some(l => casaPosible(yo(), l));
    const btn = (id, txt, sub, ok, cls = '') => `<button type="button" class="ru-acc ${cls} ${modo === id ? 'on' : ''}" data-a="${id}" ${ok ? '' : 'disabled'}>${txt}<small>${sub}</small></button>`;
    a.innerHTML = btn('senda', '🛤️ Senda', sendaGratis() ? '¡gratis!' : costeTxt(C.senda), puedeSenda) + btn('camp', '⛺ Campamento', costeTxt(C.camp), puedeCamp) + btn('casa', '🏠 Casa', costeTxt(C.casa), puedeCasa)
      + btn('comercio', '🤝 Comerciar', 'Briska o jugadores', mio && (p.tot ?? 1) > 0) + (E.mano?.olfato ? btn('olfato', '👃 Cambiar misión', 'Briska ha olido algo', mio && E.mazo > 0, 'olfato') : btn('emoji', '😘 Emoji', 'a la mesa', true))
      + btn('pasar', '⏭️ Pasar', mio ? 'termina tu turno' : miTurno() ? 'primero mueve a Briska' : 'no es tu turno', mio, 'pasar');
  }
  $('ru-acciones').addEventListener('click', e => {
    const b = e.target.closest('.ru-acc'); if (!b || b.disabled) return; audio(); tic();
    const a = b.dataset.a;
    if (a === 'pasar') { modo = null; enviar({ tipo: 'pasar' }); return; }
    if (a === 'comercio') { modo = null; hojaComercio(); return; }
    if (a === 'olfato') { modo = null; hojaOlfato(); return; }
    if (a === 'emoji') { hojaEmoji(); return; }
    modo = modo === a ? null : a; sel = -1; pintaInfo();
    if (modo) aviso(modo === 'senda' ? 'Toca una senda marcada para abrirla' : modo === 'camp' ? 'Toca un lugar marcado para acampar' : 'Toca uno de tus campamentos para hacerlo casa');
    pintaAcciones(); SEN.forEach((_, s) => pintaSenda(s)); LUG.forEach((_, l) => pintaLugar(l));
  });

  // ---------- Hojas (detalle de misión, comercio, olfato, emoji) ----------
  const hoja = html => { const h = $('ru-hoja'); h.innerHTML = html; h.hidden = false; h.querySelector('.ru-cerrar')?.addEventListener('click', cierraHoja); };
  const cierraHoja = () => { $('ru-hoja').hidden = true; };
  function hojaMision(m) {
    const mi = MIS[m], l = IDX[mi.lugar], ok = miTurno() && !E.bp && misionPosible(m), aqui = llega(yo(), l);
    hoja(`<h3>${mi.emoji} ${esc(mi.titulo)} <button type="button" class="ru-cerrar" aria-label="Cerrar">✕</button></h3>
      <p>📍 En <b>${esc(LUG[l].nombre)}</b> ${aqui ? '— ya llegas ✓' : '— tienes que llegar con una senda o un campamento'}.</p>
      <p>Cuesta <b>${costeTxt(coste(mi.coste))}</b> y da <b>${RG.puntos.mision} puntos</b>, un recuerdo (${esc(mi.insignia)}) y ${premioTxt(mi.premio)}.</p>
      <p class="suave peq">La historia se cuenta al completarla.</p>
      <button type="button" class="btn primario" id="ru-hacer" ${ok ? '' : 'disabled'}>${ok ? '¡Completar misión!' : miTurno() ? 'Aún no puedes' : 'Espera a tu turno'}</button>`);
    $('ru-hacer')?.addEventListener('click', () => { audio(); enviar({ tipo: 'mision', m }); cierraHoja(); });
  }
  const premioTxt = p => p.tipo === 'recurso' ? `de premio 1 ${REC[RI[p.recurso]].emoji}` : p.tipo === 'senda' ? 'de premio una senda gratis' : p.tipo === 'olfato' ? 'de premio poder cambiar una misión' : 'de premio que Briska se vaya a dormir';
  function hojaOlfato() {
    hoja(`<h3>👃 Briska ha olido algo <button type="button" class="ru-cerrar" aria-label="Cerrar">✕</button></h3><p>Puedes cambiar una de tus misiones por otra del mazo (quedan ${E.mazo}). ¿Cuál devuelves?</p>
      ${(E.mano.m).map(m => `<button type="button" class="btn" data-m="${m}">${MIS[m].emoji} ${esc(MIS[m].titulo)} <small class="suave">· ${esc(LUG[IDX[MIS[m].lugar]].nombre)}</small></button>`).join('')}`);
    $('ru-hoja').querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { audio(); enviar({ tipo: 'cambiar', m: +b.dataset.m }); cierraHoja(); }));
  }
  function hojaEmoji() {
    hoja(`<h3>Mándale algo a la mesa <button type="button" class="ru-cerrar" aria-label="Cerrar">✕</button></h3><div class="fila">${['😘', '😂', '😤', '🐾', '🔥', '🙏'].map(e => `<button type="button" class="btn" data-e="${e}" style="font-size:1.5rem">${e}</button>`).join('')}</div>`);
    $('ru-hoja').querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { audio(); popSon(); vuela(b.dataset.e, true); enviar({ tipo: 'emoji', e: b.dataset.e }); cierraHoja(); }));
  }
  // Comercio: con Briska (3×1 / 2×1) o con los jugadores (ofrecer «doy X, quiero Y»)
  let com = { tab: 'briska', da: [0, 0, 0, 0, 0], quiere: [0, 0, 0, 0, 0], a: -1, bda: -1 };
  function hojaComercio() {
    com.da = [0, 0, 0, 0, 0]; com.quiere = [0, 0, 0, 0, 0]; com.bda = -1;
    hoja(`<h3>🤝 Comerciar <button type="button" class="ru-cerrar" aria-label="Cerrar">✕</button></h3>
      <div class="ru-tabs"><button type="button" data-t="briska" class="${com.tab === 'briska' ? 'on' : ''}">Con Briska</button><button type="button" data-t="jug" class="${com.tab === 'jug' ? 'on' : ''}">Con los demás</button></div><div id="ru-com"></div>`);
    $('ru-hoja').querySelectorAll('.ru-tabs button').forEach(b => b.addEventListener('click', () => { com.tab = b.dataset.t; tic(); hojaComercio(); }));
    pintaComercio();
  }
  function contadores(id, vals, max, titulo) {
    return `<p><b>${titulo}</b></p><div class="ru-cont" data-c="${id}">${REC.map((r, i) => `<div style="--rc:${COLOR_REC[i]}"><span>${r.emoji}</span><b>${vals[i] || ''}</b><button type="button" data-i="${i}" data-d="1" ${max && vals[i] >= max[i] ? 'disabled' : ''}>+</button><button type="button" data-i="${i}" data-d="-1" ${vals[i] ? '' : 'disabled'}>−</button>${max ? `<small>tienes ${max[i]}</small>` : ''}</div>`).join('')}</div>`;
  }
  function pintaComercio() {
    const c = $('ru-com'); if (!c) return; const r = E.mano.r;
    if (com.tab === 'briska') {
      c.innerHTML = `<p>Briska cambia <b>${RG.banco} iguales por 1</b> (${RG.tienda} por 1 si acampas en la tienda de ese recurso${PER[J(yo()).personaje].poder === 'cifras' ? '; tú, Elsa, siempre 2 por 1' : ''}).</p>
        <p><b>Das</b></p><div class="ru-cont" id="ru-bda">${REC.map((x, i) => `<div style="--rc:${COLOR_REC[i]}" class="${com.bda === i ? 'on' : ''}"><span>${x.emoji}</span><b>${tasa(i)}</b><button type="button" data-i="${i}" ${r[i] >= tasa(i) ? '' : 'disabled'}>dar</button><small>tienes ${r[i]}</small></div>`).join('')}</div>
        <p><b>Recibes</b></p><div class="ru-cont" id="ru-brec">${REC.map((x, i) => `<div style="--rc:${COLOR_REC[i]}"><span>${x.emoji}</span><b>1</b><button type="button" data-i="${i}" ${com.bda >= 0 && com.bda !== i ? '' : 'disabled'}>sí</button></div>`).join('')}</div>`;
      c.querySelectorAll('#ru-bda button').forEach(b => b.addEventListener('click', () => { com.bda = +b.dataset.i; tic(); pintaComercio(); }));
      c.querySelectorAll('#ru-brec button').forEach(b => b.addEventListener('click', () => { audio(); enviar({ tipo: 'banco', da: com.bda, recibe: +b.dataset.i }); com.bda = -1; pintaComercio(); }));
      return;
    }
    const otros = E.jugadores.map((j, i) => i).filter(i => i !== yo() && !J(i).fuera);
    c.innerHTML = `${contadores('da', com.da, r, 'Doy')}${contadores('quiere', com.quiere, null, 'Quiero')}
      <p><b>A quién</b></p><div class="ru-dest"><button type="button" data-a="-1" class="${com.a === -1 ? 'on' : ''}">A todos</button>${otros.map(i => `<button type="button" data-a="${i}" style="--c:${col(i)}" class="${com.a === i ? 'on' : ''}">${esc(nombre(i))} <small>${J(i).tot} 🎒</small></button>`).join('')}</div>
      <button type="button" class="btn primario" id="ru-ofrecer" ${com.da.some(x => x) && com.quiere.some(x => x) ? '' : 'disabled'}>Ofrecer (30 s para contestar)</button>`;
    c.querySelectorAll('.ru-cont button').forEach(b => b.addEventListener('click', () => { const k = b.closest('.ru-cont').dataset.c, i = +b.dataset.i; com[k][i] = Math.max(0, com[k][i] + +b.dataset.d); tic(); pintaComercio(); }));
    c.querySelectorAll('.ru-dest button').forEach(b => b.addEventListener('click', () => { com.a = +b.dataset.a; tic(); pintaComercio(); }));
    $('ru-ofrecer')?.addEventListener('click', () => { audio(); enviar({ tipo: 'oferta', a: com.a, da: com.da, quiere: com.quiere }); cierraHoja(); });
  }
  // La oferta en curso (la ve toda la mesa; contestan los destinatarios)
  let ofertaT = 0;
  function pintaOferta() {
    const o = E.oferta, el = $('ru-oferta'); clearTimeout(ofertaT);
    el.hidden = !o; if (!o) return;
    const paraMi = o.a === -1 ? o.de !== yo() : o.a === yo();
    const soyDe = o.de === yo();
    el.innerHTML = `<b>${o.contra ? '↩️ Contraoferta' : '🤝 Oferta'} de ${esc(nombre(o.de))}</b> ${o.a === -1 ? 'a todos' : 'a ' + esc(nombre(o.a))}: da <b>${recsTxt(o.da)}</b> y quiere <b>${recsTxt(o.quiere)}</b>.
      ${paraMi && !J(yo()).fuera ? `<div class="fila"><button type="button" class="btn primario" data-r="si" ${paga(o.quiere) ? '' : 'disabled'}>${paga(o.quiere) ? 'Acepto' : 'No lo tengo'}</button>${o.contra ? '' : '<button type="button" class="btn" data-r="contra">Contraoferta</button>'}<button type="button" class="btn" data-r="no">No</button></div>` : soyDe ? `<div class="fila"><button type="button" class="btn" data-r="retirar">Retirar</button></div>` : '<p class="suave peq">Esperando respuesta…</p>'}`;
    el.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => {
      audio(); tic(); const r = b.dataset.r;
      if (r === 'si') enviar({ tipo: 'respuesta', acepta: true }); else if (r === 'no') enviar({ tipo: 'respuesta', acepta: false });
      else if (r === 'retirar') enviar({ tipo: 'retirar' }); else hojaContra(o);
    }));
    ofertaT = setTimeout(() => { E.oferta = null; pintaOferta(); }, (o.seg || 30) * 1000 + 1500);
  }
  function hojaContra(o) {
    com.da = o.quiere.slice(); com.quiere = o.da.slice();
    hoja(`<h3>↩️ Contraoferta a ${esc(nombre(o.de))} <button type="button" class="ru-cerrar" aria-label="Cerrar">✕</button></h3><div id="ru-com"></div>`);
    const c = $('ru-com'), r = E.mano.r;
    const pinta = () => {
      c.innerHTML = `${contadores('da', com.da, r, 'Doy')}${contadores('quiere', com.quiere, null, 'Quiero')}<button type="button" class="btn primario" id="ru-contra" ${com.da.some(x => x) && com.quiere.some(x => x) ? '' : 'disabled'}>Proponer</button>`;
      c.querySelectorAll('.ru-cont button').forEach(b => b.addEventListener('click', () => { const k = b.closest('.ru-cont').dataset.c, i = +b.dataset.i; com[k][i] = Math.max(0, com[k][i] + +b.dataset.d); tic(); pinta(); }));
      $('ru-contra').addEventListener('click', () => { audio(); enviar({ tipo: 'contra', da: com.da, quiere: com.quiere }); cierraHoja(); });
    };
    pinta();
  }

  // ---------- Capa: historia de misión, final ----------
  const capa = html => { const c = $('ru-capa'); c.innerHTML = `<div class="ru-tarj">${html}</div>`; c.hidden = false; c.querySelectorAll('.ru-cerrar-capa').forEach(b => b.addEventListener('click', () => { c.hidden = true; })); };
  function cuentaMision(j, m) {
    const mi = MIS[m], mio = j === yo();
    capa(`<div class="ru-grande">${mi.emoji}</div><h2>${esc(mi.titulo)}</h2><p class="suave peq">${mio ? '¡Misión cumplida!' : `${esc(nombre(j))} ha cumplido una misión`} · +${RG.puntos.mision} puntos</p>
      <p class="ru-texto">${esc(mi.texto)}</p><span class="ru-insignia">🏅 Recuerdo: ${esc(mi.insignia)}</span>${mio ? `<p class="suave peq" style="margin-top:8px">Y ${premioTxt(mi.premio)}.</p>` : ''}
      <button type="button" class="btn primario ru-cerrar-capa">${mio ? '¡Toma ya!' : 'Vale'}</button>`);
  }
  function pintaFinal() {
    vistaFase = 'fin';
    const orden = E.jugadores.map((j, i) => i).sort((a, b) => J(b).pts - J(a).pts);
    const g = E.ganador, hist = E.final?.victorias || [];
    const pos = [1, 0, 2];
    const podio = orden.slice(0, 3).map((i, k) => ({ i, k })).sort((a, b) => pos.indexOf(a.k) - pos.indexOf(b.k));
    capa(`<div class="ru-grande">${g >= 0 ? '🏁' : '🚪'}</div><h2>${g >= 0 ? (g === yo() ? '¡Has ganado la Ruta!' : `${esc(nombre(g))} gana la Ruta`) : 'Partida a medias'}</h2>
      <div class="ru-podio">${podio.map(({ i, k }) => `<div class="p${k + 1}" style="--c:${col(i)}"><span class="ru-medalla">${['🥇', '🥈', '🥉'][k]}</span><b>${esc(nombre(i))}</b>${J(i).pts} pt<div class="ru-recuerdos">${(J(i).hechas || []).map(m => `<span title="${esc(MIS[m].insignia)}">${MIS[m].emoji}</span>`).join('')}</div></div>`).join('')}</div>
      ${orden.length > 3 ? `<p class="suave peq">4.º ${esc(nombre(orden[3]))} · ${J(orden[3]).pts} pt</p>` : ''}
      ${hist.length ? `<p class="ru-hist-grupo">Victorias de este grupo: ${hist.map(h => `${esc(E.jugadores.find(j => j.id === h.id)?.nombre || '?')} ${h.n}`).join(' · ')}</p>` : ''}
      ${E.historia?.length ? `<div class="ru-historia">${E.historia.map(h => `<p>${esc(h)}</p>`).join('')}</div>` : ''}
      <div class="fila"><button type="button" class="btn primario" id="ru-otra">Otra partida</button><button type="button" class="btn ru-cerrar-capa">Ver el mapa</button></div>`);
    $('ru-otra').addEventListener('click', () => { audio(); $('ru-capa').hidden = true; enviar({ tipo: 'listo', listo: true }); });
  }

  // ---------- Avisos ----------
  let avisoT = 0;
  function aviso(t, mal) {
    R.querySelectorAll('.ru-frase').forEach(x => x.remove());
    const s = document.createElement('div'); s.className = 'ru-frase' + (mal ? ' mal' : ''); s.textContent = t; R.appendChild(s);
    clearTimeout(avisoT); avisoT = setTimeout(() => s.remove(), 2600);
  }
  let relatoT = 0;
  function relato(t) {
    if (!t) return; const el = $('ru-relato'); el.textContent = '📖 ' + t; el.hidden = false;
    el.classList.remove('nuevo'); void el.offsetWidth; el.classList.add('nuevo');
    clearTimeout(relatoT); relatoT = setTimeout(() => el.classList.remove('nuevo'), 6000);
  }
  function vuela(e, mio) {
    const s = document.createElement('span'); s.className = 'pp-emoji-vuela ' + (mio ? 'mio' : 'suyo'); s.textContent = e; s.style.left = (20 + Math.random() * 60) + 'vw';
    document.body.appendChild(s); setTimeout(() => s.remove(), 2200);
  }
  function produccion(mio) {
    const txt = recsTxt(mio);
    const p = document.createElement('span'); p.className = 'ru-prod' + (txt ? '' : ' nada'); p.textContent = txt ? '+ ' + txt : 'nada para ti';
    $('ru-dados').appendChild(p); setTimeout(() => p.remove(), 3500);
  }

  // ---------- Estado: vista completa y deltas ----------
  function pintaTodo() {
    $('ru-cargando').hidden = true;
    if (E.fase === 'espera' || (E.fase === 'fin' && vistaFase === 'fin')) { pintaSala(); vistaFase = E.fase; return; }   // tras ver el final, la sala para la revancha
    $('ru-sala').hidden = true; $('ru-partida').hidden = false;
    if (E.fase !== 'fin') { $('ru-capa').hidden = true; cierraHoja(); }   // partida nueva: fuera el final anterior
    pintaJugs(); pintaTurno(); pintaDados(false); pintaMapa(); pintaInfo(); pintaMano(); pintaMisiones(); pintaAcciones(); pintaOferta();
    if (E.fase === 'fin' && vistaFase !== 'fin') setTimeout(pintaFinal, 600);
    vistaFase = E.fase;
  }
  function aplica(ev) {
    const t = ev.t, p = ev.j != null ? J(ev.j) : null;
    switch (t) {
      case 'sync':
        E.fase = ev.fase; E.turno = ev.turno; E.coloca = ev.coloca; E.bp = ev.bp; E.ronda = ev.ronda; E.mazo = ev.mazo; E.seg = ev.seg;
        if (E.briska !== ev.briska) { E.briska = ev.briska; pintaBriska(true); }
        ev.j.forEach((x, i) => Object.assign(J(i), x));
        pintaJugs(); pintaTurno(); pintaMisiones(); pintaAcciones(); LUG.forEach((_, l) => pintaLugar(l)); SEN.forEach((_, s) => pintaSenda(s)); pintaInfo();
        if (E.fase === 'fin' && vistaFase !== 'fin') setTimeout(pintaFinal, 1200);
        break;
      case 'turno': modo = null; E.turno = ev.j; E.bp = false; if (ev.j === yo()) { campanas(); if (navigator.vibrate) navigator.vibrate(30); } break;
      case 'colocar': E.coloca = ev.j; $('ru-dados').innerHTML = ''; if (ev.j === yo()) tic(900); break;
      case 'dado':
        E.dado = { d: ev.d, b: ev.b }; pintaDados(true); dadoSon();
        setTimeout(() => { for (let i = 0; i < NR; i++) E.mano.r[i] += ev.mio[i]; pintaMano(); produccion(ev.mio); if (ev.mio.some(x => x)) monedas(); }, 700);
        if (ev.b === 'huella') setTimeout(() => { ladrido(); if (ev.j === yo()) aviso('🐾 ¡Briska se escapa! Elige adónde'); }, 900);
        break;
      case 'guion': aviso(`🎬 Giro de guion: el dado de ${nombre(ev.j)} pasa de ${ev.de} a ${ev.a}`); break;
      case 'mano': E.mano.r = ev.r; E.mano.m = ev.m; pintaMano(); pintaMisiones(); break;
      case 'briska':
        E.briska = ev.l; pintaBriska(true); relato(ev.txt);
        if (ev.v === yo() && ev.r >= 0) { E.mano.r[ev.r]--; pintaMano(); aviso(`🐾 Briska te ha quitado 1 ${REC[ev.r].emoji}`, true); if (navigator.vibrate) navigator.vibrate([40, 30, 40]); }
        if (ev.raquel && E.campEn[ev.l] === yo() && ev.r >= 0) { E.mano.r[ev.r]++; pintaMano(); aviso(`💗 Briska te trae 1 ${REC[ev.r].emoji}`); }
        break;
      case 'camp': E.campEn[ev.l] = ev.j; p.camps.push(ev.l); pintaLugar(ev.l); if (!ev.inicio) { if (ev.j === yo()) { for (let i = 0; i < NR; i++) E.mano.r[i] -= C.camp[i]; pintaMano(); } martillo(); } if (ev.j !== yo()) aviso(`⛺ ${nombre(ev.j)} acampa en ${LUG[ev.l].nombre}`); break;
      case 'casa': p.casas.push(ev.l); pintaLugar(ev.l); if (ev.j === yo()) { for (let i = 0; i < NR; i++) E.mano.r[i] -= C.casa[i]; pintaMano(); } martillo(); if (ev.j !== yo()) aviso(`🏠 ${nombre(ev.j)} hace casa en ${LUG[ev.l].nombre}`); break;
      case 'senda': E.sendaDe[ev.s] = ev.j; p.sendas.push(ev.s); pintaSenda(ev.s); if (ev.j === yo()) { if (!ev.gratis) for (let i = 0; i < NR; i++) E.mano.r[i] -= C.senda[i]; else if (E.mano.gratis > 0) E.mano.gratis--; else E.mano.poder++; pintaMano(); } pasos(); break;
      case 'mision':
        p.hechas = p.hechas || []; p.hechas.push(ev.m); relato(ev.txt); E.mazo = ev.mazo;
        if (ev.j === yo()) { const c = coste(MIS[ev.m].coste); for (let i = 0; i < NR; i++) E.mano.r[i] -= c[i]; E.mano.m = E.mano.m.filter(x => x !== ev.m); if (ev.nueva >= 0) E.mano.m.push(ev.nueva);
          const pr = MIS[ev.m].premio; if (pr.tipo === 'recurso') E.mano.r[RI[pr.recurso]]++; else if (pr.tipo === 'senda') E.mano.gratis++; else if (pr.tipo === 'olfato') E.mano.olfato = true;
          pintaMano(); pintaMisiones(); victoriaSon(); if (navigator.vibrate) navigator.vibrate([30, 40, 30, 40, 60]); }
        else campanas();
        setTimeout(() => cuentaMision(ev.j, ev.m), 400);
        break;
      case 'cambio': if (ev.j === yo()) { E.mano.m = E.mano.m.filter(x => x !== ev.de); E.mano.m.push(ev.a); E.mano.olfato = false; pintaMisiones(); aviso('👃 Misión cambiada'); } else aviso(`👃 ${nombre(ev.j)} cambia una misión`); break;
      case 'banco': if (ev.j === yo()) { E.mano.r[ev.da] -= ev.n; E.mano.r[ev.recibe]++; pintaMano(); if (!$('ru-hoja').hidden) pintaComercio(); } monedas(); aviso(`${nombre(ev.j)} cambia ${ev.n} ${REC[ev.da].emoji} por 1 ${REC[ev.recibe].emoji} con Briska`); break;
      case 'trato':
        if (ev.a === yo()) for (let i = 0; i < NR; i++) E.mano.r[i] += ev.daB[i] - ev.daA[i];
        if (ev.b === yo()) for (let i = 0; i < NR; i++) E.mano.r[i] += ev.daA[i] - ev.daB[i];
        pintaMano(); monedas(); E.oferta = null; pintaOferta(); aviso(`🤝 Trato: ${nombre(ev.a)} y ${nombre(ev.b)}`); break;
      case 'amigas': if (ev.j === yo()) { E.mano.r[ev.r]++; pintaMano(); aviso(`💃 Nuevas amigas: 1 ${REC[ev.r].emoji} de regalo`); } break;
      case 'oferta': E.oferta = { de: ev.de, a: ev.a, da: ev.da, quiere: ev.quiere, contra: ev.contra, seg: ev.seg }; pintaOferta(); if (ev.de !== yo()) { popSon(); if (navigator.vibrate) navigator.vibrate(30); } break;
      case 'ofertaFin': E.oferta = null; pintaOferta(); if (!ev.ok) aviso(ev.txt); break;
      case 'rechaza': aviso(`${nombre(ev.j)} dice que no`); break;
      case 'reloj': relato(ev.txt); if (ev.j === yo()) aviso('⏱️ Se te ha pasado el turno', true); break;
      case 'narra': relato(ev.txt); break;
      case 'fuera': p.fuera = true; pintaJugs(); aviso(`🚪 ${nombre(ev.j)} se ha ido de la partida`, true); break;
      case 'seVa': p.conectado = false; pintaJugs(); break;
      case 'vuelve': p.conectado = true; pintaJugs(); break;
      case 'fin': E.fase = 'fin'; E.ganador = ev.g; E.anulada = ev.anulada; if (ev.g === yo()) { victoriaSon(); confeti(); } else if (ev.g >= 0) derrota(); break;
      case 'final': E.final = ev.final; E.historia = ev.historia; if (vistaFase === 'fin' && !$('ru-capa').hidden) pintaFinal(); break;
      case 'tirada': setTimeout(() => window.dadoBriska?.(ev.dado), 2500); break;
      case 'mesas': E.mesa = ev.mesa; E.mesas = ev.mesas; if (E.fase === 'espera') window.pintaMesas?.($('ru-mesas'), E, YO_ID, n => post('Cambiar&mesa=' + n)); break;
      case 'emoji': popSon(); vuela(ev.e, false); break;
      case 'error': aviso(ev.txt, true); if (navigator.vibrate) navigator.vibrate(60); break;
    }
  }
  function recibir(m) {
    if (m.t === 'estado') { E = m; modo = null; pintaTodo(); return; }
    if (!E) return;
    if (m.t === 'evs') { for (const ev of m.evs) aplica(ev); return; }
    aplica(m);
  }

  // ---------- Sonido (WebAudio, con mudo compartido con los demás juegos) ----------
  let AC = null, mudo = false;
  try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const pintaMudo = () => { $('ru-mudo').textContent = mudo ? '🔇' : '🔊'; };
  pintaMudo();
  const man = document.getElementById('ru-manual');
  document.querySelectorAll('[data-manual]').forEach(b => b.addEventListener('click', () => man.showModal()));
  man.addEventListener('click', e => { if (e.target === man || e.target.closest('[data-cerrar]')) man.close(); });
  $('ru-mudo').addEventListener('click', () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } pintaMudo(); });
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } }
  const ok = () => AC && !mudo && !document.hidden;
  function osc(f, dur, vol, tipo = 'sine', ret = 0, fFin) {
    if (!ok()) return;
    const t = AC.currentTime + ret, o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFin) o.frequency.exponentialRampToValueAtTime(fFin, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  const tic = (f = 800) => osc(f, 0.06, 0.12, 'triangle');
  const popSon = () => osc(500, 0.12, 0.2, 'sine', 0, 1400);
  const campanas = () => [1319, 1568, 2093].forEach((f, i) => osc(f, 0.4, 0.09, 'sine', i * 0.11));
  const victoriaSon = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => osc(f, 0.3, 0.16, 'triangle', i * 0.11));
  const derrota = () => [392, 370, 349].forEach((f, i) => osc(f, 0.35, 0.12, 'sawtooth', i * 0.2));
  const dadoSon = () => [0, .09, .17, .3, .42].forEach((r, i) => osc(900 + Math.random() * 600, 0.05, 0.08, 'square', r));
  const monedas = () => [0, .07].forEach(r => osc(1800, 0.09, 0.08, 'sine', r, 2400));
  const martillo = () => [0, .18].forEach(r => osc(220, 0.12, 0.18, 'square', r, 90));
  const pasos = () => [0, .14, .28].forEach(r => osc(140, 0.06, 0.12, 'triangle', r, 100));
  const ladrido = () => [0, .16].forEach(r => osc(400, 0.14, 0.18, 'sawtooth', r, 180));
  function confeti() {
    const colores = ['#facc15', '#f43f5e', '#34d399', '#60a5fa', '#f9a8d4', '#fff'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.width = 6 + Math.random() * 6 + 'px'; s.style.height = 10 + Math.random() * 8 + 'px';
      document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  // Ordenador: flechas + Intro por los lugares del mapa
  window.cursorTeclas?.('#ru-mapa .ru-l, .ru-acc:not(:disabled), .ru-mis[data-m]', 'click');

  // ---------- Conexión ----------
  const fuente = new EventSource('/Juegos/Ruta?handler=Canal');
  fuente.onmessage = e => { try { recibir(JSON.parse(e.data)); } catch (x) { console.error(x); } };
  fuente.onerror = () => { if (!E) $('ru-cargando').textContent = 'Reconectando… 📡'; };
  window.ruta = { estado: () => E, enviar, aplica };   // para las pruebas
})();
