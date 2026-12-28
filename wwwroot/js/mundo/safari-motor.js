// «Safari de Briska» (Briska por el mundo · Sudáfrica): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.SafariMotor) y en node (tools/mundo/safari-sim.js). El todoterreno avanza, los animales salen un rato y hay un
// carrete de 24 fotos: puntúa centrarlos, llenar bien el encuadre (hay dos objetivos) y pillarlos haciendo lo suyo. Cuenta la
// mejor foto de cada especie. De vez en cuando Briska asoma las orejas delante de la cámara. Con la misma semilla, el mismo paseo.
(function (raiz) {
  const AJ = { W: 360, H: 520, DT: 1 / 60, DURA: 80, CARRETE: 24, OBJETIVOS: [{ w: 190, h: 150 }, { w: 104, h: 82 }], BUENA: 50, EXTRA: 5 };
  // alto = altura en píxeles a tamaño 1; pose = lo que hace cuando merece la foto
  const ESPECIES = {
    cebra: { nombre: 'Cebra', alto: 70, veces: 3, dura: 7, anda: 1, pose: 'enseña los dientes' },
    jirafa: { nombre: 'Jirafa', alto: 130, veces: 2, dura: 8, anda: .7, pose: 'saca la lengua' },
    elefante: { nombre: 'Elefante', alto: 108, veces: 2, dura: 8, anda: .6, pose: 'se ducha con la trompa' },
    hipo: { nombre: 'Hipopótamo', alto: 62, veces: 2, dura: 6, anda: 0, pose: 'bosteza' },
    suricata: { nombre: 'Suricata', alto: 52, veces: 3, dura: 4.5, anda: 0, pose: 'saluda' },
    avestruz: { nombre: 'Avestruz', alto: 90, veces: 2, dura: 5.5, anda: 1.6, pose: 'mete la cabeza en la tierra' },
    leon: { nombre: 'León', alto: 72, veces: 2, dura: 5.5, anda: .4, pose: 'ruge' },
    leopardo: { nombre: 'Leopardo', alto: 58, veces: 1, dura: 3.6, anda: 1.3, pose: 'guiña un ojo' },
  };
  const LISTA = Object.keys(ESPECIES);
  function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const entre = (r, a, b) => a + r() * (b - a);

  function crear({ semilla = 1 } = {}) {
    const r = azar(semilla), turnos = [];
    for (const sp of LISTA) for (let i = 0; i < ESPECIES[sp].veces; i++) turnos.push({ sp, orden: sp === 'leopardo' ? entre(r, .55, .95) : (i + r()) / ESPECIES[sp].veces });
    turnos.sort((a, b) => a.orden - b.orden);
    const paso = (AJ.DURA - 8) / turnos.length;
    const vistas = turnos.map((v, id) => {
      const e = ESPECIES[v.sp], lejos = r(), s = 1.12 - .5 * lejos, dir = r() < .5 ? -1 : 1, recorre = e.anda * 90, x = entre(r, 70, AJ.W - 70);
      const t0 = 1.5 + id * paso + entre(r, -.6, .6), dura = e.dura * entre(r, .9, 1.15), p0 = entre(r, .25, .6) * dura;
      return { id, sp: v.sp, t0, dura, x0: x - dir * recorre / 2, x1: x + dir * recorre / 2, y: 385 - 165 * lejos, s, dir, p0: t0 + p0, p1: t0 + p0 + Math.max(.9, dura * .22) };
    });
    const colados = []; for (let t = entre(r, 12, 20); t < AJ.DURA - 6; t += entre(r, 16, 26)) colados.push({ t0: t, dura: 2.6, x: entre(r, 60, AJ.W - 60) });
    return { semilla, t: 0, carrete: AJ.CARRETE, vistas, colados, album: {}, extras: 0, hechas: 0, estado: 'jugando' };
  }
  /** Dónde está un animal en este momento: centro, altura y cuánto ha asomado (entra y sale en medio segundo). */
  function donde(v, t) {
    const q = (t - v.t0) / v.dura; if (q < 0 || q > 1) return null;
    const alto = ESPECIES[v.sp].alto * v.s, asoma = Math.max(0, Math.min(1, (t - v.t0) / .5, (v.t0 + v.dura - t) / .5));
    return { x: v.x0 + (v.x1 - v.x0) * q, y: v.y - alto / 2 + (1 - asoma) * alto * .7, alto, asoma, posa: t >= v.p0 && t <= v.p1 };
  }
  function briska(st) {
    const c = st.colados.find(c => st.t >= c.t0 && st.t <= c.t0 + c.dura); if (!c) return null;
    const sube = Math.max(0, Math.min(1, (st.t - c.t0) / .4, (c.t0 + c.dura - st.t) / .4));
    return { x: c.x, y: AJ.H - 80 * sube, r: 62 };
  }
  /** Dispara: centro del encuadre y objetivo (0 ancho, 1 cerca). Devuelve la foto, o null si no queda carrete. */
  function foto(st, x, y, objetivo = 0) {
    if (st.estado !== 'jugando' || st.carrete <= 0) return null;
    const o = AJ.OBJETIVOS[objetivo] || AJ.OBJETIVOS[0];
    st.carrete--; st.hechas++;
    const res = { x, y, objetivo, t: st.t, nota: 0, sp: null, posa: false, orejas: false, nueva: false, mejor: false, ratio: 0, dx: 0, dy: 0 };
    for (const v of st.vistas) {
      const a = donde(v, st.t); if (!a || a.asoma < .5) continue;
      const dx = (a.x - x) / (o.w / 2), dy = (a.y - y) / (o.h / 2);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) continue;
      const ratio = a.alto / o.h;
      const centrado = 40 * Math.max(0, 1 - Math.max(0, Math.hypot(dx, dy) - .12));
      const lleno = 30 * Math.max(0, 1 - Math.max(0, Math.abs(ratio - .7) - .1) / .5);
      const nota = Math.round((centrado + lleno + (a.posa ? 30 : 0)) * (.6 + .4 * a.asoma));
      if (nota > res.nota) Object.assign(res, { nota, sp: v.sp, posa: a.posa, ratio, dx: (a.x - x) / o.w, dy: (a.y - y) / o.h, dir: v.dir });
    }
    const b = briska(st);
    if (b && Math.abs(b.x - x) < o.w / 2 + b.r * .5 && y + o.h / 2 > b.y - b.r * .4) { res.orejas = true; res.nota = Math.round(res.nota / 2); }
    if (res.sp && res.nota > 0) {
      const antes = st.album[res.sp];
      res.nueva = !antes;
      if (!antes || res.nota > antes.nota) { if (antes && antes.nota >= AJ.BUENA) st.extras++; st.album[res.sp] = res; res.mejor = true; }
      else if (res.nota >= AJ.BUENA) st.extras++;
    }
    return res;
  }
  function paso(st) {
    if (st.estado !== 'jugando') return st;
    st.t += AJ.DT;
    if (st.t >= AJ.DURA || (st.carrete <= 0)) st.estado = 'fin';
    return st;
  }
  const especies = st => Object.keys(st.album).length;
  const puntos = st => Object.values(st.album).reduce((s, f) => s + f.nota, 0) + st.extras * AJ.EXTRA;

  const api = { AJ, ESPECIES, LISTA, crear, donde, briska, foto, paso, especies, puntos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.SafariMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
