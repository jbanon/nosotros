// Dado de la BriskaFama y récords de la casa, para cualquier juego.
// · window.marcaJuego(juego, valor, exito): apunta la partida en Juegos › Récords; si cumple el reto del día, ofrece el dado.
// · window.dadoBriska(d): enseña la tirada que ya hizo el servidor ({cara, nueva, briska, motivo, tengo, total, nivel, hoy, pruebas} o {sinDado, motivo}).
//   La escalera de Briska: hasta 3 Briskas nuevas al día; la 2ª pide además que Briska no se coma el dado y la 3ª, que no llame el cartero.
(() => {
  // Las caras del dado, dibujadas (Javier, 2026-12-28: fuera números). Dos son Briska y ganan; las demás tienen su guasa.
  const marco = (nombre, dibujo) => `<svg class="dado-svg" viewBox="0 0 100 100" role="img" aria-label="${nombre}">
    <rect x="3" y="3" width="94" height="94" rx="20" fill="#fffaf0" stroke="#f59e0b" stroke-width="5"/>
    <g stroke="#2a1c14" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${dibujo}</g></svg>`;
  const ojo = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="1.6"/><circle cx="${x + 1}" cy="${y + 1}" r="${r * .55}" fill="#1b1310" stroke="none"/><circle cx="${x + 2.4}" cy="${y - .8}" r="1.3" fill="#fff" stroke="none"/>`;
  const DIBUJOS = {
    briska: marco('Briska', `
      <path d="M27 30C12 28 9 48 14 62c3 8 14 6 17-4zM73 30c15-2 18 18 13 32-3 8-14 6-17-4z" fill="#1f1a1d"/>
      <path d="M50 17c20 0 29 15 28 32-1 9 3 14-3 24-5 9-14 14-25 14s-20-5-25-14c-6-10-2-15-3-24-1-17 8-32 28-32z" fill="#2d262a"/>
      <ellipse cx="50" cy="67" rx="17" ry="13" fill="#463b40"/>
      <path d="M44 74c0 14 12 14 12 0z" fill="#ff7b93"/>
      <path d="M43 59c3-4 11-4 14 0 0 5-4 7-7 7s-7-2-7-7z" fill="#140f11"/>
      <path d="M50 66v6M38 71q6 6 12 1q6 5 12-1" fill="none"/>
      ${ojo(38, 45, 7)}${ojo(62, 45, 7)}`),
    caca: marco('Caca', `
      <path d="M56 13c12 7 13 15 8 20H38c-2-9 16-8 18-20z" fill="#8a5530"/>
      <path d="M33 32h35c11 3 11 19 2 21H30c-9-2-8-18 3-21z" fill="#8a5530"/>
      <path d="M24 52h52c14 3 14 22 2 25-18 6-38 6-56 0-12-3-12-22 2-25z" fill="#8a5530"/>
      <path d="M22 62q3-5 9-5M36 41q3-4 8-4" fill="none" stroke="#b9804f"/>
      ${ojo(40, 55, 7)}${ojo(60, 55, 7)}<path d="M41 69q9 7 18 0" fill="none"/>`),
    croqueta: marco('Croqueta', `
      <g transform="rotate(-18 50 52)">
        <rect x="14" y="33" width="72" height="38" rx="19" fill="#d9912f"/>
        <path d="M22 42q10-6 26-5" fill="none" stroke="#f6c668" stroke-width="5"/>
        <g fill="#9c5d17" stroke="none"><circle cx="30" cy="56" r="2.6"/><circle cx="42" cy="49" r="2"/><circle cx="54" cy="62" r="2.8"/><circle cx="66" cy="50" r="2.2"/><circle cx="74" cy="59" r="2.4"/><circle cx="40" cy="64" r="1.8"/><circle cx="60" cy="42" r="1.8"/></g>
      </g>
      <path d="M36 25q-5-6 0-11M52 21q-5-6 0-11M68 23q-5-6 0-11" fill="none" stroke="#c9b9a6"/>`),
    calcetin: marco('Calcetín', `
      <path d="M38 14h30v40c0 8-4 13-10 18l-12 10c-10 8-26 3-28-8-1-8 5-12 12-16 6-3 8-7 8-12z" fill="#4d8fe0"/>
      <path d="M38 28h30v9H38zM38 45h30v9H38z" fill="#fff" stroke-width="1.6"/>
      <path d="M38 14h30v8H38z" fill="#e8546a"/>
      <path d="M19 66c8-2 15 5 13 19-8 0-14-6-13-19zM66 57c-9-1-14 4-13 11 7 2 13-2 13-11z" fill="#e8546a" stroke-width="1.8"/>
      <path d="M79 40h11M77 52h15M80 64h9" fill="none" stroke="#9aa3b5"/>`),
  };
  const FRASES = {
    caca: ['Briska jura que no ha sido ella. Miente.', 'El dado también tiene sus días. Este es de los marrones.', 'Con su moñito y todo. Preciosa. Premio, ninguno.', 'Que alguien vaya a por la bolsita.', 'Dicen que pisarla da suerte. Sacarla en el dado, no.'],
    croqueta: ['Briska ha visto la croqueta y el dado ha dejado de existir.', 'Se suspende el juego: ahora hay prioridades.', 'Briska mira la croqueta. La croqueta mira a Briska. Tú ahí no pintas nada.', 'Croqueta de jamón. Briska pide un momento de intimidad.'],
    calcetin: ['Briska se lo lleva corriendo. El dado se queda solo, sin entender nada.', 'Tres vueltas a la mesa lleva ya, con el calcetín en la boca.', 'Era el calcetín bueno. Era.', 'Calcetín localizado. Su pareja sigue en paradero desconocido.'],
  };
  const TITULOS = { caca: '¡Caca!', croqueta: '¡Croqueta!', calcetin: '¡Calcetín!' };
  const azar = a => a[Math.floor(Math.random() * a.length)];
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // La tirada: las caras van pasando mientras el dado gira, cada vez más despacio, hasta la que decidió el servidor
  async function rodar(el, cara) {
    const orden = ['briska', 'caca', 'croqueta', 'briska', 'calcetin', 'caca'], vueltas = 18;
    let ini; // la penúltima cara no puede ser ya la final: parecería que el dado se para un paso antes
    do ini = Math.floor(Math.random() * 6); while (orden[(ini + vueltas - 1) % 6] === cara);
    for (let n = 1; n < vueltas; n++) {
      el.innerHTML = DIBUJOS[orden[(ini + n) % 6]];
      el.style.transform = `rotate(${(n % 2 ? 1 : -1) * (8 + Math.random() * 22)}deg) scale(${n % 2 ? .9 : 1.05})`;
      await espera(60 + n * n * 1.1);
    }
    el.innerHTML = DIBUJOS[cara]; el.style.transform = '';
  }
  window.dadoCaras = { svg: c => DIBUJOS[c] || '', rodar, frase: c => azar(FRASES[c] || ['El dado se lo está pensando…']) };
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
    { e: '🎲', t: 'Que salga <b>la cara de Briska</b>' },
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
          <p class="dado-pide">Te has ganado una <b>tirada</b> del dado de la BriskaFama. Para la <b>${nivel + 1}ª Briska de hoy</b> necesitas:</p>
          ${retos(nivel)}
          <div class="dado-cara">${DIBUJOS.briska}</div>
          <div class="dado-log" id="dado-log"></div>
          <button type="button" class="btn adv-btn primario ancho" id="dado-tirar">¡Tirar el dado!</button>`;
        const log = caja.querySelector('#dado-log');
        const linea = (t, cls = '') => { log.insertAdjacentHTML('beforeend', `<p class="${cls}">${t}</p>`); log.lastElementChild.scrollIntoView({ block: 'nearest' }); return log.lastElementChild; };
        caja.querySelector('#dado-tirar').addEventListener('click', e => {
          e.currentTarget.remove();
          caja.querySelectorAll('.dado-pide, .dado-retos').forEach(x => x.remove());   // hace sitio al suspense en móviles bajos
          rodar(caja.querySelector('.dado-cara'), d.cara).then(() => setTimeout(pruebas, 1100));   // que se vea la cara en la que cae
        });
        // Tras salir Briska, las pruebas de la escalera, una a una y con suspense
        const pruebas = async () => {
          if (d.cara !== 'briska') { resultado(); return; }
          if (nivel > 0) {
            linea('¡BRISKA! 🐶 Pero aún no está hecho…', 'dado-bien');
            await espera(900);
            for (const p of d.pruebas || []) {
              const t = PRUEBAS[p.id]; if (!t) continue;
              const l = linea(t.antes[0], 'dado-suspense');
              for (const x of t.antes.slice(1)) { await espera(800); l.textContent = x; }
              await espera(900);
              l.className = p.ok ? 'dado-bien' : 'dado-mal';
              l.textContent = azar(p.ok ? t.bien : t.mal);
              l.scrollIntoView({ block: 'nearest' });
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
            caja.innerHTML = d.cara !== 'briska'
              ? `<p class="gl-titulo">${TITULOS[d.cara]}</p><div class="dado-cara">${DIBUJOS[d.cara]}</div>
                 <p><b>${esc(window.dadoCaras.frase(d.cara))}</b></p><p class="suave2">Hacía falta la cara de Briska. Aún puedes probar suerte en otros juegos 😉</p>${llevo}`
              : `<p class="gl-titulo">${fallo?.id === 'mordisco' ? '¡Briska se ha comido el dado! 🤤' : '¡El cartero! 📬'}</p>
                 <p>${fallo?.id === 'mordisco' ? 'Salió Briska… pero el dado acabó en su tripa. Esa no vale.' : 'Cara de Briska, dado a salvo… y justo llaman a la puerta. La Briska nueva se ha escapado.'}</p>
                 <p class="suave2">¡Qué mala suerte! Prueba en otro juego 😅</p>${llevo}`;
            botones(`<button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button>`);
            return;
          }
          const b = d.briska || {};
          const img = b.img ? `<img class="bq-revela" src="${esc(b.img)}" alt="" />` : `<span class="bq-revela bq-silueta"><img src="/img/briska/briskabird.png" alt="" /></span>`;
          caja.innerHTML = `<p class="gl-titulo">${nivel === 0 ? '¡Ha salido Briska!' : nivel === 1 ? '¡Briska, y el dado a salvo!' : '¡Briska, dado a salvo y sin cartero!'} 🎉</p>
            ${escalera(d.hoy, -1, max)}${img}<p class="bq-nombre">${esc(b.nombre)}</p><p>${b.img ? esc(b.frase) : 'Javi la está dibujando… pronto la verás 🎨'}</p>
            ${llevo}<p class="dado-sig">${siguiente(d.hoy)}</p>`;
          botones(`<div class="dado-botones"><a class="btn adv-btn ancho" href="/Juegos/Salon#briskas">🏛️ Ver el salón</a><button type="button" class="btn adv-btn primario ancho" data-cerrar>Seguir</button></div>`);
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
            <div class="dado-botones"><a class="btn adv-btn primario ancho" href="/Juegos/Salon#briskas">🏛️ Verla en el salón</a><button type="button" class="btn adv-btn ancho" data-cerrar>Gracias</button></div>`;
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
        <p>${esc(r.frase)}</p><p class="suave2">Ya está en tu Salón de la Fama… y trae juego nuevo.</p>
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

  // La tirada del día: «juega a lo que sea, gana o pierde». Muchos juegos no avisan al perder, así que se mira aquí:
  // en la página de un juego, ocho toques o seguir ahí veinte segundos después del primero ya es haber jugado.
  (() => {
    const ruta = location.pathname.toLowerCase();
    if (!/^\/(juegos\/(?!(records|salon|resumen|frases|regalo|comic)\b)[a-z]|mundo\/(croquetas|puzzles|murdokus)|adviento\/dia\/)/.test(ruta)) return;
    let toques = 0, reloj = 0, avisado = false;
    const avisa = () => {
      if (avisado || !token()) return;
      avisado = true;
      fetch('/Juegos/Records?handler=Jugado', { method: 'POST', keepalive: true, headers: { 'RequestVerificationToken': token() } })
        .then(r => { if (!r.ok) avisado = false; }, () => { avisado = false; });
    };
    const toque = () => {
      if (++toques >= 8) avisa();
      reloj ||= setTimeout(() => { reloj = 0; if (document.visibilityState === 'visible') avisa(); }, 20000);
    };
    addEventListener('pointerdown', toque, true);
    addEventListener('keydown', toque, true);
  })();

  // El torneo de la vuelta a casa (España): si la partida ha sellado una casilla, el servidor lo manda dentro del dado («torneo»).
  // Un aviso arriba, que se va solo; tocarlo lleva a la tarjeta del torneo. Si hay tirada de dado, sale al cerrarla.
  function casilla(t) {
    const a = document.createElement('a');
    a.className = 'torneo-aviso'; a.href = '/Mundo/Espana/Torneo'; a.setAttribute('role', 'status');
    const b = (t.briskas || [])[0];
    const img = document.createElement(b?.img ? 'img' : 'span');
    if (b?.img) { img.src = b.img; img.alt = ''; } else { img.textContent = '🐾'; img.className = 'torneo-aviso-huella'; }
    const txt = document.createElement('span');
    const s = document.createElement('small'); s.textContent = 'El torneo de la vuelta a casa';
    const n = document.createElement('b'); n.textContent = `Casilla de ${t.pais}, sellada`;
    const e = document.createElement('span');
    e.textContent = b ? `${t.llevo} de ${t.total}. Llega la ${b.nombre}.` : t.prueba ? `${t.llevo} de ${t.total}. Prueba superada.` : `${t.llevo} de ${t.total}.`;
    txt.append(s, n, e); a.append(img, txt); document.body.append(a);
    requestAnimationFrame(() => a.classList.add('ver'));
    setTimeout(() => { a.classList.remove('ver'); setTimeout(() => a.remove(), 500); }, 6500);
  }

  window.dadoBriska = d => {
    if (!d) return Promise.resolve();
    const aviso = () => { try { if (d.torneo) casilla(d.torneo); } catch { } };
    if (d.cara == null && !d.sinDado) { aviso(); return cola; }   // solo casilla, sin tirada: el aviso, ya
    cola = cola.then(() => mostrar(d)).then(aviso); return cola;   // con tirada: al cerrar el dado, que si no lo tapa (Sonnet)
  };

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
