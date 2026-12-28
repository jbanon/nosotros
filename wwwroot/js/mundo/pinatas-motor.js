// «Las piñatas de Briska» (Briska por el mundo · México): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.PinatasMotor) y en node (tools/mundo/pinatas-sim.js). Las piñatas cuelgan de cuerdas, se balancean y van bajando;
// Briska les tira la pelota. Al romperse llueven dulces (se recogen) y a veces un chile (se esquiva). Cada cuarta tanda,
// la piñata gorda. Todo sale de la semilla (para el duelo).
(function (raiz) {
  const AJ = {
    W: 360, H: 600, Y: 535, SUELO: 462, DT: 1 / 60,
    VEL: 430, PELOTA: 560, CADENCIA: .34, TRIPLE_S: 7, VIDAS: 3, GRACIA: 1.4,
    BAJA0: 8, BAJA_MAS: 1.9, BAJA_MAX: 40, CAE: 165, GORDA_CADA: 4,
  };
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Las formas de colgarlas: cada letra es una piñata (1, 2 o 3 golpes) y el punto, un hueco. */
  const TANDAS = [
    ['111111', '.1111.'],
    ['1.11.1', '111111', '.1..1.'],
    ['..22..', '.1111.', '111111'],
    ['212212', '111111', '1.11.1'],
    ['2....2', '22..22', '111111', '.1111.'],
    ['.3223.', '121121', '111111', '1.11.1'],
    ['333333', '.2222.', '111111', '.1111.'],
  ];
  function monta(st) {
    st.tanda++; st.pinatas = []; st.pelotas = []; st.cosas = []; st.intro = 1.2;
    st.baja = Math.min(AJ.BAJA_MAX, AJ.BAJA0 + AJ.BAJA_MAS * (st.tanda - 1));
    if (st.tanda % AJ.GORDA_CADA === 0) {
      const hp = 16 + st.tanda * 3;
      st.pinatas.push({ x0: AJ.W / 2, y: 110, r: 48, hp, max: hp, gorda: true, amp: 110, w: .9, f: 0, c: 5, suelta: 1.6 });
      st.baja *= .55; return;
    }
    const n = st.tanda - 1 - Math.floor(st.tanda / AJ.GORDA_CADA), forma = TANDAS[Math.min(n, TANDAS.length - 1)];
    const amp = 14 + Math.min(14, st.tanda * 2), w = .9 + Math.min(.8, st.tanda * .09);
    forma.forEach((fila, j) => [...fila].forEach((q, i) => {
      if (q === '.') return;
      const hp = +q;
      st.pinatas.push({ x0: 50 + i * 52, y: 64 + j * 50, r: 20, hp, max: hp, amp, w, f: j * 1.3 + azar(st) * .35, c: Math.floor(azar(st) * 5) });
    }));
  }
  const xDe = (st, p) => p.x0 + p.amp * Math.sin(st.t * p.w + p.f);

  function crear(op = {}) {
    const st = { rng: (op.semilla ?? 1) | 0, t: 0, x: AJ.W / 2, puntos: 0, vidas: AJ.VIDAS, gracia: 0, triple: 0, recarga: .3, tanda: 0, superadas: 0, rotas: 0, dulces: 0, estado: 'juego', fin: null, ev: [] };
    monta(st);
    return st;
  }
  function suelta(st, x, y, k) { st.cosas.push({ k, x, y, vx: (azar(st) - .5) * 70, vy: -60 - azar(st) * 70, giro: azar(st) * 6 }); }
  function rompe(st, p, x) {
    st.rotas++; const g = p.gorda ? 400 : 20 * p.max; st.puntos += g;
    st.ev.push({ k: 'rota', x, y: p.y, c: p.c, gorda: !!p.gorda, puntos: g });
    if (p.gorda) { for (let i = 0; i < 16; i++) suelta(st, x + (azar(st) - .5) * 60, p.y, 'dulce'); suelta(st, x, p.y, 'paleta'); return; }
    const chile = azar(st) < .05 + Math.min(.08, st.tanda * .008);
    suelta(st, x, p.y, chile ? 'chile' : 'dulce');
    if (!chile && azar(st) < .5) suelta(st, x, p.y, 'dulce');
    if (azar(st) < .05) suelta(st, x, p.y, 'paleta');
  }

  /** Un tic. `m`: { meta: a dónde quiere ir (x) o null, giro: -1|0|1 }. */
  function paso(st, m = {}) {
    st.ev = [];
    if (st.estado !== 'juego') return st;
    const dt = AJ.DT; st.t += dt;
    let v = 0;
    if (m.meta != null) v = Math.max(-AJ.VEL, Math.min(AJ.VEL, (m.meta - st.x) * 14)); else if (m.giro) v = m.giro * AJ.VEL * .7;
    st.x = Math.max(20, Math.min(AJ.W - 20, st.x + v * dt));
    if (st.gracia > 0) st.gracia -= dt;
    if (st.triple > 0) st.triple -= dt;
    if (st.intro > 0) st.intro -= dt;
    else {
      if ((st.recarga -= dt) <= 0) {
        st.recarga = AJ.CADENCIA;
        for (const d of st.triple > 0 ? [-1, 0, 1] : [0]) st.pelotas.push({ x: st.x + d * 6, y: AJ.Y - 26, vx: d * 110 });
        st.ev.push({ k: 'tira' });
      }
      for (const p of st.pinatas) {
        p.y += st.baja * dt;
        if (p.gorda && (p.suelta -= dt) <= 0) { p.suelta = 1.1 + azar(st) * .7; suelta(st, xDe(st, p), p.y + 30, azar(st) < .3 ? 'chile' : 'dulce'); }
      }
    }
    for (const b of st.pelotas) {
      b.y -= AJ.PELOTA * dt; b.x += b.vx * dt;
      for (const p of st.pinatas) {
        const x = xDe(st, p);
        if (p.hp > 0 && Math.abs(b.x - x) < p.r + 4 && Math.abs(b.y - p.y) < p.r + 4) {
          b.y = -99; p.hp--; st.puntos += 5;
          if (p.hp <= 0) rompe(st, p, x); else st.ev.push({ k: 'golpe', x, y: p.y + p.r });
          break;
        }
      }
    }
    st.pelotas = st.pelotas.filter(b => b.y > -10);
    st.pinatas = st.pinatas.filter(p => p.hp > 0);
    for (const o of st.cosas) {
      o.vy = Math.min(AJ.CAE, o.vy + 320 * dt); o.y += o.vy * dt; o.x = Math.max(10, Math.min(AJ.W - 10, o.x + o.vx * dt)); o.vx *= .99;
      if (Math.abs(o.x - st.x) < (o.k === 'chile' ? 17 : 28) && Math.abs(o.y - AJ.Y) < 22) {
        if (o.k === 'dulce') { st.dulces++; st.puntos += 15; st.ev.push({ k: 'dulce', x: o.x }); o.y = 9999; }
        else if (o.k === 'paleta') { st.triple = AJ.TRIPLE_S; st.puntos += 30; st.ev.push({ k: 'paleta', x: o.x }); o.y = 9999; }
        else if (st.gracia <= 0) { st.vidas--; st.gracia = AJ.GRACIA; st.ev.push({ k: 'chile', x: o.x }); o.y = 9999; }
      }
    }
    st.cosas = st.cosas.filter(o => o.y < AJ.H + 20);
    if (st.vidas <= 0 || st.pinatas.some(p => p.y + p.r > AJ.SUELO)) {
      st.estado = 'fin'; st.fin = st.vidas <= 0 ? 'chile' : 'suelo'; st.ev.push({ k: 'fin' });
    } else if (!st.pinatas.length && !st.cosas.length) {
      const g = 100 * st.tanda; st.puntos += g; st.superadas++; st.ev.push({ k: 'tanda', puntos: g }); monta(st);
    }
    return st;
  }

  const api = { AJ, crear, paso, xDe, TANDAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.PinatasMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
