// La prueba del olfato de China (Pages/Mundo/Murdokus): el tablero es el de siempre (adviento.js). Esto solo escucha la
// respuesta de «Resolver» para enseñar, debajo, qué viene ahora: el siguiente caso o, con el quinto, la Briska de la Ópera.
(() => {
  const fin = document.getElementById('mkc-fin'); if (!fin) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const datos = JSON.parse(document.getElementById('datos')?.textContent || '{}');
  const pinta = j => {
    const b = j && j.briska;
    fin.innerHTML = `${b ? `<div class="pc-briska">${b.img ? `<img src="${esc(b.img)}" alt="" />` : ''}<p><small>Briska nueva</small><b>${esc(b.nombre)}</b><span>${esc(b.frase)}</span></p></div>` : ''}
      ${j && j.superada ? '<p class="mkc-hecho"><b>Cinco de cinco.</b> Prueba del olfato, superada.</p>' : ''}
      <a class="pc-boton" href="${j && j.superada ? '/Mundo/China' : '/Mundo/Murdokus'}">${j && j.superada ? 'Volver con el maestro' : j ? 'A por el siguiente caso' : 'Volver a los casos'}</a>`;
    fin.hidden = false;
  };
  if (datos.resuelta) { pinta(null); return; }
  const f0 = window.fetch;
  window.fetch = async function (u, o) {
    const r = await f0.apply(this, arguments);
    try {
      if (String(u).includes('handler=Resolver') && r.ok) { const j = await r.clone().json(); if (j && j.ok) setTimeout(() => pinta(j), 900); }
    } catch { }
    return r;
  };
})();
