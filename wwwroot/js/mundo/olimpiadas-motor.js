// «Las Olimpiadas de Briska» (Briska por el mundo · Grecia): las reglas, sin dibujo ni DOM. Vale en el navegador
// (window.OlimpiadasMotor) y en node (tools/mundo/olimpiadas-sim.js). Tres pruebas: la carrera (patas alternas y a compás:
// machacar no sirve), el salto de longitud (correr, mantener para elegir el ángulo y soltar) y el disco (girar para coger
// fuerza y soltar cuando la flecha mira al campo). Rivales y viento salen de la semilla (para el duelo).
(function (raiz) {
  const AJ = {
    DT: 1 / 60,
    RITMO: .22, IMPULSO: 1.75, ROCE: .9, TROPIEZO: .55,
    CARRERA: 60, PASILLO: 24, SUBE_ANGULO: 95,          // grados por segundo al mantener
    GIRO0: 2.6, GIRO1: 8.5, CARGA: 3.2, SECTOR: 40,     // disco: rad/s al empezar y a tope; segundos hasta el tope; grados de campo a cada lado
    INTENTOS: { carrera: 1, salto: 2, disco: 2 },
  };
  const PRUEBAS = ['carrera', 'salto', 'disco'];
  const RIVALES = [['cabra', 'La cabra Calíope'], ['gata', 'La gata Atenea'], ['tortuga', 'La tortuga Zenón']];
  function azar(st) {
    let t = (st.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const entre = (st, a, b) => a + azar(st) * (b - a);
  /** Cuánto vale un toque: 1 si llega justo a compás. Atrasarse resta poco a poco; adelantarse, mucho: correr más deprisa
   *  que el compás nunca compensa (machacar no sirve). */
  const compas = dt => {
    const d = (dt - AJ.RITMO) / AJ.RITMO;
    return d >= 0 ? Math.max(0, 1 - d * d) : Math.max(0, dt / AJ.RITMO * (1 - (d * 2) ** 2));
  };

  const puntosDe = { carrera: t => Math.max(0, Math.round((14.5 - t) * 140)), salto: m => Math.round(m * 135), disco: m => Math.round(m * 20) };
  /** ¿`a` es mejor marca que `b`? (en la carrera, menos es más) */
  const gana = (p, a, b) => p === 'carrera' ? a < b : a > b;

  function crear(op = {}) {
    const st = { t: 0, rng: (op.semilla ?? 1) | 0, prueba: 0, puntos: 0, marcas: {}, medallas: {}, estado: 'listo', ev: [] };
    st.rivales = {
      carrera: [entre(st, 8.5, 9.2), entre(st, 9.8, 10.8), entre(st, 12, 14)],
      salto: [entre(st, 6.4, 7.4), entre(st, 4.6, 5.8), entre(st, 1.8, 3)],
      disco: [entre(st, 42, 46), entre(st, 33, 40), entre(st, 14, 24)],
    };
    prepara(st);
    return st;
  }
  const nombre = st => PRUEBAS[st.prueba];
  function prepara(st) { st.intento = 0; st.mejor = null; st.intentos = []; nuevoIntento(st); }
  function nuevoIntento(st) { Object.assign(st, { estado: 'listo', reloj: 0, x: 0, v: 0, pata: null, ultimo: -9, angulo: 0, manteniendo: false, vuelo: null, giro: 0, fase: -Math.PI, carga: 0, marca: null, nulo: false }); }

  function apunta(st, marca) {
    const p = nombre(st);
    st.marca = marca; st.nulo = marca == null; st.intentos.push(marca);
    if (marca != null && (st.mejor == null || gana(p, marca, st.mejor))) st.mejor = marca;
    st.intento++;
    st.ev.push({ k: marca == null ? 'nulo' : 'marca', marca });
    if (st.intento < AJ.INTENTOS[p]) { st.estado = 'visto'; return; }
    const m = st.mejor, puesto = m == null ? 4 : 1 + st.rivales[p].filter(r => gana(p, r, m)).length;
    st.marcas[p] = m; st.medallas[p] = puesto <= 3 ? puesto : 0;
    st.puntos += m == null ? 0 : puntosDe[p](m);
    st.estado = 'hecha';
  }
  /** Tras mirar la marca: otro intento, la siguiente prueba o el final. */
  function sigue(st) {
    st.ev = [];
    if (st.estado === 'visto') nuevoIntento(st);
    else if (st.estado === 'hecha') { if (++st.prueba >= PRUEBAS.length) { st.prueba = PRUEBAS.length - 1; st.estado = 'fin'; } else prepara(st); }
    return st;
  }

  function zancada(st, pata) {
    const dt = st.reloj - st.ultimo;
    if (st.pata === pata) { st.v *= AJ.TROPIEZO; st.ev.push({ k: 'tropiezo' }); }
    else { const q = st.pata == null ? .6 : compas(dt); st.v += AJ.IMPULSO * (.06 + .94 * q); st.ev.push({ k: 'paso', q }); }
    st.pata = pata; st.ultimo = st.reloj;
  }

  /** Un tic. `m`: { pata: 'i'|'d' (el toque de este tic), mantiene: bool (el botón de acción está apretado), suelta: bool }. */
  function paso(st, m = {}) {
    st.ev = [];
    const p = nombre(st), dt = AJ.DT;
    if (st.estado === 'visto' || st.estado === 'hecha' || st.estado === 'fin') return st;
    st.t += dt;
    if (st.estado === 'listo') {   // nada corre hasta el primer toque
      if (p === 'disco' ? m.mantiene : m.pata) { st.estado = 'va'; st.ev.push({ k: 'ya' }); } else return st;
    }
    st.reloj += dt;
    if (p === 'disco') {
      st.carga = Math.min(1, st.carga + dt / AJ.CARGA);
      st.giro = AJ.GIRO0 + (AJ.GIRO1 - AJ.GIRO0) * st.carga;
      st.fase = ((st.fase + st.giro * dt + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      if (m.suelta) {
        const err = Math.abs(st.fase) * 180 / Math.PI;
        apunta(st, err > AJ.SECTOR ? null : +((17 + 31 * Math.sqrt(st.carga)) * Math.cos(err * 1.8 * Math.PI / 180)).toFixed(2));
      } else if (st.reloj > 9) apunta(st, null);   // se ha mareado
      return st;
    }
    if (st.vuelo) {
      const v = st.vuelo; v.t += dt;
      if (v.t >= v.dura) apunta(st, v.marca > 0 ? +v.marca.toFixed(2) : 0);
      return st;
    }
    if (m.pata) zancada(st, m.pata);
    st.v -= st.v * AJ.ROCE * dt;
    st.x += st.v * dt;
    if (p === 'carrera') {
      if (st.x >= AJ.CARRERA) apunta(st, +st.reloj.toFixed(2));
      else if (st.reloj > 40) apunta(st, null);
      return st;
    }
    // salto
    if (st.x > AJ.PASILLO) { st.ev.push({ k: 'pisa' }); apunta(st, null); return st; }
    if (m.mantiene) { if (!st.manteniendo) st.ev.push({ k: 'carga' }); st.manteniendo = true; st.angulo = Math.min(85, st.angulo + AJ.SUBE_ANGULO * dt); }
    if (st.manteniendo && (m.suelta || !m.mantiene)) {
      const a = st.angulo * Math.PI / 180, alcance = st.v * st.v * Math.sin(2 * a) / 9.8 + st.v * .08;
      st.vuelo = { t: 0, dura: Math.max(.35, 2 * st.v * Math.sin(a) / 9.8), x0: st.x, alcance, alto: (st.v * Math.sin(a)) ** 2 / 19.6, marca: alcance - (AJ.PASILLO - st.x) };
      st.ev.push({ k: 'salta' });
    }
    if (st.reloj > 40) apunta(st, null);
    return st;
  }

  const api = { AJ, PRUEBAS, RIVALES, crear, paso, sigue, nombre, compas, puntosDe, gana };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.OlimpiadasMotor = api;
})(typeof window !== 'undefined' ? window : globalThis);
