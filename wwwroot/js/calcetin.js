// «Briska y el calcetín perdido»: la pantalla. Las reglas están en calcetin-motor.js y los capítulos en Seed/calcetin/capN.json.
// Se toca una cosa y salen sus tres verbos (oler, coger, morder); se toca un objeto de la bolsa y luego dónde usarlo. Todo se guarda solo.
(() => {
  const M = window.CalcetinMotor, $ = id => document.getElementById(id), D = JSON.parse($('cz-datos').textContent), cap = D.cap, raiz = $('cz'), visor = $('cz-visor'), mundo = $('cz-mundo'), globo = $('cz-globo');
  const NS = 'http://www.w3.org/2000/svg', ALTO = 620, SUELO = 598, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NOMBRES = { briska: 'Briska', pulga: 'Bripulgosa', javi: 'Javi', raquel: 'Raquel', naia: 'Naia', marcos: 'Marcos', elsa: 'Elsa', miranda: 'Miranda', aroa: 'Aroa', paraalguien: '¿Quién anda ahí?', arriba: 'Desde arriba' };
  const VERBOS = { oler: 'Oler', coger: 'Coger', morder: 'Morder' }, cara = g => `/img/briska/comic/${g || 'normal'}.webp`, familia = q => `/Juegos/Comic?handler=Figura&q=${q}`;
  const usa = (id, w = 100, h = 100, estilo = '') => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" style="${estilo}"><use href="#${id}"/></svg>`, calcetin = c => usa('cz-c-' + c.d, 100, 100, `--a:${c.a};--b:${c.b};--c:${c.c}`);
  const espera = ms => new Promise(r => setTimeout(r, ms)), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- partida ----------
  const deCero = () => ({ ...M.nueva(cap), c: [...D.cajon], h: {} });
  let e = D.partida && cap.escenas[D.partida.esc] ? { ...deCero(), ...D.partida, c: [...new Set([...D.partida.c, ...D.cajon])] } : deCero();
  let x = cap.escenas[e.esc].entra, cam = 0, ox = 0, s = 1, sel = null, arma = null, ocupado = false, vueltas = new Map(), miEsc = () => cap.escenas[e.esc];

  // guardar: de uno en uno y siempre lo último; si falla, se reintenta
  let sucio = false, envio = null, reintento = 0, premio = null, finVisto = false;
  const avisa = t => { $('cz-sinred').textContent = t; $('cz-sinred').hidden = !t; };
  const guarda = () => { sucio = true; return envio ||= envia().finally(() => { envio = null; }); };
  async function envia() {
    clearTimeout(reintento);
    while (sucio) {
      sucio = false;
      try {
        const r = await fetch(`/Juegos/Calcetin?handler=Guardar&cap=${cap.n}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', RequestVerificationToken: document.querySelector('input[name="__RequestVerificationToken"]').value }, body: JSON.stringify(e) });
        if (r.status === 400) { avisa('No se puede guardar la partida. Díselo a Javi.'); break; }   // no lo admite: insistir no lo arregla; se prueba otra vez con el siguiente cambio
        if (r.redirected) { avisa('Sin guardar: hay que volver a entrar con el PIN.'); sucio = true; break; }
        if (!r.ok) throw new Error(r.status); const j = await r.json(); avisa(''); if (j.dado) { if (finVisto) window.dadoBriska?.(j.dado); else premio = j.dado; }
      } catch { sucio = true; avisa('Sin guardar: no hay conexión. Se reintenta solo.'); reintento = setTimeout(guarda, 6000); break; }
    }
  }

  // ---------- sonido ----------
  let AC = null, mudo = false; try { mudo = localStorage.getItem('gl-mudo') === '1'; } catch { }
  const audio = () => { try { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch { AC = null; } };
  function nota(f, d = .09, tipo = 'triangle', v = .07, t0 = 0) { if (mudo || !AC) return; const t = AC.currentTime + t0, o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
  const VOZ = { briska: 175, pulga: 640, javi: 150, raquel: 290, naia: 330, marcos: 190, elsa: 360, miranda: 390, aroa: 470, paloma: 420, arriba: 240, mayor: 130, pelusin: 720, volador: 720, viejo: 110, guarda: 210 };
  const son = { voz: q => { const f = VOZ[q] || 300; nota(f, .07); nota(f * 1.12, .07, 'triangle', .06, .08); }, bien: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, .16, 'triangle', .08, i * .09)), mal: () => { nota(196, .16, 'square', .04); nota(155, .22, 'square', .04, .14); }, toque: () => nota(520, .05, 'sine', .05), calcetin: () => [660, 880].forEach((f, i) => nota(f, .12, 'sine', .08, i * .08)), plinc: () => [0, .28, .56].forEach(t => nota(1480, .2, 'sine', .1, t)) };
  const pintaMudo = () => { $('cz-mudo').classList.toggle('callado', mudo); $('cz-mudo').setAttribute('aria-pressed', !mudo); };
  $('cz-mudo').onclick = () => { mudo = !mudo; try { localStorage.setItem('gl-mudo', mudo ? '1' : '0'); } catch { } audio(); pintaMudo(); son.toque(); }; pintaMudo(); addEventListener('pointerdown', audio, true);

  // ---------- la escena ----------
  let briska, pulga; const pon = (h, clase) => { mundo.insertAdjacentHTML('beforeend', h); const n = mundo.lastElementChild; if (clase) n.classList.add(clase); return n; };
  function pinta() {
    const E = miEsc(); mundo.innerHTML = ''; mundo.className = 'cz-mundo quieto' + (E.noche ? ' cm-noche' : ''); mundo.style.width = E.ancho + 'px';
    pon(`<svg class="cz-fondo" width="${E.ancho}" height="${ALTO}" viewBox="0 0 ${E.ancho} ${ALTO}" aria-hidden="true"><use href="#cz-esc-${e.esc}"/></svg>`);
    for (const c of E.capas || []) if (M.cumple(e, c.si)) pon(`<svg style="left:${c.x}px;top:${c.y}px" width="${c.w}" height="${c.h}" aria-hidden="true"><use href="#${c.usa}"/></svg>`);
    for (const g of [...E.gente].sort((a, b) => a.y - b.y)) if (M.cumple(e, g.si)) pon(`<img data-quien="${g.id}" src="${familia(g.id)}" alt="" style="left:${g.x}px;top:${g.y - g.alto}px;height:${g.alto}px">`);
    briska = pon(`<img class="cz-briska" src="${cara(carita(E))}" alt="" style="left:${x}px">`); pulga = pon(`<img class="cz-pulga" src="${cara('pulga')}" alt="" style="left:${ladoPulga()}px">`);
    for (const c of [...E.cosas].sort((a, b) => b.w * b.h - a.w * a.h)) if (M.cumple(e, c.si)) { const b = pon(`<button type="button" class="cz-zona ${c.ir ? 'sale ' + (c.x < E.ancho / 2 ? 'izq' : '') : ''}" data-id="${c.id}" aria-label="${esc(c.nombre)}" style="left:${c.x - c.w / 2}px;top:${c.y - c.h / 2}px;width:${c.w}px;height:${c.h}px"><span>${esc(c.nombre)}</span></button>`); b.onclick = () => toca(c); }
    cap.calcetines.forEach((c, i) => { if (c.esc !== e.esc || e.c.includes(c.id)) return; const b = pon(`<button type="button" class="cz-suelto" aria-label="Un calcetín suelto" style="left:${c.x - 28}px;top:${c.y - 28}px">${calcetin(D.pintas[i])}</button>`); b.firstElementChild.style.transform = `rotate(${c.gira}deg)`; b.onclick = () => recoge(c, b); });
    mide(); requestAnimationFrame(() => requestAnimationFrame(() => mundo.classList.remove('quieto'))); cabecera(); accion(); bolsa();
  }
  const carita = E => E.cara || (E.noche ? 'sospecha' : 'normal');
  const ladoPulga = () => x > miEsc().ancho - 130 ? x - 92 : x + 92;
  function mide() { const E = miEsc(), W = visor.clientWidth, H = visor.clientHeight; s = Math.max(H / ALTO, Math.min(W / E.ancho, H / (ALTO - 105))); ox = Math.max(0, (W - E.ancho * s) / 2);   // en pantallas anchas se recorta un poco por arriba, donde no hay nada que tocar; si aún sobra, centrada
    mundo.style.setProperty('--inv', Math.min(1.6, 1 / s)); mira(x); }
  /** Lleva la cámara a una x de la escena. */
  function mira(aX) { const E = miEsc(), W = visor.clientWidth / s; cam = Math.max(0, Math.min(E.ancho - W, aX - W / 2)); coloca(); }
  const coloca = () => { mundo.style.transform = `translate(${ox - cam * s}px, ${visor.clientHeight - ALTO * s}px) scale(${s})`; };
  async function anda(aX) {
    const E = miEsc(); aX = Math.max(64, Math.min(E.ancho - 64, aX)); const d = Math.abs(aX - x); if (d < 12) { mira(x); return; }
    const t = quieto ? 0 : Math.min(.9, .15 + d / 620); briska.style.setProperty('--anda', t + 's'); pulga.style.setProperty('--anda', t + 's'); briska.classList.toggle('espejo', aX < x); briska.classList.add('anda'); x = aX; briska.style.left = x + 'px'; pulga.style.left = ladoPulga() + 'px'; mira(x); await espera(t * 1000); briska.classList.remove('anda');
  }
  const junto = c => { const d = c.w / 2 + 58, E = miEsc(), a = c.x - d, b = c.x + d; return a < 64 ? b : b > E.ancho - 64 ? a : Math.abs(a - x) < Math.abs(b - x) ? a : b; };
  function cabecera() { const o = M.objetivo(e, cap); $('cz-sitio').textContent = miEsc().titulo; $('cz-meta').textContent = o ? o.titulo : 'Capítulo resuelto'; $('cz-cuenta').innerHTML = `${calcetin(D.pintas[0])}<span>${e.c.length}/${cap.calcetines.length}</span>`; }

  // ---------- hablar ----------
  let sigue = null;
  const pasa = () => { if (sigue) { const f = sigue; sigue = null; f(); } };
  async function habla(frases) {
    const antes = ocupado; ocupado = true; raiz.classList.add('hablando');
    for (const linea of frases || []) {
      if (linea === '*') { pinta(); continue; }   // aquí cambia el dibujo de la escena
      const f = M.frase(linea), E = miEsc(), g = E.gente.find(y => y.id === f.q), c = E.cosas.find(y => y.id === f.q); let qx = f.q === 'briska' ? x : f.q === 'pulga' ? ladoPulga() : g ? g.x : c ? c.x : f.q === 'arriba' ? cam + visor.clientWidth / s / 2 : E.plinc ?? E.ancho / 2, arriba = f.q === 'briska' ? 420 : f.q === 'pulga' ? 540 : g ? g.y - g.alto : c ? c.y - c.h / 2 : f.q === 'arriba' ? 150 : 470;
      if (f.q === 'briska') { briska.src = cara(f.g); } const quien = f.q === 'briska' ? briska : f.q === 'pulga' ? pulga : mundo.querySelector(`[data-quien="${f.q}"]`);
      if (quien) { quien.classList.remove('cz-habla'); void quien.offsetWidth; quien.classList.add('cz-habla'); }
      const izq = ox + (qx - cam) * s; if (izq < 50 || izq > visor.clientWidth - 50) mira(qx);
      globo.className = `cz-globo ${f.m}`; $('cz-quien').textContent = NOMBRES[f.q] || c?.nombre || ''; $('cz-frase').textContent = f.t; globo.hidden = false;
      const W = visor.clientWidth, sx = ox + (qx - cam) * s, w = globo.offsetWidth, h = globo.offsetHeight, l = Math.max(8, Math.min(W - w - 8, sx - w / 2)); globo.style.left = l + 'px'; globo.style.top = Math.max(8, visor.clientHeight - (ALTO - arriba) * s - h - 14) + 'px'; $('cz-pico').style.left = Math.max(22, Math.min(w - 22, sx - l)) + 'px';
      f.q === 'paraalguien' ? son.plinc() : son.voz(f.q); globo.focus({ preventScroll: true });
      await new Promise(r => { sigue = r; });
    }
    globo.hidden = true; if (briska && !raiz.classList.contains('fin')) briska.src = cara(carita(miEsc())); ocupado = antes; raiz.classList.remove('hablando');
  }
  globo.onclick = ev => { ev.stopPropagation(); pasa(); };
  /** Una de las listas de frases, por turno. */
  const turno = (clave, l) => { const n = vueltas.get(clave) || 0; vueltas.set(clave, n + 1); return l[n % l.length]; };

  // ---------- hacer ----------
  async function ejecuta(r) {
    if (!r || ocupado) return; ocupado = true; const antes = e; e = M.aplica(e, { ...r, ve: null }); const cambia = JSON.stringify(antes) !== JSON.stringify(e);
    if (r.da || r.pon?.length && !r.juego) son.toque();
    const guardado = cambia ? guarda() : null; const luego = r.di?.includes('*'); if (cambia && !r.fin && !luego) pinta(); else if (!luego) bolsa();
    await habla(r.di || (r.rot && turno(r, r.rot)));
    if (r.ve) { await entra(r.ve); await habla(r.luego); ocupado = false; accion(); return; }   // ocupado hasta el final: un toque durante el fundido abriría otro diálogo encima
    ocupado = false; if (r.fin) pinta(); accion();
    if (r.papel) await papel(cap.papeles[r.papel]);
    if (r.juego) { const g = await JUEGOS[cap.juegos[r.juego].tipo](cap.juegos[r.juego]); if (g) { son.bien(); arma = null; sel = null; await ejecuta(cap.juegos[r.juego].gana); } }
    if (r.elige) await conversa(r);
    if (r.fin && !antes.f.includes('fin')) { await guardado; await fin(); }
  }
  async function toca(c) {
    if (ocupado) { pasa(); return; } son.toque();
    if (c.ir) { arma = null; sel = null; marca(); const no = M.regla(e, c.cierra); ocupado = true; await anda(c.x); ocupado = false; accion(); bolsa(); if (no) return ejecuta(no); return entra(c.ir, c.llega); }
    if (arma) { const o = arma; arma = null; sel = c; marca(); bolsa(); ocupado = true; await anda(junto(c)); ocupado = false; accion(); return ejecuta(M.regla(e, c.usar?.[o]) || { di: [turno('usar', cap.vagos.usar)] }); }
    sel = c; marca(); accion(); anda(junto(c)).then(() => briska.classList.toggle('espejo', c.x < x));
  }
  async function entra(id, llega) { visor.classList.add('funde'); await espera(180); e = { ...e, esc: id }; x = llega ?? cap.escenas[id].entra; sel = null; pinta(); guarda(); visor.classList.remove('funde'); }
  async function recoge(c, b) { if (ocupado) { pasa(); return; } b.remove(); son.calcetin(); e = { ...e, c: [...e.c, c.id] }; guarda(); cabecera(); ocupado = true; await anda(c.x); ocupado = false; await habla([e.c.length === cap.calcetines.length ? 'briska/contenta!: ¡Los diez! ¡El cajón está completo!' : turno('calcetin', cap.vagos.calcetin)]); }
  const marca = () => mundo.querySelectorAll('.cz-zona').forEach(z => z.classList.toggle('elegida', z.dataset.id === sel?.id && !sel.ir));
  function accion() {
    const A = $('cz-accion');
    if (arma) { A.innerHTML = `<p>${esc(cap.objetos[arma].nombre)}: elige dónde</p><div class="cz-verbos"><button type="button" class="cz-boton claro">Mirar</button><button type="button" class="cz-boton claro">Guardar</button></div>`; const [m, g] = A.querySelectorAll('button'); m.onclick = () => { if (!ocupado) habla(cap.objetos[arma].texto); }; g.onclick = () => { if (ocupado) return; arma = null; accion(); bolsa(); }; return; }
    if (!sel) { A.innerHTML = '<p class="nada">Toca lo que quieras investigar. Con el ojo de arriba se ve todo lo que hay.</p>'; return; }
    const c = sel, nombre = v => c.verbos?.[v] || (c.persona && v === 'coger' ? 'Hablar' : VERBOS[v]);
    A.innerHTML = `<p>${esc(c.nombre)}</p><div class="cz-verbos">${Object.keys(VERBOS).map(v => `<button type="button" class="cz-boton" data-v="${v}">${esc(nombre(v))}</button>`).join('')}</div>`;
    A.querySelectorAll('button').forEach(b => b.onclick = async () => { if (ocupado) { pasa(); return; } await ejecuta(M.regla(e, c[b.dataset.v])); marca(); });
  }
  function bolsa() {
    const O = $('cz-objetos'); O.innerHTML = e.b.length ? e.b.map(o => `<button type="button" data-o="${o}" class="${arma === o ? 'lista' : ''}" aria-pressed="${arma === o}" aria-label="${esc(cap.objetos[o].nombre)}">${usa('cz-o-' + o)}</button>`).join('') : 'La bolsa, vacía';
    O.querySelectorAll('button').forEach(b => b.onclick = () => { if (ocupado) { pasa(); return; } son.toque(); arma = arma === b.dataset.o ? null : b.dataset.o; sel = null; marca(); accion(); bolsa(); });
  }
  $('cz-pista').onclick = async () => {
    if (ocupado) { pasa(); return; } const o = M.objetivo(e, cap); if (!o) return habla(['pulga: Este capítulo ya está. Si acaso, los calcetines del cajón.']);
    const n = e.h[o.hecho] || 0, i = Math.min(n, 2); if (n < 3) { e = { ...e, p: e.p + 1, h: { ...e.h, [o.hecho]: n + 1 } }; guarda(); } await habla([`pulga: ${o.pistas[i]}`]);
  };
  $('cz-ver').onclick = () => { mundo.classList.add('cz-ver'); clearTimeout(mundo.t); mundo.t = setTimeout(() => mundo.classList.remove('cz-ver'), 2600); };

  // arrastrar para mirar la escena; tocar donde no hay nada: la cosa más cercana o, si no, andar hasta ahí
  let ar = null, arrastrado = false;
  visor.addEventListener('pointerdown', ev => { arrastrado = false; ar = { x: ev.clientX, cam }; });
  addEventListener('pointermove', ev => { if (!ar || !globo.hidden) return; const d = ev.clientX - ar.x; if (!arrastrado && Math.abs(d) < 9) return; arrastrado = true; mundo.classList.add('quieto'); cam = Math.max(0, Math.min(miEsc().ancho - visor.clientWidth / s, ar.cam - d / s)); coloca(); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { if (ar && arrastrado) mundo.classList.remove('quieto'); ar = null; });
  visor.addEventListener('click', ev => {
    if (arrastrado) { ev.stopPropagation(); ev.preventDefault(); arrastrado = false; return; } if (ocupado) { ev.stopPropagation(); pasa(); return; } if (ev.target.closest('button')) return;
    let cerca = null, d0 = 24; for (const z of mundo.querySelectorAll('button')) { const r = z.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom)); if (d < d0) { d0 = d; cerca = z; } }
    if (cerca) cerca.click(); else { sel = null; marca(); accion(); anda(cam + (ev.clientX - visor.getBoundingClientRect().left - ox) / s); }
  }, true);
  new ResizeObserver(() => { mundo.classList.add('quieto'); mide(); requestAnimationFrame(() => mundo.classList.remove('quieto')); }).observe(visor);

  // ---------- capas: papeles, conversación, paneles y final ----------
  let cierraCapa = null, foco = null;
  /** Abre una hoja y espera a que se cierre. «prepara» recibe la hoja y la función de cerrar con un valor. */
  const abre = (html, prepara, clase = '', conX = true) => new Promise(ok => {
    foco ||= document.activeElement; const C = $('cz-capa'), H = $('cz-hoja'); C.className = 'cz-capa ' + clase; H.className = 'cz-hoja'; H.innerHTML = (conX ? '<button type="button" class="cz-ico cz-cierra" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : '') + html; C.hidden = false; C.scrollTop = 0; ocupado = true;
    const cierra = v => { C.hidden = true; H.innerHTML = ''; cierraCapa = null; ocupado = false; foco?.isConnected && foco.focus?.({ preventScroll: true }); foco = null; ok(v); };
    cierraCapa = conX ? () => cierra(null) : null; if (conX) H.querySelector('.cz-cierra').onclick = () => cierra(null); C.onclick = ev => { if (ev.target === C) cierraCapa?.(); }; prepara?.(H, cierra); H.focus({ preventScroll: true });
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (cierraCapa) cierraCapa(); else pasa(); } });
  const negrita = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), hoja = p => `<div class="cz-papel"><h3>${esc(p.titulo)}</h3>${p.lineas.map(l => `<p>${negrita(l)}</p>`).join('')}<footer>${esc(p.firma)}</footer></div>`;
  const papel = p => abre(`<h2>Un papel</h2>${hoja(p)}<button type="button" class="cz-boton ancho">Leído</button>`, (H, cierra) => { H.querySelector('.ancho').onclick = () => cierra(1); });
  const dichas = new Set();
  async function conversa(r) {
    for (;;) {
      const l = r.elige.filter(o => M.cumple(e, o.si));
      const i = await abre(`<div class="cz-opciones">${l.map((o, k) => `<button type="button" class="cz-boton claro ${dichas.has(o) ? 'dicho' : ''}" data-k="${k}">${esc(o.t)}</button>`).join('')}<button type="button" class="cz-boton" data-k="-1">Nada más</button></div>`, (H, cierra) => H.querySelectorAll('button').forEach(b => b.onclick = () => cierra(+b.dataset.k)), 'abajo', false);
      if (i == null || i < 0) return; dichas.add(l[i]); await ejecuta(l[i]); if (l[i].ve || l[i].fin) return;
    }
  }
  const memoria = {}, notaDe = j => !j.papel ? '' : e.f.includes(j.sabe) ? `<button type="button" class="cz-boton claro ancho" data-nota>Volver a leer el papel</button><div data-papel hidden>${hoja(cap.papeles[j.papel])}</div>` : `<p>${esc(j.falta)}</p>`;
  const conNota = H => { const b = H.querySelector('[data-nota]'), p = H.querySelector('[data-papel]'); if (b) b.onclick = () => { p.hidden = !p.hidden; b.textContent = p.hidden ? 'Volver a leer el papel' : 'Guardar el papel'; }; };
  const fallo = (H, j) => { son.mal(); H.querySelector('.cz-dice').textContent = turno(j, j.mal); H.classList.remove('no'); void H.offsetWidth; H.classList.add('no'); };
  const JUEGOS = {
    mandos: j => abre(`<h2>${esc(j.titulo)}</h2><p>${esc(j.ayuda)}</p><div data-d></div><p class="cz-dice" aria-live="polite"></p><button type="button" class="cz-boton rojo ancho" data-va>${esc(j.boton)}</button>${notaDe(j)}`, (H, cierra) => {
      const v = memoria[j.titulo] ||= [...j.empieza], pintaD = () => { H.querySelector('[data-d]').innerHTML = j.diales.map((d, i) => `<div class="cz-dial"><b>${esc(d.nombre)}</b><button type="button" class="cz-boton claro" data-i="${i}" data-m="-1" aria-label="${esc(d.nombre)}: menos">−</button><output>${esc(d.op[v[i]])}</output><button type="button" class="cz-boton claro" data-i="${i}" data-m="1" aria-label="${esc(d.nombre)}: más">+</button></div>`).join(''); H.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const i = +b.dataset.i, n = j.diales[i].op.length; v[i] = Math.max(0, Math.min(n - 1, v[i] + +b.dataset.m)); son.toque(); const m = b.dataset.m; pintaD(); H.querySelector(`[data-i="${i}"][data-m="${m}"]`).focus(); }); };
      pintaD(); conNota(H); H.querySelector('[data-va]').onclick = () => M.mandosBien(j, v) ? cierra(true) : fallo(H, j);
    }),
    cuerda: j => abre(`<h2>${esc(j.titulo)}</h2><p>${esc(j.ayuda)}</p><p class="cz-lados"><span>◂ ${esc(j.izq)}</span><span>${esc(j.der)} ▸</span></p><div class="cz-cuerda"></div><p class="cz-dice" aria-live="polite"></p><button type="button" class="cz-boton rojo ancho" data-va>${esc(j.boton)}</button>${notaDe(j)}`, (H, cierra) => {
      const o = memoria[j.titulo] ||= [...j.empieza]; let uno = -1; const C = H.querySelector('.cz-cuerda');
      const pintaC = () => { C.innerHTML = o.map((k, i) => `<button type="button" data-i="${i}" class="${i === uno ? 'toca' : ''}">${usa('cz-p-' + k, 80, 100)}${esc(j.cosas[k])}</button>`).join(''); C.querySelectorAll('button').forEach(b => b.onclick = () => { const i = +b.dataset.i; son.toque(); if (uno < 0) uno = i; else { [o[uno], o[i]] = [o[i], o[uno]]; uno = -1; } pintaC(); C.children[i].focus(); }); };
      pintaC(); conNota(H); H.querySelector('[data-va]').onclick = () => M.cuerdaBien(j, o) ? cierra(true) : fallo(H, j);
    }),
    parejas: j => abre(`<h2>${esc(j.titulo)}</h2><p>${esc(j.ayuda)}</p><div class="cz-montones"></div><p class="cz-dice" aria-live="polite"></p>`, (H, cierra) => {
      const l = j.calcetines.flatMap(c => Array(c.n).fill(c)); for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
      const C = H.querySelector('.cz-montones'), di = H.querySelector('.cz-dice'); let uno = -1, quedan = Math.floor(l.length / 2);
      C.innerHTML = l.map((c, i) => `<button type="button" data-i="${i}" aria-label="Calcetín ${i + 1}">${calcetin(c)}</button>`).join('');
      C.querySelectorAll('button').forEach((b, i) => b.onclick = () => {
        if (uno === i) { b.classList.remove('toca'); uno = -1; return; } if (uno < 0) { uno = i; b.classList.add('toca'); son.toque(); return; }
        const a = C.children[uno]; a.classList.remove('toca'); const bien = M.pareja(l[uno], l[i]); uno = -1; if (!bien) return fallo(H, j);
        son.calcetin(); for (const q of [a, b]) { q.classList.add('fuera'); q.disabled = true; } di.textContent = --quedan ? `Pareja. ${quedan === 1 ? 'Queda una' : `Quedan ${quedan}`}.` : j.sobra; if (!quedan) setTimeout(() => cierra(true), 1300);
      });
    }),
    // escuchar una melodía y repetirla. A los tres fallos de la misma ronda, el orden sale escrito
    eco: j => abre(`<h2>${esc(j.titulo)}</h2><p>${esc(j.ayuda)}</p><div class="cz-coro">${j.voces.map((v, i) => `<button type="button" data-i="${i}" aria-label="${esc(v.n)}, la ${i + 1}">${usa('cz-pelusa-' + (i + 1), 80, 80)}<b>${i + 1}</b></button>`).join('')}</div><p class="cz-dice" aria-live="polite"></p><button type="button" class="cz-boton rojo ancho" data-oye>Escuchar</button>`, (H, cierra) => {
      const C = H.querySelector('.cz-coro'), di = H.querySelector('.cz-dice'), oye = H.querySelector('[data-oye]'), v = memoria[j.titulo] ||= { ronda: 0, fallos: 0 }; let dado = [], suena = false, oido = false;
      const canta = (i, t = 340) => { nota(j.voces[i].f, .34, 'sine', .12); const b = C.children[i]; b.classList.remove('canta'); void b.offsetWidth; b.classList.add('canta'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('canta'), t); };
      const chuleta = () => v.fallos > 2 ? ` El orden: ${j.rondas[v.ronda].map(i => i + 1).join(', ')}.` : '';
      async function toca() { if (suena) return; suena = true; oido = true; dado = []; oye.disabled = true; di.textContent = 'Escucha…'; await espera(350); for (const i of j.rondas[v.ronda]) { if (!C.isConnected) return; canta(i); await espera(v.fallos ? 700 : 560); } suena = false; oye.disabled = false; oye.textContent = 'Escuchar otra vez'; di.textContent = `Te toca: ${j.rondas[v.ronda].length} notas.${chuleta()}`; }
      oye.onclick = toca; di.textContent = `Ronda ${v.ronda + 1} de ${j.rondas.length}.`;
      C.querySelectorAll('button').forEach((b, i) => b.onclick = async () => {
        if (suena) return; canta(i, 220); if (!oido) return; dado.push(i); const r = j.rondas[v.ronda], n = dado.length;
        if (r[n - 1] !== i) { v.fallos++; dado = []; suena = true; oye.disabled = true; await espera(320); if (!C.isConnected) return; fallo(H, j); await espera(1500); suena = false; if (C.isConnected) toca(); return; }
        if (n < r.length) { di.textContent = `${n} de ${r.length}.${chuleta()}`; return; }
        suena = true; oye.disabled = true; if (v.ronda === j.rondas.length - 1) { di.textContent = '¡Plinc!'; await espera(650); if (C.isConnected) cierra(true); return; }
        di.textContent = j.sigue[v.ronda] || j.sigue.at(-1); v.ronda++; v.fallos = 0; await espera(1500); suena = false; if (C.isConnected) toca();
      });
    }),
  };
  async function fin() {
    if (premio) { const d = premio; premio = null; await window.dadoBriska?.(d); } finVisto = true;
    const n = e.c.length, sig = D.siguiente, r = await abre(`<div class="cz-fin"><img src="${cara(cap.gesto || 'susto')}" alt=""><h2>Continuará…</h2>${cap.cierre.map(t => `<p>${esc(t)}</p>`).join('')}<p><small>${n} de ${cap.calcetines.length} calcetines en el cajón · ${e.p === 0 ? 'sin una sola pista' : e.p === 1 ? 'una pista' : e.p + ' pistas'}</small></p>
      ${sig?.abierto ? `<a class="cz-boton rojo ancho" href="/Juegos/Calcetin?cap=${sig.n}">Capítulo ${sig.n}</a>` : ''}<a class="cz-boton ${sig?.abierto ? 'claro' : 'rojo'} ancho" href="/Juegos/Calcetin">Volver a los capítulos</a>${n < cap.calcetines.length ? '<button type="button" class="cz-boton claro ancho" data-r="busca">Buscar los calcetines que faltan</button>' : ''}<button type="button" class="cz-boton claro ancho" data-r="cero">Jugarlo otra vez</button></div>`, (H, cierra) => H.querySelectorAll('[data-r]').forEach(b => b.onclick = () => cierra(b.dataset.r)));
    if (r === 'cero') { e = { ...deCero(), c: e.c }; vueltas = new Map(); dichas.clear(); for (const k in memoria) delete memoria[k]; x = miEsc().entra; pinta(); empieza(); }
  }
  async function empieza() { if (!e.f.includes('empezado')) { await habla(cap.intro); e = M.aplica(e, { pon: ['empezado'] }); guarda(); pinta(); } else if (e.f.includes('fin')) await fin(); }

  pinta(); (document.fonts?.ready || Promise.resolve()).then(() => empieza());
})();
