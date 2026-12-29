// Juega solo cada capítulo de «Briska y el calcetín perdido» por todos los caminos posibles y comprueba que se entiende y que no hay forma de atascarse.
// Uso: node tools/calcetin/comprueba.js [cap1 …]. Mira: que desde cualquier punto se llegue al final, que no haya reglas muertas, que los paneles
// tengan una sola solución, que las pistas sigan el orden, y que gente, gestos, dibujos, objetos y largos de texto existan y quepan.
const fs = require('fs'), R = __dirname + '/../../', M = require(R + 'wwwroot/js/calcetin-motor.js');
const lee = f => { try { return fs.readFileSync(R + `Pages/Shared/${f}.cshtml`, 'utf8'); } catch { return ''; } }, comun = lee('_CalcetinDibujos'), gestos = new Set(fs.readdirSync(R + 'wwwroot/img/briska/comic').map(f => f.replace('.webp', '')));
const FAM = ['javi', 'raquel', 'naia', 'marcos', 'elsa', 'miranda', 'aroa'], VERBOS = ['oler', 'coger', 'morder'];
const caps = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(R + 'Seed/calcetin').filter(f => /^cap\d+\.json$/.test(f)).map(f => f.slice(0, -5));
let mal = 0;
for (const id of caps) {
  const dib = comun + lee('_Calcetin' + id[0].toUpperCase() + id.slice(1)), cap = JSON.parse(fs.readFileSync(R + `Seed/calcetin/${id}.json`, 'utf8')), ojo = t => { mal++; console.log(`${id} · ${t}`); };
  let frases = 0, letras = 0;
  const di = (l, donde, aqui) => { for (const s of l || []) { if (s === '*') continue; const f = M.frase(s); if (!f) { ojo(`${donde}: no se entiende «${s}»`); continue; } frases++; letras += f.t.length; if (f.t.length > 125) ojo(`${donde}: frase de ${f.t.length} letras`);
    if (f.q === 'briska' && !gestos.has(f.g || 'normal')) ojo(`${donde}: gesto ${f.g}`); if (FAM.includes(f.q)) { if (aqui && !aqui.gente.some(g => g.id === f.q)) ojo(`${donde}: habla ${f.q} y no está en la escena`); } else if (!['briska', 'pulga', 'paraalguien', 'arriba'].includes(f.q) && !aqui?.cosas.some(c => c.id === f.q)) ojo(`${donde}: ¿quién es ${f.q}?`); } };
  const acciones = e => {   // [nombre, regla] de todo lo que se puede hacer ahora
    const l = [], esc = cap.escenas[e.esc], mete = (n, r) => { if (!r) return; vistas.add(r); if (r.elige) for (const o of r.elige) { if (M.cumple(e, o.si)) mete(n + ' > ' + o.t, o); } else if (r.juego) { l.push([n, r]); const g = cap.juegos[r.juego].gana; vistas.add(g); l.push([n + ' ¡ganado!', { ...g, _antes: r }]); } else l.push([n, r]); };
    for (const c of esc.cosas) { if (!M.cumple(e, c.si)) continue;
      if (c.ir) { const no = M.regla(e, c.cierra); if (no) mete(c.id, no); else l.push([c.id, { ve: c.ir }]); continue; }
      for (const v of VERBOS) mete(`${c.id}.${v}`, M.regla(e, c[v])); for (const o of e.b) mete(`${c.id}+${o}`, M.regla(e, c.usar?.[o])); }
    return l; };
  const vistas = new Set(), clave = e => e.esc + '|' + [...e.f].sort() + '|' + [...e.b].sort();
  // todos los estados
  const ini = M.aplica(M.nueva(cap), { pon: ['empezado'] }), E = new Map([[clave(ini), { e: ini, d: 0, sale: [] }]]), cola = [clave(ini)];
  while (cola.length) { const k = cola.shift(), x = E.get(k); for (const [n, r] of acciones(x.e)) { let s = r._antes ? M.aplica(x.e, r._antes) : x.e; const medio = r.ve && (r.pon || r.da || r.quita) ? M.aplica(s, { ...r, ve: null }) : null;   // se cerró la app antes de cambiar de escena: lo hecho está guardado, pero sigue en la de antes
    s = M.aplica(s, r); if (medio) { const q = clave(medio); if (q !== k) { x.sale.push(q); if (!E.has(q)) { E.set(q, { e: medio, d: x.d + 1, sale: [], de: k, por: n + ' (a medias)' }); cola.push(q); } } }
    const q = clave(s); if (q === k) continue; x.sale.push(q); if (!E.has(q)) { E.set(q, { e: s, d: x.d + 1, sale: [], de: k, por: n }); cola.push(q); } } }
  // ¿se llega al final desde todos?
  const vuelta = new Map(); for (const [k, x] of E) for (const q of x.sale) (vuelta.get(q) || vuelta.set(q, []).get(q)).push(k);
  const fines = [...E].filter(([, x]) => x.e.f.includes('fin')).map(([k]) => k), llega = new Set(fines), c2 = [...fines]; while (c2.length) for (const p of vuelta.get(c2.pop()) || []) if (!llega.has(p)) { llega.add(p); c2.push(p); }
  if (!fines.length) ojo('no se puede terminar'); for (const [k, x] of E) if (!llega.has(k)) { ojo(`atasco en ${k} (tras ${x.por})`); break; }
  for (const [k, x] of E) if (!x.e.f.includes('fin') && !M.objetivo(x.e, cap)) { ojo('sin pistas en ' + k); break; }
  // el camino más corto, y los objetivos en orden por él
  let c = fines.sort((a, b) => E.get(a).d - E.get(b).d)[0]; const camino = []; while (c && E.get(c).de) { camino.unshift(E.get(c).por); c = E.get(c).de; }
  // reglas y textos
  di(cap.intro, 'intro', cap.escenas[cap.inicio]);
  const mira = (r, donde, esc) => { if (!vistas.has(r)) ojo(`${donde}: regla a la que nunca se llega`); di(r.di, donde, esc); if (r.luego && !r.ve) ojo(`${donde}: «luego» sin «ve»`); if (r.ve) { if (!cap.escenas[r.ve]) ojo(`${donde}: no existe ${r.ve}`); else di(r.luego, donde + ' (al llegar)', cap.escenas[r.ve]); } (r.rot || []).forEach(l => di(l, donde, esc)); for (const o of [r.da].concat(r.quita)) if (o && !cap.objetos[o]) ojo(`${donde}: objeto ${o}`); if (r.papel && !cap.papeles[r.papel]) ojo(`${donde}: papel ${r.papel}`); (r.elige || []).forEach(o => { if (o.t.length > 38) ojo(`${donde}: opción larga «${o.t}»`); mira(o, donde + ' > ' + o.t, esc); }); if (r.juego) mira(cap.juegos[r.juego].gana, 'juego ' + r.juego, esc); };
  for (const [ne, esc] of Object.entries(cap.escenas)) {
    if (!dib.includes(`id="cz-esc-${ne}"`)) ojo('sin dibujo la escena ' + ne); for (const k of esc.capas || []) if (!dib.includes(`id="${k.usa}"`)) ojo(`${ne}: sin dibujo la capa ${k.usa}`); if (esc.cara && !gestos.has(esc.cara)) ojo(`${ne}: gesto ${esc.cara}`); for (const g of esc.gente) if (!FAM.includes(g.id)) ojo('gente ' + g.id);
    for (const c of esc.cosas) { const d = `${ne}/${c.id}`; if (['briska', 'pulga', 'paraalguien', 'arriba'].includes(c.id)) ojo(d + ': ese id es de una voz'); if (c.x - c.w / 2 < -12 || c.x + c.w / 2 > esc.ancho + 12) ojo(d + ': fuera de la escena'); if (c.w < 48 || c.h < 48) ojo(d + ': muy pequeña para el dedo');
      if (c.ir) { if (!cap.escenas[c.ir]) ojo(d + ': no existe ' + c.ir); (c.cierra || []).forEach(r => mira(r, d, esc)); continue; }
      for (const v of VERBOS) { if (!c[v]?.length) ojo(`${d}: falta ${v}`); if (c[v]?.at(-1).si) ojo(`${d}.${v}: la última regla lleva condición`); (c[v] || []).forEach(r => mira(r, `${d}.${v}`, esc)); } for (const [o, l] of Object.entries(c.usar || {})) { if (!cap.objetos[o]) ojo(`${d}: usar ${o}`); l.forEach(r => mira(r, `${d}+${o}`, esc)); } } }
  for (const [o, x] of Object.entries(cap.objetos)) { if (!dib.includes(`id="cz-o-${o}"`)) ojo('sin dibujo el objeto ' + o); di(x.texto, 'objeto ' + o); }
  di(cap.vagos.usar, 'vagos'); di(cap.vagos.calcetin, 'vagos');
  // paneles: una sola solución
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  for (const [n, j] of Object.entries(cap.juegos)) { let s = [];
    if (j.tipo === 'mandos') { s = j.diales.reduce((l, d) => l.flatMap(v => d.op.map((_, i) => [...v, i])), [[]]).filter(v => M.mandosBien(j, v)); if (M.mandosBien(j, j.empieza)) ojo(n + ': empieza resuelto'); }
    if (j.tipo === 'cuerda') { s = perms(Object.keys(j.cosas)).filter(o => M.cuerdaBien(j, o)); if (M.cuerdaBien(j, j.empieza)) ojo(n + ': empieza resuelto'); for (const x of Object.keys(j.cosas)) if (!dib.includes(`id="cz-p-${x}"`)) ojo('sin dibujo la prenda ' + x); }
    if (j.tipo === 'parejas') { const sola = j.calcetines.filter(x => x.n === 1); for (const x of j.calcetines) if (!dib.includes(`("${x.d}", "`)) ojo("sin dibujo el calcetín " + x.d); if (sola.length !== 1 || j.calcetines.some(x => x.n > 2)) ojo(n + ': tiene que sobrar uno'); j.calcetines.forEach((x, i) => j.calcetines.forEach((y, k) => { if (k > i && M.pareja(x, y)) ojo(n + ': dos parejas iguales'); })); s = [1]; }
    if (j.tipo === 'eco') { if (!j.rondas.length || j.rondas.some(r => r.length < 3 || r.some(i => !j.voces[i]))) ojo(n + ': rondas'); if (j.rondas.length > 1 && !j.sigue?.length) ojo(n + ': falta «sigue»'); j.voces.forEach((_, i) => { if (!dib.includes(`id="cz-pelusa-${i + 1}"`) && !dib.includes('id="cz-pelusa-@')) ojo('sin dibujo la voz ' + (i + 1)); }); s = [1]; }
    if (s.length !== 1) ojo(`${n}: ${s.length} soluciones`); else if (j.tipo !== 'parejas' && j.tipo !== 'eco') console.log(`  ${n}: solución única`, JSON.stringify(s[0])); if (j.papel && !cap.papeles[j.papel]) ojo(n + ': papel'); }
  if (cap.calcetines.length !== 10 || new Set(cap.calcetines.map(x => x.id)).size !== 10) ojo('tienen que ser diez calcetines'); for (const x of cap.calcetines) if (!cap.escenas[x.esc] || x.x < 10 || x.x > cap.escenas[x.esc].ancho - 10) ojo('calcetín ' + x.id);
  for (const o of cap.objetivos) if (o.pistas.length !== 3) ojo('pistas de ' + o.hecho);
  console.log(`${id}: ${E.size} situaciones · camino más corto, ${camino.length} pasos · ${frases} frases (${Math.round(letras / 15 / 60)} min de lectura)\n  ${camino.join(' → ')}`);
}
console.log(mal ? `${mal} avisos` : 'todo bien'); process.exit(mal ? 1 : 0);
