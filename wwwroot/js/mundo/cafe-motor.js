// Reglas de «La ceremonia del café» (parada Etiopía), sin pantalla: las usan cafe.js y la comprobación (tools/mundo/cafe-sim.js).
// Se tuesta (y se retira a tiempo), se muele a golpes y se pone la jebena al fuego. Del mismo molido salen tres cafés: abol,
// tona (kale'i) y bereka; a quien se queda a los tres le toca la bendición. Palomitas para picar, y Briska que las ronda.
(function (raiz) {
  const R = { tueste: 3.2, pasado: 6.6, golpes: 5, hierve: [4.5, 3, 3], rebosa: 5.5, tazas: 3, estalla: 3.2, quema: 7, raciones: 3, bebe: 3.5, acecha: 2.6, sitios: 4 };
  const RONDAS = ['abol', 'tona', 'bereka'], ANIMALES = ['gelada', 'walia', 'lobo', 'cachorro'];

  function azar(s) { let z = (s % 2147483646) + 1; return () => (z = (z * 48271) % 2147483647) / 2147483647; }

  /** dia: { invitados, rondas, cada, paciencia, palomitas, briska, meta, nombre } */
  function crear(dia, semilla) {
    const r = azar(semilla * 7919 + 13), cola = [];
    for (let i = 0; i < dia.invitados; i++) {
      // en los días de tres rondas, algunos vienen con prisa y se quedan a menos
      const rondas = dia.rondas === 3 && r() < .35 ? 2 : dia.rondas;
      cola.push({ llega: 1 + i * dia.cada + (i ? r() * 2 : 0), rondas, pica: dia.palomitas && r() < .55, quien: ANIMALES[Math.floor(r() * ANIMALES.length)] });
    }
    return {
      dia, t: 0, cola, sig: 0, sitios: Array(R.sitios).fill(null), puntos: 0, servidos: 0, marchados: 0, fin: false, ev: [], r,
      sarten: { e: 'vacia', t: 0 }, mortero: { e: 'vacio', n: 0 }, jebena: { e: 'vacia', t: 0, ronda: 0, tazas: 0 }, palomitas: { e: 'vacia', t: 0, n: 0 },
      briska: { e: 'fuera', t: 0, proxima: dia.briska ? 12 + r() * 6 : 1e9 }, enseñando: false,
    };
  }
  const ev = (st, k, extra) => st.ev.push({ k, ...extra });

  function paso(st, dt) {
    if (st.fin) return;
    st.t += dt;
    const S = st.sarten, J = st.jebena, P = st.palomitas, B = st.briska;
    if (S.e === 'fuego') { S.t += dt; if (S.t >= R.pasado && !st.enseñando) { S.e = 'quemado'; ev(st, 'quemado', { en: 'sarten' }); } }
    if (J.e === 'fuego') { J.t += dt; if (J.t >= R.hierve[J.ronda]) { J.e = 'lista'; J.t = 0; J.tazas = R.tazas; ev(st, 'lista', { en: 'jebena' }); } }
    else if (J.e === 'lista' && !st.enseñando) { J.t += dt; if (J.t >= R.rebosa) { J.t -= 2.5; J.tazas--; ev(st, 'rebosa', { en: 'jebena' }); if (J.tazas <= 0) gasta(J); } }
    if (P.e === 'fuego') { P.t += dt; if (P.t >= R.estalla) { P.e = 'lista'; P.t = 0; P.n = R.raciones; ev(st, 'estalla', { en: 'palomitas' }); } }
    // Briska ronda el cuenco: si nadie la espanta, se lo come
    if (B.e === 'fuera') { if (st.t >= B.proxima && P.e === 'lista') { B.e = 'acecha'; B.t = 0; ev(st, 'acecha', { en: 'briska' }); } }
    else { B.t += dt; if (P.e !== 'lista') { B.e = 'fuera'; B.proxima = st.t + 8; } else if (B.t >= R.acecha) { P.e = 'vacia'; P.n = 0; B.e = 'fuera'; B.proxima = st.t + 14 + st.r() * 8; ev(st, 'zampa', { en: 'briska' }); } }
    // invitados
    while (st.sig < st.cola.length && st.cola[st.sig].llega <= st.t) {
      const libre = st.sitios.indexOf(null); if (libre < 0) break;
      const c = st.cola[st.sig++];
      st.sitios[libre] = { ...c, e: c.pica ? 'palomitas' : 'cafe', ronda: 0, pac: st.dia.paciencia, max: st.dia.paciencia, t: 0 };
      ev(st, 'llega', { en: 'g' + libre });
    }
    st.sitios.forEach((g, i) => {
      if (!g) return;
      if (g.e === 'bebe') {
        g.t += dt;
        if (g.t >= R.bebe) {
          if (g.ronda >= g.rondas) { if (g.rondas === 3) { st.puntos += 40; ev(st, 'bereka', { en: 'g' + i, v: 40 }); } st.servidos++; st.sitios[i] = null; ev(st, 'adios', { en: 'g' + i }); }
          else { g.e = 'cafe'; g.pac = g.max; }
        }
      } else if (!st.enseñando) { g.pac -= dt; if (g.pac <= 0) { st.sitios[i] = null; st.marchados++; ev(st, 'marcha', { en: 'g' + i }); } }
    });
    if (st.sig >= st.cola.length && st.sitios.every(g => !g)) { st.fin = true; ev(st, 'fin', {}); }
  }
  function gasta(J) { J.tazas = 0; J.t = 0; if (++J.ronda >= RONDAS.length) { J.ronda = 0; J.e = 'vacia'; } else J.e = 'posos'; }

  /** Un toque en un puesto o un invitado. Devuelve por qué no se puede, o null si se ha hecho. */
  function toca(st, id) {
    if (st.fin) return 'Ya está';
    const S = st.sarten, M = st.mortero, J = st.jebena, P = st.palomitas, B = st.briska;
    if (id === 'sarten') {
      if (S.e === 'vacia') { if (M.e !== 'vacio') return 'El mortero está ocupado'; S.e = 'fuego'; S.t = 0; ev(st, 'tuesta', { en: id }); return null; }
      if (S.e === 'quemado') { S.e = 'vacia'; ev(st, 'tira', { en: id }); return null; }
      if (S.t < R.tueste) return 'Aún está verde';
      if (M.e !== 'vacio') return 'El mortero está ocupado';
      S.e = 'vacia'; M.e = 'grano'; M.n = 0; ev(st, 'tostado', { en: id }); return null;
    }
    if (id === 'mortero') {
      if (M.e === 'vacio') return 'Antes hay que tostar';
      if (M.e === 'grano') { ev(st, 'golpe', { en: id }); if (++M.n >= R.golpes) { M.e = 'molido'; ev(st, 'molido', { en: id }); } return null; }
      if (J.e !== 'vacia') return 'La jebena aún tiene posos';
      M.e = 'vacio'; J.e = 'fuego'; J.t = 0; J.ronda = 0; ev(st, 'jebena', { en: 'jebena' }); return null;
    }
    if (id === 'jebena') {
      if (J.e === 'vacia') { if (M.e !== 'molido') return 'Falta café molido'; return toca(st, 'mortero'); }
      if (J.e === 'posos') { J.e = 'fuego'; J.t = 0; ev(st, 'agua', { en: id }); return null; }
      return J.e === 'fuego' ? 'Todavía no hierve' : 'Toca a quien lo espera';
    }
    if (id === 'palomitas') {
      if (P.e === 'vacia') { P.e = 'fuego'; P.t = 0; ev(st, 'pone', { en: id }); return null; }
      return P.e === 'fuego' ? 'Están saltando' : 'Toca a quien las quiere';
    }
    if (id === 'briska') { if (B.e !== 'acecha') return 'Está disimulando'; B.e = 'fuera'; B.proxima = st.t + 12 + st.r() * 8; st.puntos += 5; ev(st, 'fus', { en: id, v: 5 }); return null; }
    const i = +id.slice(1), g = st.sitios[i];
    if (!g) return 'No hay nadie';
    if (g.e === 'bebe') return 'Está bebiendo';
    const gana = base => base + Math.round(10 * g.pac / g.max);
    if (g.e === 'palomitas') {
      if (P.e !== 'lista') return 'Faltan palomitas';
      const v = gana(10); st.puntos += v; if (--P.n <= 0) P.e = 'vacia'; g.e = 'cafe'; g.pac = g.max; ev(st, 'sirve', { en: id, v }); return null;
    }
    if (J.e !== 'lista') return 'No hay café hecho';
    const v = gana(20); st.puntos += v; const cual = RONDAS[J.ronda]; if (--J.tazas <= 0) gasta(J); else J.t = 0;
    g.ronda++; g.e = 'bebe'; g.t = 0; ev(st, 'sirve', { en: id, v, cual }); return null;
  }
  /** Lo más que se puede sacar de un día (para que el servidor descarte disparates). */
  const tope = d => d.invitados * (d.rondas * 30 + (d.rondas === 3 ? 40 : 0) + (d.palomitas ? 20 : 0)) + (d.briska ? 100 : 0);

  const M = { R, RONDAS, ANIMALES, crear, paso, toca, tope };
  if (typeof module !== 'undefined') module.exports = M; else raiz.CafeMotor = M;
})(this);
