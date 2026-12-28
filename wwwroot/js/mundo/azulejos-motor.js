// «Los azulejos de Briska» (Briska por el mundo · Marruecos): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.AzulejosMotor) y en node (tools/mundo/azulejos-sim.js). Quitar parejas iguales de azulejos libres (nada encima y
// un costado al aire). El reparto se hace deshaciendo una partida, así siempre tiene solución. De la casa: una gata duerme
// encima de un azulejo libre y lo tapa; cambia de sitio cada pocas parejas, y se la puede espantar (cuesta puntos).
(function (raiz) {
  const AJ = { PAREJA: 50, RACHA_S: 5, RACHA_MAX: 4, TABLERO: 500, PRISA: 4, PRISA_S: 240, PISTA: 60, BARAJA: 200, ESPANTA: 50, BARAJAS: 1, GATA_CADA: 4 };
  const DIBUJOS = 16;

  // Posiciones en medias fichas: una ficha ocupa 2×2. `fila(z, y, x0, n)`: n fichas seguidas desde x0.
  const fila = (z, y, x0, n) => Array.from({ length: n }, (_, i) => ({ x: x0 + i * 2, y, z }));
  const bloque = (z, x0, y0, n, filas) => Array.from({ length: filas }, (_, j) => fila(z, y0 + j * 2, x0, n)).flat();
  const TABLEROS = [
    { nombre: 'La alfombra', fichas: [...bloque(0, 0, 0, 6, 5), ...bloque(1, 3, 3, 3, 2)] },
    { nombre: 'La puerta del zoco', fichas: [
      ...fila(0, 0, 4, 4), ...fila(0, 2, 2, 6), ...fila(0, 4, 0, 8),
      ...[6, 8, 10, 12].flatMap(y => [...fila(0, y, 0, 3), ...fila(0, y, 10, 3)]),
      ...fila(1, 1, 4, 4), ...fila(1, 3, 2, 6), ...[7, 9, 11].flatMap(y => [...fila(1, y, 1, 2), ...fila(1, y, 11, 2)]),
      ...fila(2, 2, 6, 2)] },
    { nombre: 'La fuente del patio', fichas: [
      ...fila(0, 0, 0, 2), ...fila(0, 0, 12, 2), ...bloque(0, 2, 2, 6, 6), ...fila(0, 14, 0, 2), ...fila(0, 14, 12, 2),
      ...fila(0, 6, 0, 1), ...fila(0, 8, 0, 1), ...fila(0, 6, 14, 1), ...fila(0, 8, 14, 1),
      ...bloque(1, 4, 4, 4, 4), ...bloque(2, 5, 5, 3, 3), ...fila(3, 7, 7, 1)] },
  ];
  // un tablero con número impar pierde su última ficha
  for (const t of TABLEROS) if (t.fichas.length % 2) t.fichas.pop();

  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const uno = (st, l) => l[Math.floor(azar(st) * l.length)];
  const mezcla = (st, l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar(st) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  const pisa = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
  /** Libre según la forma: nada encima y por lo menos un costado sin vecino. No cuenta la gata. */
  function suelta(vivas, f) {
    let izq = false, der = false;
    for (const o of vivas) {
      if (o === f) continue;
      if (o.z === f.z + 1 && pisa(o, f)) return false;
      if (o.z === f.z && Math.abs(o.y - f.y) < 2) { if (o.x === f.x - 2) izq = true; if (o.x === f.x + 2) der = true; }
    }
    return !(izq && der);
  }
  const vivas = st => st.fichas.filter(f => !f.fuera);
  const libre = (st, f) => !f.fuera && st.gata !== f.i && suelta(vivas(st), f);
  /** Las parejas que se pueden quitar ahora. */
  function jugadas(st, sinGata) {
    const v = vivas(st), l = v.filter(f => suelta(v, f) && (sinGata || st.gata !== f.i)), r = [];
    for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (l[a].d === l[b].d) r.push([l[a].i, l[b].i]);
    return r;
  }

  /** Reparte dibujos en las posiciones `huecos` deshaciendo una partida posible. `bolsa`: dibujos por parejas a colocar. */
  function reparte(st, huecos, bolsa) {
    for (let intento = 0; intento < 200; intento++) {
      let resto = huecos.slice(); const orden = [];
      while (resto.length) {
        const l = resto.filter(f => suelta(resto, f));
        if (l.length < 2) break;
        const a = uno(st, l), b = uno(st, l.filter(f => f !== a));
        orden.push([a, b]); resto = resto.filter(f => f !== a && f !== b);
      }
      if (resto.length) continue;
      const caras = mezcla(st, bolsa.slice());
      orden.forEach(([a, b], k) => { a.d = b.d = caras[k]; });
      st.solucion = orden.map(([a, b]) => [a.i, b.i]);
      return true;
    }
    return false;
  }

  function monta(st, n) {
    const forma = TABLEROS[n];
    st.tablero = n; st.fichas = forma.fichas.map((p, i) => ({ ...p, i, d: -1, fuera: false }));
    const parejas = st.fichas.length / 2, caras = mezcla(st, Array.from({ length: DIBUJOS }, (_, i) => i));
    const bolsa = Array.from({ length: parejas }, (_, k) => caras[k % Math.min(DIBUJOS, 8 + n * 4)]);
    reparte(st, st.fichas, bolsa);
    st.marcada = null; st.gata = null; st.sinGata = 0; st.estado = 'juego'; st.reloj = 0; st.ultima = -99; st.racha = 0;
  }
  function crear(op = {}) {
    const st = { rng: (op.semilla ?? 1) | 0, t: 0, puntos: 0, parejas: 0, barajas: AJ.BARAJAS, superados: 0, ev: [] };
    monta(st, op.tablero || 0);
    return st;
  }
  function paso(st, dt) { if (st.estado === 'juego') { st.t += dt; st.reloj += dt; } }

  /** La gata busca otro azulejo libre donde dormir, sin dejar la mesa sin jugadas. */
  function mueveGata(st) {
    const antes = st.gata, v = vivas(st);
    st.sinGata = 0; st.gata = null;
    if (v.length <= 8) return;
    for (const f of mezcla(st, v.filter(f => f.i !== antes && suelta(v, f)))) {
      st.gata = f.i;
      if (jugadas(st).length) { st.ev.push({ k: 'gata', i: f.i }); return; }
    }
    st.gata = null;
  }

  function mira(st) {
    if (!vivas(st).length) {
      const prisa = Math.max(0, Math.round((AJ.PRISA_S - st.reloj) * AJ.PRISA));
      st.puntos += AJ.TABLERO + prisa; st.superados++; st.gata = null;
      st.estado = st.tablero + 1 >= TABLEROS.length ? 'ganada' : 'tablero';
      st.ev.push({ k: st.estado, prisa });
      return;
    }
    if (jugadas(st).length) return;
    if (jugadas(st, true).length) { st.gata = null; st.ev.push({ k: 'bosteza' }); return; }
    st.estado = st.barajas > 0 ? 'atascado' : 'perdida';
    st.ev.push({ k: st.estado });
  }

  /** Tocar el azulejo `i`. Devuelve qué ha pasado. */
  function toca(st, i) {
    st.ev = [];
    const f = st.fichas[i];
    if (st.estado !== 'juego' || !f || f.fuera) return 'nada';
    if (st.gata === i) { st.puntos = Math.max(0, st.puntos - AJ.ESPANTA); st.marcada = null; mueveGata(st); st.ev.push({ k: 'miau' }); return 'gata'; }
    if (!libre(st, f)) { st.ev.push({ k: 'preso', i }); return 'preso'; }
    if (st.marcada === i) { st.marcada = null; return 'suelta'; }
    const m = st.marcada != null ? st.fichas[st.marcada] : null;
    if (!m || m.d !== f.d || !libre(st, m)) { st.marcada = i; st.ev.push({ k: 'marca', i }); return 'marca'; }
    st.racha = st.t - st.ultima <= AJ.RACHA_S ? Math.min(AJ.RACHA_MAX, st.racha + 1) : 1; st.ultima = st.t;
    const gana = AJ.PAREJA * st.racha;
    f.fuera = m.fuera = true; st.marcada = null; st.parejas++; st.puntos += gana;
    st.ev.push({ k: 'pareja', a: m.i, b: i, gana, racha: st.racha });
    if (st.gata == null ? st.parejas >= 2 : ++st.sinGata >= AJ.GATA_CADA) mueveGata(st);
    mira(st);
    return 'pareja';
  }
  function pista(st) {
    st.ev = [];
    const j = st.estado === 'juego' && jugadas(st)[0];
    if (j) st.puntos = Math.max(0, st.puntos - AJ.PISTA);
    return j || null;
  }
  /** Recoge los que quedan y los vuelve a repartir (con solución). La gata se va. */
  function baraja(st) {
    st.ev = [];
    if ((st.estado !== 'juego' && st.estado !== 'atascado') || st.barajas <= 0) return false;
    const v = vivas(st), cuenta = {};
    for (const f of v) cuenta[f.d] = (cuenta[f.d] || 0) + 1;
    const bolsa = Object.entries(cuenta).flatMap(([d, n]) => Array(n / 2).fill(+d));
    const antes = v.map(f => f.d);
    if (!reparte(st, v, bolsa)) { v.forEach((f, k) => f.d = antes[k]); st.estado = 'perdida'; st.ev.push({ k: 'perdida' }); return false; }
    st.barajas--; st.puntos = Math.max(0, st.puntos - AJ.BARAJA); st.marcada = null; st.gata = null; st.estado = 'juego';
    st.ev.push({ k: 'baraja' });
    return true;
  }
  function sigue(st) { st.ev = []; if (st.estado === 'tablero') { monta(st, st.tablero + 1); st.barajas = AJ.BARAJAS; } return st; }

  const api = { AJ, DIBUJOS, TABLEROS, crear, paso, toca, pista, baraja, sigue, libre, jugadas, vivas, suelta };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.AzulejosMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
