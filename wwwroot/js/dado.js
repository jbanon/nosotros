// Dado de la BriskaFama y récords de la casa, para cualquier juego.
// · window.marcaJuego(juego, valor, exito): apunta la partida en Juegos › Récords; si cumple el reto del día, ofrece el dado.
// · window.dadoBriska(d): enseña la tirada que ya hizo el servidor ({dado, nueva, briska, motivo, tengo, total, nivel, hoy, pruebas} o {sinDado, motivo}).
//   La escalera de Briska: hasta 3 Briskas nuevas al día; la 2ª pide además que Briska no se coma el dado y la 3ª, que no llame el cartero.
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

  // La escalera de Briska: hasta 3 Briskas nuevas al día, cada una más difícil (lo decide el servidor; aquí se cuenta con gracia)
  const RETOS = [
    { e: '🎲', t: 'Sacar un <b>6</b>' },
    { e: '🐶', t: 'Que Briska <b>no se coma el dado</b>' },
    { e: '📬', t: 'Que <b>no llame el cartero</b>' },
  ];
  const PRUEBAS = {
    mordisco: {
      antes: ['🐶 Briska ha visto el dado…', '👃 Lo olfatea…', '👅 Se relame…'],
      bien: ['😮‍💨 No es una croqueta. Se aburre y se va. ¡Salvado!', '😮‍💨 Lo lame un poco… y lo deja. ¡Por los pelos!'],
      mal: ['🤤 ¡ÑAM! Se ha comido el dado. Lo escupe todo babeado… eso no cuenta 🤢', '🤤 ¡Zas! Dado en la boca y salió corriendo al jardín. Ni rastro.'],
    },
    cartero: {
      antes: ['🏠 Silencio en casa…', '🤫 Nadie respira…', '⏳ …'],
      bien: ['🤫 Ni un timbre. ¡El cartero hoy libra!', '🤫 Silencio absoluto. Briska ni se entera.'],
      mal: ['🔔 ¡DING DONG! El cartero. Briska sale a ladrar como loca… y la Briska nueva se escapa por la puerta 📬', '🔔 ¡RIIING! Un paquete. Briska corre a la puerta y se olvida de todo lo demás 📦'],
    },
  };
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const escalera = (hoy, nivel, max = 3) => `<div class="dado-escalera">${Array.from({ length: max }, (_, i) =>
    `<span class="${i < hoy ? 'ya' : i === nivel ? 'toca' : ''}">${i < hoy ? '🐾' : i + 1}</span>`).join('<i></i>')}</div>`;
  const retos = nivel => `<ul class="dado-retos">${RETOS.slice(0, nivel + 1).map(r => `<li><span>${r.e}</span>${r.t}</li>`).join('')}</ul>`;
  const siguiente = hoy => hoy >= 3 ? '¡Y ya van tres! Mañana, más dados.'
    : `La ${hoy + 1}ª de hoy será más difícil: ${RETOS.slice(0, hoy + 1).map(r => r.e).join(' + ')}`;

  function mostrar(d) {
    return new Promise(listo => {
      const capa = document.createElement('div'); capa.className = 'dado-capa';
      const caja = document.createElement('div'); caja.className = 'dado-caja'; capa.appendChild(caja);
      const cerrar = () => { capa.remove(); listo(); };
      const botones = (html) => { caja.insertAdjacentHTML('beforeend', html); caja.querySelector('[data-cerrar]')?.addEventListener('click', cerrar); };
      const nivel = d.nivel ?? 0, max = d.max ?? 3;
      if (d.sinDado) {
        caja.innerHTML = `<p class="gl-titulo">🎯 ¡Reto cumplido!</p><p class="dado-motivo">${esc(d.motivo)}</p>`
          + (d.sinDado === 'todas'
            ? `<p>Ya tienes <b>todas</b> las Briskas en tu salón 🏆. Pronto habrá más…</p>`
            : `${escalera(max, -1, max)}<p>¡Hoy ya han entrado <b>tres</b> Briskas nuevas! El salón está lleno de pelos 🐾</p><p class="suave2">Briska dice que basta por hoy. Mañana, más dados.</p>`);
        botones(`<button type="button" class="btn adv-btn primario ancho" data-cerrar>Vale</button>`);
      } else {
        caja.innerHTML = `<p class="gl-titulo">🎯 ¡Reto cumplido!</p><p class="dado-motivo">${esc(d.motivo)}</p>
          ${escalera(d.hoy - (d.nueva ? 1 : 0), nivel, max)}
          <p>Te has ganado una <b>tirada</b> del dado de la BriskaFama. Para la <b>${nivel + 1}ª Briska de hoy</b> necesitas:</p>
          ${retos(nivel)}
          <div class="dado-cara">🎲</div>
          <div class="dado-log" id="dado-log"></div>
          <button type="button" class="btn adv-btn primario ancho" id="dado-tirar">¡Tirar el dado!</button>`;
        const log = caja.querySelector('#dado-log');
        const linea = (t, cls = '') => { log.insertAdjacentHTML('beforeend', `<p class="${cls}">${t}</p>`); return log.lastElementChild; };
        caja.querySelector('#dado-tirar').addEventListener('click', e => {
          e.currentTarget.remove();
          const el = caja.querySelector('.dado-cara');
          let n = 0; const vueltas = 18;
          const paso = () => {
            n++; el.textContent = n < vueltas ? CARAS[Math.floor(Math.random() * 6)] : CARAS[d.dado - 1];
            el.style.transform = `rotate(${(Math.random() - .5) * 60}deg) scale(${n < vueltas ? 1 : 1.3})`;
            if (n < vueltas) setTimeout(paso, 40 + n * n * 1.2); else setTimeout(pruebas, 650);
          };
          paso();
        });
        // Tras el 6, las pruebas de la escalera, una a una y con suspense
        const pruebas = async () => {
          if (d.dado !== 6) { resultado(); return; }
          if (nivel > 0) {
            linea('¡SEIS! 🎲 Pero aún no está hecho…', 'dado-bien');
            await espera(900);
            for (const p of d.pruebas || []) {
              const t = PRUEBAS[p.id]; if (!t) continue;
              const l = linea(t.antes[0], 'dado-suspense');
              for (const x of t.antes.slice(1)) { await espera(800); l.textContent = x; }
              await espera(900);
              l.className = p.ok ? 'dado-bien' : 'dado-mal';
              l.textContent = azar(p.ok ? t.bien : t.mal);
              await espera(p.ok ? 1300 : 2400);
              if (!p.ok) break;
            }
          }
          resultado();
        };
        const resultado = () => {
          const llevo = `<p class="suave2">Hoy llevas ${d.hoy} de ${max} · en total ${d.tengo} de ${d.total} Briskas.</p>`;
          if (!d.nueva) {
            const fallo = (d.pruebas || []).find(p => !p.ok);
            caja.innerHTML = d.dado !== 6
              ? `<p class="gl-titulo">Ha salido un ${d.dado}… ¡casi!</p><div class="dado-cara" style="font-size:4rem">${CARAS[d.dado - 1]}</div>
                 <p>Necesitabas un 6. Hoy aún puedes probar suerte en otros juegos 😉</p>${llevo}`
              : `<p class="gl-titulo">${fallo?.id === 'mordisco' ? '¡Briska se ha comido el dado! 🤤' : '¡El cartero! 📬'}</p>
                 <p>${fallo?.id === 'mordisco' ? 'Sacaste un 6… pero el dado acabó en su tripa. Ese 6 no vale.' : 'Seis, dado a salvo… y justo llaman a la puerta. La Briska nueva se ha escapado.'}</p>
                 <p class="suave2">¡Qué mala suerte! Prueba en otro juego 😅</p>${llevo}`;
            botones(`<button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button>`);
            return;
          }
          const b = d.briska || {};
          const img = b.img ? `<img class="bq-revela" src="${esc(b.img)}" alt="" />` : `<span class="bq-revela bq-silueta"><img src="/img/briska/briskabird.png" alt="" /></span>`;
          caja.innerHTML = `<p class="gl-titulo">${nivel === 0 ? '¡SEIS! 🎲' : nivel === 1 ? '¡Seis y dado a salvo! 🐶' : '¡Seis, dado a salvo y sin cartero! 🏆'} ¡Briska nueva!</p>
            ${escalera(d.hoy, -1, max)}${img}<p class="bq-nombre">${esc(b.nombre)}</p><p>${b.img ? esc(b.frase) : 'Javi la está dibujando… pronto la verás 🎨'}</p>
            ${llevo}<p class="dado-sig">${siguiente(d.hoy)}</p>`;
          botones(`<div class="dado-botones"><a class="btn adv-btn ancho" href="/Juegos/Bloques#salon">🏛️ Ver el salón</a><button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button></div>`);
          confeti();
        };
      }
      document.body.appendChild(capa);
    });
  }

  function regaloCerrado(r) {
    const manda = h => fetch(`/Juegos/RegaloCasa?handler=${h}&id=${encodeURIComponent(r.abrir)}`, { method: 'POST', keepalive: true, headers: { 'RequestVerificationToken': token() } });
    return new Promise(listo => {
      const capa = document.createElement('div'); capa.className = 'dado-capa';
      capa.innerHTML = `<div class="dado-caja rg-aviso"><span class="regalo-cinta">${esc(r.cinta)}</span>
        <button type="button" class="rg-aviso-caja rg-abrir" aria-label="Abrir el regalo">🎁</button>
        <p class="gl-titulo">${esc(r.titulo)}</p><p>${esc(r.texto)}</p><p class="suave2 rg-fallo" hidden>No se ha podido abrir. Prueba otra vez.</p>
        <div class="dado-botones"><button type="button" class="btn adv-btn primario ancho rg-abrir">🎀 Abrirlo</button><button type="button" class="btn adv-btn ancho" data-cerrar>Luego</button></div></div>`;
      const caja = capa.firstElementChild, cerrar = () => { capa.remove(); listo(); };
      let abriendo = false;
      capa.querySelector('[data-cerrar]').addEventListener('click', () => { if (abriendo) return; manda('Luego').catch(() => { }); cerrar(); });
      const abrir = async () => {
        if (abriendo) return; abriendo = true; caja.querySelector('.rg-fallo').hidden = true;
        try {
          const x = await manda('Abrir'); if (!x.ok) throw new Error(x.status);
          const b = await x.json();
          caja.innerHTML = `<span class="regalo-cinta">${esc(r.cinta)}</span><p class="gl-titulo">¡Una Briska nueva, y es la tuya!</p>
            <img class="bq-revela rg-suya" src="${esc(b.img)}" alt="" /><p class="bq-nombre">${esc(b.nombre)}</p><p>${esc(b.frase)}</p>
            <div class="dado-botones"><a class="btn adv-btn primario ancho" href="/Juegos/Bloques#salon">🏛️ Verla en el salón</a><button type="button" class="btn adv-btn ancho" data-cerrar>Gracias</button></div>`;
          caja.querySelector('[data-cerrar]').addEventListener('click', cerrar); confeti();
        } catch { abriendo = false; caja.querySelector('.rg-fallo').hidden = false; }
      };
      caja.querySelectorAll('.rg-abrir').forEach(b => b.addEventListener('click', abrir));
      document.body.appendChild(capa);
    });
  }

  // Regalo para todos (p. ej. Bripulgosa el domingo 6-12-2026): se enseña una vez y se apunta como visto
  // Con r.abrir (Regalos.Lista), sale primero el paquete cerrado: se desbloquea al abrirlo, y con «Luego» vuelve otro día.
  window.regaloBriska = r => {
    if (r.abrir) { cola = cola.then(() => regaloCerrado(r)); return; }
    cola = cola.then(() => new Promise(listo => {
      const capa = document.createElement('div'); capa.className = 'dado-capa';
      capa.innerHTML = `<div class="dado-caja"><span class="regalo-cinta">🎁 Regalo de domingo</span>
        <p class="gl-titulo">¡Una Briska nueva para todos!</p>
        <img class="bq-revela" src="${esc(r.img)}" alt="" /><p class="bq-nombre">${esc(r.nombre)}</p>
        <p>${esc(r.frase)}</p><p class="suave2">Ya está en tu Salón de la BriskaFama… y trae juego nuevo.</p>
        <div class="dado-botones"><a class="btn adv-btn primario ancho" href="${esc(r.url)}">🫧 ¡A jugar!</a><button type="button" class="btn adv-btn ancho" data-cerrar>Gracias</button></div></div>`;
      capa.querySelector('[data-cerrar]').addEventListener('click', () => { capa.remove(); listo(); });
      document.body.appendChild(capa); confeti();
      fetch(r.visto, { method: 'POST', headers: { 'RequestVerificationToken': token() } }).catch(() => { });
    }));
  };

  // Regalo para Raquel (2026-12-10): aviso al entrar hasta que abre la pantalla del regalo
  window.avisoTiradas = () => {
    cola = cola.then(() => new Promise(listo => {
      const capa = document.createElement('div'); capa.className = 'dado-capa';
      capa.innerHTML = `<div class="dado-caja rg-aviso"><span class="regalo-cinta">🎁 Para Raquel</span>
        <div class="rg-aviso-caja">🎁</div>
        <p class="gl-titulo">¡Tienes un regalo!</p>
        <p>Alguien en esta casa ha visto lo que te está haciendo el dado… y ha decidido que eso no puede seguir así.</p>
        <div class="dado-botones"><a class="btn adv-btn primario ancho" href="/Juegos/Regalo">💝 Abrirlo</a><button type="button" class="btn adv-btn ancho" data-cerrar>Luego</button></div></div>`;
      capa.querySelector('[data-cerrar]').addEventListener('click', () => { capa.remove(); listo(); });
      document.body.appendChild(capa); confeti();
    }));
  };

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
