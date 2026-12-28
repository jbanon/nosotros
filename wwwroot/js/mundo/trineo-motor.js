// «El trineo de Briska» (Briska por el mundo · Laponia): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.TrineoMotor) y en node (tools/mundo/trineo-sim.js). Cuesta abajo entre abetos, rocas, troncos, muñecos y renos,
// con una bola de nieve detrás que engorda: cada golpe la acerca y los regalos recogidos la dejan atrás. Si te alcanza, fin.
// La ladera sale entera de la semilla (para el duelo) y siempre deja un paso.
(function (raiz) {
  const AJ = {
    W: 360, H: 600, Y: 190, DT: 1 / 60, PX_METRO: 10,
    V0: 165, VMAX: 400, ACEL_M: 0.11,          // velocidad inicial, tope y lo que gana por metro
    LATERAL: 300, AGARRE: 9,                    // velocidad de lado y lo pronto que obedece
    SALTO_T: .55, SALTO_ESPERA: .25, RAMPA_T: 1.15,
    PARADA: .7, GRACIA: 1.1,
    BOLA_GOLPE: 36, BOLA_REGALO: 4, BOLA_VUELVE: 2.6, BOLA_CRECE: 700,   // la distancia a la bola va de 0 a 100
    PASO0: 150, PASO1: 74, PASILLO: 38,
    COSAS: {
      abeto: { r: 15, salta: false }, muneco: { r: 13, salta: false }, roca: { r: 14, salta: true }, tronco: { r: 24, salta: true, alto: 9 },
      reno: { r: 17, salta: true }, rampa: { r: 20, salta: true }, hielo: { r: 26, salta: true }, regalo: { r: 13, salta: false },
    },
  };
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Las filas de la ladera, cada vez más juntas. Cada una respeta un pasillo que va serpenteando. */
  function siembra(st) {
    while (st.hasta < st.d + AJ.H + 300) {
      const lejos = st.hasta / AJ.PX_METRO, paso = Math.max(AJ.PASO1, AJ.PASO0 - lejos * .045);
      st.hasta += paso * (.85 + azar(st) * .3);
      const y = st.hasta;
      st.pasillo = lim(st.pasillo + (azar(st) - .5) * paso * 1.3, 50, AJ.W - 50);
      const libre = (x, r) => Math.abs(x - st.pasillo) > AJ.PASILLO + r * .5;
      const n = 1 + (azar(st) < lim(lejos / 700, .25, .75) ? 1 : 0) + (lejos > 500 && azar(st) < .35 ? 1 : 0);
      const puestas = [];
      for (let i = 0; i < n; i++) {
        const u = azar(st), k = u < .38 ? 'abeto' : u < .54 ? 'roca' : u < .66 ? 'tronco' : u < .76 ? 'muneco' : u < .84 ? 'hielo' : u < .92 ? 'rampa' : 'reno';
        const x = 24 + azar(st) * (AJ.W - 48), r = AJ.COSAS[k].r;
        if (k === 'reno') { if (lejos < 150) continue; const izq = azar(st) < .5; st.cosas.push({ k, x: izq ? -20 : AJ.W + 20, y, r, vx: (izq ? 1 : -1) * (40 + azar(st) * 35) }); continue; }
        if (!libre(x, r) || puestas.some(p => Math.abs(p - x) < 44)) continue;
        puestas.push(x); st.cosas.push({ k, x, y, r });
      }
      if (azar(st) < .34) st.cosas.push({ k: 'regalo', x: lim(st.pasillo + (azar(st) - .5) * 70, 20, AJ.W - 20), y: y - paso * .4, r: AJ.COSAS.regalo.r });
    }
  }

  function crear(op = {}) {
    const st = { t: 0, rng: (op.semilla ?? 1) | 0, d: 0, x: AJ.W / 2, vx: 0, v: AJ.V0, salto: 0, saltoT: 1, espera: 0, parado: 0, gracia: 0, patina: 0,
      bola: 100, regalos: 0, saltos: 0, golpes: 0, estado: 'jugando', cosas: [], hasta: AJ.H - 220, pasillo: AJ.W / 2, ev: [] };
    siembra(st);
    return st;
  }
  const metros = st => Math.floor(st.d / AJ.PX_METRO);
  const puntos = st => metros(st) + st.regalos * 25 + st.saltos * 10;

  function despega(st, seg) { st.salto = st.saltoT = seg; }

  /** Un tic. `m`: { meta: x a la que quiere ir (o null), giro: -1|0|1, salta: bool }. */
  function paso(st, m = {}) {
    st.ev = [];
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT; st.t += dt;
    const tope = Math.min(AJ.VMAX, AJ.V0 + metros(st) * AJ.ACEL_M);
    if (st.parado > 0) { st.parado -= dt; st.v = 0; st.vx = 0; if (st.parado <= 0) { st.gracia = AJ.GRACIA; st.v = tope * .55; } }
    else {
      st.v = Math.min(tope, st.v + 130 * dt);
      const quiere = m.meta != null ? lim((m.meta - st.x) * 7, -AJ.LATERAL, AJ.LATERAL) : (m.giro || 0) * AJ.LATERAL * .8;
      st.vx += (quiere - st.vx) * Math.min(1, AJ.AGARRE * dt * (st.patina > 0 ? .08 : 1));
      st.x = lim(st.x + st.vx * dt, 14, AJ.W - 14);
      st.d += st.v * dt;
    }
    if (st.gracia > 0) st.gracia -= dt;
    if (st.patina > 0) st.patina -= dt;
    st.espera -= dt;
    if (st.salto > 0) { st.salto -= dt; if (st.salto <= 0) { st.salto = 0; st.espera = AJ.SALTO_ESPERA; st.ev.push({ k: 'cae' }); } }
    else if (m.salta && st.espera <= 0 && st.parado <= 0) { despega(st, AJ.SALTO_T); st.ev.push({ k: 'salta' }); }

    siembra(st);
    const yo = st.d + AJ.Y;
    for (let i = st.cosas.length - 1; i >= 0; i--) {
      const o = st.cosas[i], c = AJ.COSAS[o.k];
      if (o.vx && o.y - st.d < AJ.H + 40) o.x += o.vx * dt;
      if (o.y < st.d - 80) { st.cosas.splice(i, 1); continue; }
      if (o.fuera || st.parado > 0) continue;
      const dx = Math.abs(o.x - st.x), dy = Math.abs(o.y - yo);
      if (dx > o.r + 9 || dy > (c.alto || o.r * .7) + 7) continue;
      if (o.k === 'regalo') { st.cosas.splice(i, 1); st.regalos++; st.bola = Math.min(100, st.bola + AJ.BOLA_REGALO); st.ev.push({ k: 'regalo', x: o.x }); }
      else if (st.salto > 0 && c.salta) { if (!o.saltada) { o.saltada = true; if (o.k !== 'hielo' && o.k !== 'rampa') { st.saltos++; st.ev.push({ k: 'pirueta', que: o.k, x: o.x }); } } }
      else if (o.k === 'rampa') { despega(st, AJ.RAMPA_T); o.fuera = true; st.saltos++; st.ev.push({ k: 'rampa' }); }
      else if (o.k === 'hielo') { if (st.patina <= 0) st.ev.push({ k: 'hielo' }); st.patina = .5; }
      else if (st.gracia <= 0 && st.salto <= 0) { o.fuera = true; st.golpes++; st.parado = AJ.PARADA; st.bola -= AJ.BOLA_GOLPE; st.ev.push({ k: 'golpe', que: o.k }); }
    }
    // la bola: al principio se queda atrás sola; como engorda, a partir de unos 1800 m gana terreno y solo la frenan los regalos
    if (st.parado <= 0) st.bola = Math.min(100, st.bola + (AJ.BOLA_VUELVE - metros(st) / AJ.BOLA_CRECE) * dt);
    if (st.bola <= 0) { st.bola = 0; st.estado = 'atrapado'; st.ev.push({ k: 'fin' }); }
    return st;
  }
  /** La bola se acerca, desde fuera (el duelo). */
  function ensucia(st, n) { if (st.estado === 'jugando') st.bola = Math.max(1, st.bola - 8 * n); }

  const api = { AJ, crear, paso, metros, puntos, ensucia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.TrineoMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
