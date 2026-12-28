// «El awalé de Briska» (Briska por el mundo · Senegal): las reglas del awalé (juego tradicional de siembra y captura) y la
// cabeza de Briska, sin dibujo ni DOM. Vale en el navegador (window.AwaleMotor) y en node (tools/mundo/awale-sim.js).
// Hoyos 0-5 los tuyos, 6-11 los de Briska; se siembra hacia arriba (0→1…→11→0).
(function (raiz) {
  const AJ = { HOYOS: 12, SEMILLAS: 4, META: 25, SIN_CAPTURA: 80 };
  const NIVELES = [
    { id: 1, nombre: 'Briska cachorra', prof: 1, despiste: .45 },
    { id: 2, nombre: 'Briska espabilada', prof: 3, despiste: .12 },
    { id: 3, nombre: 'Briska sabia', prof: 7, despiste: 0 },
  ];
  const mio = (j, h) => (h < 6) === (j === 0);
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function crear(op = {}) {
    return { rng: (op.semilla ?? 1) | 0, nivel: op.nivel || 1, h: Array(12).fill(AJ.SEMILLAS), granero: [0, 0], turno: op.empieza || 0, seco: 0, jugadas: 0, estado: 'juego', ganador: null, pasos: null };
  }
  const copia = st => ({ ...st, h: st.h.slice(), granero: st.granero.slice() });

  /** Siembra desde el hoyo `o`: devuelve el tablero resultante, los hoyos sembrados en orden y los capturados. */
  function siembra(h, o, j) {
    const n = h.slice(), ruta = []; let s = n[o], p = o; n[o] = 0;
    while (s) { p = (p + 1) % 12; if (p === o) continue; n[p]++; ruta.push(p); s--; }
    const capturas = [];
    for (let q = p; !mio(j, q) && (n[q] === 2 || n[q] === 3); q = (q + 11) % 12) capturas.push(q);
    let gana = capturas.reduce((t, q) => t + n[q], 0);
    // no se puede dejar al otro sin ninguna semilla: en ese caso no se captura nada
    if (gana && n.every((v, i) => mio(j, i) || capturas.includes(i) || !v)) { capturas.length = 0; gana = 0; }
    const antes = n.slice(); for (const q of capturas) n[q] = 0;
    return { n, ruta, capturas, gana, antes };
  }
  /** Las jugadas legales. Si el otro no tiene semillas, hay que darle de comer si se puede. */
  function legales(st) {
    if (st.estado !== 'juego') return [];
    const j = st.turno, base = j ? 6 : 0, propios = [];
    for (let i = base; i < base + 6; i++) if (st.h[i]) propios.push(i);
    const rivalVacio = st.h.every((v, i) => mio(j, i) || !v);
    if (!rivalVacio) return propios;
    return propios.filter(i => siembra(st.h, i, j).n.some((v, q) => !mio(j, q) && v));
  }
  function acaba(st) {
    st.estado = 'fin';
    const [a, b] = st.granero; st.ganador = a > b ? 0 : b > a ? 1 : -1;
  }
  /** Juega el hoyo `o`. Devuelve false si no vale. `st.pasos` queda con la ruta y las capturas para pintarlo. */
  function juega(st, o) {
    if (!legales(st).includes(o)) return false;
    const j = st.turno, r = siembra(st.h, o, j);
    st.pasos = { o, j, ruta: r.ruta, capturas: r.capturas, gana: r.gana, antes: r.antes };
    st.h = r.n; st.granero[j] += r.gana; st.jugadas++; st.seco = r.gana ? 0 : st.seco + 1; st.turno = 1 - j;
    if (st.granero[j] >= AJ.META || (st.granero[0] === 24 && st.granero[1] === 24)) acaba(st);
    else if (st.seco >= AJ.SIN_CAPTURA || !legales(st).length) {   // nadie puede o esto no avanza: cada uno recoge lo suyo
      for (let i = 0; i < 12; i++) { st.granero[i < 6 ? 0 : 1] += st.h[i]; st.h[i] = 0; }
      acaba(st);
    }
    return true;
  }

  // ---------- la cabeza de Briska ----------
  function valora(st, j) {
    if (st.estado === 'fin') return st.ganador === j ? 1000 + st.granero[j] : st.ganador === -1 ? 0 : -1000 - st.granero[1 - j];
    let v = (st.granero[j] - st.granero[1 - j]) * 4;
    for (let i = 0; i < 12; i++) { const s = st.h[i], q = mio(j, i) ? -1 : 1; if (s === 1 || s === 2) v += q * 1.2; else if (s === 0) v += q * .4; else if (s >= 12) v -= q * 1.5; }
    return v;
  }
  function busca(st, prof, alfa, beta, j) {
    if (!prof || st.estado === 'fin') return valora(st, j);
    const max = st.turno === j; let mejor = max ? -1e9 : 1e9;
    for (const o of legales(st)) {
      const s = copia(st); juega(s, o);
      const v = busca(s, prof - 1, alfa, beta, j);
      if (max) { mejor = Math.max(mejor, v); alfa = Math.max(alfa, v); } else { mejor = Math.min(mejor, v); beta = Math.min(beta, v); }
      if (alfa >= beta) break;
    }
    return mejor;
  }
  /** La jugada que elige Briska (o quien tenga el turno) con el nivel dado; `prof` y `despiste` lo fuerzan. */
  function piensa(st, op = NIVELES[st.nivel - 1]) {
    const l = legales(st); if (!l.length) return null;
    if (azar(st) < op.despiste) return l[Math.floor(azar(st) * l.length)];
    let mejores = [], top = -1e9;
    for (const o of l) {
      const s = copia(st); juega(s, o);
      const v = busca(s, op.prof - 1, -1e9, 1e9, st.turno);
      if (v > top + 1e-9) { top = v; mejores = [o]; } else if (v > top - 1e-9) mejores.push(o);
    }
    return mejores[Math.floor(azar(st) * mejores.length)];
  }
  /** Puntos de la partida para el jugador: por semilla comida y por ganar, más cuanto más lista sea Briska. */
  const puntos = st => st.estado !== 'fin' ? 0 : st.nivel * (st.granero[0] * 10 + (st.ganador === 0 ? 500 + (st.granero[0] - st.granero[1]) * 10 : 0));

  const api = { AJ, NIVELES, crear, juega, legales, piensa, siembra, puntos, copia, mio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.AwaleMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
