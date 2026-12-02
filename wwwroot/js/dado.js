// Dado de la BriskaFama y récords de la casa, para cualquier juego.
// · window.marcaJuego(juego, valor, exito): apunta la partida en Juegos › Récords; si cumple el reto del día, ofrece el dado.
// · window.dadoBriska(d): enseña la tirada que ya hizo el servidor ({dado, nueva, briska, motivo, tengo, total} o {sinDado, motivo}).
(() => {
  const CARAS = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const token = () => document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  let cola = Promise.resolve();

  function confeti() {
    const colores = ['#fde047', '#ff6b6b', '#6bcb77', '#4d96ff', '#ff8fab', '#fff'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('span'); s.className = 'adv-confeti';
      s.style.left = Math.random() * 100 + 'vw'; s.style.background = colores[i % colores.length];
      s.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; s.style.animationDelay = Math.random() * .8 + 's';
      s.style.zIndex = 10000; document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
    }
  }

  function mostrar(d) {
    return new Promise(listo => {
      const capa = document.createElement('div'); capa.className = 'dado-capa';
      const caja = document.createElement('div'); caja.className = 'dado-caja'; capa.appendChild(caja);
      const cerrar = () => { capa.remove(); listo(); };
      const botones = (html) => { caja.insertAdjacentHTML('beforeend', html); caja.querySelector('[data-cerrar]')?.addEventListener('click', cerrar); };
      if (d.sinDado) {
        caja.innerHTML = `<p class="gl-titulo">🎯 ¡Reto cumplido!</p><p class="dado-motivo">${esc(d.motivo)}</p>`
          + (d.sinDado === 'todas'
            ? `<p>Ya tienes <b>todas</b> las Briskas en tu salón 🏆. Pronto habrá más…</p>`
            : `<p>Pero hoy ya ha entrado una Briska nueva en tu salón 🐾</p><p class="suave2">Solo una al día: mañana, más dados.</p>`);
        botones(`<button type="button" class="btn adv-btn primario ancho" data-cerrar>Vale</button>`);
      } else {
        caja.innerHTML = `<p class="gl-titulo">🎯 ¡Reto cumplido!</p><p class="dado-motivo">${esc(d.motivo)}</p>
          <p>Te has ganado la <b>tirada del día</b> del dado de la BriskaFama. Con un <b>6</b>, Briska nueva.</p>
          <div class="dado-cara">🎲</div>
          <button type="button" class="btn adv-btn primario ancho" id="dado-tirar">¡Tirar el dado!</button>`;
        caja.querySelector('#dado-tirar').addEventListener('click', e => {
          e.currentTarget.remove();
          const el = caja.querySelector('.dado-cara');
          let n = 0; const vueltas = 18;
          const paso = () => {
            n++; el.textContent = n < vueltas ? CARAS[Math.floor(Math.random() * 6)] : CARAS[d.dado - 1];
            el.style.transform = `rotate(${(Math.random() - .5) * 60}deg) scale(${n < vueltas ? 1 : 1.3})`;
            if (n < vueltas) setTimeout(paso, 40 + n * n * 1.2); else setTimeout(resultado, 650);
          };
          paso();
        });
        const resultado = () => {
          if (!d.nueva) {
            caja.innerHTML = `<p class="gl-titulo">Ha salido un ${d.dado}… ¡casi!</p><div class="dado-cara" style="font-size:4rem">${CARAS[d.dado - 1]}</div>
              <p>Necesitabas un 6. Mañana, otra tirada en este juego… y hoy aún puedes probar suerte en otros 😉</p>
              <p class="suave2">Llevas ${d.tengo} de ${d.total} Briskas.</p>`;
            botones(`<button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button>`);
            return;
          }
          const b = d.briska || {};
          const img = b.img ? `<img class="bq-revela" src="${esc(b.img)}" alt="" />` : `<span class="bq-revela bq-silueta"><img src="/img/briska/briskabird.png" alt="" /></span>`;
          caja.innerHTML = `<p class="gl-titulo">¡SEIS! 🎲 ¡Briska nueva!</p>${img}<p class="bq-nombre">${esc(b.nombre)}</p><p>${b.img ? esc(b.frase) : 'Javi la está dibujando… pronto la verás 🎨'}</p>
            <p class="suave2">Ya tienes ${d.tengo} de ${d.total} en tu salón.</p>`;
          botones(`<div class="dado-botones"><a class="btn adv-btn ancho" href="/Juegos/Bloques#salon">🏛️ Ver el salón</a><button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button></div>`);
          confeti();
        };
      }
      document.body.appendChild(capa);
    });
  }

  window.dadoBriska = d => { if (!d) return Promise.resolve(); cola = cola.then(() => mostrar(d)); return cola; };

  window.marcaJuego = async (juego, valor, exito, espera = 1200) => {
    for (let k = 0; k < 3; k++) {
      try {
        const r = await fetch('/Juegos/Records?handler=Apuntar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'RequestVerificationToken': token() }, body: JSON.stringify({ juego, valor, exito: !!exito }) });
        if (!r.ok) throw new Error(r.status);
        const j = await r.json();
        if (j.dado) setTimeout(() => window.dadoBriska(j.dado), espera);
        return j;
      } catch { await new Promise(t => setTimeout(t, 1500)); }
    }
    return null;
  };
})();
