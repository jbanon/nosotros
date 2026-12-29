// Motor puro de «Briska y el calcetín perdido» (sin pantalla): lo usan js/calcetin.js y el comprobador tools/calcetin/comprueba.js.
// Partida: { esc: escenario, f: [hechos], b: [objetos en la bolsa], c: [calcetines del cajón], p: pistas pedidas }.
// Condiciones («si»): lista en la que se cumple todo. "x" hecho · "!x" no hecho · "obj:x" en la bolsa · "!obj:x" · "a|b" cualquiera.
// En «di», una línea «*» marca cuándo se redibuja la escena con lo que cambia la regla (sin ella, antes de hablar).
// Regla: { si, di: [frases], rot: [[frases], …], pon: [hechos], da: objeto, quita: objeto (o lista), ve: escenario (y «luego»: frases al llegar), juego: panel, papel: nota, elige: [reglas con «t»], fin }.
(function (raiz) {
  const una = (e, c) => c.split('|').some(x => { const no = x[0] === '!', y = no ? x.slice(1) : x; return (y.startsWith('obj:') ? e.b.includes(y.slice(4)) : e.f.includes(y)) !== no; });
  const cumple = (e, si) => !si || si.every(c => una(e, c));
  const regla = (e, lista) => (lista || []).find(r => cumple(e, r.si)) || null;
  const nueva = cap => ({ esc: cap.inicio, f: [], b: [], c: [], p: 0 });
  /** La partida después de una regla. No toca la que recibe. */
  function aplica(e, r) {
    const s = { ...e, f: [...e.f], b: [...e.b], c: [...e.c] };
    for (const x of r.pon || []) if (!s.f.includes(x)) s.f.push(x);
    if (r.quita) { const q = [].concat(r.quita); s.b = s.b.filter(x => !q.includes(x)); }
    if (r.da && !s.b.includes(r.da)) s.b.push(r.da);
    if (r.ve) s.esc = r.ve;
    if (r.fin && !s.f.includes('fin')) s.f.push('fin');
    return s;
  }
  /** Lo que toca resolver ahora (para las pistas): el primer objetivo sin hacer. */
  const objetivo = (e, cap) => cap.objetivos.find(o => cumple(e, o.si) && !e.f.includes(o.hecho)) || null;
  const FRASE = /^([a-z]+)(?:\/([a-z]+))?([!~])?: (.+)$/s;
  /** «briska/susto!: texto» → quién, gesto, cómo (habla, grita con !, piensa con ~) y texto. */
  const frase = s => { const m = FRASE.exec(s); return m && { q: m[1], g: m[2] || '', m: m[3] === '!' ? 'grita' : m[3] === '~' ? 'piensa' : 'habla', t: m[4] }; };

  // ---------- paneles ----------
  // mandos: reglas «0>0», «0<2», «1!=0», «2=0» (dial, comparación, opción). cuerda: { en: [cosa, puesto] }, { junto: [a, b] }, { lejos: [a, b] }, { antes: [a, b] }.
  // eco: «voces» (nombre y frecuencia) y «rondas» (listas de voces que se oyen y se repiten).
  const OP = { '>': (a, b) => a > b, '<': (a, b) => a < b, '=': (a, b) => a === b, '!=': (a, b) => a !== b };
  const mandosBien = (j, v) => j.reglas.every(r => { const [, d, o, n] = /^(\d)(>|<|=|!=)(\d)$/.exec(r); return OP[o](v[+d], +n); });
  const cuerdaBien = (j, orden) => j.reglas.every(r => r.en ? orden[r.en[1]] === r.en[0] : r.antes ? orden.indexOf(r.antes[0]) < orden.indexOf(r.antes[1]) : r.junto ? Math.abs(orden.indexOf(r.junto[0]) - orden.indexOf(r.junto[1])) === 1 : Math.abs(orden.indexOf(r.lejos[0]) - orden.indexOf(r.lejos[1])) !== 1);
  const pareja = (a, b) => a.d === b.d && a.a === b.a && a.b === b.b && a.c === b.c;

  const M = { cumple, regla, nueva, aplica, objetivo, frase, mandosBien, cuerdaBien, pareja };
  if (typeof module !== 'undefined') module.exports = M; else raiz.CalcetinMotor = M;
})(typeof window !== 'undefined' ? window : globalThis);
