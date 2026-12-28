// La sala de espera del reto en vivo (/Juegos/Reto). Cuando empieza la cuenta atrás se va a la página del juego (reto-vivo.js).
(function () {
  const raiz = document.getElementById('rv-sala'); if (!raiz) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  let juego = raiz.querySelector('#rv-juegos .puesta')?.dataset.juego, min = 2, en = false, yendo = false;
  function elige(caja, b) { for (const x of $(caja).children) x.classList.toggle('puesta', x === b); }
  $('rv-juegos').addEventListener('click', e => { const b = e.target.closest('[data-juego]'); if (b) { juego = b.dataset.juego; elige('rv-juegos', b); } });
  $('rv-min').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (b) { min = +b.dataset.min; elige('rv-min', b); } });
  async function pide(handler, datos) {
    const r = await fetch('/Juegos/Reto?handler=' + handler, { method: 'POST', headers: { RequestVerificationToken: token() }, body: new URLSearchParams(datos || {}) });
    if (r.ok) pinta(await r.json());
  }
  function pinta(e) {
    if (yendo) return;
    if (e.fase === 'cuenta' || e.fase === 'juego') { yendo = true; location.href = e.url + '?reto=1'; return; }
    if (e.fase === 'fin') { pide('Revancha'); return; }
    const dentro = e.fase === 'sala';
    $('rv-nuevo').hidden = dentro; $('rv-espera').hidden = !dentro;
    if (dentro) {
      en = true; $('rv-aviso').hidden = true;
      $('rv-titulo').textContent = `${e.emoji} ${e.nombre} · ${e.min} min`;
      $('rv-gente').innerHTML = e.jugadores.map(j => `<li>${esc(j.nombre)}${j.id === e.yo ? ' (tú)' : ''}</li>`).join('');
      const manda = e.creador === e.yo, faltan = e.jugadores.length < 2;
      $('rv-empezar').hidden = !manda; $('rv-empezar').disabled = faltan;
      $('rv-pista').textContent = faltan ? 'Esperando a alguien. Que abra Juegos y entre en «Reto en vivo».' : manda ? 'Cuando estéis todos, dale.' : 'Esperando a que empiece quien lo ha montado.';
    } else {
      $('rv-crear').disabled = e.llenas;
      $('rv-abiertas').innerHTML = (e.salas.length ? '<h2>Te esperan</h2>' : '') + e.salas.map(s => `<button type="button" class="rv-abierta" data-sala="${s.id}"><span aria-hidden="true">${s.emoji}</span> <b>${s.quien.map(esc).join(', ')}</b><small>${esc(s.juego)} · ${s.min} min · entrar</small></button>`).join('');
      if (en) { en = false; $('rv-aviso').hidden = false; $('rv-aviso').textContent = 'Reto cancelado.'; }
    }
  }
  $('rv-crear').addEventListener('click', () => pide('Crear', { juego, min }));
  $('rv-abiertas').addEventListener('click', e => { const b = e.target.closest('[data-sala]'); if (b) pide('Unirse', { sala: b.dataset.sala }); });
  $('rv-empezar').addEventListener('click', () => pide('Empezar'));
  $('rv-salir').addEventListener('click', () => { en = false; pide('Salir'); });
  async function sondea() {
    try { const r = await fetch('/Juegos/Reto?handler=Estado', { cache: 'no-store' }); if (r.ok) pinta(await r.json()); } catch { }
    setTimeout(sondea, document.hidden ? 4000 : 1000);
  }
  sondea();
})();
