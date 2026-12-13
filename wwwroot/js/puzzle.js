// Puzzles (ver Pages/Juegos/Puzzle.cshtml.cs). El motor de las piezas está en puzzle-motor.js; aquí,
// el puzzle de la casa (compartido, piezas ganadas jugando) y los rápidos (16/36/64 contra el reloj).
// Las piezas se arrastran al tablero o se tocan y luego se toca su sitio. Solo encajan en su sitio.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('pz-datos').textContent);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const post = (h, body) => fetch(`/Juegos/Puzzle?handler=${h}`, { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify(body) })
    .then(r => r.ok ? r.json() : null).catch(() => null);
  const nombre = u => D.nombres[u] || '¿?';

  const { crear, sonidoFin: sFin } = window.PuzzleMotor;   // ver puzzle-motor.js

  // ---------- Avisos ----------
  function aviso(html) {
    const a = document.createElement('div'); a.className = 'pz-aviso';
    a.innerHTML = `<div>${html}<button type="button" class="btn primario ancho" style="margin-top:12px">¡Vale!</button></div>`;
    a.querySelector('button').onclick = () => a.remove();
    document.body.appendChild(a);
  }
  let tt;
  function toast(t) {
    let e = document.querySelector('.pz-toast');
    if (!e) { e = document.createElement('div'); e.className = 'pz-toast'; document.body.appendChild(e); }
    e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 2200);
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ---------- Pestañas ----------
  let pest = location.hash === '#rapido' ? 'rapido' : 'casa';
  function verPestana(p) {
    pest = p;
    document.querySelectorAll('[data-pest]').forEach(b => b.classList.toggle('activa', b.dataset.pest === p));
    $('pz-casa').hidden = p !== 'casa'; $('pz-rapido').hidden = p !== 'rapido';
    history.replaceState(null, '', p === 'rapido' ? '#rapido' : location.pathname);
    if (p === 'casa') casa?.pintar(); else R?.pintar();
  }
  document.querySelectorAll('[data-pest]').forEach(b => b.addEventListener('click', () => verPestana(b.dataset.pest)));
  document.querySelectorAll('[data-guia]').forEach(b => b.addEventListener('click', () => {
    const on = !b.classList.contains('activo'); b.classList.toggle('activo', on);
    (b.closest('#pz-casa') ? casa : R)?.guia(on);
  }));

  // ---------- El puzzle de la casa ----------
  let C = D.casa, casa = null;
  const puestasDe = () => Object.keys(C.puestas).map(Number);
  function textoCasa() {
    const n = Object.keys(C.puestas).length, T = C.cols * C.filas;
    $('pz-barra').style.width = (100 * n / T) + '%';
    $('pz-cuenta').textContent = `${n} de ${T} piezas puestas`;
    $('pz-mias').innerHTML = C.fin ? '' : C.mias.length ? `🧩 Tienes <b>${C.mias.length}</b> ${C.mias.length === 1 ? 'pieza' : 'piezas'} por poner`
      : C.repartidas >= T ? 'Ya están repartidas todas: ¡a ver quién pone la última!'
      : C.hoy >= C.max ? `Hoy ya has ganado tus ${C.max} piezas. Mañana, más 🐾` : 'Termina una partida de cualquier juego y te llega una pieza 🎮';
    const cuenta = {};
    Object.values(C.puestas).forEach(u => cuenta[u] = (cuenta[u] || 0) + 1);
    const lista = Object.entries(cuenta).sort((a, b) => b[1] - a[1]).map(([u, c]) => `${esc(nombre(+u))} <b>${c}</b>`).join(' · ');
    $('pz-quien').innerHTML = lista ? `Han puesto piezas: ${lista}` : 'Aún no ha puesto nadie ninguna pieza. ¿Empiezas tú?';
    if (C.fin) $('pz-casa-txt').innerHTML = `¡Terminado! 🎉 Ganaron la <b>Briska Socorrista</b>: ${C.premiados.map(u => esc(nombre(u))).join(', ')}.`;
    document.querySelector('#pz-casa [data-zoom]').hidden = !!C.fin;
  }
  function celebrar() {
    sFin();
    aviso(`<img src="/img/briska/premios/socorrista.webp" alt="" /><h2>¡Puzzle de la casa terminado!</h2><p>Todos los que habéis puesto alguna pieza ganáis la <b>Briska Socorrista</b>. Ya está en vuestro Salón de la BriskaFama 🏛️</p>`);
  }
  casa = crear({
    cont: $('pz-casa-juego'), src: C.img, cols: C.cols, filas: C.filas, semilla: C.semilla, puestas: puestasDe(), bandeja: C.mias,
    alTocar: i => toast(`Esta pieza la puso ${nombre(C.puestas[i])}`),
    alPoner: async i => {
      const j = await post('Colocar', { id: i });
      if (!j) { toast('No se ha podido guardar: ¿hay cobertura?'); return false; }
      C = j.casa; textoCasa();
      if (j.terminado) celebrar();
      return j.ok;
    },
  });
  textoCasa();
  document.querySelector('#pz-casa [data-zoom]').addEventListener('click', e => {
    const z = casa.zoom === 1 ? 2 : 1; casa.fijaZoom(z);
    e.currentTarget.textContent = z === 1 ? '🔍 Acercar' : '🔍 Alejar';
  });
  setInterval(async () => {
    if (document.hidden || pest !== 'casa' || C.fin) return;
    const j = await fetch('/Juegos/Puzzle?handler=Casa').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!j) return;
    const antes = C.fin; C = j; casa.actualizar(puestasDe(), C.mias); textoCasa();
    if (!antes && C.fin && C.premiados.includes(D.yo)) celebrar();
  }, 20000);

  // ---------- Rápidos ----------
  let elegida = D.imagenes[0].id, n = 36, R = null, t0 = 0, reloj = 0, acabado = false;
  $('pz-imgs').innerHTML = D.imagenes.map(i => `<button type="button" data-img="${i.id}"><img src="${i.src}" alt="" loading="lazy" /><small>${esc(i.nombre)}</small></button>`).join('');
  const pintaEleccion = () => {
    document.querySelectorAll('[data-img]').forEach(b => b.classList.toggle('activa', b.dataset.img === elegida));
    document.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('activa', +b.dataset.n === n));
    document.querySelectorAll('[data-mejor]').forEach(e => { const m = D.mejores[e.dataset.mejor]; e.textContent = m ? `récord ${mmss(m)}` : ''; });
  };
  document.querySelectorAll('[data-img]').forEach(b => b.addEventListener('click', () => { elegida = b.dataset.img; pintaEleccion(); }));
  document.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; pintaEleccion(); }));
  pintaEleccion();

  function empezar() {
    const im = D.imagenes.find(i => i.id === elegida), lado = Math.round(Math.sqrt(n));
    const todas = [...Array(n).keys()];
    for (let i = todas.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [todas[i], todas[j]] = [todas[j], todas[i]]; }
    $('pz-elegir').hidden = true; $('pz-partida').hidden = false; acabado = false;
    document.querySelectorAll('#pz-partida .pz-btn.activo').forEach(b => b.classList.remove('activo'));
    R = crear({
      cont: $('pz-rapido-juego'), src: im.src, cols: lado, filas: lado, semilla: Math.floor(Math.random() * 1e9), bandeja: todas,
      alCargar: () => { t0 = performance.now(); },
      alAcabar: terminar,
    });
    $('pz-reloj').textContent = '0:00';
    clearInterval(reloj);
    reloj = setInterval(() => { if (t0 && !acabado) $('pz-reloj').textContent = mmss(Math.floor((performance.now() - t0) / 1000)); }, 500);
  }
  async function terminar() {
    acabado = true; clearInterval(reloj);
    const seg = Math.max(1, Math.round((performance.now() - t0) / 1000));
    $('pz-reloj').textContent = mmss(seg);
    sFin();
    const j = await post('Rapido', { n, seg });
    const antes = D.mejores[n];
    if (j?.mejor) D.mejores[n] = j.mejor;
    aviso(`<p class="pz-grande">🧩</p><h2>¡Hecho en ${mmss(seg)}!</h2>
      <p>${j?.record ? `🏆 <b>¡Récord tuyo!</b>${antes ? ` (antes: ${mmss(antes)})` : ''}` : antes ? `Tu récord sigue en ${mmss(antes)}.` : ''}</p>
      ${j?.socorrista ? `<img src="/img/briska/premios/socorrista.webp" alt="" /><p>¡Has ganado la <b>Briska Socorrista</b>! Ya está en tu Salón de la BriskaFama 🏛️</p>` : ''}`);
    if (j?.dado) setTimeout(() => window.dadoBriska?.(j.dado), 1800);
  }
  $('pz-empezar').addEventListener('click', empezar);
  $('pz-salir').addEventListener('click', () => {
    if (!acabado && !confirm('¿Dejas este puzzle a medias?')) return;
    clearInterval(reloj); R?.destruir(); R = null;
    $('pz-partida').hidden = true; $('pz-elegir').hidden = false; pintaEleccion();
  });
  document.querySelector('#pz-partida [data-bordes]').addEventListener('click', e => {
    const on = !e.currentTarget.classList.contains('activo'); e.currentTarget.classList.toggle('activo', on); R?.bordes(on);
  });

  verPestana(pest);
})();
