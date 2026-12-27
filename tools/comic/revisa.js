// Repasa Seed/comic/guiones.txt: cuatro viñetas, gestos y escenarios que existen, bocadillos cortos, quien habla está, y nadie sale dos veces
// en una viñeta sea quien sea {quien}/{otro}. Uso: node tools/comic/revisa.js
const fs = require('fs'), R = __dirname + '/../../', G = ['javi', 'raquel', 'naia', 'marcos', 'elsa', 'miranda', 'aroa'];
const dib = fs.readFileSync(R + 'Pages/Shared/_ComicDibujos.cshtml', 'utf8'), gestos = new Set(fs.readdirSync(R + 'wwwroot/img/briska/comic').map(f => f.replace('.webp', '')));
let id = '', tipo = '', v = null, n = 0, k = 0, mal = 0; const ids = new Set(), cuenta = {}, ojo = t => { mal++; console.log(`${id} · viñeta ${n}: ${t}`); };
const cierra = () => { if (!v) return; if (v.a.length < 1 || v.a.length > 3) ojo('actores: ' + v.a.length); if (new Set(v.a).size !== v.a.length) ojo('alguien repetido'); if (v.a.some(x => x[0] === '{')) { const fijos = v.a.filter(x => G.includes(x)); if (fijos.length) ojo(`${fijos} puede coincidir con ${v.a.filter(x => x[0] === '{')}`); } for (const d of v.d) if (!v.a.includes(d)) ojo(`${d} habla y no está`); if (v.d.length > 2) ojo('más de dos bocadillos'); v = null; };
const fin = () => { cierra(); if (id && n !== 4) { ojo('no son cuatro viñetas'); } };
for (const c of fs.readFileSync(R + 'Seed/comic/guiones.txt', 'utf8').split('\n')) { const s = c.trim(); let m; if (!s || s[0] === '#') continue;
  if (s.startsWith('== ')) { fin(); [id, , tipo] = s.slice(3).split('|').map(x => x.trim()); n = 0; k++; if (ids.has(id)) ojo('id repetido'); ids.add(id); cuenta[tipo] = (cuenta[tipo] || 0) + 1; if (!['fecha', 'record', 'briska', 'racha', 'libre'].includes(tipo)) ojo('tipo ' + tipo); }
  else if (s.startsWith('-- ')) { cierra(); n++; v = { a: [], d: [] }; const [e, ...r] = s.slice(3).split(' '); if (!dib.includes(`id="cm-${e}"`)) ojo('escenario ' + e); for (const x of r) if (!['noche', 'cerca'].includes(x)) ojo('modificador ' + x); }
  else if (s.startsWith('@ ')) for (const x of s.slice(2).split(' ')) { const [q, g] = x.split(':'); if (!['briska', 'pulga', '{quien}', '{otro}', ...G].includes(q)) ojo('actor ' + q); if (q === 'briska' && !gestos.has(g || 'normal')) ojo('gesto ' + g); v.a.push(q); }
  else if (s.startsWith('+ ')) { if (!dib.includes(`id="cm-o-${s.slice(2)}"`)) ojo('objeto ' + s.slice(2)); }
  else if (/^[*!] /.test(s)) { if (s.length > 80) ojo('cartela larga'); }
  else if ((m = /^(\{?[a-z]+\}?)(?: \((?:piensa|grita)\))?: (.+)$/.exec(s))) { v.d.push(m[1]); if (m[2].length > 90) ojo(`bocadillo de ${m[2].length} letras`); }
  else ojo('no se entiende: ' + s);
  const d = (s.match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1)), vale = { record: ['quien', 'otro', 'juego', 'valor'], briska: ['quien', 'otro', 'briska'], racha: ['quien', 'otro', 'dias'], fecha: ['otro'], libre: ['otro'] }[tipo] || []; for (const x of d) if (!vale.includes(x)) ojo(`{${x}} no existe en los de tipo ${tipo}`); }
fin(); console.log(k, 'guiones', JSON.stringify(cuenta), mal ? `· ${mal} avisos` : '· todo bien'); process.exit(mal ? 1 : 0);
