// «El salto del lémur» (Briska por el mundo · Madagascar): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.LemurMotor) y en node (tools/mundo/lemur-sim.js). Briska sube por un baobab a lomos de un lémur que rebota solo en
// cada rama; el dedo lo lleva de lado. Con cinco mangos, un ladrido lo manda disparado. Se acaba al caerse por abajo.
// La `y` crece hacia arriba. Con la misma semilla salen las mismas ramas (para el duelo).
(function (raiz) {
  const AJ = { W: 360, H: 560, DT: 1 / 60, G: 1300, SALTO: 640, FLOR: 1050, GUAU: 1150, VX: 520, ANCHO: 14, CARGA: 5, PX_METRO: 10, PUNTOS_MANGO: 10 };

  function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (r, a, b) => a + r() * (b - a);

  function crear({ semilla = 1 } = {}) {
    const st = { semilla, r: azar(semilla), x: AJ.W / 2, y: 40, vx: 0, vy: AJ.SALTO, cam: 0, alto: 40, ramas: [{ k: 'rama', x: AJ.W / 2, y: 20, w: 150 }], mangos: [], abejas: [], cima: 20, siguienteAbeja: 2600,
      recogidos: 0, carga: 0, aturdido: 0, t: 0, estado: 'jugando', ev: [] };
    genera(st);
    return st;
  }
  /** La cadena principal siempre se puede subir: cada rama queda a menos de un salto de la anterior. Lo demás es adorno o trampa. */
  function genera(st) {
    const r = st.r;
    while (st.cima < st.cam + AJ.H + 300) {
      const m = st.cima / AJ.PX_METRO, dif = Math.min(1, m / 1200);
      const hueco = entre(r, 55 + 40 * dif, 85 + 50 * dif), w = 82 - 28 * dif;
      st.cima += hueco;
      const rama = { k: 'rama', x: entre(r, w / 2 + 4, AJ.W - w / 2 - 4), y: st.cima, w };
      const q = r();
      if (q < .06) rama.k = 'flor';
      else if (m > 120 && q < .06 + .26 * dif + .06) { rama.k = 'liana'; rama.v = entre(r, 40, 60 + 80 * dif) * (r() < .5 ? -1 : 1); }
      else if (m > 200 && q > 1 - .3 * dif) rama.k = 'seca';
      st.ramas.push(rama);
      if (r() < .3) st.mangos.push({ x: rama.k === 'liana' ? entre(r, 30, AJ.W - 30) : rama.x, y: rama.y + 30 });
      if (m > 300 && r() < .22 * dif + .08) st.ramas.push({ k: 'podrida', x: entre(r, 40, AJ.W - 40), y: st.cima - hueco * entre(r, .35, .65), w: w * .8 });
      if (st.cima > st.siguienteAbeja) { st.abejas.push({ x: entre(r, 40, AJ.W - 40), y: st.cima - hueco / 2, v: entre(r, 50, 110) * (r() < .5 ? -1 : 1) }); st.siguienteAbeja += entre(r, 900, 1500) - 400 * dif; }
    }
  }
  const metros = st => Math.floor((st.alto - 40) / AJ.PX_METRO);
  const puntos = st => metros(st) + st.recogidos * AJ.PUNTOS_MANGO;

  /** Un paso fijo. `mandos`: meta (x a la que ir, o null), giro (-1, 0, 1: teclado) y guau. */
  function paso(st, mandos = {}) {
    const dt = AJ.DT; st.ev = [];
    if (st.estado !== 'jugando') return st;
    st.t += dt;
    if (mandos.guau && st.carga >= AJ.CARGA) { st.carga = 0; st.vy = AJ.GUAU; st.aturdido = 0; st.ev.push({ k: 'guau' }); }
    let quiere = 0;
    if (mandos.giro) quiere = mandos.giro * AJ.VX * .75;
    else if (mandos.meta != null) quiere = Math.max(-AJ.VX, Math.min(AJ.VX, (mandos.meta - st.x) * 14));
    st.vx += (quiere - st.vx) * Math.min(1, dt * 18);
    st.x = Math.max(AJ.ANCHO, Math.min(AJ.W - AJ.ANCHO, st.x + st.vx * dt));
    for (const p of st.ramas) if (p.k === 'liana') { p.x += p.v * dt; if (p.x < p.w / 2 || p.x > AJ.W - p.w / 2) { p.v = -p.v; p.x = Math.max(p.w / 2, Math.min(AJ.W - p.w / 2, p.x)); } }
    for (const a of st.abejas) { a.x += a.v * dt; if (a.x < 20 || a.x > AJ.W - 20) { a.v = -a.v; a.x = Math.max(20, Math.min(AJ.W - 20, a.x)); } }
    const antes = st.y; st.vy -= AJ.G * dt; st.y += st.vy * dt;
    if (st.vy <= 0 && st.aturdido <= 0) for (const p of st.ramas) {
      if (p.rota || antes < p.y || st.y > p.y || Math.abs(st.x - p.x) > p.w / 2 + AJ.ANCHO * .7) continue;
      if (p.k === 'podrida') { p.rota = st.t; st.ev.push({ k: 'cruje', x: p.x, y: p.y }); continue; }
      st.y = p.y; st.vy = p.k === 'flor' ? AJ.FLOR : AJ.SALTO; p.pisada = st.t;
      if (p.k === 'seca') p.rota = st.t;
      st.ev.push({ k: p.k === 'flor' ? 'flor' : 'salto', x: st.x, y: p.y });
      break;
    }
    if (st.aturdido > 0) st.aturdido -= dt;
    for (const m of st.mangos) if (!m.cogido && Math.abs(st.x - m.x) < 26 && Math.abs(st.y + 16 - m.y) < 30) {
      m.cogido = true; st.recogidos++; if (st.carga < AJ.CARGA) st.carga++;
      st.ev.push({ k: 'mango', x: m.x, y: m.y }); if (st.carga === AJ.CARGA) st.ev.push({ k: 'listo' });
    }
    for (const a of st.abejas) if (!a.picado && st.vy < AJ.GUAU * .5 && Math.abs(st.x - a.x) < 28 && Math.abs(st.y + 16 - a.y) < 24) {
      a.picado = true; st.vy = Math.min(st.vy, -80); st.aturdido = .25; st.carga = Math.max(0, st.carga - 2); st.ev.push({ k: 'abeja', x: a.x, y: a.y });
    }
    st.alto = Math.max(st.alto, st.y); st.cam = Math.max(st.cam, st.y - AJ.H * .48);
    st.ramas = st.ramas.filter(p => p.y > st.cam - 40 && !(p.rota && st.t - p.rota > .5));
    st.mangos = st.mangos.filter(m => !m.cogido && m.y > st.cam - 40);
    st.abejas = st.abejas.filter(a => a.y > st.cam - 40);
    genera(st);
    if (st.y < st.cam - 40) { st.estado = 'fin'; st.ev.push({ k: 'fin' }); }
    return st;
  }

  const api = { AJ, crear, paso, metros, puntos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.LemurMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
