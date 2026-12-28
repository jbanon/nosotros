// «El drakkar de Briska» (Briska por el mundo · Noruega): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.DrakkarMotor) y en node (tools/mundo/drakkar-sim.js). Un barco en un mar que da la vuelta, dos hachas que van y
// vuelven (cuantos más golpes en un lanzamiento, más valen), témpanos, barriles de bacalao que dan vidas y una serpiente
// que persigue, asoma y se sumerge. Las reglas y la puntuación son de la casa. Con la misma semilla, los mismos mares.
(function (raiz) {
  const AJ = {
    W: 360, H: 560, DT: 1 / 60, VIDAS: 3, VIDAS_MAX: 5,
    GIRO: 5.5, REMO: 190, FRENO: .55, VMAX: 180, R: 11,
    // el hacha sale, frena y vuelve a la mano; hay dos
    HACHA_V: 340, HACHA_IDA: .5, HACHA_VUELTA: 460, HACHAS: 2, HACHA_R: 9, CADENCIA: .18, GRACIA: 2.5,
    TEMPANO: [{ r: 14, v: 46, pts: 15, golpes: 1 }, { r: 24, v: 33, pts: 25, golpes: 1 }, { r: 39, v: 20, pts: 40, golpes: 2 }],
    BARRIL: { r: 11, t: 9, pts: 150, cada: .4, vida: 5 },
    SIERPE: { r: 16, cada: 24, v: 46, arriba: 3.2, abajo: 1.8, golpes: 3, pts: 600 },
  };
  const TAU = Math.PI * 2;

  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const vuelta = (v, m) => ((v % m) + m) % m;
  /** La diferencia más corta entre dos puntos de un mar que da la vuelta. */
  const dif = (a, b, m) => vuelta(a - b + m / 2, m) - m / 2;
  const toca = (a, b, r) => { const dx = dif(a.x, b.x, AJ.W), dy = dif(a.y, b.y, AJ.H); return dx * dx + dy * dy < r * r; };

  function tempano(st, talla, x, y, rumbo) {
    const d = AJ.TEMPANO[talla], v = d.v * (.75 + azar(st) * .5) * (1 + Math.min(.6, (st.ola - 1) * .06));
    st.tempanos.push({ talla, x, y, r: d.r, golpes: d.golpes, vx: Math.cos(rumbo) * v, vy: Math.sin(rumbo) * v, giro: (azar(st) - .5) * .8, forma: azar(st) * 1000 | 0 });
  }
  /** Témpanos grandes por los bordes, lejos del barco. */
  function llegan(st, n) {
    for (let i = 0; i < n; i++) {
      let x, y, k = 0;
      do { if (azar(st) < .5) { x = azar(st) * AJ.W; y = 0; } else { x = 0; y = azar(st) * AJ.H; } } while (++k < 20 && toca({ x, y }, st.barco, 130));
      tempano(st, 2, x, y, azar(st) * TAU);
    }
  }
  function ola(st) { st.ola++; llegan(st, Math.min(8, 1 + st.ola)); st.ev.push({ k: 'ola', n: st.ola }); }

  function crear(op = {}) {
    const st = { t: 0, rng: (op.semilla ?? 1) | 0, ola: 0, puntos: 0, vidas: AJ.VIDAS, barriles: 0, estado: 'jugando',
      barco: { x: AJ.W / 2, y: AJ.H / 2, a: -Math.PI / 2, vx: 0, vy: 0, gracia: AJ.GRACIA, remando: false }, fuera: 0, recarga: 0,
      tempanos: [], hachas: [], flota: [], sierpe: null, proxima: AJ.SIERPE.cada, pausa: 0, ev: [] };
    ola(st);
    return st;
  }

  /** Cada golpe de un mismo lanzamiento vale una vez más que el anterior. */
  function puntua(st, p, h) {
    const veces = h ? Math.min(5, ++h.seguidos) : 1;
    st.puntos += p * veces;
    if (veces > 1) st.ev.push({ k: 'combo', n: veces, x: h.x, y: h.y });
  }
  function parte(st, i, h) {
    const t = st.tempanos[i];
    if (h && --t.golpes > 0) { st.ev.push({ k: 'raja', x: t.x, y: t.y }); return; }
    st.tempanos.splice(i, 1);
    if (h) puntua(st, AJ.TEMPANO[t.talla].pts, h);   // estrellarse no puntúa
    st.ev.push({ k: 'parte', x: t.x, y: t.y, talla: t.talla, golpe: !!h });
    const a = Math.atan2(t.vy, t.vx);
    if (t.talla === 2) {
      tempano(st, 1, t.x, t.y, a + 1.2); tempano(st, 1, t.x, t.y, a - 1.2); tempano(st, 0, t.x, t.y, a + Math.PI);
      // dentro de un témpano grande, a veces, un barril de bacalao
      if (azar(st) < AJ.BARRIL.cada) st.flota.push({ x: t.x, y: t.y, vx: t.vx * .3, vy: t.vy * .3, t: AJ.BARRIL.t });
    } else if (t.talla === 1) { tempano(st, 0, t.x, t.y, a + .8); tempano(st, 0, t.x, t.y, a - .8); }
  }
  function hunde(st) {
    st.vidas--; st.ev.push({ k: 'choque', x: st.barco.x, y: st.barco.y });
    if (st.vidas <= 0) { st.estado = 'hundido'; st.ev.push({ k: 'fin' }); return; }
    st.fuera = 1.4; st.hachas = [];
  }
  const mueve = (o, dt) => { o.x = vuelta(o.x + o.vx * dt, AJ.W); o.y = vuelta(o.y + o.vy * dt, AJ.H); };

  /** Un tic. `m`: { rumbo: ángulo al que quiere ir (o null), giro: -1|0|1, remo: bool, tira: bool }. */
  function paso(st, m = {}) {
    st.ev = [];
    if (st.estado !== 'jugando') return st;
    const dt = AJ.DT, b = st.barco; st.t += dt;
    if (st.fuera > 0) {
      if ((st.fuera -= dt) <= 0) {
        const libre = { x: AJ.W / 2, y: AJ.H / 2 };
        if (st.tempanos.some(t => toca(libre, t, t.r + 55))) st.fuera = .2;
        else Object.assign(b, libre, { vx: 0, vy: 0, a: -Math.PI / 2, gracia: AJ.GRACIA });
      }
    } else {
      if (m.rumbo != null) b.a += Math.max(-AJ.GIRO * dt, Math.min(AJ.GIRO * dt, dif(m.rumbo, b.a, TAU)));
      else if (m.giro) b.a += m.giro * AJ.GIRO * .8 * dt;
      b.remando = !!m.remo;
      if (m.remo) { b.vx += Math.cos(b.a) * AJ.REMO * dt; b.vy += Math.sin(b.a) * AJ.REMO * dt; }
      const f = Math.pow(AJ.FRENO, dt); b.vx *= f; b.vy *= f;
      const v = Math.hypot(b.vx, b.vy); if (v > AJ.VMAX) { b.vx *= AJ.VMAX / v; b.vy *= AJ.VMAX / v; }
      mueve(b, dt);
      if (b.gracia > 0) b.gracia -= dt;
      st.recarga -= dt;
      if (m.tira && st.recarga <= 0 && st.hachas.length < AJ.HACHAS) {
        st.recarga = AJ.CADENCIA;
        st.hachas.push({ x: b.x + Math.cos(b.a) * 14, y: b.y + Math.sin(b.a) * 14, vx: Math.cos(b.a) * AJ.HACHA_V + b.vx * .5, vy: Math.sin(b.a) * AJ.HACHA_V + b.vy * .5, t: 0, seguidos: 0, dados: [] });
        st.ev.push({ k: 'hacha' });
      }
    }
    for (const t of st.tempanos) mueve(t, dt);

    // la serpiente: persigue al barco; asoma un rato (entonces se le puede dar, y muerde) y se sumerge (ni lo uno ni lo otro)
    const S = AJ.SIERPE;
    if (!st.sierpe && (st.proxima -= dt) <= 0) {
      const izq = azar(st) < .5;
      st.sierpe = { x: izq ? 0 : AJ.W - 1, y: azar(st) * AJ.H, vx: 0, vy: 0, r: S.r, golpes: S.golpes, fase: 0, asoma: false, queda: 6 };
      st.ev.push({ k: 'sierpe' });
    }
    const s = st.sierpe;
    if (s) {
      if ((s.fase -= dt) <= 0) { s.asoma = !s.asoma; s.fase = s.asoma ? S.arriba : S.abajo; if (!s.asoma && --s.queda <= 0) { st.sierpe = null; st.proxima = S.cada; } }
      const a = Math.atan2(dif(b.y, s.y, AJ.H), dif(b.x, s.x, AJ.W)), v = S.v * (s.asoma ? .6 : 1.2);
      s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; mueve(s, dt);
    }

    for (let i = st.hachas.length - 1; i >= 0; i--) {
      const h = st.hachas[i]; h.t += dt;
      if (h.t > AJ.HACHA_IDA) {   // de vuelta: tira hacia el barco
        const dx = dif(b.x, h.x, AJ.W), dy = dif(b.y, h.y, AJ.H), d = Math.hypot(dx, dy) || 1;
        const v = Math.min(AJ.HACHA_VUELTA, 100 + (h.t - AJ.HACHA_IDA) * 1100);   // derecha a la mano, cada vez más deprisa
        h.vx = dx / d * v; h.vy = dy / d * v;
        if ((d < 18 && st.fuera <= 0) || h.t > 4) { st.hachas.splice(i, 1); st.ev.push({ k: 'recoge' }); continue; }
      }
      mueve(h, dt);
      const sp = st.sierpe;
      if (sp && sp.asoma && !h.dados.includes(sp) && toca(h, sp, S.r + AJ.HACHA_R)) {
        h.dados.push(sp);
        if (--sp.golpes <= 0) { puntua(st, S.pts, h); st.ev.push({ k: 'sierpeFuera', x: sp.x, y: sp.y }); st.sierpe = null; st.proxima = S.cada; }
        else st.ev.push({ k: 'raja', x: sp.x, y: sp.y });
      }
      const j = st.tempanos.findIndex(t => !h.dados.includes(t) && toca(h, t, t.r + AJ.HACHA_R));
      if (j >= 0) {
        h.dados.push(st.tempanos[j]);
        const antes = st.tempanos.length; parte(st, j, h);
        if (st.tempanos.length !== antes) h.dados.push(...st.tempanos.slice(antes - 1));   // los trozos nuevos no cuentan para este golpe
      }
    }

    // barriles: se recogen pasando por encima
    for (let i = st.flota.length - 1; i >= 0; i--) {
      const f = st.flota[i]; mueve(f, dt); f.t -= dt;
      if (st.fuera <= 0 && toca(b, f, AJ.R + AJ.BARRIL.r + 4)) {
        st.flota.splice(i, 1); st.puntos += AJ.BARRIL.pts; st.barriles++; st.ev.push({ k: 'barril' });
        if (st.barriles % AJ.BARRIL.vida === 0 && st.vidas < AJ.VIDAS_MAX) { st.vidas++; st.ev.push({ k: 'vida' }); }
      } else if (f.t <= 0) st.flota.splice(i, 1);
    }

    if (st.fuera <= 0 && b.gracia <= 0) {
      const j = st.tempanos.findIndex(t => toca(b, t, t.r * .78 + AJ.R * .65));
      if (j >= 0) { parte(st, j, null); hunde(st); }
      else if (st.sierpe && st.sierpe.asoma && toca(b, st.sierpe, S.r + AJ.R * .7)) hunde(st);
    }
    // mar limpio: un respiro y la siguiente ola
    if (st.estado === 'jugando' && !st.tempanos.length && !st.sierpe) { if ((st.pausa += dt) > 1.6) { st.pausa = 0; ola(st); } }
    return st;
  }
  /** Témpanos de más, desde fuera (el duelo). */
  function ensucia(st, n) { if (st.estado === 'jugando') llegan(st, Math.min(3, n)); }

  const api = { AJ, crear, paso, ensucia, dif };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.DrakkarMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
