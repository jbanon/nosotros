// «La carrera de Briska» (Briska por el mundo · Kenia): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.CarreraMotor) y en node (tools/mundo/carrera-sim.js). Briska corre sola por la sabana: un toque salta; si se deja
// el dedo, planea con las orejas; hacia abajo, se hace una croqueta y pasa por debajo. Tres tropiezos y se acabó (cada
// veinte huesos cura uno). Con la misma semilla, el mismo camino.
(function (raiz) {
  const AJ = { W: 360, H: 480, SUELO: 390, DT: 1 / 60, G: 1500, SALTO: 560, PLANEO: 95, V0: 180, VMAX: 520, X: 74, RUEDA: .65, VIDAS: 3, CURA: 20, PX_METRO: 14, PUNTOS_HUESO: 10 };
  // w: ancho; y0, y1: altura sobre el suelo que ocupa
  const COSAS = {
    roca: { w: 34, y0: 0, y1: 30 }, termitero: { w: 30, y0: 0, y1: 58 }, tronco: { w: 62, y0: 0, y1: 26 },
    rama: { w: 56, y0: 34, y1: 200 }, buitre: { w: 40, y0: 34, y1: 74 }, charca: { w: 130, y0: -20, y1: 2 },
  };
  function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (r, a, b) => a + r() * (b - a);

  function crear({ semilla = 1 } = {}) {
    const st = { semilla, r: azar(semilla), d: 0, v: AJ.V0, y: 0, vy: 0, rueda: 0, planea: false, vidas: AJ.VIDAS, gracia: 0, huesos: 0, saciado: 0, cosas: [], premios: [], cima: 420, t: 0, estado: 'jugando', ev: [] };
    genera(st);
    return st;
  }
  /** Entre obstáculo y obstáculo siempre hay tiempo de caer y volver a saltar: la distancia crece con la velocidad. */
  function genera(st) {
    const r = st.r;
    while (st.cima < st.d + AJ.W * 2.5) {
      const m = st.cima / AJ.PX_METRO, dif = Math.min(1, m / 1500), vel = Math.min(AJ.VMAX, AJ.V0 + m * .16);
      const bolsa = ['roca', 'roca', 'tronco', 'rama']; if (m > 100) bolsa.push('termitero', 'rama'); if (m > 220) bolsa.push('buitre', 'buitre'); if (m > 320) bolsa.push('charca', 'charca');
      const k = bolsa[Math.floor(r() * bolsa.length)], c = COSAS[k];
      st.cosas.push({ k, x: st.cima, w: c.w });
      if (r() < .7) {   // huesos: en arco sobre lo que se salta, a ras bajo lo que se rueda
        const bajo = k === 'rama' || k === 'buitre';
        for (let i = 0; i < 3; i++) st.premios.push({ x: st.cima + c.w / 2 + (i - 1) * 34, y: bajo ? 12 : (k === 'charca' ? 62 : c.y1 + 30) + (i === 1 ? 22 : 0) });
      }
      st.cima += c.w + vel * (entre(r, 1.15 - .4 * dif, 1.7 - .65 * dif) + Math.max(0, 1 - m / 250) * .7);   // al principio, con aire
    }
  }
  const metros = st => Math.floor(st.d / AJ.PX_METRO);
  const puntos = st => metros(st) + st.huesos * AJ.PUNTOS_HUESO;

  /** Un paso fijo. `mandos`: salta (flanco), mantiene (dedo puesto tras saltar), rueda (flanco). */
  function paso(st, mandos = {}) {
    const dt = AJ.DT; st.ev = [];
    if (st.estado !== 'jugando') return st;
    st.t += dt;
    st.v = Math.min(AJ.VMAX, AJ.V0 + metros(st) * .16);
    st.d += st.v * dt;
    const suelo = st.y <= 0;
    if (mandos.salta && suelo) { st.vy = AJ.SALTO; st.rueda = 0; st.ev.push({ k: 'salta' }); }
    if (mandos.rueda) { st.rueda = AJ.RUEDA; if (!suelo) st.vy = Math.min(st.vy, -520); st.ev.push({ k: 'rueda' }); }
    const planeaba = st.planea;
    st.vy -= AJ.G * dt;
    st.planea = !!mandos.mantiene && st.y > 0 && st.vy < -AJ.PLANEO && !st.rueda;
    if (st.planea) st.vy = -AJ.PLANEO;
    if (st.planea && !planeaba) st.ev.push({ k: 'planea' });
    const antes = st.y; st.y = Math.max(0, st.y + st.vy * dt);
    if (st.y === 0) { if (antes > 0) st.ev.push({ k: 'cae' }); st.vy = 0; }
    if (st.rueda > 0) st.rueda = Math.max(0, st.rueda - dt);
    if (st.gracia > 0) st.gracia -= dt;
    const alto = st.rueda > 0 ? 30 : 46, x0 = st.d + AJ.X - 16, x1 = st.d + AJ.X + 16;
    for (const o of st.cosas) {
      if (o.pasado) continue;
      const c = COSAS[o.k], charca = o.k === 'charca';
      const margen = charca ? 24 : 9;   // los bordes perdonan
      if (x1 > o.x + margen && x0 < o.x + o.w - margen && st.gracia <= 0 && (charca ? st.y <= 0 : st.y < c.y1 - 8 && st.y + alto > c.y0 + 6)) {
        o.pasado = true; st.vidas--; st.gracia = 1.4; st.ev.push({ k: 'golpe', que: o.k });
        if (st.vidas <= 0) { st.estado = 'fin'; st.ev.push({ k: 'fin' }); }
      } else if (o.x + o.w < x0) { o.pasado = true; }
    }
    for (const p of st.premios) if (!p.cogido && Math.abs(p.x - (st.d + AJ.X)) < 26 && p.y > st.y - 16 && p.y < st.y + alto + 14) {
      p.cogido = true; st.huesos++; st.ev.push({ k: 'hueso', y: p.y });
      if (st.huesos % AJ.CURA === 0 && st.vidas < AJ.VIDAS) { st.vidas++; st.ev.push({ k: 'cura' }); }
    }
    st.cosas = st.cosas.filter(o => o.x + o.w > st.d - 60);
    st.premios = st.premios.filter(p => !p.cogido && p.x > st.d - 40);
    genera(st);
    return st;
  }

  const api = { AJ, COSAS, crear, paso, metros, puntos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CarreraMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
