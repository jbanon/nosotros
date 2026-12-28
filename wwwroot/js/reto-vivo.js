// El reto en vivo dentro del juego (?reto=1): marcador de los rivales, el pedo de Briska, las reapariciones y el podio.
// El juego (cruza.js, croquetas.js) deja `window.RetoJuego`: empezar(semilla, alMorir), revive(), puntos(), ralentizar(s), para().
(function () {
  if (!new URLSearchParams(location.search).has('reto')) return;
  const G = window.RetoJuego; if (!G) return;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  const capa = document.createElement('div');
  capa.className = 'rv-capa';
  capa.innerHTML = '<div class="rv-velo" hidden><div class="rv-caja"></div></div>';
  document.body.appendChild(capa); document.body.classList.add('rv-on');
  const velo = capa.firstChild, caja = velo.firstChild;
  const barra = document.createElement('div'); barra.className = 'rv-barra'; barra.innerHTML = '<b class="rv-reloj">–</b><ul></ul>';
  const boton = document.createElement('button'); boton.type = 'button'; boton.className = 'rv-pedo'; boton.disabled = true; boton.innerHTML = '<span aria-hidden="true">💨</span><small></small>';
  const nube = document.createElement('div'); nube.className = 'rv-nube'; nube.hidden = true; nube.innerHTML = '<i>💨</i><i>💨</i><i>💨</i><p></p>';
  const toast = document.createElement('div'); toast.className = 'rv-toast'; toast.hidden = true;

  let sala = null, e = null, empezado = false, acabado = false, finEn = 0, cargaEn = 0, ultimoPedo = 0, fueraHasta = 0, lentoHasta = 0, ultimaRed = Date.now(), tToast = 0, cerrado = false, previo = 0;
  const mios = () => previo + G.puntos();
  const ahora = () => performance.now();
  const muestra = html => { caja.innerHTML = html; velo.hidden = false; };
  const tapa = () => { velo.hidden = true; };

  function monta() {
    const p = G.pantalla();
    p.querySelector('.cq-hud, .ry-hud').after(barra);
    const marco = p.querySelector('.cq-marco') || p; marco.append(nube, boton, toast);
    for (const t of ['pointerdown', 'pointerup']) boton.addEventListener(t, ev => ev.stopPropagation());
  }
  boton.addEventListener('click', async () => {
    if (boton.disabled) return; boton.disabled = true; cargaEn = ahora() + 30000; navigator.vibrate?.(30);
    try { const r = await fetch('/Juegos/Reto?handler=Pedo', { method: 'POST', headers: { RequestVerificationToken: token() }, body: new URLSearchParams({ sala }) }); if (r.ok) llega(await r.json()); } catch { }
  });

  function muerte() { if (acabado) return; fueraHasta = ahora() + 5000; navigator.vibrate?.(120); }

  const nombreDe = id => e.jugadores.find(j => j.id === id)?.nombre || '?';
  function aviso(t) { toast.textContent = t; toast.hidden = false; tToast = ahora() + 2600; }

  function llega(d) {
    if (cerrado) return;
    ultimaRed = Date.now();
    if (d.fase === 'cancelado' || (d.fase === 'nada' && sala) || (d.fase === 'sala' && empezado)) return cancela();
    if (d.fase === 'nada' || d.fase === 'sala') { location.replace('/Juegos/Reto'); return; }
    if (d.url !== location.pathname) { location.replace(d.url + '?reto=1'); return; }
    e = d; sala = d.id;
    finEn = ahora() + (d.fase === 'cuenta' ? d.falta + d.min * 60000 : d.queda);
    cargaEn = ahora() + d.carga;
    if (d.fase === 'cuenta') { muestra(`<p class="rv-sobre">${d.emoji} ${esc(d.nombre)} · ${d.min} min</p><h2 class="rv-grande">${Math.ceil(d.falta / 1000)}</h2><p>${d.jugadores.map(j => esc(j.nombre)).join(' · ')}</p>`); }
    else if (d.fase === 'juego' && !empezado && d.queda > 0) { empezado = true; tapa(); previo = d.jugadores.find(j => j.id === d.yo)?.puntos || 0; monta(); G.empezar(d.semilla, muerte); }   // si se recargó la página, lo ganado se suma
    for (const p of d.pedos) if (p.n > ultimoPedo) {
      ultimoPedo = p.n;
      aviso(p.a === d.yo ? `💨 ¡${nombreDe(p.de)} te ha tirado uno!` : p.de === d.yo ? `💨 Se lo has tirado a ${nombreDe(p.a)}` : `💨 ${nombreDe(p.de)} → ${nombreDe(p.a)}`);
      if (p.a === d.yo) { navigator.vibrate?.([60, 40, 120]); nube.querySelector('p').textContent = `Cortesía de ${nombreDe(p.de)}`; }
    }
    if (d.lento > 0.2) lentoHasta = ahora() + d.lento * 1000;
    barra.querySelector('ul').innerHTML = [...d.jugadores].sort((a, b) => b.puntos - a.puntos)
      .map(j => `<li class="${j.id === d.yo ? 'yo' : ''}${j.lento ? ' verde' : ''}${j.conectado || j.id === d.yo ? '' : ' fuera'}"><span>${esc(j.nombre)}</span><b>${j.id === d.yo && empezado ? Math.max(j.puntos, mios()) : j.puntos}</b></li>`).join('');
    if (d.fase === 'fin') podio(d);
  }
  function podio(d) {
    cerrado = true; acabado = true; G.para(); nube.hidden = true;
    const orden = [...d.jugadores].sort((a, b) => b.puntos - a.puntos), medallas = ['🥇', '🥈', '🥉', '💩'];
    const yoGano = orden.find(j => j.id === d.yo)?.gana;
    let puesto = 0;
    muestra(`<p class="rv-sobre">${d.emoji} ${esc(d.nombre)}</p><h2>${yoGano ? '¡Has ganado!' : `Gana ${orden.filter(j => j.gana).map(j => esc(j.nombre)).join(' y ') || 'nadie'}`}</h2>
      <ol class="rv-podio">${orden.map((j, i) => { if (!i || j.puntos < orden[i - 1].puntos) puesto = i; return `<li class="${j.gana ? 'gana' : ''}"><i>${medallas[puesto]}</i><span><b>${esc(j.nombre)}</b><small>💨 ${j.tirados} ${j.tirados === 1 ? 'tirado' : 'tirados'} · ${j.recibidos} ${j.recibidos === 1 ? 'recibido' : 'recibidos'}</small></span><em>${j.puntos}</em></li>`; }).join('')}</ol>
      <button type="button" class="rv-boton" data-va="otra">Revancha</button><button type="button" class="rv-enlace" data-va="sal">Salir</button>`);
  }
  function cancela() {
    cerrado = true; acabado = true; G.para(); nube.hidden = true;
    muestra(`<p class="rv-sobre">Reto en vivo</p><h2>Reto cancelado</h2><p>El servidor se ha reiniciado o el reto ya no existe. Briska jura que no ha sido ella.</p><button type="button" class="rv-boton" data-va="sal">Volver</button>`);
  }
  async function sal(revancha) {
    cerrado = true;
    try { await fetch('/Juegos/Reto?handler=' + (revancha ? 'Revancha' : 'Salir'), { method: 'POST', headers: { RequestVerificationToken: token() } }); } catch { }
    location.replace('/Juegos/Reto');
  }
  caja.addEventListener('click', ev => {
    const va = ev.target.closest('[data-va]')?.dataset.va; if (!va) return;
    if (va === 'sigue') tapa(); else sal(va === 'otra');
  });
  G.alSalir(() => muestra('<h2>¿Dejas el reto?</h2><p>Tus puntos se quedan como están.</p><button type="button" class="rv-boton" data-va="sigue">Seguir jugando</button><button type="button" class="rv-enlace" data-va="sal">Sí, salir</button>'));

  async function sondea() {
    if (cerrado) return;
    let url = '/Juegos/Reto?handler=Estado';
    if (sala) url += `&sala=${sala}` + (empezado ? `&puntos=${mios()}` : '') + (acabado ? '&acabado=true' : '');
    const corta = new AbortController(), t = setTimeout(() => corta.abort(), 4000);
    try { const r = await fetch(url, { cache: 'no-store', signal: corta.signal }); if (r.ok) llega(await r.json()); } catch { }
    clearTimeout(t);
    setTimeout(sondea, 1000);
  }
  setInterval(() => {
    if (cerrado || !e) return;
    const t = ahora(), queda = Math.max(0, finEn - t), s = Math.ceil(queda / 1000);
    barra.querySelector('.rv-reloj').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    barra.classList.toggle('poco', s <= 10);
    if (empezado && !acabado) {
      const mio = barra.querySelector('li.yo b'); if (mio) mio.textContent = mios();
      if (queda <= 0) { acabado = true; fueraHasta = 0; G.para(); muestra('<h2>¡Tiempo!</h2><p>Contando croquetas y pedos…</p>'); }
      else if (fueraHasta) {
        const q = Math.ceil((fueraHasta - t) / 1000);
        if (q <= 0) { fueraHasta = 0; tapa(); G.revive(); }
        else muestra(`<p class="rv-sobre">¡Ay!</p><h2 class="rv-grande">${q}</h2><p>Briska se levanta, se sacude y vuelve.</p>`);
      }
    }
    // sin red al acabar: no se queda colgado
    if (acabado && Date.now() - ultimaRed > 15000) muestra('<h2>Sin conexión</h2><p>Cuenta lo último que llegó al servidor. El resultado, en el móvil de los demás.</p><button type="button" class="rv-boton" data-va="sal">Volver</button>');
    const carga = Math.max(0, cargaEn - t), lento = Math.max(0, lentoHasta - t);
    boton.disabled = carga > 0 || !empezado || acabado; boton.classList.toggle('listo', !boton.disabled);
    boton.querySelector('small').textContent = carga > 0 ? Math.ceil(carga / 1000) : '¡ya!';
    nube.hidden = !(lento > 0 && !acabado);
    if (lento > 0 && empezado && !acabado && !fueraHasta) G.ralentizar(lento / 1000);
    if (tToast && t > tToast) { toast.hidden = true; tToast = 0; }
  }, 200);
  muestra('<h2>Preparados…</h2>');
  sondea();
})();
