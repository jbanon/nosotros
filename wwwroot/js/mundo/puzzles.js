// La prueba de la paciencia de cada país (ver Pages/Mundo/Puzzles.cshtml.cs y Services/PuzzlesMundo.cs). La página de un país
// que no sea China dice en #pc cuál es su dirección (data-base) y la de su portada (data-pais).
// Seis puzzles con el motor de siempre (puzzle-motor.js): se elige uno, cuántas piezas, se monta contra el reloj
// y al terminar sale su ficha, con el dato, la pulga y el autor de la foto.
(() => {
  const $ = id => document.getElementById(id);
  const D = JSON.parse($('pc-datos').textContent);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const { crear, sonidoFin } = window.PuzzleMotor;
  const raiz = document.documentElement;
  const BASE = $('pc').dataset.base || '/Mundo/Puzzles', PAIS = $('pc').dataset.pais || '/Mundo/China';

  let P = null, n = 36, R = null, t0 = 0, reloj = 0, jugando = false, cambio = false;
  // El reloj solo corre con la página a la vista: un puzzle que se deja para mañana no suma la noche
  let acum = 0;
  const llevo = () => acum + (t0 && !document.hidden ? performance.now() - t0 : 0);
  document.addEventListener('visibilitychange', () => {
    if (!jugando || !R) return;
    if (document.hidden) { if (t0) acum += performance.now() - t0; t0 = 0; } else if (acum || cargado) t0 = performance.now();
  });
  let cargado = false;

  // ---------- La ficha: elegir piezas ----------
  function pintaTams() {
    document.querySelectorAll('#pc-ficha [data-n]').forEach(b => b.classList.toggle('activa', +b.dataset.n === n));
    document.querySelectorAll('#pc-ficha [data-mejor]').forEach(e => { const m = D.mejores[e.dataset.mejor]; e.textContent = m ? `récord ${mmss(m)}` : ''; });
  }
  function abrirFicha(id) {
    P = D.puzzles.find(p => p.id === id); if (!P) return;
    const h = D.hechos[id];
    n = h ? Math.min(64, h.n < 36 ? 36 : h.n) : 16;   // la primera vez, de paseo; después, lo último que hizo (o subir a 36)
    $('pc-ficha-img').src = P.img; $('pc-ficha-titulo').textContent = P.titulo; $('pc-ficha-lugar').textContent = P.lugar;
    pintaTams();
    $('pc-ficha').hidden = false; raiz.classList.add('pc-fija');
    $('pc-montar').focus();
  }
  function cerrarFicha() { $('pc-ficha').hidden = true; raiz.classList.remove('pc-fija'); }
  document.querySelectorAll('[data-puzzle]').forEach(b => b.addEventListener('click', () => abrirFicha(b.dataset.puzzle)));
  document.querySelectorAll('#pc-ficha [data-n]').forEach(b => b.addEventListener('click', () => { n = +b.dataset.n; pintaTams(); }));
  $('pc-ficha-cierra').addEventListener('click', cerrarFicha);
  $('pc-ficha').addEventListener('click', e => { if (e.target === $('pc-ficha')) cerrarFicha(); });

  // ---------- La partida ----------
  function montar() {
    const lado = Math.round(Math.sqrt(n)), todas = [...Array(n).keys()];
    for (let i = todas.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [todas[i], todas[j]] = [todas[j], todas[i]]; }
    $('pc-ficha').hidden = true; $('pc-partida').hidden = false; raiz.classList.add('pc-fija');
    $('pc-nombre').textContent = P.titulo; $('pc-reloj').textContent = '0:00';
    document.querySelectorAll('#pc-partida .pc-chip.activo').forEach(b => b.classList.remove('activo'));
    jugando = true; t0 = 0; acum = 0; cargado = false;
    history.pushState({ pc: 1 }, '');   // para que «atrás» pregunte antes de tirar el puzzle
    R = crear({
      cont: $('pc-juego'), src: P.img, cols: lado, filas: lado, semilla: Math.floor(Math.random() * 1e9), bandeja: todas,
      alCargar: () => { cargado = true; if (!document.hidden) t0 = performance.now(); },
      alAcabar: terminar,
    });
    clearInterval(reloj);
    reloj = setInterval(() => { if (cargado && jugando) $('pc-reloj').textContent = mmss(Math.floor(llevo() / 1000)); }, 500);
  }
  function cerrarPartida() {
    jugando = false; clearInterval(reloj); R?.destruir(); R = null;
    $('pc-partida').hidden = true; raiz.classList.remove('pc-fija');
  }
  function salir() {
    if (jugando && !confirm('¿Dejas este puzzle a medias?')) return;
    cerrarPartida();
    if (history.state?.pc) history.back();
    if (cambio) location.reload();
  }
  $('pc-montar').addEventListener('click', montar);
  $('pc-salir').addEventListener('click', salir);
  addEventListener('popstate', () => {
    if ($('pc-partida').hidden) return;
    if (jugando && !confirm('¿Dejas este puzzle a medias?')) { history.pushState({ pc: 1 }, ''); return; }
    cerrarPartida(); $('pc-fin').hidden = true;
    if (cambio) location.reload();
  });
  document.querySelector('#pc-partida [data-bordes]').addEventListener('click', e => {
    const on = !e.currentTarget.classList.contains('activo'); e.currentTarget.classList.toggle('activo', on); R?.bordes(on);
  });
  document.querySelector('#pc-partida [data-guia]').addEventListener('click', e => {
    const on = !e.currentTarget.classList.contains('activo'); e.currentTarget.classList.toggle('activo', on); R?.guia(on);
  });

  // ---------- El final ----------
  const apuntar = seg => fetch(BASE + '?handler=Hecho', { method: 'POST', headers: { 'Content-Type': 'application/json', RequestVerificationToken: token() }, body: JSON.stringify({ id: P.id, n, seg }) })
    .then(r => r.ok ? r.json() : null).catch(() => null);

  async function terminar() {
    jugando = false; clearInterval(reloj);
    const seg = Math.max(1, Math.round(llevo() / 1000));
    $('pc-reloj').textContent = mmss(seg);
    sonidoFin();
    fin(seg, await apuntar(seg));
  }
  function fin(seg, j) {
    const antes = D.mejores[n];
    if (j) { cambio = true; if (j.mejor) D.mejores[n] = j.mejor; D.hechos[P.id] = { n, s: seg }; }
    const briska = (j?.briskas || []).map(b => `<div class="pc-briska">${b.img ? `<img src="${esc(b.img)}" alt="" />` : ''}<p><small>Briska nueva</small><b>${esc(b.nombre)}</b><span>${esc(b.frase)}</span></p></div>`).join('');
    $('pc-fin-hoja').innerHTML = `
      <img src="${esc(P.img)}" alt="" />
      <p class="pc-ante">${n} piezas · ${mmss(seg)}</p>
      <h2 id="pc-fin-titulo">${esc(P.titulo)}</h2>
      ${j ? `<p class="pc-marca">${j.superada && j.primera ? `<b>¡${['', 'El único', 'Los dos', 'Los tres', 'Los cuatro', 'Los cinco', 'Los seis'][D.puzzles.length] || 'Todos'}! Prueba de la paciencia, superada.</b>` : j.primera ? `<b>Montado.</b> Llevas ${j.hechos} de ${D.puzzles.length}.` : 'Montado otra vez.'}${j.record ? ` Récord tuyo de ${n} piezas${antes ? ` (antes, ${mmss(antes)})` : ''}.` : ''}</p>`
          : `<p class="pc-marca mal">No se ha podido guardar. ¿Hay cobertura?</p>`}
      ${briska}
      <p class="pc-dato">${esc(P.dato)}</p>
      <p class="pc-pulga"><small>Bripulgosa, cronista</small>${esc(P.pulga)}</p>
      <p class="pc-credito">${P.licenciaUrl ? `Foto: ${esc(P.autor)} · <a href="${esc(P.licenciaUrl)}" target="_blank" rel="noopener">${esc(P.licencia)}</a>` : `Pintura: ${esc(P.autor)}. Dominio público.`} · <a href="${esc(P.fuente)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>
      ${j ? '' : '<button type="button" class="pc-boton" id="pc-reintenta">Guardar otra vez</button>'}
      <button type="button" class="pc-boton ${j ? '' : 'suave'}" id="pc-seguir">${j?.superada && j.primera ? 'Volver con el maestro' : 'A por otro'}</button>`;
    $('pc-fin').hidden = false;
    $('pc-reintenta')?.addEventListener('click', async e => { e.currentTarget.disabled = true; e.currentTarget.textContent = 'Guardando…'; fin(seg, await apuntar(seg)); });
    $('pc-seguir').addEventListener('click', () => { location.href = j?.superada && j.primera ? PAIS : BASE; });
    $('pc-seguir').focus();
    if (j?.dado) setTimeout(() => window.dadoBriska?.(j.dado), 1800);
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pc-ficha').hidden) cerrarFicha(); });
})();
