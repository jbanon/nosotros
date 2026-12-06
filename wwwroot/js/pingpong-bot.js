// Ping pong contra Briskabot: la misma mesa y la misma física que el duelo (js/pingpong.js), pero el otro lado lo juega el navegador.
// El bot habla con pingpong.js como si fuera el otro móvil: recibe lo que "se enviaría" (enviado) y contesta con los mismos mensajes
// (golpe, punto, caca, pringado, emoji…) en coordenadas de mesa (yo soy A, abajo; el bot es B, arriba).
// Diez rivales: más rápidos, con menos despiste y más listos (apuntan lejos de mi pala, esquivan y tiran cacas).
(() => {
  const salaEl = document.getElementById('pp-sala');
  if (!salaEl || !salaEl.dataset.bot) return;
  const YO = +salaEl.dataset.yo, ID = -1;
  let mejor = +salaEl.dataset.mejor || 0;   // niveles superados
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // v: velocidad de la pala (mesa/s) · r: s que tarda en reaccionar · err: despiste al apuntar · lis: lo listo que apunta
  // caca: ganas de tirar cacas · esq: ganas de esquivar las mías · p: puntos para ganar
  const NIV = [
    { n: 'Muñeco de nieve', e: '⛄', v: 0.50, r: 0.50, err: 0.140, lis: 0.00, caca: 0.00, esq: 0.00, p: 5, dice: 'Soy de nieve: me muevo poco y me derrito rápido.' },
    { n: 'Elfo becario', e: '🧝', v: 0.62, r: 0.42, err: 0.125, lis: 0.10, caca: 0.00, esq: 0.00, p: 5, dice: 'Es mi primer día. ¡No me lo pongas difícil!' },
    { n: 'Rodolfo', e: '🦌', v: 0.75, r: 0.36, err: 0.110, lis: 0.25, caca: 0.25, esq: 0.10, p: 5, dice: 'Mi nariz brilla. Mi puntería, menos.' },
    { n: 'Turrón con patas', e: '🍬', v: 0.88, r: 0.30, err: 0.095, lis: 0.40, caca: 0.40, esq: 0.25, p: 5, dice: 'Duro por fuera, duro por dentro.' },
    { n: 'Papá Noel en forma', e: '🎅', v: 1.00, r: 0.26, err: 0.085, lis: 0.55, caca: 0.50, esq: 0.40, p: 5, dice: 'Este año me he apuntado al gimnasio. Ho, ho, ho.' },
    { n: 'El Grinch', e: '💚', v: 1.12, r: 0.22, err: 0.075, lis: 0.70, caca: 0.60, esq: 0.55, p: 5, dice: 'Voy a robarte hasta el último punto.' },
    { n: 'Reina de las Nieves', e: '❄️', v: 1.28, r: 0.18, err: 0.062, lis: 0.80, caca: 0.70, esq: 0.65, p: 7, dice: 'El frío nunca me molestó. Tus saques, tampoco.' },
    { n: 'Berto el baboso', e: '🐶', v: 1.45, r: 0.15, err: 0.050, lis: 0.90, caca: 0.75, esq: 0.75, p: 7, dice: 'Guau. (Traducción: te voy a llenar la mesa de babas.)' },
    { n: 'Briskabot 3000', e: '🤖', v: 1.62, r: 0.12, err: 0.038, lis: 1.00, caca: 0.85, esq: 0.85, p: 7, dice: 'Calculando… tu derrota: 99,7 %.' },
    { n: 'Briska Suprema', e: '👑', v: 1.85, r: 0.10, err: 0.026, lis: 1.00, caca: 0.95, esq: 0.95, p: 7, dice: 'Soy la perra más lista de la casa. Y la de la pala más rápida.' },
  ];
  const II = () => window.PPInt, K = () => II().K;
  let nivel = 0, partida = 0, bot = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;   // ~N(0,1)

  function reinicia() {
    bot = { x: 0.5, obj: 0.5, vel: 0, pringado: 0, plan: null, reloj: 0, sq: 0, carga: 0, cargada: false, quiere: 0, dispara: 0, evita: null, cacas: [] };
  }

  // ---------- Lo que "mandaría" mi móvil ----------
  function enviado(m) {
    const P = II()?.P(); if (!P || m.tipo === 'ping' || m.tipo === 'pala') return;
    if (m.tipo === 'golpe') planea(m);
    else if (m.tipo === 'punto') { bot.plan = null; if (m.gana === ID && Math.random() < 0.5) emoji(['😂', '😎', '🔥']); }
    else if (m.tipo === 'caca') cacaMia(m.x);
    else if (m.tipo === 'emoji' && Math.random() < 0.4) setTimeout(() => emoji(['😤', '😂', '🙄']), 600 + Math.random() * 800);
  }
  const mandar = m => II().recibir(m);
  function emoji(l) { const P = II().P(); if (P && !P.fin) mandar({ tipo: 'emoji', e: l[Math.floor(Math.random() * l.length)] }); }

  // Mi golpe: el bot calcula dónde llegará la bola y decide dónde pone la pala (con su despiste)
  function planea(m) {
    const k = K(), N = NIV[nivel], P = II().P();
    const b = { x: m.x, y: m.y, vx: m.vx, vy: m.vy, efecto: m.efecto || 0 };
    if (!(b.vy < 0)) { bot.plan = null; return; }
    let t = 0;
    while (!(b.y - k.BOLA_R <= k.PALA_Y + k.PALA_H) && t < 8) { II().paso(b, k.PASO, false); t += k.PASO; }
    const w = II().ancho(bot) / 2;
    // A dónde quiere mandarla: lejos de mi pala (si es listo) o a lo loco
    const lejos = P.pala.x < 0.5 ? 1 : -1;
    const kk = Math.random() < N.lis ? lejos * rnd(0.35, 0.9) : rnd(-0.9, 0.9);
    let obj = b.x - kk * w + gauss() * N.err;
    obj = Math.max(w, Math.min(1 - w, obj));
    bot.plan = { t: t + 0.02, bola: b, obj, rally: P.rally };
    bot.reloj = 0;
  }

  // Mi caca: ¿la esquiva? ¿le da?
  function cacaMia(x) {
    const k = K(), N = NIV[nivel];
    const llega = (k.LARGO - k.PALA_Y - 0.04 - (k.PALA_Y + k.PALA_H)) / k.V_CACA;
    bot.cacas.push({ x, t: llega });
    if (Math.random() < N.esq) bot.evita = { x, hasta: llega };
  }

  // ---------- Cada fotograma ----------
  function tick(dt) {
    const P = II().P(); if (!P || !bot) return;
    const k = K(), N = NIV[nivel], jugando = P.estado === 'juego';
    const w = II().ancho(bot) / 2;
    if (bot.pringado > 0) bot.pringado -= dt;
    // A dónde va la pala
    let objetivo = bot.obj;
    if (bot.plan && jugando) {
      bot.reloj += dt;
      if (bot.reloj >= N.r) objetivo = bot.plan.obj;
    } else if (bot.evita && bot.evita.hasta > 0) {
      objetivo = bot.evita.x < 0.5 ? Math.min(1 - w, bot.evita.x + 0.3) : Math.max(w, bot.evita.x - 0.3);
    } else if (P.estado === 'saque' || jugando) {
      objetivo = 0.5 + (bot.x - 0.5) * 0.9;   // vuelve hacia el centro
    }
    if (bot.evita) { bot.evita.hasta -= dt; if (bot.evita.hasta <= -0.2) bot.evita = null; }
    bot.obj = Math.max(w, Math.min(1 - w, objetivo));
    const vmax = N.v * (bot.pringado > 0 ? 0.45 : 1) * dt, antes = bot.x;
    bot.x += Math.max(-vmax, Math.min(vmax, bot.obj - bot.x));
    bot.vel = bot.vel * 0.6 + ((bot.x - antes) / Math.max(dt, 0.001)) * 0.4;
    P.rival.obj = bot.x;
    // Mis cacas contra él
    for (let i = bot.cacas.length - 1; i >= 0; i--) {
      const c = bot.cacas[i]; c.t -= dt;
      if (c.t > 0) continue;
      bot.cacas.splice(i, 1);
      if (Math.abs(c.x - bot.x) <= w + 0.035) { bot.pringado = k.PRINGADO; mandar({ tipo: 'pringado' }); }
    }
    // Su caca: se carga cada 10 s; si tiene ganas, la tira cuando está más o menos frente a mí
    if (['juego', 'saque'].includes(P.estado) && !bot.cargada) {
      bot.carga += dt;
      if (bot.carga >= k.CARGA) { bot.cargada = true; bot.quiere = Math.random() < N.caca ? rnd(0.5, 3) : -1; bot.dispara = 0; mandar({ tipo: 'cargada' }); }
    }
    if (bot.cargada && bot.quiere >= 0 && jugando) {
      bot.dispara += dt;
      if (bot.dispara > bot.quiere && (Math.abs(bot.x - P.pala.x) < 0.12 || bot.dispara > bot.quiere + 4)) {
        bot.cargada = false; bot.carga = 0; mandar({ tipo: 'caca', x: bot.x });
      }
    }
    // Resolver su golpe cuando la bola llega a su pala
    if (bot.plan && jugando) {
      bot.plan.t -= dt;
      if (bot.plan.t <= 0) responde();
    } else bot.plan = null;
    // Saca (tras un respiro)
    if (P.estado === 'saque' && P.saca === ID) {
      bot.sq += dt;
      if (bot.sq > 1.1) { bot.sq = 0; saca(); }
    } else bot.sq = 0;
  }

  function responde() {
    const P = II().P(), k = K(), plan = bot.plan, b = plan.bola; bot.plan = null;
    const w = II().ancho(bot) / 2;
    const kk = Math.max(-1, Math.min(1, (b.x - bot.x) / w));
    if (Math.abs(b.x - bot.x) <= w + k.BOLA_R) {
      const v = Math.min(k.V_MAX, Math.hypot(b.vx, b.vy) * k.ACELERA), ang = kk * k.ANG_MAX;
      const ef = Math.max(-1.8, Math.min(1.8, bot.vel * k.EFECTO));
      mandar({ tipo: 'golpe', x: b.x, y: k.PALA_Y + k.BOLA_R, vx: Math.sin(ang) * v, vy: Math.cos(ang) * v, efecto: ef, rally: P.rally + 1 });
    } else {
      mandar({ tipo: 'punto', gana: YO, saca: ID, marcador: { [YO]: (P.marcador[YO] || 0) + 1, [ID]: P.marcador[ID] || 0 }, partida: P.partida });
      if (Math.random() < 0.45) setTimeout(() => emoji(['😭', '😤', '🙈']), 700);
    }
  }
  function saca() {
    const P = II().P(), k = K(); if (!P || P.estado !== 'saque') return;
    const ang = (Math.random() - 0.5) * 0.7;
    mandar({ tipo: 'golpe', x: bot.x, y: k.PALA_Y + k.BOLA_R + 0.002, vx: Math.sin(ang) * k.V_SAQUE, vy: Math.cos(ang) * k.V_SAQUE, efecto: 0, rally: 0 });
  }

  // ---------- Lobby: elegir rival ----------
  function lobby() {
    const el = $('pp-bot-lobby'); if (!el) return;
    el.hidden = false;
    el.innerHTML = `
      <p class="pp-bot-resumen">${mejor >= NIV.length ? '👑 ¡Has vencido a todos!' : mejor > 0 ? `Has superado a <b>${mejor}</b> de ${NIV.length}. Siguiente: <b>${esc(NIV[mejor].n)}</b>.` : 'Empieza por el Muñeco de nieve. Cada rival es más rápido y más listo que el anterior.'}</p>
      <div class="pp-bot-lista">${NIV.map((n, i) => {
        const abierto = i <= mejor, hecho = i < mejor;
        return `<button type="button" class="pp-bot-rival ${hecho ? 'hecho' : ''} ${i === mejor ? 'toca' : ''}" data-i="${i}" ${abierto ? '' : 'disabled'}>
          <span class="pp-bot-e">${abierto ? n.e : '🔒'}</span><span class="pp-bot-t"><b>${i + 1}. ${abierto ? esc(n.n) : '???'}</b><small>${abierto ? `a ${n.p} puntos${hecho ? ' · ✓ superado' : ''}` : 'Gana al anterior'}</small></span></button>`;
      }).join('')}</div>`;
    el.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { II().audio(); juega(+b.dataset.i); }));
  }

  function juega(i) {
    nivel = i; reinicia();
    const N = NIV[i];
    $('pp-bot-lobby').hidden = true;
    II().empieza({ partida: ++partida, puntos: N.p, saca: YO, jugadores: [{ id: YO, lado: 'A', nombre: 'Tú' }, { id: ID, lado: 'B', nombre: N.n }] });
    II().texto(`${N.e} ${N.n}`, 0.5, K().LARGO * 0.38, 1.8);
    II().texto(N.dice, 0.5, K().LARGO * 0.5, 2.6, { peq: true });
  }

  // ---------- Fin de la partida ----------
  function fin(gano, P) {
    const N = NIV[nivel], marcador = `${P.marcador[YO]} – ${P.marcador[ID]}`;
    const botones = [];
    let titulo, grande;
    if (gano) {
      const nuevo = nivel + 1 > mejor; if (nuevo) mejor = nivel + 1;
      window.marcaJuego?.('pingpongbot', nivel + 1, true, 2200);
      const ult = nivel === NIV.length - 1;
      grande = ult ? '👑' : '🏆'; titulo = ult ? `¡Has vencido a ${esc(N.n)}! Eres la reina o el rey de la mesa` : `¡Has vencido a ${esc(N.n)}!`;
      if (!ult) botones.push([`Siguiente: ${NIV[nivel + 1].n} ${NIV[nivel + 1].e}`, () => { II().audio(); II().salirPartida(); juega(nivel + 1); }, 'primario']);
      botones.push([ult ? 'Volver a jugar' : 'Elegir rival', () => II().salirPartida()]);
    } else {
      grande = '🥈'; titulo = `${esc(N.n)} te ha ganado`;
      botones.push(['Revancha', () => { II().audio(); II().salirPartida(); juega(nivel); }, 'primario']);
      botones.push(['Elegir rival', () => II().salirPartida()]);
    }
    II().avisar(`<p class="pp-grande">${grande}</p><p class="gl-titulo">${titulo}</p><p class="pp-final">${marcador}</p>
      <p class="suave2">${gano ? (nivel + 1 < NIV.length ? 'Ojo: el siguiente es más rápido y más listo.' : '') : 'Cada vez que ganes, se abre el siguiente rival.'}</p>`, botones);
  }

  window.PPBot = { enviado, tick, fin, lobby, listo: lobby };
  if (window.PPInt) lobby();
})();
