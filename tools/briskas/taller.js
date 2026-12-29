// Taller de Briskas: cabeza recortada de briskabird.png + cuerpo dibujado en SVG (detrás) + adornos (delante).
// Lienzo 420x460. Cabeza: X = 60 + (x-36)*1.3, Y = 10 + y*1.3 (coordenadas de la imagen original).
// Criterios (repaso 2026-12-07, vara de medir: briskabird y briskanguro): nada de blobs ni salchichas; cada forma lleva
// trazo grueso, sombra de celda en el lado izquierdo/abajo y luz arriba a la derecha; miembros con codos y rodillas,
// patas con dedos, torsos con barriga, adornos con volumen y reflejos. Ayudas: forma(), miembro(), cinta(), patita(), zapato().
const ANCHO = 420, ALTO = 460;
const L = 'stroke="#151515" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const L4 = 'stroke="#151515" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const L8 = 'stroke="#151515" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"';
const PIEL = '#2b2b2e', PIEL2 = '#3d3d42', PIELUZ = '#6b6b78';
let nid = 0; const uid = p => p + (++nid);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mez = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const osc = (c, t = .3) => mez(c, '#1a1030', t);
const cla = (c, t = .4) => mez(c, '#ffffff', t);
const f1 = n => (+n).toFixed(1);

// Forma cerrada con sombra de celda y luz, recortadas a la propia forma
const forma = (d, color, o = {}) => {
  const id = uid('f');
  const negro = color === PIEL;
  const cS = o.colorSombra || '#1a1030', oS = o.opSombra ?? .2;
  const cL = o.colorLuz || (negro ? PIELUZ : '#fff'), oL = o.opLuz ?? (negro ? .6 : .35);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${color}"/><g clip-path="url(#${id})">` +
    (o.sombra ? `<path d="${o.sombra}" fill="${cS}" opacity="${oS}"/>` : '') +
    (o.luz ? `<path d="${o.luz}" fill="none" stroke="${cL}" stroke-opacity="${oL}" stroke-width="${o.anchoLuz || 9}" stroke-linecap="round"/>` : '') +
    (o.dentro || '') + `</g>` + (o.sinBorde ? '' : `<path d="${d}" fill="none" ${o.borde || L}/>`);
};
// Curva suave (Catmull-Rom) por los puntos dados
const curva = (p, n = 28) => {
  const P = [p[0], ...p, p[p.length - 1]], r = [], segs = p.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * segs, k = Math.min(Math.floor(t), segs - 1), u = t - k, [p0, p1, p2, p3] = [P[k], P[k + 1], P[k + 2], P[k + 3]];
    const f = j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u * u * u);
    r.push([f(0), f(1)]);
  }
  return r;
};
const normales = c => c.map((p, i) => { const a = c[Math.max(i - 1, 0)], b = c[Math.min(i + 1, c.length - 1)]; const tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1; return [-ty / m, tx / m]; });
// Miembro (brazo, pierna, cola, cuerno): tubo que sigue la curva, de ancho w0 a w1, con sombra en el lado de abajo/izquierda y luz en el otro
const miembro = (pts, w0, w1, color, o = {}) => {
  const c = curva(pts), N = c.length, nor = normales(c);
  const w = i => w0 + (w1 - w0) * i / (N - 1);
  const off = (k, i) => `${f1(c[i][0] + nor[i][0] * w(i) * k)},${f1(c[i][1] + nor[i][1] * w(i) * k)}`;
  const nm = nor.reduce((s, n) => [s[0] + n[0], s[1] + n[1]], [0, 0]);
  const lado = o.lado || (nm[0] * -0.6 + nm[1] * 0.8 >= 0 ? 1 : -1);
  const d = `M${c.map((_, i) => off(.5, i)).join('L')}L${c.map((_, i) => off(-.5, i)).reverse().join('L')}Z`;
  const caps = `<circle cx="${f1(c[0][0])}" cy="${f1(c[0][1])}" r="${w0 / 2}"/><circle cx="${f1(c[N - 1][0])}" cy="${f1(c[N - 1][1])}" r="${w1 / 2}"/>`;
  const id = uid('m'), sw = (w0 + w1) / 2, negro = color === PIEL;
  const sombraD = 'M' + c.map((_, i) => off(lado * .3, i)).join('L');
  const luzD = 'M' + c.slice(4, N - 4).map((_, i) => off(-lado * .27, i + 4)).join('L');
  return `<g ${o.borde || L8} fill="#151515"><path d="${d}"/>${caps}</g><g fill="${color}"><path d="${d}"/>${caps}</g>` +
    `<clipPath id="${id}"><path d="${d}"/>${caps}</clipPath><g clip-path="url(#${id})">` +
    (o.sombra === false || negro ? '' : `<path d="${sombraD}" fill="none" stroke="${o.colorSombra || '#1a1030'}" stroke-opacity="${o.opSombra ?? .2}" stroke-width="${sw * .45}" stroke-linecap="round"/>`) +
    (o.luz === false ? '' : `<path d="${luzD}" fill="none" stroke="${o.colorLuz || (negro ? PIELUZ : '#fff')}" stroke-opacity="${o.opLuz ?? (negro ? .6 : .32)}" stroke-width="${sw * .14}" stroke-linecap="round"/>`) +
    (o.dentro || '') + `</g>`;
};
// Cinta de franjas de colores (crin, cola de unicornio) con contorno y luz; acaba en punta si w1 es pequeño
const cinta = (pts, w0, w1, colores, o = {}) => {
  const c = curva(pts, 36), N = c.length, nor = normales(c), n = colores.length;
  const w = i => w0 + (w1 - w0) * i / (N - 1);
  const off = (k, i) => `${f1(c[i][0] + nor[i][0] * w(i) * k)},${f1(c[i][1] + nor[i][1] * w(i) * k)}`;
  const banda = (a, b) => `M${c.map((_, i) => off(a, i)).join('L')}L${c.map((_, i) => off(b, i)).reverse().join('L')}Z`;
  const id = uid('c');
  return `<path d="${banda(.5, -.5)}" fill="#151515" ${o.borde || L8}/>` + colores.map((col, j) => `<path d="${banda(-.5 + j / n, -.5 + (j + 1) / n)}" fill="${col}"/>`).join('') +
    `<clipPath id="${id}"><path d="${banda(.5, -.5)}"/></clipPath><g clip-path="url(#${id})"><path d="M${c.map((_, i) => off(.3, i)).join('L')}" fill="none" stroke="#1a1030" stroke-opacity=".14" stroke-width="${w0 * .3}"/><path d="M${c.slice(3, N - 6).map((_, i) => off(-.25, i + 3)).join('L')}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${w0 * .1}" stroke-linecap="round"/></g>`;
};
// Pata con cuatro dedos (abajo, hacia donde apunte rot) y luz en el dorso
const patita = (x, y, r, rot = 0, color = PIEL, o = {}) => {
  const dedos = [22, 68, 112, 158].map(a => { const t = a * Math.PI / 180; return [Math.cos(t) * r * .74, Math.sin(t) * r * .6 + r * .12, r * .36]; });
  const cs = dedos.map(([cx, cy, rr]) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rr)}"/>`).join('');
  const base = `<ellipse cx="0" cy="0" rx="${r}" ry="${r * .82}"/>`;
  const negro = color === PIEL;
  const seps = dedos.slice(0, -1).map((d, i) => { const e = dedos[i + 1], mx = (d[0] + e[0]) / 2, my = (d[1] + e[1]) / 2; return `M${f1(mx)},${f1(my - r * .22)} L${f1(mx)},${f1(my + r * .3)}`; }).join(' ');
  return `<g transform="translate(${x},${y}) rotate(${rot})"><g ${L8} fill="#151515">${base}${cs}</g><g fill="${color}">${base}${cs}</g>` +
    `<path d="${seps}" stroke="#151515" stroke-width="3" stroke-linecap="round"/>` +
    (negro ? '' : `<path d="M${f1(-r * .8)},${f1(r * .3)} Q0,${f1(r * .95)} ${f1(r * .8)},${f1(r * .3)}" fill="#1a1030" opacity=".16"/>`) +
    `<ellipse cx="${f1(-r * .22)}" cy="${f1(-r * .32)}" rx="${f1(r * .4)}" ry="${f1(r * .18)}" fill="${o.colorLuz || (negro ? PIELUZ : '#fff')}" opacity="${o.opLuz ?? (negro ? .6 : .45)}" transform="rotate(-18)"/></g>`;
};
// Zapatilla vista de tres cuartos (punta a la derecha; flip para el otro pie), con suela y luz
const zapato = (x, y, color, o = {}) => {
  const d = `M-28,-4 C-28,-18 -8,-22 6,-19 L18,-14 C30,-9 38,-2 38,6 L38,10 C38,14 34,16 28,16 L-22,16 C-30,16 -32,8 -30,2 Z`;
  return `<g transform="translate(${x},${y}) scale(${o.flip ? -1 : 1},1)">${forma(d, color, { sombra: 'M-34,4 L42,4 L42,20 L-34,20 Z', luz: 'M-18,-13 C-8,-16 2,-15 10,-12', anchoLuz: 6 })}` +
    `<path d="M-30,6 C-10,10 20,10 38,6" fill="none" stroke="#151515" stroke-width="3"/>` +
    `<path d="M-6,-10 l8,-5 M-4,-3 l9,-5" stroke="${o.cordones || '#f8fafc'}" stroke-width="3" stroke-linecap="round"/><path d="M-6,-10 l8,-5 M-4,-3 l9,-5" stroke="#151515" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>` +
    `<path d="M-28,10 C-10,14 18,14 36,10" fill="none" stroke="${o.suela || '#f1f5f9'}" stroke-width="4"/></g>`;
};
const estrella = (x, y, r, color = '#fde047') => `<path d="${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .4 : r; return (i ? 'L' : 'M') + f1(x + Math.cos(a) * rr) + ',' + f1(y + Math.sin(a) * rr); }).join('')}Z" fill="${color}"/>`;

// Torso de pie (con ropa): hombros ocultos tras la cabeza, cintura en 412
const TORSO = 'M116,262 C150,238 270,238 304,262 C324,330 318,380 294,412 L126,412 C102,380 96,330 116,262 Z';
const TORSO_SOMBRA = 'M90,250 L160,250 C142,320 146,372 196,420 L330,420 L330,460 L90,460 Z';
const TORSO_LUZ = 'M298,288 C308,320 308,352 300,384';
// Piernas de pie, de la cintura a los pies
const piernas = (color, o = {}) => miembro([[o.x0 ?? 176, 398], [o.x0 ?? 176, 440]], 38, 32, color, o) + miembro([[o.x1 ?? 244, 398], [o.x1 ?? 244, 440]], 38, 32, color, o);
const piesPerro = (y = 446, r = 24) => patita(166, y, r, 0) + patita(254, y, r, 0);
// Cuerpo de animal sentado (como Briskanguro): pecho/barriga, muslos, patas traseras hacia delante y patas delanteras
const sentada = (color, o = {}) => {
  const barriga = o.barriga || cla(color, .55), oscuro = osc(color, .25);
  const cMuslo = o.colorMuslos || color, cBrazo = o.colorBrazos || color;
  const tronco = 'M110,262 C150,236 270,236 310,262 C336,320 330,390 290,420 C250,440 170,440 130,420 C90,390 84,320 110,262 Z';
  const muslo = (x, s) => forma(`M${x},330 C${x + s * 70},318 ${x + s * 72},392 ${x + s * 40},424 C${x + s * 14},444 ${x - s * 26},436 ${x - s * 24},400 C${x - s * 22},370 ${x - s * 14},340 ${x},330 Z`, cMuslo,
    { sombra: s > 0 ? `M${x + s * 10},380 C${x + s * 30},420 ${x + s * 50},430 ${x + s * 80},450 L${x - s * 40},450 L${x - s * 40},380 Z` : `M${x - 40},360 C${x - 50},400 ${x - 20},440 ${x + 20},450 L${x - 80},450 L${x - 80},360 Z`, luz: `M${x + s * 36},338 C${x + s * 52},352 ${x + s * 56},372 ${x + s * 54},392` });
  return (o.cola || '') +
    forma(tronco, color, { sombra: 'M80,250 L150,250 C128,320 136,380 196,430 L340,430 L340,470 L80,470 Z', luz: 'M304,300 C320,330 322,364 310,396', anchoLuz: 10, dentro: o.dentro || '' }) +
    forma('M162,330 C180,302 240,302 258,330 C276,370 270,412 236,428 C210,438 184,432 172,418 C150,392 146,360 162,330 Z', barriga, { sombra: 'M120,400 C160,430 240,436 300,400 L300,460 L120,460 Z', opSombra: .14, luz: 'M250,330 C268,348 276,374 272,398', opLuz: .55, borde: `stroke="${oscuro}" stroke-width="2" opacity=".5"` }) +
    (o.vientre || '') +
    muslo(138, -1) + muslo(282, 1) +
    (o.pies || (patita(114, 442, 26, 0, o.colorPies || color) + patita(306, 442, 26, 0, o.colorPies || color))) +
    (o.regazo || '') +
    miembro([[150, 300], [142, 346], [150, 392]], 38, 30, cBrazo, { lado: 1 }) + miembro([[270, 300], [278, 346], [270, 392]], 38, 30, cBrazo, { lado: 1 }) +
    (o.manos || (patita(150, 404, 22, 0, o.colorManos || color) + patita(270, 404, 22, 0, o.colorManos || color)));
};

// Ribete de borreguito (gorro, puños, bajos): bolitas blancas a lo largo de una curva, con sombra debajo y brillo arriba
const borrego = (pts, r, n, color = '#fffdf7') => {
  const c = curva(pts, 60), B = Array.from({ length: n }, (_, i) => { const p = c[Math.round(i / Math.max(1, n - 1) * 60)]; return [p[0], p[1] + (i % 2 ? r * .12 : -r * .1), r * (i % 2 ? 1 : .9)]; });
  const bolas = (dx, dy, k) => B.map(([x, y, q]) => `<circle cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="${f1(q * k)}"/>`).join('');
  const id = uid('b');
  return `<g ${L8} fill="#151515">${bolas(0, 0, 1)}</g><g fill="#cfc6dc">${bolas(0, 0, 1)}</g><clipPath id="${id}">${bolas(0, 0, 1)}</clipPath><g clip-path="url(#${id})"><g fill="${color}">${bolas(r * .14, -r * .24, .95)}</g>` +
    B.map(([x, y, q], i) => i % 2 ? '' : `<path d="M${f1(x - q * .1)},${f1(y + q * .35)} q${f1(q * .35)},${f1(q * .2)} ${f1(q * .6)},${f1(-q * .15)}" fill="none" stroke="#b9aecb" stroke-width="2.5" stroke-linecap="round"/>`).join('') + `</g>`;
};

const defs = `<defs>
  <linearGradient id="rojo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></linearGradient>
  <linearGradient id="azul" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
  <linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="croqueta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="turquesa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#0f766e"/></linearGradient>
  <pattern id="rayas" width="24" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)"><rect width="24" height="11" fill="#f8fafc"/><rect y="11" width="24" height="11" fill="#dc2626"/></pattern>
  <pattern id="cuadros" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#f8fafc"/><rect width="8" height="8" fill="#1f2937"/><rect x="8" y="8" width="8" height="8" fill="#1f2937"/></pattern>
  <pattern id="escamas" width="22" height="18" patternUnits="userSpaceOnUse"><rect width="22" height="18" fill="#2dd4bf"/><path d="M0,0 a11,11 0 0 0 22,0" fill="#14b8a6"/><path d="M-11,9 a11,11 0 0 0 22,0 M11,9 a11,11 0 0 0 22,0" fill="#14b8a6"/><path d="M0,0 a11,11 0 0 0 22,0 M-11,9 a11,11 0 0 0 22,0 M11,9 a11,11 0 0 0 22,0" fill="none" stroke="#0f766e" stroke-width="1.5"/></pattern>
  <pattern id="lentejuelas" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#6d28d9"/><circle cx="3" cy="3" r="2.6" fill="#8b5cf6"/><circle cx="9" cy="9" r="2.6" fill="#8b5cf6"/><circle cx="2" cy="2" r="1" fill="#e9d5ff"/><circle cx="8" cy="8" r="1" fill="#e9d5ff"/></pattern>
  <radialGradient id="naricita" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fecaca"/><stop offset=".35" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/></radialGradient>
  <radialGradient id="cristal" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".45"/><stop offset=".6" stop-color="#bae6fd" stop-opacity=".12"/><stop offset="1" stop-color="#7dd3fc" stop-opacity=".3"/></radialGradient>
  <linearGradient id="pulga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".45" stop-color="#c2410c"/><stop offset="1" stop-color="#7c2d12"/></linearGradient>
  <radialGradient id="rejilla" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#f8fafc"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></radialGradient>
  <radialGradient id="cromo" cx=".3" cy=".3" r=".8"><stop offset="0" stop-color="#f8fafc"/><stop offset=".5" stop-color="#9ca3af"/><stop offset="1" stop-color="#4b5563"/></radialGradient>
  <radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f87171" stop-opacity=".45"/><stop offset="1" stop-color="#f87171" stop-opacity="0"/></radialGradient>
  <pattern id="placas" width="26" height="24" patternUnits="userSpaceOnUse"><rect width="26" height="24" fill="#a9654a"/><rect x="1.5" y="1.5" width="23" height="21" rx="4" fill="#c88463" stroke="#7a412b" stroke-width="2"/><circle cx="13" cy="7" r="2.2" fill="#7a412b"/><path d="M5,18 h16" stroke="#e0a585" stroke-width="2" opacity=".7"/></pattern>
  <pattern id="lishui" width="50" height="50" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><rect width="50" height="50" fill="#1d4ed8"/><rect x="10" width="10" height="50" fill="#38bdf8"/><rect x="20" width="10" height="50" fill="#f8fafc"/><rect x="30" width="10" height="50" fill="#dc2626"/><rect x="40" width="10" height="50" fill="#16a34a"/></pattern>
</defs>`

const croqueta = (x, y, rot = 0, r = 22) => `<g transform="translate(${x},${y}) rotate(${rot})">${forma(`M${-r},0 C${-r},${-r * .55} ${-r * .5},${-r * .7} 0,${-r * .7} C${r * .5},${-r * .7} ${r},${-r * .55} ${r},0 C${r},${r * .55} ${r * .5},${r * .7} 0,${r * .7} C${-r * .5},${r * .7} ${-r},${r * .55} ${-r},0 Z`, '#e59a2a', { sombra: `M${-r},${r * .15} L${r},${r * .15} L${r},${r} L${-r},${r} Z`, luz: `M${-r * .6},${-r * .3} C${-r * .2},${-r * .45} ${r * .2},${-r * .45} ${r * .6},${-r * .3}`, anchoLuz: 5, borde: L4 })}<circle cx="${-r * .3}" cy="${r * .2}" r="2" fill="#a16207"/><circle cx="${r * .35}" cy="${-r * .05}" r="2" fill="#a16207"/></g>`;

// Gorro de Papá Noel: cucurucho caído, ribete y borla (la cabeza cabe entre x=122 y x=330, ribete en y=24)
const GORRO_NOEL = `
      <!-- gorro: cucurucho caído, ribete y borla -->
      ${forma('M128,30 C130,-30 172,-78 236,-82 C292,-82 330,-40 326,18 C280,2 180,4 128,30 Z', '#d92636', { sombra: 'M110,-90 L176,-90 C150,-40 160,0 180,40 L110,50 Z', opSombra: .24, luz: 'M268,-66 C296,-52 308,-28 310,-4', anchoLuz: 9, opLuz: .42, dentro: '<path d="M196,-70 C180,-44 178,-22 184,2" fill="none" stroke="#8f1120" stroke-width="4" stroke-linecap="round" opacity=".7"/>' })}
      ${forma('M240,-82 C190,-96 122,-86 84,-44 C64,-20 52,8 48,34 C60,44 74,42 82,32 C92,0 118,-26 160,-34 C196,-40 216,-58 240,-82 Z', '#d92636', { sombra: 'M60,50 C70,0 110,-40 170,-46 L230,-60 L230,-20 L100,20 L80,60 Z', opSombra: .24, luz: 'M188,-80 C146,-80 110,-62 90,-34', anchoLuz: 8, opLuz: .42 })}
      ${borrego([[60, 50], [66, 54]], 21, 2)}
      ${borrego([[122, 40], [170, 20], [226, 12], [282, 14], [330, 30]], 19, 10)}`;

// Nube de pedo: bolas verdes con contorno, sombra abajo y brillo arriba (como borrego())
const nube = (B, color = '#9be15d') => {
  const bolas = (dx, dy, k) => B.map(([x, y, r]) => `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * k)}"/>`).join('');
  const id = uid('n');
  return `<g ${L8} fill="#151515">${bolas(0, 0, 1)}</g><g fill="#5fae3a">${bolas(0, 0, 1)}</g><clipPath id="${id}">${bolas(0, 0, 1)}</clipPath><g clip-path="url(#${id})"><g fill="${color}">${bolas(.12, -.16, .9)}</g><g fill="#e2fbc4" opacity=".7">${bolas(.3, -.42, .38)}</g></g>`;
};

// Collar o hilera de cuentas a lo largo de una curva: n bolas de radio r, con su brillo
const cuentas = (pts, r, n, color, brillo = '#fff') => {
  const c = curva(pts, 60);
  return Array.from({ length: n }, (_, i) => { const [x, y] = c[Math.round(i / Math.max(1, n - 1) * 60)]; return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${color}" ${L4}/><circle cx="${f1(x - r * .3)}" cy="${f1(y - r * .3)}" r="${f1(r * .3)}" fill="${brillo}" opacity=".85"/>`; }).join('');
};
// Bota o zapatilla de tela con suela (alta si se pide), vista de tres cuartos; flip para el otro pie
const bota = (x, y, color, suela = '#f8fafc', alto = 5, flip = false) => `<g transform="translate(${x},${y}) scale(${flip ? -1 : 1},1)">` +
  forma('M-26,-12 C-26,-22 -10,-24 4,-22 C20,-18 34,-10 36,2 L36,8 L-28,8 Z', color, { sombra: 'M-36,-2 L44,-2 L44,14 L-36,14 Z', opSombra: .3, luz: 'M-14,-17 C-4,-19 8,-17 18,-12', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .7, borde: L4 }) +
  forma(`M-30,8 L38,8 L38,${8 + alto} C38,${12 + alto} 34,${13 + alto} 30,${13 + alto} L-24,${13 + alto} C-29,${13 + alto} -30,${10 + alto} -30,${8 + alto} Z`, suela, { sombra: `M-36,${9 + alto} L44,${9 + alto} L44,${20 + alto} L-36,${20 + alto} Z`, opSombra: .2, borde: L4 }) + `</g>`;

const BRISKAS = {
  cachas: {
    color: `${PIEL}`,
    detras: `
      <!-- piernas, pantalón corto y patas -->
      ${piernas(PIEL)}
      ${piesPerro()}
      <!-- torso negro musculoso -->
      ${forma(TORSO, PIEL, { luz: 'M292,290 C304,324 302,360 290,392', anchoLuz: 10 })}
      <!-- camiseta de tirantes -->
      ${forma('M150,262 C162,300 258,300 270,262 L278,300 C286,340 272,380 262,412 L158,412 C148,380 134,340 142,300 Z', '#e11d48', { sombra: 'M120,250 L166,250 C150,330 160,380 200,420 L300,420 L300,460 L120,460 Z', luz: 'M262,300 C270,330 270,360 264,390', anchoLuz: 7 })}
      <path d="M176,330 C190,318 230,318 244,330" fill="none" stroke="#9f1239" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <text x="210" y="356" font-family="Arial Black, Arial, sans-serif" font-size="22" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-3 210 356)">BRISKA</text>
      <text x="210" y="378" font-family="Arial Black, Arial, sans-serif" font-size="14" font-weight="900" fill="#fde68a" text-anchor="middle" transform="rotate(-3 210 378)">GYM</text>
      ${forma('M150,398 L270,398 L278,434 L218,436 L210,420 L202,436 L142,434 Z', '#2563eb', { sombra: 'M130,416 L300,416 L300,450 L130,450 Z', luz: 'M160,404 L262,404', anchoLuz: 5 })}
      <path d="M150,398 L270,398" stroke="#1e3a8a" stroke-width="5"/>
      <!-- brazos sacando bíceps (codo abajo, puño arriba) -->
      ${miembro([[130, 286], [76, 304], [58, 262], [64, 210]], 48, 36, PIEL, { lado: 1 })}
      ${forma('M70,300 C52,290 50,262 62,246 C76,236 94,250 96,272 C96,292 84,304 70,300 Z', PIEL, { luz: 'M70,254 C84,250 92,260 92,276', anchoLuz: 7, sinBorde: true })}
      ${patita(64, 196, 27, 180)}
      ${miembro([[290, 286], [348, 308], [376, 266], [384, 214]], 48, 36, PIEL, { lado: 1 })}
      ${forma('M352,304 C372,296 376,268 366,250 C352,238 332,250 330,274 C330,294 338,308 352,304 Z', PIEL, { luz: 'M338,258 C352,254 360,264 360,280', anchoLuz: 7, sinBorde: true })}
      <!-- pesa de croquetas en alto, en la pata derecha (vertical, junto a la cabeza) -->
      <path d="M386,150 L386,246" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M386,150 L386,246" stroke="url(#cromo)" stroke-width="8" stroke-linecap="round"/>
      ${croqueta(386, 148, 0, 26)} ${croqueta(386, 248, 0, 26)}
      ${patita(386, 200, 26, 180)}
      <!-- gotitas de esfuerzo -->
      <path d="M30,140 q-8,14 0,20 q8,-6 0,-20 Z M392,120 q-8,14 0,20 q8,-6 0,-20 Z" fill="#7dd3fc" ${L4}/>`,
    delante: `
      <!-- cinta de sudor en la frente -->
      ${forma('M104,62 C150,34 240,26 332,48 L336,68 C240,48 150,56 108,84 Z', '#dc2626', { sombra: 'M100,70 L340,56 L340,96 L100,96 Z', luz: 'M120,60 C170,44 240,40 300,50', anchoLuz: 5, borde: L4 })}
      <path d="M110,72 C160,48 240,42 332,58" fill="none" stroke="#fff" stroke-width="4" opacity=".9"/>`,
  },
  geko: {
    color: `#84cc16`,
    detras: `
      <!-- cola en espiral con anillos -->
      ${miembro([[260, 400], [330, 438], [392, 406], [396, 350], [354, 330], [336, 362], [360, 376]], 44, 12, '#65a30d', { lado: -1, dentro: '<path d="M300,414 l6,-30 M330,436 l10,-26 M366,428 l-6,-26 M390,396 l-24,-8 M384,352 l-18,12" stroke="#3f6212" stroke-width="3" stroke-linecap="round" opacity=".6"/>' })}
      <circle cx="310" cy="426" r="5" fill="#f97316" stroke="#9a3412" stroke-width="1.5"/><circle cx="356" cy="432" r="5" fill="#f97316" stroke="#9a3412" stroke-width="1.5"/><circle cx="388" cy="376" r="4.5" fill="#f97316" stroke="#9a3412" stroke-width="1.5"/>
      <!-- patas traseras en ángulo, con dedos de ventosa -->
      ${miembro([[150, 392], [96, 384], [66, 432]], 38, 24, '#65a30d')} ${miembro([[270, 392], [326, 388], [352, 436]], 38, 24, '#65a30d')}
      ${[[66, 432, 150], [352, 436, 30]].map(([x, y, a]) => [-42, 0, 42].map(d => { const r = (a + d) * Math.PI / 180, fx = x + Math.cos(r) * 30, fy = y + Math.sin(r) * 30; return miembro([[x, y], [fx, fy]], 12, 9, '#84cc16', { luz: false }) + `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="9" fill="#d9f99d" ${L4}/><circle cx="${f1(fx - 2)}" cy="${f1(fy - 2)}" r="3" fill="#fff" opacity=".7"/>`; }).join('')).join('')}
      <!-- cuerpo con barriga y manchas -->
      ${forma('M110,262 C150,236 270,236 310,262 C338,320 330,392 286,424 C246,446 174,446 134,424 C90,392 82,320 110,262 Z', '#84cc16', { sombra: 'M80,250 L150,250 C128,320 136,380 196,436 L340,436 L340,470 L80,470 Z', luz: 'M304,300 C320,330 322,364 310,396', anchoLuz: 10, dentro: '<circle cx="138" cy="326" r="9" fill="#f97316"/><circle cx="286" cy="340" r="10" fill="#f97316"/><circle cx="146" cy="392" r="7" fill="#f97316"/><circle cx="282" cy="398" r="8" fill="#f97316"/><circle cx="300" cy="296" r="6" fill="#f97316"/>' })}
      ${forma('M156,326 C176,300 250,300 268,326 C290,366 280,410 240,426 C208,438 178,432 164,418 C140,392 138,360 156,326 Z', '#fef08a', { sombra: 'M120,400 C160,432 240,440 300,400 L300,460 L120,460 Z', opSombra: .14, luz: 'M250,326 C268,344 276,372 272,396', opLuz: .6, borde: 'stroke="#ca8a04" stroke-width="2" opacity=".5"', dentro: '<path d="M176,352 h66 M172,376 h74 M178,400 h62" stroke="#eab308" stroke-width="3" opacity=".55" stroke-linecap="round"/>' })}
      <!-- patas delanteras abiertas, con codo -->
      ${miembro([[148, 300], [92, 316], [62, 282]], 36, 24, '#84cc16')} ${miembro([[272, 300], [328, 316], [358, 282]], 36, 24, '#84cc16')}
      ${[[62, 282, -140], [358, 282, -40]].map(([x, y, a]) => [-42, 0, 42].map(d => { const r = (a + d) * Math.PI / 180, fx = x + Math.cos(r) * 30, fy = y + Math.sin(r) * 30; return miembro([[x, y], [fx, fy]], 12, 9, '#84cc16', { luz: false }) + `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="9" fill="#d9f99d" ${L4}/><circle cx="${f1(fx - 2)}" cy="${f1(fy - 2)}" r="3" fill="#fff" opacity=".7"/>`; }).join('')).join('')}
      <!-- una mosca que le tiene loca -->
      <path d="M382,250 C362,240 372,214 352,206 C338,200 334,218 322,214" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 6"/>
      <g transform="translate(388,252)"><ellipse cx="-7" cy="-9" rx="10" ry="6" fill="#e0f2fe" opacity=".9" ${L4}/><ellipse cx="7" cy="-9" rx="10" ry="6" fill="#e0f2fe" opacity=".9" ${L4}/><ellipse cx="0" cy="0" rx="8" ry="10" fill="#334155" ${L4}/><circle cx="-3" cy="-4" r="2.4" fill="#ef4444"/><circle cx="3" cy="-4" r="2.4" fill="#ef4444"/><circle cx="-2" cy="3" r="2" fill="#64748b"/></g>`,
  },
  filosofa: {
    color: `#eef2f7`,
    detras: `
      <!-- piernas y sandalias -->
      ${piernas(PIEL)}
      ${piesPerro()}
      <path d="M150,440 C160,432 172,432 182,440 M238,440 C248,432 260,432 270,440 M166,430 v12 M254,430 v12" fill="none" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>
      <!-- toga con pliegues -->
      ${forma('M112,262 C150,236 270,236 308,262 C328,330 330,390 322,436 L98,436 C90,390 92,330 112,262 Z', '#f8fafc', {
        sombra: 'M80,250 L150,250 C138,320 142,380 180,440 L340,440 L340,470 L80,470 Z M196,270 C206,330 198,380 186,440 L228,440 C236,380 232,330 226,270 Z',
        luz: 'M300,300 C312,340 314,380 308,420', anchoLuz: 10,
        dentro: '<path d="M146,300 C166,350 156,400 148,436 M244,290 C262,340 272,390 282,436" fill="none" stroke="#94a3b8" stroke-width="3" opacity=".7" stroke-linecap="round"/>' })}
      <!-- pliegue cruzado y cenefa dorada -->
      ${forma('M130,262 C186,296 250,350 304,436 L270,436 C224,360 172,312 118,276 Z', '#e2e8f0', { sombra: 'M100,300 L300,300 L300,440 L250,440 Z', opSombra: .1, luz: 'M150,290 C200,330 240,370 270,410', opLuz: .8, anchoLuz: 4, borde: 'stroke="#94a3b8" stroke-width="2.5"' })}
      <path d="M98,428 L322,428" stroke="#f59e0b" stroke-width="9"/><path d="M98,428 L322,428" stroke="#fde68a" stroke-width="3" stroke-dasharray="8 8"/>
      <!-- fíbula en el hombro -->
      <circle cx="132" cy="268" r="11" fill="url(#oro)" ${L4}/><circle cx="129" cy="265" r="3" fill="#fff" opacity=".8"/>
      <!-- brazo izquierdo con el pergamino -->
      ${miembro([[130, 290], [92, 322], [84, 362]], 36, 28, PIEL)}
      <g transform="rotate(-8 90 376)">
        ${forma('M52,352 L128,352 L128,404 L52,404 Z', '#fef3c7', { sombra: 'M40,384 L140,384 L140,420 L40,420 Z', opSombra: .12, borde: L4 })}
        <path d="M64,366 h52 M64,378 h44 M64,390 h50" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
        ${forma('M44,344 h18 a9,9 0 0 1 9,9 v50 a9,9 0 0 1 -9,9 h-18 a9,9 0 0 1 -9,-9 v-50 a9,9 0 0 1 9,-9 Z', '#fde68a', { sombra: 'M30,340 L50,340 L50,420 L30,420 Z', opSombra: .15, luz: 'M54,350 v56', anchoLuz: 4, borde: L4 })}
        ${forma('M118,344 h18 a9,9 0 0 1 9,9 v50 a9,9 0 0 1 -9,9 h-18 a9,9 0 0 1 -9,-9 v-50 a9,9 0 0 1 9,-9 Z', '#fde68a', { sombra: 'M104,340 L124,340 L124,420 L104,420 Z', opSombra: .15, luz: 'M128,350 v56', anchoLuz: 4, borde: L4 })}
      </g>
      ${patita(86, 372, 21, 10)}`,
    delante: `
      <!-- pata derecha pensativa, en la barbilla -->
      ${miembro([[292, 298], [334, 300], [322, 268]], 34, 28, PIEL, { lado: 1 })}
      ${patita(308, 258, 21, 160)}
      <!-- corona de laurel con hojas en dos tonos -->
      <path d="M96,96 C110,46 160,18 214,16 C268,16 318,40 336,86" fill="none" stroke="#4d7c0f" stroke-width="7" stroke-linecap="round"/>
      ${Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = Math.PI * (1.06 - t * 1.12), x = 216 + Math.cos(a) * 128, y = 100 - Math.sin(a) * 84; const g = (a * 180 / Math.PI) + 90 + (i % 2 ? 38 : -38); return `<g transform="rotate(${f1(g)} ${f1(x)} ${f1(y)})"><path d="M${f1(x - 16)},${f1(y)} Q${f1(x)},${f1(y - 11)} ${f1(x + 16)},${f1(y)} Q${f1(x)},${f1(y + 11)} ${f1(x - 16)},${f1(y)} Z" fill="${i % 2 ? '#84cc16' : '#65a30d'}" ${L4}/><path d="M${f1(x - 10)},${f1(y)} L${f1(x + 10)},${f1(y)}" stroke="#3f6212" stroke-width="1.5"/></g>`; }).join('')}
      <!-- bocadillo pensante -->
      <circle cx="352" cy="44" r="6" fill="#fff" ${L4}/><circle cx="370" cy="24" r="10" fill="#fff" ${L4}/><circle cx="366" cy="20" r="3" fill="#e5e7eb"/>`,
  },
  leona: {
    color: `#e7b66e`,
    arriba: 50,
    pelo: `
      <!-- melena esponjosa: anillo exterior de mechones redondos (oscuro) y anillo interior (claro), con luz arriba a la derecha -->
      ${[[140, 52, 14, '#b45309', 0], [100, 46, 12, '#d97706', 13]].map(([R, r, n, col, giro]) => { const cs = Array.from({ length: n }, (_, i) => { const a = (i / n * 360 + giro) * Math.PI / 180; return [212 + Math.cos(a) * R, 152 + Math.sin(a) * R * .94]; }); const lobo = ([x, y], i) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>` + (giro ? '' : `<path d="M${f1(-r * .62)},${f1(-r * .5)} Q${f1(-r * .1)},${f1(-r * 1.1)} 0,${f1(-r * 1.28)} Q${f1(r * .1)},${f1(-r * 1.1)} ${f1(r * .62)},${f1(-r * .5)} Z" transform="translate(${f1(x)},${f1(y)}) rotate(${f1(i / n * 360 + giro + 90)})"/>`); return `<g fill="#151515" ${L8}>${cs.map(lobo).join('')}</g><g fill="${col}">${cs.map(lobo).join('')}</g>` + cs.map(([x, y]) => { const lado = (x - 212) * .6 - (y - 152) * .8; return lado > 60 ? `<path d="M${f1(x - r * .35)},${f1(y - r * .55)} C${f1(x)},${f1(y - r * .75)} ${f1(x + r * .4)},${f1(y - r * .55)} ${f1(x + r * .55)},${f1(y - r * .25)}" fill="none" stroke="#fcd34d" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>` : lado < -80 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r - 3}" fill="#1a1030" opacity=".16"/>` : ''; }).join(''); }).join('')}
      <circle cx="212" cy="150" r="118" fill="#e7b66e"/>`,
    detras: `
      ${sentada('#e7b66e', {
        barriga: '#fbe3b5', colorPies: '#e7b66e',
        cola: miembro([[270, 404], [346, 430], [384, 384], [372, 326]], 20, 12, '#e0b067', { lado: -1 }) + forma('M374,296 C398,300 406,326 392,342 C378,352 358,344 356,326 C354,310 362,296 374,296 Z', '#92400e', { luz: 'M372,306 C384,306 392,316 392,328', anchoLuz: 6, sombra: 'M340,330 L410,330 L410,360 L340,360 Z', borde: L4 }) })}`,
    delante: `
      <!-- corona con pedrería -->
      <g transform="rotate(16 340 36)">${forma('M298,60 L306,16 L326,44 L340,6 L354,44 L374,16 L382,60 Z', '#f59e0b', { sombra: 'M290,46 L390,46 L390,70 L290,70 Z', luz: 'M308,28 L314,48 M340,18 L340,40 M372,28 L366,48', anchoLuz: 4, borde: L4 })}
      <path d="M298,60 L382,60" stroke="#b45309" stroke-width="5"/><circle cx="340" cy="48" r="6" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/><circle cx="318" cy="52" r="4" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.5"/><circle cx="362" cy="52" r="4" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.5"/><circle cx="338" cy="46" r="2" fill="#fff" opacity=".8"/></g>`,
  },
  astronauta: {
    color: `#f1f5f9`,
    arriba: 30,
    detras: `
      <!-- mochila con tubos -->
      ${forma('M124,262 h172 a22,22 0 0 1 22,22 v120 a22,22 0 0 1 -22,22 h-172 a22,22 0 0 1 -22,-22 v-120 a22,22 0 0 1 22,-22 Z', '#9ca3af', { sombra: 'M60,330 L360,330 L360,460 L60,460 Z', luz: 'M130,274 L290,274', anchoLuz: 8 })}
      ${miembro([[112, 300], [92, 340], [110, 376]], 14, 12, '#e5e7eb', { sombra: false })} ${miembro([[308, 300], [328, 340], [310, 376]], 14, 12, '#e5e7eb', { sombra: false })}
      <!-- piernas y botas -->
      ${piernas('#f8fafc', { x0: 172, x1: 248 })}
      <path d="M156,414 h32 M232,414 h32" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
      ${[[166, 1], [254, -1]].map(([x, s]) => `<g transform="translate(${x},440) scale(${s},1)">${forma('M-26,-10 C-26,-20 -14,-22 0,-22 C14,-22 26,-20 26,-10 L30,8 C32,16 26,20 18,20 L-20,20 C-28,20 -32,14 -30,8 Z', '#6b7280', { sombra: 'M-40,2 L40,2 L40,30 L-40,30 Z', luz: 'M-14,-14 C-4,-16 6,-16 14,-14', anchoLuz: 6, borde: L4 })}<path d="M-30,10 C-10,13 14,13 30,10" fill="none" stroke="#374151" stroke-width="4"/></g>`).join('')}
      <!-- traje -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M132,330 C170,342 250,342 290,330" fill="none" stroke="#cbd5e1" stroke-width="4"/><path d="M140,392 C180,402 240,402 282,392" fill="none" stroke="#cbd5e1" stroke-width="4"/>' })}
      <!-- panel del pecho y parche -->
      ${forma('M176,346 h68 a8,8 0 0 1 8,8 v34 a8,8 0 0 1 -8,8 h-68 a8,8 0 0 1 -8,-8 v-34 a8,8 0 0 1 8,-8 Z', '#d1d5db', { sombra: 'M160,370 L260,370 L260,400 L160,400 Z', borde: L4 })}
      <circle cx="192" cy="366" r="7" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/><circle cx="210" cy="366" r="7" fill="#facc15" stroke="#854d0e" stroke-width="1.5"/><circle cx="228" cy="366" r="7" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.5"/><circle cx="190" cy="364" r="2" fill="#fff" opacity=".8"/><circle cx="208" cy="364" r="2" fill="#fff" opacity=".8"/><circle cx="226" cy="364" r="2" fill="#fff" opacity=".8"/>
      <path d="M186,386 h48" stroke="#6b7280" stroke-width="3" stroke-linecap="round"/>
      <circle cx="150" cy="322" r="16" fill="#1d4ed8" ${L4}/><circle cx="150" cy="324" r="5" fill="#fff"/><circle cx="144" cy="317" r="2.4" fill="#fff"/><circle cx="150" cy="315" r="2.4" fill="#fff"/><circle cx="156" cy="317" r="2.4" fill="#fff"/><path d="M140,314 a14,14 0 0 1 16,-6" fill="none" stroke="#93c5fd" stroke-width="2" opacity=".8"/>
      <!-- brazos: uno saludando, otro abajo; guantes naranja -->
      ${miembro([[132, 290], [96, 330], [92, 372]], 40, 32, '#f8fafc')}
      <path d="M104,330 l14,8" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
      ${patita(90, 384, 22, 0, '#fb923c')}
      ${miembro([[292, 290], [346, 262], [360, 212]], 40, 32, '#f8fafc', { lado: 1 })}
      <path d="M330,262 l12,-10" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
      ${patita(362, 200, 22, 180, '#fb923c')}
      <!-- estrellitas -->
      ${estrella(30, 60, 14)} ${estrella(396, 300, 10)} ${estrella(386, 110, 6, '#fff')}`,
    delante: `
      <!-- casco de cristal y cuello -->
      <ellipse cx="210" cy="142" rx="178" ry="158" fill="url(#cristal)" stroke="#e5e7eb" stroke-width="10"/>
      <ellipse cx="210" cy="142" rx="178" ry="158" fill="none" stroke="#151515" stroke-width="3"/>
      <ellipse cx="210" cy="142" rx="166" ry="146" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>
      <path d="M86,86 C106,48 148,22 196,16" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".85"/><path d="M70,130 C72,116 76,104 82,96" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>
      ${forma('M92,280 C130,308 290,308 328,280 L324,302 C290,326 130,326 96,302 Z', '#d1d5db', { sombra: 'M80,296 L340,296 L340,340 L80,340 Z', luz: 'M120,292 C180,300 240,300 300,292', anchoLuz: 5 })}
      ${[120, 165, 210, 255, 300].map(x => `<circle cx="${x}" cy="${304 - Math.abs(x - 210) * .08}" r="4" fill="#9ca3af" stroke="#151515" stroke-width="2"/>`).join('')}`,
  },
  sirena: {
    color: `${PIEL}`,
    detras: `
      <!-- burbujas -->
      ${[[44, 120, 10], [30, 160, 6], [390, 90, 8], [60, 70, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#bae6fd" opacity=".9" ${L4}/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .3}" fill="#fff"/>`).join('')}
      <!-- aleta caudal (detrás de la cola) -->
      ${forma('M346,350 C352,318 386,300 408,312 C398,334 382,350 362,360 C390,364 408,386 406,410 C382,410 356,396 342,374 Z', '#2dd4bf', { sombra: 'M330,370 L420,370 L420,420 L330,420 Z', luz: 'M362,324 C376,316 390,316 398,320', anchoLuz: 5, dentro: '<path d="M352,352 L394,320 M352,364 L392,400 M356,358 L404,344 M350,370 L402,384" stroke="#0f766e" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>' })}
      <!-- cola de escamas con brillo -->
      ${forma('M136,338 C122,386 142,434 206,446 C270,458 326,440 350,398 C360,382 364,366 366,350 L340,340 C336,360 330,380 310,400 C282,428 232,422 212,398 C194,380 196,356 284,338 Z', '#2dd4bf', { sombra: 'M100,380 C160,440 260,450 330,420 L330,470 L100,470 Z M120,330 L160,330 C150,360 150,390 170,410 L120,410 Z', opSombra: .22, luz: 'M300,352 C312,372 308,392 294,408', anchoLuz: 8, dentro: '<path d="M100,330 L380,330 L380,460 L100,460 Z" fill="url(#escamas)" opacity=".75"/>' })}
      <!-- torso y brazos -->
      ${forma('M150,262 C178,246 242,246 270,262 C284,300 282,328 272,350 L148,350 C138,328 136,300 150,262 Z', PIEL, { luz: 'M262,290 C270,310 270,330 264,346', anchoLuz: 8 })}
      <!-- cinturón de alga -->
      ${forma('M136,332 C170,346 250,346 284,332 L288,350 C250,366 170,366 132,350 Z', '#eab308', { sombra: 'M120,348 L300,348 L300,380 L120,380 Z', luz: 'M150,340 C200,350 240,350 272,340', anchoLuz: 4, borde: L4 })}
      <!-- top de conchas -->
      ${[[190, 1], [230, -1]].map(([x, s]) => `<g transform="translate(${x},306) scale(${s},1)">${forma('M-20,0 C-22,-16 -10,-26 0,-26 C10,-26 22,-16 20,0 Z', '#f0abfc', { sombra: 'M-30,-6 L30,-6 L30,10 L-30,10 Z', opSombra: .18, luz: 'M-10,-14 C-6,-20 2,-22 8,-18', anchoLuz: 4, borde: L4 })}<path d="M-8,0 l-6,-14 M0,0 l0,-18 M8,0 l6,-14" stroke="#a21caf" stroke-width="2.5" stroke-linecap="round"/></g>`).join('')}
      <path d="M174,306 C190,296 230,296 246,306" fill="none" stroke="#151515" stroke-width="3"/>
      ${miembro([[150, 288], [112, 322], [96, 368]], 34, 26, PIEL)}
      ${patita(92, 380, 20, 20)}
      ${miembro([[270, 288], [310, 310], [338, 292]], 34, 26, PIEL, { lado: 1 })}
      ${patita(348, 282, 20, 160)}
      <!-- estrella de mar en la pata -->
      <g transform="rotate(-20 360 266)">${forma('M360,236 l8,20 l22,2 l-17,13 l6,21 l-19,-12 l-19,12 l6,-21 l-17,-13 l22,-2 Z', '#fb923c', { sombra: 'M330,266 L400,266 L400,300 L330,300 Z', luz: 'M352,250 L362,248', anchoLuz: 4, borde: L4, dentro: '<circle cx="360" cy="262" r="2" fill="#c2410c"/><circle cx="360" cy="250" r="1.6" fill="#c2410c"/><circle cx="370" cy="270" r="1.6" fill="#c2410c"/><circle cx="350" cy="270" r="1.6" fill="#c2410c"/>' })}</g>`,
  },
  superheroina: {
    color: `#2563eb`,
    detras: `
      <!-- capa con pliegues -->
      ${forma('M124,258 C86,330 48,400 28,452 C78,436 110,454 150,440 C190,454 230,440 270,452 C310,440 352,458 402,440 C382,390 342,320 296,258 Z', '#dc2626', { sombra: 'M60,250 L150,250 C120,320 100,380 90,460 L20,460 Z M250,300 C290,380 330,420 400,460 L420,460 L420,300 Z', opSombra: .22, luz: 'M300,300 C330,350 350,390 366,430', anchoLuz: 7, dentro: '<path d="M150,290 C116,370 96,420 86,446 M210,300 L208,446 M274,296 C306,370 330,420 346,446" fill="none" stroke="#9f1239" stroke-width="3" opacity=".6"/>' })}
      <!-- piernas, botas -->
      ${piernas('#2563eb')}
      ${[[166, 1], [254, -1]].map(([x, s]) => `<g transform="translate(${x},440) scale(${s},1)">${forma('M-24,-18 C-24,-26 -12,-28 0,-28 C12,-28 24,-26 24,-18 L28,8 C30,16 24,20 16,20 L-20,20 C-28,20 -30,14 -28,8 Z', '#dc2626', { sombra: 'M-40,0 L40,0 L40,30 L-40,30 Z', luz: 'M-12,-20 C-4,-22 6,-22 14,-20', anchoLuz: 6, borde: L4 })}<path d="M-26,-18 C-10,-10 12,-10 26,-18" fill="none" stroke="#fde047" stroke-width="4"/></g>`).join('')}
      <!-- traje con emblema y cinturón -->
      ${forma(TORSO, '#2563eb', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M210,300 L250,322 L242,366 L210,386 L178,366 L170,322 Z', '#facc15', { sombra: 'M160,340 L260,340 L260,400 L160,400 Z', luz: 'M186,322 L210,310', anchoLuz: 5, borde: L4 })}
      <text x="210" y="360" font-family="Arial Black, Arial, sans-serif" font-size="34" font-weight="900" fill="#dc2626" text-anchor="middle">B</text>
      ${forma('M126,394 L294,394 L292,412 L128,412 Z', '#facc15', { sombra: 'M100,404 L320,404 L320,420 L100,420 Z', borde: L4 })}
      <rect x="196" y="392" width="28" height="22" rx="4" fill="#fde68a" ${L4}/>
      <!-- brazo en la cadera y brazo en alto, guantes rojos -->
      ${miembro([[130, 292], [96, 340], [132, 370]], 38, 30, '#2563eb')}
      ${patita(136, 376, 20, -70, '#dc2626')}
      ${miembro([[292, 288], [338, 240], [350, 186]], 38, 30, '#2563eb', { lado: 1 })}
      <path d="M322,254 l16,12" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
      ${patita(352, 172, 24, 180, '#dc2626')}`,
    delante: `
      <!-- antifaz -->
      ${forma('M172,92 C190,66 250,72 262,86 C276,72 330,64 344,86 C350,104 338,122 316,122 C296,122 278,110 262,104 C246,112 226,124 204,124 C182,122 166,110 172,92 Z M219,96 m-17,0 a17,14 0 1,0 34,0 a17,14 0 1,0 -34,0 Z M307,90 m-16,0 a16,13 0 1,0 32,0 a16,13 0 1,0 -32,0 Z', '#dc2626', { sombra: 'M160,104 L360,96 L360,130 L160,130 Z', luz: 'M186,80 C200,72 220,72 236,78 M276,76 C292,70 314,70 330,78', anchoLuz: 4, borde: L4 }).replace('<path d=', '<path fill-rule="evenodd" d=').replace('<clipPath', '<clipPath clip-rule="evenodd"')}`,
  },

  axolote: {
    color: `#f9a8d4`,
    pelo: `
      <!-- branquias a los lados, plumosas -->
      ${[0, 1, 2].map(k => { const y = 100 + k * 40, p = [[110, y + 14], [78, y + 2], [52, y + 4 + k * 4], [28, y - 8 + k * 8]]; return [[82, 2], [62, 4], [44, k * 3 - 2], [34, k * 6 - 8]].map(([x, dy]) => `<circle cx="${x}" cy="${y + dy - 10}" r="7" fill="#ec4899" ${L4}/><circle cx="${x + 3}" cy="${y + dy + 10}" r="6" fill="#ec4899" ${L4}/>`).join('') + miembro(p, 14, 8, '#f472b6', { lado: 1 }); }).join('')}
      ${[0, 1, 2].map(k => { const y = 40 + k * 38, p = [[328, y + 16], [358, y + 4], [382, y + 2 + k * 4], [404, y - 10 + k * 8]]; return [[356, 4], [376, 4], [392, k * 3 - 2], [402, k * 6 - 8]].map(([x, dy]) => `<circle cx="${x}" cy="${y + dy - 10}" r="7" fill="#ec4899" ${L4}/><circle cx="${x - 3}" cy="${y + dy + 10}" r="6" fill="#ec4899" ${L4}/>`).join('') + miembro(p, 14, 8, '#f472b6', { lado: 1 }); }).join('')}`,
    detras: `
      ${sentada('#f9a8d4', {
        barriga: '#fdf2f8',
        cola: forma('M270,402 C320,440 388,428 404,370 C412,340 404,318 390,316 C390,350 350,392 296,384 Z', '#fbcfe8', { sombra: 'M260,400 L420,400 L420,460 L260,460 Z', opSombra: .12, luz: 'M330,420 C360,420 384,400 394,370', anchoLuz: 5, borde: 'stroke="#151515" stroke-width="4" stroke-linejoin="round"' }) + miembro([[266, 398], [320, 418], [372, 392], [388, 350]], 36, 12, '#f9a8d4', { lado: -1 }),
        pies: [[114, 442, -1], [306, 442, 1]].map(([x, y, s]) => `<g transform="translate(${x},${y})">${[-15, -5, 5, 15].map(d => miembro([[0, 0], [s * 24, d]], 12, 9, '#f9a8d4', { luz: false })).join('')}<circle r="18" fill="#f9a8d4"/><circle r="18" fill="none" ${L}/><ellipse cx="-4" cy="-6" rx="7" ry="3.5" fill="#fff" opacity=".45"/></g>`).join(''),
        manos: [[150, 404, -1], [270, 404, 1]].map(([x, y, s]) => `<g transform="translate(${x},${y})">${[-15, -5, 5, 15].map(d => miembro([[0, 0], [d * .8, 24]], 11, 8, '#f9a8d4', { luz: false })).join('')}<circle r="17" fill="#f9a8d4"/><circle r="17" fill="none" ${L}/><ellipse cx="-4" cy="-6" rx="7" ry="3.5" fill="#fff" opacity=".45"/></g>`).join(''),
        dentro: '<circle cx="146" cy="326" r="4" fill="#db2777"/><circle cx="276" cy="330" r="4" fill="#db2777"/><circle cx="130" cy="366" r="3" fill="#db2777"/><circle cx="296" cy="372" r="3" fill="#db2777"/>' })}
      ${estrella(24, 300, 10)}`,
  },
  reno: {
    color: `#a8692e`,
    pelo: `
      <!-- cuernos con volumen -->
      ${[[[152, 44], [134, 6], [118, -24], [100, -48]], [[292, 36], [312, -2], [330, -24], [346, -48]]].map(p => miembro(p, 22, 12, '#b07a3a', { lado: p[0][0] < 210 ? 1 : -1 })).join('')}
      ${[[[132, 6], [110, -4], [92, 0]], [[118, -22], [122, -40], [130, -52]], [[314, -2], [336, -10], [354, -4]], [[328, -22], [322, -40], [314, -52]]].map(p => miembro(p, 14, 8, '#b07a3a')).join('')}`,
    arriba: 50,
    detras: `
      ${sentada('#a8692e', {
        barriga: '#fdf0d5',
        cola: forma('M286,372 C306,352 332,356 334,378 C334,396 314,404 300,394 Z', '#fdf0d5', { sombra: 'M280,386 L340,386 L340,410 L280,410 Z', opSombra: .15, borde: L4 }),
        pies: [[114, 442, -1], [306, 442, 1]].map(([x, y, s]) => `<g transform="translate(${x},${y})">${forma('M-26,-10 C-26,-20 -14,-24 0,-24 C14,-24 26,-20 26,-10 L26,6 C26,16 14,20 0,20 C-14,20 -26,16 -26,6 Z', '#3f2a14', { sombra: 'M-30,2 L30,2 L30,30 L-30,30 Z', luz: 'M-14,-16 C-6,-18 6,-18 14,-16', anchoLuz: 5, colorLuz: '#a16207', opLuz: .8, borde: L4 })}<path d="M0,-22 L0,16" stroke="#151515" stroke-width="3"/></g>`).join(''),
        manos: [[150, 404, -1], [270, 404, 1]].map(([x, y, s]) => `<g transform="translate(${x},${y})">${forma('M-20,-10 C-20,-18 -10,-22 0,-22 C10,-22 20,-18 20,-10 L20,6 C20,14 10,18 0,18 C-10,18 -20,14 -20,6 Z', '#3f2a14', { sombra: 'M-30,2 L30,2 L30,30 L-30,30 Z', luz: 'M-10,-14 C-4,-16 4,-16 10,-14', anchoLuz: 4, colorLuz: '#a16207', opLuz: .8, borde: L4 })}<path d="M0,-20 L0,14" stroke="#151515" stroke-width="3"/></g>`).join('') })}
      <!-- collar con cascabel -->
      ${forma('M118,284 C160,316 260,316 302,284 L310,302 C260,338 160,338 110,302 Z', '#dc2626', { sombra: 'M100,300 L320,300 L320,350 L100,350 Z', luz: 'M140,296 C180,312 240,312 280,296', anchoLuz: 5, borde: L4 })}
      <circle cx="210" cy="334" r="17" fill="#f59e0b" ${L4}/><circle cx="210" cy="334" r="17" fill="none" stroke="#b45309" stroke-width="3" stroke-dasharray="4 50" transform="rotate(120 210 334)"/><path d="M198,338 h24 M210,338 v9" stroke="#151515" stroke-width="3" stroke-linecap="round"/><circle cx="204" cy="328" r="4" fill="#fde68a"/>
      ${estrella(30, 120, 14)} ${estrella(392, 250, 9)}`,
    delante: `
      <circle cx="320" cy="154" r="46" fill="url(#halo)"/>
      <circle cx="320" cy="154" r="27" fill="url(#naricita)" ${L4}/>
      <ellipse cx="311" cy="145" rx="8" ry="5.5" fill="#fff" opacity=".85"/>`,
  },
  unicornio: {
    color: `#fdfbff`,
    pelo: `
      <!-- crin arcoíris en cinta ondulada, acabada en punta -->
      ${cinta([[196, -10], [120, 30], [84, 110], [96, 190], [60, 262]], 92, 10, ['#fda4af', '#fdba74', '#fde68a', '#86efac', '#93c5fd', '#c4b5fd'])}
      ${cinta([[206, -22], [150, 0], [110, 56], [116, 120]], 56, 8, ['#fda4af', '#fdba74', '#fde68a', '#86efac', '#93c5fd', '#c4b5fd'])}`,
    arriba: 50,
    detras: `
      ${sentada('#fdfbff', {
        barriga: '#f3e8ff',
        cola: cinta([[280, 390], [340, 420], [396, 380], [400, 320]], 56, 8, ['#c4b5fd', '#93c5fd', '#86efac', '#fde68a', '#fdba74', '#fda4af']),
        pies: [[114, 442], [306, 442]].map(([x, y]) => `<g transform="translate(${x},${y})">${forma('M-26,-10 C-26,-20 -14,-24 0,-24 C14,-24 26,-20 26,-10 L26,6 C26,16 14,20 0,20 C-14,20 -26,16 -26,6 Z', '#c4b5fd', { sombra: 'M-30,2 L30,2 L30,30 L-30,30 Z', luz: 'M-14,-16 C-6,-18 6,-18 14,-16', anchoLuz: 5, borde: L4 })}</g>`).join(''),
        manos: [[150, 404], [270, 404]].map(([x, y]) => `<g transform="translate(${x},${y})">${forma('M-20,-10 C-20,-18 -10,-22 0,-22 C10,-22 20,-18 20,-10 L20,6 C20,14 10,18 0,18 C-10,18 -20,14 -20,6 Z', '#c4b5fd', { sombra: 'M-30,2 L30,2 L30,30 L-30,30 Z', luz: 'M-10,-14 C-4,-16 4,-16 10,-14', anchoLuz: 4, borde: L4 })}</g>`).join(''),
        dentro: estrella(300, 352, 11, '#f9a8d4') + estrella(288, 384, 6, '#f9a8d4') })}
      ${estrella(20, 40, 12)} ${estrella(398, 200, 9)} ${estrella(40, 380, 7)}`,
    delante: `
      <!-- cuerno dorado con espiral -->
      ${forma('M226,46 L250,-48 L262,40 C252,46 236,48 226,46 Z', '#f59e0b', { sombra: 'M220,-60 L246,-60 L236,60 L220,60 Z', opSombra: .25, luz: 'M250,-36 L258,30', anchoLuz: 4, borde: L4, dentro: '<path d="M230,24 C244,28 254,26 260,20 M236,2 C246,6 254,4 258,0 M240,-18 C248,-15 252,-16 256,-20 M244,-34 C250,-32 252,-33 254,-36" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>' })}
      ${estrella(274, -34, 8, '#fff')} ${estrella(216, -20, 5, '#fff')}`,
  },
  chef: {
    color: `#f1f5f9`,
    arriba: 50,
    detras: `
      <!-- sartén con croqueta volando -->
      ${miembro([[292, 292], [338, 300], [360, 290]], 36, 28, '#f8fafc', { lado: 1 })}
      <g transform="rotate(-18 372 284)">${forma('M358,278 h54 a6,6 0 0 1 6,6 v2 a6,6 0 0 1 -6,6 h-54 Z', '#78350f', { sombra: 'M350,284 L420,284 L420,300 L350,300 Z', luz: 'M364,282 h40', anchoLuz: 3, borde: L4 })}</g>
      <g transform="rotate(-18 398 266)">${forma('M366,262 C366,250 430,250 430,262 C430,272 418,278 398,278 C378,278 366,272 366,262 Z', '#374151', { sombra: 'M360,266 L440,266 L440,290 L360,290 Z', opSombra: .4, luz: 'M376,258 C388,254 408,254 420,258', anchoLuz: 4, borde: L4 })}<ellipse cx="398" cy="262" rx="26" ry="6" fill="#1f2937"/></g>
      ${croqueta(390, 196, 28, 22)}
      <path d="M368,226 q-4,-10 0,-18 M402,230 q6,-10 2,-20" fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      ${patita(364, 288, 20, 180)}
      <!-- pantalón de cuadros y zuecos -->
      ${piernas('#1f2937')}
      ${[[166, 1], [254, -1]].map(([x, s]) => `<g transform="translate(${x},444) scale(${s},1)">${forma('M-26,-8 C-26,-18 -8,-20 6,-18 C22,-14 32,-6 32,4 L32,10 C32,14 28,16 22,16 L-22,16 C-28,16 -30,8 -28,2 Z', '#f8fafc', { sombra: 'M-34,2 L40,2 L40,24 L-34,24 Z', luz: 'M-16,-12 C-6,-14 4,-14 12,-11', anchoLuz: 5, borde: L4 })}<path d="M-28,8 C-10,12 18,12 32,8" fill="none" stroke="#9ca3af" stroke-width="3"/></g>`).join('')}
      ${forma('M148,396 L272,396 L280,436 L218,438 L210,422 L202,438 L140,436 Z', '#f8fafc', { sombra: 'M120,414 L300,414 L300,450 L120,450 Z', opSombra: .25, dentro: '<path d="M120,380 L300,380 L300,450 L120,450 Z" fill="url(#cuadros)"/>' })}
      <!-- chaqueta de cocinera cruzada -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M156,262 L252,404" stroke="#cbd5e1" stroke-width="3"/><path d="M126,300 C150,306 170,304 180,296" fill="none" stroke="#cbd5e1" stroke-width="3"/>' })}
      ${[310, 340, 370].map(y => `<circle cx="${190 + (y - 300) / 4}" cy="${y}" r="6" fill="#cbd5e1" ${L4}/><circle cx="${188 + (y - 300) / 4}" cy="${y - 2}" r="2" fill="#fff"/><circle cx="${238 + (y - 300) / 4}" cy="${y}" r="6" fill="#cbd5e1" ${L4}/><circle cx="${236 + (y - 300) / 4}" cy="${y - 2}" r="2" fill="#fff"/>`).join('')}
      <!-- brazo izquierdo con cuchara de palo -->
      ${miembro([[128, 290], [100, 330], [112, 372]], 36, 28, '#f8fafc')}
      <g transform="rotate(-30 112 372)">${forma('M106,306 h12 v70 h-12 Z', '#b45309', { sombra: 'M100,300 L108,300 L108,400 L100,400 Z', borde: L4 })}${forma('M112,276 C128,276 130,312 112,312 C94,312 96,276 112,276 Z', '#d97706', { sombra: 'M90,296 L140,296 L140,320 L90,320 Z', luz: 'M106,284 C112,282 118,284 120,290', anchoLuz: 4, borde: L4 })}</g>
      ${patita(112, 380, 20, 0)}
      <!-- pañuelo rojo anudado -->
      ${forma('M152,266 L268,266 L216,322 Z', '#dc2626', { sombra: 'M140,280 L280,280 L280,340 L140,340 Z', luz: 'M170,272 L250,272', anchoLuz: 4, borde: L4 })}
      <circle cx="210" cy="276" r="8" fill="#b91c1c" ${L4}/>`,
    delante: `
      <!-- gorro de chef con volumen -->
      ${[[150, -2, 32], [198, -30, 38], [254, -28, 36], [302, 0, 30]].map(([x, y, r]) => forma(`M${x - r},${y} a${r},${r} 0 1 1 ${2 * r},0 a${r},${r} 0 1 1 ${-2 * r},0 Z`, '#fff', { sombra: `M${x - r - 10},${y + r * .3} L${x + r + 10},${y + r * .3} L${x + r + 10},${y + r + 10} L${x - r - 10},${y + r + 10} Z`, opSombra: .14, luz: `M${x - r * .5},${y - r * .6} C${x - r * .2},${y - r * .78} ${x + r * .2},${y - r * .78} ${x + r * .5},${y - r * .6}`, anchoLuz: 6, borde: L4 })).join('')}
      <ellipse cx="226" cy="-4" rx="84" ry="30" fill="#fff"/>
      ${forma('M124,46 C170,28 270,18 320,32 L322,2 C270,-12 170,-6 124,12 Z', '#f8fafc', { sombra: 'M110,30 L330,20 L330,60 L110,60 Z', opSombra: .14, luz: 'M140,16 C190,2 260,-2 300,6', anchoLuz: 5, borde: L4 })}
      <path d="M134,30 C180,16 266,10 314,20" fill="none" stroke="#e5e7eb" stroke-width="4"/>`,
  },
  pirata: {
    color: `#1f2937`,
    arriba: 50,
    detras: `
      <!-- sable con guarda -->
      ${forma('M352,238 C382,206 398,166 400,120 C386,158 366,192 340,222 Z', '#e5e7eb', { sombra: 'M330,200 L420,200 L420,260 L330,260 Z', opSombra: .2, luz: 'M366,196 C380,178 390,158 394,136', anchoLuz: 3, borde: L4 })}
      <g transform="rotate(-42 346 236)">${forma('M324,230 h44 a6,6 0 0 1 6,6 v2 a6,6 0 0 1 -6,6 h-44 Z', '#f59e0b', { sombra: 'M320,236 L380,236 L380,250 L320,250 Z', borde: L4 })}</g>
      ${miembro([[292, 290], [334, 282], [350, 248]], 36, 28, '#f1f5f9', { lado: 1, dentro: '<path d="M300,276 l34,-6 M300,296 l40,-8 M332,250 l20,-4" stroke="#dc2626" stroke-width="9"/>' })}
      ${patita(352, 240, 19, 170)}
      <!-- piernas: una de madera, otra con bota -->
      ${miembro([[176, 398], [172, 434]], 38, 32, '#7c2d12')}
      <g transform="translate(166,444)">${forma('M-26,-10 C-26,-20 -12,-24 0,-24 C14,-24 26,-20 26,-10 L34,8 C36,16 30,20 22,20 L-22,20 C-30,20 -32,14 -30,8 Z', '#1f2937', { sombra: 'M-40,0 L40,0 L40,30 L-40,30 Z', opSombra: .35, luz: 'M-12,-16 C-4,-18 6,-18 14,-16', anchoLuz: 5, borde: L4 })}<path d="M-28,-8 C-10,-2 12,-2 28,-8" fill="none" stroke="#78350f" stroke-width="4"/><path d="M-30,10 C-10,14 14,14 32,10" fill="none" stroke="#4b5563" stroke-width="3"/></g>
      ${miembro([[246, 400], [250, 452]], 20, 14, '#b45309', { dentro: '<path d="M244,410 l0,36 M252,414 l0,30" stroke="#78350f" stroke-width="2" opacity=".7"/>' })}
      <path d="M232,404 L262,404" stroke="#151515" stroke-width="5" stroke-linecap="round"/>
      <!-- camiseta de rayas, chaleco y fajín -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 8, dentro: '<path d="M90,250 L340,250 L340,420 L90,420 Z" fill="url(#rayas)"/>' })}
      ${forma('M116,262 C128,320 134,370 138,412 L178,412 C172,340 166,300 164,254 Z', '#1f2937', { sombra: 'M100,330 L190,330 L190,420 L100,420 Z', opSombra: .35, luz: 'M150,280 C156,320 160,360 164,400', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .6 })}
      ${forma('M304,262 C292,320 286,370 282,412 L242,412 C248,340 254,300 256,254 Z', '#1f2937', { sombra: 'M230,330 L320,330 L320,420 L230,420 Z', opSombra: .35, luz: 'M268,280 C266,320 264,360 262,400', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .6 })}
      <circle cx="158" cy="330" r="5" fill="#f59e0b" ${L4}/><circle cx="156" cy="360" r="5" fill="#f59e0b" ${L4}/>
      ${forma('M126,374 C170,392 250,392 294,374 L296,400 C250,418 170,418 124,400 Z', '#dc2626', { sombra: 'M100,394 L320,394 L320,430 L100,430 Z', luz: 'M150,384 C200,396 240,396 274,384', anchoLuz: 4, borde: L4 })}
      <path d="M126,386 C116,410 110,430 118,446" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M126,386 C116,410 110,430 118,446" fill="none" stroke="#dc2626" stroke-width="7" stroke-linecap="round"/>
      ${miembro([[128, 292], [94, 330], [108, 372]], 36, 28, '#f1f5f9', { dentro: '<path d="M118,300 l-30,10 M110,326 l-22,2 M100,350 l22,-4" stroke="#dc2626" stroke-width="9"/>' })}
      ${patita(112, 380, 19, 0)}
      <!-- monedas -->
      ${[[300, 448], [320, 440], [310, 432], [334, 450]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" fill="#f59e0b" ${L4}/><ellipse cx="${x}" cy="${y - 2}" rx="10" ry="3" fill="#fde68a" opacity=".8"/>`).join('')}`,
    delante: `
      <!-- sombrero de tres picos -->
      ${forma('M96,52 C130,8 176,-4 222,-6 C266,-4 306,4 344,34 C330,-22 284,-52 222,-54 C160,-52 112,-20 96,52 Z', '#111827', { sombra: 'M80,20 L360,10 L360,70 L80,70 Z', opSombra: .4, luz: 'M150,-24 C190,-40 250,-44 300,-28', anchoLuz: 7, colorLuz: '#6b7280', opLuz: .7, borde: L4 })}
      <path d="M100,46 C140,12 186,2 222,0 C262,2 300,10 338,30" fill="none" stroke="#f59e0b" stroke-width="5"/>
      <g transform="translate(222,-24)"><path d="M-14,-10 L14,10 M-14,10 L14,-10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M-9,-2 a9,9 0 1 1 18,0 v5 a9,8 0 0 1 -18,0 Z" fill="#fff"/><circle cx="-3.5" cy="-3" r="2.2" fill="#111827"/><circle cx="3.5" cy="-3" r="2.2" fill="#111827"/></g>
      <!-- parche en el ojo -->
      <path d="M196,72 L120,46 M240,84 L330,52" stroke="#78350f" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="219" cy="96" rx="22" ry="18" fill="#111827" stroke="#4b5563" stroke-width="3"/><ellipse cx="212" cy="88" rx="6" ry="3" fill="#6b7280" opacity=".7"/>`,
  },
  // Regalo para toda la casa (Javier, 2026-12-14)
  noel: {
    color: `#d3202f`,
    arriba: 96,
    detras: `
      <!-- saco detrás: el bulto, remendado -->
      ${forma('M300,292 C282,318 268,352 270,392 C270,432 284,454 316,456 L372,456 C400,454 408,430 404,396 C400,352 388,316 366,292 Z', '#a9743f', {
        sombra: 'M250,290 L292,290 C284,350 290,410 330,436 L410,440 L410,470 L250,470 Z', opSombra: .26, luz: 'M378,324 C390,350 394,384 392,412', anchoLuz: 9, opLuz: .4,
        dentro: '<path d="M318,300 C306,330 300,366 304,404 M350,300 C360,326 364,352 362,376" fill="none" stroke="#7c4f26" stroke-width="4" stroke-linecap="round" opacity=".75"/><path d="M286,424 C312,440 350,444 384,434" fill="none" stroke="#7c4f26" stroke-width="3" stroke-linecap="round" opacity=".55"/>' })}
      <g transform="rotate(9 350 404)">${forma('M332,388 h36 v32 h-36 Z', '#3f8f5b', { sombra: 'M328,404 L372,404 L372,426 L328,426 Z', luz: 'M338,394 h22', anchoLuz: 4, borde: L4 })}<path d="M328,394 h8 M328,406 h8 M328,416 h8 M364,394 h8 M364,406 h8 M364,416 h8 M340,384 v8 M352,384 v8 M340,416 v8 M352,416 v8" stroke="#f8e7c3" stroke-width="3" stroke-linecap="round"/></g>
      <!-- croquetas que se desbordan -->
      ${[[312, 270, -24, 20], [352, 264, 16, 21], [332, 246, -6, 20], [378, 280, 48, 19]].map(a => croqueta(...a)).join('')}
      <!-- boca del saco, doblada hacia fuera -->
      ${forma('M290,286 C302,276 320,290 334,284 C350,278 364,292 380,282 C394,288 390,308 378,310 C362,316 350,304 334,310 C318,316 304,306 292,310 C278,306 278,292 290,286 Z', '#c48d52', { sombra: 'M270,300 L400,298 L400,330 L270,330 Z', luz: 'M298,290 C310,286 320,294 334,290', anchoLuz: 4, borde: L })}
      ${croqueta(392, 316, 72, 18)}
      <!-- pantalón y botas -->
      ${piernas('#c81e2d')}
      ${[[166, 1], [254, -1]].map(([x, s]) => `<g transform="translate(${x},440) scale(${s},1)">${forma('M-24,-22 L22,-22 L22,-4 C36,0 42,8 40,18 C40,22 36,24 30,24 L-22,24 C-28,24 -30,18 -28,8 Z', '#26262c', { sombra: 'M-40,8 L50,8 L50,34 L-40,34 Z', opSombra: .4, luz: 'M2,-14 C2,-4 12,2 24,6', anchoLuz: 5, colorLuz: '#8b8b99', opLuz: .8 })}<path d="M-27,14 C-8,18 18,18 40,14" fill="none" stroke="#5b5b66" stroke-width="3"/></g>`).join('')}
      ${[166, 254].map(x => borrego([[x - 22, 416], [x, 420], [x + 22, 416]], 10, 4)).join('')}
      <!-- chaquetón -->
      ${forma('M116,262 C150,238 270,238 304,262 C326,326 324,374 306,406 L114,406 C96,374 94,326 116,262 Z', '#d92636', { sombra: 'M80,250 L156,250 C136,320 142,376 196,412 L330,412 L330,450 L80,450 Z', opSombra: .26, luz: 'M300,284 C312,318 314,350 306,378', anchoLuz: 10, opLuz: .4,
        dentro: '<path d="M150,342 C156,352 158,362 156,372 M272,338 C264,350 262,360 264,372 M172,288 C164,300 160,312 160,322" fill="none" stroke="#8f1120" stroke-width="4" stroke-linecap="round" opacity=".7"/>' })}
      ${borrego([[214, 292], [216, 330], [214, 372], [214, 398]], 13, 7)}
      <!-- cinturón con hebilla -->
      ${forma('M100,350 C150,372 270,372 320,350 L321,376 C270,398 150,398 102,376 Z', '#2b2b31', { sombra: 'M90,370 L330,370 L330,410 L90,410 Z', opSombra: .5, luz: 'M120,364 C170,382 250,382 300,364', anchoLuz: 4, colorLuz: '#9a9aa8', opLuz: .7 })}
      ${forma('M188,352 h52 a6,6 0 0 1 6,6 v32 a6,6 0 0 1 -6,6 h-52 a6,6 0 0 1 -6,-6 v-32 a6,6 0 0 1 6,-6 Z', '#f5a623', { sombra: 'M176,378 L252,378 L252,402 L176,402 Z', luz: 'M190,358 h44', anchoLuz: 5, opLuz: .7, borde: L4 })}<path d="M196,366 h36 v16 h-36 Z" fill="#2b2b31" ${L4}/><path d="M214,374 h22" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>
      ${borrego([[110, 408], [150, 418], [210, 422], [270, 418], [310, 408]], 13, 10)}
      <!-- brazo que se esconde una croqueta detrás / el otro tapa el saco -->
<!--BRAZO-->      ${miembro([[128, 292], [88, 326], [104, 366]], 42, 32, '#d92636', { opSombra: .28 })}
      ${patita(112, 388, 21, -12)}${borrego([[90, 366], [106, 370], [122, 364]], 10, 4)}<!--FIN-->
      ${miembro([[290, 296], [318, 330], [316, 350]], 42, 32, '#d92636', { lado: 1, opSombra: .28 })}
      ${patita(322, 366, 21, -18)}${borrego([[300, 344], [316, 348], [332, 342]], 10, 4)}
      <!-- pruebas del delito -->
      ${croqueta(62, 446, -16, 18)}
      <g fill="#e59a2a" stroke="#151515" stroke-width="2">${[[98, 452, 4], [90, 440, 3], [42, 430, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,
    delante: `
      <!-- media croqueta en la boca -->
      <g transform="translate(296,206) rotate(14)">
        ${forma('M-20,-13 C-6,-19 14,-20 25,-13 C35,-6 35,10 25,15 C12,21 -6,20 -20,13 C-15,8 -22,4 -16,0 C-22,-4 -15,-8 -20,-13 Z', '#e59a2a', { sombra: 'M-30,4 L40,4 L40,30 L-30,30 Z', luz: 'M-6,-12 C4,-15 14,-14 22,-9', anchoLuz: 5, borde: L4 })}
        <circle cx="4" cy="4" r="2.4" fill="#a16207"/><circle cx="17" cy="-3" r="2.4" fill="#a16207"/><circle cx="19" cy="8" r="2" fill="#a16207"/></g>
      <g fill="#e59a2a" stroke="#151515" stroke-width="2"><circle cx="262" cy="226" r="3.5"/><circle cx="338" cy="232" r="4"/><circle cx="318" cy="244" r="3"/></g>
      ${GORRO_NOEL}`,
  },
  // Árbitra de «¡Elsa, detrás!» (2026-12-15): con pinza en la nariz; «desmayo», la misma sin sentido
  arbitra: { color: '#f8fafc', arriba: 20, detras: `
      ${piernas('#1f2937')}${zapato(160, 444, '#1f2937', { flip: true })}${zapato(260, 444, '#1f2937')}
      ${miembro([[292, 290], [334, 272], [352, 226]], 38, 28, '#f8fafc', { lado: 1, dentro: '<path d="M300,262 l10,44 M324,250 l20,34 M336,236 l30,10" stroke="#1f2937" stroke-width="10"/>' })}
      <g transform="rotate(12 362 186)">${forma('M342,146 h38 a5,5 0 0 1 5,5 v52 a5,5 0 0 1 -5,5 h-38 a5,5 0 0 1 -5,-5 v-52 a5,5 0 0 1 5,-5 Z', '#ef4444', { sombra: 'M330,180 L390,180 L390,214 L330,214 Z', luz: 'M346,154 h26', anchoLuz: 5, borde: L4 })}</g>${patita(356, 216, 20, 176)}
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 9, dentro: '<path d="M134,240 C120,300 122,360 140,420 M172,240 C164,300 164,360 172,420 M210,240 L210,420 M248,240 C256,300 256,360 248,420 M286,240 C300,300 298,360 280,420" fill="none" stroke="#1f2937" stroke-width="17"/>' })}
      ${miembro([[128, 290], [94, 328], [112, 366]], 38, 28, '#f8fafc', { dentro: '<path d="M112,286 l26,28 M84,318 l40,10 M86,350 l38,-8" stroke="#1f2937" stroke-width="10"/>' })}${patita(114, 376, 20, 0)}
      <path d="M160,268 C170,320 200,344 214,350 C236,340 258,312 264,268" fill="none" stroke="#151515" stroke-width="9"/><path d="M160,268 C170,320 200,344 214,350 C236,340 258,312 264,268" fill="none" stroke="#facc15" stroke-width="5"/>
      ${forma('M200,346 h30 a5,5 0 0 1 5,5 v4 h-12 a16,16 0 1 1 -26,-2 Z', '#d1d5db', { sombra: 'M190,366 L240,366 L240,386 L190,386 Z', luz: 'M204,352 h22', anchoLuz: 4, opLuz: .8, borde: L4 })}<circle cx="209" cy="366" r="5" fill="#374151"/>`, delante: `<g transform="translate(317,176) rotate(6) scale(.9)">${forma('M-17,-52 L-3,-52 L2,-4 L-4,34 L-15,34 L-20,-6 Z', '#f2b84b', { sombra: 'M-30,-60 L-12,-60 L-12,40 L-30,40 Z', luz: 'M-6,-46 L-3,-6', anchoLuz: 4, borde: L4 })}${forma('M17,-52 L3,-52 L-2,-4 L4,34 L15,34 L20,-6 Z', '#e29a2c', { sombra: 'M-10,-4 L24,-4 L24,40 L-10,40 Z', luz: 'M12,-46 L14,-8', anchoLuz: 4, borde: L4 })}<path d="M-20,-14 C-8,-20 8,-20 20,-14" fill="none" stroke="#9aa3af" stroke-width="7" stroke-linecap="round"/><path d="M-20,-14 C-8,-20 8,-20 20,-14" fill="none" stroke="#e5e7eb" stroke-width="3" stroke-linecap="round"/></g>` },
  desmayo: { color: '#f8fafc', arriba: 20, detras: `
      ${piernas('#1f2937')}${zapato(160, 444, '#1f2937', { flip: true })}${zapato(260, 444, '#1f2937')}
      ${miembro([[292, 290], [334, 272], [352, 226]], 38, 28, '#f8fafc', { lado: 1, dentro: '<path d="M300,262 l10,44 M324,250 l20,34 M336,236 l30,10" stroke="#1f2937" stroke-width="10"/>' })}
      <g transform="rotate(12 362 186)">${forma('M342,146 h38 a5,5 0 0 1 5,5 v52 a5,5 0 0 1 -5,5 h-38 a5,5 0 0 1 -5,-5 v-52 a5,5 0 0 1 5,-5 Z', '#ef4444', { sombra: 'M330,180 L390,180 L390,214 L330,214 Z', luz: 'M346,154 h26', anchoLuz: 5, borde: L4 })}</g>${patita(356, 216, 20, 176)}
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 9, dentro: '<path d="M134,240 C120,300 122,360 140,420 M172,240 C164,300 164,360 172,420 M210,240 L210,420 M248,240 C256,300 256,360 248,420 M286,240 C300,300 298,360 280,420" fill="none" stroke="#1f2937" stroke-width="17"/>' })}
      ${miembro([[128, 290], [94, 328], [112, 366]], 38, 28, '#f8fafc', { dentro: '<path d="M112,286 l26,28 M84,318 l40,10 M86,350 l38,-8" stroke="#1f2937" stroke-width="10"/>' })}${patita(114, 376, 20, 0)}
      <path d="M160,268 C170,320 200,344 214,350 C236,340 258,312 264,268" fill="none" stroke="#151515" stroke-width="9"/><path d="M160,268 C170,320 200,344 214,350 C236,340 258,312 264,268" fill="none" stroke="#facc15" stroke-width="5"/>
      ${forma('M200,346 h30 a5,5 0 0 1 5,5 v4 h-12 a16,16 0 1 1 -26,-2 Z', '#d1d5db', { sombra: 'M190,366 L240,366 L240,386 L190,386 Z', luz: 'M204,352 h22', anchoLuz: 4, opLuz: .8, borde: L4 })}<circle cx="209" cy="366" r="5" fill="#374151"/>`, delante: `<g transform="translate(317,176) rotate(6) scale(.9)">${forma('M-17,-52 L-3,-52 L2,-4 L-4,34 L-15,34 L-20,-6 Z', '#f2b84b', { sombra: 'M-30,-60 L-12,-60 L-12,40 L-30,40 Z', luz: 'M-6,-46 L-3,-6', anchoLuz: 4, borde: L4 })}${forma('M17,-52 L3,-52 L-2,-4 L4,34 L15,34 L20,-6 Z', '#e29a2c', { sombra: 'M-10,-4 L24,-4 L24,40 L-10,40 Z', luz: 'M12,-46 L14,-8', anchoLuz: 4, borde: L4 })}<path d="M-20,-14 C-8,-20 8,-20 20,-14" fill="none" stroke="#9aa3af" stroke-width="7" stroke-linecap="round"/><path d="M-20,-14 C-8,-20 8,-20 20,-14" fill="none" stroke="#e5e7eb" stroke-width="3" stroke-linecap="round"/></g>
      ${[[219, 96, 22], [302, 90, 17]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r + 4}" ry="${r}" fill="#2b2b2e"/><path d="M${x - r * .6},${y - r * .6} L${x + r * .6},${y + r * .6} M${x + r * .6},${y - r * .6} L${x - r * .6},${y + r * .6}" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`).join('')}
      <path d="M262,212 C262,250 292,254 294,216 Z" fill="#f48a98" ${L4}/>` },
  presentadora: {
    color: `${PIEL}`,
    arriba: 10,
    detras: `
      <!-- brazo izquierdo saludando al público -->
      ${miembro([[136, 290], [96, 258], [88, 206]], 38, 30, '#7c3aed', { lado: 1, dentro: '<path d="M60,180 L160,180 L160,320 L60,320 Z" fill="url(#lentejuelas)" opacity=".55"/>' })}
      <path d="M96,216 l-10,-10" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      ${patita(86, 192, 21, 180)}
      <!-- piernas con zapatos de charol -->
      ${piernas('#1e1b4b', { x0: 182, x1: 238 })}
      ${[[170, 1], [250, -1]].map(([x, s]) => `<g transform="translate(${x},446) scale(${s},1)">${forma('M-24,-6 C-24,-16 -8,-18 4,-16 C16,-13 30,-6 32,4 L32,8 C32,12 28,14 22,14 L-20,14 C-26,14 -28,8 -26,2 Z', '#111', { sombra: 'M-30,2 L40,2 L40,20 L-30,20 Z', luz: 'M-14,-10 C-6,-13 4,-13 12,-10', anchoLuz: 5, colorLuz: '#fff', opLuz: .6, borde: L4 })}</g>`).join('')}
      <!-- chaqueta de lentejuelas -->
      ${forma('M136,262 C168,242 252,242 284,262 C300,312 292,364 272,412 L148,412 C128,364 120,312 136,262 Z', '#6d28d9', { sombra: 'M100,250 L170,250 C156,320 160,372 200,420 L320,420 L320,460 L100,460 Z', luz: 'M282,290 C292,322 292,356 284,388', anchoLuz: 8, dentro: '<path d="M100,240 L320,240 L320,420 L100,420 Z" fill="url(#lentejuelas)" opacity=".55"/>' })}
      <!-- camisa y solapas -->
      ${forma('M184,252 L210,340 L236,252 Z', '#fff', { sombra: 'M170,300 L250,300 L250,350 L170,350 Z', opSombra: .1, borde: L4 })}
      ${forma('M178,252 L210,344 L170,304 L182,288 L164,268 Z', '#f59e0b', { sombra: 'M150,290 L220,290 L220,350 L150,350 Z', luz: 'M174,266 L190,300', anchoLuz: 4, borde: L4 })}
      ${forma('M242,252 L210,344 L250,304 L238,288 L256,268 Z', '#f59e0b', { sombra: 'M200,290 L270,290 L270,350 L200,350 Z', luz: 'M246,266 L230,300', anchoLuz: 4, borde: L4 })}
      <circle cx="210" cy="360" r="6" fill="#f59e0b" ${L4}/><circle cx="210" cy="386" r="6" fill="#f59e0b" ${L4}/><circle cx="208" cy="358" r="2" fill="#fff"/><circle cx="208" cy="384" r="2" fill="#fff"/>
      <!-- brillos de las lentejuelas -->
      <g fill="#fff" opacity=".9">${estrella(158, 300, 5, '#fff')}${estrella(266, 322, 5, '#fff')}${estrella(170, 376, 4, '#fff')}${estrella(256, 384, 4, '#fff')}${estrella(148, 340, 3, '#fff')}${estrella(274, 356, 3, '#fff')}</g>
      <!-- destellos de plató -->
      ${estrella(40, 320, 10)} ${estrella(388, 140, 10)} ${estrella(372, 360, 7)}`,
    delante: `
      <!-- pajarita (asoma bajo la barbilla) -->
      <g transform="translate(204,258) rotate(-6)">${forma('M0,0 L-28,-14 L-28,16 Z M0,0 L28,-14 L28,16 Z', '#e11d48', { sombra: 'M-40,4 L40,4 L40,30 L-40,30 Z', luz: 'M-22,-8 L-8,-2 M22,-8 L8,-2', anchoLuz: 3, borde: L4 })}<circle cx="0" cy="1" r="8" fill="#be123c" ${L4}/><circle cx="-2" cy="-2" r="2.5" fill="#fff" opacity=".7"/></g>
      <!-- brazo derecho con el micrófono -->
      ${miembro([[290, 294], [330, 290], [346, 258]], 38, 30, '#7c3aed', { lado: 1, dentro: '<path d="M270,230 L380,230 L380,330 L270,330 Z" fill="url(#lentejuelas)" opacity=".55"/>' })}
      <g transform="rotate(-18 337 235)">${forma('M331,206 h13 a6,6 0 0 1 6,6 v52 a6,6 0 0 1 -6,6 h-13 a6,6 0 0 1 -6,-6 v-52 a6,6 0 0 1 6,-6 Z', '#1f2937', { sombra: 'M320,200 L334,200 L334,280 L320,280 Z', opSombra: .4, luz: 'M341,214 v40', anchoLuz: 3, colorLuz: '#9ca3af', opLuz: .8, borde: L4 })}</g>
      <circle cx="328" cy="204" r="18" fill="url(#rejilla)" ${L4}/><path d="M314,204 h28 M316,196 h24 M316,212 h24" stroke="#64748b" stroke-width="1.5" opacity=".6"/>
      <path d="M318,196 q8,-8 18,-4" stroke="#fff" stroke-opacity=".8" stroke-width="3" fill="none"/>
      ${patita(348, 252, 19, 170)}`,
  },
  bripulgosa: {
    color: `#9a3412`,
    arriba: 60,
    detras: `
      <!-- patas traseras de saltadora: muslo, tibia y pie -->
      ${miembro([[150, 352], [100, 352], [74, 404]], 24, 16, '#c2410c', { lado: 1 })} ${miembro([[74, 404], [60, 440], [40, 450]], 16, 10, '#9a3412')}
      ${miembro([[270, 352], [320, 352], [346, 404]], 24, 16, '#c2410c', { lado: -1 })} ${miembro([[346, 404], [360, 440], [380, 450]], 16, 10, '#9a3412')}
      <path d="M96,352 l-6,-10 M112,352 l-4,-12 M310,352 l6,-10 M326,352 l4,-12 M70,418 l-10,-4 M352,418 l10,-4" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      ${forma('M30,448 C40,436 54,436 64,446 L58,458 L34,458 Z', '#3f1d0b', { borde: L4 })} ${forma('M356,446 C366,436 380,436 390,448 L386,458 L362,458 Z', '#3f1d0b', { borde: L4 })}
      <!-- patas del medio y de delante, finitas pero con codo -->
      ${miembro([[160, 320], [110, 322], [98, 372]], 16, 10, '#c2410c', { lado: 1 })} ${miembro([[260, 320], [310, 322], [322, 372]], 16, 10, '#c2410c', { lado: -1 })}
      ${miembro([[168, 290], [120, 276], [96, 302]], 14, 9, '#c2410c', { lado: 1 })} ${miembro([[252, 290], [300, 276], [324, 302]], 14, 9, '#c2410c', { lado: -1 })}
      <!-- abdomen de pulga: ovalado, a segmentos y brillante -->
      ${forma('M140,270 C150,240 270,240 280,270 C300,320 292,388 250,412 C230,424 190,424 170,412 C128,388 120,320 140,270 Z', '#c2410c', { sombra: 'M100,260 L160,260 C140,320 150,380 200,430 L320,430 L320,460 L100,460 Z', opSombra: .3, luz: 'M268,290 C286,320 284,360 266,392', anchoLuz: 10, dentro: '<path d="M150,300 C180,312 240,312 270,300 M146,336 C178,350 242,350 274,336 M154,370 C182,384 238,384 266,370" fill="none" stroke="#431407" stroke-width="4" stroke-linecap="round" opacity=".7"/><path d="M150,306 C180,318 240,318 270,306 M146,342 C178,356 242,356 274,342 M154,376 C182,390 238,390 266,376" fill="none" stroke="#fdba74" stroke-width="2" stroke-linecap="round" opacity=".5"/>' })}
      <ellipse cx="248" cy="300" rx="10" ry="18" fill="#fff" opacity=".28" transform="rotate(-18 248 300)"/>
      <!-- pelillos de pulga -->
      <path d="M140,300 l-12,-4 M136,340 l-12,0 M282,300 l12,-4 M286,340 l12,0 M150,396 l-10,6 M270,396 l10,6" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <!-- rayas de salto -->
      <path d="M30,220 l-18,6 M26,250 l-22,2 M392,220 l18,6 M396,250 l22,2" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>`,
    delante: `
      <!-- antenitas -->
      ${miembro([[196, 24], [180, -10], [150, -30]], 9, 6, '#c2410c', { borde: L4 })} ${miembro([[236, 22], [254, -12], [288, -28]], 9, 6, '#c2410c', { borde: L4 })}
      <circle cx="148" cy="-32" r="10" fill="#c2410c" ${L4}/><circle cx="290" cy="-30" r="10" fill="#c2410c" ${L4}/>
      <circle cx="145" cy="-35" r="3.5" fill="#fff" opacity=".7"/><circle cx="287" cy="-33" r="3.5" fill="#fff" opacity=".7"/>`,
  },
  // Premio de «¡Elsa, detrás!» (Javier, 2026-12-18): se gana siendo la escoba y ganando. Cara de no haber sido ella: aureola, silbidito,
  // la escoba en el regazo… y detrás, la nube verde, que la cola, hecha hélice, reparte por el salón.
  pedorra: {
    color: PIEL,
    arriba: 40,
    detras: `
      ${nube([[62, 424, 36], [104, 446, 28], [40, 446, 24], [46, 384, 30], [84, 370, 30], [120, 400, 28], [56, 336, 26], [92, 318, 20], [36, 306, 18]])}
      ${nube([[56, 270, 16], [74, 258, 12], [42, 254, 10]])}${nube([[80, 216, 10], [92, 206, 8]])}
      <g fill="none" stroke-linecap="round">${[[24, 352], [118, 300], [24, 260]].map(([x, y]) => `<path d="M${x},${y} c-8,-10 8,-16 0,-26 c-8,-10 8,-16 0,-26" stroke="#151515" stroke-width="8"/><path d="M${x},${y} c-8,-10 8,-16 0,-26 c-8,-10 8,-16 0,-26" stroke="#9be15d" stroke-width="4"/>`).join('')}</g>
      <!-- mosca que no se acerca más -->
      <g transform="translate(30,196) rotate(-12)"><ellipse cx="-6" cy="-9" rx="8" ry="5" fill="#e0f2fe" opacity=".85" stroke="#151515" stroke-width="2" transform="rotate(-30 -6 -9)"/><ellipse cx="6" cy="-9" rx="8" ry="5" fill="#e0f2fe" opacity=".85" stroke="#151515" stroke-width="2" transform="rotate(30 6 -9)"/><ellipse cx="0" cy="0" rx="7" ry="6" fill="#1f2937" stroke="#151515" stroke-width="2"/><circle cx="3" cy="-1" r="2" fill="#ef4444"/><path d="M-14,8 l-10,4 M-12,14 l-8,8" stroke="#151515" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/></g>
      ${sentada(PIEL, {
        barriga: '#55555e', cola: `${miembro([[290, 400], [336, 380], [352, 330], [356, 296]], 32, 18, PIEL)}
          <!-- la hélice -->
          <g transform="translate(352,288) scale(1.3)">
            <path d="M-34,-6 A36,36 0 0 1 10,-36 M34,8 A36,36 0 0 1 -8,36" fill="none" stroke="#151515" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 6" opacity=".55"/>
            ${[0, 120, 240].map(a => `<g transform="rotate(${a - 20})">${forma('M0,-4 C10,-10 26,-9 30,-2 C32,3 22,6 0,4 Z', '#3d3d42', { luz: 'M8,-6 C16,-8 22,-7 26,-4', anchoLuz: 3, colorLuz: '#9a9aa8', opLuz: .8, borde: L4 })}</g>`).join('')}
            <circle r="7" fill="#f59e0b" ${L4}/><circle cx="-2" cy="-2" r="2.4" fill="#fde68a"/></g>`,
        regazo: `
          ${nube([[84, 446, 22], [112, 452, 16]])}
          <!-- la escoba, en el regazo, como quien no quiere la cosa -->
          <g transform="rotate(-5 214 402)">
            ${forma('M44,396 L318,396 L318,408 L44,408 C38,408 36,396 44,396 Z', '#b7793f', { sombra: 'M30,403 L330,403 L330,420 L30,420 Z', opSombra: .25, luz: 'M60,399 L300,399', anchoLuz: 3, opLuz: .55, borde: L4 })}
            ${forma('M316,386 L334,384 C348,380 366,366 384,360 L386,446 C366,438 350,426 334,420 L316,418 Z', '#f2c66d', { sombra: 'M300,410 L400,404 L400,460 L300,460 Z', opSombra: .22, luz: 'M340,388 C356,380 370,372 384,366', anchoLuz: 4,
              dentro: '<path d="M338,392 L382,374 M338,400 L384,392 M338,408 L384,410 M338,414 L384,428 M336,404 L360,404" stroke="#b8862f" stroke-width="2.5" stroke-linecap="round"/>' })}
            ${forma('M312,382 h22 v40 h-22 Z', '#dc2626', { sombra: 'M300,404 L340,404 L340,430 L300,430 Z', luz: 'M316,388 v26', anchoLuz: 3, borde: L4 })}</g>`,
      })}`,
    delante: `
      <!-- aureola: ella no ha sido -->
      <g transform="rotate(-6 214 -4)"><ellipse cx="214" cy="-4" rx="78" ry="17" fill="none" stroke="#151515" stroke-width="16"/><ellipse cx="214" cy="-4" rx="78" ry="17" fill="none" stroke="url(#oro)" stroke-width="10"/><path d="M168,-17 C196,-22 236,-22 262,-16" fill="none" stroke="#fff7d6" stroke-width="3" stroke-linecap="round" opacity=".9"/></g>
      <!-- silbando, como si nada -->
      ${[[384, 170, .9, 12], [404, 128, 1.05, -8]].map(([x, y, k, r]) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${k})"><path d="M6,-22 L6,4 M6,-22 C14,-20 20,-14 20,-8" fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round"/><path d="M6,-22 L6,4 M6,-22 C14,-20 20,-14 20,-8" fill="none" stroke="#7dd3fc" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="0" cy="5" rx="8" ry="6" fill="#7dd3fc" ${L4} transform="rotate(-20 0 5)"/></g>`).join('')}`,
  },
  bailarina: {
    color: `${PIEL}`,
    arriba: 50,
    detras: `
      <!-- brazos de ballet: uno en corona, otro abierto -->
      ${miembro([[140, 286], [92, 262], [66, 206], [84, 160]], 34, 26, PIEL, { lado: 1 })}
      ${patita(92, 150, 19, 120)}
      ${miembro([[280, 288], [330, 272], [376, 240]], 34, 26, PIEL, { lado: 1 })}
      ${patita(386, 232, 19, 250)}
      <!-- piernas de puntillas con zapatillas y cintas -->
      ${miembro([[196, 390], [192, 420], [190, 450]], 32, 22, PIEL)} ${miembro([[224, 390], [234, 420], [242, 450]], 32, 22, PIEL)}
      ${[[190, 0], [242, 0]].map(([x]) => `<g transform="translate(${x},438)">${forma('M-11,-8 C-11,-16 11,-16 11,-8 L8,20 C6,26 -6,26 -8,20 Z', '#f9a8d4', { sombra: 'M-20,6 L20,6 L20,30 L-20,30 Z', luz: 'M-6,-8 L-4,10', anchoLuz: 3, borde: L4 })}<path d="M-12,-10 L10,2 M12,-10 L-10,2" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/><path d="M-12,-10 C-14,-20 -10,-28 -6,-34 M12,-10 C14,-20 10,-28 8,-34" fill="none" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/></g>`).join('')}
      <!-- maillot -->
      ${forma('M148,262 C176,246 244,246 272,262 C282,306 276,348 264,372 L156,372 C144,348 138,306 148,262 Z', '#ec4899', { sombra: 'M120,250 L170,250 C156,320 160,372 200,420 L300,420 L300,460 L120,460 Z', luz: 'M268,290 C276,320 276,350 270,370', anchoLuz: 7, dentro: '<path d="M176,262 C190,290 230,290 244,262" fill="none" stroke="#fbcfe8" stroke-width="3" opacity=".8"/>' })}
      <!-- tutú de tres capas con volantes -->
      ${[[78, 378, 12, 22, '#fbcfe8'], [90, 368, 10, 24, '#f9a8d4'], [108, 360, 8, 25.5, '#f472b6']].map(([x0, y, n, paso, col]) => forma(`M${x0},${y} ${Array.from({ length: n }, () => `q${paso / 2},16 ${paso},0`).join(' ')} C${420 - x0 - 10},${y + 28} ${x0 + 10},${y + 28} ${x0},${y} Z`, col, { sombra: `M${x0 - 20},${y + 10} L${420 - x0 + 20},${y + 10} L${420 - x0 + 20},${y + 40} L${x0 - 20},${y + 40} Z`, opSombra: .12, luz: `M${x0 + 30},${y + 4} C${210},${y - 2} ${300},${y - 2} ${420 - x0 - 30},${y + 4}`, opLuz: .5, anchoLuz: 4, borde: L4 })).join('')}
      ${forma('M146,350 C170,340 250,340 274,350 C290,360 290,370 274,374 C250,384 170,384 146,374 C130,370 130,360 146,350 Z', '#f472b6', { sombra: 'M120,366 L300,366 L300,400 L120,400 Z', opSombra: .14, luz: 'M170,352 C200,348 230,348 260,352', opLuz: .5, anchoLuz: 4, borde: L4 })}
      ${estrella(40, 300, 10)} ${estrella(380, 330, 10)} ${estrella(60, 420, 6)}`,
    delante: `
      <!-- tiara -->
      <g transform="rotate(10 250 12)">${forma('M200,24 L210,-4 L226,14 L240,-16 L254,14 L270,-4 L280,24 Z', '#e5e7eb', { sombra: 'M190,12 L290,12 L290,30 L190,30 Z', luz: 'M212,4 L218,14 M240,-6 L240,4 M268,4 L262,14', anchoLuz: 3, borde: L4 })}<circle cx="240" cy="8" r="7" fill="#f472b6" ${L4}/><circle cx="238" cy="6" r="2" fill="#fff" opacity=".8"/><circle cx="214" cy="14" r="3" fill="#93c5fd"/><circle cx="266" cy="14" r="3" fill="#93c5fd"/></g>`,
  },
  // ---------- Briska por el mundo · China (2026-12-27) ----------
  // Ayudas de esta tanda: cuentas() = collar de bolas a lo largo de una curva; bota() = bota de tela con suela gruesa.
  kungfu: {
    color: `#f97316`,
    detras: `
      <!-- pierna de apoyo, con venda y zapatilla de tela -->
      ${miembro([[178, 398], [176, 440]], 38, 30, '#f1f5f9', { dentro: '<path d="M150,412 l56,8 M150,424 l56,8" stroke="#94a3b8" stroke-width="3"/>' })}
      ${bota(170, 446, '#1f2937', '#f8fafc')}
      <!-- faldón, túnica cruzada y fajín -->
      ${forma('M126,398 L294,398 L310,432 L254,424 L214,438 L170,424 L110,432 Z', '#ea580c', { sombra: 'M100,416 L320,416 L320,450 L100,450 Z', opSombra: .22 })}
      ${forma(TORSO, '#f97316', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M150,240 L246,372 L330,372 L330,240 Z" fill="#fb923c"/><path d="M152,246 L246,374" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M152,246 L246,374" stroke="#fde047" stroke-width="7" stroke-linecap="round"/>' })}
      ${forma('M122,370 C170,390 250,390 298,370 L300,398 C250,418 170,418 120,398 Z', '#7c2d12', { sombra: 'M100,390 L320,390 L320,430 L100,430 Z', luz: 'M150,380 C200,394 240,394 276,380', anchoLuz: 4, borde: L4 })}
      ${forma('M140,386 C150,380 164,382 168,392 L160,436 L144,440 L136,432 Z', '#7c2d12', { sombra: 'M130,410 L170,410 L170,446 L130,446 Z', borde: L4 })}
      <circle cx="154" cy="390" r="10" fill="#9a3412" ${L4}/>
      <!-- pierna levantada: la grulla -->
      ${miembro([[246, 392], [318, 384], [306, 432]], 42, 28, '#f1f5f9', { lado: 1, dentro: '<path d="M286,416 l42,-2 M286,428 l40,-2" stroke="#94a3b8" stroke-width="3"/>' })}
      ${patita(304, 442, 20, 8)}
      <!-- brazos abiertos, muñecas dobladas -->
      ${miembro([[128, 290], [90, 272], [58, 236]], 38, 28, '#f97316')}
      ${patita(50, 236, 19, 120)}
      ${miembro([[292, 290], [330, 272], [362, 236]], 38, 28, '#f97316', { lado: 1 })}
      ${patita(370, 236, 19, 240)}
      <!-- cuentas de madera -->
      ${cuentas([[150, 262], [172, 312], [210, 330], [248, 312], [270, 262]], 9, 13, '#92400e', '#fbbf24')}`,
    delante: `
      <!-- cinta roja en la frente, con el nudo al viento -->
      <g transform="translate(0,24)">
      ${cinta([[122, 36], [86, 20], [58, 34], [40, 22]], 20, 8, ['#dc2626'])}
      ${cinta([[124, 44], [92, 52], [70, 72], [50, 74]], 18, 7, ['#b91c1c'])}
      ${forma('M118,54 C160,22 282,12 336,38 L334,16 C282,-10 160,-2 118,30 Z', '#dc2626', { sombra: 'M100,36 L350,26 L350,70 L100,70 Z', opSombra: .22, luz: 'M150,22 C200,6 262,4 310,16', anchoLuz: 5, borde: L4 })}
      <circle cx="122" cy="42" r="11" fill="#b91c1c" ${L4}/></g>`,
  },
  // La Briska del corto «El pasaporte de las mil huellas»: sin disfraz, con su pañuelo rojo y el pasaporte en el regazo
  viajera: {
    color: PIEL,
    detras: sentada(PIEL, {
      regazo: `${forma('M150,368 L236,360 L244,440 L158,448 Z', '#2f6f5e', { sombra: 'M140,410 L250,410 L250,452 L140,452 Z', opSombra: .25, luz: 'M228,370 L234,430', anchoLuz: 4, borde: L4, dentro: '<circle cx="197" cy="396" r="15" fill="none" stroke="#e9c46a" stroke-width="5"/><path d="M176,424 l44,-4" stroke="#e9c46a" stroke-width="5" stroke-linecap="round"/>' })}`,
    }) + `
      ${forma('M124,256 C170,286 250,286 296,256 L302,282 C250,318 170,318 118,282 Z', '#dc2626', { sombra: 'M100,290 L320,290 L320,330 L100,330 Z', opSombra: .2, luz: 'M160,278 C200,290 232,290 264,278', anchoLuz: 5, borde: L4 })}
      ${forma('M196,300 L236,300 L250,362 L214,344 L190,366 Z', '#b91c1c', { sombra: 'M180,340 L260,340 L260,372 L180,372 Z', opSombra: .22, borde: L4 })}
      <circle cx="214" cy="302" r="13" fill="#dc2626" ${L4}/>`,
  },
  terracota: {
    color: `#b9714f`,
    arriba: 46,
    detras: `
      <!-- peana -->
      ${forma('M96,438 L324,438 L336,462 L84,462 Z', '#9a5a3f', { sombra: 'M70,450 L350,450 L350,470 L70,470 Z', opSombra: .3, luz: 'M110,443 L310,443', anchoLuz: 3, borde: L4 })}
      ${piernas('#a9654a')}
      ${[[166, 1], [254, -1]].map(([x, s]) => `<g transform="translate(${x},440) scale(${s},1)">${forma('M-26,-8 C-26,-16 -8,-18 8,-16 L30,-6 C34,-2 34,4 32,8 L-26,8 Z', '#9a5a3f', { sombra: 'M-34,0 L40,0 L40,16 L-34,16 Z', luz: 'M-16,-11 C-6,-13 4,-13 12,-10', anchoLuz: 4, borde: L4 })}</g>`).join('')}
      <!-- faldón de la túnica, con pliegues -->
      ${forma('M124,392 L296,392 L312,430 L108,430 Z', '#b9714f', { sombra: 'M90,412 L330,412 L330,440 L90,440 Z', opSombra: .2, dentro: '<path d="M150,396 l-8,34 M186,396 l-3,34 M234,396 l3,34 M270,396 l8,34" stroke="#7a412b" stroke-width="3" stroke-linecap="round" opacity=".8"/>' })}
      <!-- armadura de placas -->
      ${forma(TORSO, '#b9714f', { sombra: TORSO_SOMBRA, opSombra: .26, luz: TORSO_LUZ, anchoLuz: 9, opLuz: .3, dentro: '<path d="M108,286 L312,286 L312,398 L108,398 Z" fill="url(#placas)"/>' })}
      <path d="M124,398 C170,410 250,410 296,398" fill="none" stroke="#151515" stroke-width="5" stroke-linecap="round"/>
      <!-- brazos pegados al cuerpo y hombreras -->
      ${miembro([[124, 292], [102, 338], [112, 384]], 40, 32, '#b9714f')}
      ${patita(114, 394, 20, 0, '#a9654a', { opLuz: .3 })}
      ${miembro([[296, 292], [318, 338], [308, 384]], 40, 32, '#b9714f', { lado: 1 })}
      ${patita(306, 394, 20, 0, '#a9654a', { opLuz: .3 })}
      ${forma('M96,300 C92,268 122,254 148,262 C150,290 136,314 108,318 Z', '#c88463', { sombra: 'M84,296 L130,296 L130,326 L84,326 Z', opSombra: .24, luz: 'M120,266 C132,266 140,270 142,278', anchoLuz: 5, borde: L4, dentro: '<path d="M100,286 C116,290 134,284 146,276 M98,302 C114,306 130,300 140,292" fill="none" stroke="#7a412b" stroke-width="2.5"/>' })}
      ${forma('M324,300 C328,268 298,254 272,262 C270,290 284,314 312,318 Z', '#c88463', { sombra: 'M290,300 L336,300 L336,326 L290,326 Z', opSombra: .2, luz: 'M300,266 C308,268 316,276 318,286', anchoLuz: 5, borde: L4, dentro: '<path d="M320,286 C304,290 286,284 274,276 M322,302 C306,306 290,300 280,292" fill="none" stroke="#7a412b" stroke-width="2.5"/>' })}
      <!-- pañuelo al cuello -->
      ${forma('M146,258 C180,276 240,276 274,258 L268,290 C240,304 180,304 152,290 Z', '#d59a7b', { sombra: 'M130,280 L290,280 L290,310 L130,310 Z', opSombra: .2, luz: 'M170,270 C200,278 226,278 252,270', anchoLuz: 4, borde: L4 })}
      <!-- grietas de dos mil años -->
      <path d="M286,330 l-10,12 l8,10 l-6,12 M138,346 l8,8 l-4,10" fill="none" stroke="#6b3623" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    delante: `
      <!-- moño ladeado, como los arqueros -->
      ${forma('M236,22 C226,-14 250,-44 282,-40 C314,-36 326,-6 312,22 C292,34 256,34 236,22 Z', '#8f4f36', { sombra: 'M220,0 L262,0 C254,14 258,26 270,40 L220,40 Z', opSombra: .3, luz: 'M290,-28 C304,-22 310,-8 306,6', anchoLuz: 5, opLuz: .35, borde: L4, dentro: '<path d="M252,-30 C262,-10 262,6 256,24 M274,-38 C282,-14 282,6 278,28 M296,-32 C300,-12 298,6 294,26" fill="none" stroke="#6b3623" stroke-width="3" stroke-linecap="round"/>' })}
      ${forma('M232,24 C258,10 292,10 316,22 L318,36 C292,26 258,26 232,40 Z', '#c88463', { sombra: 'M220,30 L330,30 L330,46 L220,46 Z', borde: L4 })}`,
  },
  dragon: {
    color: `#dc2626`,
    arriba: 96,
    pelo: `
      <!-- astas doradas -->
      ${miembro([[152, 34], [128, -22], [92, -58]], 24, 9, '#f59e0b')}
      ${miembro([[132, -14], [154, -46]], 13, 6, '#f59e0b', { borde: L })}
      ${miembro([[110, -40], [84, -30]], 11, 5, '#f59e0b', { borde: L })}
      ${miembro([[292, 28], [318, -26], [354, -60]], 24, 9, '#f59e0b', { lado: 1 })}
      ${miembro([[314, -18], [294, -50]], 13, 6, '#f59e0b', { borde: L })}
      ${miembro([[336, -44], [364, -32]], 11, 5, '#f59e0b', { borde: L })}`,
    detras: sentada('#dc2626', {
      barriga: '#fbbf24',
      cola: `${cinta([[286, 404], [346, 424], [392, 384], [378, 326], [396, 276], [372, 248]], 46, 8, ['#b91c1c', '#dc2626', '#f59e0b'])}
        ${forma('M372,250 C352,236 350,206 366,186 C368,206 378,212 388,200 C392,224 392,244 372,250 Z', '#f59e0b', { sombra: 'M350,226 L372,226 L372,256 L350,256 Z', luz: 'M380,214 C384,224 384,234 380,242', anchoLuz: 3, borde: L4 })}
        ${[[330, 418], [372, 404], [388, 362], [382, 322]].map(([x, y], i) => `<path d="M${x},${y} l${i < 2 ? 4 : 16},${i < 2 ? 18 : 2} l${i < 2 ? -18 : -4},${i < 2 ? -4 : -16} Z" fill="#fde047" ${L4}/>`).join('')}`,
      vientre: `<g fill="none" stroke="#b45309" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="M176,338 q34,16 68,0 M168,364 q42,18 84,0 M172,390 q38,18 76,0 M184,414 q26,10 52,0"/></g>`,
    }),
    delante: `
      <!-- la cabeza del dragón de la danza, de sombrero -->
      ${forma('M110,56 C122,2 176,-34 226,-34 C282,-34 330,-8 344,44 C306,22 266,14 226,14 C184,14 144,28 110,56 Z', '#dc2626', { sombra: 'M96,-40 L170,-40 C140,-6 140,24 156,60 L96,70 Z', opSombra: .24, luz: 'M260,-22 C292,-14 316,2 328,24', anchoLuz: 8, opLuz: .4, dentro: '<path d="M226,-34 L226,14" stroke="#fbbf24" stroke-width="9"/><path d="M170,-18 q-6,16 0,34 M282,-20 q8,16 2,34" fill="none" stroke="#991b1b" stroke-width="4" stroke-linecap="round"/>' })}
      ${[[178, -30, 25], [276, -32, 25]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${L}/><circle cx="${x + 5}" cy="${y + 4}" r="${r * .5}" fill="#151515"/><circle cx="${x + 1}" cy="${y - 2}" r="${r * .2}" fill="#fff"/><path d="M${x - r},${y - r * .5} q${r},${-r * .9} ${2 * r},${-r * .1}" fill="none" stroke="#16a34a" stroke-width="9" stroke-linecap="round"/><path d="M${x - r},${y - r * .5} q${r},${-r * .9} ${2 * r},${-r * .1}" fill="none" stroke="#151515" stroke-width="2" stroke-linecap="round" opacity=".5"/>`).join('')}
      <circle cx="227" cy="-44" r="15" fill="url(#oro)" ${L4}/><circle cx="222" cy="-49" r="4" fill="#fff6d0"/>
      ${borrego([[112, 54], [150, 34], [190, 22], [228, 18], [268, 20], [308, 30], [342, 46]], 13, 12)}
      <!-- bigotes -->
      <path d="M112,62 C84,60 62,40 70,16 M344,54 C372,48 392,26 382,2" fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round"/>
      <path d="M112,62 C84,60 62,40 70,16 M344,54 C372,48 392,26 382,2" fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>`,
  },
  panda: {
    color: `#f8fafc`,
    arriba: 44,
    detras: sentada('#f8fafc', {
      barriga: '#ffffff', colorMuslos: PIEL, colorBrazos: PIEL, colorPies: PIEL, colorManos: PIEL,
      regazo: `<!-- la caña de bambú, de merienda -->
        ${miembro([[96, 446], [176, 376], [262, 300], [300, 262]], 20, 17, '#84cc16', { borde: L, dentro: '<g stroke="#3f6212" stroke-width="4" stroke-linecap="round"><path d="M128,404 l16,18 M176,362 l16,18 M224,322 l14,16"/></g>' })}
        ${forma('M108,430 C84,424 62,404 56,378 C82,382 104,400 114,424 Z', '#65a30d', { sombra: 'M50,404 L110,404 L110,436 L50,436 Z', luz: 'M70,388 C84,394 96,406 104,418', anchoLuz: 3, borde: L4 })}
        ${forma('M118,436 C96,446 68,446 46,432 C68,420 98,420 118,436 Z', '#84cc16', { sombra: 'M40,436 L120,436 L120,450 L40,450 Z', luz: 'M62,430 C78,426 94,428 106,432', anchoLuz: 3, borde: L4 })}`,
    }),
    delante: `
      <!-- capucha de panda -->
      ${forma('M108,60 C116,6 172,-28 226,-28 C284,-28 334,-4 346,48 C306,26 266,18 226,18 C184,18 142,32 108,60 Z', '#f8fafc', { sombra: 'M96,-36 L166,-36 C138,-4 138,26 152,62 L96,72 Z', opSombra: .16, luz: 'M262,-16 C294,-8 318,6 330,28', anchoLuz: 8, opLuz: .9 })}
      ${[[146, -8, -1], [312, -14, 1]].map(([x, y, s]) => forma(`M${x - 30},${y} a30,30 0 1 1 60,0 a30,30 0 1 1 -60,0 Z`, PIEL, { luz: `M${x + s * 6},${y - 18} a20,20 0 0 1 ${14},${14}`, anchoLuz: 6, dentro: `<circle cx="${x}" cy="${y + 6}" r="13" fill="#4b4b55"/>` })).join('')}
      <path d="M118,54 C150,34 190,26 228,25 C268,25 306,34 338,48" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>`,
  },
  opera: {
    color: `#1d4ed8`,
    arriba: 134,
    pelo: `
      <!-- plumas de faisán -->
      ${cinta([[168, 26], [136, -52], [72, -108], [10, -104], [-8, -62]], 26, 5, ['#b45309', '#fde68a', '#b45309'])}
      ${cinta([[278, 20], [312, -58], [372, -112], [424, -100], [432, -58]], 26, 5, ['#b45309', '#fde68a', '#b45309'])}
      <g stroke="#151515" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M150,-24 l14,-8 M128,-56 l12,-10 M100,-84 l8,-12 M64,-102 l2,-14 M26,-100 l-4,-14 M296,-30 l-14,-8 M320,-62 l-12,-10 M348,-90 l-8,-12 M384,-106 l-2,-14 M418,-96 l6,-12"/></g>`,
    detras: `
      <!-- botas de suela alta -->
      ${piernas('#dc2626')}
      ${bota(166, 446, '#1f2937', '#f8fafc', 9)}${bota(254, 446, '#1f2937', '#f8fafc', 9, true)}
      <!-- faldón con olas de oro -->
      ${forma('M118,388 L302,388 L322,436 L98,436 Z', '#1d4ed8', { sombra: 'M80,410 L340,410 L340,446 L80,446 Z', opSombra: .24, dentro: '<path d="M96,426 q14,-12 28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0" fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/><path d="M210,388 L210,436" stroke="#dc2626" stroke-width="18"/><path d="M201,388 L201,436 M219,388 L219,436" stroke="#fbbf24" stroke-width="3"/>' })}
      ${forma(TORSO, '#1d4ed8', { sombra: TORSO_SOMBRA, opSombra: .26, luz: TORSO_LUZ, anchoLuz: 9, opLuz: .3, dentro: '<circle cx="210" cy="346" r="33" fill="url(#oro)" stroke="#151515" stroke-width="4"/><path d="M194,352 c0,-20 30,-22 32,-4 c2,14 -18,16 -20,6 c-1,-7 8,-9 10,-4" fill="none" stroke="#b91c1c" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="330" r="5" fill="#fbbf24"/><circle cx="270" cy="330" r="5" fill="#fbbf24"/><circle cx="160" cy="372" r="4" fill="#fbbf24"/><circle cx="260" cy="372" r="4" fill="#fbbf24"/>' })}
      ${forma('M122,376 C170,394 250,394 298,376 L300,398 C250,416 170,416 120,398 Z', '#fbbf24', { sombra: 'M100,392 L320,392 L320,426 L100,426 Z', luz: 'M150,384 C200,398 240,398 276,384', anchoLuz: 4, borde: L4 })}
      ${[166, 210, 254].map(x => `<circle cx="${x}" cy="${x === 210 ? 398 : 394}" r="7" fill="#22c55e" ${L4}/><circle cx="${x - 2}" cy="${x === 210 ? 396 : 392}" r="2" fill="#fff"/>`).join('')}
      <!-- mangas de agua: una cae y la otra vuela -->
      ${miembro([[128, 290], [98, 334], [104, 378]], 42, 36, '#1d4ed8')}
      ${cinta([[104, 368], [92, 404], [108, 432], [96, 462]], 42, 16, ['#e2e8f0', '#f8fafc'])}
      ${miembro([[292, 290], [338, 276], [364, 236]], 42, 36, '#1d4ed8', { lado: 1 })}
      ${cinta([[364, 230], [396, 256], [394, 306], [412, 350], [400, 398]], 42, 16, ['#f8fafc', '#e2e8f0'])}
      <!-- cuello de nube -->
      ${forma('M136,256 C170,270 250,270 284,256 C304,278 296,302 270,298 C260,322 228,324 210,306 C192,324 160,322 150,298 C124,302 116,278 136,256 Z', 'url(#oro)', { sombra: 'M110,290 L310,290 L310,330 L110,330 Z', opSombra: .2, luz: 'M160,268 C196,280 228,280 262,268', anchoLuz: 4, opLuz: .6, borde: L4 })}
      ${[[156, 290], [210, 304], [264, 290]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#dc2626" ${L4}/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff"/>`).join('')}`,
    delante: `
      <!-- tocado de pompones y perlas -->
      <g transform="translate(0,14)">
      ${forma('M116,56 C160,26 282,16 338,42 L336,14 C282,-14 160,-6 116,26 Z', 'url(#oro)', { sombra: 'M100,38 L350,28 L350,70 L100,70 Z', opSombra: .2, luz: 'M150,18 C200,2 262,0 310,12', anchoLuz: 4, opLuz: .7, borde: L4 })}
      ${[[136, 6, 17, '#dc2626'], [180, -18, 20, '#38bdf8'], [228, -28, 23, '#dc2626'], [276, -22, 20, '#38bdf8'], [320, -2, 17, '#dc2626']].map(([x, y, r, c]) => forma(`M${x - r},${y} a${r},${r} 0 1 1 ${2 * r},0 a${r},${r} 0 1 1 ${-2 * r},0 Z`, c, { sombra: `M${x - r - 6},${y + r * .25} L${x + r + 6},${y + r * .25} L${x + r + 6},${y + r + 6} L${x - r - 6},${y + r + 6} Z`, opSombra: .22, luz: `M${x + r * .1},${y - r * .62} a${r * .7},${r * .7} 0 0 1 ${r * .5},${r * .5}`, anchoLuz: 4, opLuz: .6, borde: L4 })).join('')}
      ${cuentas([[122, 42], [170, 24], [228, 16], [284, 18], [332, 32]], 5.5, 13, '#fdf4ff', '#fff')}
      <!-- borlas -->
      ${[[112, 52, -4], [342, 40, 6]].map(([x, y, d]) => `<path d="M${x},${y} q${d},30 ${d * 1.5},58" fill="none" stroke="#151515" stroke-width="6" stroke-linecap="round"/><path d="M${x},${y} q${d},30 ${d * 1.5},58" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>${forma(`M${x + d * 1.5 - 9},${y + 58} h18 l4,34 h-26 Z`, '#dc2626', { sombra: `M${x + d * 1.5 - 16},${y + 58} h10 v40 h-10 Z`, borde: L4, dentro: `<path d="M${x + d * 1.5 - 3},${y + 66} v24 M${x + d * 1.5 + 4},${y + 66} v24" stroke="#991b1b" stroke-width="2"/>` })}<circle cx="${x + d * 1.5}" cy="${y + 58}" r="7" fill="#fbbf24" ${L4}/>`).join('')}</g>`,
  },
  reymono: {
    color: `#facc15`,
    arriba: 16,
    detras: `
      <!-- cola de mono -->
      ${miembro([[140, 400], [86, 424], [44, 402], [42, 362], [70, 352], [78, 376]], 20, 11, '#92400e')}
      <!-- el bastón de los deseos -->
      ${piernas('#b91c1c')}
      ${bota(166, 446, '#1f2937', '#fbbf24', 5)}${bota(254, 446, '#1f2937', '#fbbf24', 5, true)}
      <!-- falda de piel de tigre -->
      ${forma('M122,380 L298,380 L314,430 L264,420 L238,438 L208,420 L178,438 L152,420 L106,430 Z', '#f59e0b', { sombra: 'M90,410 L330,410 L330,446 L90,446 Z', opSombra: .2, dentro: '<g fill="#151515"><path d="M136,384 q10,14 2,30 q-10,-14 -2,-30 Z M172,384 q10,16 0,36 q-10,-18 0,-36 Z M210,384 q8,14 0,30 q-8,-14 0,-30 Z M248,384 q10,16 0,36 q-10,-18 0,-36 Z M284,384 q8,14 -2,30 q-8,-14 2,-30 Z"/></g>' })}
      ${forma(TORSO, '#facc15', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, opLuz: .5, dentro: '<path d="M164,246 L210,318 L256,246 Z" fill="#b91c1c"/><path d="M162,250 L210,322 L258,250" fill="none" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>' })}
      ${forma('M122,370 C170,388 250,388 298,370 L300,392 C250,410 170,410 120,392 Z', '#b91c1c', { sombra: 'M100,386 L320,386 L320,420 L100,420 Z', luz: 'M150,378 C200,392 240,392 276,378', anchoLuz: 4, borde: L4 })}
      <circle cx="210" cy="394" r="11" fill="url(#oro)" ${L4}/><circle cx="207" cy="391" r="3" fill="#fff6d0"/>
      <!-- brazo en jarras y brazo del bastón -->
      ${miembro([[128, 290], [88, 326], [124, 362]], 38, 30, '#facc15')}
      ${patita(130, 368, 20, -40)}
      ${miembro([[356, 150], [356, 462]], 16, 16, '#b91c1c', { borde: L, opLuz: .5 })}
      ${miembro([[356, 150], [356, 182]], 21, 21, '#f59e0b', { borde: L })}${miembro([[356, 432], [356, 462]], 21, 21, '#f59e0b', { borde: L })}
      ${miembro([[292, 290], [326, 312], [350, 318]], 38, 30, '#facc15', { lado: 1 })}
      ${patita(356, 318, 21, 90)}
      <!-- pañuelo rojo al viento -->
      ${cinta([[152, 270], [112, 262], [84, 278], [52, 264]], 24, 8, ['#dc2626'])}
      ${forma('M146,256 C180,274 240,274 274,256 L270,284 C240,298 180,298 150,284 Z', '#dc2626', { sombra: 'M130,276 L290,276 L290,306 L130,306 Z', opSombra: .22, luz: 'M170,268 C200,276 226,276 252,268', anchoLuz: 4, borde: L4 })}
      <!-- la nube voltereta -->
      ${borrego([[70, 452], [124, 462], [180, 458], [240, 462], [296, 458], [350, 450]], 26, 8)}`,
    delante: `
      <!-- la diadema dorada, con sus dos caracolas -->
      <g transform="translate(0,24)">
      ${forma('M118,56 C160,28 282,18 338,42 L337,24 C282,0 160,8 117,38 Z', 'url(#oro)', { sombra: 'M100,44 L350,34 L350,70 L100,70 Z', opSombra: .2, luz: 'M150,26 C200,12 262,10 310,20', anchoLuz: 3, opLuz: .8, borde: L4 })}
      <g fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round"><path d="M226,20 c-6,-22 -34,-20 -32,-2 c1,10 14,10 14,2"/><path d="M230,20 c6,-22 34,-20 32,-2 c-1,10 -14,10 -14,2"/></g>
      <g fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"><path d="M226,20 c-6,-22 -34,-20 -32,-2 c1,10 14,10 14,2"/><path d="M230,20 c6,-22 34,-20 32,-2 c-1,10 -14,10 -14,2"/></g></g>`,
  },
  emperatriz: {
    color: `#facc15`,
    arriba: 92,
    detras: `
      <!-- el trono de laca -->
      ${forma('M52,452 L52,238 C52,204 96,194 122,214 C152,180 268,180 298,214 C324,194 368,204 368,238 L368,452 Z', '#b91c1c', { sombra: 'M40,180 L96,180 L96,460 L40,460 Z', opSombra: .26, luz: 'M352,236 L352,430', anchoLuz: 6, opLuz: .3, dentro: '<path d="M68,452 L68,242 C68,220 98,214 118,232 M352,452 L352,242 C352,220 322,214 302,232" fill="none" stroke="#fbbf24" stroke-width="5"/>' })}
      <circle cx="70" cy="214" r="15" fill="url(#oro)" ${L4}/><circle cx="350" cy="214" r="15" fill="url(#oro)" ${L4}/><circle cx="66" cy="209" r="4" fill="#fff6d0"/><circle cx="346" cy="209" r="4" fill="#fff6d0"/>
      <!-- túnica amarilla de dragones, con las olas abajo -->
      ${forma('M114,262 C150,238 270,238 306,262 C332,320 342,390 348,452 L72,452 C78,390 88,320 114,262 Z', '#facc15', { sombra: 'M60,250 L150,250 C124,330 126,400 150,460 L60,460 Z', opSombra: .2, luz: 'M312,300 C324,340 330,380 334,420', anchoLuz: 10, opLuz: .5, dentro: '<path d="M60,412 L360,412 L360,460 L60,460 Z" fill="url(#lishui)"/><path d="M66,414 q12,-14 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" fill="#facc15" stroke="#151515" stroke-width="3"/><path d="M60,400 L360,400 L360,414 L60,414 Z" fill="#facc15"/>' })}
      <!-- el dragón del pecho -->
      <circle cx="210" cy="340" r="37" fill="#1d4ed8" ${L}/><circle cx="210" cy="340" r="29" fill="none" stroke="#fbbf24" stroke-width="3"/>
      <path d="M192,356 c-8,-24 18,-40 34,-26 c12,10 4,28 -10,26 c-10,-2 -10,-14 -2,-16" fill="none" stroke="#fde047" stroke-width="6" stroke-linecap="round"/><circle cx="194" cy="358" r="5" fill="#fde047"/><circle cx="228" cy="322" r="3" fill="#dc2626"/>
      <!-- mangas anchas en los brazos del trono -->
      ${miembro([[128, 292], [92, 326], [70, 372]], 48, 46, '#facc15', { dentro: '<path d="M46,352 L100,376 L92,400 L40,376 Z" fill="#1d4ed8"/><path d="M48,356 L98,378" stroke="#fbbf24" stroke-width="3"/>' })}
      ${patita(64, 388, 19, 20)}
      ${miembro([[292, 292], [328, 326], [350, 372]], 48, 46, '#facc15', { lado: 1, dentro: '<path d="M374,352 L320,376 L328,400 L380,376 Z" fill="#1d4ed8"/><path d="M372,356 L322,378" stroke="#fbbf24" stroke-width="3"/>' })}
      ${patita(356, 388, 19, -20)}
      <!-- cuello y collar de corte -->
      ${forma('M144,256 C180,274 240,274 276,256 L288,286 C250,304 170,304 132,286 Z', '#1d4ed8', { sombra: 'M120,280 L300,280 L300,310 L120,310 Z', opSombra: .25, luz: 'M170,268 C200,276 226,276 252,268', anchoLuz: 4, opLuz: .4, borde: L4, dentro: '<path d="M138,284 C176,298 244,298 282,284" fill="none" stroke="#fbbf24" stroke-width="4"/>' })}
      ${cuentas([[160, 290], [166, 350], [210, 392], [254, 350], [260, 290]], 6.5, 17, '#ef4444', '#fecaca')}
      <circle cx="210" cy="394" r="10" fill="#22c55e" ${L4}/><circle cx="207" cy="391" r="3" fill="#fff"/>`,
    delante: `
      <!-- corona de fénix -->
      ${forma('M112,58 C150,26 200,16 228,16 C262,16 306,24 342,46 L346,10 C320,-30 268,-50 228,-50 C186,-50 136,-30 110,18 Z', 'url(#oro)', { sombra: 'M96,-56 L170,-56 C140,-20 140,20 152,64 L96,70 Z', opSombra: .22, luz: 'M262,-36 C296,-26 322,-8 334,14', anchoLuz: 6, opLuz: .7, borde: L4, dentro: '<g fill="#0ea5e9" stroke="#151515" stroke-width="2.5"><path d="M150,2 c-10,-14 6,-28 18,-18 c12,-8 26,6 16,18 c-8,8 -26,8 -34,0 Z M254,-2 c-10,-14 6,-28 18,-18 c12,-8 26,6 16,18 c-8,8 -26,8 -34,0 Z"/></g>' })}
      ${forma('M204,-10 C204,-34 218,-48 228,-52 C238,-48 252,-34 252,-10 C252,6 240,14 228,14 C216,14 204,6 204,-10 Z', '#dc2626', { sombra: 'M196,-4 L260,-4 L260,20 L196,20 Z', opSombra: .25, luz: 'M236,-38 C244,-30 246,-20 244,-10', anchoLuz: 4, opLuz: .6, borde: L4 })}
      ${[[150, -40, 13], [228, -68, 16], [306, -42, 13]].map(([x, y, r]) => `<path d="M${x},${y + r} v16" stroke="#151515" stroke-width="7" stroke-linecap="round"/><path d="M${x},${y + r} v16" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="#dc2626" ${L4}/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .28}" fill="#fff" opacity=".8"/>`).join('')}
      ${cuentas([[118, 50], [170, 30], [228, 22], [286, 26], [338, 44]], 5.5, 14, '#fdf4ff', '#fff')}
      <!-- hilos de perlas -->
      ${cuentas([[108, 62], [104, 100], [108, 138]], 5.5, 6, '#fdf4ff', '#fff')}${cuentas([[346, 52], [352, 86], [350, 118]], 5.5, 5, '#fdf4ff', '#fff')}
      <circle cx="108" cy="150" r="8" fill="#dc2626" ${L4}/><circle cx="350" cy="130" r="8" fill="#dc2626" ${L4}/>`,
  },
  // ---------- Hornada 3 del dado (2026-12-28) ----------
  bombera: {
    color: `#dc2626`,
    arriba: 68,
    detras: `
      ${piernas('#1f2937')}
      ${bota(166, 444, '#111827', '#facc15', 9)}${bota(254, 444, '#111827', '#facc15', 9, true)}
      ${forma(TORSO, '#dc2626', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,346 L340,346 L340,366 L90,366 Z" fill="#fde047"/><path d="M90,353 L340,353 L340,359 L90,359 Z" fill="#e5e7eb"/><path d="M212,262 L212,412" stroke="#7f1d1d" stroke-width="5"/>' })}
      ${[322, 386].map(y => `<circle cx="212" cy="${y}" r="7" fill="url(#oro)" ${L4}/>`).join('')}
      <!-- la manguera: sale de la espalda, pasa por delante y echa agua -->
      ${miembro([[96, 446], [60, 420], [68, 372], [116, 384], [190, 398], [272, 374], [328, 348]], 22, 22, '#d6a34a', { borde: L })}
      ${forma('M318,338 L372,312 L382,338 L330,362 Z', '#9ca3af', { sombra: 'M310,350 L390,330 L390,370 L310,370 Z', opSombra: .25, luz: 'M332,338 L366,322', anchoLuz: 4, borde: L4 })}
      <path d="M372,320 C380,298 376,278 388,262 M376,326 C390,318 390,306 398,300 M370,318 C372,292 360,272 364,252" fill="none" stroke="#151515" stroke-width="11" stroke-linecap="round"/>
      <path d="M372,320 C380,298 376,278 388,262 M376,326 C390,318 390,306 398,300 M370,318 C372,292 360,272 364,252" fill="none" stroke="#7dd3fc" stroke-width="6" stroke-linecap="round"/>
      ${miembro([[128, 292], [96, 338], [136, 384]], 38, 30, '#dc2626')}
      ${patita(146, 390, 21, -30)}
      ${miembro([[292, 292], [342, 316], [318, 358]], 38, 30, '#dc2626', { lado: 1 })}
      ${patita(312, 356, 21, 60)}`,
    delante: `
      <!-- casco con cresta y escudo -->
      ${forma('M118,40 C120,-18 170,-46 228,-46 C288,-46 336,-14 340,40 C300,20 160,18 118,40 Z', '#facc15', { sombra: 'M104,-50 L172,-50 C142,-18 142,14 154,44 L104,52 Z', opSombra: .22, luz: 'M262,-32 C296,-22 316,-2 324,20', anchoLuz: 9, opLuz: .6 })}
      ${forma('M208,-44 C214,-56 242,-56 248,-44 L244,22 L212,22 Z', '#eab308', { sombra: 'M200,-56 L222,-56 L222,30 L200,30 Z', opSombra: .2, borde: L4 })}
      ${forma('M96,50 C140,18 310,14 366,46 C368,58 356,62 344,56 C290,30 168,32 116,62 C102,68 92,60 96,50 Z', '#eab308', { sombra: 'M90,48 L370,40 L370,80 L90,80 Z', opSombra: .2, luz: 'M150,30 C200,20 270,20 320,32', anchoLuz: 4, borde: L4 })}
      ${forma('M206,-8 L250,-8 L247,20 L228,32 L209,20 Z', '#dc2626', { sombra: 'M200,8 L260,8 L260,40 L200,40 Z', opSombra: .24, borde: L4 })}
      ${estrella(228, 9, 12)}`,
  },
  jardinera: {
    color: `#16a34a`,
    arriba: 46,
    detras: `
      ${piernas('#15803d')}
      ${bota(166, 442, '#facc15', '#a16207', 8)}${bota(254, 442, '#facc15', '#a16207', 8, true)}
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,344 L340,344 L340,420 L90,420 Z" fill="#16a34a"/><path d="M158,300 L262,300 L266,346 L154,346 Z" fill="#16a34a" stroke="#151515" stroke-width="4"/><path d="M160,304 L134,256 M260,304 L286,256" stroke="#151515" stroke-width="18"/><path d="M160,304 L134,256 M260,304 L286,256" stroke="#16a34a" stroke-width="11"/>' })}
      <circle cx="166" cy="308" r="7" fill="url(#oro)" ${L4}/><circle cx="254" cy="308" r="7" fill="url(#oro)" ${L4}/>
      ${forma('M184,358 L236,358 L232,388 L188,388 Z', '#22c55e', { sombra: 'M170,374 L250,374 L250,400 L170,400 Z', borde: L4 })}
      <!-- la pala y el montón de tierra con el hueso -->
      ${miembro([[96, 282], [86, 430]], 13, 13, '#b45309', { borde: L })}
      ${forma('M62,420 L110,416 C114,440 104,460 90,466 C74,462 64,444 62,420 Z', '#9ca3af', { sombra: 'M50,420 L84,420 L84,470 L50,470 Z', opSombra: .22, luz: 'M100,426 C101,440 97,450 92,456', anchoLuz: 4, borde: L4 })}
      ${miembro([[128, 292], [92, 320], [90, 340]], 36, 28, '#f8fafc')}
      ${patita(92, 334, 21, 10)}
      <!-- maceta con flor -->
      ${miembro([[350, 396], [356, 350], [348, 316]], 8, 8, '#22c55e', { borde: L4 })}
      ${forma('M352,362 C370,344 390,346 398,354 C386,372 366,374 352,362 Z', '#4ade80', { borde: L4 })}
      ${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${f1(348 + Math.cos(a * Math.PI / 180) * 20)}" cy="${f1(306 + Math.sin(a * Math.PI / 180) * 20)}" r="14" fill="#f472b6" ${L4}/>`).join('')}<circle cx="348" cy="306" r="13" fill="#fde047" ${L4}/>
      ${forma('M318,394 L384,394 L374,452 L328,452 Z', '#c2613b', { sombra: 'M310,394 L340,394 L344,460 L310,460 Z', opSombra: .24, luz: 'M366,412 L362,440', anchoLuz: 5 })}
      ${forma('M312,384 h78 v16 h-78 Z', '#d9764c', { sombra: 'M300,394 L400,394 L400,410 L300,410 Z', borde: L4 })}
      ${miembro([[292, 292], [330, 330], [326, 382]], 36, 28, '#f8fafc', { lado: 1 })}
      ${patita(328, 386, 21, -10)}
      <g transform="translate(150,436) rotate(-24)"><g fill="#151515" stroke="#151515" stroke-width="10"><rect x="-22" y="-6" width="44" height="12"/><circle cx="-24" cy="-8" r="8"/><circle cx="-24" cy="8" r="8"/><circle cx="24" cy="-8" r="8"/><circle cx="24" cy="8" r="8"/></g><g fill="#fdf6e3"><rect x="-24" y="-6" width="48" height="12"/><circle cx="-24" cy="-8" r="8"/><circle cx="-24" cy="8" r="8"/><circle cx="24" cy="-8" r="8"/><circle cx="24" cy="8" r="8"/></g></g>
      ${forma('M92,466 C100,436 134,440 148,446 C166,430 202,438 214,466 Z', '#78502f', { sombra: 'M80,456 L230,456 L230,480 L80,480 Z', opSombra: .3, luz: 'M120,450 C132,446 140,448 146,453', anchoLuz: 4, opLuz: .3, borde: L4 })}`,
    delante: `
      <!-- sombrero de paja con cinta y flor -->
      <g transform="translate(0,4)">
      ${forma('M150,26 C150,-24 186,-44 230,-44 C276,-44 310,-20 310,28 Z', '#e9c46a', { sombra: 'M140,-50 L188,-50 C170,-20 170,4 178,30 L140,30 Z', opSombra: .2, luz: 'M262,-30 C286,-20 298,-4 300,12', anchoLuz: 8, dentro: '<path d="M150,4 h170 M156,-18 h160" stroke="#b8862b" stroke-width="3" stroke-dasharray="10 8" opacity=".7"/>' })}
      ${forma('M152,8 C190,-2 270,-2 308,10 L310,30 C270,18 190,18 150,28 Z', '#dc2626', { sombra: 'M140,18 L320,18 L320,40 L140,40 Z', opSombra: .22, borde: L4 })}
      ${forma('M70,46 C96,12 160,10 230,10 C300,10 366,18 392,46 C380,62 340,46 300,38 C250,28 190,28 150,40 C110,52 84,66 70,46 Z', '#f0d27c', { sombra: 'M60,44 L400,36 L400,80 L60,80 Z', opSombra: .18, luz: 'M130,22 C180,16 260,16 330,24', anchoLuz: 5 })}
      ${[0, 72, 144, 216, 288].map(a => `<circle cx="${f1(160 + Math.cos(a * Math.PI / 180) * 11)}" cy="${f1(14 + Math.sin(a * Math.PI / 180) * 11)}" r="8" fill="#fff" ${L4}/>`).join('')}<circle cx="160" cy="14" r="7" fill="#fbbf24" ${L4}/></g>`,
  },
  dj: {
    color: `#6d28d9`,
    arriba: 40,
    detras: `
      ${piernas('#312e81')}
      ${forma(TORSO, '#6d28d9', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M152,246 C170,300 250,300 268,246" fill="none" stroke="#a78bfa" stroke-width="12"/>' })}
      <!-- cadena de oro con croqueta -->
      ${cuentas([[158, 270], [182, 318], [210, 334], [238, 318], [262, 270]], 6, 15, '#fbbf24', '#fff6d0')}
      ${croqueta(210, 340, 0, 19)}
      <!-- mesa de mezclas -->
      ${forma('M70,388 L350,388 L364,460 L56,460 Z', '#64748b', { sombra: 'M40,436 L380,436 L380,470 L40,470 Z', opSombra: .35, luz: 'M90,397 L330,397', anchoLuz: 4, opLuz: .35, dentro: '<path d="M56,430 L370,430" stroke="#67e8f9" stroke-width="6"/>' })}
      ${[118, 302].map((x, i) => `<ellipse cx="${x}" cy="390" rx="52" ry="19" fill="#111827" ${L}/><ellipse cx="${x}" cy="390" rx="36" ry="12" fill="none" stroke="#4b5563" stroke-width="2"/><ellipse cx="${x}" cy="390" rx="17" ry="6" fill="${i ? '#22d3ee' : '#f472b6'}"/><circle cx="${x}" cy="390" r="3" fill="#151515"/>`).join('')}
      ${[182, 204, 226].map((x, i) => `<path d="M${x},440 v14" stroke="#4b5563" stroke-width="5" stroke-linecap="round"/><rect x="${x - 7}" y="${441 + i * 3}" width="14" height="7" rx="2" fill="${['#f472b6', '#fde047', '#22d3ee'][i]}" ${L4}/>`).join('')}
      ${miembro([[128, 292], [94, 330], [120, 374]], 38, 30, '#6d28d9')}
      ${patita(124, 382, 21, -20)}
      ${miembro([[292, 292], [328, 330], [300, 374]], 38, 30, '#6d28d9', { lado: 1 })}
      ${patita(296, 382, 21, 20)}
      <!-- notas -->
      ${[[58, 300, '#f472b6'], [372, 286, '#22d3ee'], [46, 226, '#fde047']].map(([x, y, c]) => `<g stroke="#151515" stroke-width="10" stroke-linecap="round" fill="none"><path d="M${x + 9},${y} v-32 q14,2 16,14"/></g><ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="${c}" ${L4}/><path d="M${x + 9},${y} v-32 q14,2 16,14" stroke="${c}" stroke-width="4" stroke-linecap="round" fill="none"/>`).join('')}`,
    delante: `
      <!-- cascos grandes -->
      <path d="M116,86 C106,2 184,0 236,0 C296,2 332,24 336,58" fill="none" stroke="#151515" stroke-width="24" stroke-linecap="round"/>
      <path d="M116,86 C106,2 184,0 236,0 C296,2 332,24 336,58" fill="none" stroke="#f472b6" stroke-width="13" stroke-linecap="round"/>
      <path d="M150,16 C178,7 206,6 236,6 C268,7 296,14 314,28" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
      ${forma('M92,70 C108,56 140,62 146,90 C152,124 140,148 118,146 C92,142 78,96 92,70 Z', '#f472b6', { sombra: 'M70,112 L170,112 L170,160 L70,160 Z', opSombra: .24, luz: 'M122,72 C134,80 138,90 139,102', anchoLuz: 6 })}
      <ellipse cx="114" cy="104" rx="14" ry="22" fill="#22d3ee" ${L4}/>`,
  },
  detective: {
    color: `#a9793f`,
    arriba: 70,
    detras: `
      ${piernas('#57534e')}
      ${zapato(164, 446, '#78350f', { flip: true })}${zapato(256, 446, '#78350f')}
      <!-- gabardina -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 330,392 336,434 L232,440 L210,404 L188,440 L84,434 C90,392 96,330 116,262 Z', '#b98a4e', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M164,246 L210,320 L256,246 Z" fill="#f8fafc"/><path d="M206,286 L214,286 L222,320 L210,334 L198,320 Z" fill="#dc2626" stroke="#151515" stroke-width="3"/><path d="M160,250 L176,330 L210,344 L244,330 L260,250" fill="none" stroke="#151515" stroke-width="5"/>' })}
      ${forma('M116,364 C170,380 250,380 304,364 L306,388 C250,404 170,404 114,388 Z', '#8a6232', { sombra: 'M100,382 L320,382 L320,420 L100,420 Z', borde: L4 })}
      <rect x="194" y="373" width="32" height="28" rx="5" fill="url(#oro)" ${L4}/>
      <!-- huellas -->
      ${[[48, 440, -20], [70, 462, 10], [372, 456, 16]].map(([x, y, r]) => `<g transform="translate(${x},${y}) rotate(${r})" fill="#64748b" stroke="#151515" stroke-width="2"><ellipse cx="0" cy="3" rx="9" ry="7"/><circle cx="-10" cy="-6" r="4"/><circle cx="-3" cy="-11" r="4"/><circle cx="6" cy="-10" r="4"/><circle cx="12" cy="-3" r="4"/></g>`).join('')}
      ${miembro([[128, 292], [96, 336], [118, 382]], 38, 30, '#b98a4e')}
      ${patita(122, 390, 21, -15)}
      <!-- la lupa, con una miga a la vista -->
      ${miembro([[292, 292], [330, 340], [342, 372]], 38, 30, '#b98a4e', { lado: 1 })}
      ${miembro([[340, 372], [354, 332]], 17, 17, '#78350f', { borde: L })}
      <circle cx="362" cy="296" r="42" fill="#151515"/><circle cx="362" cy="296" r="34" fill="#e0f2fe"/>
      ${croqueta(364, 298, -18, 24)}
      <circle cx="362" cy="296" r="37" fill="none" stroke="#f59e0b" stroke-width="7"/><path d="M340,282 C346,270 358,266 368,267" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      ${patita(340, 372, 21, 30)}`,
    delante: `
      <!-- gorra de cazar ciervos (de cazar croquetas) -->
      ${forma('M128,40 C132,-16 178,-42 230,-42 C284,-42 324,-12 328,40 C290,20 172,18 128,40 Z', '#a9793f', { sombra: 'M110,-50 L178,-50 C150,-18 150,16 162,46 L110,52 Z', opSombra: .22, luz: 'M262,-28 C292,-18 308,0 314,18', anchoLuz: 8, dentro: '<g stroke="#6b4a22" stroke-width="4" opacity=".75"><path d="M160,-50 v100 M194,-50 v100 M228,-50 v100 M262,-50 v100 M296,-50 v100 M110,-22 h240 M110,6 h240"/></g>' })}
      ${forma('M316,26 C340,22 376,34 392,58 C368,62 336,52 306,40 Z', '#8a6232', { sombra: 'M300,46 L400,46 L400,70 L300,70 Z', borde: L4 })}
      ${forma('M136,30 C112,32 80,46 66,70 C94,72 122,58 152,42 Z', '#8a6232', { sombra: 'M60,56 L160,56 L160,80 L60,80 Z', borde: L4 })}
      <path d="M228,-42 c-24,-20 -36,0 -10,6 M228,-42 c24,-20 36,0 10,6" fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M228,-42 c-24,-20 -36,0 -10,6 M228,-42 c24,-20 36,0 10,6" fill="none" stroke="#8a6232" stroke-width="4" stroke-linecap="round"/>`,
  },
  surfista: {
    color: `#0ea5e9`,
    detras: `
      <!-- la tabla, clavada a su lado -->
      ${forma('M366,104 C404,150 414,260 398,370 C392,420 380,450 366,452 C350,450 338,420 332,370 C318,260 330,150 366,104 Z', '#fde047', { sombra: 'M300,100 L356,100 L350,460 L300,460 Z', opSombra: .18, luz: 'M386,180 C398,230 400,290 392,344', anchoLuz: 8, opLuz: .6, dentro: '<path d="M366,104 L366,452" stroke="#f97316" stroke-width="16"/><path d="M310,300 L420,270" stroke="#ef4444" stroke-width="14"/>' })}
      ${piernas(PIEL)}
      ${piesPerro(442)}
      ${forma(TORSO, '#0ea5e9', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,344 q30,-24 60,0 t60,0 t60,0 t60,0 L340,372 q-30,-24 -60,0 t-60,0 t-60,0 t-70,0 Z" fill="#f8fafc"/>' })}
      ${forma('M140,388 L280,388 L292,434 L220,436 L210,418 L200,436 L128,434 Z', '#f97316', { sombra: 'M110,414 L310,414 L310,450 L110,450 Z', opSombra: .2, dentro: '<g fill="#fde047"><circle cx="156" cy="412" r="8"/><circle cx="186" cy="398" r="6"/><circle cx="246" cy="406" r="8"/><circle cx="268" cy="426" r="6"/></g>' })}
      <!-- collar de flores -->
      ${[[148, 272], [160, 298], [178, 318], [202, 328], [228, 324], [250, 308], [266, 286]].map(([x, y], i) => `<g transform="translate(${x},${y})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${f1(Math.cos(a * Math.PI / 180) * 10)}" cy="${f1(Math.sin(a * Math.PI / 180) * 10)}" r="8" fill="${['#f472b6', '#f8fafc', '#fb923c'][i % 3]}" stroke="#151515" stroke-width="3"/>`).join('')}<circle r="6" fill="#fde047" stroke="#151515" stroke-width="3"/></g>`).join('')}
      ${miembro([[128, 290], [92, 300], [62, 270]], 38, 28, PIEL)}
      ${patita(56, 262, 21, 130)}
      ${miembro([[292, 292], [318, 344], [338, 356]], 38, 28, PIEL, { lado: 1 })}
      ${patita(342, 356, 21, -40)}
      <!-- la ola -->
      ${forma('M40,462 C44,420 70,396 104,398 C130,402 130,430 108,428 C114,442 130,448 146,444 C168,428 196,438 206,450 C232,436 262,444 270,462 Z', '#38bdf8', { sombra: 'M30,448 L290,448 L290,480 L30,480 Z', opSombra: .2, luz: 'M58,440 C62,420 78,408 98,408', anchoLuz: 6, opLuz: .8, borde: L4 })}
      ${[[52, 394, 8], [70, 376, 6], [128, 392, 6], [182, 426, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e0f2fe" ${L4}/>`).join('')}`,
    delante: `
      <!-- gafas de sol subidas a la frente -->
      <g transform="translate(0,-4) rotate(8 250 42)">
      <path d="M168,44 L126,56 M334,48 L352,62" stroke="#151515" stroke-width="10" stroke-linecap="round"/>
      ${forma('M166,30 C182,20 224,22 234,34 C234,58 220,70 198,68 C176,66 164,52 166,30 Z', '#f97316', { sombra: 'M150,50 L250,50 L250,80 L150,80 Z', opSombra: .3, luz: 'M178,34 L196,32', anchoLuz: 7, opLuz: .8 })}
      ${forma('M262,34 C274,22 316,22 334,32 C334,54 322,68 300,68 C278,68 262,56 262,34 Z', '#f97316', { sombra: 'M250,50 L350,50 L350,80 L250,80 Z', opSombra: .3, luz: 'M276,34 L294,32', anchoLuz: 7, opLuz: .8 })}
      <path d="M232,36 Q248,28 264,36" fill="none" stroke="#151515" stroke-width="8"/></g>`,
  },
  ninja: {
    color: `#3b5488`,
    detras: `
      <!-- el sofá, su territorio -->
      ${forma('M52,452 L52,290 C52,258 92,250 116,270 C150,240 270,240 304,270 C328,250 368,258 368,290 L368,452 Z', '#14b8a6', { sombra: 'M40,240 L96,240 L96,470 L40,470 Z', opSombra: .24, luz: 'M350,292 L350,370', anchoLuz: 8, dentro: '<path d="M70,452 V300 M350,452 V300" stroke="#0f766e" stroke-width="4"/>' })}
      ${forma('M36,372 C36,350 92,350 92,372 L92,452 L36,452 Z', '#2dd4bf', { sombra: 'M20,420 L100,420 L100,470 L20,470 Z', opSombra: .2, luz: 'M50,362 C62,357 74,358 82,364', anchoLuz: 5 })}
      ${forma('M328,372 C328,350 384,350 384,372 L384,452 L328,452 Z', '#2dd4bf', { sombra: 'M310,420 L400,420 L400,470 L310,470 Z', opSombra: .2, luz: 'M342,362 C354,357 366,358 374,364', anchoLuz: 5 })}
      ${forma('M84,430 L336,430 L336,462 L84,462 Z', '#0d9488', { sombra: 'M70,448 L350,448 L350,480 L70,480 Z', luz: 'M100,437 L320,437', anchoLuz: 4 })}
      <!-- el cojín conquistado -->
      ${forma('M296,306 C320,320 352,314 372,300 C366,326 368,352 378,372 C352,362 322,364 298,376 C308,354 308,330 296,306 Z', '#f472b6', { sombra: 'M290,344 L390,344 L390,390 L290,390 Z', opSombra: .2, luz: 'M326,320 C340,321 352,318 360,313', anchoLuz: 4, borde: L4 })}
      ${sentada('#3b5488', { barriga: '#5773ab', colorPies: PIEL, colorManos: PIEL })}
      ${forma('M124,370 C170,388 250,388 298,370 L300,392 C250,410 170,410 120,392 Z', '#dc2626', { sombra: 'M100,386 L320,386 L320,420 L100,420 Z', luz: 'M150,378 C200,392 240,392 276,378', anchoLuz: 4, borde: L4 })}
      <path d="M168,262 L242,356 M254,262 L190,344" stroke="#8aa3d1" stroke-width="7" stroke-linecap="round"/>
      <!-- estrellas ninja, de cartón -->
      ${[[56, 268, 24], [378, 232, 20]].map(([x, y, r]) => `<path d="M${x},${y - r} L${x + r * .3},${y - r * .3} L${x + r},${y} L${x + r * .3},${y + r * .3} L${x},${y + r} L${x - r * .3},${y + r * .3} L${x - r},${y} L${x - r * .3},${y - r * .3} Z" fill="#cbd5e1" ${L4}/><circle cx="${x}" cy="${y}" r="5" fill="#475569" ${L4}/>`).join('')}`,
    delante: `
      <!-- cinta ninja con las puntas al viento -->
      <g transform="translate(0,24)">
      ${cinta([[124, 34], [88, 14], [56, 26], [26, 8]], 22, 8, ['#dc2626'])}
      ${cinta([[126, 46], [94, 52], [72, 80], [46, 86]], 20, 7, ['#b91c1c'])}
      ${forma('M118,54 C160,20 282,10 338,38 L334,10 C282,-20 160,-10 116,26 Z', '#3b5488', { sombra: 'M100,36 L350,24 L350,70 L100,70 Z', opSombra: .3, luz: 'M150,14 C200,-4 262,-6 312,10', anchoLuz: 5, colorLuz: '#94a3b8', opLuz: .6, borde: L4 })}
      ${forma('M196,-2 L272,-6 L274,22 L198,26 Z', '#cbd5e1', { sombra: 'M180,14 L290,14 L290,30 L180,30 Z', opSombra: .2, luz: 'M208,4 L260,1', anchoLuz: 4, opLuz: .8, borde: L4 })}
      <circle cx="235" cy="12" r="6" fill="#334155"/><circle cx="225" cy="4" r="3" fill="#334155"/><circle cx="235" cy="1" r="3" fill="#334155"/><circle cx="245" cy="4" r="3" fill="#334155"/></g>`,
  },
  abuelita: {
    color: `#a78bfa`,
    arriba: 68,
    detras: `
      <!-- mecedora -->
      ${forma('M74,450 L74,262 C74,232 110,226 130,248 L130,450 Z', '#92400e', { sombra: 'M60,230 L96,230 L96,460 L60,460 Z', opSombra: .24, luz: 'M118,266 L118,420', anchoLuz: 5 })}
      ${forma('M290,450 L290,248 C310,226 346,232 346,262 L346,450 Z', '#92400e', { sombra: 'M280,230 L306,230 L306,460 L280,460 Z', opSombra: .24, luz: 'M334,266 L334,420', anchoLuz: 5 })}
      <path d="M50,442 C130,470 290,470 370,442" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M50,442 C130,470 290,470 370,442" fill="none" stroke="#b45309" stroke-width="10" stroke-linecap="round"/>
      ${sentada('#a78bfa', { barriga: '#ddd6fe', colorMuslos: '#7c6bb0', colorPies: '#f472b6', colorManos: PIEL })}
      <!-- toquilla -->
      ${forma('M112,258 C160,284 260,284 308,258 C322,290 300,320 270,324 L210,366 L150,324 C120,320 98,290 112,258 Z', '#f472b6', { sombra: 'M90,310 L330,310 L330,380 L90,380 Z', opSombra: .2, luz: 'M150,288 C190,300 230,300 270,288', anchoLuz: 5, borde: L4, dentro: '<path d="M120,290 q15,14 30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke="#be185d" stroke-width="3"/>' })}
      <circle cx="210" cy="296" r="11" fill="url(#oro)" ${L4}/>
      <!-- la bufanda sin fin: cuelga de las agujas y se va serpenteando por el suelo -->
      ${miembro([[226, 396], [232, 440], [268, 454], [304, 434], [330, 416], [360, 436]], 36, 34, '#22d3ee', { borde: L, luz: false, dentro: '<path d="M230,392 C234,430 230,450 266,452 C308,454 304,414 334,416 C354,418 362,434 366,446" fill="none" stroke="#f8fafc" stroke-width="56" stroke-dasharray="9 19"/>' })}
      <path d="M368,424 l18,-8 M372,434 l20,-1 M372,444 l18,8 M366,452 l12,13" fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M368,424 l18,-8 M372,434 l20,-1 M372,444 l18,8 M366,452 l12,13" fill="none" stroke="#22d3ee" stroke-width="4" stroke-linecap="round"/>
      ${forma('M158,372 L266,372 L262,406 L162,406 Z', '#22d3ee', { sombra: 'M140,394 L280,394 L280,420 L140,420 Z', opSombra: .2, borde: L4, dentro: '<path d="M150,384 h130 M150,397 h130" stroke="#f8fafc" stroke-width="6"/>' })}
      <path d="M118,352 L226,398 M304,352 L196,398" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M118,352 L226,398 M304,352 L196,398" stroke="#e5e7eb" stroke-width="5" stroke-linecap="round"/>
      <circle cx="116" cy="351" r="8" fill="#dc2626" ${L4}/><circle cx="306" cy="351" r="8" fill="#dc2626" ${L4}/>
      ${patita(160, 376, 21, -35)}${patita(262, 376, 21, 35)}
      <path d="M94,438 C130,414 138,396 170,400" fill="none" stroke="#0e7490" stroke-width="5" stroke-linecap="round"/>
      <circle cx="70" cy="436" r="30" fill="#22d3ee" ${L}/><path d="M46,422 C62,440 84,444 98,438 M54,412 C74,420 90,432 92,452 M44,444 C58,456 74,460 84,458 M72,408 C58,424 54,444 60,462" fill="none" stroke="#0e7490" stroke-width="3" stroke-linecap="round"/><path d="M60,416 C68,411 76,411 82,414" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`,
    delante: `
      <!-- moño blanco con horquillas y gafitas en la punta de la nariz -->
      ${forma('M180,4 C168,-30 196,-54 228,-52 C264,-52 288,-28 276,6 C250,18 204,18 180,4 Z', '#e5e7eb', { sombra: 'M160,-20 L204,-20 C196,-4 204,10 214,24 L160,24 Z', opSombra: .18, luz: 'M250,-40 C262,-34 268,-22 268,-12', anchoLuz: 6, opLuz: .9, dentro: '<path d="M192,-22 C212,-44 250,-42 262,-20 C250,-4 214,-4 208,-22 C216,-34 238,-32 240,-20" fill="none" stroke="#9ca3af" stroke-width="3" stroke-linecap="round"/>' })}
      <path d="M186,-42 L268,-4 M270,-42 L190,-2" stroke="#151515" stroke-width="8" stroke-linecap="round"/><path d="M186,-42 L268,-4 M270,-42 L190,-2" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>
      ${forma('M122,48 C130,8 170,-4 228,-2 C290,-4 330,10 338,44 C300,22 270,18 230,30 C190,16 150,26 122,48 Z', '#e5e7eb', { sombra: 'M100,28 L360,20 L360,60 L100,60 Z', opSombra: .14, luz: 'M164,12 C190,2 214,6 228,18', anchoLuz: 4, opLuz: .9, borde: L4 })}
      <g fill="#e0f2fe" fill-opacity=".22" stroke="#151515" stroke-width="9"><circle cx="221" cy="101" r="27"/><circle cx="295" cy="98" r="22"/></g><g fill="none" stroke="#fbbf24" stroke-width="4"><circle cx="221" cy="101" r="27"/><circle cx="295" cy="98" r="22"/><path d="M247,95 q14,-10 27,-2 M194,100 L130,78"/></g>
      <path d="M205,90 q8,-10 20,-9 M283,88 q8,-9 16,-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`,
  },
  doctora: {
    color: `#f8fafc`,
    arriba: 48,
    detras: `
      ${piernas('#0d9488')}
      ${zapato(164, 446, '#f8fafc', { flip: true, suela: '#14b8a6' })}${zapato(256, 446, '#f8fafc', { suela: '#14b8a6' })}
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 326,388 320,428 L100,428 C94,388 96,330 116,262 Z', '#f8fafc', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M170,246 L212,330 L254,246 Z" fill="#14b8a6"/><path d="M168,250 L212,338 L212,430 M256,250 L212,338" fill="none" stroke="#151515" stroke-width="4"/><path d="M126,372 h50 v34 h-50 Z M248,372 h50 v34 h-50 Z" fill="#eef2f7" stroke="#151515" stroke-width="3"/>' })}
      <!-- la placa con su huella -->
      ${forma('M254,324 h38 v30 h-38 Z', '#fde68a', { borde: L4 })}<g fill="#b45309"><ellipse cx="273" cy="344" rx="7" ry="5"/><circle cx="264" cy="336" r="3"/><circle cx="270" cy="332" r="3"/><circle cx="278" cy="332" r="3"/><circle cx="283" cy="337" r="3"/></g>
      <!-- fonendo -->
      <path d="M160,268 C146,330 160,362 186,362 C212,362 224,330 214,300 M186,362 C190,392 224,400 240,380" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M160,268 C146,330 160,362 186,362 C212,362 224,330 214,300 M186,362 C190,392 224,400 240,380" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <circle cx="244" cy="376" r="18" fill="url(#cromo)" ${L}/><circle cx="244" cy="376" r="8" fill="#e5e7eb" ${L4}/>
      <!-- tablilla con la receta -->
      ${miembro([[128, 292], [92, 330], [88, 364]], 38, 30, '#f8fafc')}
      <g transform="rotate(-8 80 378)">${forma('M42,330 h80 v100 h-80 Z', '#b45309', { sombra: 'M30,330 L58,330 L58,440 L30,440 Z' })}${forma('M50,344 h64 v78 h-64 Z', '#fdfcf7', { borde: L4 })}${forma('M66,322 h32 v18 h-32 Z', '#cbd5e1', { borde: L4 })}${croqueta(82, 368, 0, 17)}<path d="M60,392 h44 M60,404 h44 M60,414 h28" stroke="#475569" stroke-width="4" stroke-linecap="round"/></g>
      ${patita(112, 396, 20, -30)}
      <!-- el brazo del jarabe -->
      ${miembro([[292, 292], [334, 322], [352, 356]], 38, 30, '#f8fafc', { lado: 1 })}
      ${forma('M340,316 h36 v14 c10,8 12,16 12,28 v34 c0,8 -6,10 -12,10 h-36 c-6,0 -12,-2 -12,-10 v-34 c0,-12 2,-20 12,-28 Z', '#c2410c', { sombra: 'M320,310 L346,310 L346,410 L320,410 Z', opSombra: .24, luz: 'M376,352 L376,390', anchoLuz: 5, dentro: '<path d="M320,356 h80 v28 h-80 Z" fill="#fdfcf7"/><path d="M358,361 v18 M349,370 h18" stroke="#16a34a" stroke-width="7"/>' })}
      ${forma('M342,302 h32 v16 h-32 Z', '#f8fafc', { borde: L4 })}
      ${patita(346, 386, 20, 30)}`,
    delante: `
      <!-- gorro de quirófano y espejo frontal -->
      ${forma('M126,42 C120,-6 170,-32 232,-32 C292,-32 342,-6 338,40 C300,20 170,18 126,42 Z', '#14b8a6', { sombra: 'M100,-40 L174,-40 C146,-10 146,20 160,46 L100,54 Z', opSombra: .22, luz: 'M262,-20 C296,-12 314,2 322,18', anchoLuz: 8, dentro: '<g fill="#99f6e4"><circle cx="190" cy="-8" r="5"/><circle cx="240" cy="-18" r="5"/><circle cx="286" cy="-2" r="5"/><circle cx="166" cy="14" r="5"/><circle cx="220" cy="8" r="5"/></g>' })}
      <path d="M126,44 C170,20 292,16 338,40" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M126,44 C170,20 292,16 338,40" fill="none" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
      <circle cx="262" cy="24" r="30" fill="url(#cromo)" ${L}/><circle cx="262" cy="24" r="18" fill="url(#cristal)" stroke="#64748b" stroke-width="3"/><circle cx="262" cy="24" r="6" fill="#334155"/><path d="M244,12 q8,-10 20,-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  },
  vaquera: {
    color: `#92400e`,
    arriba: 66,
    detras: `
      <!-- el lazo, que ya ha pillado una croqueta -->
      <path d="M58,262 C20,330 36,400 96,420 C130,430 120,396 100,384" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M58,262 C20,330 36,400 96,420 C130,430 120,396 100,384" fill="none" stroke="#e9c46a" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="70" cy="206" rx="42" ry="62" fill="none" stroke="#151515" stroke-width="13"/><ellipse cx="70" cy="206" rx="42" ry="62" fill="none" stroke="#e9c46a" stroke-width="6"/>
      <path d="M42,184 L56,200 M84,210 L104,200" stroke="#151515" stroke-width="4" stroke-linecap="round"/>
      ${[[[48, 150], [40, 164], [42, 180]], [[57, 201], [68, 210], [82, 210]], [[105, 198], [113, 186], [111, 170]]].map(p => miembro(p, 23, 23, '#c2502f', { borde: L, opLuz: .6 })).join('')}
      ${piernas('#1d4ed8')}
      ${bota(166, 440, '#92400e', '#451a03', 10, true)}${bota(254, 440, '#92400e', '#451a03', 10)}
      ${forma(TORSO, '#ef4444', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,300 h250 M90,340 h250 M90,380 h250 M150,240 v180 M190,240 v180 M230,240 v180 M270,240 v180" stroke="#fecaca" stroke-width="5" opacity=".7"/>' })}
      ${forma('M116,262 C126,320 132,368 134,412 L182,412 C172,350 166,300 168,256 Z', '#92400e', { sombra: 'M100,340 L190,340 L190,420 L100,420 Z', luz: 'M152,280 C156,320 162,360 168,396', anchoLuz: 4, dentro: '<path d="M126,372 l4,14 M142,374 l4,14 M158,376 l4,14" stroke="#451a03" stroke-width="4" stroke-linecap="round"/>' })}
      ${forma('M304,262 C294,320 288,368 286,412 L238,412 C248,350 254,300 252,256 Z', '#92400e', { sombra: 'M230,340 L320,340 L320,420 L230,420 Z', luz: 'M270,280 C268,320 262,360 258,396', anchoLuz: 4, dentro: '<path d="M290,372 l-4,14 M274,374 l-4,14 M258,376 l-4,14" stroke="#451a03" stroke-width="4" stroke-linecap="round"/>' })}
      ${estrella(268, 322, 20, 'url(#oro)')}<circle cx="268" cy="322" r="5" fill="#b45309"/>
      ${forma('M126,388 C170,402 250,402 294,388 L294,408 C250,422 170,422 126,408 Z', '#451a03', { borde: L4 })}
      <rect x="192" y="391" width="36" height="28" rx="6" fill="url(#oro)" ${L4}/>
      ${miembro([[128, 290], [84, 300], [62, 262]], 38, 28, '#ef4444')}
      ${patita(58, 262, 21, 130)}
      ${miembro([[292, 292], [340, 328], [304, 378]], 38, 30, '#ef4444', { lado: 1 })}
      ${patita(300, 382, 21, 35)}
      ${forma('M146,260 C190,276 240,276 276,260 L214,330 Z', '#facc15', { sombra: 'M140,290 L280,290 L280,340 L140,340 Z', opSombra: .2, luz: 'M172,272 C200,280 230,280 254,272', anchoLuz: 4, borde: L4 })}`,
    delante: `
      <!-- sombrero de ala ancha -->
      <g transform="translate(0,6)">
      ${forma('M148,26 C144,-24 160,-58 190,-56 C206,-54 214,-40 230,-40 C246,-40 254,-54 272,-56 C300,-58 316,-24 312,28 Z', '#b45309', { sombra: 'M130,-66 L184,-66 C166,-30 168,0 178,34 L130,34 Z', opSombra: .24, luz: 'M282,-44 C298,-30 302,-12 302,6', anchoLuz: 8 })}
      ${forma('M150,4 C190,-4 270,-4 310,6 L312,26 C270,16 190,16 148,24 Z', '#451a03', { borde: L4 })}
      ${estrella(230, 11, 12)}
      ${forma('M46,6 C60,-10 84,6 108,18 C150,32 190,20 232,20 C276,20 320,30 356,16 C378,6 396,-8 408,8 C402,42 360,56 304,46 C250,36 200,38 150,48 C94,58 52,42 46,6 Z', '#c2611a', { sombra: 'M40,34 L420,26 L420,70 L40,70 Z', opSombra: .24, luz: 'M76,14 C100,28 130,34 170,30', anchoLuz: 5 })}</g>`,
  },
  maga: {
    color: `#1f2937`,
    arriba: 112,
    detras: `
      <!-- capa -->
      ${forma('M112,268 C70,330 56,390 40,458 C100,440 130,462 172,448 L248,448 C290,462 320,440 380,458 C364,390 350,330 308,268 Z', '#4c1d95', { sombra: 'M30,260 L130,260 L120,470 L30,470 Z', opSombra: .28, luz: 'M330,320 C346,360 356,398 362,428', anchoLuz: 8, dentro: '<g fill="#fde047"><circle cx="76" cy="420" r="5"/><circle cx="96" cy="370" r="4"/><circle cx="344" cy="418" r="5"/><circle cx="330" cy="360" r="4"/></g>' })}
      ${piernas('#111827')}
      ${zapato(164, 446, '#111827', { flip: true })}${zapato(256, 446, '#111827')}
      ${forma(TORSO, '#1f2937', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 9, colorLuz: '#9ca3af', opLuz: .6, dentro: '<path d="M162,246 L210,372 L258,246 Z" fill="#f8fafc"/><path d="M162,250 L210,376 L258,250" fill="none" stroke="#dc2626" stroke-width="9"/>' })}
      ${forma('M210,292 L176,276 L178,308 Z M210,292 L244,276 L242,308 Z', '#dc2626', { borde: L4 })}<circle cx="210" cy="292" r="9" fill="#b91c1c" ${L4}/>
      <circle cx="210" cy="324" r="5" fill="#1f2937"/><circle cx="210" cy="346" r="5" fill="#1f2937"/>
      <!-- varita -->
      ${miembro([[128, 290], [86, 306], [66, 268]], 38, 28, '#1f2937')}
      <path d="M72,270 L30,180" stroke="#151515" stroke-width="17" stroke-linecap="round"/><path d="M72,270 L30,180" stroke="#111827" stroke-width="9" stroke-linecap="round"/><path d="M38,197 L30,180" stroke="#f8fafc" stroke-width="9" stroke-linecap="round"/>
      ${patita(64, 262, 21, 140)}
      ${estrella(34, 158, 22)}${estrella(68, 136, 11)}${estrella(24, 214, 9)}${estrella(84, 190, 8, '#f9a8d4')}
      <!-- la chistera de las croquetas -->
      ${miembro([[292, 292], [334, 318], [348, 344]], 38, 28, '#1f2937', { lado: 1 })}
      ${croqueta(330, 348, -30, 22)}${croqueta(372, 340, 26, 22)}${croqueta(352, 320, 4, 22)}
      ${forma('M320,362 L386,362 L378,446 L328,446 Z', '#111827', { sombra: 'M310,360 L340,360 L340,456 L310,456 Z', opSombra: .4, luz: 'M370,376 L366,432', anchoLuz: 6, colorLuz: '#9ca3af', opLuz: .6, dentro: '<path d="M310,384 h90" stroke="#dc2626" stroke-width="14"/>' })}
      <ellipse cx="353" cy="362" rx="48" ry="12" fill="#1f2937" ${L}/><ellipse cx="353" cy="362" rx="32" ry="6" fill="#030712"/>
      ${croqueta(354, 356, 0, 18)}
      ${patita(322, 392, 20, -20)}`,
    delante: `
      <!-- sombrero de pico con lunas y estrellas -->
      <g transform="translate(0,10)">
      ${forma('M140,34 C168,-20 196,-74 216,-104 C232,-112 262,-110 292,-86 C270,-90 256,-86 252,-74 C276,-46 298,-6 318,34 C270,18 190,18 140,34 Z', '#6d28d9', { sombra: 'M120,-120 L214,-120 C190,-64 176,-12 180,40 L120,44 Z', opSombra: .24, luz: 'M262,-48 C278,-26 292,-4 300,12', anchoLuz: 8, dentro: '<g fill="#fde047"><path d="M224,-70 a16,16 0 1 0 14,24 a13,13 0 0 1 -14,-24 Z"/><circle cx="196" cy="-30" r="5"/><circle cx="262" cy="-24" r="6"/><circle cx="232" cy="-4" r="4"/><circle cx="176" cy="6" r="4"/></g>' })}
      ${forma('M96,44 C130,16 180,10 228,10 C280,10 334,18 362,44 C344,58 300,32 228,32 C160,32 118,58 96,44 Z', '#7c3aed', { sombra: 'M80,36 L380,30 L380,70 L80,70 Z', opSombra: .22, luz: 'M150,22 C200,14 260,14 312,24', anchoLuz: 4, borde: L4 })}
      ${estrella(292, -88, 16)}</g>`,
  },
  cartera: {
    color: `#1e40af`,
    arriba: 40,
    detras: `
      <!-- el buzón amarillo -->
      ${forma('M330,300 C330,272 396,272 396,300 L396,400 L330,400 Z', '#facc15', { sombra: 'M320,270 L346,270 L346,410 L320,410 Z', opSombra: .2, luz: 'M382,304 L382,382', anchoLuz: 6, opLuz: .6, dentro: '<path d="M342,310 h42" stroke="#151515" stroke-width="7" stroke-linecap="round"/><path d="M344,336 h38 v26 h-38 Z" fill="#fff" stroke="#151515" stroke-width="3"/><path d="M344,336 l19,14 l19,-14" fill="none" stroke="#151515" stroke-width="3"/>' })}
      ${miembro([[363, 400], [363, 458]], 16, 16, '#475569', { borde: L })}
      ${piernas('#1f2937')}
      ${zapato(164, 446, '#1f2937', { flip: true })}${zapato(256, 446, '#1f2937')}
      ${forma(TORSO, '#2563eb', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M174,246 L210,296 L246,246 Z" fill="#f8fafc"/><path d="M210,296 L210,412" stroke="#1e3a8a" stroke-width="5"/><path d="M90,388 h250" stroke="#facc15" stroke-width="12"/>' })}
      <!-- la cartera en bandolera, a rebosar -->
      <path d="M284,262 L134,386" stroke="#151515" stroke-width="19" stroke-linecap="round"/><path d="M284,262 L134,386" stroke="#92400e" stroke-width="11" stroke-linecap="round"/>
      <g transform="rotate(-16 112 372)">${forma('M84,344 h56 v40 h-56 Z', '#fdfcf7', { borde: L4 })}</g><g transform="rotate(10 140 372)">${forma('M114,342 h54 v40 h-54 Z', '#fca5a5', { borde: L4 })}</g>
      ${forma('M72,372 L178,372 L174,440 C130,452 112,452 76,440 Z', '#b45309', { sombra: 'M60,418 L190,418 L190,460 L60,460 Z', opSombra: .24, luz: 'M160,384 L158,428', anchoLuz: 5 })}
      ${forma('M70,368 L180,368 L176,398 C130,414 116,414 74,398 Z', '#92400e', { sombra: 'M60,392 L190,392 L190,420 L60,420 Z', luz: 'M90,377 L160,377', anchoLuz: 4, borde: L4 })}
      <circle cx="125" cy="402" r="8" fill="url(#oro)" ${L4}/>
      ${miembro([[128, 292], [92, 326], [98, 362]], 36, 28, '#2563eb')}
      ${patita(102, 368, 20, -10)}
      <!-- la carta en alto -->
      ${miembro([[292, 292], [330, 340], [306, 376]], 38, 30, '#2563eb', { lado: 1 })}
      <g transform="rotate(-10 292 388)">${forma('M248,362 h92 v58 h-92 Z', '#fdfcf7', { sombra: 'M240,400 L350,400 L350,430 L240,430 Z', opSombra: .12, dentro: '<path d="M248,362 L294,396 L340,362" fill="none" stroke="#151515" stroke-width="4"/>' })}<circle cx="294" cy="396" r="11" fill="#dc2626" ${L4}/></g>
      ${patita(324, 396, 20, -30)}`,
    delante: `
      <!-- gorra de cartera -->
      ${forma('M130,40 C126,-12 178,-34 232,-34 C290,-34 334,-12 332,36 C290,18 172,18 130,40 Z', '#2563eb', { sombra: 'M110,-44 L180,-44 C154,-14 154,18 166,46 L110,52 Z', opSombra: .24, luz: 'M262,-22 C292,-16 310,0 316,16', anchoLuz: 8 })}
      ${forma('M130,28 C180,10 280,8 332,24 L334,42 C280,24 180,26 128,48 Z', '#facc15', { borde: L4 })}
      ${forma('M300,28 C336,20 380,34 396,58 C372,68 334,56 292,40 Z', '#1e3a8a', { sombra: 'M280,48 L410,48 L410,76 L280,76 Z', luz: 'M330,32 C350,32 368,40 380,50', anchoLuz: 4, borde: L4 })}
      <g transform="translate(236,-8)">${forma('M-22,-13 h44 v28 h-44 Z', '#facc15', { borde: L4 })}<path d="M-22,-13 L0,4 L22,-13" fill="none" stroke="#151515" stroke-width="3"/></g>`,
  },
  pintora: {
    color: `#f1f5f9`,
    arriba: 66,
    detras: `
      <!-- caballete con su obra -->
      <g transform="translate(-14,0)">
      <path d="M358,250 L330,462 M358,250 L394,462" stroke="#151515" stroke-width="17" stroke-linecap="round"/><path d="M358,250 L330,462 M358,250 L394,462" stroke="#b45309" stroke-width="8" stroke-linecap="round"/>
      ${forma('M312,292 h90 v100 h-90 Z', '#fdfcf7', { dentro: '<path d="M312,362 h90 v32 h-90 Z" fill="#a7f3d0"/>' })}
      ${croqueta(357, 340, -20, 32)}
      ${forma('M306,392 h102 v13 h-102 Z', '#92400e', { borde: L4 })}</g>
      ${piernas('#475569')}
      ${zapato(164, 446, '#dc2626', { flip: true })}${zapato(256, 446, '#dc2626')}
      ${forma(TORSO, '#e2e8f0', { sombra: TORSO_SOMBRA, luz: TORSO_LUZ, anchoLuz: 10, dentro: [[160, 330, '#ef4444', 14], [248, 388, '#3b82f6', 16], [182, 394, '#22c55e', 10], [262, 326, '#facc15', 11], [212, 366, '#a855f7', 8]].map(([x, y, c, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x + r}" cy="${y + r * .7}" r="${r * .35}" fill="${c}"/><circle cx="${x - r * .9}" cy="${y + r * .9}" r="${r * .25}" fill="${c}"/>`).join('') })}
      <!-- paleta -->
      ${miembro([[128, 292], [94, 334], [112, 372]], 38, 30, '#e2e8f0')}
      ${forma('M40,384 C40,354 82,340 122,350 C156,360 160,392 136,400 C118,404 122,418 112,428 C90,446 40,420 40,384 Z', '#d6a268', { sombra: 'M30,406 L170,406 L170,450 L30,450 Z', opSombra: .22, luz: 'M60,366 C74,354 96,352 114,357', anchoLuz: 5 })}
      ${[[62, 380, '#ef4444'], [82, 364, '#facc15'], [106, 366, '#3b82f6'], [66, 405, '#22c55e'], [92, 414, '#a855f7']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="8" fill="${c}" ${L4}/>`).join('')}
      ${patita(130, 392, 20, -30)}
      <!-- pincel en alto -->
      ${miembro([[292, 292], [318, 344], [300, 372]], 38, 30, '#e2e8f0', { lado: 1 })}
      <path d="M262,412 L332,344" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M262,412 L332,344" stroke="#dc2626" stroke-width="7" stroke-linecap="round"/>
      ${forma('M326,338 C332,318 354,310 362,312 C362,332 350,350 338,352 Z', '#b45309', { borde: L4, dentro: '<path d="M344,310 h26 v24 Z" fill="#f59e0b"/>' })}
      ${patita(298, 378, 20, 40)}`,
    delante: `
      <!-- boina -->
      ${forma('M112,34 C96,-6 150,-36 222,-34 C300,-34 362,-10 344,28 C326,46 288,14 228,14 C176,14 134,52 112,34 Z', '#dc2626', { sombra: 'M90,-44 L166,-44 C130,-16 128,16 148,46 L90,52 Z', opSombra: .24, luz: 'M266,-22 C300,-18 326,-6 332,8', anchoLuz: 9 })}
      <path d="M224,-34 q2,-18 16,-22" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M224,-34 q2,-18 16,-22" fill="none" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>`,
  },
  // ---------- Briskas de Japón (2026-12-28, «Briska por el mundo») ----------
  karateka: {
    color: `#f8fafc`,
    detras: `
      <!-- la tabla, partida (con la cola, sin querer) -->
      ${forma('M22,388 L78,376 L84,398 L60,404 L66,414 L40,420 L30,410 Z', '#d9a066', { sombra: 'M10,404 L90,404 L90,430 L10,430 Z', opSombra: .22, luz: 'M34,390 L70,382', anchoLuz: 4, borde: L4 })}
      ${forma('M40,428 L70,420 L64,432 L92,426 L98,446 L44,452 Z', '#c98f55', { sombra: 'M30,440 L100,440 L100,460 L30,460 Z', opSombra: .22, borde: L4 })}
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro()}
      <!-- chaqueta del karategi, cruzada, y cinturón negro -->
      ${forma('M120,394 L300,394 L314,434 L106,434 Z', '#eef2f6', { sombra: 'M100,416 L320,416 L320,450 L100,450 Z', opSombra: .14, dentro: '<path d="M232,394 L222,434" stroke="#151515" stroke-width="4"/>' })}
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M150,240 L240,376 L330,376 L330,240 Z" fill="#ffffff"/><path d="M152,246 L240,376" stroke="#151515" stroke-width="5" stroke-linecap="round"/><path d="M268,246 L212,330" stroke="#151515" stroke-width="5" stroke-linecap="round"/><path d="M164,246 L246,366" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' })}
      ${forma('M122,368 C170,388 250,388 298,368 L300,396 C250,416 170,416 120,396 Z', '#1f2937', { sombra: 'M100,388 L320,388 L320,430 L100,430 Z', opSombra: .3, luz: 'M150,378 C200,392 240,392 276,378', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .7, borde: L4 })}
      ${forma('M196,392 C206,386 220,388 224,398 L214,446 L198,448 L190,438 Z', '#1f2937', { luz: 'M210,402 L204,436', anchoLuz: 3, colorLuz: '#9ca3af', opLuz: .7, borde: L4 })}
      ${forma('M222,394 C232,390 244,394 246,404 L250,440 L236,446 L226,436 Z', '#1f2937', { luz: 'M238,404 L240,432', anchoLuz: 3, colorLuz: '#9ca3af', opLuz: .7, borde: L4 })}
      <circle cx="220" cy="394" r="11" fill="#111827" ${L4}/><circle cx="217" cy="391" r="3" fill="#9ca3af"/>
      <!-- un puño en la cadera y el otro, al frente -->
      ${miembro([[128, 290], [96, 318], [116, 352]], 40, 34, '#f8fafc', { opSombra: .13 })}
      ${patita(124, 360, 19, -50)}
      ${miembro([[292, 290], [336, 300], [376, 292]], 40, 34, '#f8fafc', { lado: 1, opSombra: .13 })}
      ${patita(388, 292, 20, -90)}
      <path d="M404,262 l8,-10 M410,280 l10,-4 M398,250 l2,-12" stroke="#151515" stroke-width="4" stroke-linecap="round"/>`,
    delante: `
      <!-- la cinta blanca con el sol -->
      <g transform="translate(0,24)">
      ${cinta([[122, 36], [86, 20], [58, 34], [40, 22]], 20, 8, ['#f8fafc'])}
      ${cinta([[124, 44], [92, 52], [70, 72], [50, 74]], 18, 7, ['#e2e8f0'])}
      ${forma('M118,54 C160,22 282,12 336,38 L334,16 C282,-10 160,-2 118,30 Z', '#f8fafc', { sombra: 'M100,36 L350,26 L350,70 L100,70 Z', opSombra: .14, borde: L4 })}
      <circle cx="232" cy="20" r="12" fill="#dc2626" ${L4}/>
      <circle cx="122" cy="42" r="11" fill="#e2e8f0" ${L4}/></g>`,
  },
  sumo: {
    color: PIEL,
    arriba: 26,
    detras: `
      <!-- el círculo de paja del dohyo -->
      ${forma('M26,438 C26,424 394,424 394,438 C394,456 26,456 26,438 Z', '#d6b36a', { sombra: 'M10,442 L410,442 L410,470 L10,470 Z', opSombra: .22, dentro: '<path d="M40,432 l12,16 M76,430 l12,18 M112,428 l12,20 M300,428 l12,20 M336,430 l12,18 M372,432 l12,16" stroke="#a37f3a" stroke-width="4"/>' })}
      ${sentada(PIEL, { barriga: PIEL2,
        vientre: forma('M112,368 C170,392 250,392 308,368 L312,404 C250,430 170,430 108,404 Z', '#6d28d9', { sombra: 'M90,392 L330,392 L330,440 L90,440 Z', opSombra: .3, luz: 'M150,380 C200,396 240,396 280,380', anchoLuz: 5, opLuz: .4, borde: L4 }),
        regazo: `${[178, 194, 210, 226, 242].map(x => `<path d="M${x},412 L${x + (x - 210) * .12},446" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M${x},412 L${x + (x - 210) * .12},446" stroke="#8b5cf6" stroke-width="5" stroke-linecap="round"/>`).join('')}
          ${forma('M186,388 C196,380 224,380 234,388 L236,414 C224,422 196,422 184,414 Z', '#7c3aed', { luz: 'M196,392 C206,388 216,388 224,392', anchoLuz: 3, opLuz: .5, borde: L4 })}` })}
      <!-- un puñado de sal, al aire -->
      ${[[52, 250, 5], [36, 280, 4], [70, 226, 4], [86, 258, 3.5], [44, 216, 3.5], [22, 246, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f8fafc" stroke="#151515" stroke-width="2.5"/>`).join('')}`,
    delante: `
      <!-- el moño -->
      <g transform="translate(0,6)">
      ${forma('M196,46 C188,22 204,2 228,0 C254,-2 272,16 266,40 C262,52 204,56 196,46 Z', '#3a2c26', { sombra: 'M180,30 L280,30 L280,60 L180,60 Z', opSombra: .3, luz: 'M214,12 C226,6 242,8 252,18', anchoLuz: 5, colorLuz: '#a08878', opLuz: .7, borde: L4 })}
      ${forma('M212,6 C210,-22 226,-36 240,-30 C254,-24 252,-4 244,6 Z', '#3a2c26', { luz: 'M226,-18 C232,-24 240,-22 242,-14', anchoLuz: 4, colorLuz: '#a08878', opLuz: .7, borde: L4 })}
      <path d="M210,6 C222,12 238,12 248,5" fill="none" stroke="#151515" stroke-width="8" stroke-linecap="round"/><path d="M210,6 C222,12 238,12 248,5" fill="none" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/></g>`,
  },
  maiko: {
    color: `#ec4899`,
    arriba: 84,
    pelo: `
      <!-- la sombrilla de papel, abierta sobre la cabeza -->
      ${forma('M228,-64 C120,-64 40,-10 22,62 C40,46 60,48 76,64 C92,44 116,44 132,60 C150,40 176,40 194,56 C210,38 246,38 262,56 C280,40 306,40 324,60 C340,44 364,44 380,64 C396,48 404,50 414,58 C408,-10 336,-64 228,-64 Z', '#dc2626', { sombra: 'M10,10 L150,10 C120,30 110,50 110,80 L10,80 Z', opSombra: .22, luz: 'M290,-48 C340,-30 376,0 394,36', anchoLuz: 6, dentro: '<path d="M228,-64 L76,64 M228,-64 L132,60 M228,-64 L194,56 M228,-64 L262,56 M228,-64 L324,60 M228,-64 L380,64" stroke="#7f1d1d" stroke-width="3"/>' })}
      <circle cx="228" cy="-66" r="9" fill="url(#oro)" ${L4}/>
      <path d="M300,40 L352,330" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M300,40 L352,330" stroke="#a16207" stroke-width="5" stroke-linecap="round"/>`,
    detras: `
      <!-- kimono largo de flores, con el bajo rojo -->
      ${forma('M114,262 C150,238 270,238 306,262 C326,320 336,390 340,452 L80,452 C84,390 94,320 114,262 Z', '#f472b6', { sombra: 'M60,250 L150,250 C126,330 128,400 150,460 L60,460 Z', opSombra: .18, luz: 'M312,300 C324,350 330,400 332,436', anchoLuz: 9,
        dentro: `<path d="M70,426 L350,426 L350,460 L70,460 Z" fill="#dc2626"/>${[[150, 412], [270, 404], [210, 430], [118, 366], [304, 350], [176, 300], [250, 296]].map(([x, y]) => `<g fill="#fdf2f8">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - 7}" rx="4.5" ry="7" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="3.2" fill="#facc15"/>`).join('')}` })}
      <!-- cuello rojo y blanco -->
      <path d="M156,244 L210,318 L264,244" fill="none" stroke="#151515" stroke-width="22" stroke-linejoin="round"/><path d="M156,244 L210,318 L264,244" fill="none" stroke="#dc2626" stroke-width="15" stroke-linejoin="round"/><path d="M168,244 L210,300 L252,244" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linejoin="round"/>
      <!-- el obi, ancho y dorado, con su cordón -->
      ${forma('M112,318 C170,338 250,338 308,318 L314,384 C250,406 170,406 106,384 Z', 'url(#oro)', { sombra: 'M90,366 L330,366 L330,420 L90,420 Z', opSombra: .2, luz: 'M150,332 C200,346 240,346 280,332', anchoLuz: 5, opLuz: .6, dentro: '<path d="M100,346 C170,368 250,368 320,346" fill="none" stroke="#b45309" stroke-width="3"/><path d="M100,372 C170,394 250,394 320,372" fill="none" stroke="#b45309" stroke-width="3"/>' })}
      <path d="M108,350 C170,372 250,372 312,350" fill="none" stroke="#151515" stroke-width="10"/><path d="M108,350 C170,372 250,372 312,350" fill="none" stroke="#16a34a" stroke-width="5"/>
      <circle cx="210" cy="366" r="10" fill="#dc2626" ${L4}/><circle cx="207" cy="363" r="3" fill="#fecaca"/>
      <!-- mangas largas: una cae y la otra sujeta la sombrilla -->
      ${miembro([[128, 290], [100, 326], [104, 364]], 44, 40, '#f472b6')}
      ${forma('M80,350 L130,350 L138,440 L74,444 Z', '#f472b6', { sombra: 'M60,410 L150,410 L150,456 L60,456 Z', opSombra: .2, dentro: '<path d="M60,424 L150,424 L150,456 L60,456 Z" fill="#dc2626"/><circle cx="104" cy="392" r="4" fill="#facc15"/><g fill="#fdf2f8"><circle cx="104" cy="383" r="5"/><circle cx="113" cy="392" r="5"/><circle cx="104" cy="401" r="5"/><circle cx="95" cy="392" r="5"/></g><circle cx="104" cy="392" r="3.4" fill="#facc15"/>' })}
      ${patita(108, 356, 15, 0)}
      ${miembro([[292, 290], [330, 300], [348, 322]], 44, 40, '#f472b6', { lado: 1 })}
      ${forma('M318,318 L374,312 L382,404 L330,410 Z', '#f472b6', { sombra: 'M300,380 L390,380 L390,420 L300,420 Z', opSombra: .2, dentro: '<path d="M300,390 L400,390 L400,420 L300,420 Z" fill="#dc2626"/><g fill="#fdf2f8"><circle cx="352" cy="349" r="5"/><circle cx="361" cy="358" r="5"/><circle cx="352" cy="367" r="5"/><circle cx="343" cy="358" r="5"/></g><circle cx="352" cy="358" r="3.4" fill="#facc15"/>' })}
      ${patita(350, 322, 16, -10)}`,
    delante: `
      <!-- kanzashi: flores en la sien y una cascada de pétalos -->
      <g transform="translate(0,22)">
      ${[[112, 86, 0], [122, 100, 1], [110, 114, 2], [120, 130, 3], [108, 144, 4]].map(([x, y, i]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="9" fill="${i % 2 ? '#fdf2f8' : '#f9a8d4'}" ${L4}/>`).join('')}
      ${[[150, 34, 20, '#f9a8d4'], [118, 58, 17, '#fdf2f8'], [184, 16, 15, '#fdf2f8']].map(([x, y, r, c]) => `<g ${L4} fill="${c}">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${x}" cy="${y - r * .55}" rx="${r * .42}" ry="${r * .6}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="${r * .3}" fill="#facc15" stroke="#151515" stroke-width="3"/>`).join('')}
      <!-- peineta -->
      ${forma('M250,10 C270,-4 310,-2 328,14 L322,30 C304,20 272,18 256,28 Z', 'url(#oro)', { luz: 'M266,8 C284,2 302,4 316,12', anchoLuz: 3, opLuz: .7, borde: L4 })}</g>`,
  },
  kabuki: {
    color: `#c2410c`,
    arriba: 30,
    detras: `
      ${piernas('#1f2937')}
      ${bota(166, 446, '#f8fafc', '#d6b36a', 7)}${bota(254, 446, '#f8fafc', '#d6b36a', 7, true)}
      <!-- hakama a rayas: negro, caqui y verde, como el telón -->
      ${forma('M118,386 L302,386 L332,438 L88,438 Z', '#166534', { sombra: 'M70,414 L350,414 L350,450 L70,450 Z', opSombra: .26, dentro: `${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M${132 + i * 20},380 L${98 + i * 28},444 L${126 + i * 28},444 L${152 + i * 20},380 Z" fill="${['#1f2937', '#c2410c', '#166534'][i % 3]}"/>`).join('')}` })}
      ${forma(TORSO, '#c2410c', { sombra: TORSO_SOMBRA, opSombra: .24, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M150,240 L210,330 L270,240 Z" fill="#f8fafc"/><path d="M150,244 L210,332 L270,244" fill="none" stroke="#151515" stroke-width="5" stroke-linejoin="round"/><circle cx="210" cy="356" r="19" fill="#f8fafc" stroke="#151515" stroke-width="4"/><circle cx="210" cy="360" r="7" fill="#c2410c"/><circle cx="200" cy="349" r="3.6" fill="#c2410c"/><circle cx="210" cy="345" r="3.6" fill="#c2410c"/><circle cx="220" cy="349" r="3.6" fill="#c2410c"/>' })}
      ${forma('M122,372 C170,390 250,390 298,372 L300,396 C250,414 170,414 120,396 Z', '#1f2937', { luz: 'M150,380 C200,394 240,394 276,380', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .7, borde: L4 })}
      <!-- hombreras tiesas, de ala -->
      ${forma('M132,262 L36,222 L52,300 L128,312 Z', '#c2410c', { sombra: 'M20,270 L140,290 L140,330 L20,330 Z', opSombra: .24, luz: 'M60,236 L120,262', anchoLuz: 5, dentro: '<circle cx="84" cy="268" r="11" fill="#f8fafc" stroke="#151515" stroke-width="3"/>' })}
      ${forma('M288,262 L384,222 L368,300 L292,312 Z', '#c2410c', { sombra: 'M280,290 L400,270 L400,330 L280,330 Z', opSombra: .2, luz: 'M300,258 L372,230', anchoLuz: 5, dentro: '<circle cx="336" cy="268" r="11" fill="#f8fafc" stroke="#151515" stroke-width="3"/>' })}
      <!-- la pose: una pata abierta al frente y el abanico cerrado en la otra -->
      ${miembro([[128, 300], [92, 330], [70, 366]], 40, 32, '#f8fafc', { opSombra: .14 })}
      ${patita(62, 376, 20, 30)}
      ${miembro([[292, 300], [334, 322], [356, 300]], 40, 32, '#f8fafc', { lado: 1, opSombra: .14 })}
      ${forma('M352,196 L370,198 L366,300 L348,298 Z', 'url(#oro)', { luz: 'M362,206 L358,286', anchoLuz: 3, opLuz: .7, borde: L4 })}
      ${patita(358, 296, 19, -100)}`,
    delante: `
      <!-- kumadori: las rayas rojas del héroe furioso -->
      <g fill="none" stroke-linecap="round">
      ${['M204,82 C194,62 176,52 156,54', 'M312,78 C322,58 340,50 358,54', 'M192,122 C172,128 158,144 152,166', 'M322,118 C340,126 352,142 356,162'].map(d => `<path d="${d}" stroke="#fff7ed" stroke-width="13"/><path d="${d}" stroke="#dc2626" stroke-width="8"/>`).join('')}</g>
      <!-- la cinta morada, anudada a un lado -->
      <g transform="translate(0,24)">
      ${forma('M118,54 C160,22 282,12 336,38 L334,16 C282,-10 160,-2 118,30 Z', '#7c3aed', { sombra: 'M100,36 L350,26 L350,70 L100,70 Z', opSombra: .24, luz: 'M150,22 C200,6 262,4 310,16', anchoLuz: 5, opLuz: .45, borde: L4 })}
      ${cinta([[334, 30], [362, 52], [366, 92], [378, 124]], 20, 9, ['#7c3aed'])}
      ${cinta([[330, 36], [346, 70], [340, 104], [346, 134]], 18, 8, ['#6d28d9'])}
      <circle cx="334" cy="30" r="12" fill="#6d28d9" ${L4}/></g>`,
  },
  haiku: {
    color: `#8b8172`,
    arriba: 40,
    detras: `
      <!-- el cuenco vacío -->
      ${forma('M28,412 C28,440 46,452 66,452 C86,452 104,440 104,412 Z', '#b91c1c', { sombra: 'M20,432 L110,432 L110,460 L20,460 Z', opSombra: .26, luz: 'M90,418 C90,430 84,440 76,444', anchoLuz: 4 })}
      ${forma('M24,412 C24,402 108,402 108,412 C108,422 24,422 24,412 Z', '#1f2937', { luz: 'M40,408 C60,404 80,404 94,408', anchoLuz: 3, colorLuz: '#9ca3af', opLuz: .6, borde: L4 })}
      <!-- túnica gris de viaje y, encima, el abrigo oscuro -->
      ${forma('M114,262 C150,238 270,238 306,262 C326,320 334,390 338,452 L82,452 C86,390 94,320 114,262 Z', '#a8a08e', { sombra: 'M60,250 L150,250 C126,330 128,400 150,460 L60,460 Z', opSombra: .2, luz: 'M312,300 C324,350 328,400 330,436', anchoLuz: 9,
        dentro: '<path d="M60,240 L176,240 L160,460 L60,460 Z" fill="#57534e"/><path d="M360,240 L244,240 L260,460 L360,460 Z" fill="#57534e"/><path d="M176,244 L160,456 M244,244 L260,456" stroke="#151515" stroke-width="5"/><path d="M176,246 L210,306 L244,246" fill="none" stroke="#151515" stroke-width="5" stroke-linejoin="round"/><path d="M184,246 L210,292 L236,246" fill="none" stroke="#f5f0e1" stroke-width="5" stroke-linejoin="round"/>' })}
      ${forma('M168,336 C190,344 230,344 252,336 L254,356 C230,364 190,364 166,356 Z', '#44403c', { borde: L4 })}
      <!-- el pincel en una pata y la tira del poema en la otra -->
      ${miembro([[128, 290], [98, 322], [96, 360]], 42, 36, '#57534e')}
      <path d="M72,300 L104,380" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M72,300 L104,380" stroke="#a16207" stroke-width="5" stroke-linecap="round"/>
      <path d="M100,372 L112,402 L104,380 Z" fill="#1f2937" stroke="#151515" stroke-width="6" stroke-linejoin="round"/>
      ${patita(94, 356, 18, 20)}
      ${miembro([[292, 290], [326, 318], [338, 352]], 42, 36, '#57534e', { lado: 1 })}
      ${forma('M330,232 L376,228 L384,420 L338,424 Z', '#fdf6e3', { sombra: 'M320,380 L392,380 L392,430 L320,430 Z', opSombra: .16, borde: L4, dentro: '<g fill="none" stroke="#1f2937" stroke-width="4" stroke-linecap="round"><path d="M352,248 q8,6 0,12 q-8,6 2,12"/><path d="M364,250 v22"/><path d="M350,290 q10,2 12,10 q-12,4 -10,14"/><path d="M366,292 l-4,24"/><path d="M352,334 h14 M359,328 v20 M350,352 q10,6 18,0"/></g><rect x="352" y="384" width="16" height="16" rx="2" fill="#dc2626"/>' })}
      ${patita(344, 358, 18, -20)}`,
    delante: `
      <!-- el gorro de maestro de poesía -->
      <g transform="translate(0,20)">
      ${forma('M114,58 C150,28 200,16 228,16 C262,16 306,24 342,46 L346,2 C338,-34 284,-46 228,-46 C172,-46 122,-32 112,8 Z', '#d9cfb8', { sombra: 'M96,-50 L170,-50 C142,-20 142,24 154,64 L96,70 Z', opSombra: .2, luz: 'M270,-34 C304,-28 328,-14 334,8', anchoLuz: 7, opLuz: .6, dentro: '<path d="M110,30 C160,2 290,-8 346,22" fill="none" stroke="#a89a78" stroke-width="4"/>' })}
      ${forma('M118,56 C160,24 282,14 338,40 L336,24 C282,0 160,8 118,40 Z', '#57534e', { borde: L4 })}</g>`,
  },
  samurai: {
    color: `#1e3a8a`,
    arriba: 96,
    pelo: `
      <!-- la nuca del casco, en láminas -->
      ${forma('M124,40 C70,70 44,140 62,206 L126,190 Z', '#1e3a8a', { sombra: 'M40,150 L140,150 L140,220 L40,220 Z', opSombra: .3, dentro: '<path d="M60,110 L130,96 M52,150 L130,134 M56,186 L130,172" stroke="#dc2626" stroke-width="5"/>' })}
      ${forma('M330,34 C386,64 410,134 392,200 L328,186 Z', '#1e3a8a', { luz: 'M380,90 C394,126 396,160 388,188', anchoLuz: 5, opLuz: .35, dentro: '<path d="M394,104 L324,90 M402,144 L324,128 M398,180 L324,166" stroke="#dc2626" stroke-width="5"/>' })}`,
    detras: `
      ${piernas('#1f2937')}
      ${bota(166, 446, '#44403c', '#d6b36a', 6)}${bota(254, 446, '#44403c', '#d6b36a', 6, true)}
      <!-- faldón de láminas atadas con cordón rojo -->
      ${forma('M116,388 L304,388 L326,438 L94,438 Z', '#1e3a8a', { sombra: 'M70,416 L350,416 L350,450 L70,450 Z', opSombra: .28, dentro: '<path d="M90,404 L330,404 M90,420 L330,420" stroke="#dc2626" stroke-width="5"/><path d="M152,388 L140,440 M210,388 L210,440 M268,388 L280,440" stroke="#151515" stroke-width="5"/>' })}
      <!-- la coraza -->
      ${forma(TORSO, '#1e3a8a', { sombra: TORSO_SOMBRA, opSombra: .3, luz: TORSO_LUZ, anchoLuz: 9, opLuz: .3, dentro: `${[286, 310, 334, 358].map(y => `<path d="M96,${y} C170,${y + 16} 250,${y + 16} 324,${y}" fill="none" stroke="#dc2626" stroke-width="5"/>`).join('')}${[298, 322, 346].map(y => [150, 180, 210, 240, 270].map(x => `<circle cx="${x}" cy="${y + 10 - Math.abs(x - 210) * .06}" r="3.2" fill="#fbbf24"/>`).join('')).join('')}` })}
      ${forma('M122,372 C170,390 250,390 298,372 L300,396 C250,414 170,414 120,396 Z', '#f8fafc', { sombra: 'M100,390 L320,390 L320,426 L100,426 Z', opSombra: .16, borde: L4 })}
      <circle cx="176" cy="396" r="10" fill="#e2e8f0" ${L4}/>
      <!-- hombreras -->
      ${forma('M130,262 L62,262 L52,330 L122,336 Z', '#1e3a8a', { sombra: 'M40,306 L140,306 L140,346 L40,346 Z', opSombra: .3, dentro: '<path d="M50,286 L134,286 M48,310 L134,310" stroke="#dc2626" stroke-width="5"/>' })}
      ${forma('M290,262 L358,262 L368,330 L298,336 Z', '#1e3a8a', { luz: 'M354,272 L360,322', anchoLuz: 4, opLuz: .35, dentro: '<path d="M286,286 L370,286 M286,310 L372,310" stroke="#dc2626" stroke-width="5"/>' })}
      <!-- la katana (de madera, por si acaso), al hombro -->
      <path d="M356,372 L392,150" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M356,372 L392,150" stroke="#b7791f" stroke-width="9" stroke-linecap="round"/><path d="M362,340 L388,178" stroke="#e0b060" stroke-width="3" stroke-linecap="round"/>
      ${forma('M336,356 C336,348 380,354 380,362 C380,370 336,364 336,356 Z', '#1f2937', { borde: L4 })}
      <path d="M352,400 L356,372" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M352,400 L356,372" stroke="#7f1d1d" stroke-width="9" stroke-linecap="round"/>
      ${miembro([[128, 300], [100, 336], [120, 372]], 40, 32, '#1f2937')}
      ${patita(128, 380, 19, -40)}
      ${miembro([[292, 300], [330, 340], [350, 380]], 40, 32, '#1f2937', { lado: 1 })}
      ${patita(354, 386, 19, -10)}`,
    delante: `
      <!-- el casco, con su media luna -->
      ${forma('M176,-8 C150,-52 170,-92 204,-100 C190,-70 200,-34 228,-20 C256,-34 268,-70 254,-100 C288,-92 308,-52 282,-8 Z', 'url(#oro)', { luz: 'M270,-84 C286,-66 288,-40 278,-20', anchoLuz: 4, opLuz: .7 })}
      ${forma('M112,62 C120,6 172,-24 228,-24 C286,-24 338,2 346,50 C300,26 262,20 228,20 C190,20 150,32 112,62 Z', '#1e3a8a', { sombra: 'M96,-30 L176,-30 C146,0 140,40 150,70 L96,70 Z', opSombra: .3, luz: 'M270,-12 C304,-2 326,16 334,34', anchoLuz: 6, opLuz: .35, dentro: '<path d="M228,-24 L228,20 M176,-14 L160,32 M282,-14 L300,28" stroke="#151515" stroke-width="4"/>' })}
      ${forma('M110,66 C150,34 200,22 228,22 C262,22 306,28 346,52 L344,34 C306,12 262,6 228,6 C196,6 150,18 112,48 Z', 'url(#oro)', { luz: 'M160,30 C200,16 256,14 304,26', anchoLuz: 3, opLuz: .7, borde: L4 })}
      <circle cx="228" cy="-6" r="11" fill="#dc2626" ${L4}/><circle cx="225" cy="-9" r="3" fill="#fecaca"/>`,
  },
  shogun: {
    color: `#5b21b6`,
    arriba: 110,
    detras: `
      <!-- el cojín desde el que manda -->
      ${forma('M40,428 C40,410 380,410 380,428 C392,446 380,458 360,458 L60,458 C40,458 28,446 40,428 Z', '#dc2626', { sombra: 'M20,440 L400,440 L400,470 L20,470 Z', opSombra: .26, luz: 'M70,424 C150,416 270,416 350,424', anchoLuz: 5, dentro: '<path d="M40,442 L380,442" stroke="#fbbf24" stroke-width="4"/>' })}
      <circle cx="46" cy="444" r="9" fill="url(#oro)" ${L4}/><circle cx="374" cy="444" r="9" fill="url(#oro)" ${L4}/>
      <!-- túnica de corte, morada, con el emblema de la huella -->
      ${forma('M114,262 C150,238 270,238 306,262 C332,320 346,380 352,436 L68,436 C74,380 88,320 114,262 Z', '#5b21b6', { sombra: 'M60,250 L150,250 C124,330 126,400 150,460 L60,460 Z', opSombra: .28, luz: 'M316,300 C330,350 338,390 342,424', anchoLuz: 9, opLuz: .28,
        dentro: `<path d="M60,412 L360,412 L360,440 L60,440 Z" fill="#fbbf24"/><path d="M60,412 L360,412" stroke="#151515" stroke-width="4"/>${[[150, 372], [270, 372], [210, 392]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#fbbf24" stroke-width="3"/><circle cx="${x}" cy="${y + 3}" r="4.6" fill="#fbbf24"/><circle cx="${x - 6}" cy="${y - 4}" r="2.4" fill="#fbbf24"/><circle cx="${x}" cy="${y - 7}" r="2.4" fill="#fbbf24"/><circle cx="${x + 6}" cy="${y - 4}" r="2.4" fill="#fbbf24"/>`).join('')}` })}
      <path d="M156,244 L210,318 L264,244" fill="none" stroke="#151515" stroke-width="22" stroke-linejoin="round"/><path d="M156,244 L210,318 L264,244" fill="none" stroke="#fbbf24" stroke-width="15" stroke-linejoin="round"/><path d="M168,244 L210,300 L252,244" fill="none" stroke="#f8fafc" stroke-width="6" stroke-linejoin="round"/>
      ${forma('M120,326 C170,344 250,344 300,326 L304,356 C250,376 170,376 116,356 Z', '#1f2937', { luz: 'M150,336 C200,350 240,350 276,336', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .7, borde: L4 })}
      <!-- hombreras anchas de gala -->
      ${forma('M134,262 L30,236 L50,318 L128,318 Z', '#6d28d9', { sombra: 'M20,286 L140,300 L140,330 L20,330 Z', opSombra: .28, luz: 'M54,246 L122,264', anchoLuz: 5, opLuz: .35, dentro: '<path d="M34,240 L130,264" stroke="#fbbf24" stroke-width="5"/>' })}
      ${forma('M286,262 L390,236 L370,318 L292,318 Z', '#6d28d9', { luz: 'M298,260 L378,242', anchoLuz: 5, opLuz: .35, dentro: '<path d="M386,240 L290,264" stroke="#fbbf24" stroke-width="5"/>' })}
      <!-- una pata en la rodilla y, en la otra, el abanico de mando -->
      ${miembro([[128, 300], [100, 340], [118, 378]], 44, 38, '#5b21b6')}
      ${patita(124, 388, 20, -30)}
      ${miembro([[292, 300], [332, 322], [350, 290]], 44, 38, '#5b21b6', { lado: 1 })}
      <path d="M352,300 L358,214" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M352,300 L358,214" stroke="#1f2937" stroke-width="6" stroke-linecap="round"/>
      ${forma('M358,214 C330,206 318,184 326,162 C334,142 350,140 360,150 C372,140 388,144 394,164 C400,186 386,208 358,214 Z', '#dc2626', { sombra: 'M310,190 L400,190 L400,220 L310,220 Z', opSombra: .24, luz: 'M378,156 C388,166 388,182 380,194', anchoLuz: 4, dentro: '<circle cx="360" cy="180" r="13" fill="url(#oro)" stroke="#151515" stroke-width="3"/>' })}
      ${patita(352, 292, 19, -150)}`,
    delante: `
      <!-- el gorro alto de corte -->
      ${forma('M150,44 C142,-10 164,-76 222,-96 C262,-104 300,-84 312,-50 C320,-24 312,10 308,40 C262,24 196,26 150,44 Z', '#1f2937', { sombra: 'M130,-100 L190,-100 C160,-50 160,0 176,50 L130,50 Z', opSombra: .3, luz: 'M282,-78 C300,-58 304,-26 298,8', anchoLuz: 6, colorLuz: '#9ca3af', opLuz: .6, dentro: '<path d="M196,-84 C180,-40 184,0 196,36 M256,-96 C268,-50 268,-6 258,30" stroke="#374151" stroke-width="5" fill="none"/>' })}
      ${forma('M116,60 C160,28 282,18 338,44 L336,24 C282,-2 160,6 116,38 Z', '#1f2937', { luz: 'M150,28 C200,12 262,10 310,22', anchoLuz: 4, colorLuz: '#9ca3af', opLuz: .6, borde: L4 })}
      <circle cx="228" cy="22" r="10" fill="url(#oro)" ${L4}/>`,
  },
  // ---------- Briskas de India (2026-12-28, «Briska por el mundo») ----------
  yogui: {
    color: PIEL,
    arriba: 20,
    detras: `
      <!-- la esterilla -->
      ${forma('M18,432 C18,420 402,420 402,432 L410,456 L10,456 Z', '#7c3aed', { sombra: 'M0,444 L420,444 L420,470 L0,470 Z', opSombra: .24, luz: 'M40,430 C140,424 280,424 380,430', anchoLuz: 4, opLuz: .4, dentro: '<path d="M14,446 L406,446" stroke="#c4b5fd" stroke-width="4"/>' })}
      ${sentada(PIEL, { barriga: PIEL2, colorMuslos: '#0d9488',
        vientre: forma('M118,300 C170,286 250,286 302,300 L308,372 C250,394 170,394 112,372 Z', '#0d9488', { sombra: 'M100,340 L320,340 L320,400 L100,400 Z', opSombra: .22, luz: 'M286,310 C296,330 298,350 294,366', anchoLuz: 6, opLuz: .4, borde: L4, dentro: '<path d="M112,360 C170,382 250,382 308,360" stroke="#5eead4" stroke-width="5" fill="none"/>' }),
        manos: '' })}
      <!-- las patas sobre las rodillas, con el pulgar y el índice juntos (o lo que tenga un perro) -->
      ${miembro([[132, 296], [84, 330], [70, 376]], 38, 30, PIEL)}
      ${patita(66, 386, 20, 10)}
      <circle cx="56" cy="398" r="7" fill="none" stroke="#fde68a" stroke-width="4"/>
      ${miembro([[288, 296], [336, 330], [350, 376]], 38, 30, PIEL, { lado: 1 })}
      ${patita(354, 386, 20, -10)}
      <circle cx="364" cy="398" r="7" fill="none" stroke="#fde68a" stroke-width="4"/>
      <!-- una flor de loto que pasaba por allí -->
      <g transform="translate(372,250)">
      ${forma('M0,0 C-22,-8 -30,-30 -22,-44 C-8,-38 0,-22 0,0 Z', '#f9a8d4', { borde: L4 })}
      ${forma('M0,0 C22,-8 30,-30 22,-44 C8,-38 0,-22 0,0 Z', '#f9a8d4', { borde: L4 })}
      ${forma('M0,0 C-12,-18 -10,-42 0,-54 C10,-42 12,-18 0,0 Z', '#fbcfe8', { luz: 'M3,-40 C7,-30 6,-18 3,-10', anchoLuz: 3, borde: L4 })}</g>`,
    delante: `
      <!-- cinta del pelo, y la calma -->
      ${forma('M118,56 C160,24 282,14 336,40 L334,20 C282,-6 160,2 118,34 Z', '#f97316', { sombra: 'M100,38 L350,28 L350,70 L100,70 Z', opSombra: .16, luz: 'M150,26 C200,10 262,8 310,20', anchoLuz: 4, opLuz: .5, borde: L4 })}
      ${estrella(60, 60, 12)}${estrella(392, 96, 9)}${estrella(36, 140, 7)}`,
  },
  chai: {
    color: `#d97706`,
    arriba: 70,
    detras: `
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro()}
      <!-- kurta mostaza con chaleco -->
      ${forma('M112,262 C150,238 270,238 308,262 C326,330 324,392 312,430 L108,430 C96,392 94,330 112,262 Z', '#d97706', { sombra: TORSO_SOMBRA, opSombra: .22, luz: TORSO_LUZ, anchoLuz: 10, opLuz: .35, dentro: '<path d="M210,244 L210,430" stroke="#92400e" stroke-width="4"/><circle cx="210" cy="290" r="5" fill="#fde68a"/><circle cx="210" cy="320" r="5" fill="#fde68a"/><circle cx="210" cy="350" r="5" fill="#fde68a"/><path d="M100,412 L320,412 L320,440 L100,440 Z" fill="#fbbf24"/><path d="M100,412 L320,412" stroke="#151515" stroke-width="4"/>' })}
      ${forma('M118,262 C140,248 168,244 184,246 L176,400 L120,400 C104,360 104,310 118,262 Z', '#7c2d12', { sombra: 'M100,340 L190,340 L190,410 L100,410 Z', opSombra: .25, borde: L4 })}
      ${forma('M302,262 C280,248 252,244 236,246 L244,400 L300,400 C316,360 316,310 302,262 Z', '#7c2d12', { luz: 'M296,290 C304,320 304,350 298,380', anchoLuz: 5, opLuz: .3, borde: L4 })}
      <!-- una pata en la cadera, tan tranquila -->
      ${miembro([[130, 294], [92, 326], [118, 362]], 40, 32, '#d97706')}
      ${patita(126, 368, 19, -50)}
      <!-- la tetera, todo lo arriba que da la pata -->
      ${miembro([[290, 294], [338, 276], [356, 238]], 40, 32, '#d97706', { lado: 1 })}
      <g transform="translate(366,204) rotate(20) scale(.78)">
      <path d="M34,-4 C54,2 60,16 66,30" fill="none" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M34,-4 C54,2 60,16 66,30" fill="none" stroke="#9ca3af" stroke-width="8" stroke-linecap="round"/>
      <path d="M-36,-10 C-60,-12 -60,22 -38,20" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M-36,-10 C-60,-12 -60,22 -38,20" fill="none" stroke="#6b7280" stroke-width="6" stroke-linecap="round"/>
      ${forma('M-34,-18 C-34,-34 34,-34 34,-18 L38,26 C38,40 -38,40 -38,26 Z', 'url(#cromo)', { sombra: 'M-44,8 L44,8 L44,44 L-44,44 Z', opSombra: .22, luz: 'M22,-14 C28,0 30,14 28,26', anchoLuz: 5, borde: L })}
      <circle cx="0" cy="-32" r="8" fill="#1f2937" ${L4}/></g>
      ${patita(352, 232, 19, -160)}
      <!-- el chorro, larguísimo, y el vasito, un poco más allá de donde cae -->
      <path d="M404,250 C406,300 400,360 398,440" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/>
      <path d="M404,250 C406,300 400,360 398,440" fill="none" stroke="#b45309" stroke-width="6" stroke-linecap="round"/>
      ${forma('M326,398 L370,398 L364,444 L332,444 Z', '#e0f2fe', { sombra: 'M320,424 L376,424 L376,448 L320,448 Z', opSombra: .2, luz: 'M362,404 L358,436', anchoLuz: 4, borde: L4, dentro: '<path d="M320,430 L376,430 L376,448 L320,448 Z" fill="#b45309"/>' })}
      ${forma('M376,446 C376,438 414,438 414,446 C414,454 376,454 376,446 Z', '#b45309', { borde: L4 })}
      ${[[384, 426, 5], [410, 420, 4], [372, 388, 4], [414, 400, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b45309" stroke="#151515" stroke-width="2.5"/>`).join('')}`,
    delante: `
      <!-- gorrito de tela -->
      ${forma('M132,52 C128,10 170,-20 228,-22 C286,-22 322,6 322,44 C270,22 184,26 132,52 Z', '#f8fafc', { sombra: 'M120,-20 L180,-20 C154,10 150,36 160,60 L120,60 Z', opSombra: .16, luz: 'M276,-8 C298,6 308,22 310,36', anchoLuz: 5, dentro: '<path d="M180,-10 C176,10 178,26 184,36 M228,-22 L228,22 M276,-12 C282,6 282,22 278,30" stroke="#cbd5e1" stroke-width="4" fill="none"/>' })}`,
  },
  holi: {
    color: `#f8fafc`,
    arriba: 30,
    detras: `
      <!-- nubes de polvos de colores -->
      ${nube([[40, 300, 34], [70, 268, 28], [22, 262, 22], [74, 318, 24]], '#f472b6')}
      ${nube([[380, 340, 32], [352, 372, 26], [396, 384, 22]], '#facc15')}
      ${nube([[366, 226, 26], [392, 250, 20]], '#38bdf8')}
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro()}
      <!-- la kurta blanca, que ya no lo es -->
      ${forma('M112,262 C150,238 270,238 308,262 C326,330 324,392 314,432 L106,432 C96,392 94,330 112,262 Z', '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10,
        dentro: `<path d="M210,244 L210,330" stroke="#cbd5e1" stroke-width="4"/>
          <path d="M120,300 C150,280 176,300 170,330 C166,356 130,356 118,336 Z" fill="#ec4899"/><circle cx="184" cy="352" r="8" fill="#ec4899"/><circle cx="150" cy="372" r="5" fill="#ec4899"/>
          <path d="M236,280 C262,266 296,280 292,310 C288,336 250,338 236,318 Z" fill="#22c55e"/><circle cx="300" cy="336" r="7" fill="#22c55e"/>
          <path d="M190,372 C214,360 250,372 248,398 C246,420 204,424 190,404 Z" fill="#facc15"/><circle cx="262" cy="412" r="6" fill="#facc15"/>
          <path d="M270,366 C286,358 306,368 304,386 C302,402 276,404 268,390 Z" fill="#3b82f6"/><circle cx="130" cy="408" r="9" fill="#8b5cf6"/><circle cx="148" cy="424" r="5" fill="#8b5cf6"/>` })}
      <!-- un puñado en cada pata, y al aire -->
      ${miembro([[130, 294], [84, 270], [58, 226]], 40, 32, '#f8fafc', { opSombra: .13 })}
      ${patita(52, 216, 20, 150, '#ec4899')}
      ${miembro([[290, 294], [336, 270], [362, 226]], 40, 32, '#f8fafc', { lado: 1, opSombra: .13 })}
      ${patita(368, 216, 20, -150, '#22c55e')}
      ${[[30, 180, 7, '#ec4899'], [58, 164, 5, '#ec4899'], [80, 186, 4, '#f472b6'], [18, 210, 4, '#f472b6'], [392, 180, 7, '#22c55e'], [364, 162, 5, '#22c55e'], [342, 186, 4, '#4ade80'], [404, 212, 4, '#4ade80']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#151515" stroke-width="2.5"/>`).join('')}`,
    delante: `
      <!-- y en la cabeza, de todo -->
      <path d="M150,40 C170,6 214,-6 236,10 C250,22 240,44 216,46 C190,48 170,58 150,40 Z" fill="#ec4899" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>
      <path d="M250,20 C272,2 306,10 310,32 C312,50 284,54 266,46 C254,40 246,30 250,20 Z" fill="#facc15" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="244" cy="-6" r="9" fill="#3b82f6" stroke="#151515" stroke-width="4"/><circle cx="196" cy="-14" r="6" fill="#22c55e" stroke="#151515" stroke-width="3"/><circle cx="290" cy="-8" r="5" fill="#8b5cf6" stroke="#151515" stroke-width="3"/>`,
  },
  kathakali: {
    color: `#dc2626`,
    arriba: 120,
    pelo: `
      <!-- el disco de la corona, detrás de la cabeza -->
      <circle cx="228" cy="40" r="136" fill="#151515"/>
      <circle cx="228" cy="40" r="130" fill="url(#oro)"/>
      <circle cx="228" cy="40" r="108" fill="#dc2626" stroke="#151515" stroke-width="4"/>
      <circle cx="228" cy="40" r="86" fill="#15803d" stroke="#151515" stroke-width="4"/>
      ${Array.from({ length: 16 }, (_, i) => { const a = Math.PI + i * Math.PI / 15; return `<circle cx="${f1(228 + Math.cos(a) * 119)}" cy="${f1(40 + Math.sin(a) * 119)}" r="6" fill="#f8fafc" stroke="#151515" stroke-width="2.5"/>`; }).join('')}
      ${Array.from({ length: 12 }, (_, i) => { const a = Math.PI + i * Math.PI / 11; return `<circle cx="${f1(228 + Math.cos(a) * 97)}" cy="${f1(40 + Math.sin(a) * 97)}" r="5" fill="#fde047" stroke="#151515" stroke-width="2.5"/>`; }).join('')}`,
    detras: `
      <!-- la falda, enorme, de capas blancas -->
      ${forma('M124,356 C60,372 20,410 10,452 L410,452 C400,410 360,372 296,356 Z', '#f8fafc', { sombra: 'M0,420 L420,420 L420,470 L0,470 Z', opSombra: .16, luz: 'M330,376 C366,394 388,416 398,440', anchoLuz: 6,
        dentro: '<path d="M150,360 L110,452 M190,362 L176,452 M230,362 L244,452 M270,360 L310,452 M100,372 L40,452 M320,372 L380,452" stroke="#cbd5e1" stroke-width="4"/><path d="M10,438 L410,438 L410,460 L10,460 Z" fill="#dc2626"/><path d="M10,438 L410,438" stroke="#151515" stroke-width="4"/><path d="M10,446 L410,446" stroke="#fbbf24" stroke-width="4"/>' })}
      <!-- chaqueta roja y pechera de oro -->
      ${forma(TORSO, '#dc2626', { sombra: TORSO_SOMBRA, opSombra: .24, luz: TORSO_LUZ, anchoLuz: 10, opLuz: .3 })}
      ${forma('M150,246 C180,262 240,262 270,246 L280,320 C250,346 170,346 140,320 Z', 'url(#oro)', { sombra: 'M130,300 L290,300 L290,350 L130,350 Z', opSombra: .2, borde: L4, dentro: '<path d="M160,270 C190,282 230,282 260,270 M152,294 C190,310 230,310 268,294" stroke="#92400e" stroke-width="4" fill="none"/><circle cx="210" cy="300" r="10" fill="#dc2626" stroke="#151515" stroke-width="3"/>' })}
      ${forma('M120,352 C170,372 250,372 300,352 L304,378 C250,398 170,398 116,378 Z', '#15803d', { luz: 'M150,362 C200,376 240,376 276,362', anchoLuz: 4, opLuz: .4, borde: L4 })}
      <!-- las manos hablan: una arriba, otra al frente -->
      ${miembro([[130, 292], [78, 300], [50, 262]], 42, 34, '#dc2626')}
      <path d="M62,286 L84,300" stroke="#fbbf24" stroke-width="8" stroke-linecap="round"/>
      ${patita(44, 252, 20, 160)}
      ${miembro([[290, 292], [344, 312], [376, 350]], 42, 34, '#dc2626', { lado: 1 })}
      <path d="M352,318 L370,334" stroke="#fbbf24" stroke-width="8" stroke-linecap="round"/>
      ${patita(382, 360, 20, -60)}`,
    delante: `
      <!-- la corona, delante: banda y remate -->
      ${forma('M118,58 C160,26 282,16 336,42 L330,4 C282,-20 164,-12 122,18 Z', 'url(#oro)', { sombra: 'M100,30 L350,20 L350,70 L100,70 Z', opSombra: .2, borde: L4, dentro: '<path d="M124,36 C170,8 280,0 332,22" stroke="#92400e" stroke-width="4" fill="none"/>' })}
      ${[[150, 32], [188, 18], [228, 12], [268, 14], [306, 24]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 2 ? 11 : 8}" fill="${i % 2 ? '#15803d' : '#dc2626'}" stroke="#151515" stroke-width="3"/>`).join('')}
      ${forma('M196,0 C200,-40 214,-70 228,-84 C242,-70 256,-40 260,0 C240,-8 216,-8 196,0 Z', '#dc2626', { luz: 'M240,-56 C248,-40 252,-22 252,-8', anchoLuz: 4, opLuz: .4, borde: L4, dentro: '<path d="M228,-84 L228,-4" stroke="#fbbf24" stroke-width="4"/>' })}
      <circle cx="228" cy="-88" r="10" fill="url(#oro)" ${L4}/>`,
  },
  bollywood: {
    color: `#db2777`,
    arriba: 40,
    detras: `
      <!-- el pañuelo, que vuela como en las películas -->
      ${cinta([[120, 250], [70, 210], [40, 150], [60, 90], [30, 40]], 46, 14, ['#f97316', '#fbbf24'])}
      ${piernas('#db2777', { opSombra: .2 })}
      ${piesPerro()}
      <!-- falda de vuelo con lentejuelas y blusa corta -->
      ${forma('M124,350 C80,372 50,410 44,448 L376,448 C370,410 340,372 296,350 Z', 'url(#lentejuelas)', { sombra: 'M30,420 L390,420 L390,470 L30,470 Z', opSombra: .26, luz: 'M320,372 C346,392 362,416 368,438', anchoLuz: 6, opLuz: .35, dentro: '<path d="M44,434 L376,434 L376,456 L44,456 Z" fill="#fbbf24"/><path d="M44,434 L376,434" stroke="#151515" stroke-width="4"/>' })}
      ${forma(TORSO, '#db2777', { sombra: TORSO_SOMBRA, opSombra: .24, luz: TORSO_LUZ, anchoLuz: 10, opLuz: .35, dentro: '<path d="M104,336 L316,336" stroke="#fbbf24" stroke-width="6"/>' })}
      ${forma('M120,350 C170,370 250,370 300,350 L304,374 C250,394 170,394 116,374 Z', '#fbbf24', { luz: 'M150,360 C200,374 240,374 276,360', anchoLuz: 4, opLuz: .6, borde: L4 })}
      ${cuentas([[160, 250], [186, 290], [210, 300], [234, 290], [260, 250]], 7, 9, '#fde047')}
      <!-- pose de estribillo: una pata al cielo y la otra en la cadera -->
      ${miembro([[290, 292], [340, 250], [360, 190]], 40, 32, '#db2777', { lado: 1 })}
      <path d="M344,238 L366,246 M348,222 L370,230" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      ${patita(364, 178, 20, -170)}
      ${miembro([[130, 292], [92, 326], [118, 362]], 40, 32, '#db2777')}
      <path d="M92,338 L112,326" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      ${patita(126, 368, 19, -50)}
      ${estrella(392, 130, 13)}${estrella(330, 120, 8)}${estrella(398, 210, 8)}${estrella(24, 300, 10)}`,
    delante: `
      <!-- la joya de la frente y una flor detrás de la oreja -->
      <path d="M228,-6 L228,40" stroke="#151515" stroke-width="7" stroke-linecap="round"/><path d="M228,-6 L228,40" stroke="#fbbf24" stroke-width="3.500" stroke-linecap="round"/>
      ${forma('M228,36 C240,46 240,60 228,70 C216,60 216,46 228,36 Z', '#dc2626', { luz: 'M232,46 C235,52 234,58 231,62', anchoLuz: 2.5, borde: L4 })}
      <g transform="translate(318,52)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-15" rx="10" ry="14" transform="rotate(${a})" fill="#f8fafc" stroke="#151515" stroke-width="4"/>`).join('')}<circle r="8" fill="#fbbf24" stroke="#151515" stroke-width="3"/></g>`,
  },
  criquet: {
    color: `#f8fafc`,
    arriba: 40,
    detras: `
      <!-- los palos, por si acaso -->
      ${[40, 58, 76].map(x => `<path d="M${x},452 L${x},330" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M${x},452 L${x},330" stroke="#e7c58b" stroke-width="7" stroke-linecap="round"/>`).join('')}
      <path d="M36,326 L80,326" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M36,326 L80,326" stroke="#c98f55" stroke-width="5" stroke-linecap="round"/>
      ${piernas('#f8fafc', { opSombra: .12 })}
      <!-- las espinilleras -->
      ${forma('M152,396 L200,396 L204,446 L148,446 Z', '#f1f5f9', { sombra: 'M140,426 L210,426 L210,450 L140,450 Z', opSombra: .14, borde: L4, dentro: '<path d="M164,398 L162,446 M176,398 L176,446 M188,398 L190,446" stroke="#94a3b8" stroke-width="3"/>' })}
      ${forma('M220,396 L268,396 L272,446 L216,446 Z', '#f1f5f9', { borde: L4, dentro: '<path d="M232,398 L230,446 M244,398 L244,446 M256,398 L258,446" stroke="#94a3b8" stroke-width="3"/>' })}
      ${piesPerro(452, 22)}
      <!-- jersey blanco de pico, con su ribete -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M166,240 L210,312 L254,240" fill="none" stroke="#1d4ed8" stroke-width="12" stroke-linejoin="round"/><path d="M166,240 L210,312 L254,240" fill="none" stroke="#f97316" stroke-width="4" stroke-linejoin="round"/><path d="M100,392 L320,392" stroke="#1d4ed8" stroke-width="8"/>' })}
      <!-- el bate al hombro y la pelota, que es suya -->
      ${miembro([[290, 292], [338, 316], [352, 356]], 40, 32, '#f8fafc', { lado: 1, opSombra: .13 })}
      <g transform="translate(356,362) rotate(24)">
      <path d="M0,10 L0,-60" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M0,10 L0,-60" stroke="#1d4ed8" stroke-width="9" stroke-linecap="round"/>
      ${forma('M-20,-60 L20,-60 L24,-226 C24,-240 -24,-240 -24,-226 Z', '#e7c58b', { sombra: 'M-30,-60 L-4,-60 L-6,-240 L-30,-240 Z', opSombra: .18, luz: 'M14,-80 L16,-216', anchoLuz: 4, borde: L, dentro: '<path d="M0,-64 L0,-236" stroke="#c98f55" stroke-width="3"/>' })}</g>
      ${patita(356, 364, 20, -70)}
      ${miembro([[130, 292], [88, 322], [84, 362]], 40, 32, '#f8fafc', { opSombra: .13 })}
      <circle cx="84" cy="384" r="19" fill="#b91c1c" ${L}/><path d="M72,372 C80,380 86,390 88,402 M80,368 C88,376 94,386 96,398" stroke="#fde68a" stroke-width="2.5" fill="none"/>
      ${patita(92, 368, 18, 40)}`,
    delante: `
      <!-- la gorra azul -->
      ${forma('M130,48 C126,2 170,-30 228,-32 C286,-32 326,0 324,42 C270,22 184,24 130,48 Z', '#1d4ed8', { sombra: 'M118,-30 L180,-30 C152,4 148,34 158,60 L118,60 Z', opSombra: .26, luz: 'M276,-16 C300,0 312,18 314,34', anchoLuz: 5, opLuz: .35, dentro: '<path d="M228,-32 L228,24" stroke="#1e3a8a" stroke-width="4"/>' })}
      ${forma('M126,50 C170,26 250,22 300,34 C330,44 372,62 386,84 C340,72 290,62 250,60 C200,58 160,62 130,70 Z', '#1e40af', { luz: 'M300,44 C330,54 356,66 372,76', anchoLuz: 4, opLuz: .35, borde: L4 })}
      <circle cx="228" cy="-32" r="8" fill="#f97316" ${L4}/>`,
  },
  maharani: {
    color: `#be185d`,
    arriba: 96,
    detras: `
      <!-- el cojín del trono -->
      ${forma('M36,426 C36,408 384,408 384,426 C396,446 384,458 364,458 L56,458 C36,458 24,446 36,426 Z', '#7c3aed', { sombra: 'M16,440 L404,440 L404,470 L16,470 Z', opSombra: .26, luz: 'M70,422 C150,414 270,414 350,422', anchoLuz: 5, opLuz: .4, dentro: '<path d="M36,442 L384,442" stroke="#fbbf24" stroke-width="4"/>' })}
      <circle cx="42" cy="444" r="9" fill="url(#oro)" ${L4}/><circle cx="378" cy="444" r="9" fill="url(#oro)" ${L4}/>
      <!-- el vestido, rosa de Jaipur con cenefa de oro -->
      ${forma('M114,262 C150,238 270,238 306,262 C332,320 346,380 352,436 L68,436 C74,380 88,320 114,262 Z', '#be185d', { sombra: 'M60,250 L150,250 C124,330 126,400 150,460 L60,460 Z', opSombra: .26, luz: 'M316,300 C330,350 338,390 342,424', anchoLuz: 9, opLuz: .3,
        dentro: `<path d="M60,406 L360,406 L360,440 L60,440 Z" fill="#fbbf24"/><path d="M60,406 L360,406" stroke="#151515" stroke-width="4"/>${[90, 130, 170, 210, 250, 290, 330].map(x => `<path d="M${x},414 l8,9 l-8,9 l-8,-9 Z" fill="#be185d" stroke="#151515" stroke-width="2"/>`).join('')}` })}
      <!-- el velo, de un hombro al otro -->
      ${forma('M150,244 C120,270 96,320 92,372 C120,356 136,330 150,300 C170,262 240,250 276,252 L262,240 Z', '#f472b6', { luz: 'M112,300 C104,326 100,346 98,362', anchoLuz: 4, opLuz: .5, borde: L4, dentro: '<path d="M96,368 C120,352 138,326 150,298" stroke="#fbbf24" stroke-width="4" fill="none"/>' })}
      <!-- tres vueltas de perlas y un rubí como una croqueta -->
      ${cuentas([[158, 252], [184, 284], [210, 292], [236, 284], [262, 252]], 6.5, 11, '#f8fafc')}
      ${cuentas([[150, 262], [180, 312], [210, 324], [240, 312], [270, 262]], 7.5, 13, '#f8fafc')}
      ${cuentas([[142, 272], [176, 342], [210, 358], [244, 342], [278, 272]], 8, 15, '#f8fafc')}
      ${forma('M188,362 C188,348 232,348 232,362 C232,384 222,394 210,394 C198,394 188,384 188,362 Z', '#dc2626', { luz: 'M218,358 C224,364 224,374 220,382', anchoLuz: 4, opLuz: .7, borde: L4, dentro: '<path d="M196,360 C204,354 216,354 224,360" stroke="#fecaca" stroke-width="3" fill="none"/>' })}
      <!-- una pata en la rodilla y, en la otra, el abanico de plumas -->
      ${miembro([[128, 300], [100, 340], [118, 378]], 44, 38, '#be185d')}
      <path d="M100,352 L122,344 M102,364 L124,356" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      ${patita(124, 388, 20, -30)}
      ${miembro([[292, 300], [332, 322], [350, 290]], 44, 38, '#be185d', { lado: 1 })}
      <path d="M352,300 L360,232" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M352,300 L360,232" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      ${[-40, -20, 0, 20, 40].map(a => `<g transform="translate(360,232) rotate(${a})">${forma('M0,0 C-16,-24 -14,-62 0,-80 C14,-62 16,-24 0,0 Z', '#0d9488', { borde: L4, dentro: '<circle cx="0" cy="-56" r="8" fill="#1d4ed8"/><circle cx="0" cy="-56" r="4" fill="#fbbf24"/><path d="M0,0 L0,-78" stroke="#134e4a" stroke-width="2"/>' })}</g>`).join('')}
      ${patita(352, 292, 19, -150)}`,
    delante: `
      <!-- la corona, con su pluma y su joya -->
      ${forma('M124,56 C166,26 282,16 334,40 L340,-10 L298,14 L276,-34 L236,6 L204,-36 L178,14 L130,-4 Z', 'url(#oro)', { sombra: 'M108,30 L350,20 L350,70 L108,70 Z', opSombra: .2, luz: 'M150,30 C200,12 262,10 310,22', anchoLuz: 4, opLuz: .6, borde: L })}
      ${[[178, 26], [236, 18], [296, 24]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 1 ? 11 : 8}" fill="${i === 1 ? '#dc2626' : '#0d9488'}" stroke="#151515" stroke-width="3"/>`).join('')}
      ${[[130, -4], [204, -36], [276, -34], [340, -10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#f8fafc" stroke="#151515" stroke-width="3"/>`).join('')}
      ${forma('M236,4 C222,-30 226,-70 250,-92 C262,-64 258,-28 236,4 Z', '#f8fafc', { luz: 'M246,-74 C252,-56 250,-36 244,-20', anchoLuz: 3, borde: L4, dentro: '<path d="M238,0 C234,-34 240,-66 250,-90" stroke="#cbd5e1" stroke-width="3" fill="none"/>' })}`,
  },
  // ---------- Arabia (2026-12-28): seis, de la maestra Yamila ----------
  genio: {
    color: `#22d3ee`,
    arriba: 70,
    detras: `
      <!-- la lámpara, y el humo del que sale en vez de patas -->
      ${forma('M36,470 C36,448 112,448 116,470 C112,496 44,496 36,470 Z', '#eab308', { sombra: 'M30,474 L120,474 L120,500 L30,500 Z', opSombra: .25, luz: 'M52,458 C70,452 90,452 104,458', anchoLuz: 4 })}
      <path d="M112,462 L150,446 L140,470 Z" fill="#eab308" ${L}/><path d="M40,466 C18,456 18,480 40,478" fill="none" ${L}/><path d="M62,448 L90,448 L84,436 L68,436 Z" fill="#ca8a04" ${L4}/>
      ${forma('M138,396 L282,396 C296,430 262,458 214,456 C182,454 168,462 150,448 C150,430 138,420 138,396 Z', '#67e8f9', { sombra: 'M130,430 L290,430 L290,470 L130,470 Z', opSombra: .16, luz: 'M262,410 C266,424 256,436 240,442', anchoLuz: 6 })}
      <!-- chaleco abierto y fajín de oro -->
      ${forma(TORSO, '#22d3ee', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M160,244 L196,412 L224,412 L260,244 Z" fill="#2b2b2e"/><path d="M160,244 L196,412 M260,244 L224,412" stroke="#fde047" stroke-width="7" fill="none"/>' })}
      ${forma('M118,376 L302,376 L296,410 L124,410 Z', '#eab308', { sombra: 'M110,396 L310,396 L310,414 L110,414 Z', opSombra: .2, borde: L4 })}
      <!-- brazos cruzados, con pulseras -->
      ${miembro([[290, 292], [318, 336], [262, 352]], 40, 30, PIEL, { lado: 1 })}
      ${miembro([[130, 292], [102, 336], [158, 352]], 40, 30, PIEL)}
      <path d="M296,318 L326,330 M124,318 L94,330" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M296,318 L326,330 M124,318 L94,330" stroke="#fde047" stroke-width="9" stroke-linecap="round"/>
      ${patita(252, 354, 19, 100)}${patita(168, 354, 19, -100)}`,
    delante: `
      <!-- turbante pequeño con su joya y su pluma -->
      ${forma('M150,30 C140,-20 186,-52 232,-52 C282,-52 318,-18 306,30 C262,10 196,10 150,30 Z', '#a855f7', { sombra: 'M130,-50 L190,-50 C166,-16 164,10 172,36 L130,36 Z', opSombra: .25, luz: 'M270,-34 C290,-20 298,-4 298,12', anchoLuz: 5, dentro: '<path d="M160,6 C200,-26 262,-28 300,2 M170,-22 C206,-46 256,-46 292,-22" stroke="#7e22ce" stroke-width="4" fill="none"/>' })}
      <path d="M228,-50 C222,-86 236,-104 256,-110 C250,-90 250,-70 242,-50 Z" fill="#f8fafc" ${L4}/>
      <circle cx="230" cy="-18" r="13" fill="#ef4444" ${L4}/><circle cx="226" cy="-22" r="4" fill="#fff" opacity=".7"/>`,
  },
  mercader: {
    color: `#b45309`,
    arriba: 60,
    detras: `
      <!-- un saco de especias a los pies -->
      ${forma('M30,452 C22,410 40,384 70,384 C100,384 116,410 108,452 Z', '#d6b98a', { sombra: 'M20,424 L120,424 L120,456 L20,456 Z', opSombra: .2, luz: 'M92,404 C100,418 102,432 100,444', anchoLuz: 4 })}
      <ellipse cx="70" cy="386" rx="30" ry="10" fill="#f59e0b" ${L4}/><circle cx="60" cy="384" r="4" fill="#b91c1c"/><circle cx="76" cy="387" r="4" fill="#b91c1c"/>
      ${piesPerro(452, 22)}
      <!-- túnica larga de rayas, con fajín -->
      ${forma('M116,262 C150,238 270,238 304,262 C326,330 322,410 300,444 L120,444 C98,410 94,330 116,262 Z', '#b45309', { sombra: 'M90,250 L160,250 C142,330 146,400 196,450 L330,450 L330,460 L90,460 Z', opSombra: .18, luz: 'M298,290 C310,330 310,380 300,420', anchoLuz: 10, dentro: '<path d="M150,244 L146,444 M190,240 L188,444 M230,240 L232,444 M270,244 L274,444" stroke="#fde68a" stroke-width="7" opacity=".85"/>' })}
      ${forma('M112,362 L308,362 L306,394 L114,394 Z', '#0f766e', { sombra: 'M100,382 L320,382 L320,400 L100,400 Z', opSombra: .2, borde: L4 })}
      <!-- la balanza en una pata, la otra pidiendo once croquetas -->
      ${miembro([[290, 292], [338, 312], [356, 348]], 40, 32, '#b45309', { lado: 1, opSombra: .16 })}
      <g transform="translate(336,300) scale(.72)">
        <path d="M0,50 L0,-6" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M0,50 L0,-6" stroke="#eab308" stroke-width="5" stroke-linecap="round"/>
        <path d="M-44,-6 L44,-6" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M-44,-6 L44,-6" stroke="#eab308" stroke-width="5" stroke-linecap="round"/>
        <path d="M-44,-6 L-58,40 M-44,-6 L-30,40 M44,-6 L30,52 M44,-6 L58,52" stroke="#151515" stroke-width="3"/>
        <path d="M-64,40 C-60,58 -28,58 -24,40 Z" fill="#eab308" ${L4}/><path d="M24,52 C28,70 60,70 64,52 Z" fill="#eab308" ${L4}/>
        <circle cx="44" cy="46" r="9" fill="#92400e" ${L4}/><circle cx="0" cy="-10" r="8" fill="#eab308" ${L4}/>
      </g>
      ${patita(358, 352, 20, -60)}
      ${miembro([[130, 292], [92, 316], [82, 350]], 40, 32, '#b45309', { opSombra: .16 })}
      ${patita(82, 356, 20, 30)}`,
    delante: `
      <!-- turbante crema, bien liado -->
      ${forma('M132,44 C116,-14 170,-56 230,-56 C292,-56 340,-16 326,42 C276,16 186,18 132,44 Z', '#fef3c7', { sombra: 'M110,-56 L182,-56 C154,-14 150,18 160,52 L110,52 Z', opSombra: .18, luz: 'M282,-36 C306,-20 316,0 316,20', anchoLuz: 6, dentro: '<path d="M140,20 C190,-18 270,-22 322,10 M150,-12 C198,-44 262,-46 314,-16 M176,-40 C210,-54 252,-54 290,-40" stroke="#d6b98a" stroke-width="4" fill="none"/>' })}
      <circle cx="232" cy="-4" r="11" fill="#0f766e" ${L4}/>`,
  },
  halconera: {
    color: `#f5f0e1`,
    arriba: 96,
    pelo: `
      <!-- el pañuelo, que cae por detrás -->
      ${forma('M116,30 C84,110 86,214 104,286 L170,286 L170,30 Z', '#fbf7ec', { sombra: 'M80,30 L120,30 L126,290 L80,290 Z', opSombra: .14 })}
      ${forma('M340,30 C372,110 370,214 352,286 L286,286 L286,30 Z', '#fbf7ec', { sombra: 'M330,30 L380,30 L380,290 L336,290 Z', opSombra: .1 })}`,
    detras: `
      ${piernas('#f5f0e1', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- túnica clara y cinturón de cuero -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,396 298,430 L122,430 C100,396 96,330 116,262 Z', '#f5f0e1', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,430" stroke="#d6cdb4" stroke-width="4"/>' })}
      ${forma('M112,366 L308,366 L306,392 L114,392 Z', '#7c4a1e', { sombra: 'M100,382 L320,382 L320,400 L100,400 Z', opSombra: .2, borde: L4, dentro: '<rect x="198" y="364" width="26" height="30" rx="4" fill="#eab308" stroke="#151515" stroke-width="3"/>' })}
      <!-- el guante de cuero, en alto, y el halcón con su caperuza -->
      ${miembro([[290, 292], [342, 290], [364, 244]], 40, 34, '#f5f0e1', { lado: 1, opSombra: .13 })}
      ${forma('M338,262 L392,262 L388,214 L344,214 Z', '#7c4a1e', { sombra: 'M330,244 L400,244 L400,270 L330,270 Z', opSombra: .2, borde: L4 })}
      <g transform="translate(354,220) scale(.82)">
        ${forma('M-22,0 C-30,-40 -18,-78 2,-86 C24,-78 32,-40 22,0 Z', '#8b5e34', { sombra: 'M-34,-90 L-6,-90 L-10,4 L-34,4 Z', opSombra: .22, luz: 'M16,-60 C22,-44 22,-24 18,-10', anchoLuz: 4, dentro: '<path d="M-10,-40 L10,-40 M-12,-24 L12,-24 M-10,-8 L10,-8" stroke="#f5e6c8" stroke-width="3"/>' })}
        <path d="M-16,-84 C-16,-110 18,-110 18,-84 C8,-76 -6,-76 -16,-84 Z" fill="#b91c1c" ${L4}/><path d="M0,-108 L0,-120" stroke="#151515" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-122" r="5" fill="#eab308" ${L4}/>
        <path d="M16,-92 L32,-86 L18,-80 Z" fill="#eab308" ${L4}/>
        <path d="M-8,0 L-8,10 M8,0 L8,10" stroke="#eab308" stroke-width="5" stroke-linecap="round"/>
      </g>
      ${miembro([[130, 292], [96, 322], [92, 360]], 40, 32, '#f5f0e1', { opSombra: .13 })}
      ${patita(92, 366, 20, 30)}`,
    delante: `
      <!-- el pañuelo por arriba, sujeto con su doble cordón -->
      ${forma('M118,58 C108,-8 168,-44 230,-44 C294,-44 350,-6 340,58 C284,26 180,26 118,58 Z', '#fbf7ec', { sombra: 'M100,-44 L176,-44 C150,-6 146,26 154,64 L100,64 Z', opSombra: .14, luz: 'M290,-22 C316,-6 328,14 330,34', anchoLuz: 6 })}
      <path d="M130,22 C186,-8 276,-8 330,22" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M136,2 C190,-26 272,-26 324,2" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/>`,
  },
  simbad: {
    color: `#dc2626`,
    arriba: 60,
    detras: `
      <!-- un cofre pequeño, de los que se traen de cada viaje -->
      ${forma('M22,452 L22,414 C22,392 108,392 108,414 L108,452 Z', '#92400e', { sombra: 'M14,432 L116,432 L116,456 L14,456 Z', opSombra: .22, luz: 'M96,410 L98,446', anchoLuz: 4, dentro: '<path d="M22,420 L108,420" stroke="#eab308" stroke-width="6"/><rect x="56" y="414" width="18" height="18" rx="3" fill="#eab308" stroke="#151515" stroke-width="3"/>' })}
      <!-- bombachos rojos -->
      ${forma('M124,392 C104,420 120,448 160,448 C190,448 204,430 208,404 C214,430 228,448 260,448 C300,448 316,420 296,392 Z', '#dc2626', { sombra: 'M100,424 L320,424 L320,452 L100,452 Z', opSombra: .2, luz: 'M290,404 C298,418 296,432 286,440', anchoLuz: 6 })}
      ${piesPerro(454, 22)}
      <!-- camisa clara, chaleco azul y fajín -->
      ${forma(TORSO, '#fef3c7', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M112,250 L176,246 L190,412 L112,412 Z M308,250 L244,246 L230,412 L308,412 Z" fill="#1d4ed8"/><path d="M176,246 L190,412 M244,246 L230,412" stroke="#fde047" stroke-width="6" fill="none"/>' })}
      ${forma('M116,372 L304,372 L300,408 L120,408 Z', '#eab308', { sombra: 'M100,392 L320,392 L320,412 L100,412 Z', opSombra: .2, borde: L4 })}
      <!-- el catalejo, mirando a ver si se ve la cena -->
      ${miembro([[290, 292], [340, 300], [362, 262]], 40, 32, '#fef3c7', { lado: 1, opSombra: .13 })}
      <g transform="translate(342,258) rotate(-28) scale(.68)">
        <rect x="-16" y="-14" width="56" height="28" rx="6" fill="#92400e" ${L}/><rect x="36" y="-18" width="50" height="36" rx="6" fill="#b45309" ${L}/><rect x="82" y="-22" width="14" height="44" rx="5" fill="#eab308" ${L4}/><rect x="-22" y="-12" width="10" height="24" rx="4" fill="#eab308" ${L4}/>
      </g>
      ${patita(362, 262, 20, -70)}
      ${miembro([[130, 292], [94, 320], [96, 358]], 40, 32, '#fef3c7', { opSombra: .13 })}
      ${patita(98, 364, 20, 30)}`,
    delante: `
      <!-- turbante de rayas, de marino de cuento -->
      ${forma('M138,40 C124,-14 174,-52 230,-52 C288,-52 334,-16 322,40 C272,16 190,16 138,40 Z', '#f8fafc', { sombra: 'M116,-52 L184,-52 C158,-14 154,16 164,48 L116,48 Z', opSombra: .18, luz: 'M280,-34 C302,-18 312,0 312,18', anchoLuz: 6, dentro: '<path d="M146,18 C194,-16 268,-20 318,10 M156,-12 C200,-42 260,-44 310,-16" stroke="#dc2626" stroke-width="9" fill="none"/>' })}
      <circle cx="230" cy="-10" r="10" fill="#eab308" ${L4}/>`,
  },
  astronoma: {
    color: `#1e3a8a`,
    arriba: 70,
    detras: `
      ${piesPerro(452, 22)}
      <!-- túnica azul de noche, con sus estrellas -->
      ${forma('M116,262 C150,238 270,238 304,262 C328,330 326,410 304,444 L116,444 C94,410 92,330 116,262 Z', '#1e3a8a', { sombra: 'M90,250 L160,250 C142,330 146,400 196,450 L330,450 L330,460 L90,460 Z', opSombra: .28, luz: 'M300,290 C312,330 312,380 302,420', anchoLuz: 10, opLuz: .25, dentro: estrella(160, 380, 12) + estrella(250, 350, 9) + estrella(206, 420, 8) + estrella(274, 412, 11) + estrella(140, 330, 7) + '<path d="M116,438 L304,438" stroke="#fde047" stroke-width="8"/>' })}
      <!-- el astrolabio, en alto -->
      ${miembro([[290, 292], [340, 292], [360, 250]], 40, 32, '#1e3a8a', { lado: 1, opSombra: .22 })}
      <g transform="translate(366,196)">
        <circle cx="0" cy="-52" r="9" fill="none" stroke="#151515" stroke-width="9"/><circle cx="0" cy="-52" r="9" fill="none" stroke="#eab308" stroke-width="4"/>
        <circle cx="0" cy="0" r="44" fill="#eab308" ${L}/><circle cx="0" cy="0" r="32" fill="#fde68a" ${L4}/>
        <circle cx="6" cy="-6" r="16" fill="none" stroke="#92400e" stroke-width="3"/><path d="M-32,0 L32,0 M0,-32 L0,32" stroke="#92400e" stroke-width="2.5"/>
        <path d="M-36,22 L36,-22" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M-36,22 L36,-22" stroke="#b45309" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="0" r="5" fill="#151515"/>
      </g>
      ${patita(360, 250, 20, -80)}
      <!-- y el rollo con los nombres de las estrellas -->
      ${miembro([[130, 292], [92, 318], [84, 352]], 40, 32, '#1e3a8a', { opSombra: .22 })}
      <rect x="40" y="356" width="88" height="26" rx="13" fill="#fef3c7" ${L}/><circle cx="42" cy="369" r="13" fill="#d6b98a" ${L4}/><circle cx="126" cy="369" r="13" fill="#d6b98a" ${L4}/>
      ${patita(84, 360, 19, 20)}`,
    delante: `
      <!-- una diadema con su estrella -->
      <path d="M134,34 C184,2 276,2 324,30" fill="none" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M134,34 C184,2 276,2 324,30" fill="none" stroke="#eab308" stroke-width="10" stroke-linecap="round"/>
      <g stroke="#151515" stroke-width="4" stroke-linejoin="round">${estrella(230, 2, 26)}</g>`,
  },
  caravana: {
    color: `#b5562a`,
    arriba: 70,
    pelo: `
      <!-- el pañuelo, al viento -->
      ${forma('M130,20 C70,10 30,40 -6,20 C6,70 50,96 110,90 C120,130 124,180 122,240 L170,240 L170,20 Z', '#b5562a', { sombra: 'M-10,60 L130,60 L130,250 L-10,250 Z', opSombra: .2, luz: 'M20,30 C50,36 80,30 110,26', anchoLuz: 5 })}`,
    detras: `
      ${piernas('#f5f0e1', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- túnica clara, capa de viaje y fajín con borlas -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,396 298,430 L122,430 C100,396 96,330 116,262 Z', '#f5f0e1', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M104,250 L168,244 L150,430 L104,430 Z M316,250 L252,244 L270,430 L316,430 Z" fill="#0f6f78"/><path d="M168,244 L150,430 M252,244 L270,430" stroke="#eab308" stroke-width="6" fill="none"/>' })}
      ${forma('M114,366 L306,366 L304,394 L116,394 Z', '#b5562a', { sombra: 'M100,382 L320,382 L320,400 L100,400 Z', opSombra: .2, borde: L4 })}
      <path d="M150,394 L146,428 M164,394 L164,432" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M150,394 L146,428 M164,394 L164,432" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>
      <!-- el bastón con su farol, para ir la primera -->
      ${miembro([[290, 292], [338, 312], [354, 350]], 40, 32, '#0f6f78', { lado: 1, opSombra: .2 })}
      <g transform="translate(-18,0)"><path d="M362,452 L362,170" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M362,452 L362,170" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
      <path d="M362,172 C362,150 396,150 396,172 L396,186" fill="none" stroke="#151515" stroke-width="6" stroke-linecap="round"/>
      ${forma('M378,188 L414,188 L420,236 L372,236 Z', '#fde047', { sombra: 'M366,216 L424,216 L424,240 L366,240 Z', opSombra: .18, borde: L4, dentro: '<path d="M396,188 L396,236" stroke="#b45309" stroke-width="3"/>' })}
      <path d="M374,188 L418,188 M370,238 L422,238" stroke="#151515" stroke-width="7" stroke-linecap="round"/></g>
      ${patita(344, 352, 20, -70)}
      ${miembro([[130, 292], [94, 320], [92, 358]], 40, 32, '#0f6f78', { opSombra: .2 })}
      ${patita(92, 364, 20, 30)}`,
    delante: `
      ${forma('M124,52 C112,-12 170,-48 230,-48 C292,-48 344,-10 334,50 C280,22 182,24 124,52 Z', '#b5562a', { sombra: 'M104,-48 L178,-48 C152,-10 148,22 156,58 L104,58 Z', opSombra: .22, luz: 'M288,-26 C312,-10 322,10 324,28', anchoLuz: 6, dentro: '<path d="M132,28 C188,-6 274,-8 330,22" stroke="#eab308" stroke-width="7" fill="none"/>' })}
      ${estrella(300, -6, 12)}`,
  },

  // ---------- Briska por el mundo · Egipto ----------
  momia: {
    color: `#e7dcc0`,
    arriba: 40,
    detras: `
      ${piernas('#e7dcc0', { opSombra: .14 })}
      ${piesPerro(452, 22)}
      <!-- vendada de arriba abajo, con una punta suelta -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,396 298,436 L122,436 C100,396 96,330 116,262 Z', '#e7dcc0', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M104,290 L316,276 M100,322 L320,312 M100,356 L320,348 M104,390 L316,384 M112,420 L308,416" stroke="#b8a987" stroke-width="5" stroke-linecap="round"/>' })}
      <path d="M296,400 C330,404 344,424 336,452" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M296,400 C330,404 344,424 336,452" fill="none" stroke="#e7dcc0" stroke-width="12" stroke-linecap="round"/>
      <!-- las dos patas por delante, como mandan las películas -->
      ${miembro([[290, 292], [336, 286], [352, 290]], 40, 34, '#e7dcc0', { lado: 1, opSombra: .14 })}
      ${patita(356, 292, 20, -90)}
      ${miembro([[130, 292], [110, 306], [122, 322]], 40, 34, '#e7dcc0', { opSombra: .14 })}
      ${patita(128, 326, 20, -90)}`,
    delante: `
      <!-- la venda de la frente, mal rematada -->
      ${forma('M130,40 C124,6 160,-26 230,-28 C298,-26 336,6 328,40 C280,14 180,14 130,40 Z', '#e7dcc0', { sombra: 'M110,-30 L180,-30 C156,-4 152,20 158,46 L110,46 Z', opSombra: .16, dentro: '<path d="M140,22 C196,-8 266,-8 322,22 M156,0 C204,-22 258,-22 306,0" stroke="#b8a987" stroke-width="5" fill="none" stroke-linecap="round"/>' })}
      <path d="M326,30 C344,44 346,66 338,84" fill="none" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M326,30 C344,44 346,66 338,84" fill="none" stroke="#e7dcc0" stroke-width="10" stroke-linecap="round"/>`,
  },
  escriba: {
    color: `#f8fafc`,
    arriba: 30,
    detras: `
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- túnica de lino y collar ancho -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,396 298,432 L122,432 C100,396 96,330 116,262 Z', '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M140,250 C176,236 244,236 280,250 C272,292 242,310 210,310 C178,310 148,292 140,250 Z', '#0f766e', { sombra: 'M130,236 L180,236 L186,314 L130,314 Z', opSombra: .2, borde: L4, dentro: '<path d="M152,262 C182,292 238,292 268,262" fill="none" stroke="#eab308" stroke-width="7"/><path d="M164,254 C190,274 230,274 256,254" fill="none" stroke="#b91c1c" stroke-width="5"/>' })}
      <!-- el papiro desenrollado y el cálamo -->
      ${miembro([[290, 292], [330, 316], [322, 352]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      ${miembro([[130, 292], [100, 320], [118, 352]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${forma('M120,330 L300,330 L300,416 L120,416 Z', '#f1dfae', { sombra: 'M110,396 L310,396 L310,420 L110,420 Z', opSombra: .16, borde: L4, dentro: '<path d="M140,350 L280,350 M140,366 L262,366 M140,382 L276,382 M140,398 L230,398" stroke="#7c5a26" stroke-width="4" stroke-linecap="round"/>' })}
      <rect x="106" y="324" width="20" height="98" rx="10" fill="#d9bf7e" ${L4}/><rect x="294" y="324" width="20" height="98" rx="10" fill="#d9bf7e" ${L4}/>
      ${patita(118, 356, 20, 20)}${patita(316, 356, 20, -20)}`,
    delante: `
      <!-- cinta en la frente y el cálamo detrás de la oreja -->
      <path d="M134,34 C190,2 270,2 326,34" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M134,34 C190,2 270,2 326,34" fill="none" stroke="#0f766e" stroke-width="12" stroke-linecap="round"/>
      <path d="M318,60 L352,-30" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M318,60 L352,-30" stroke="#a16207" stroke-width="6" stroke-linecap="round"/><path d="M350,-26 L354,-40" stroke="#151515" stroke-width="5" stroke-linecap="round"/>`,
  },
  arqueologa: {
    color: `#c2a36b`,
    arriba: 70,
    detras: `
      <!-- el hueso recién excavado, con su montoncito de arena -->
      ${forma('M20,452 C30,424 60,412 86,424 C104,432 112,444 114,452 Z', '#e6c98a', { sombra: 'M14,440 L120,440 L120,456 L14,456 Z', opSombra: .18 })}
      <g transform="translate(66,418) rotate(-24)"><path d="M-26,0 L26,0" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M-26,0 L26,0" stroke="#fafaf9" stroke-width="10" stroke-linecap="round"/><circle cx="-30" cy="-6" r="8" fill="#fafaf9" ${L4}/><circle cx="-30" cy="6" r="8" fill="#fafaf9" ${L4}/><circle cx="30" cy="-6" r="8" fill="#fafaf9" ${L4}/><circle cx="30" cy="6" r="8" fill="#fafaf9" ${L4}/></g>
      ${piernas('#8a6d3b', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- camisa caqui con bolsillos -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,386 298,420 L122,420 C100,386 96,330 116,262 Z', '#c2a36b', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,246 L210,420" stroke="#8a6d3b" stroke-width="4"/><rect x="142" y="300" width="44" height="36" rx="5" fill="none" stroke="#8a6d3b" stroke-width="4"/><rect x="234" y="300" width="44" height="36" rx="5" fill="none" stroke="#8a6d3b" stroke-width="4"/>' })}
      ${forma('M112,384 L308,384 L306,408 L114,408 Z', '#7c4a1e', { sombra: 'M100,398 L320,398 L320,414 L100,414 Z', opSombra: .2, borde: L4 })}
      <!-- la brocha en una pata y la lupa en la otra -->
      ${miembro([[290, 292], [336, 300], [348, 262]], 40, 32, '#c2a36b', { lado: 1, opSombra: .16 })}
      <g transform="translate(346,236) rotate(14) scale(.8)"><path d="M0,30 L0,-20" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M0,30 L0,-20" stroke="#92400e" stroke-width="8" stroke-linecap="round"/><path d="M-14,-20 L14,-20 L18,-58 L-18,-58 Z" fill="#f5e6c8" ${L4}/><path d="M-8,-28 L-9,-52 M0,-28 L0,-54 M8,-28 L9,-52" stroke="#b8a987" stroke-width="3"/></g>
      ${patita(348, 258, 20, -40)}
      ${miembro([[130, 292], [92, 312], [80, 344]], 40, 32, '#c2a36b', { opSombra: .16 })}
      <g transform="translate(74,330) scale(.85)"><circle cx="0" cy="-30" r="26" fill="#bae6fd" fill-opacity=".7" stroke="#151515" stroke-width="7"/><path d="M0,-4 L0,30" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M0,-2 L0,28" stroke="#7c4a1e" stroke-width="6" stroke-linecap="round"/><path d="M-12,-40 C-6,-48 4,-50 12,-44" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
      ${patita(80, 350, 20, 30)}`,
    delante: `
      <!-- sombrero de ala ancha -->
      ${forma('M150,26 C146,-30 186,-58 230,-58 C276,-58 314,-30 310,26 Z', '#a8845a', { sombra: 'M130,-58 L190,-58 C168,-28 166,0 170,30 L130,30 Z', opSombra: .2, luz: 'M284,-36 C300,-18 304,0 302,16', anchoLuz: 6 })}
      ${forma('M96,40 C140,8 320,8 366,40 C320,58 140,58 96,40 Z', '#a8845a', { sombra: 'M90,40 L370,40 L370,62 L90,62 Z', opSombra: .22 })}
      <path d="M152,22 C200,6 262,6 308,22" fill="none" stroke="#7c4a1e" stroke-width="10" stroke-linecap="round"/>`,
  },
  barquera: {
    color: `#2563eb`,
    arriba: 60,
    detras: `
      <!-- la pértiga de la faluca -->
      <path d="M352,452 L352,150" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M352,452 L352,150" stroke="#a16207" stroke-width="8" stroke-linecap="round"/>
      ${piesPerro(452, 22)}
      <!-- galabiya azul, larga, con el cuello abierto -->
      ${forma('M116,262 C150,238 270,238 304,262 C326,330 322,410 300,444 L120,444 C98,410 94,330 116,262 Z', '#2563eb', { sombra: 'M90,250 L160,250 C142,330 146,400 196,450 L330,450 L330,460 L90,460 Z', opSombra: .2, luz: 'M298,290 C310,330 310,380 300,420', anchoLuz: 10, dentro: '<path d="M186,244 L210,310 L234,244" fill="none" stroke="#bfdbfe" stroke-width="6" stroke-linejoin="round"/><path d="M210,310 L210,360" stroke="#bfdbfe" stroke-width="5"/>' })}
      ${miembro([[290, 292], [334, 304], [348, 330]], 40, 32, '#2563eb', { lado: 1, opSombra: .2 })}
      ${patita(350, 332, 20, -70)}
      <!-- en la otra pata, un barquito de vela -->
      ${miembro([[130, 292], [94, 316], [84, 350]], 40, 32, '#2563eb', { opSombra: .2 })}
      <g transform="translate(92,380) scale(.7)"><path d="M-40,0 C-30,18 30,18 44,0 L36,-6 L-32,-6 Z" fill="#92400e" ${L4}/><path d="M-4,-6 L-4,-70" stroke="#151515" stroke-width="5"/><path d="M-16,-76 L34,-14 L-4,-14 Z" fill="#fafaf9" ${L4}/></g>
      ${patita(86, 356, 20, 30)}`,
    delante: `
      <!-- turbante blanco -->
      ${forma('M132,44 C116,-14 170,-56 230,-56 C292,-56 340,-16 326,42 C276,16 186,18 132,44 Z', '#fafaf9', { sombra: 'M110,-56 L182,-56 C154,-14 150,18 160,52 L110,52 Z', opSombra: .14, luz: 'M282,-36 C306,-20 316,0 316,20', anchoLuz: 6, dentro: '<path d="M140,20 C190,-18 270,-22 322,10 M150,-12 C198,-44 262,-46 314,-16" fill="none" stroke="#d6d3d1" stroke-width="5" stroke-linecap="round"/>' })}`,
  },
  arquitecta: {
    color: `#d97706`,
    arriba: 30,
    detras: `
      <!-- una pirámide de prueba, a escala -->
      ${forma('M14,452 L66,372 L118,452 Z', '#f0cd84', { sombra: 'M66,372 L118,452 L78,452 Z', opSombra: .28, borde: L4, dentro: '<path d="M30,428 L102,428 M46,404 L86,404" stroke="#a16207" stroke-width="3"/>' })}
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- túnica corta y faja -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,386 298,424 L122,424 C100,386 96,330 116,262 Z', '#d97706', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M112,366 L308,366 L306,392 L114,392 Z', '#1f3f8f', { sombra: 'M100,382 L320,382 L320,400 L100,400 Z', opSombra: .2, borde: L4 })}
      <!-- la plomada en una pata y el plano enrollado en la otra -->
      ${miembro([[290, 292], [336, 286], [350, 250]], 40, 32, '#d97706', { lado: 1, opSombra: .16 })}
      <path d="M352,248 L352,372" stroke="#151515" stroke-width="4"/><path d="M338,372 L366,372 L352,408 Z" fill="#9ca3af" ${L4}/>
      ${patita(352, 246, 20, -40)}
      ${miembro([[130, 292], [98, 318], [104, 352]], 40, 32, '#d97706', { opSombra: .16 })}
      <g transform="translate(96,340) rotate(-62)"><rect x="-60" y="-13" width="120" height="26" rx="13" fill="#f1dfae" ${L4}/><path d="M-44,-13 L-44,13" stroke="#151515" stroke-width="3"/><path d="M46,-4 C52,-4 52,4 46,4" fill="none" stroke="#7c5a26" stroke-width="3"/></g>
      ${patita(106, 358, 20, 30)}`,
    delante: `
      <!-- cinta de obra en la frente, con su nudo -->
      <path d="M134,34 C190,2 270,2 326,34" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M134,34 C190,2 270,2 326,34" fill="none" stroke="#1f3f8f" stroke-width="12" stroke-linecap="round"/>
      <path d="M326,34 L350,22 M326,34 L348,52" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M326,34 L350,22 M326,34 L348,52" stroke="#1f3f8f" stroke-width="7" stroke-linecap="round"/>`,
  },
  faraona: {
    color: `#f8fafc`,
    arriba: 80,
    pelo: `
      <!-- el tocado de rayas, que cae a los lados -->
      ${forma('M118,20 C92,100 96,200 112,270 L176,270 L176,20 Z', '#1f3f8f', { sombra: 'M84,20 L122,20 L130,274 L84,274 Z', opSombra: .2, dentro: '<path d="M100,70 L176,70 M96,112 L176,112 M96,154 L176,154 M100,196 L176,196 M104,238 L176,238" stroke="#eab308" stroke-width="12"/>' })}
      ${forma('M338,20 C364,100 360,200 344,270 L280,270 L280,20 Z', '#1f3f8f', { sombra: 'M330,20 L374,20 L374,274 L338,274 Z', opSombra: .14, dentro: '<path d="M280,70 L356,70 M280,112 L360,112 M280,154 L360,154 M280,196 L356,196 M280,238 L352,238" stroke="#eab308" stroke-width="12"/>' })}`,
    detras: `
      ${piesPerro(452, 22)}
      <!-- vestido de lino y collar ancho de colores -->
      ${forma('M116,262 C150,238 270,238 304,262 C326,330 322,410 300,444 L120,444 C98,410 94,330 116,262 Z', '#f8fafc', { sombra: 'M90,250 L160,250 C142,330 146,400 196,450 L330,450 L330,460 L90,460 Z', opSombra: .12, luz: 'M298,290 C310,330 310,380 300,420', anchoLuz: 10 })}
      ${forma('M132,250 C172,234 248,234 288,250 C282,304 248,326 210,326 C172,326 138,304 132,250 Z', '#eab308', { sombra: 'M120,234 L176,234 L184,330 L120,330 Z', opSombra: .18, borde: L4, dentro: '<path d="M146,262 C178,300 242,300 274,262" fill="none" stroke="#1f3f8f" stroke-width="9"/><path d="M160,254 C188,280 232,280 260,254" fill="none" stroke="#0f766e" stroke-width="7"/><path d="M174,248 C196,264 224,264 246,248" fill="none" stroke="#b91c1c" stroke-width="5"/>' })}
      ${forma('M112,372 L308,372 L306,396 L114,396 Z', '#eab308', { sombra: 'M100,386 L320,386 L320,402 L100,402 Z', opSombra: .2, borde: L4 })}
      <!-- el cetro de mandar, y la otra pata señalando la siesta -->
      ${miembro([[290, 292], [334, 300], [346, 270]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <path d="M346,330 L346,196 C346,168 380,168 380,196 L380,208" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M346,330 L346,196 C346,168 380,168 380,196 L380,208" fill="none" stroke="#eab308" stroke-width="9" stroke-linecap="round"/><path d="M346,300 L346,316 M346,264 L346,280 M346,228 L346,244" stroke="#1f3f8f" stroke-width="9"/>
      ${patita(346, 270, 20, -40)}
      ${miembro([[130, 292], [94, 318], [88, 354]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${patita(88, 360, 20, 30)}`,
    delante: `
      <!-- el tocado por arriba, con su banda dorada -->
      ${forma('M118,56 C104,-16 168,-60 230,-60 C294,-60 354,-16 340,56 C286,22 176,22 118,56 Z', '#1f3f8f', { sombra: 'M100,-60 L176,-60 C150,-14 146,22 154,62 L100,62 Z', opSombra: .2, luz: 'M290,-36 C318,-18 330,6 332,28', anchoLuz: 6, dentro: '<path d="M134,6 C186,-30 276,-30 326,6 M150,-24 C196,-50 266,-50 310,-24" fill="none" stroke="#eab308" stroke-width="12"/>' })}
      <path d="M124,46 C182,12 278,12 336,46" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M124,46 C182,12 278,12 336,46" fill="none" stroke="#eab308" stroke-width="12" stroke-linecap="round"/>`,
  },

  // ---------- Briska por el mundo · Rusia (2026-12-28): las seis de las maestras Matriona
  // ---------- Laponia ----------
  musher: {
    color: `#0f766e`,
    arriba: 90,
    detras: `
      ${piernas('#1e3a5f', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- anorak rojo con cremallera -->
      ${forma(TORSO, '#dc2626', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,420" stroke="#450a0a" stroke-width="5" stroke-dasharray="8 6"/><path d="M110,372 L320,372" stroke="#fef3c7" stroke-width="12"/>' })}
      <!-- las riendas, de pata a pata -->
      <path d="M104,362 C150,410 270,410 314,358" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M104,362 C150,410 270,410 314,358" fill="none" stroke="#a16207" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#dc2626', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#dc2626', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- bufanda -->
      ${forma('M140,244 C180,262 250,262 290,244 L296,268 C250,288 180,288 134,268 Z', '#0f766e', { opSombra: .15 })}`,
    delante: `
      <!-- gorro de lana con pompón y gafas de ventisca -->
      ${forma('M132,40 C130,-30 180,-44 230,-44 C280,-44 330,-30 328,40 Z', '#0f766e', { sombra: 'M120,-44 L186,-44 C160,-20 156,10 158,44 L120,44 Z', opSombra: .2, luz: 'M300,-24 C314,-8 318,10 318,26', anchoLuz: 6 })}
      ${forma('M126,18 C160,2 300,2 334,18 L334,58 C300,46 160,46 126,58 Z', '#f8fafc', { sombra: 'M120,44 L340,44 L340,62 L120,62 Z', opSombra: .2 })}
      <path d="M150,-8 L310,-8 M160,-26 L300,-26" stroke="#5eead4" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round"/>
      <circle cx="230" cy="-56" r="28" fill="#f8fafc" ${L4}/><path d="M214,-64 L220,-52 M236,-70 L236,-56 M246,-50 L252,-60" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <rect x="158" y="16" width="64" height="38" rx="16" fill="#fbbf24" ${L4}/><rect x="238" y="16" width="64" height="38" rx="16" fill="#fbbf24" ${L4}/>
      <path d="M222,34 L238,34" stroke="#151515" stroke-width="8"/><path d="M172,26 L186,44 M252,26 L266,44" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/>`,
  },
  aurora: {
    color: `#10b981`,
    arriba: 50,
    detras: `
      <!-- la capa: verde que cambia solo -->
      ${forma('M130,250 C60,290 30,380 44,446 L376,446 C390,380 360,290 290,250 Z', '#10b981', { sombra: 'M20,250 L130,250 C90,320 90,400 130,446 L20,446 Z', opSombra: .2, dentro: '<path d="M60,330 C110,300 150,360 200,330 C250,300 300,360 370,320" fill="none" stroke="#a7f3d0" stroke-width="14" stroke-linecap="round" stroke-opacity=".8"/><path d="M50,390 C110,360 150,420 210,390 C270,360 310,420 372,384" fill="none" stroke="#c084fc" stroke-width="12" stroke-linecap="round" stroke-opacity=".75"/>' })}
      ${piernas('#1e1b4b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- cuerpo de noche con estrellas -->
      ${forma(TORSO, '#1e1b4b', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M110,340 C150,310 180,370 220,340 C260,310 280,360 320,336" fill="none" stroke="#34d399" stroke-width="12" stroke-linecap="round"/>' })}
      ${estrella(160, 300, 12)}${estrella(262, 292, 9)}${estrella(238, 388, 10)}${estrella(170, 384, 7)}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#1e1b4b', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#1e1b4b', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <circle cx="210" cy="256" r="14" fill="#fde047" ${L4}/>`,
    delante: `
      <!-- diadema y estrellas en las orejas -->
      ${forma('M130,56 C160,24 300,24 330,56 L326,76 C296,48 164,48 134,76 Z', '#10b981', { opSombra: .15 })}
      ${estrella(230, 22, 26)}${estrella(122, 120, 18)}${estrella(338, 120, 18)}`,
  },
  pastora: {
    color: `#57534e`,
    arriba: 60,
    detras: `
      ${piernas('#44403c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- el cayado -->
      <path d="M330,440 L340,150 C342,104 396,104 392,150" fill="none" stroke="#151515" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M330,440 L340,150 C342,104 396,104 392,150" fill="none" stroke="#a16207" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- poncho de lana gris -->
      ${forma('M124,256 C160,236 260,236 296,256 C340,320 344,380 330,420 L90,420 C76,380 80,320 124,256 Z', '#78716c', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M80,392 L340,392" stroke="#fef3c7" stroke-width="10" stroke-dasharray="16 10"/><path d="M84,366 L338,366" stroke="#44403c" stroke-width="6"/>' })}
      ${miembro([[296, 296], [330, 322], [332, 348]], 40, 32, '#78716c', { lado: 1, opSombra: .18 })}
      ${patita(334, 352, 20, -10)}
      <!-- el cencerro -->
      <path d="M150,250 C180,270 240,270 270,250" fill="none" stroke="#7c2d12" stroke-width="12" stroke-linecap="round"/>
      <path d="M190,268 L230,268 L242,318 L178,318 Z" fill="#eab308" ${L4}/><circle cx="210" cy="322" r="9" fill="#151515"/><path d="M226,278 L232,306" stroke="#fef9c3" stroke-width="5" stroke-linecap="round"/>`,
    delante: `
      <!-- gorro de lana con orejeras -->
      ${forma('M132,40 C130,-30 180,-44 230,-44 C280,-44 330,-30 328,40 Z', '#57534e', { sombra: 'M120,-44 L186,-44 C160,-20 156,10 158,44 L120,44 Z', opSombra: .2, luz: 'M300,-24 C314,-8 318,10 318,26', anchoLuz: 6 })}
      ${forma('M126,18 C160,2 300,2 334,18 L334,58 C300,46 160,46 126,58 Z', '#fef3c7', { sombra: 'M120,44 L340,44 L340,62 L120,62 Z', opSombra: .2 })}
      <path d="M134,56 C120,100 120,150 132,196 L160,186 C152,140 154,96 160,58 Z" fill="#57534e" ${L4}/><path d="M326,56 C340,100 340,150 328,196 L300,186 C308,140 306,96 300,58 Z" fill="#57534e" ${L4}/>
      <path d="M150,26 L310,26" stroke="#b91c1c" stroke-width="6" stroke-dasharray="10 10"/>`,
  },
  sauna: {
    color: `#f8fafc`,
    arriba: 70,
    detras: `
      ${piesPerro(452, 22)}
      <!-- la toalla, bien cruzada -->
      ${forma('M116,270 C150,254 270,254 304,270 C322,330 320,400 304,440 L116,440 C100,400 98,330 116,270 Z', '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .14, dentro: '<path d="M100,412 L320,412 M100,426 L320,426" stroke="#38bdf8" stroke-width="6"/><path d="M150,262 L250,440" stroke="#cbd5e1" stroke-width="5"/>' })}
      <!-- el ramo de abedul -->
      <path d="M318,352 L346,250" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M318,352 L346,250" fill="none" stroke="#a16207" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <g ${L4} fill="#22c55e"><ellipse cx="346" cy="214" rx="20" ry="34" transform="rotate(14 346 214)"/><ellipse cx="318" cy="208" rx="18" ry="32" transform="rotate(-18 318 208)"/><ellipse cx="376" cy="222" rx="18" ry="30" transform="rotate(38 376 222)"/><ellipse cx="350" cy="186" rx="16" ry="28" fill="#4ade80"/></g>
      ${miembro([[290, 296], [326, 322], [318, 350]], 36, 30, '#2b2b2e', { lado: 1, opSombra: .1 })}
      ${patita(316, 354, 20, -20)}
      <!-- el cubo de madera -->
      <path d="M52,330 C52,290 124,290 124,330" fill="none" stroke="#151515" stroke-width="8"/>
      <path d="M48,330 L128,330 L118,410 L58,410 Z" fill="#d6a15c" ${L4}/><path d="M68,332 L72,408 M88,332 L88,408 M108,332 L104,408" stroke="#92400e" stroke-width="3"/><path d="M52,352 L124,352 M56,392 L120,392" stroke="#57534e" stroke-width="6"/>
      ${miembro([[130, 296], [102, 318], [96, 340]], 36, 30, '#2b2b2e', { opSombra: .1 })}
      ${patita(92, 338, 20, 20)}`,
    delante: `
      <!-- turbante de toalla -->
      ${forma('M124,62 C104,-6 160,-58 240,-62 C312,-64 356,-10 336,62 C300,34 160,34 124,62 Z', '#f8fafc', { sombra: 'M100,-62 L176,-62 C140,-20 132,20 136,66 L100,66 Z', opSombra: .14, dentro: '<path d="M150,30 C190,-30 250,-50 300,-40" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/><path d="M190,36 C230,-10 280,-20 326,0" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' })}
      <path d="M240,-62 C262,-92 300,-86 296,-56 C286,-46 262,-48 240,-62 Z" fill="#f8fafc" ${L4}/>
      <path d="M134,54 C170,34 290,34 326,54" fill="none" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>`,
  },
  exploradora: {
    color: `#ea580c`,
    arriba: 50,
    detras: `
      <!-- raquetas de nieve -->
      <g ${L4} fill="#d6a15c"><ellipse cx="150" cy="448" rx="46" ry="14"/><ellipse cx="270" cy="448" rx="46" ry="14"/></g>
      <path d="M116,448 L184,448 M132,440 L132,456 M150,436 L150,460 M168,440 L168,456 M236,448 L304,448 M252,440 L252,456 M270,436 L270,460 M288,440 L288,456" stroke="#7c4a1e" stroke-width="3"/>
      ${piernas('#44403c', { opSombra: .2 })}
      ${piesPerro(444, 20)}
      <!-- anorak naranja -->
      ${forma(TORSO, '#ea580c', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,420" stroke="#7c2d12" stroke-width="5"/><rect x="234" y="340" width="52" height="40" rx="6" fill="#c2410c" stroke="#151515" stroke-width="4"/><path d="M234,354 L286,354" stroke="#151515" stroke-width="4"/>' })}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#ea580c', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#ea580c', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- la brújula -->
      <circle cx="96" cy="350" r="30" fill="#fde68a" ${L4}/><circle cx="96" cy="350" r="21" fill="#f8fafc" ${L4}/><path d="M96,334 L104,350 L96,366 L88,350 Z" fill="#dc2626"/><path d="M96,366 L104,350 L88,350 Z" fill="#334155"/>`,
    delante: `
      <!-- capucha con el borde de pelo -->
      ${forma('M112,176 C92,40 168,-24 230,-24 C292,-24 368,40 348,176 C336,96 292,44 230,44 C168,44 124,96 112,176 Z', '#ea580c', { sombra: 'M100,-24 L176,-24 C140,30 126,100 124,180 L100,180 Z', opSombra: .2, luz: 'M316,40 C334,70 340,100 340,130', anchoLuz: 6 })}
      ${borrego([[118, 190], [116, 130], [134, 80], [176, 50], [230, 40], [284, 50], [326, 80], [344, 130], [342, 190]], 17, 15, '#fef3c7')}`,
  },
  rena: {
    color: `#92400e`,
    arriba: 130,
    detras: `
      ${piernas('#92400e', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- traje de rena, con la pechera clara -->
      ${forma(TORSO, '#92400e', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M210,270 C250,270 268,310 268,350 C268,392 244,410 210,410 C176,410 152,392 152,350 C152,310 170,270 210,270 Z', '#fef3c7', { sombra: 'M140,270 L184,270 C164,310 166,380 200,410 L140,410 Z', opSombra: .12, borde: L4 })}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#92400e', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#92400e', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- collar de cascabeles -->
      <path d="M138,248 C180,270 250,270 292,248" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M138,248 C180,270 250,270 292,248" fill="none" stroke="#dc2626" stroke-width="12" stroke-linecap="round"/>
      <g ${L4} fill="#fde047"><circle cx="166" cy="270" r="12"/><circle cx="215" cy="278" r="13"/><circle cx="264" cy="270" r="12"/></g><path d="M160,272 L172,272 M208,281 L222,281 M258,272 L270,272" stroke="#151515" stroke-width="3"/>`,
    delante: `
      <!-- la cuerna: en invierno, solo ellas -->
      <path d="M176,36 C160,-10 130,-40 96,-66 M150,-22 C150,-50 156,-74 170,-96 M124,-46 C104,-42 86,-30 72,-12 M166,6 C146,8 128,18 116,32" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M176,36 C160,-10 130,-40 96,-66 M150,-22 C150,-50 156,-74 170,-96 M124,-46 C104,-42 86,-30 72,-12 M166,6 C146,8 128,18 116,32" fill="none" stroke="#d6a15c" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M284,36 C300,-10 330,-40 364,-66 M310,-22 C310,-50 304,-74 290,-96 M336,-46 C356,-42 374,-30 388,-12 M294,6 C314,8 332,18 344,32" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M284,36 C300,-10 330,-40 364,-66 M310,-22 C310,-50 304,-74 290,-96 M336,-46 C356,-42 374,-30 388,-12 M294,6 C314,8 332,18 344,32" fill="none" stroke="#d6a15c" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      ${forma('M136,58 C170,26 290,26 324,58 L320,80 C290,54 170,54 140,80 Z', '#92400e', { opSombra: .15 })}`,
  },
  // ---------- Noruega ----------
  vikinga: {
    color: `#b45309`,
    arriba: 70,
    detras: `
      ${piernas('#57534e', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- túnica con cenefa y cinturón -->
      ${forma(TORSO, '#b91c1c', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M100,404 L320,404" stroke="#fbbf24" stroke-width="12" stroke-dasharray="14 8"/><path d="M104,350 L318,350" stroke="#451a03" stroke-width="14"/>' })}
      <rect x="196" y="338" width="28" height="24" rx="4" fill="#fbbf24" ${L4}/>
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#b91c1c', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      <!-- las trenzas -->
      <path d="M140,196 C128,236 132,276 144,312" fill="none" stroke="#151515" stroke-width="30" stroke-linecap="round"/><path d="M140,196 C128,236 132,276 144,312" fill="none" stroke="#fbbf24" stroke-width="20" stroke-linecap="round" stroke-dasharray="16 6"/>
      <path d="M320,196 C332,236 328,276 316,312" fill="none" stroke="#151515" stroke-width="30" stroke-linecap="round"/><path d="M320,196 C332,236 328,276 316,312" fill="none" stroke="#fbbf24" stroke-width="20" stroke-linecap="round" stroke-dasharray="16 6"/>
      <!-- el escudo redondo -->
      <circle cx="104" cy="350" r="72" fill="#1d4ed8" ${L4}/><path d="M104,278 L104,422 M32,350 L176,350" stroke="#fef3c7" stroke-width="12"/><circle cx="104" cy="350" r="72" fill="none" stroke="#a16207" stroke-width="10"/><circle cx="104" cy="350" r="76" fill="none" stroke="#151515" stroke-width="6"/>
      <circle cx="104" cy="350" r="22" fill="#cbd5e1" ${L4}/><circle cx="98" cy="344" r="6" fill="#fff"/>`,
    delante: `
      <!-- casco de hierro, sin cuernos -->
      ${forma('M130,52 C124,-24 176,-56 230,-56 C284,-56 336,-24 330,52 Z', '#94a3b8', { sombra: 'M110,-56 L184,-56 C158,-24 152,14 156,56 L110,56 Z', opSombra: .22, luz: 'M300,-30 C316,-12 320,8 320,30', anchoLuz: 7 })}
      ${forma('M124,34 C160,16 300,16 336,34 L336,64 C300,50 160,50 124,64 Z', '#a16207', { opSombra: .2 })}
      <path d="M230,-56 L230,22" stroke="#a16207" stroke-width="12"/><path d="M230,-56 L230,22" stroke="#151515" stroke-width="3" stroke-opacity=".4"/>
      <g fill="#fef3c7" stroke="#151515" stroke-width="3"><circle cx="160" cy="42" r="6"/><circle cx="196" cy="36" r="6"/><circle cx="264" cy="36" r="6"/><circle cx="300" cy="42" r="6"/></g>`,
  },
  pescadora: {
    color: `#facc15`,
    arriba: 60,
    detras: `
      ${piernas('#facc15', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- impermeable amarillo -->
      ${forma(TORSO, '#facc15', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,420" stroke="#854d0e" stroke-width="5"/><circle cx="224" cy="290" r="7" fill="#854d0e"/><circle cx="224" cy="330" r="7" fill="#854d0e"/><circle cx="224" cy="370" r="7" fill="#854d0e"/>' })}
      <!-- el bacalao, más grande que ella -->
      <g transform="rotate(-14 210 360)">
        <path d="M30,360 C80,300 260,296 344,340 L404,304 L392,362 L408,416 L344,384 C260,424 80,420 30,360 Z" fill="#94a3b8" ${L4}/>
        <path d="M44,372 C100,410 250,412 340,382" fill="none" stroke="#f1f5f9" stroke-width="16" stroke-linecap="round" stroke-opacity=".8"/>
        <path d="M150,306 C180,280 230,280 250,304" fill="#64748b" ${L4}/><path d="M112,326 C120,350 120,372 112,394" fill="none" stroke="#475569" stroke-width="5" stroke-linecap="round"/>
        <circle cx="74" cy="348" r="13" fill="#fff" ${L4}/><circle cx="72" cy="348" r="5" fill="#151515"/><path d="M34,372 L52,376" stroke="#151515" stroke-width="5" stroke-linecap="round"/>
        <path d="M180,340 L190,352 M214,336 L224,348 M248,340 L258,352 M282,346 L292,358" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
      </g>
      ${miembro([[290, 292], [322, 318], [300, 346]], 40, 32, '#facc15', { lado: 1, opSombra: .18 })}
      ${patita(296, 350, 20, -30)}
      ${miembro([[130, 292], [100, 322], [118, 352]], 40, 32, '#facc15', { opSombra: .18 })}
      ${patita(122, 356, 20, 30)}`,
    delante: `
      <!-- gorro de lluvia, con el ala caída por detrás -->
      ${forma('M96,64 C120,30 150,24 150,24 C150,-40 310,-40 310,24 C310,24 340,30 364,64 C300,40 160,40 96,64 Z', '#facc15', { sombra: 'M90,-40 L190,-40 C162,-10 156,20 158,60 L90,70 Z', opSombra: .18, luz: 'M286,-14 C298,-2 302,10 302,22', anchoLuz: 6 })}
      <path d="M150,24 C190,8 270,8 310,24" fill="none" stroke="#854d0e" stroke-width="6" stroke-linecap="round"/>`,
  },
  farera: {
    color: `#1e3a8a`,
    arriba: 60,
    detras: `
      ${piernas('#1e293b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- jersey de rayas -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,276 L330,276 M90,308 L330,308 M90,340 L330,340 M90,372 L330,372 M90,404 L330,404" stroke="#1e3a8a" stroke-width="14"/>' })}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#1e3a8a', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      <!-- el farol, encendido -->
      <path d="M72,300 C72,270 128,270 128,300" fill="none" stroke="#151515" stroke-width="8"/>
      <circle cx="100" cy="366" r="62" fill="#fde047" fill-opacity=".28"/>
      <path d="M66,306 L134,306 L126,326 L74,326 Z" fill="#475569" ${L4}/><rect x="72" y="326" width="56" height="74" rx="6" fill="#fef9c3" ${L4}/><path d="M64,400 L136,400 L130,420 L70,420 Z" fill="#475569" ${L4}/>
      <path d="M100,384 C84,368 96,356 100,340 C104,356 116,368 100,384 Z" fill="#f97316" stroke="#151515" stroke-width="3"/><path d="M90,326 L90,400 M110,326 L110,400" stroke="#475569" stroke-width="4"/>
      ${miembro([[130, 292], [100, 300], [98, 290]], 40, 32, '#1e3a8a', { opSombra: .18 })}
      ${patita(98, 286, 20, 0)}
      <!-- pañuelo rojo -->
      ${forma('M140,244 C180,262 250,262 290,244 L296,266 C250,284 180,284 134,266 Z', '#dc2626', { opSombra: .15 })}<path d="M250,268 L270,306 L238,292 Z" fill="#dc2626" ${L4}/>`,
    delante: `
      <!-- gorra de marinero -->
      ${forma('M134,34 C128,-28 180,-46 230,-46 C280,-46 332,-28 326,34 Z', '#1e3a8a', { sombra: 'M116,-46 L186,-46 C160,-20 156,10 158,40 L116,40 Z', opSombra: .22, luz: 'M298,-24 C312,-8 316,8 316,22', anchoLuz: 6 })}
      ${forma('M130,22 C170,8 290,8 330,22 L330,46 C290,34 170,34 130,46 Z', '#151515', { opSombra: .1 })}
      ${forma('M150,44 C190,34 270,34 310,44 C300,74 160,74 150,44 Z', '#1e293b', { opSombra: .2 })}
      <circle cx="230" cy="-8" r="15" fill="#fbbf24" ${L4}/><path d="M230,-18 L230,2 M222,-4 C224,6 236,6 238,-4" fill="none" stroke="#854d0e" stroke-width="3.5" stroke-linecap="round"/>`,
  },
  trol: {
    color: `#4d7c0f`,
    arriba: 120,
    detras: `
      <!-- el rabo, con su mechón -->
      <path d="M300,400 C370,400 396,350 380,300" fill="none" stroke="#151515" stroke-width="24" stroke-linecap="round"/><path d="M300,400 C370,400 396,350 380,300" fill="none" stroke="#a8a29e" stroke-width="14" stroke-linecap="round"/>
      <path d="M380,304 C356,280 360,250 378,236 C380,252 388,256 392,238 C404,256 410,284 380,304 Z" fill="#4d7c0f" ${L4}/>
      ${piernas('#78716c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- saco de arpillera con remiendos -->
      ${forma(TORSO, '#a16207', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<rect x="236" y="330" width="50" height="46" fill="#78350f" stroke="#151515" stroke-width="4" stroke-dasharray="8 6"/><rect x="128" y="290" width="40" height="36" fill="#4d7c0f" stroke="#151515" stroke-width="4" stroke-dasharray="8 6"/><path d="M96,420 L112,400 L130,420 L150,400 L170,420 L190,400 L210,420 L230,400 L250,420 L270,400 L290,420 L310,400 L326,420" fill="none" stroke="#151515" stroke-width="5"/>' })}
      <path d="M104,352 C150,372 270,372 316,352" fill="none" stroke="#451a03" stroke-width="10" stroke-linecap="round"/>
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#a16207', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#a16207', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}`,
    delante: `
      <!-- pelo de musgo, con un abeto que le ha salido encima -->
      <path d="M230,-116 L262,-64 L246,-64 L274,-22 L186,-22 L214,-64 L198,-64 Z" fill="#166534" ${L4}/><rect x="222" y="-24" width="16" height="16" fill="#78350f" ${L4}/>
      ${forma('M112,74 C96,40 104,8 124,-2 C120,-26 148,-40 168,-28 C180,-52 216,-52 230,-32 C246,-52 282,-50 292,-28 C314,-40 342,-24 336,-2 C358,10 364,42 348,74 C338,50 326,60 316,40 C300,62 284,36 268,52 C252,34 236,58 220,40 C204,58 186,36 170,54 C156,38 142,62 132,44 C126,58 118,54 112,74 Z', '#4d7c0f', { sombra: 'M90,-52 L176,-52 C150,-20 140,30 142,78 L90,78 Z', opSombra: .2 })}
      <g fill="#fef08a" stroke="#151515" stroke-width="3"><circle cx="160" cy="6" r="7"/><circle cx="300" cy="14" r="7"/><circle cx="262" cy="-18" r="6"/></g>
      <path d="M186,2 C192,-8 204,-8 208,2 M196,2 L196,14" fill="none" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/><path d="M182,2 C186,-12 208,-12 212,2 Z" fill="#dc2626" ${L4}/><circle cx="190" cy="-4" r="2.5" fill="#fff"/><circle cx="202" cy="-5" r="2.5" fill="#fff"/>`,
  },
  jersey: {
    color: `#b91c1c`,
    arriba: 90,
    detras: `
      ${piernas('#1e293b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- manoplas en las patas de atrás -->
      <g ${L4} fill="#b91c1c"><ellipse cx="160" cy="452" rx="40" ry="20"/><ellipse cx="260" cy="452" rx="40" ry="20"/></g><path d="M130,440 L190,440 M230,440 L290,440" stroke="#fef3c7" stroke-width="7" stroke-dasharray="8 6"/>
      <!-- el jersey, con su cenefa de copos -->
      ${forma(TORSO, '#b91c1c', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,286 L330,286 M90,338 L330,338" stroke="#fef3c7" stroke-width="6"/><path d="M96,300 L108,324 L120,300 L132,324 L144,300 L156,324 L168,300 L180,324 L192,300 L204,324 L216,300 L228,324 L240,300 L252,324 L264,300 L276,324 L288,300 L300,324 L312,300 L324,324" fill="none" stroke="#fef3c7" stroke-width="5"/><path d="M90,400 L330,400" stroke="#fef3c7" stroke-width="12" stroke-dasharray="6 10"/>' })}
      ${estrella(160, 370, 16, '#fef3c7')}${estrella(210, 370, 16, '#fef3c7')}${estrella(260, 370, 16, '#fef3c7')}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#b91c1c', { lado: 1, opSombra: .18 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#b91c1c', { opSombra: .18 })}
      <!-- manoplas en las de delante -->
      <g ${L4} fill="#1d4ed8"><ellipse cx="314" cy="364" rx="30" ry="34"/><ellipse cx="338" cy="344" rx="12" ry="16" transform="rotate(30 338 344)"/><ellipse cx="100" cy="368" rx="30" ry="34"/><ellipse cx="76" cy="348" rx="12" ry="16" transform="rotate(-30 76 348)"/></g>
      <path d="M288,342 L340,342 M74,346 L126,346" stroke="#fef3c7" stroke-width="8" stroke-dasharray="6 6"/>${estrella(314, 372, 11, '#fef3c7')}${estrella(100, 376, 11, '#fef3c7')}
      <!-- cuello vuelto -->
      ${forma('M140,240 C180,256 250,256 290,240 L296,270 C250,290 180,290 134,270 Z', '#fef3c7', { opSombra: .15, dentro: '<path d="M160,246 L160,284 M190,250 L190,290 M220,252 L220,292 M250,250 L250,290 M280,246 L280,284" stroke="#d6d3d1" stroke-width="4"/>' })}`,
    delante: `
      <!-- gorro a juego, con pompón -->
      ${forma('M132,40 C130,-30 180,-44 230,-44 C280,-44 330,-30 328,40 Z', '#b91c1c', { sombra: 'M120,-44 L186,-44 C160,-20 156,10 158,44 L120,44 Z', opSombra: .2, luz: 'M300,-24 C314,-8 318,10 318,26', anchoLuz: 6 })}
      ${forma('M126,18 C160,2 300,2 334,18 L334,58 C300,46 160,46 126,58 Z', '#fef3c7', { sombra: 'M120,44 L340,44 L340,62 L120,62 Z', opSombra: .2, dentro: '<path d="M150,10 L150,56 M180,6 L180,52 M210,4 L210,50 M250,4 L250,50 M280,6 L280,52 M310,10 L310,56" stroke="#d6d3d1" stroke-width="4"/>' })}
      ${estrella(180, -14, 13, '#fef3c7')}${estrella(230, -20, 13, '#fef3c7')}${estrella(280, -14, 13, '#fef3c7')}
      <circle cx="230" cy="-58" r="28" fill="#fef3c7" ${L4}/><path d="M214,-66 L220,-54 M236,-72 L236,-58 M246,-52 L252,-62" stroke="#d6d3d1" stroke-width="4" stroke-linecap="round"/>`,
  },
  gaviota: {
    color: `#94a3b8`,
    arriba: 70,
    detras: `
      <!-- las alas, grises con la punta negra -->
      ${forma('M130,270 C60,280 16,330 6,410 C50,400 76,404 96,424 C108,380 120,330 130,270 Z', '#94a3b8', { opSombra: .18, dentro: '<path d="M6,410 C30,396 50,396 70,404 L60,424 Z" fill="#151515"/><path d="M40,360 C66,350 90,350 110,356 M56,326 C78,318 98,318 118,322" fill="none" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>' })}
      ${forma('M290,270 C360,280 404,330 414,410 C370,400 344,404 324,424 C312,380 300,330 290,270 Z', '#94a3b8', { opSombra: .18, dentro: '<path d="M414,410 C390,396 370,396 350,404 L360,424 Z" fill="#151515"/><path d="M380,360 C354,350 330,350 310,356 M364,326 C342,318 322,318 302,322" fill="none" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>' })}
      ${piernas('#f97316', { opSombra: .16 })}
      <!-- patas de gaviota -->
      <g ${L4} fill="#f97316"><path d="M120,440 L196,440 L206,464 L176,456 L160,468 L142,456 L112,464 Z"/><path d="M224,440 L300,440 L308,464 L278,456 L260,468 L244,456 L214,464 Z"/></g>
      <!-- cuerpo blanco -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .13, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M150,330 C160,340 170,340 180,330 M200,366 C210,376 220,376 230,366 M250,326 C260,336 270,336 280,326 M170,392 C180,402 190,402 200,392" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' })}
      <!-- el bocadillo, que no es suyo -->
      <g transform="rotate(-10 210 300)"><path d="M164,280 C164,262 256,262 256,280 L256,292 L164,292 Z" fill="#d6a15c" ${L4}/><path d="M160,292 L260,292 L260,304 L160,304 Z" fill="#22c55e" ${L4}/><path d="M164,304 L256,304 L256,314 C256,326 164,326 164,314 Z" fill="#d6a15c" ${L4}/><path d="M180,274 L186,280 M206,270 L212,276 M232,274 L238,280" stroke="#fef3c7" stroke-width="4" stroke-linecap="round"/></g>`,
    delante: `
      <!-- capucha blanca con pico amarillo -->
      ${forma('M130,56 C122,-24 176,-52 230,-52 C284,-52 338,-24 330,56 C300,36 160,36 130,56 Z', '#f8fafc', { sombra: 'M110,-52 L184,-52 C158,-24 152,14 156,60 L110,60 Z', opSombra: .13 })}
      <path d="M178,34 C200,22 260,22 282,34 L262,58 L246,84 C238,92 222,92 214,84 L198,58 Z" fill="#facc15" ${L4}/><circle cx="238" cy="72" r="8" fill="#dc2626" stroke="#151515" stroke-width="3"/>
      <circle cx="170" cy="6" r="13" fill="#facc15" ${L4}/><circle cx="170" cy="6" r="5" fill="#151515"/><circle cx="290" cy="6" r="13" fill="#facc15" ${L4}/><circle cx="290" cy="6" r="5" fill="#151515"/>
      <path d="M150,-16 L188,-8 M310,-16 L272,-8" stroke="#151515" stroke-width="6" stroke-linecap="round"/>`,
  },
  // ---------- Reino Unido ----------
  paraguas: {
    color: `#facc15`,
    arriba: 210,
    detras: `
      ${piernas('#facc15', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- botas de agua -->
      <g ${L4} fill="#15803d"><path d="M124,420 L196,420 L200,462 L112,462 Z"/><path d="M224,420 L296,420 L308,462 L220,462 Z"/></g><path d="M124,430 L196,430 M224,430 L296,430" stroke="#bbf7d0" stroke-width="6"/>
      <!-- impermeable amarillo -->
      ${forma(TORSO, '#facc15', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,420" stroke="#854d0e" stroke-width="5"/><circle cx="226" cy="296" r="8" fill="#854d0e"/><circle cx="226" cy="340" r="8" fill="#854d0e"/><circle cx="226" cy="384" r="8" fill="#854d0e"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#facc15', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- el paraguas, vuelto del revés -->
      <path d="M318,330 L282,-14" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M318,330 L282,-14" fill="none" stroke="#a16207" stroke-width="6" stroke-linecap="round"/>
      <g transform="translate(-36 56)"><path d="M318,-70 C270,-150 220,-150 196,-124 C230,-110 238,-96 244,-74 C262,-96 290,-96 318,-70 C346,-96 374,-96 392,-74 C398,-96 406,-110 440,-124 C416,-150 366,-150 318,-70 Z" fill="#dc2626" ${L4}/><path d="M318,-70 L244,-74 M318,-70 L392,-74 M318,-70 L196,-124 M318,-70 L440,-124" stroke="#151515" stroke-width="3"/></g>
      ${miembro([[290, 292], [330, 310], [322, 330]], 40, 32, '#facc15', { lado: 1, opSombra: .18 })}
      ${patita(320, 330, 20, -20)}
      <!-- gotas -->
      <g fill="#38bdf8" stroke="#151515" stroke-width="3"><path d="M60,220 C52,236 52,248 60,252 C68,248 68,236 60,220 Z"/><path d="M396,250 C388,266 388,278 396,282 C404,278 404,266 396,250 Z"/><path d="M36,330 C28,346 28,358 36,362 C44,358 44,346 36,330 Z"/></g>`,
    delante: `
      <!-- capucha -->
      ${forma('M120,70 C104,-20 170,-52 230,-52 C290,-52 356,-20 340,70 C320,30 300,26 230,26 C160,26 140,30 120,70 Z', '#facc15', { sombra: 'M96,-52 L184,-52 C150,-20 140,24 142,74 L96,74 Z', opSombra: .16, luz: 'M300,-28 C320,-10 326,10 326,34', anchoLuz: 6 })}
      <g fill="#38bdf8" stroke="#151515" stroke-width="3"><path d="M180,-30 C174,-18 174,-10 180,-6 C186,-10 186,-18 180,-30 Z"/><path d="M270,-36 C264,-24 264,-16 270,-12 C276,-16 276,-24 270,-36 Z"/></g>`,
  },
  guardia: {
    color: `#dc2626`,
    arriba: 190,
    detras: `
      ${piernas('#1e293b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <path d="M150,420 L150,440 M270,420 L270,440" stroke="#dc2626" stroke-width="8"/>
      <!-- casaca roja con botones dorados y cinturón blanco -->
      ${forma(TORSO, '#dc2626', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M100,368 L320,368" stroke="#f8fafc" stroke-width="16"/><path d="M90,412 L330,412" stroke="#1e293b" stroke-width="12"/>' })}
      <g fill="#fbbf24" stroke="#151515" stroke-width="3"><circle cx="210" cy="286" r="8"/><circle cx="210" cy="316" r="8"/><circle cx="210" cy="346" r="8"/><circle cx="210" cy="396" r="8"/></g>
      <rect x="194" y="356" width="32" height="24" rx="4" fill="#fbbf24" ${L4}/>
      ${miembro([[290, 292], [318, 330], [312, 372]], 40, 32, '#dc2626', { lado: 1, opSombra: .18 })}
      ${patita(310, 378, 20, -6)}
      ${miembro([[130, 292], [102, 330], [108, 372]], 40, 32, '#dc2626', { opSombra: .18 })}
      ${patita(110, 378, 20, 6)}
      <path d="M96,352 L122,352 M298,352 L324,352" stroke="#f8fafc" stroke-width="8"/>
      <!-- cuello -->
      ${forma('M140,244 C180,260 250,260 290,244 L294,266 C250,282 180,282 136,266 Z', '#1e293b', { opSombra: .15, dentro: '<path d="M150,262 C190,274 240,274 284,262" fill="none" stroke="#fbbf24" stroke-width="4"/>' })}`,
    delante: `
      <!-- gorro de pelo, altísimo, con su barboquejo -->
      ${forma('M138,60 C120,-40 126,-150 230,-160 C334,-150 340,-40 322,60 C290,36 170,36 138,60 Z', '#1c1917', { sombra: 'M110,-160 L190,-160 C160,-100 150,-20 156,64 L110,64 Z', opSombra: .3, luz: 'M296,-120 C316,-80 318,-30 312,20', anchoLuz: 8 })}
      <path d="M160,-120 L166,-96 M196,-140 L198,-112 M240,-144 L240,-116 M276,-130 L272,-104 M170,-60 L174,-34 M214,-70 L214,-44 M256,-68 L254,-42 M292,-56 L286,-32 M186,0 L188,22 M236,-6 L236,18 M280,0 L276,22" stroke="#57534e" stroke-width="5" stroke-linecap="round"/>
      <path d="M140,56 C132,110 150,170 186,204" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M140,56 C132,110 150,170 186,204" fill="none" stroke="#fbbf24" stroke-width="6" stroke-linecap="round" stroke-dasharray="8 5"/>`,
  },
  bobby: {
    color: `#1e3a8a`,
    arriba: 120,
    detras: `
      <!-- la capa -->
      ${forma('M134,250 C76,290 56,370 66,436 L354,436 C364,370 344,290 286,250 Z', '#172554', { sombra: 'M40,250 L134,250 C100,320 100,390 130,436 L40,436 Z', opSombra: .22 })}
      ${piernas('#1e293b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- guerrera azul con botones de plata -->
      ${forma(TORSO, '#1e3a8a', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M100,372 L320,372" stroke="#0f172a" stroke-width="14"/>' })}
      <g fill="#e2e8f0" stroke="#151515" stroke-width="3"><circle cx="210" cy="290" r="8"/><circle cx="210" cy="322" r="8"/><circle cx="210" cy="352" r="8"/><circle cx="210" cy="400" r="8"/></g>
      <rect x="196" y="362" width="28" height="22" rx="4" fill="#e2e8f0" ${L4}/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#1e3a8a', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- la pata en alto: ¡alto! -->
      ${miembro([[290, 292], [338, 270], [346, 222]], 40, 32, '#1e3a8a', { lado: 1, opSombra: .18 })}
      <rect x="322" y="224" width="48" height="16" rx="4" fill="#f8fafc" ${L4}/>
      ${patita(346, 212, 22, 0)}
      <!-- el silbato -->
      <path d="M150,252 C170,300 190,318 214,316" fill="none" stroke="#e2e8f0" stroke-width="4"/>
      <path d="M210,306 L250,306 L250,322 C250,336 226,336 222,322 L210,322 Z" fill="#e2e8f0" ${L4}/><circle cx="236" cy="320" r="5" fill="#151515"/>`,
    delante: `
      <!-- casco alto de guardia de barrio -->
      ${forma('M140,44 C132,-50 170,-110 230,-116 C290,-110 328,-50 320,44 Z', '#172554', { sombra: 'M116,-116 L190,-116 C162,-70 154,-10 158,48 L116,48 Z', opSombra: .25, luz: 'M294,-80 C310,-50 314,-14 312,16', anchoLuz: 7 })}
      ${forma('M122,34 C160,14 300,14 338,34 L340,62 C300,46 160,46 120,62 Z', '#0f172a', { opSombra: .1 })}
      <circle cx="230" cy="-124" r="12" fill="#e2e8f0" ${L4}/>
      <path d="M230,-64 L246,-34 L278,-30 L254,-8 L260,24 L230,8 L200,24 L206,-8 L182,-30 L214,-34 Z" fill="#e2e8f0" ${L4}/><circle cx="230" cy="-12" r="11" fill="#1e3a8a" stroke="#151515" stroke-width="3"/>
      <path d="M138,52 C130,104 148,166 184,200" fill="none" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M138,52 C130,104 148,166 184,200" fill="none" stroke="#0f172a" stroke-width="5" stroke-linecap="round"/>`,
  },
  tetera: {
    color: `#f9a8d4`,
    arriba: 70,
    detras: `
      ${piernas('#44403c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- vestido de flores y delantal -->
      ${forma(TORSO, '#f9a8d4', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<g fill="#be185d"><circle cx="118" cy="300" r="7"/><circle cx="302" cy="296" r="7"/><circle cx="112" cy="390" r="7"/><circle cx="310" cy="384" r="7"/><circle cx="130" cy="346" r="6"/><circle cx="296" cy="340" r="6"/></g>' })}
      ${forma('M150,270 L270,270 L286,420 L134,420 Z', '#f8fafc', { sombra: 'M130,270 L176,270 L166,420 L130,420 Z', opSombra: .12, dentro: '<path d="M134,406 L286,406" stroke="#f9a8d4" stroke-width="6" stroke-dasharray="10 8"/>' })}
      ${miembro([[130, 292], [108, 330], [100, 372]], 40, 32, '#f9a8d4', { opSombra: .18 })}
      ${miembro([[290, 292], [318, 330], [312, 366]], 40, 32, '#f9a8d4', { lado: 1, opSombra: .18 })}
      ${patita(312, 372, 20, -10)}
      <!-- la torre de pastas, de tres pisos -->
      <path d="M92,410 L92,226" stroke="#151515" stroke-width="10" stroke-linecap="round"/><path d="M92,410 L92,226" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      <g ${L4}><ellipse cx="92" cy="404" rx="62" ry="12" fill="#f8fafc"/><ellipse cx="92" cy="340" rx="48" ry="10" fill="#f8fafc"/><ellipse cx="92" cy="282" rx="36" ry="9" fill="#f8fafc"/></g>
      <g ${L4}><path d="M44,396 C44,376 76,376 76,396 Z" fill="#d6a15c"/><path d="M84,396 C84,374 118,374 118,396 Z" fill="#fde68a"/><path d="M122,396 C122,380 148,380 148,396 Z" fill="#d6a15c"/><path d="M56,334 C56,316 86,316 86,334 Z" fill="#fde68a"/><path d="M96,334 C96,318 126,318 126,334 Z" fill="#f9a8d4"/><path d="M72,276 C72,258 112,258 112,276 Z" fill="#d6a15c"/></g>
      <g fill="#dc2626" stroke="#151515" stroke-width="3"><circle cx="60" cy="378" r="6"/><circle cx="111" cy="316" r="6"/><circle cx="92" cy="256" r="7"/></g>
      <!-- la tetera -->
      <path d="M352,318 C392,300 396,350 356,356" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M352,318 C392,300 396,350 356,356" fill="none" stroke="#38bdf8" stroke-width="8" stroke-linecap="round"/>
      <path d="M270,330 C236,326 232,300 224,292 L246,286 C252,300 258,310 274,314 Z" fill="#38bdf8" ${L4}/>
      <path d="M268,318 C268,286 356,286 356,318 L360,362 C360,384 264,384 264,362 Z" fill="#38bdf8" ${L4}/>
      <path d="M278,304 C296,292 328,292 346,304" fill="none" stroke="#151515" stroke-width="4"/><circle cx="312" cy="286" r="10" fill="#fbbf24" ${L4}/>
      <g fill="#fff"><circle cx="290" cy="340" r="6"/><circle cx="312" cy="352" r="6"/><circle cx="336" cy="338" r="6"/></g>
      <path d="M228,280 C220,262 236,256 230,240 M246,276 C240,262 252,256 248,244" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
`,
    delante: `
      <!-- cofia -->
      ${forma('M140,46 C140,-10 180,-34 230,-34 C280,-34 320,-10 320,46 C290,26 170,26 140,46 Z', '#f8fafc', { sombra: 'M120,-34 L186,-34 C162,-10 156,20 158,50 L120,50 Z', opSombra: .12, dentro: '<path d="M150,30 C190,10 270,10 310,30" fill="none" stroke="#f9a8d4" stroke-width="6" stroke-dasharray="10 8"/>' })}
      <path d="M152,-6 C170,-34 196,-30 200,-10 C220,-44 250,-44 262,-12 C276,-34 304,-30 310,-2" fill="none" stroke="#151515" stroke-width="4" stroke-linecap="round"/>`,
  },
  gaitera: {
    color: `#15803d`,
    arriba: 80,
    detras: `
      ${piesPerro(452, 22)}
      <!-- medias altas -->
      <g ${L4} fill="#f8fafc"><rect x="138" y="400" width="44" height="44" rx="8"/><rect x="238" y="400" width="44" height="44" rx="8"/></g><path d="M138,410 L182,410 M238,410 L282,410" stroke="#dc2626" stroke-width="6"/>
      <!-- chaqueta y falda de cuadros -->
      ${forma(TORSO, '#1e293b', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M104,340 L316,340 L338,424 L82,424 Z', '#15803d', { sombra: 'M70,340 L140,340 L124,424 L70,424 Z', opSombra: .2, dentro: '<path d="M80,366 L340,366 M80,398 L340,398" stroke="#dc2626" stroke-width="8"/><path d="M130,340 L118,424 M172,340 L166,424 M214,340 L214,424 M256,340 L262,424 M298,340 L310,424" stroke="#1e3a8a" stroke-width="8"/><path d="M80,382 L340,382" stroke="#fde047" stroke-width="2.5"/><path d="M151,340 L142,424 M235,340 L238,424" stroke="#fde047" stroke-width="2.5"/>' })}
      <!-- el zurrón -->
      <path d="M176,340 C176,326 244,326 244,340" fill="none" stroke="#e2e8f0" stroke-width="5"/>
      <path d="M182,340 L238,340 L244,378 C244,400 176,400 176,378 Z" fill="#f8fafc" ${L4}/><path d="M196,360 L196,388 M210,360 L210,392 M224,360 L224,388" stroke="#151515" stroke-width="5" stroke-linecap="round"/>
      <!-- la gaita: el fuelle bajo el brazo y los roncones al hombro -->
      <path d="M70,250 L52,60 M100,246 L96,40 M128,248 L136,70" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M70,250 L52,60 M100,246 L96,40 M128,248 L136,70" fill="none" stroke="#44403c" stroke-width="8" stroke-linecap="round"/>
      <path d="M56,110 L130,116 M54,170 L132,176" stroke="#fbbf24" stroke-width="6"/><g fill="#f8fafc" stroke="#151515" stroke-width="3"><circle cx="52" cy="56" r="9"/><circle cx="96" cy="36" r="9"/><circle cx="136" cy="66" r="9"/></g>
      ${forma('M60,250 C40,300 60,350 110,352 C150,352 166,310 150,270 C136,244 80,236 60,250 Z', '#dc2626', { sombra: 'M30,236 L84,236 C64,280 70,330 100,352 L30,352 Z', opSombra: .2, dentro: '<path d="M52,290 L160,290 M60,320 L156,320" stroke="#15803d" stroke-width="7"/><path d="M90,240 L90,352 M124,240 L124,352" stroke="#1e3a8a" stroke-width="7"/>' })}
      <path d="M120,346 L130,416" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M120,346 L130,416" fill="none" stroke="#44403c" stroke-width="7" stroke-linecap="round"/>
      ${miembro([[130, 292], [112, 330], [124, 368]], 40, 32, '#1e293b', { opSombra: .18 })}
      ${patita(126, 372, 20, 30)}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#1e293b', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      <!-- el soplete, a la boca -->
      <path d="M136,262 C150,236 170,226 196,222" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M136,262 C150,236 170,226 196,222" fill="none" stroke="#44403c" stroke-width="6" stroke-linecap="round"/>`,
    delante: `
      <!-- boina con pompón rojo -->
      ${forma('M118,40 C110,-20 170,-46 236,-46 C306,-46 356,-24 344,30 C300,10 170,14 118,40 Z', '#1e3a8a', { sombra: 'M96,-46 L186,-46 C154,-24 146,10 150,44 L96,44 Z', opSombra: .22, luz: 'M310,-22 C326,-10 332,4 332,16', anchoLuz: 6 })}
      ${forma('M122,30 C170,6 300,4 342,22 L342,46 C300,30 170,32 122,54 Z', '#dc2626', { opSombra: .15, dentro: '<path d="M150,18 L150,50 M184,10 L184,42 M218,8 L218,36 M252,6 L252,36 M286,8 L286,38 M318,12 L318,42" stroke="#f8fafc" stroke-width="6"/>' })}
      <circle cx="236" cy="-54" r="20" fill="#dc2626" ${L4}/>`,
  },
  corgi: {
    color: `#ea8a3a`,
    arriba: 130,
    detras: `
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- traje de corgi: lomo naranja y pecho blanco -->
      ${forma(TORSO, '#ea8a3a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M210,262 C262,262 280,310 276,360 C272,404 244,418 210,418 C176,418 148,404 144,360 C140,310 158,262 210,262 Z', '#f8fafc', { sombra: 'M130,262 L186,262 C160,310 162,390 196,418 L130,418 Z', opSombra: .1 })}
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#ea8a3a', { lado: 1, opSombra: .18 })}
      <ellipse cx="312" cy="362" rx="24" ry="20" fill="#f8fafc" ${L4}/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#ea8a3a', { opSombra: .18 })}
      <ellipse cx="100" cy="366" rx="24" ry="20" fill="#f8fafc" ${L4}/>
      <!-- collar de perlas -->
      <g fill="#f8fafc" stroke="#151515" stroke-width="3"><circle cx="150" cy="256" r="9"/><circle cx="170" cy="266" r="9"/><circle cx="191" cy="272" r="9"/><circle cx="212" cy="274" r="9"/><circle cx="233" cy="272" r="9"/><circle cx="254" cy="266" r="9"/><circle cx="274" cy="256" r="9"/></g>`,
    delante: `
      <!-- capucha con las orejas, enormes -->
      <path d="M150,10 L112,-112 L214,-30 Z" fill="#ea8a3a" ${L4}/><path d="M146,-10 L128,-76 L186,-30 Z" fill="#fbcfa8"/>
      <path d="M310,10 L348,-112 L246,-30 Z" fill="#ea8a3a" ${L4}/><path d="M314,-10 L332,-76 L274,-30 Z" fill="#fbcfa8"/>
      ${forma('M130,60 C120,-10 170,-44 230,-44 C290,-44 340,-10 330,60 C300,36 160,36 130,60 Z', '#ea8a3a', { sombra: 'M110,-44 L184,-44 C158,-20 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <path d="M230,-44 C214,-10 214,20 204,42 L256,42 C246,20 246,-10 230,-44 Z" fill="#f8fafc" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>`,
  },
  // ---------- Francia ----------
  camarera: {
    color: `#1e293b`,
    arriba: 60,
    detras: `
      ${piernas('#1e293b', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa blanca, chaleco negro y pajarita -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,244 L176,244 L204,350 L90,350 Z M330,244 L244,244 L216,350 L330,350 Z" fill="#1e293b"/><path d="M176,244 L204,350 M244,244 L216,350" stroke="#151515" stroke-width="4"/>' })}
      <g fill="#fbbf24" stroke="#151515" stroke-width="3"><circle cx="210" cy="300" r="6"/><circle cx="210" cy="326" r="6"/></g>
      <!-- delantal largo -->
      ${forma('M104,346 L316,346 L324,436 L96,436 Z', '#f8fafc', { sombra: 'M80,346 L140,346 L132,436 L80,436 Z', opSombra: .12, dentro: '<path d="M96,356 L324,356" stroke="#cbd5e1" stroke-width="5"/><rect x="226" y="376" width="50" height="36" rx="5" fill="none" stroke="#cbd5e1" stroke-width="5"/>' })}
      <path d="M210,262 L176,244 L176,280 Z M210,262 L244,244 L244,280 Z" fill="#dc2626" ${L4}/><circle cx="210" cy="262" r="9" fill="#dc2626" ${L4}/>
      <!-- un paño al brazo -->
      ${miembro([[130, 292], [100, 322], [118, 352]], 40, 32, '#f8fafc', { opSombra: .12 })}
      <path d="M84,338 L140,338 L136,404 L88,404 Z" fill="#f8fafc" ${L4}/><path d="M92,392 L134,392" stroke="#dc2626" stroke-width="5"/>
      <!-- la bandeja, en alto, con su café -->
      ${miembro([[290, 292], [336, 276], [350, 232]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      ${patita(350, 226, 20, 0)}
      <ellipse cx="350" cy="204" rx="62" ry="12" fill="#cbd5e1" ${L4}/>
      <path d="M326,170 L374,170 L368,198 L332,198 Z" fill="#f8fafc" ${L4}/><path d="M374,176 C390,176 390,192 371,192" fill="none" stroke="#151515" stroke-width="4"/><path d="M330,174 L370,174" stroke="#7c2d12" stroke-width="6"/>
      <path d="M342,160 C336,150 348,146 342,134 M358,160 C352,150 364,146 358,134" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>`,
    delante: ``,
  },
  mimo: {
    color: `#f8fafc`,
    arriba: 90,
    detras: `
      ${piernas('#1c1917', { opSombra: .25 })}
      ${piesPerro(452, 22)}
      <!-- tirantes y camiseta de rayas -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M80,272 L340,272 M80,304 L340,304 M80,336 L340,336 M80,368 L340,368 M80,400 L340,400" stroke="#1c1917" stroke-width="13"/><path d="M160,244 L166,420 M260,244 L254,420" stroke="#dc2626" stroke-width="9"/>' })}
      <!-- las dos patas contra el cristal que no hay -->
      ${miembro([[130, 292], [84, 286], [62, 244]], 40, 32, '#f8fafc', { opSombra: .12 })}
      <ellipse cx="58" cy="226" rx="24" ry="28" fill="#f8fafc" ${L4}/><path d="M46,208 L46,226 M58,204 L58,224 M70,208 L70,226" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      ${miembro([[290, 292], [336, 286], [358, 244]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <ellipse cx="362" cy="226" rx="24" ry="28" fill="#f8fafc" ${L4}/><path d="M350,208 L350,226 M362,204 L362,224 M374,208 L374,226" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <!-- la caja invisible -->
      <path d="M24,150 L24,430 M396,150 L396,430 M24,150 L60,150 M396,150 L360,150" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="10 12" stroke-linecap="round"/>
      <!-- pañuelo rojo -->
      ${forma('M140,244 C180,262 250,262 290,244 L294,266 C250,284 180,284 136,266 Z', '#dc2626', { opSombra: .15 })}`,
    delante: `
      <!-- boina negra con rabito -->
      ${forma('M112,36 C104,-26 170,-50 236,-50 C310,-50 362,-26 350,26 C304,8 168,12 112,36 Z', '#1c1917', { sombra: 'M96,-50 L186,-50 C154,-26 146,8 150,40 L96,40 Z', opSombra: .3, luz: 'M312,-26 C330,-14 336,0 336,12', anchoLuz: 6 })}
      <path d="M236,-50 L242,-70" stroke="#151515" stroke-width="9" stroke-linecap="round"/>
`,
  },
  perfumista: {
    color: `#a78bfa`,
    arriba: 100,
    detras: `
      ${piernas('#6d28d9', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- bata blanca de laboratorio de olores -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,244 L210,420" stroke="#cbd5e1" stroke-width="5"/><path d="M150,244 L210,320 L270,244 Z" fill="#a78bfa"/><path d="M150,244 L210,320 L270,244" fill="none" stroke="#151515" stroke-width="4" stroke-linejoin="round"/><rect x="236" y="340" width="52" height="42" rx="5" fill="none" stroke="#cbd5e1" stroke-width="5"/>' })}
      <g fill="#a78bfa" stroke="#151515" stroke-width="3"><circle cx="196" cy="346" r="7"/><circle cx="196" cy="380" r="7"/></g>
      <!-- tiras de papel para oler, en el bolsillo -->
      <path d="M248,340 L244,306 M262,340 L262,300 M276,340 L282,308" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M248,340 L244,306 M262,340 L262,300 M276,340 L282,308" stroke="#fef3c7" stroke-width="5" stroke-linecap="round"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      <!-- el frasco, con su pera de goma -->
      ${miembro([[290, 292], [336, 282], [350, 246]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <path d="M326,160 L374,160 L384,236 L316,236 Z" fill="#c4b5fd" ${L4}/><path d="M322,200 L378,200 L384,236 L316,236 Z" fill="#8b5cf6" opacity=".7"/>
      <rect x="338" y="140" width="24" height="22" rx="3" fill="#fbbf24" ${L4}/>
      <path d="M362,150 C386,150 392,160 398,176" fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round"/><path d="M362,150 C386,150 392,160 398,176" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="402" cy="190" rx="13" ry="17" fill="#dc2626" ${L4}/>
      ${patita(350, 244, 20, -10)}
      <!-- la nube de perfume -->
      <g fill="#ddd6fe" opacity=".9"><circle cx="304" cy="132" r="9"/><circle cx="286" cy="112" r="12"/><circle cx="304" cy="92" r="8"/><circle cx="270" cy="88" r="6"/></g>`,
    delante: `
      <!-- una flor de lavanda, de adorno -->
      <path d="M150,30 L138,-40" stroke="#15803d" stroke-width="6" stroke-linecap="round"/>
      <g fill="#8b5cf6" stroke="#151515" stroke-width="3"><circle cx="138" cy="-40" r="9"/><circle cx="128" cy="-26" r="9"/><circle cx="148" cy="-24" r="9"/><circle cx="132" cy="-8" r="9"/><circle cx="150" cy="-6" r="9"/><circle cx="138" cy="-56" r="8"/></g>`,
  },
  botas: {
    color: `#b45309`,
    arriba: 170,
    detras: `
      <!-- la capa -->
      ${forma('M134,250 C76,290 56,370 66,436 L354,436 C364,370 344,290 286,250 Z', '#b91c1c', { sombra: 'M40,250 L134,250 C100,320 100,390 130,436 L40,436 Z', opSombra: .22 })}
      ${piernas('#b45309', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- las botas, altas y con vuelta -->
      <g ${L4} fill="#78350f"><path d="M124,396 L196,396 L200,462 L112,462 Z"/><path d="M224,396 L296,396 L308,462 L220,462 Z"/></g>
      <g ${L4} fill="#b45309"><path d="M114,380 L206,380 L200,408 L120,408 Z"/><path d="M214,380 L306,380 L300,408 L220,408 Z"/></g>
      <g fill="#fbbf24" stroke="#151515" stroke-width="3"><rect x="150" y="428" width="20" height="16" rx="3"/><rect x="250" y="428" width="20" height="16" rx="3"/></g>
      <!-- jubón verde con cinturón -->
      ${forma(TORSO, '#166534', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,356 L330,356" stroke="#78350f" stroke-width="18"/>' })}
      <rect x="192" y="342" width="36" height="28" rx="4" fill="#fbbf24" ${L4}/><rect x="202" y="350" width="16" height="12" fill="#78350f"/>
      <!-- gorguera -->
      <g fill="#f8fafc" stroke="#151515" stroke-width="3"><circle cx="146" cy="254" r="13"/><circle cx="168" cy="264" r="13"/><circle cx="190" cy="270" r="13"/><circle cx="212" cy="272" r="13"/><circle cx="234" cy="270" r="13"/><circle cx="256" cy="264" r="13"/><circle cx="278" cy="254" r="13"/></g>
      ${miembro([[130, 292], [98, 322], [108, 354]], 40, 32, '#166534', { opSombra: .18 })}
      ${patita(110, 358, 20, 20)}
      <!-- una pata en alto, saludando al marqués -->
      ${miembro([[290, 292], [338, 276], [352, 232]], 40, 32, '#166534', { lado: 1, opSombra: .18 })}
      <path d="M330,238 L376,238 L372,254 L334,254 Z" fill="#f8fafc" ${L4}/>
      ${patita(352, 222, 22, 0)}`,
    delante: `
      <!-- sombrero de ala ancha con pluma -->
      <path d="M300,-20 C330,-90 380,-110 410,-96 C396,-60 360,-20 316,0 Z" fill="#f8fafc" ${L4}/><path d="M310,-10 C340,-56 370,-80 400,-92" fill="none" stroke="#94a3b8" stroke-width="4"/>
      ${forma('M150,20 C146,-50 180,-84 232,-84 C284,-84 318,-50 312,20 Z', '#78350f', { sombra: 'M130,-84 L196,-84 C170,-50 164,-14 168,24 L130,24 Z', opSombra: .25, luz: 'M288,-56 C302,-36 304,-12 302,6', anchoLuz: 6 })}
      ${forma('M60,40 C120,-4 340,-8 404,30 C350,38 300,22 230,22 C160,22 116,36 60,40 Z', '#92400e', { sombra: 'M50,10 L160,10 L150,50 L50,50 Z', opSombra: .2 })}
      <path d="M152,6 C200,-8 264,-8 312,6" fill="none" stroke="#b91c1c" stroke-width="12"/>`,
  },
  ciclista: {
    color: `#facc15`,
    arriba: 60,
    detras: `
      <!-- la rueda, detrás -->
      <circle cx="70" cy="372" r="74" fill="none" stroke="#151515" stroke-width="14"/><circle cx="70" cy="372" r="74" fill="none" stroke="#57534e" stroke-width="6"/>
      <path d="M70,298 L70,446 M-4,372 L144,372 M18,320 L122,424 M122,320 L18,424" stroke="#a8a29e" stroke-width="3"/><circle cx="70" cy="372" r="9" fill="#a8a29e" ${L4}/>
      ${piernas('#1c1917', { opSombra: .25 })}
      ${piesPerro(452, 22)}
      <!-- maillot amarillo -->
      ${forma(TORSO, '#facc15', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M80,330 L340,330" stroke="#1c1917" stroke-width="10"/><path d="M210,244 L210,320" stroke="#854d0e" stroke-width="5"/>' })}
      <!-- el dorsal -->
      <rect x="166" y="348" width="88" height="54" rx="5" fill="#f8fafc" ${L4}/><path d="M196,362 L196,390 M186,370 L196,362 M214,362 L234,362 L234,376 L214,376 L214,390 L236,390" fill="none" stroke="#151515" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#facc15', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      <!-- el bidón, en alto: ha ganado la etapa -->
      ${miembro([[290, 292], [338, 276], [352, 232]], 40, 32, '#facc15', { lado: 1, opSombra: .16 })}
      <path d="M334,150 L370,150 L374,226 L330,226 Z" fill="#38bdf8" ${L4}/><rect x="342" y="132" width="20" height="20" rx="4" fill="#f8fafc" ${L4}/><path d="M332,182 L372,182" stroke="#f8fafc" stroke-width="8"/>
      ${patita(352, 226, 20, -10)}`,
    delante: `
      <!-- gorra de ciclista, pequeña, con la visera levantada -->
      ${forma('M136,40 C130,-30 176,-54 232,-54 C288,-54 334,-30 328,40 C296,20 168,20 136,40 Z', '#f8fafc', { sombra: 'M116,-54 L186,-54 C160,-30 154,6 158,44 L116,44 Z', opSombra: .12 })}
      <path d="M232,-54 L232,22" stroke="#dc2626" stroke-width="14"/><path d="M218,-54 L218,22 M246,-54 L246,22" stroke="#1e3a8a" stroke-width="6"/>
      ${forma('M300,26 C330,10 366,-10 380,-36 C354,-32 324,-18 296,0 Z', '#f8fafc', { opSombra: .1 })}`,
  },
  trufera: {
    color: `#f4b6ae`,
    arriba: 140,
    detras: `
      ${piernas('#f4b6ae', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      <!-- el rabo, en espiral -->
      <path d="M318,400 C352,392 362,362 344,352 C330,346 322,362 334,368" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M318,400 C352,392 362,362 344,352 C330,346 322,362 334,368" fill="none" stroke="#f4b6ae" stroke-width="6" stroke-linecap="round"/>
      <!-- traje de cerdita, con sus manchas -->
      ${forma(TORSO, '#f4b6ae', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M250,280 C284,274 304,300 296,326 C284,346 250,340 242,316 C238,300 240,286 250,280 Z M120,372 C140,364 160,376 158,396 C150,412 124,412 116,396 C112,386 114,376 120,372 Z" fill="#9ca3af" opacity=".7"/>' })}
      <!-- pañuelo rojo de la maestra -->
      ${forma('M140,244 C180,262 250,262 290,244 L294,266 C250,284 180,284 136,266 Z', '#dc2626', { opSombra: .15 })}
      <path d="M200,270 L186,316 L212,300 L234,320 L226,272 Z" fill="#dc2626" ${L4}/>
      <!-- las dos patas alrededor de la trufa, sin tocarla -->
      ${miembro([[130, 292], [104, 330], [140, 372]], 40, 32, '#f4b6ae', { opSombra: .16 })}
      ${patita(146, 378, 20, 50)}
      ${miembro([[290, 292], [316, 330], [280, 372]], 40, 32, '#f4b6ae', { lado: 1, opSombra: .16 })}
      ${patita(274, 378, 20, -50)}
      <path d="M210,340 C232,336 248,352 246,374 C246,396 228,406 208,404 C186,404 172,390 174,370 C174,352 190,340 210,340 Z" fill="#292524" ${L4}/>
      <g fill="#57534e"><circle cx="196" cy="360" r="5"/><circle cx="218" cy="356" r="5"/><circle cx="230" cy="376" r="5"/><circle cx="208" cy="380" r="5"/><circle cx="190" cy="384" r="4"/><circle cx="222" cy="394" r="4"/></g>
      <path d="M252,330 L266,318 M258,346 L276,342 M168,330 L154,318 M162,346 L144,342" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>`,
    delante: `
      <!-- capucha rosa con orejas de cerdita, caídas -->
      <path d="M152,8 C110,-40 108,-92 140,-108 C176,-96 206,-64 214,-26 Z" fill="#ec8f86" ${L4}/>
      <path d="M308,8 C350,-40 352,-92 320,-108 C284,-96 254,-64 246,-26 Z" fill="#ec8f86" ${L4}/>
      ${forma('M130,60 C120,-10 170,-44 230,-44 C290,-44 340,-10 330,60 C300,36 160,36 130,60 Z', '#f4b6ae', { sombra: 'M110,-44 L184,-44 C158,-20 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <!-- el hocico postizo, con su goma -->
      <ellipse cx="238" cy="38" rx="44" ry="30" fill="#ec8f86" ${L4}/><ellipse cx="222" cy="38" rx="8" ry="12" fill="#151515"/><ellipse cx="254" cy="38" rx="8" ry="12" fill="#151515"/>`,
  },
  // ---------- Italia ----------
  piloto: {
    color: `#dc2626`,
    arriba: 70,
    detras: `
      ${piernas('#dc2626', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- mono de carreras, rojo con franja blanca -->
      ${forma(TORSO, '#dc2626', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M196,244 L196,420 M224,244 L224,420" stroke="#f8fafc" stroke-width="10"/><path d="M90,404 L330,404" stroke="#1c1917" stroke-width="12"/>' })}
      <rect x="244" y="282" width="46" height="30" rx="5" fill="#facc15" ${L4}/><path d="M254,290 L254,304 M264,290 L280,290 L280,297 L266,297 L266,304 L282,304" fill="none" stroke="#151515" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- pañuelo al cuello -->
      ${forma('M140,244 C180,262 250,262 290,244 L294,266 C250,284 180,284 136,266 Z', '#f8fafc', { opSombra: .12 })}
      <!-- las dos patas al volante -->
      ${miembro([[130, 292], [104, 330], [150, 350]], 40, 32, '#dc2626', { opSombra: .18 })}
      ${miembro([[290, 292], [316, 330], [270, 350]], 40, 32, '#dc2626', { lado: 1, opSombra: .18 })}
      <circle cx="210" cy="350" r="58" fill="none" stroke="#151515" stroke-width="22"/><circle cx="210" cy="350" r="58" fill="none" stroke="#44403c" stroke-width="13"/>
      <path d="M210,350 L210,404 M210,350 L160,330 M210,350 L260,330" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M210,350 L210,404 M210,350 L160,330 M210,350 L260,330" stroke="#a8a29e" stroke-width="6" stroke-linecap="round"/>
      <circle cx="210" cy="350" r="15" fill="#facc15" ${L4}/>
      ${patita(152, 346, 20, 60)}
      ${patita(268, 346, 20, -60)}`,
    delante: `
      <!-- casco, con las gafas subidas -->
      ${forma('M128,62 C118,-20 172,-56 230,-56 C288,-56 342,-20 332,62 C300,38 160,38 128,62 Z', '#dc2626', { sombra: 'M108,-56 L184,-56 C158,-24 152,16 156,66 L108,66 Z', opSombra: .2, luz: 'M300,-30 C318,-10 324,12 322,34', anchoLuz: 7 })}
      <path d="M218,-56 L218,36 M242,-56 L242,36" stroke="#f8fafc" stroke-width="9"/>
      <path d="M134,6 C170,-14 290,-14 326,6" fill="none" stroke="#151515" stroke-width="16"/>
      <g ${L4}><ellipse cx="190" cy="0" rx="34" ry="22" fill="#7dd3fc"/><ellipse cx="270" cy="0" rx="34" ry="22" fill="#7dd3fc"/></g>
      <path d="M176,-8 L196,-12 M256,-8 L276,-12" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"/>`,
  },
  gondolera: {
    color: `#dc2626`,
    arriba: 70,
    detras: `
      <!-- el remo, larguísimo -->
      <path d="M356,-40 L300,450" fill="none" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M356,-40 L300,450" fill="none" stroke="#b45309" stroke-width="10" stroke-linecap="round"/>
      <path d="M356,-40 C340,-70 352,-110 372,-130 C388,-110 392,-70 372,-38 Z" fill="#b45309" ${L4}/>
      ${piernas('#1c1917', { opSombra: .25 })}
      ${piesPerro(452, 22)}
      <!-- camiseta de rayas rojas y faja -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M80,266 L340,266 M80,296 L340,296 M80,326 L340,326 M80,356 L340,356" stroke="#dc2626" stroke-width="12"/><path d="M90,396 L330,396" stroke="#dc2626" stroke-width="30"/>' })}
      <path d="M268,392 L286,440 L302,436 L288,392 Z" fill="#dc2626" ${L4}/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [330, 300], [330, 264]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      ${patita(326, 256, 20, -10)}`,
    delante: `
      <!-- sombrero de paja con cinta -->
      ${forma('M158,26 C156,-26 184,-50 232,-50 C280,-50 308,-26 304,26 Z', '#fde68a', { sombra: 'M140,-50 L198,-50 C176,-26 172,0 174,30 L140,30 Z', opSombra: .16, luz: 'M284,-30 C294,-14 296,2 294,14', anchoLuz: 5 })}
      ${forma('M76,34 C130,6 330,2 388,26 C340,42 300,30 232,30 C164,30 124,44 76,34 Z', '#fcd34d', { sombra: 'M60,14 L160,14 L150,50 L60,50 Z', opSombra: .16 })}
      <path d="M160,8 C200,-4 264,-4 304,8" fill="none" stroke="#dc2626" stroke-width="13"/>
      <path d="M160,10 C150,40 140,60 128,84 L146,88 C156,62 166,40 172,12 Z" fill="#dc2626" ${L4}/>`,
  },
  heladera: {
    color: `#f9a8d4`,
    arriba: 60,
    detras: `
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- camisa blanca y delantal de rayas rosas -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M132,276 L288,276 L318,436 L102,436 Z', '#fbcfe8', { sombra: 'M90,276 L150,276 L134,436 L90,436 Z', opSombra: .12, dentro: '<path d="M160,276 L150,436 M192,276 L188,436 M224,276 L228,436 M256,276 L268,436" stroke="#ec4899" stroke-width="9"/>' })}
      <path d="M150,248 L160,280 M270,248 L260,280" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M150,248 L160,280 M270,248 L260,280" stroke="#fbcfe8" stroke-width="6" stroke-linecap="round"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f8fafc', { opSombra: .12 })}
      <path d="M72,344 L86,398 L100,344 Z" fill="#d6a15c" ${L4}/><circle cx="86" cy="334" r="18" fill="#fde68a" ${L4}/>
      ${patita(100, 366, 20, 20)}
      <!-- el cucurucho de tres bolas, en alto -->
      ${miembro([[290, 292], [338, 280], [350, 240]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <path d="M322,170 L350,250 L378,170 Z" fill="#d6a15c" ${L4}/><path d="M330,186 L364,206 M338,206 L356,222 M370,186 L340,206" stroke="#92400e" stroke-width="3"/>
      <circle cx="350" cy="152" r="30" fill="#f9a8d4" ${L4}/><circle cx="350" cy="108" r="27" fill="#a7f3d0" ${L4}/><circle cx="350" cy="68" r="24" fill="#7c4a2a" ${L4}/>
      <circle cx="350" cy="40" r="9" fill="#dc2626" ${L4}/><path d="M336,160 C332,176 340,180 342,170" fill="#f9a8d4" stroke="#151515" stroke-width="3"/>
      ${patita(350, 244, 20, -10)}`,
    delante: `
      <!-- gorrito de heladera -->
      ${forma('M150,30 L162,-40 C200,-56 264,-56 300,-40 L312,30 C270,14 192,14 150,30 Z', '#f8fafc', { sombra: 'M134,-56 L196,-56 C176,-30 172,0 174,34 L134,34 Z', opSombra: .12 })}
      <path d="M154,14 C200,0 262,0 308,14" fill="none" stroke="#ec4899" stroke-width="10"/>`,
  },
  marioneta: {
    color: `#b45309`,
    arriba: 200,
    detras: `
      <!-- los hilos, que suben hasta quien la mueve -->
      <path d="M80,-200 L64,236 M340,-200 L360,226" stroke="#64748b" stroke-width="3"/>
      ${piernas('#d6a15c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <g fill="#92400e" stroke="#151515" stroke-width="3"><circle cx="160" cy="424" r="8"/><circle cx="260" cy="424" r="8"/></g>
      <!-- traje de papel de flores -->
      ${forma(TORSO, '#fef3c7', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10, dentro: `${[[130,290],[190,276],[250,292],[300,320],[150,340],[214,330],[270,366],[120,390],[186,392],[238,404],[310,400]].map(([x,y],k) => `<circle cx="${x}" cy="${y}" r="9" fill="${['#f472b6','#60a5fa','#fb923c'][k%3]}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fde047"/>`).join('')}` })}
      ${forma('M140,244 C180,262 250,262 290,244 L294,266 C250,284 180,284 136,266 Z', '#dc2626', { opSombra: .15 })}
      <!-- brazos de madera, con sus clavijas, colgando de los hilos -->
      ${miembro([[130, 292], [90, 290], [66, 250]], 40, 32, '#d6a15c', { opSombra: .18 })}
      <circle cx="92" cy="290" r="8" fill="#92400e" stroke="#151515" stroke-width="3"/>
      ${patita(64, 240, 20, 10)}
      ${miembro([[290, 292], [332, 286], [358, 244]], 40, 32, '#d6a15c', { lado: 1, opSombra: .18 })}
      <circle cx="330" cy="286" r="8" fill="#92400e" stroke="#151515" stroke-width="3"/>
      ${patita(360, 232, 20, -10)}`,
    delante: `
      <!-- gorro de pico -->
      ${forma('M150,30 C170,-40 214,-110 252,-150 C262,-90 296,-30 312,28 C270,12 192,12 150,30 Z', '#fef9c3', { sombra: 'M134,-150 L214,-150 C190,-90 174,-30 174,34 L134,34 Z', opSombra: .14 })}
      <circle cx="254" cy="-156" r="13" fill="#dc2626" ${L4}/>
      <!-- la nariz de madera, que crece -->
      <path d="M300,168 L414,128" fill="none" stroke="#151515" stroke-width="30" stroke-linecap="round"/><path d="M300,168 L414,128" fill="none" stroke="#d6a15c" stroke-width="21" stroke-linecap="round"/>
      <path d="M330,152 L336,164 M362,140 L368,154 M392,130 L396,142" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
      <path d="M380,138 C388,118 398,112 410,110" fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round"/><path d="M410,110 C398,96 414,90 422,104 C420,112 414,114 410,110 Z" fill="#22c55e" stroke="#151515" stroke-width="3"/>`,
  },
  gladiadora: {
    color: `#b91c1c`,
    arriba: 150,
    detras: `
      ${piernas('#151515', { opSombra: .1 })}
      ${piesPerro(452, 22)}
      <!-- sandalias de tiras -->
      <path d="M136,412 L184,412 M136,430 L184,430 M236,412 L284,412 M236,430 L284,430" stroke="#92400e" stroke-width="7"/>
      <!-- túnica roja y faldellín de tiras de cuero -->
      ${forma(TORSO, '#b91c1c', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      <g fill="#92400e" stroke="#151515" stroke-width="4" stroke-linejoin="round">${[0,1,2,3,4,5,6].map(i => `<path d="M${108+i*30},372 L${134+i*30},372 L${132+i*30},424 L${121+i*30},434 L${110+i*30},424 Z"/>`).join('')}</g>
      <g fill="#fbbf24" stroke="#151515" stroke-width="2">${[0,1,2,3,4,5,6].map(i => `<circle cx="${121+i*30}" cy="408" r="5"/>`).join('')}</g>
      <path d="M96,366 L324,366" stroke="#151515" stroke-width="22"/><path d="M96,366 L324,366" stroke="#78350f" stroke-width="14"/><rect x="194" y="352" width="32" height="28" rx="4" fill="#fbbf24" ${L4}/>
      <path d="M150,246 L270,352 M270,246 L150,352" stroke="#151515" stroke-width="16"/><path d="M150,246 L270,352 M270,246 L150,352" stroke="#78350f" stroke-width="9"/><circle cx="210" cy="299" r="14" fill="#fbbf24" ${L4}/>
      <!-- la espada de madera, en alto -->
      ${miembro([[290, 292], [338, 276], [350, 232]], 40, 32, '#151515', { lado: 1, opSombra: .1 })}
      <path d="M342,214 L338,60 L352,36 L366,60 L362,214 Z" fill="#d6a15c" ${L4}/><path d="M352,60 L352,206" stroke="#92400e" stroke-width="3"/>
      <rect x="322" y="208" width="60" height="14" rx="5" fill="#92400e" ${L4}/>
      ${patita(352, 234, 21, 0)}
      <!-- el escudo -->
      ${miembro([[130, 292], [100, 320], [96, 350]], 40, 32, '#151515', { opSombra: .1 })}
      <circle cx="84" cy="340" r="64" fill="#b91c1c" ${L4}/><circle cx="84" cy="340" r="64" fill="none" stroke="#fbbf24" stroke-width="8"/><circle cx="84" cy="340" r="68" fill="none" stroke="#151515" stroke-width="4"/>
      <circle cx="84" cy="340" r="20" fill="#fbbf24" ${L4}/><path d="M84,290 L84,312 M84,368 L84,390 M34,340 L56,340 M112,340 L134,340" stroke="#fbbf24" stroke-width="7" stroke-linecap="round"/>`,
    delante: `
      <!-- casco con cresta roja -->
      <path d="M150,-40 C170,-130 290,-130 316,-40 L296,-34 C276,-92 190,-92 170,-34 Z" fill="#dc2626" ${L4}/>
      <path d="M176,-56 L170,-84 M202,-76 L200,-104 M232,-82 L232,-110 M262,-76 L266,-104 M288,-58 L296,-84" stroke="#7f1d1d" stroke-width="5" stroke-linecap="round"/>
      ${forma('M132,56 C122,-20 174,-52 230,-52 C286,-52 338,-20 328,56 C298,34 162,34 132,56 Z', '#d6a23a', { sombra: 'M112,-52 L186,-52 C160,-22 154,16 158,60 L112,60 Z', opSombra: .2, luz: 'M298,-26 C314,-8 320,12 318,30', anchoLuz: 7 })}
      ${forma('M118,44 C160,20 300,20 342,44 L344,68 C300,48 160,48 116,68 Z', '#b8860b', { opSombra: .12 })}
      <path d="M230,24 L218,84 L242,84 Z" fill="#d6a23a" ${L4}/>`,
  },
  loba: {
    color: `#9ca3af`,
    arriba: 140,
    detras: `
      <!-- la cola -->
      <path d="M300,400 C350,404 384,372 376,330 C352,340 336,360 318,372 Z" fill="#9ca3af" ${L4}/><path d="M376,330 C366,336 360,342 356,350" stroke="#f8fafc" stroke-width="10" stroke-linecap="round"/>
      ${piernas('#9ca3af', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#9ca3af', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- delantal de cuadros -->
      ${forma('M136,274 L284,274 L312,436 L108,436 Z', '#f8fafc', { sombra: 'M96,274 L154,274 L138,436 L96,436 Z', opSombra: .1, dentro: '<path d="M100,306 L320,306 M100,338 L320,338 M100,370 L320,370 M100,402 L320,402" stroke="#dc2626" stroke-width="8" opacity=".85"/><path d="M160,274 L148,436 M194,274 L190,436 M228,274 L232,436 M262,274 L274,436" stroke="#dc2626" stroke-width="8" opacity=".85"/>' })}
      <path d="M152,248 L162,278 M268,248 L258,278" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M152,248 L162,278 M268,248 L258,278" stroke="#f8fafc" stroke-width="6" stroke-linecap="round"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#9ca3af', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- el cucharón, en alto -->
      ${miembro([[290, 292], [338, 276], [350, 236]], 40, 32, '#9ca3af', { lado: 1, opSombra: .18 })}
      <path d="M352,240 L352,90" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M352,240 L352,90" fill="none" stroke="#c98a4a" stroke-width="12" stroke-linecap="round"/>
      <ellipse cx="352" cy="62" rx="30" ry="38" fill="#c98a4a" ${L4}/><ellipse cx="352" cy="62" rx="17" ry="24" fill="#dc2626"/>
      ${patita(352, 236, 21, 0)}`,
    delante: `
      <!-- capucha de loba, con las orejas tiesas y el hocico blanco -->
      <path d="M152,6 L122,-100 L212,-30 Z" fill="#9ca3af" ${L4}/><path d="M150,-12 L136,-66 L184,-30 Z" fill="#fecdd3"/>
      <path d="M308,6 L338,-100 L248,-30 Z" fill="#9ca3af" ${L4}/><path d="M310,-12 L324,-66 L276,-30 Z" fill="#fecdd3"/>
      ${forma('M130,60 C120,-10 170,-44 230,-44 C290,-44 340,-10 330,60 C300,36 160,36 130,60 Z', '#9ca3af', { sombra: 'M110,-44 L184,-44 C158,-20 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <path d="M230,-10 C204,6 196,28 200,44 L260,44 C264,28 256,6 230,-10 Z" fill="#f8fafc" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="230" cy="30" rx="13" ry="9" fill="#151515"/>
      <g ${L4}><ellipse cx="180" cy="6" rx="13" ry="10" fill="#facc15"/><ellipse cx="280" cy="6" rx="13" ry="10" fill="#facc15"/></g><circle cx="180" cy="6" r="5" fill="#151515"/><circle cx="280" cy="6" r="5" fill="#151515"/>`,
  },
  // ---------- Grecia ----------
  olimpica: {
    color: `#f8fafc`,
    arriba: 70,
    detras: `
      ${piernas('#2563eb', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- camiseta blanca de corredora, con franja azul y el dorsal -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,392 L330,392" stroke="#2563eb" stroke-width="22"/>' })}
      <rect x="160" y="276" width="100" height="78" rx="6" fill="#fef9c3" ${L4}/><path d="M198,300 L212,290 L212,340 M196,340 L228,340" fill="none" stroke="#151515" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="168" cy="284" r="4" fill="#151515"/><circle cx="252" cy="284" r="4" fill="#151515"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      <!-- la rama de olivo, en alto -->
      ${miembro([[290, 292], [338, 276], [350, 236]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <path d="M350,240 C356,190 366,150 384,112" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M350,240 C356,190 366,150 384,112" fill="none" stroke="#6b4f1c" stroke-width="6" stroke-linecap="round"/>
      <g fill="#84a23a" ${L4}><path d="M354,206 C330,196 322,176 328,158 C348,168 358,186 354,206 Z"/><path d="M362,172 C342,156 340,134 350,118 C366,132 372,152 362,172 Z"/><path d="M360,196 C382,196 398,184 402,166 C380,164 364,176 360,196 Z"/><path d="M372,150 C394,150 408,136 410,118 C390,118 376,130 372,150 Z"/><path d="M380,116 C376,98 384,84 396,78 C402,94 396,108 380,116 Z"/></g>
      ${patita(350, 240, 20, -10)}`,
    delante: `
      <!-- cinta en la frente y corona de olivo -->
      <path d="M138,40 C176,18 284,18 322,40" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round"/><path d="M138,40 C176,18 284,18 322,40" fill="none" stroke="#2563eb" stroke-width="13" stroke-linecap="round"/>
      <g fill="#84a23a" ${L4}>
        <path d="M150,26 C128,14 122,-10 132,-28 C152,-16 160,6 150,26 Z"/><path d="M178,8 C160,-10 162,-34 176,-48 C192,-32 194,-10 178,8 Z"/><path d="M212,0 C200,-22 208,-44 224,-54 C234,-34 230,-12 212,0 Z"/>
        <path d="M310,26 C332,14 338,-10 328,-28 C308,-16 300,6 310,26 Z"/><path d="M282,8 C300,-10 298,-34 284,-48 C268,-32 266,-10 282,8 Z"/><path d="M248,0 C260,-22 252,-44 236,-54 C226,-34 230,-12 248,0 Z"/>
      </g>
      <g fill="#3b2f52" ${L4}><ellipse cx="166" cy="16" rx="9" ry="11"/><ellipse cx="296" cy="16" rx="9" ry="11"/></g>`,
  },
  capitana: {
    color: `#1e3a8a`,
    arriba: 110,
    detras: `
      ${piernas('#1e3a8a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- jersey de rayas -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M80,278 L340,278 M80,312 L340,312 M80,346 L340,346 M80,380 L340,380 M80,414 L340,414" stroke="#1e3a8a" stroke-width="15"/>' })}
      <!-- pañuelo rojo al cuello -->
      ${forma('M140,244 C180,262 250,262 290,244 L294,266 C250,284 180,284 136,266 Z', '#dc2626', { opSombra: .15 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f8fafc', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      <!-- el catalejo -->
      ${miembro([[290, 292], [336, 286], [356, 258]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <g transform="rotate(-62 352 256)"><rect x="322" y="242" width="50" height="28" rx="4" fill="#b45309" ${L4}/><rect x="366" y="236" width="40" height="40" rx="4" fill="#d97706" ${L4}/><rect x="400" y="230" width="16" height="52" rx="4" fill="#fbbf24" ${L4}/><rect x="312" y="246" width="14" height="20" rx="3" fill="#fbbf24" ${L4}/></g>
      ${patita(352, 258, 20, -20)}`,
    delante: `
      <!-- gorra de capitán -->
      ${forma('M132,20 C124,-40 170,-70 230,-70 C290,-70 336,-40 328,20 C290,2 170,2 132,20 Z', '#f8fafc', { sombra: 'M112,-70 L186,-70 C162,-44 156,-12 160,26 L112,26 Z', opSombra: .12 })}
      ${forma('M136,22 C176,4 284,4 324,22 L326,50 C284,32 176,32 134,50 Z', '#1e3a8a', { opSombra: .2 })}
      <path d="M150,50 C184,34 276,34 310,50 C300,70 262,78 230,78 C198,78 160,70 150,50 Z" fill="#151515" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>
      <g fill="none" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"><path d="M230,-40 L230,-4"/><path d="M216,-28 L244,-28"/><path d="M210,-16 C212,0 248,0 250,-16"/></g><circle cx="230" cy="-46" r="6" fill="none" stroke="#fbbf24" stroke-width="5"/>`,
  },
  aceitunera: {
    color: `#6b7d2a`,
    arriba: 50,
    detras: `
      ${piernas('#6b7d2a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- vestido verde olivo y delantal blanco -->
      ${forma(TORSO, '#6b7d2a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M140,300 L280,300 L304,436 L116,436 Z', '#f8fafc', { sombra: 'M104,300 L158,300 L144,436 L104,436 Z', opSombra: .1, dentro: '<path d="M116,420 L304,420" stroke="#1f5fa8" stroke-width="7"/>' })}
      <!-- la cesta de aceitunas, abrazada -->
      ${miembro([[130, 292], [110, 330], [150, 356]], 40, 32, '#6b7d2a', { opSombra: .18 })}
      ${miembro([[290, 292], [310, 330], [270, 356]], 40, 32, '#6b7d2a', { lado: 1, opSombra: .18 })}
      <g fill="#3b2f52" ${L4}><ellipse cx="170" cy="318" rx="13" ry="16"/><ellipse cx="250" cy="318" rx="13" ry="16"/><ellipse cx="210" cy="306" rx="13" ry="16"/></g>
      <g fill="#84a23a" ${L4}><ellipse cx="190" cy="322" rx="13" ry="16"/><ellipse cx="232" cy="322" rx="13" ry="16"/></g>
      ${forma('M140,326 L280,326 L266,400 C240,410 180,410 154,400 Z', '#d6a15c', { opSombra: .15, dentro: '<path d="M140,348 L280,348 M146,372 L274,372 M172,326 L178,404 M210,326 L210,408 M248,326 L242,404" stroke="#92400e" stroke-width="5" opacity=".7"/>' })}
      ${patita(150, 362, 20, 60)}
      ${patita(270, 362, 20, -60)}`,
    delante: `
      <!-- pañuelo en la cabeza, atado debajo de la barbilla -->
      ${forma('M124,70 C108,-20 168,-58 230,-58 C292,-58 352,-20 336,70 C304,34 156,34 124,70 Z', '#c2410c', { sombra: 'M104,-58 L184,-58 C156,-26 150,20 154,74 L104,74 Z', opSombra: .18, dentro: '<circle cx="180" cy="-10" r="7" fill="#fde68a"/><circle cx="230" cy="-30" r="7" fill="#fde68a"/><circle cx="282" cy="-10" r="7" fill="#fde68a"/><circle cx="206" cy="14" r="7" fill="#fde68a"/><circle cx="258" cy="14" r="7" fill="#fde68a"/>' })}
      <path d="M210,246 L186,280 L214,272 Z M250,246 L274,280 L246,272 Z" fill="#c2410c" ${L4}/><circle cx="230" cy="250" r="12" fill="#c2410c" ${L4}/>`,
  },
  liebre: {
    color: `#c9a27a`,
    arriba: 190,
    detras: `
      ${piernas('#c9a27a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- mono de liebre, con la barriga clara y el dorsal -->
      ${forma(TORSO, '#c9a27a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      <ellipse cx="210" cy="356" rx="66" ry="72" fill="#f5e9d6"/>
      <rect x="170" y="300" width="80" height="58" rx="6" fill="#f8fafc" ${L4}/><path d="M194,316 C200,308 222,308 224,320 C226,332 198,338 196,346 L226,346" fill="none" stroke="#151515" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- la almohada, debajo de la pata -->
      ${forma('M40,330 C60,318 118,318 138,330 C146,356 146,388 138,412 C118,424 60,424 40,412 C32,388 32,356 40,330 Z', '#f8fafc', { opSombra: .1, dentro: '<path d="M30,352 L150,352 M30,390 L150,390" stroke="#93c5fd" stroke-width="12"/>' })}
      ${miembro([[130, 292], [100, 318], [92, 350]], 40, 32, '#c9a27a', { opSombra: .18 })}
      ${patita(92, 354, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#c9a27a', { lado: 1, opSombra: .18 })}
      ${patita(320, 360, 20, -20)}
      <!-- zzz -->
      <g fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M336,170 L360,170 L336,198 L360,198"/><path d="M366,120 L384,120 L366,142 L384,142"/></g>`,
    delante: `
      <!-- capucha con las orejas largas, una doblada -->
      <path d="M176,-10 C150,-70 150,-150 176,-186 C204,-150 212,-70 208,-14 Z" fill="#c9a27a" ${L4}/><path d="M182,-30 C166,-80 166,-130 178,-160 C194,-130 198,-80 196,-32 Z" fill="#fecdd3"/>
      <path d="M254,-14 C250,-70 262,-120 300,-134 C340,-134 366,-104 372,-74 C344,-96 316,-92 300,-70 C290,-52 288,-30 286,-10 Z" fill="#c9a27a" ${L4}/><path d="M268,-24 C266,-64 278,-100 302,-112 C290,-90 282,-60 280,-26 Z" fill="#fecdd3"/>
      ${forma('M130,60 C120,-10 170,-44 230,-44 C290,-44 340,-10 330,60 C300,36 160,36 130,60 Z', '#c9a27a', { sombra: 'M110,-44 L184,-44 C158,-20 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <path d="M214,22 L230,38 L246,22 Z" fill="#f9a8d4" stroke="#151515" stroke-width="4" stroke-linejoin="round"/><path d="M222,40 L222,56 L238,56 L238,40" fill="#f8fafc" stroke="#151515" stroke-width="4" stroke-linejoin="round"/><path d="M230,40 L230,56" stroke="#151515" stroke-width="3"/>`,
  },
  buzo: {
    color: `#d97706`,
    arriba: 120,
    detras: `
      <!-- el casco de latón, por detrás de la cabeza -->
      <circle cx="230" cy="130" r="150" fill="#d97706" ${L4}/><path d="M110,56 C136,10 180,-14 230,-16" fill="none" stroke="#fbbf24" stroke-width="12" stroke-linecap="round" opacity=".8"/>
      <g ${L4}><circle cx="92" cy="140" r="30" fill="#b45309"/><circle cx="368" cy="140" r="30" fill="#b45309"/></g><circle cx="92" cy="140" r="17" fill="#7dd3fc" stroke="#151515" stroke-width="3"/><circle cx="368" cy="140" r="17" fill="#7dd3fc" stroke="#151515" stroke-width="3"/>
      <rect x="212" y="-36" width="36" height="24" rx="5" fill="#b45309" ${L4}/>
      ${piernas('#e7dcc0', { opSombra: .15 })}
      <!-- botas de plomo -->
      <g fill="#64748b" ${L4}><rect x="134" y="430" width="66" height="40" rx="10"/><rect x="220" y="430" width="66" height="40" rx="10"/></g><path d="M134,446 L200,446 M220,446 L286,446" stroke="#151515" stroke-width="4"/>
      <!-- traje de lona -->
      ${forma(TORSO, '#e7dcc0', { sombra: TORSO_SOMBRA, opSombra: .15, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M90,400 L330,400" stroke="#92400e" stroke-width="14"/>' })}
      <rect x="192" y="388" width="36" height="24" rx="4" fill="#fbbf24" ${L4}/>
      <!-- la esponja -->
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#e7dcc0', { opSombra: .15 })}
      <path d="M58,330 C50,310 70,296 84,306 C94,292 118,298 118,316 C134,322 130,346 114,348 C110,364 84,366 78,352 C60,356 50,342 58,330 Z" fill="#fcd34d" ${L4}/><g fill="#b45309"><circle cx="80" cy="322" r="5"/><circle cx="100" cy="316" r="4"/><circle cx="94" cy="338" r="5"/><circle cx="112" cy="332" r="4"/><circle cx="72" cy="340" r="4"/></g>
      ${patita(100, 362, 20, 20)}
      <!-- la rueda con dientes, en alto -->
      ${miembro([[290, 292], [326, 306], [340, 338]], 40, 32, '#e7dcc0', { lado: 1, opSombra: .15 })}
      <g transform="translate(352 372) scale(.82)"><g fill="#5f8f7a" ${L4}>${[0, 30, 60, 90, 120, 150].map(a => `<rect x="-9" y="-52" width="18" height="104" rx="4" transform="rotate(${a})"/>`).join('')}</g><circle r="38" fill="#5f8f7a" ${L4}/><circle r="22" fill="none" stroke="#151515" stroke-width="4"/><circle r="8" fill="#151515"/><path d="M-22,0 L22,0 M0,-22 L0,22" stroke="#151515" stroke-width="4"/></g>
      ${patita(340, 340, 20, -10)}`,
    delante: `
      <!-- el collarín del casco y el aro de la ventana -->
      ${forma('M118,236 C170,262 290,262 342,236 L352,286 C290,312 170,312 108,286 Z', '#d97706', { opSombra: .18, dentro: '<circle cx="140" cy="272" r="7" fill="#fbbf24"/><circle cx="185" cy="284" r="7" fill="#fbbf24"/><circle cx="230" cy="288" r="7" fill="#fbbf24"/><circle cx="275" cy="284" r="7" fill="#fbbf24"/><circle cx="320" cy="272" r="7" fill="#fbbf24"/>' })}
      <circle cx="230" cy="136" r="128" fill="none" stroke="#151515" stroke-width="26"/><circle cx="230" cy="136" r="128" fill="none" stroke="#fbbf24" stroke-width="16"/>
      <g fill="#b45309" stroke="#151515" stroke-width="3"><circle cx="230" cy="8" r="7"/><circle cx="230" cy="264" r="7"/><circle cx="102" cy="136" r="7"/><circle cx="358" cy="136" r="7"/><circle cx="140" cy="46" r="7"/><circle cx="320" cy="46" r="7"/><circle cx="140" cy="226" r="7"/><circle cx="320" cy="226" r="7"/></g>`,
  },
  tortuga: {
    color: `#84a23a`,
    arriba: 60,
    detras: `
      <!-- el caparazón, a la espalda -->
      <ellipse cx="210" cy="346" rx="168" ry="130" fill="#8a6a3a" ${L4}/><ellipse cx="210" cy="346" rx="168" ry="130" fill="none" stroke="#d9b86a" stroke-width="12" opacity=".9"/>
      <g fill="none" stroke="#5a3f1c" stroke-width="6" stroke-linejoin="round"><path d="M58,300 L84,330 L66,376 M362,300 L336,330 L354,376 M84,330 L60,340 M336,330 L360,340 M66,376 L96,420 M354,376 L324,420"/></g>
      ${piernas('#84a23a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- mono verde, con la barriga de placas -->
      ${forma(TORSO, '#84a23a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M150,288 C180,278 240,278 270,288 C290,330 290,390 270,426 C240,436 180,436 150,426 C130,390 130,330 150,288 Z', '#fde68a', { opSombra: .1, dentro: '<path d="M134,332 L286,332 M132,380 L288,380 M210,280 L210,436" stroke="#b45309" stroke-width="5" opacity=".7"/>' })}
      <!-- el silbato, colgado -->
      <path d="M160,250 C176,290 200,304 214,306 M262,250 C256,280 240,300 226,306" fill="none" stroke="#dc2626" stroke-width="7" stroke-linecap="round"/>
      <g transform="rotate(-10 220 318)"><rect x="196" y="306" width="40" height="22" rx="6" fill="#fbbf24" ${L4}/><circle cx="238" cy="322" r="16" fill="#fbbf24" ${L4}/><circle cx="238" cy="322" r="5" fill="#151515"/></g>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#84a23a', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- el cronómetro, que no mira -->
      ${miembro([[290, 292], [336, 300], [350, 330]], 40, 32, '#84a23a', { lado: 1, opSombra: .18 })}
      <rect x="342" y="330" width="16" height="16" rx="3" fill="#94a3b8" ${L4}/><circle cx="350" cy="378" r="36" fill="#e2e8f0" ${L4}/><circle cx="350" cy="378" r="26" fill="#f8fafc" stroke="#151515" stroke-width="3"/><path d="M350,378 L350,358 M350,378 L364,386" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>
      ${patita(350, 336, 20, -10)}`,
    delante: `
      <!-- capucha verde de tortuga, con sus ojos medio cerrados -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#84a23a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <g ${L4}><circle cx="180" cy="-8" r="20" fill="#f8fafc"/><circle cx="280" cy="-8" r="20" fill="#f8fafc"/></g><circle cx="182" cy="0" r="8" fill="#151515"/><circle cx="282" cy="0" r="8" fill="#151515"/>
      <path d="M158,-8 A22,22 0 0 1 202,-8 Z M258,-8 A22,22 0 0 1 302,-8 Z" fill="#6b8a2a" stroke="#151515" stroke-width="4" stroke-linejoin="round"/>
      <path d="M206,28 C222,38 238,38 254,28" fill="none" stroke="#151515" stroke-width="5" stroke-linecap="round"/>`,
  },
  // ---------- Marruecos ----------
  azulejera: {
    color: `#a8432a`,
    arriba: 50,
    detras: `
      ${piernas('#a8432a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa clara y mandil de cuero -->
      ${forma(TORSO, '#f5e6c8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M150,276 L270,276 L296,436 L124,436 Z', '#92400e', { sombra: 'M112,276 L166,276 L150,436 L112,436 Z', opSombra: .18, dentro: '<path d="M176,340 L244,340 L240,384 L180,384 Z" fill="none" stroke="#451a03" stroke-width="5" opacity=".6"/>' })}
      <path d="M150,276 C160,250 180,244 190,244 M270,276 C260,250 240,244 230,244" fill="none" stroke="#92400e" stroke-width="12" stroke-linecap="round"/>
      <!-- la estrella de ocho puntas, recién hecha -->
      ${miembro([[130, 292], [98, 322], [104, 352]], 40, 32, '#f5e6c8', { opSombra: .12 })}
      <g transform="translate(74,392)" ${L4}><rect x="-34" y="-34" width="68" height="68" fill="#1f5f9e"/><rect x="-34" y="-34" width="68" height="68" fill="#1f7a5a" transform="rotate(45)"/><rect x="-17" y="-17" width="34" height="34" fill="#fffaf0" transform="rotate(45)"/><circle r="8" fill="#c4841d"/></g>
      ${patita(112, 350, 20, 30)}
      <!-- el martillo de cortar -->
      ${miembro([[290, 292], [336, 290], [352, 262]], 40, 32, '#f5e6c8', { lado: 1, opSombra: .12 })}
      <g transform="translate(14,26) rotate(24 352 262)"><rect x="344" y="176" width="16" height="96" rx="5" fill="#b45309" ${L4}/><path d="M316,160 L388,160 L400,178 L388,196 L316,196 L304,178 Z" fill="#94a3b8" ${L4}/><path d="M322,170 L382,170" stroke="#f8fafc" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>
      ${patita(352, 262, 20, -20)}`,
    delante: `
      <!-- gorro de lana -->
      ${forma('M136,44 C122,-24 172,-52 230,-52 C288,-52 338,-24 324,44 C296,22 164,22 136,44 Z', '#a8432a', { sombra: 'M114,-52 L186,-52 C160,-26 156,10 160,48 L114,48 Z', opSombra: .18, dentro: '<path d="M128,20 C170,0 290,0 332,20" fill="none" stroke="#fde68a" stroke-width="9"/><path d="M134,-8 C176,-28 284,-28 326,-8" fill="none" stroke="#1f7a5a" stroke-width="9"/>' })}`,
  },
  tintorera: {
    color: `#f5e6c8`,
    arriba: 40,
    detras: `
      <!-- una pata de cada color -->
      ${miembro([[176, 398], [176, 440]], 38, 32, '#1f5f9e', { opSombra: .2 })}
      ${miembro([[244, 398], [244, 440]], 38, 32, '#eab308', { opSombra: .15 })}
      ${patita(166, 452, 22, 0, '#1f5f9e')}
      ${patita(254, 452, 22, 0, '#eab308')}
      <path d="M150,470 C160,480 176,480 186,472 M240,472 C250,482 268,480 276,470" fill="none" stroke="#151515" stroke-width="0"/>
      <!-- túnica clara y delantal largo -->
      ${forma(TORSO, '#f5e6c8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M146,286 L274,286 L300,436 L120,436 Z', '#b45309', { sombra: 'M108,286 L162,286 L146,436 L108,436 Z', opSombra: .18, dentro: '<circle cx="176" cy="340" r="14" fill="#1f5f9e"/><circle cx="236" cy="372" r="18" fill="#dc2626"/><circle cx="204" cy="408" r="12" fill="#eab308"/><circle cx="256" cy="320" r="10" fill="#16a34a"/>' })}
      ${miembro([[130, 292], [92, 318], [78, 354]], 40, 32, '#dc2626', { opSombra: .18 })}
      ${patita(76, 362, 21, 10, '#dc2626')}
      <path d="M66,386 C62,398 70,404 74,396 Z M88,388 C86,402 96,404 96,394 Z" fill="#dc2626" ${L4}/>
      ${miembro([[290, 292], [328, 318], [342, 354]], 40, 32, '#16a34a', { lado: 1, opSombra: .18 })}
      ${patita(344, 362, 21, -10, '#16a34a')}
      <path d="M334,388 C330,400 338,406 342,398 Z M354,388 C352,402 362,404 362,394 Z" fill="#16a34a" ${L4}/>`,
    delante: `
      <!-- pañuelo en la frente, y alguna salpicadura -->
      ${forma('M130,52 C150,20 310,20 330,52 L328,74 C300,48 160,48 132,74 Z', '#1f7a5a', { opSombra: .18 })}
      <path d="M326,58 L356,44 L348,76 Z" fill="#1f7a5a" ${L4}/>
      <circle cx="170" cy="6" r="9" fill="#1f5f9e" ${L4}/><circle cx="286" cy="-4" r="7" fill="#eab308" ${L4}/><circle cx="232" cy="-22" r="6" fill="#dc2626" ${L4}/>`,
  },
  hierbabuena: {
    color: `#1f7a5a`,
    arriba: 120,
    detras: `
      ${piernas('#f8fafc', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- camisa blanca y chaleco verde con ribete dorado -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M118,262 C140,246 180,242 196,246 L182,412 L126,412 C102,380 96,330 118,262 Z', '#1f7a5a', { opSombra: .18, dentro: '<path d="M194,250 L180,410" stroke="#fbbf24" stroke-width="7"/>' })}
      ${forma('M302,262 C280,246 240,242 224,246 L238,412 L294,412 C318,380 324,330 302,262 Z', '#1f7a5a', { opSombra: .18, dentro: '<path d="M226,250 L240,410" stroke="#fbbf24" stroke-width="7"/>' })}
      <!-- la tetera, en alto -->
      ${miembro([[130, 292], [88, 290], [70, 262]], 40, 32, '#f8fafc', { opSombra: .12 })}
      <g transform="translate(-296,74) rotate(24 356 200)"><g transform="translate(724,0) scale(-1,1)"><path d="M322,206 C300,196 296,176 304,166 L318,172 C316,182 322,190 332,194 Z" fill="#cbd5e1" ${L4}/><path d="M326,170 C326,150 346,140 362,140 C378,140 398,150 398,170 L404,222 C404,236 320,236 320,222 Z" fill="#e2e8f0" ${L4}/><path d="M340,142 C340,126 384,126 384,142 Z" fill="#cbd5e1" ${L4}/><circle cx="362" cy="122" r="8" fill="#fbbf24" ${L4}/><path d="M400,170 C424,170 424,212 402,212" fill="none" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M400,170 C424,170 424,212 402,212" fill="none" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round"/><path d="M338,164 C338,186 340,204 344,216" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/></g></g>
      ${patita(66, 268, 20, 20)}
      <!-- el té, que todavía va por el aire -->
      <path d="M118,268 C170,250 300,262 346,330" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M118,268 C170,250 300,262 346,330" fill="none" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>
      <!-- la bandeja con el vaso -->
      ${miembro([[290, 292], [322, 330], [316, 362]], 40, 32, '#f8fafc', { lado: 1, opSombra: .12 })}
      <ellipse cx="334" cy="390" rx="66" ry="14" fill="#cbd5e1" ${L4}/><ellipse cx="334" cy="387" rx="52" ry="8" fill="#f1f5f9"/>
      <path d="M326,340 L368,340 L362,386 L332,386 Z" fill="#bfe3d0" fill-opacity=".85" ${L4}/><path d="M330,352 L364,352" stroke="#c4841d" stroke-width="5"/>
      ${patita(300, 378, 20, -40)}`,
    delante: `
      <!-- gorro rojo con borla -->
      ${forma('M158,30 L176,-84 C200,-96 260,-96 284,-84 L302,30 C270,14 190,14 158,30 Z', '#b91c1c', { sombra: 'M140,-100 L204,-100 C190,-60 186,-10 190,34 L140,34 Z', opSombra: .2 })}
      <path d="M230,-90 C262,-96 296,-70 300,-30" fill="none" stroke="#151515" stroke-width="5" stroke-linecap="round"/><path d="M292,-32 L310,-32 L306,10 L296,10 Z" fill="#151515" ${L4}/>`,
  },
  cuentista: {
    color: `#8a5a3a`,
    arriba: 110,
    detras: `
      ${piernas('#8a5a3a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- capa de lana a rayas -->
      ${forma('M110,258 C150,236 270,236 310,258 C338,330 334,400 316,440 L104,440 C86,400 82,330 110,258 Z', '#8a5a3a', { sombra: 'M70,250 L156,250 C138,320 142,380 180,446 L70,446 Z', opSombra: .2, dentro: '<path d="M150,240 L138,440 M190,238 L186,440 M230,238 L234,440 M270,240 L282,440" stroke="#f5e6c8" stroke-width="7" opacity=".85"/>' })}
      <!-- el farol -->
      ${miembro([[130, 292], [94, 316], [86, 346]], 40, 32, '#8a5a3a', { opSombra: .2 })}
      <path d="M86,356 L86,376" stroke="#151515" stroke-width="5"/><path d="M64,376 L108,376 L116,392 L56,392 Z" fill="#c4841d" ${L4}/><path d="M60,392 L112,392 L104,446 L68,446 Z" fill="#fde68a" ${L4}/><path d="M86,392 L86,446 M62,418 L110,418" stroke="#c4841d" stroke-width="5"/><ellipse cx="86" cy="420" rx="10" ry="16" fill="#f97316" opacity=".9"/><path d="M62,446 L110,446 L104,458 L68,458 Z" fill="#c4841d" ${L4}/>
      ${patita(86, 352, 20, 10)}
      <!-- el bastón de señalar -->
      <path d="M352,200 L340,462" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M352,200 L340,462" stroke="#b45309" stroke-width="10" stroke-linecap="round"/>
      ${miembro([[290, 292], [330, 300], [346, 326]], 40, 32, '#8a5a3a', { lado: 1, opSombra: .2 })}
      ${patita(346, 330, 20, -10)}`,
    delante: `
      <!-- la capucha, de pico -->
      ${forma('M124,66 C108,-10 170,-48 214,-56 C226,-74 244,-92 262,-104 C258,-84 258,-70 262,-54 C312,-40 350,-4 336,66 C304,36 156,36 124,66 Z', '#8a5a3a', { sombra: 'M100,-110 L186,-110 C158,-40 152,20 156,70 L100,70 Z', opSombra: .2, dentro: '<path d="M152,-30 L140,60 M196,-50 L190,40 M244,-60 L246,38 M290,-40 L300,48" stroke="#f5e6c8" stroke-width="7" opacity=".85"/>' })}`,
  },
  viajera: {
    color: `#d6a15c`,
    arriba: 100,
    detras: `
      ${piernas('#7c5a3a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- túnica de viaje, con su faja -->
      ${forma(TORSO, '#d6a15c', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10 })}
      <path d="M100,372 L320,372" stroke="#151515" stroke-width="30"/><path d="M104,372 L316,372" stroke="#b91c1c" stroke-width="20"/>
      <!-- las alforjas, cruzadas -->
      <path d="M150,248 L270,396" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M150,248 L270,396" stroke="#92400e" stroke-width="11" stroke-linecap="round"/>
      ${forma('M236,372 L306,372 L312,440 L230,440 Z', '#92400e', { opSombra: .18, dentro: '<path d="M236,392 L306,392" stroke="#451a03" stroke-width="5" opacity=".6"/><circle cx="270" cy="404" r="7" fill="#fbbf24"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#d6a15c', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      <!-- el mapa enrollado -->
      ${miembro([[290, 292], [334, 300], [346, 330]], 40, 32, '#d6a15c', { lado: 1, opSombra: .16 })}
      <g transform="rotate(-24 348 330)"><rect x="330" y="250" width="36" height="150" rx="14" fill="#fef3c7" ${L4}/><path d="M330,300 L366,300 M330,350 L366,350" stroke="#b91c1c" stroke-width="7"/><ellipse cx="348" cy="254" rx="18" ry="7" fill="#e7d3a0" stroke="#151515" stroke-width="3"/></g>
      ${patita(346, 334, 20, -10)}`,
    delante: `
      <!-- sombrero de paja de ala ancha, con sus borlas -->
      <ellipse cx="230" cy="26" rx="158" ry="34" fill="#eab676" ${L4}/><ellipse cx="230" cy="20" rx="150" ry="26" fill="#f4cf8e"/>
      ${forma('M158,22 C162,-60 196,-88 230,-88 C264,-88 298,-60 302,22 C270,36 190,36 158,22 Z', '#f4cf8e', { sombra: 'M140,-90 L196,-90 C180,-50 176,-10 180,34 L140,34 Z', opSombra: .14, dentro: '<path d="M158,2 C190,16 270,16 302,2" fill="none" stroke="#1f5f9e" stroke-width="10"/>' })}
      <g ${L4}><circle cx="110" cy="40" r="11" fill="#b91c1c"/><circle cx="170" cy="52" r="11" fill="#1f7a5a"/><circle cx="290" cy="52" r="11" fill="#b91c1c"/><circle cx="350" cy="40" r="11" fill="#1f7a5a"/></g>`,
  },
  ciguena: {
    color: `#f8fafc`,
    arriba: 70,
    detras: `
      <!-- las alas, blancas con las plumas de la punta negras -->
      <path d="M124,270 C70,280 30,320 22,392 L52,372 L50,414 L82,384 L88,422 L116,384 Z" fill="#26262e" ${L4}/>
      <path d="M296,270 C350,280 390,320 398,392 L368,372 L370,414 L338,384 L332,422 L304,384 Z" fill="#26262e" ${L4}/>
      <path d="M130,262 C92,270 62,296 50,336 C80,340 110,330 132,310 Z" fill="#f8fafc" ${L4}/>
      <path d="M290,262 C328,270 358,296 370,336 C340,340 310,330 288,310 Z" fill="#f8fafc" ${L4}/>
      <!-- sobre una pata: la otra, recogida -->
      ${miembro([[176, 398], [176, 446]], 26, 22, '#dc2626', { opSombra: .15 })}
      ${miembro([[244, 398], [286, 412], [252, 430]], 26, 22, '#dc2626', { opSombra: .15 })}
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .1, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M170,300 q12,10 24,0 M226,300 q12,10 24,0 M198,336 q12,10 24,0 M170,372 q12,10 24,0 M226,372 q12,10 24,0" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' })}
      <!-- el nido -->
      ${forma('M70,446 C110,430 310,430 350,446 C344,476 300,486 210,486 C120,486 76,476 70,446 Z', '#92400e', { opSombra: .18, dentro: '<path d="M84,452 L150,470 M120,444 L200,476 M180,442 L260,474 M240,444 L320,466 M300,446 L340,458 M100,468 L170,450 M210,480 L290,452" stroke="#451a03" stroke-width="5" stroke-linecap="round" opacity=".7"/>' })}
      <path d="M62,444 L92,456 M358,444 L328,456 M130,436 L118,420 M290,436 L304,420" stroke="#92400e" stroke-width="7" stroke-linecap="round"/>`,
    delante: `
      <!-- capucha blanca con el pico de quita y pon -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f8fafc', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .1 })}
      <path d="M196,6 L264,6 L238,-8 L400,-30 L262,-34 C240,-44 208,-36 196,6 Z" fill="#dc2626" ${L4}/><path d="M250,-16 L380,-28" stroke="#7f1d1d" stroke-width="4" stroke-linecap="round"/>
      <g ${L4}><circle cx="176" cy="-6" r="13" fill="#f8fafc"/><circle cx="286" cy="6" r="0" fill="#f8fafc"/></g><circle cx="178" cy="-4" r="6" fill="#151515"/>
      <path d="M134,58 C170,40 290,40 326,58" fill="none" stroke="#151515" stroke-width="0"/>`,
  },
  // ---------- Senegal ----------
  semillera: {
    color: `#d99a1c`,
    arriba: 120,
    detras: `
      ${piernas('#9a2f5c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- túnica de color mango -->
      ${forma(TORSO, '#d99a1c', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,400 L324,400" stroke="#9a2f5c" stroke-width="14"/>' })}
      <!-- el collar de semillas -->
      ${cuentas([[150, 250], [176, 300], [210, 314], [244, 300], [270, 250]], 9, 11, '#7a8a5a')}
      <!-- el tablero, debajo del brazo -->
      <g transform="translate(108,356) rotate(-70)"><rect x="-84" y="-30" width="168" height="60" rx="26" fill="#b45309" ${L4}/><circle cx="-60" cy="-12" r="9" fill="#451a03"/><circle cx="-36" cy="-12" r="9" fill="#451a03"/><circle cx="-12" cy="-12" r="9" fill="#451a03"/><circle cx="12" cy="-12" r="9" fill="#451a03"/><circle cx="36" cy="-12" r="9" fill="#451a03"/><circle cx="60" cy="-12" r="9" fill="#451a03"/><circle cx="-60" cy="12" r="9" fill="#451a03"/><circle cx="-36" cy="12" r="9" fill="#451a03"/><circle cx="-12" cy="12" r="9" fill="#451a03"/><circle cx="12" cy="12" r="9" fill="#451a03"/><circle cx="36" cy="12" r="9" fill="#451a03"/><circle cx="60" cy="12" r="9" fill="#451a03"/></g>
      ${miembro([[130, 292], [100, 326], [120, 362]], 40, 32, '#d99a1c', { opSombra: .16 })}
      ${patita(124, 366, 20, 40)}
      <!-- una semilla, que no se ha comido -->
      ${miembro([[290, 292], [336, 290], [352, 262]], 40, 32, '#d99a1c', { lado: 1, opSombra: .16 })}
      <circle cx="356" cy="226" r="15" fill="#7a8a5a" ${L4}/><path d="M348,220 q6,-6 12,0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      ${patita(352, 258, 20, -20)}`,
    delante: `
      <!-- pañuelo alto, anudado -->
      ${forma('M134,44 C112,-40 160,-88 230,-88 C300,-88 348,-40 326,44 C296,22 164,22 134,44 Z', '#9a2f5c', { sombra: 'M110,-90 L186,-90 C158,-50 154,0 158,48 L110,48 Z', opSombra: .2, dentro: '<circle cx="176" cy="-30" r="9" fill="#f0c050"/><circle cx="230" cy="-56" r="9" fill="#f0c050"/><circle cx="284" cy="-30" r="9" fill="#f0c050"/><circle cx="204" cy="-4" r="9" fill="#f0c050"/><circle cx="258" cy="-4" r="9" fill="#f0c050"/>' })}
      <path d="M300,-70 C330,-100 360,-90 356,-60 C340,-50 318,-50 300,-70 Z" fill="#9a2f5c" ${L4}/>`,
  },
  piraguera: {
    color: `#eab308`,
    arriba: 90,
    detras: `
      ${piernas('#1f5f8a', { opSombra: .2 })}
      <!-- chubasquero amarillo -->
      ${forma(TORSO, '#eab308', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 L210,420" stroke="#151515" stroke-width="4"/><circle cx="222" cy="300" r="6" fill="#151515"/><circle cx="222" cy="344" r="6" fill="#151515"/><circle cx="222" cy="388" r="6" fill="#151515"/>' })}
      <!-- la piragua pintada -->
      ${forma('M40,418 C120,444 300,444 380,418 L402,392 L392,440 C320,480 100,480 28,440 L18,392 Z', '#dc2626', { opSombra: .18, dentro: '<path d="M30,432 C110,462 310,462 390,432" fill="none" stroke="#fde047" stroke-width="12"/><path d="M40,452 C120,478 300,478 380,452" fill="none" stroke="#1f5f8a" stroke-width="10"/>' })}
      <circle cx="80" cy="436" r="10" fill="#f8fafc" ${L4}/><circle cx="80" cy="436" r="4" fill="#151515"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#eab308', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      <!-- el remo -->
      <path d="M352,150 L344,400" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M352,150 L344,400" stroke="#b45309" stroke-width="10" stroke-linecap="round"/>
      <path d="M330,150 C330,110 340,90 354,90 C368,90 378,110 376,150 Z" fill="#d97706" ${L4}/>
      ${miembro([[290, 292], [330, 300], [346, 326]], 40, 32, '#eab308', { lado: 1, opSombra: .16 })}
      ${patita(346, 330, 20, -10)}`,
    delante: `
      <!-- gorro de lana a rayas -->
      ${forma('M136,44 C122,-24 172,-52 230,-52 C288,-52 338,-24 324,44 C296,22 164,22 136,44 Z', '#1f7a3a', { sombra: 'M114,-52 L186,-52 C160,-26 156,10 160,48 L114,48 Z', opSombra: .18, dentro: '<path d="M128,20 C170,0 290,0 332,20" fill="none" stroke="#fde047" stroke-width="11"/><path d="M134,-8 C176,-28 284,-28 326,-8" fill="none" stroke="#dc2626" stroke-width="11"/>' })}
      <circle cx="230" cy="-58" r="16" fill="#fde047" ${L4}/>`,
  },
  tambor: {
    color: `#1f5f8a`,
    arriba: 80,
    detras: `
      ${piernas('#1f5f8a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- túnica azul con cenefa -->
      ${forma(TORSO, '#1f5f8a', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M176,244 L210,300 L244,244" fill="none" stroke="#f0c050" stroke-width="8"/>' })}
      <!-- el tambor, entre las patas -->
      ${forma('M150,332 L270,332 L250,410 L256,470 L164,470 L170,410 Z', '#b45309', { sombra: 'M140,332 L180,332 L176,470 L140,470 Z', opSombra: .18, dentro: '<path d="M160,352 L176,410 L196,352 L210,410 L224,352 L244,410 L260,352" fill="none" stroke="#fde68a" stroke-width="5"/>' })}
      <ellipse cx="210" cy="332" rx="62" ry="16" fill="#fef3c7" ${L4}/>
      <g fill="#451a03"><circle cx="150" cy="340" r="6"/><circle cx="270" cy="340" r="6"/><circle cx="180" cy="348" r="6"/><circle cx="240" cy="348" r="6"/><circle cx="210" cy="350" r="6"/></g>
      <!-- una pata en el parche -->
      ${miembro([[130, 292], [120, 316], [160, 322]], 40, 32, '#1f5f8a', { opSombra: .2 })}
      ${patita(172, 324, 20, 70)}
      <!-- la baqueta, en alto -->
      ${miembro([[290, 292], [336, 286], [356, 258]], 40, 32, '#1f5f8a', { lado: 1, opSombra: .2 })}
      <g transform="rotate(30 356 250)"><rect x="350" y="150" width="12" height="110" rx="5" fill="#fde68a" ${L4}/></g>
      ${patita(356, 256, 20, -20)}
      <path d="M300,300 q10,-10 0,-20 M318,306 q14,-14 0,-30" fill="none" stroke="#f0c050" stroke-width="5" stroke-linecap="round"/>`,
    delante: `
      <!-- gorro bordado -->
      ${forma('M150,30 L156,-40 C190,-58 270,-58 304,-40 L310,30 C270,12 190,12 150,30 Z', '#f8fafc', { sombra: 'M134,-60 L200,-60 C186,-30 184,0 186,34 L134,34 Z', opSombra: .12, dentro: '<path d="M152,6 C190,-10 270,-10 308,6" fill="none" stroke="#f0c050" stroke-width="9"/><path d="M156,-22 l14,12 l14,-12 l14,12 l14,-12 l14,12 l14,-12 l14,12 l14,-12 l14,12 l14,-12" fill="none" stroke="#1f5f8a" stroke-width="5"/>' })}`,
  },
  hiena: {
    color: `#c8a060`,
    arriba: 70,
    detras: `
      ${piernas('#c8a060', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de hiena, con manchas -->
      ${forma(TORSO, '#c8a060', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<g fill="#5a4024"><ellipse cx="150" cy="330" rx="14" ry="10"/><ellipse cx="270" cy="320" rx="13" ry="10"/><ellipse cx="180" cy="386" rx="13" ry="9"/><ellipse cx="250" cy="380" rx="14" ry="10"/><ellipse cx="290" cy="370" rx="10" ry="8"/><ellipse cx="128" cy="376" rx="10" ry="8"/></g>' })}
      <!-- la servilleta al cuello -->
      ${forma('M150,246 C180,264 240,264 270,246 L262,340 C240,352 180,352 158,340 Z', '#f8fafc', { opSombra: .1, dentro: '<path d="M160,330 C184,340 236,340 260,330" fill="none" stroke="#dc2626" stroke-width="6"/>' })}
      <!-- cuchara y tenedor, por si acaso -->
      ${miembro([[130, 292], [92, 300], [78, 270]], 40, 32, '#c8a060', { opSombra: .18 })}
      <path d="M76,266 L70,180" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M76,266 L70,180" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/><ellipse cx="68" cy="160" rx="16" ry="24" fill="#e2e8f0" ${L4}/>
      ${patita(78, 268, 20, 20)}
      ${miembro([[290, 292], [336, 300], [350, 270]], 40, 32, '#c8a060', { lado: 1, opSombra: .18 })}
      <path d="M352,266 L358,180" stroke="#151515" stroke-width="14" stroke-linecap="round"/><path d="M352,266 L358,180" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/><path d="M342,180 L342,146 M358,180 L358,142 M374,180 L374,146 M342,180 L374,180" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M342,180 L342,146 M358,180 L358,142 M374,180 L374,146 M342,180 L374,180" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/>
      ${patita(350, 268, 20, -20)}`,
    delante: `
      <!-- capucha de hiena, con orejas redondas -->
      <g ${L4}><circle cx="150" cy="-34" r="34" fill="#c8a060"/><circle cx="310" cy="-34" r="34" fill="#c8a060"/></g><circle cx="150" cy="-32" r="18" fill="#5a4024"/><circle cx="310" cy="-32" r="18" fill="#5a4024"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8a060', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<g fill="#5a4024"><ellipse cx="180" cy="-6" rx="13" ry="9"/><ellipse cx="282" cy="-10" rx="12" ry="9"/><ellipse cx="232" cy="-30" rx="11" ry="8"/><ellipse cx="220" cy="14" rx="10" ry="7"/></g>' })}`,
  },
  griot: {
    color: `#f8fafc`,
    arriba: 60,
    detras: `
      ${piesPerro(456, 22)}
      <!-- túnica larga y ancha -->
      ${forma('M104,258 C150,236 270,236 316,258 C356,330 360,400 340,446 L80,446 C60,400 64,330 104,258 Z', '#f8fafc', { sombra: 'M50,250 L150,250 C132,320 136,380 176,452 L50,452 Z', opSombra: .1, dentro: '<path d="M178,242 L210,300 L242,242" fill="none" stroke="#1f5f8a" stroke-width="9"/><path d="M76,430 L344,430" stroke="#1f5f8a" stroke-width="10"/><path d="M210,300 L210,430" stroke="#1f5f8a" stroke-width="4" opacity=".5"/>' })}
      <!-- la kora: el mástil, la calabaza y las cuerdas -->
      <path d="M214,360 L262,150" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M214,360 L262,150" stroke="#92400e" stroke-width="12" stroke-linecap="round"/>
      <circle cx="210" cy="372" r="64" fill="#d6a15c" ${L4}/><circle cx="210" cy="372" r="46" fill="#fef3c7" stroke="#151515" stroke-width="3"/>
      <g stroke="#151515" stroke-width="2.500"><path d="M190,400 L250,190 M202,404 L254,180 M214,406 L258,170 M226,404 L262,160"/></g>
      <path d="M176,372 L244,372" stroke="#92400e" stroke-width="8" stroke-linecap="round"/>
      ${miembro([[130, 292], [110, 336], [150, 356]], 44, 34, '#f8fafc', { opSombra: .1 })}
      ${patita(160, 356, 20, 60)}
      ${miembro([[290, 292], [310, 336], [270, 356]], 44, 34, '#f8fafc', { lado: 1, opSombra: .1 })}
      ${patita(260, 356, 20, -60)}`,
    delante: `
      <!-- gorro -->
      ${forma('M150,30 L156,-44 C190,-62 270,-62 304,-44 L310,30 C270,12 190,12 150,30 Z', '#1f5f8a', { sombra: 'M134,-64 L200,-64 C186,-30 184,0 186,34 L134,34 Z', opSombra: .2, dentro: '<path d="M152,6 C190,-10 270,-10 308,6" fill="none" stroke="#f0c050" stroke-width="9"/><path d="M156,-24 C190,-40 270,-40 304,-24" fill="none" stroke="#f0c050" stroke-width="5"/>' })}`,
  },
  mona: {
    color: `#c8693a`,
    arriba: 70,
    detras: `
      <!-- la cola, larga -->
      <path d="M290,420 C380,440 420,380 400,320 C390,290 360,290 356,316" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/><path d="M290,420 C380,440 420,380 400,320 C390,290 360,290 356,316" fill="none" stroke="#c8693a" stroke-width="24" stroke-linecap="round"/>
      ${piernas('#f6ead2', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- mono rojizo con la barriga clara -->
      ${forma(TORSO, '#c8693a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M156,288 C184,278 236,278 264,288 C282,330 282,390 264,422 C236,432 184,432 156,422 C138,390 138,330 156,288 Z', '#f6ead2', { opSombra: .1 })}
      <!-- el puñado de semillas -->
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f6ead2', { opSombra: .12 })}
      <g fill="#7a8a5a" ${L4}><circle cx="78" cy="384" r="13"/><circle cx="104" cy="394" r="13"/><circle cx="126" cy="380" r="13"/><circle cx="96" cy="372" r="13"/></g>
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [336, 290], [352, 262]], 40, 32, '#f6ead2', { lado: 1, opSombra: .12 })}
      <circle cx="356" cy="228" r="13" fill="#7a8a5a" ${L4}/>
      ${patita(352, 258, 20, -20)}`,
    delante: `
      <!-- capucha rojiza con orejas -->
      <g ${L4}><circle cx="134" cy="10" r="30" fill="#d8a890"/><circle cx="326" cy="10" r="30" fill="#d8a890"/></g>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8693a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M170,34 C200,10 260,10 290,34" fill="none" stroke="#151515" stroke-width="5" stroke-linecap="round" opacity=".5"/>' })}`,
  },
  // ---------- Estados Unidos ----------
  pinball: {
    color: `#b8432a`,
    arriba: 70,
    detras: `
      ${piernas('#3a6a8a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa crema y chaleco vaquero -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M104,262 C130,248 160,246 176,250 L170,430 C140,436 110,430 92,420 C84,370 86,310 104,262 Z', '#3a6a8a', { opSombra: .18, dentro: '<path d="M120,330 h34 v26 h-34 z" fill="none" stroke="#f0c050" stroke-width="4"/>' })}
      ${forma('M316,262 C290,248 260,246 244,250 L250,430 C280,436 310,430 328,420 C336,370 334,310 316,262 Z', '#3a6a8a', { opSombra: .18, dentro: '<path d="M266,330 h34 v26 h-34 z" fill="none" stroke="#f0c050" stroke-width="4"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      <!-- la bola de acero -->
      ${miembro([[290, 292], [336, 290], [352, 262]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      <circle cx="358" cy="214" r="30" fill="#c8ccd0" ${L4}/><path d="M340,202 q10,-14 26,-10" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M372,232 q-8,8 -20,6" fill="none" stroke="#151515" stroke-width="4" stroke-linecap="round" opacity=".25"/>
      ${patita(352, 256, 20, -20)}`,
    delante: `
      <!-- gorra de camionera, con las gafas encima -->
      ${forma('M140,40 C128,-30 176,-58 230,-58 C284,-58 332,-30 320,40 C292,20 168,20 140,40 Z', '#b8432a', { sombra: 'M116,-60 L186,-60 C160,-30 158,6 162,44 L116,44 Z', opSombra: .18, dentro: '<path d="M178,30 C176,-20 196,-50 230,-50 C264,-50 284,-20 282,30 C262,20 198,20 178,30 Z" fill="#f6ecd8"/>' })}
      ${forma('M300,20 C340,10 380,20 392,40 C360,52 320,48 296,40 Z', '#8a2e1c', { opSombra: .2 })}
      <g ${L4}><rect x="176" y="-30" width="46" height="26" rx="10" fill="#24201e"/><rect x="238" y="-30" width="46" height="26" rx="10" fill="#24201e"/></g><path d="M222,-18 h16" stroke="#151515" stroke-width="5"/><path d="M186,-22 l12,10 M248,-22 l12,10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`,
  },
  guardabosques: {
    color: `#6a7a4a`,
    arriba: 70,
    detras: `
      ${piernas('#4a5a3a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa de guardabosques -->
      ${forma(TORSO, '#8a9a6a', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 L210,430" stroke="#151515" stroke-width="3" opacity=".5"/><path d="M96,404 L324,404" stroke="#5a4030" stroke-width="14"/><rect x="198" y="394" width="24" height="20" rx="3" fill="#f0c050" stroke="#151515" stroke-width="3"/><path d="M252,300 l10,-6 l10,6 v14 l-10,8 l-10,-8 z" fill="#f0c050" stroke="#151515" stroke-width="3"/>' })}
      <!-- los prismáticos, colgados -->
      <path d="M160,250 C170,300 190,318 196,326 M260,250 C250,300 230,318 224,326" fill="none" stroke="#151515" stroke-width="5"/>
      <g ${L4}><rect x="172" y="318" width="34" height="46" rx="10" fill="#24201e"/><rect x="214" y="318" width="34" height="46" rx="10" fill="#24201e"/></g><circle cx="189" cy="354" r="9" fill="#7ac0d8"/><circle cx="231" cy="354" r="9" fill="#7ac0d8"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#8a9a6a', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      <!-- el cartel -->
      <path d="M366,200 L366,470" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M366,200 L366,470" stroke="#8a5a2a" stroke-width="10" stroke-linecap="round"/>
      <g transform="rotate(-4 360 180)"><rect x="312" y="130" width="100" height="74" rx="8" fill="#f6d86a" ${L4}/><circle cx="362" cy="167" r="24" fill="none" stroke="#dc2626" stroke-width="7"/><path d="M346,184 l32,-34" stroke="#dc2626" stroke-width="7"/><ellipse cx="362" cy="170" rx="11" ry="9" fill="#5a4030"/><circle cx="353" cy="160" r="5" fill="#5a4030"/><circle cx="371" cy="160" r="5" fill="#5a4030"/></g>
      ${miembro([[290, 292], [330, 300], [356, 320]], 40, 32, '#8a9a6a', { lado: 1, opSombra: .16 })}
      ${patita(360, 322, 20, -40)}`,
    delante: `
      <!-- sombrero de ala ancha y plana -->
      ${forma('M96,36 C140,10 320,10 364,36 C330,54 130,54 96,36 Z', '#b08a5a', { opSombra: .18 })}
      ${forma('M164,30 C160,-30 180,-66 200,-66 C212,-66 220,-54 230,-54 C240,-54 248,-66 260,-66 C280,-66 300,-30 296,30 C260,20 200,20 164,30 Z', '#b08a5a', { sombra: 'M140,-70 L200,-70 C186,-36 186,0 188,34 L140,34 Z', opSombra: .18, dentro: '<path d="M162,14 C200,2 260,2 298,14" fill="none" stroke="#5a4030" stroke-width="12"/>' })}`,
  },
  sheriff: {
    color: `#8a5a2a`,
    arriba: 80,
    detras: `
      ${piernas('#3a6a8a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa y chaleco -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M104,262 C130,248 160,246 180,252 L172,432 C140,438 110,432 92,420 C84,370 86,310 104,262 Z', '#8a5a2a', { opSombra: .2 })}
      ${forma('M316,262 C290,248 260,246 240,252 L248,432 C280,438 310,432 328,420 C336,370 334,310 316,262 Z', '#8a5a2a', { opSombra: .2 })}
      <!-- la estrella, un poco torcida -->
      <g transform="translate(284,330) rotate(14)"><path d="M0,-26 L7,-9 L25,-8 L11,4 L16,22 L0,12 L-16,22 L-11,4 L-25,-8 L-7,-9 Z" fill="#f0c050" ${L4}/><circle r="5" fill="#fff" opacity=".7"/></g>
      <!-- el pañuelo -->
      ${forma('M148,246 C180,262 240,262 272,246 L210,330 Z', '#dc2626', { opSombra: .16, dentro: '<circle cx="190" cy="270" r="5" fill="#fff"/><circle cx="230" cy="270" r="5" fill="#fff"/><circle cx="210" cy="294" r="5" fill="#fff"/>' })}
      ${miembro([[130, 292], [96, 318], [110, 350]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      ${patita(114, 354, 20, 40)}
      ${miembro([[290, 292], [326, 316], [312, 350]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      ${patita(308, 354, 20, -40)}`,
    delante: `
      <!-- sombrero vaquero -->
      ${forma('M80,30 C110,60 150,34 210,34 C270,34 320,60 360,26 C330,-4 300,24 230,24 C160,24 120,-6 80,30 Z', '#8a5a2a', { opSombra: .2 })}
      ${forma('M160,30 C150,-40 176,-80 204,-74 C216,-72 222,-60 230,-60 C238,-60 244,-72 256,-74 C284,-80 310,-40 300,30 C262,18 198,18 160,30 Z', '#8a5a2a', { sombra: 'M136,-80 L200,-80 C186,-40 184,-4 186,34 L136,34 Z', opSombra: .2, dentro: '<path d="M160,12 C200,0 260,0 300,12" fill="none" stroke="#3a2418" stroke-width="12"/>' })}`,
  },
  bueyazul: {
    color: `#3f7fd0`,
    arriba: 90,
    detras: `
      <!-- el rabo -->
      <path d="M300,410 C360,410 384,370 372,330" fill="none" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M300,410 C360,410 384,370 372,330" fill="none" stroke="#3f7fd0" stroke-width="10" stroke-linecap="round"/><ellipse cx="370" cy="318" rx="12" ry="18" fill="#1f4a8a" ${L4}/>
      ${piernas('#3f7fd0', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de buey azul -->
      ${forma(TORSO, '#3f7fd0', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M156,290 C184,280 236,280 264,290 C282,330 282,390 264,422 C236,432 184,432 156,422 C138,390 138,330 156,290 Z', '#bcd8f6', { opSombra: .1 })}
      <!-- el cencerro -->
      <path d="M150,250 C180,268 240,268 270,250" fill="none" stroke="#8a2e1c" stroke-width="12"/>
      <path d="M192,268 L228,268 L238,312 L182,312 Z" fill="#f0c050" ${L4}/><circle cx="210" cy="316" r="7" fill="#8a5a2a" ${L4}/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#3f7fd0', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#3f7fd0', { lado: 1, opSombra: .18 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha con cuernos y orejas -->
      <path d="M150,-10 C110,-20 84,-56 96,-96 C116,-70 140,-56 172,-50 Z" fill="#f6ecd8" ${L4}/><path d="M310,-10 C350,-20 376,-56 364,-96 C344,-70 320,-56 288,-50 Z" fill="#f6ecd8" ${L4}/>
      <g ${L4}><ellipse cx="122" cy="16" rx="30" ry="16" fill="#3f7fd0" transform="rotate(-20 122 16)"/><ellipse cx="338" cy="16" rx="30" ry="16" fill="#3f7fd0" transform="rotate(20 338 16)"/></g>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#3f7fd0', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M200,-30 C214,-10 246,-10 260,-30 C250,-46 210,-46 200,-30 Z" fill="#1f4a8a"/>' })}`,
  },
  aviadora: {
    color: `#8a5a2a`,
    arriba: 60,
    detras: `
      <!-- la bufanda, al viento -->
      ${forma('M262,262 C310,240 350,250 400,222 L408,262 C360,290 320,282 270,300 Z', '#f8fafc', { opSombra: .12, dentro: '<path d="M380,232 l8,36 M362,240 l8,36" stroke="#dc2626" stroke-width="5"/>' })}
      ${piernas('#5a4030', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- cazadora de cuero con cuello de borrego -->
      ${forma(TORSO, '#8a5a2a', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,270 L210,430" stroke="#151515" stroke-width="4"/><path d="M96,410 L324,410" stroke="#5a4030" stroke-width="16"/><path d="M130,340 h40 M250,340 h40" stroke="#151515" stroke-width="3"/>' })}
      ${forma('M140,244 C170,262 250,262 280,244 L262,300 L210,280 L158,300 Z', '#f6ecd8', { opSombra: .1 })}
      <!-- los brazos, abiertos como alas -->
      ${miembro([[130, 292], [84, 286], [44, 300]], 40, 32, '#8a5a2a', { opSombra: .2 })}
      ${patita(40, 302, 20, 80)}
      ${miembro([[290, 292], [336, 286], [376, 300]], 40, 32, '#8a5a2a', { lado: 1, opSombra: .2 })}
      ${patita(380, 302, 20, -80)}`,
    delante: `
      <!-- gorro de cuero con las gafas subidas -->
      ${forma('M130,70 C116,-20 168,-54 230,-54 C292,-54 344,-20 330,70 C320,40 300,28 230,28 C160,28 140,40 130,70 Z', '#8a5a2a', { sombra: 'M108,-56 L186,-56 C158,-26 152,20 156,70 L108,70 Z', opSombra: .2, dentro: '<path d="M230,-54 L230,28" stroke="#151515" stroke-width="3" opacity=".5"/>' })}
      <path d="M140,2 C180,-14 280,-14 320,2" fill="none" stroke="#151515" stroke-width="20"/><path d="M140,2 C180,-14 280,-14 320,2" fill="none" stroke="#5a4030" stroke-width="12"/>
      <g ${L4}><ellipse cx="192" cy="-8" rx="32" ry="24" fill="#c8ccd0"/><ellipse cx="268" cy="-8" rx="32" ry="24" fill="#c8ccd0"/></g><ellipse cx="192" cy="-8" rx="21" ry="15" fill="#7ac0d8"/><ellipse cx="268" cy="-8" rx="21" ry="15" fill="#7ac0d8"/><path d="M180,-14 l10,8 M256,-14 l10,8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  },
  mapache: {
    color: `#9a9488`,
    arriba: 70,
    detras: `
      <!-- la cola, a rayas -->
      <path d="M290,420 C380,440 420,380 400,320 C392,296 370,292 362,312" fill="none" stroke="#151515" stroke-width="44" stroke-linecap="round"/><path d="M290,420 C380,440 420,380 400,320 C392,296 370,292 362,312" fill="none" stroke="#9a9488" stroke-width="34" stroke-linecap="round"/><path d="M300,422 C380,440 420,380 400,320 C392,296 370,292 362,312" fill="none" stroke="#3a342e" stroke-width="34" stroke-dasharray="16 26"/>
      ${piernas('#3a342e', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- mono gris, con peto de mecánico -->
      ${forma(TORSO, '#9a9488', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M150,300 L270,300 L286,432 C250,442 170,442 134,432 Z', '#3a6a8a', { opSombra: .18, dentro: '<rect x="190" y="340" width="40" height="34" rx="5" fill="none" stroke="#151515" stroke-width="4"/>' })}
      <path d="M158,304 L146,254 M262,304 L274,254" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M158,304 L146,254 M262,304 L274,254" stroke="#3a6a8a" stroke-width="12" stroke-linecap="round"/><circle cx="160" cy="308" r="7" fill="#f0c050" ${L4}/><circle cx="260" cy="308" r="7" fill="#f0c050" ${L4}/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#9a9488', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- la llave inglesa -->
      <g transform="rotate(16 360 200)"><rect x="350" y="150" width="20" height="120" rx="8" fill="#c8ccd0" ${L4}/><path d="M330,150 C330,120 346,108 352,106 L352,130 L368,130 L368,106 C376,108 390,120 390,150 C384,166 372,172 360,172 C348,172 336,166 330,150 Z" fill="#c8ccd0" ${L4}/></g>
      ${miembro([[290, 292], [330, 296], [348, 272]], 40, 32, '#9a9488', { lado: 1, opSombra: .18 })}
      ${patita(350, 268, 20, -20)}`,
    delante: `
      <!-- capucha gris con orejas -->
      <g ${L4}><path d="M130,10 L116,-56 L186,-30 Z" fill="#9a9488"/><path d="M330,10 L344,-56 L274,-30 Z" fill="#9a9488"/></g><path d="M140,-8 L132,-40 L166,-26 Z" fill="#3a342e"/><path d="M320,-8 L328,-40 L294,-26 Z" fill="#3a342e"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#9a9488', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M150,40 C180,4 280,4 310,40 C280,22 180,22 150,40 Z" fill="#3a342e"/>' })}`,
  },
  // ---------- México ----------
  pinatera: {
    color: `#c81e6a`,
    arriba: 40,
    detras: `
      ${piernas('#3a6a8a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camiseta turquesa -->
      ${forma(TORSO, '#1fa39a', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#1fa39a', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      <!-- el palo, forrado de papel de colores -->
      <g transform="rotate(24 356 260)"><path d="M356,90 L356,300" stroke="#151515" stroke-width="24" stroke-linecap="round"/><path d="M356,90 L356,300" stroke="#f6c21a" stroke-width="16" stroke-linecap="round"/><path d="M356,96 L356,294" stroke="#c81e6a" stroke-width="16" stroke-dasharray="18 22"/></g>
      ${miembro([[290, 292], [332, 300], [352, 276]], 40, 32, '#1fa39a', { lado: 1, opSombra: .16 })}
      ${patita(354, 272, 20, -20)}
      <!-- confeti -->
      <g><rect x="60" y="150" width="14" height="8" fill="#f6c21a" transform="rotate(20 60 150)"/><rect x="88" y="220" width="14" height="8" fill="#c81e6a" transform="rotate(-30 88 220)"/><rect x="398" y="330" width="14" height="8" fill="#1fa39a" transform="rotate(40 398 330)"/><rect x="50" y="300" width="14" height="8" fill="#7b4fd6" transform="rotate(10 50 300)"/><rect x="404" y="210" width="14" height="8" fill="#f6c21a" transform="rotate(-20 404 210)"/><rect x="180" y="300" width="14" height="8" fill="#f6c21a" transform="rotate(30 180 300)"/><rect x="240" y="370" width="14" height="8" fill="#c81e6a" transform="rotate(-15 240 370)"/></g>`,
    delante: `
      <!-- el pañuelo de taparse los ojos, subido a la frente -->
      <g ${L4}><path d="M322,24 L372,2 L364,36 Z" fill="#c81e6a"/><path d="M322,30 L376,50 L346,62 Z" fill="#c81e6a"/></g>
      ${forma('M136,40 C170,6 290,6 324,40 L326,74 C290,44 170,44 134,74 Z', '#c81e6a', { opSombra: .18, dentro: '<circle cx="176" cy="40" r="5" fill="#fff"/><circle cx="212" cy="30" r="5" fill="#fff"/><circle cx="248" cy="30" r="5" fill="#fff"/><circle cx="284" cy="40" r="5" fill="#fff"/>' })}
      <rect x="150" y="-8" width="14" height="8" fill="#f6c21a" transform="rotate(20 150 -8)"/><rect x="250" y="-14" width="14" height="8" fill="#1fa39a" transform="rotate(-25 250 -14)"/>`,
  },
  trajinera: {
    color: `#e0a81c`,
    arriba: 80,
    detras: `
      <!-- la pértiga -->
      <path d="M380,-40 L366,470" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M380,-40 L366,470" stroke="#a8743a" stroke-width="10" stroke-linecap="round"/>
      ${piernas('#f6ecd8', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- blusa blanca con una faja de colores -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,396 L324,396" stroke="#c81e6a" stroke-width="20"/><path d="M96,396 L324,396" stroke="#f6c21a" stroke-width="6"/><path d="M160,262 C190,290 230,290 260,262" fill="none" stroke="#1fa39a" stroke-width="8"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [334, 296], [366, 280]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      ${patita(370, 278, 20, -50)}
      <!-- la barca, pintada -->
      ${forma('M48,402 L412,402 L390,458 L70,458 Z', '#c81e6a', { opSombra: .18, dentro: '<path d="M48,416 L412,416" stroke="#f6c21a" stroke-width="10"/><circle cx="120" cy="438" r="8" fill="#1fa39a"/><circle cx="230" cy="438" r="8" fill="#fff4dc"/><circle cx="340" cy="438" r="8" fill="#1fa39a"/>' })}`,
    delante: `
      <!-- sombrero de paja, con flores -->
      ${forma('M84,38 C130,6 330,6 376,38 C340,60 120,60 84,38 Z', '#e8c46a', { opSombra: .18 })}
      ${forma('M160,30 C154,-30 184,-62 230,-62 C276,-62 306,-30 300,30 C262,18 198,18 160,30 Z', '#e8c46a', { sombra: 'M136,-66 L200,-66 C186,-36 184,-2 186,34 L136,34 Z', opSombra: .18, dentro: '<path d="M160,12 C200,0 260,0 300,12" fill="none" stroke="#c81e6a" stroke-width="12"/>' })}
      <g ${L4}><circle cx="188" cy="10" r="11" fill="#f6c21a"/><circle cx="212" cy="4" r="11" fill="#fff4dc"/></g><circle cx="188" cy="10" r="4" fill="#c81e6a"/><circle cx="212" cy="4" r="4" fill="#e0a81c"/>`,
  },
  tamalera: {
    color: `#a8743a`,
    arriba: 30,
    detras: `
      ${piernas('#96124c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- blusa rosa y delantal -->
      ${forma(TORSO, '#c81e6a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M150,292 L270,292 L292,436 C250,446 170,446 128,436 Z', '#fffaf0', { opSombra: .1, dentro: '<path d="M176,372 h68 v36 h-68 z" fill="none" stroke="#1fa39a" stroke-width="5"/><path d="M150,310 L270,310" stroke="#1fa39a" stroke-width="5"/>' })}
      <path d="M158,296 L146,254 M262,296 L274,254" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M158,296 L146,254 M262,296 L274,254" stroke="#fffaf0" stroke-width="8" stroke-linecap="round"/>
      <!-- un tamal, en su hoja -->
      ${miembro([[130, 292], [92, 312], [78, 290]], 40, 32, '#c81e6a', { opSombra: .18 })}
      <g transform="rotate(-20 70 250)"><path d="M46,230 C60,214 84,214 98,230 L98,270 C84,284 60,284 46,270 Z" fill="#e8d48a" ${L4}/><path d="M56,226 L56,274 M72,220 L72,280 M88,226 L88,274" stroke="#a89040" stroke-width="3"/><path d="M40,250 h64" stroke="#3f8a5a" stroke-width="6"/></g>
      ${patita(76, 286, 20, 20)}
      <!-- la olla, echando vapor -->
      <path d="M336,250 q-14,-20 0,-40 q14,-20 0,-40 M368,256 q-14,-20 0,-40 q14,-20 0,-40" fill="none" stroke="#151515" stroke-width="5" stroke-linecap="round" opacity=".35"/>
      <g ${L4}><path d="M300,286 L404,286 L394,400 C380,414 324,414 310,400 Z" fill="#8a8e94"/><rect x="290" y="272" width="124" height="20" rx="8" fill="#a8acb2"/></g><path d="M314,320 L390,320" stroke="#fff" stroke-width="5" opacity=".4"/>
      ${miembro([[290, 292], [318, 320], [326, 352]], 40, 32, '#c81e6a', { lado: 1, opSombra: .18 })}
      ${patita(328, 356, 20, -10)}`,
    delante: `
      <!-- una cinta en la cabeza, con su lazo -->
      ${forma('M140,34 C176,4 284,4 320,34 L322,58 C286,32 174,32 138,58 Z', '#1fa39a', { opSombra: .16 })}
      <g ${L4}><path d="M230,14 L196,-14 L200,26 Z" fill="#1fa39a"/><path d="M230,14 L264,-14 L260,26 Z" fill="#1fa39a"/><circle cx="230" cy="16" r="9" fill="#f6c21a"/></g>`,
  },
  coyote: {
    color: `#c89a5a`,
    arriba: 130,
    detras: `
      <!-- la cola -->
      <path d="M290,420 C360,436 392,390 382,330" fill="none" stroke="#151515" stroke-width="44" stroke-linecap="round"/><path d="M290,420 C360,436 392,390 382,330" fill="none" stroke="#c89a5a" stroke-width="34" stroke-linecap="round"/><path d="M384,346 L382,328" stroke="#3a2a1c" stroke-width="34" stroke-linecap="round"/>
      ${piernas('#c89a5a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de coyote, con la barriga clara -->
      ${forma(TORSO, '#c89a5a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M156,290 C184,280 236,280 264,290 C282,330 282,390 264,422 C236,432 184,432 156,422 C138,390 138,330 156,290 Z', '#f6e6c8', { opSombra: .1 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#c89a5a', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#c89a5a', { lado: 1, opSombra: .18 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha con las orejas en punta y el hocico largo -->
      <g ${L4}><path d="M136,16 L112,-104 L204,-34 Z" fill="#c89a5a"/><path d="M324,16 L348,-104 L256,-34 Z" fill="#c89a5a"/></g><path d="M146,-6 L128,-74 L182,-32 Z" fill="#f6e6c8"/><path d="M314,-6 L332,-74 L278,-32 Z" fill="#f6e6c8"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c89a5a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <g ${L4}><path d="M196,34 C200,-14 260,-14 264,34 C250,44 210,44 196,34 Z" fill="#f6e6c8"/><ellipse cx="230" cy="-6" rx="13" ry="9" fill="#24201e"/></g>`,
  },
  mazorca: {
    color: `#f0c020`,
    arriba: 160,
    detras: `
      ${piernas('#3f8a5a', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- las hojas, abiertas -->
      ${forma('M110,440 C40,400 30,300 70,240 C86,300 110,340 150,380 Z', '#3f8a5a', { opSombra: .18, dentro: '<path d="M72,260 C80,330 104,390 124,424" fill="none" stroke="#24603a" stroke-width="5"/>' })}
      ${forma('M310,440 C380,400 390,300 350,240 C334,300 310,340 270,380 Z', '#3f8a5a', { opSombra: .18, dentro: '<path d="M348,260 C340,330 316,390 296,424" fill="none" stroke="#24603a" stroke-width="5"/>' })}
      <!-- la mazorca, con sus granos en fila -->
      ${forma(TORSO, '#f0c020', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<g fill="none" stroke="#b88a10" stroke-width="4" stroke-opacity=".7"><path d="M130,240 L130,440 M162,240 L162,440 M194,240 L194,440 M226,240 L226,440 M258,240 L258,440 M290,240 L290,440"/><path d="M90,282 L330,282 M90,314 L330,314 M90,346 L330,346 M90,378 L330,378 M90,410 L330,410"/></g>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#3f8a5a', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#3f8a5a', { lado: 1, opSombra: .18 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha de mazorca, con el pelo del maíz arriba -->
      <path d="M214,-56 C200,-90 204,-110 190,-128 M230,-58 C230,-96 240,-110 236,-136 M246,-56 C262,-88 258,-108 274,-126" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M214,-56 C200,-90 204,-110 190,-128 M230,-58 C230,-96 240,-110 236,-136 M246,-56 C262,-88 258,-108 274,-126" fill="none" stroke="#c89a5a" stroke-width="6" stroke-linecap="round"/>
      ${forma('M130,60 C120,-30 176,-72 230,-72 C284,-72 340,-30 330,60 C300,36 160,36 130,60 Z', '#f0c020', { sombra: 'M110,-72 L184,-72 C158,-36 152,20 156,64 L110,64 Z', opSombra: .16, dentro: '<g fill="none" stroke="#b88a10" stroke-width="4" stroke-opacity=".7"><path d="M166,-60 L166,50 M198,-70 L198,40 M230,-72 L230,36 M262,-70 L262,40 M294,-60 L294,50"/><path d="M130,-30 L330,-30 M124,2 L336,2"/></g>' })}`,
  },
  ajolote: {
    color: `#6a7254`,
    arriba: 120,
    detras: `
      <!-- la cola, con su aleta -->
      <path d="M290,424 C360,440 396,400 388,340" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/><path d="M290,424 C360,440 396,400 388,340" fill="none" stroke="#6a7254" stroke-width="30" stroke-linecap="round"/><path d="M300,404 C350,416 372,390 374,348" fill="none" stroke="#8a9070" stroke-width="6" stroke-linecap="round"/>
      ${piernas('#6a7254', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de ajolote, con motas doradas -->
      ${forma(TORSO, '#6a7254', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<g fill="#d8b84a"><circle cx="120" cy="300" r="5"/><circle cx="300" cy="320" r="5"/><circle cx="130" cy="390" r="5"/><circle cx="296" cy="400" r="5"/><circle cx="116" cy="346" r="4"/></g>' })}
      ${forma('M156,290 C184,280 236,280 264,290 C282,330 282,390 264,422 C236,432 184,432 156,422 C138,390 138,330 156,290 Z', '#a8ae8a', { opSombra: .1 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#6a7254', { opSombra: .2 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#6a7254', { lado: 1, opSombra: .2 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha con tres plumeros a cada lado -->
      <g fill="none" stroke="#151515" stroke-width="26" stroke-linecap="round"><path d="M140,0 C100,-20 76,-50 70,-90 M134,26 C90,20 56,0 40,-34 M134,54 C96,62 60,52 36,28"/><path d="M320,0 C360,-20 384,-50 390,-90 M326,26 C370,20 404,0 420,-34 M326,54 C364,62 400,52 424,28"/></g>
      <g fill="none" stroke="#d05a66" stroke-width="16" stroke-linecap="round"><path d="M140,0 C100,-20 76,-50 70,-90 M134,26 C90,20 56,0 40,-34 M134,54 C96,62 60,52 36,28"/><path d="M320,0 C360,-20 384,-50 390,-90 M326,26 C370,20 404,0 420,-34 M326,54 C364,62 400,52 424,28"/></g>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#6a7254', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .2, dentro: '<g fill="#d8b84a"><circle cx="180" cy="-16" r="5"/><circle cx="230" cy="-30" r="5"/><circle cx="280" cy="-16" r="5"/></g><path d="M176,26 C206,44 254,44 284,26" fill="none" stroke="#2a2a1c" stroke-width="6" stroke-linecap="round"/><circle cx="172" cy="10" r="6" fill="#2a2a1c"/><circle cx="288" cy="10" r="6" fill="#2a2a1c"/>' })}`,
  },
  // ---------- Perú ----------
  pedrera: {
    color: `#b3263c`,
    arriba: 130,
    detras: `
      ${piernas('#5a4636', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- poncho de rayas -->
      ${forma('M100,256 C150,236 270,236 320,256 L350,420 C290,440 130,440 70,420 Z', '#b3263c', { sombra: TORSO_SOMBRA, opSombra: .18, dentro: '<path d="M90,300 L330,300" stroke="#e0a81c" stroke-width="10"/><path d="M90,318 L330,318" stroke="#1f7a8a" stroke-width="8"/><path d="M90,380 L330,380" stroke="#e0a81c" stroke-width="10"/><path d="M90,398 L330,398" stroke="#1f7a8a" stroke-width="8"/>' })}
      ${miembro([[124, 300], [92, 326], [96, 358]], 40, 32, '#b3263c', { opSombra: .18 })}
      ${patita(96, 362, 20, 20)}
      <!-- la piedra, de muchas esquinas -->
      <path d="M290,338 L356,326 L396,350 L392,446 L314,456 L280,430 Z" fill="#b8ae9c" ${L4}/><path d="M290,338 L314,362 L392,352 M314,362 L314,456" fill="none" stroke="#151515" stroke-width="3" opacity=".35"/>
      ${miembro([[296, 300], [316, 318], [322, 344]], 40, 32, '#b3263c', { lado: 1, opSombra: .18 })}
      ${patita(324, 348, 20, -10)}`,
    delante: `
      <!-- gorro de lana con orejeras -->
      <g ${L4}><path d="M138,30 L118,120 L156,96 Z" fill="#b3263c"/><path d="M322,30 L342,120 L304,96 Z" fill="#b3263c"/></g><path d="M118,120 L112,150 M342,120 L348,150" stroke="#e0a81c" stroke-width="7" stroke-linecap="round"/>
      ${forma('M132,56 C122,-10 172,-54 230,-54 C288,-54 338,-10 328,56 C298,34 162,34 132,56 Z', '#b3263c', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M128,20 C170,0 290,0 332,20" fill="none" stroke="#e0a81c" stroke-width="12"/><path d="M134,-6 C176,-24 284,-24 326,-6" fill="none" stroke="#1f7a8a" stroke-width="9"/><path d="M150,36 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10" fill="none" stroke="#fff4dc" stroke-width="4"/>' })}
      <path d="M230,-54 L230,-84" stroke="#151515" stroke-width="8"/><circle cx="230" cy="-90" r="14" fill="#e0a81c" ${L4}/>`,
  },
  tejedora: {
    color: `#1f7a8a`,
    arriba: 60,
    detras: `
      ${piernas('#33261e', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- blusa y falda -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M104,262 C130,248 160,246 176,250 L170,330 C140,336 110,330 96,322 Z', '#b3263c', { opSombra: .18 })}
      ${forma('M316,262 C290,248 260,246 244,250 L250,330 C280,336 310,330 324,322 Z', '#b3263c', { opSombra: .18 })}
      <!-- la manta, a medio tejer -->
      <path d="M130,332 L290,332" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M130,332 L290,332" stroke="#a8743a" stroke-width="6" stroke-linecap="round"/>
      ${forma('M140,336 L280,336 L284,440 L136,440 Z', '#1f7a8a', { opSombra: .14, dentro: '<path d="M136,356 L284,356" stroke="#e0a81c" stroke-width="10"/><path d="M136,378 L284,378" stroke="#b3263c" stroke-width="12"/><path d="M136,398 L284,398" stroke="#fff4dc" stroke-width="6"/><path d="M150,424 l20,-14 l20,14 l20,-10 l20,12 l20,-16 l20,12" fill="none" stroke="#e0a81c" stroke-width="5"/>' })}
      <path d="M150,440 v16 M170,440 v20 M190,440 v14 M210,440 v20 M230,440 v16 M250,440 v20 M270,440 v14" stroke="#1f7a8a" stroke-width="4" stroke-linecap="round"/>
      <!-- un ovillo en cada pata -->
      ${miembro([[130, 292], [96, 314], [84, 344]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      <circle cx="74" cy="368" r="24" fill="#b3263c" ${L4}/><path d="M56,360 q18,-12 36,2 M54,374 q20,-10 40,2" fill="none" stroke="#151515" stroke-width="3" opacity=".4"/>
      ${patita(84, 348, 20, 30)}
      ${miembro([[290, 292], [324, 314], [336, 344]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      <circle cx="348" cy="368" r="24" fill="#e0a81c" ${L4}/><path d="M330,360 q18,-12 36,2 M328,374 q20,-10 40,2" fill="none" stroke="#151515" stroke-width="3" opacity=".4"/>
      ${patita(336, 348, 20, -30)}`,
    delante: `
      <!-- sombrero plano, de fieltro -->
      ${forma('M92,34 C140,10 320,10 368,34 C330,54 130,54 92,34 Z', '#b3263c', { opSombra: .18, dentro: '<path d="M110,40 C170,52 290,52 350,40" fill="none" stroke="#e0a81c" stroke-width="5"/>' })}
      ${forma('M166,28 C162,-10 190,-30 230,-30 C270,-30 298,-10 294,28 C258,18 202,18 166,28 Z', '#33261e', { opSombra: .2, dentro: '<path d="M166,14 C202,4 258,4 294,14" fill="none" stroke="#1f7a8a" stroke-width="10"/>' })}`,
  },
  chasqui: {
    color: `#d49a1a`,
    arriba: 120,
    detras: `
      ${piernas('#f6ecd8', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- túnica con una franja -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,344 L324,344" stroke="#b3263c" stroke-width="26"/><path d="M110,344 l14,-10 l14,10 l14,-10 l14,10 l14,-10 l14,10 l14,-10 l14,10 l14,-10 l14,10 l14,-10 l14,10 l14,-10 l14,10" fill="none" stroke="#e0a81c" stroke-width="5"/><path d="M96,424 L324,424" stroke="#b3263c" stroke-width="10"/>' })}
      <!-- el morral, cruzado -->
      <path d="M150,250 L286,392" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M150,250 L286,392" stroke="#8a5a2a" stroke-width="10" stroke-linecap="round"/>
      ${forma('M256,376 L330,376 L336,436 C310,446 276,446 250,436 Z', '#a8743a', { opSombra: .18, dentro: '<path d="M256,392 L332,392" stroke="#151515" stroke-width="3" opacity=".5"/><circle cx="293" cy="404" r="6" fill="#e0a81c"/>' })}
      <!-- corriendo: un brazo delante y otro atrás -->
      ${miembro([[130, 292], [90, 290], [62, 262]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      ${patita(58, 258, 20, 60)}
      ${miembro([[290, 292], [330, 312], [360, 340]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      ${patita(364, 344, 20, -50)}`,
    delante: `
      <!-- cinta en la frente, con dos plumas -->
      <g ${L4}><path d="M214,10 C200,-40 208,-80 222,-96 C234,-70 236,-30 232,10 Z" fill="#fff4dc"/><path d="M246,10 C250,-36 262,-70 280,-84 C284,-56 276,-22 262,12 Z" fill="#b3263c"/></g>
      ${forma('M138,36 C174,6 286,6 322,36 L324,62 C288,34 172,34 136,62 Z', '#d49a1a', { opSombra: .16, dentro: '<path d="M150,40 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10" fill="none" stroke="#b3263c" stroke-width="5"/>' })}`,
  },
  condor: {
    color: `#2a2a30`,
    arriba: 120,
    detras: `
      <!-- las alas, abiertas -->
      ${forma('M130,270 C80,250 40,270 22,320 C30,330 40,330 48,324 C42,350 50,366 60,362 C58,384 70,396 82,388 C84,404 100,410 112,398 L150,330 Z', '#2a2a30', { opSombra: .2, dentro: '<path d="M30,318 C70,290 110,290 140,300" fill="none" stroke="#f8fafc" stroke-width="12"/>' })}
      ${forma('M290,270 C340,250 380,270 398,320 C390,330 380,330 372,324 C378,350 370,366 360,362 C362,384 350,396 338,388 C336,404 320,410 308,398 L270,330 Z', '#2a2a30', { opSombra: .2, dentro: '<path d="M390,318 C350,290 310,290 280,300" fill="none" stroke="#f8fafc" stroke-width="12"/>' })}
      ${piernas('#2a2a30', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#2a2a30', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- el collar blanco, de plumón -->
      <g ${L4} fill="#f8fafc"><circle cx="146" cy="262" r="18"/><circle cx="176" cy="272" r="18"/><circle cx="210" cy="276" r="18"/><circle cx="244" cy="272" r="18"/><circle cx="274" cy="262" r="18"/></g>
      ${patita(112, 398, 18, 20)}
      ${patita(308, 398, 18, -20)}`,
    delante: `
      <!-- capucha con cresta y pico -->
      <path d="M210,-46 C204,-76 220,-92 232,-92 C246,-92 258,-76 250,-46 Z" fill="#8a5a5a" ${L4}/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#6a4a4e', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .2 })}
      <g ${L4}><path d="M204,30 C204,-4 256,-4 256,30 C250,52 238,60 230,70 C222,60 210,52 204,30 Z" fill="#f0e2c0"/></g><circle cx="216" cy="18" r="3" fill="#151515"/><circle cx="244" cy="18" r="3" fill="#151515"/>`,
  },
  quipu: {
    color: `#8a5a2a`,
    arriba: 30,
    detras: `
      ${piernas('#5a4636', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- túnica de cuadros -->
      ${forma(TORSO, '#1f7a8a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,270 L324,270" stroke="#e0a81c" stroke-width="12"/><path d="M96,424 L324,424" stroke="#e0a81c" stroke-width="10"/>' })}
      ${miembro([[130, 292], [92, 300], [70, 318]], 40, 32, '#1f7a8a', { opSombra: .18 })}
      ${miembro([[290, 292], [328, 300], [350, 318]], 40, 32, '#1f7a8a', { lado: 1, opSombra: .18 })}
      <!-- el quipu: una cuerda y, colgando, las cuentas en nudos -->
      <path d="M66,322 C140,346 280,346 354,322" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M66,322 C140,346 280,346 354,322" fill="none" stroke="#c8a878" stroke-width="6" stroke-linecap="round"/>
      <g fill="none" stroke-width="6" stroke-linecap="round"><path d="M104,334 L100,444" stroke="#b3263c"/><path d="M136,340 L134,470" stroke="#e0a81c"/><path d="M168,343 L168,430" stroke="#fff4dc"/><path d="M200,345 L200,470" stroke="#b3263c"/><path d="M232,345 L232,448" stroke="#5b8a5a"/><path d="M264,342 L266,470" stroke="#e0a81c"/><path d="M296,338 L300,436" stroke="#fff4dc"/><path d="M324,332 L330,462" stroke="#b3263c"/></g>
      <g fill="#151515"><circle cx="102" cy="376" r="5"/><circle cx="101" cy="410" r="5"/><circle cx="135" cy="390" r="5"/><circle cx="135" cy="420" r="5"/><circle cx="135" cy="446" r="5"/><circle cx="168" cy="380" r="5"/><circle cx="200" cy="400" r="5"/><circle cx="200" cy="440" r="5"/><circle cx="232" cy="384" r="5"/><circle cx="232" cy="414" r="5"/><circle cx="265" cy="396" r="5"/><circle cx="266" cy="438" r="5"/><circle cx="298" cy="386" r="5"/><circle cx="327" cy="400" r="5"/><circle cx="329" cy="434" r="5"/></g>
      ${patita(66, 322, 20, 50)}
      ${patita(354, 322, 20, -50)}`,
    delante: `
      <!-- una cinta tejida en la cabeza -->
      ${forma('M138,36 C174,6 286,6 322,36 L324,62 C288,34 172,34 136,62 Z', '#b3263c', { opSombra: .16, dentro: '<path d="M140,48 C176,22 284,22 320,48" fill="none" stroke="#e0a81c" stroke-width="6"/>' })}`,
  },
  llama: {
    color: `#f4ead8`,
    arriba: 190,
    detras: `
      ${piernas('#f4ead8', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de llama, con su lana -->
      ${forma(TORSO, '#f4ead8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10 })}
      <g ${L4} fill="#fffaf0"><circle cx="150" cy="300" r="22"/><circle cx="188" cy="312" r="24"/><circle cx="232" cy="312" r="24"/><circle cx="270" cy="300" r="22"/><circle cx="168" cy="346" r="22"/><circle cx="210" cy="356" r="24"/><circle cx="252" cy="346" r="22"/></g>
      <!-- la cinta del cuello -->
      <path d="M146,254 C180,272 240,272 274,254" fill="none" stroke="#151515" stroke-width="18"/><path d="M146,254 C180,272 240,272 274,254" fill="none" stroke="#b3263c" stroke-width="11"/><path d="M160,258 C190,270 230,270 260,258" fill="none" stroke="#e0a81c" stroke-width="3"/>
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f4ead8', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#f4ead8', { lado: 1, opSombra: .12 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha de lana con las orejas tiesas -->
      <g ${L4}><path d="M150,0 L138,-124 L198,-40 Z" fill="#f4ead8"/><path d="M310,0 L322,-124 L262,-40 Z" fill="#f4ead8"/></g><path d="M156,-20 L148,-90 L182,-40 Z" fill="#e8b8a8"/><path d="M304,-20 L312,-90 L278,-40 Z" fill="#e8b8a8"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f4ead8', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .12 })}
      <g ${L4} fill="#fffaf0"><circle cx="186" cy="-22" r="22"/><circle cx="230" cy="-32" r="24"/><circle cx="274" cy="-22" r="22"/></g>`,
  },
  // ---------- Brasil ----------
  surdo: {
    color: `#18794e`,
    arriba: 40,
    detras: `
      ${piernas('#f6ecd8', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- camiseta de rayas -->
      ${forma(TORSO, '#f6ecd8', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,272 L324,272" stroke="#18794e" stroke-width="14"/><path d="M96,300 L324,300" stroke="#18794e" stroke-width="14"/>' })}
      <!-- la correa -->
      <path d="M150,250 L300,330" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M150,250 L300,330" stroke="#e0a81c" stroke-width="8" stroke-linecap="round"/>
      <!-- el surdo, más grande que ella -->
      ${forma('M92,330 L328,330 L328,444 C290,466 130,466 92,444 Z', '#18794e', { opSombra: .18, dentro: '<path d="M92,340 l24,96 l24,-92 l24,96 l24,-96 l24,96 l24,-96 l24,96 l24,-92 l24,96" fill="none" stroke="#e0a81c" stroke-width="6"/>' })}
      <ellipse cx="210" cy="330" rx="118" ry="24" fill="#fff4dc" ${L4}/>
      <!-- una maza en cada pata -->
      ${miembro([[130, 292], [88, 290], [64, 262]], 40, 32, '#f6ecd8', { opSombra: .12 })}
      <path d="M58,256 L120,318" stroke="#151515" stroke-width="10" stroke-linecap="round"/><circle cx="126" cy="324" r="16" fill="#b3263c" ${L4}/>
      ${patita(60, 258, 20, 40)}
      ${miembro([[290, 292], [332, 290], [356, 262]], 40, 32, '#f6ecd8', { lado: 1, opSombra: .12 })}
      <path d="M362,256 L372,196" stroke="#151515" stroke-width="10" stroke-linecap="round"/><circle cx="373" cy="186" r="16" fill="#b3263c" ${L4}/>
      ${patita(360, 258, 20, -40)}`,
    delante: `
      <!-- sombrero de paja, pequeño -->
      ${forma('M118,34 C160,14 300,14 342,34 C306,50 154,50 118,34 Z', '#e8c878', { opSombra: .16 })}
      ${forma('M170,28 C166,-12 192,-32 230,-32 C268,-32 294,-12 290,28 C256,18 204,18 170,28 Z', '#e8c878', { opSombra: .16, dentro: '<path d="M168,12 C204,2 256,2 292,12" fill="none" stroke="#18794e" stroke-width="12"/>' })}`,
  },
  tucana: {
    color: `#f0a020`,
    arriba: 100,
    detras: `
      ${piernas('#2a2a30', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- plumas negras y pechera blanca -->
      ${forma(TORSO, '#2a2a30', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M160,250 C190,262 230,262 260,250 C276,300 262,350 210,360 C158,350 144,300 160,250 Z', '#f8fafc', { opSombra: .1, dentro: '<path d="M160,336 C190,356 230,356 260,336" fill="none" stroke="#f0a020" stroke-width="10"/>' })}
      <!-- las alas, cortas -->
      ${forma('M126,280 C84,280 64,320 70,372 C84,380 96,372 100,360 C110,372 124,366 130,352 Z', '#2a2a30', { opSombra: .2 })}
      ${forma('M294,280 C336,280 356,320 350,372 C336,380 324,372 320,360 C310,372 296,366 290,352 Z', '#2a2a30', { opSombra: .2 })}
      ${patita(84, 372, 18, 20)}
      ${patita(336, 372, 18, -20)}
      <!-- la cola -->
      <path d="M190,440 L180,468 L210,460 L240,468 L230,440 Z" fill="#2a2a30" ${L4}/>`,
    delante: `
      <!-- capucha negra con el pico encima -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#2a2a30', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .22 })}
      <g transform="translate(-26 0)">${forma('M190,24 C196,-30 250,-60 330,-66 C384,-66 404,-36 398,-8 C380,-22 350,-18 322,-4 C290,12 262,36 250,36 Z', '#f0a020', { opSombra: .16, dentro: '<path d="M200,6 C250,-30 320,-42 396,-30" fill="none" stroke="#e05a20" stroke-width="10"/><path d="M370,-62 C396,-52 404,-30 398,-8 C386,-18 372,-20 360,-18 Z" fill="#2a2a30"/>' })}</g>
      <circle cx="176" cy="20" r="14" fill="#f8fafc" ${L4}/><circle cx="176" cy="20" r="5" fill="#151515"/>`,
  },
  capibara: {
    color: `#a8743a`,
    arriba: 110,
    detras: `
      ${piernas('#a8743a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de capibara: pelo pardo y barriga clara -->
      ${forma(TORSO, '#a8743a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M166,290 C190,278 230,278 254,290 C268,340 256,410 210,420 C164,410 152,340 166,290 Z', '#d8b07a', { opSombra: .1 })}
      <path d="M120,300 l-8,14 M112,340 l-8,14 M124,380 l-8,14 M300,300 l8,14 M308,340 l8,14 M296,380 l8,14" stroke="#151515" stroke-width="4" stroke-linecap="round" opacity=".45"/>
      ${miembro([[130, 292], [100, 326], [108, 360]], 40, 32, '#a8743a', { opSombra: .18 })}
      ${patita(110, 364, 20, 10)}
      ${miembro([[290, 292], [320, 326], [312, 360]], 40, 32, '#a8743a', { lado: 1, opSombra: .18 })}
      ${patita(310, 364, 20, -10)}`,
    delante: `
      <!-- capucha parda con orejas pequeñas y redondas -->
      <g ${L4}><circle cx="158" cy="-22" r="22" fill="#a8743a"/><circle cx="302" cy="-22" r="22" fill="#a8743a"/></g><circle cx="158" cy="-20" r="10" fill="#6a4420"/><circle cx="302" cy="-20" r="10" fill="#6a4420"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#a8743a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <!-- el morro de la capucha, cuadrado -->
      ${forma('M190,-34 L270,-34 C282,-34 286,-10 280,6 C262,16 198,16 180,6 C174,-10 178,-34 190,-34 Z', '#8a5a2a', { opSombra: .16, dentro: '<circle cx="212" cy="-12" r="6" fill="#151515"/><circle cx="248" cy="-12" r="6" fill="#151515"/>' })}
      <!-- una hoja en lo alto, que no se le cae -->
      <path d="M230,-48 C222,-80 244,-98 268,-96 C268,-72 252,-54 230,-48 Z" fill="#2f9a5e" ${L4}/><path d="M232,-50 L262,-90" stroke="#151515" stroke-width="3" opacity=".5"/>`,
  },
  jabuti: {
    color: `#5a8a3a`,
    arriba: 60,
    detras: `
      <!-- el caparazón, a la espalda -->
      ${forma('M210,214 C330,214 404,290 398,372 C390,440 310,462 210,462 C110,462 30,440 22,372 C16,290 90,214 210,214 Z', '#5a8a3a', { opSombra: .18, dentro: '<path d="M60,300 L120,270 L170,300 L250,300 L300,270 L360,300 M40,380 L100,400 L170,372 L250,372 L320,400 L380,380 M120,270 L110,230 M300,270 L310,230 M170,300 L170,372 M250,300 L250,372 M100,400 L90,450 M320,400 L330,450" fill="none" stroke="#151515" stroke-width="5" opacity=".45"/>' })}
      ${piernas('#e8d48a', { opSombra: .14 })}
      ${piesPerro(452, 22)}
      <!-- la barriga, de placas -->
      ${forma(TORSO, '#e8d48a', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 L210,440 M100,320 L320,320 M100,380 L320,380" stroke="#151515" stroke-width="4" opacity=".35"/>' })}
      <!-- la flauta de caña -->
      ${miembro([[130, 292], [110, 330], [150, 348]], 40, 32, '#e8d48a', { opSombra: .14 })}
      ${miembro([[290, 292], [310, 330], [270, 348]], 40, 32, '#e8d48a', { lado: 1, opSombra: .14 })}
      <path d="M120,372 L318,318" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M120,372 L318,318" stroke="#d8b060" stroke-width="12" stroke-linecap="round"/>
      <g fill="#151515"><circle cx="186" cy="354" r="4"/><circle cx="214" cy="346" r="4"/><circle cx="242" cy="339" r="4"/><circle cx="270" cy="331" r="4"/></g>
      ${patita(154, 352, 20, 0)}
      ${patita(266, 344, 20, 0)}`,
    delante: `
      <!-- un gorrito verde, de placas -->
      ${forma('M150,40 C146,-16 184,-44 230,-44 C276,-44 314,-16 310,40 C282,22 178,22 150,40 Z', '#5a8a3a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M190,-36 L200,28 M270,-36 L260,28 M150,-4 C190,-18 270,-18 310,-4" fill="none" stroke="#151515" stroke-width="4" opacity=".45"/>' })}`,
  },
  canoera: {
    color: `#1f6aa8`,
    arriba: 50,
    detras: `
      <!-- el remo -->
      <path d="M356,214 L330,430" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M356,214 L330,430" stroke="#a8743a" stroke-width="8" stroke-linecap="round"/>
      <path d="M318,410 C306,440 312,468 326,470 C344,470 354,444 346,414 Z" fill="#a8743a" ${L4}/>
      ${piernas('#33261e', { opSombra: .2 })}
      <!-- camisa clara -->
      ${forma(TORSO, '#fbf6e6', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 L210,440" stroke="#151515" stroke-width="3" opacity=".3"/><circle cx="210" cy="290" r="5" fill="#1f6aa8"/><circle cx="210" cy="324" r="5" fill="#1f6aa8"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#fbf6e6', { opSombra: .12 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [326, 296], [346, 268]], 40, 32, '#fbf6e6', { lado: 1, opSombra: .12 })}
      ${patita(350, 264, 20, -40)}
      <!-- la canoa -->
      ${forma('M22,384 C80,404 340,404 398,384 C384,446 320,468 210,468 C100,468 36,446 22,384 Z', '#8a5a2a', { opSombra: .2, dentro: '<path d="M30,404 C100,424 320,424 390,404" fill="none" stroke="#151515" stroke-width="4" opacity=".4"/>' })}
      <path d="M24,462 q16,-10 32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0" fill="none" stroke="#1f6aa8" stroke-width="7" stroke-linecap="round"/>`,
    delante: `
      <!-- sombrero de paja, ancho -->
      ${forma('M70,36 C130,6 330,6 390,36 C340,62 120,62 70,36 Z', '#e8c878', { opSombra: .16, dentro: '<path d="M90,42 C160,58 300,58 370,42" fill="none" stroke="#151515" stroke-width="3" opacity=".35"/>' })}
      ${forma('M164,28 C160,-14 190,-36 230,-36 C270,-36 300,-14 296,28 C258,16 202,16 164,28 Z', '#e8c878', { opSombra: .16, dentro: '<path d="M163,12 C202,0 258,0 297,12" fill="none" stroke="#1f6aa8" stroke-width="12"/>' })}`,
  },
  tatu: {
    color: `#b08a5a`,
    arriba: 110,
    detras: `
      <!-- el caparazón de tres bandas, a la espalda -->
      ${forma('M210,220 C320,220 388,290 384,366 C378,430 300,452 210,452 C120,452 42,430 36,366 C32,290 100,220 210,220 Z', '#b08a5a', { opSombra: .18, dentro: '<path d="M40,330 C120,304 300,304 380,330 M38,362 C120,338 300,338 382,362 M42,394 C120,372 300,372 378,394" fill="none" stroke="#151515" stroke-width="6" opacity=".5"/><path d="M90,250 l10,50 M150,232 l6,60 M270,232 l-6,60 M330,250 l-10,50 M100,410 l-8,30 M320,410 l8,30" stroke="#151515" stroke-width="4" opacity=".3"/>' })}
      ${piernas('#d8b890', { opSombra: .14 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#d8b890', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#d8b890', { opSombra: .14 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#d8b890', { lado: 1, opSombra: .14 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- capucha con casquete de placas y las orejitas tiesas -->
      <g ${L4}><path d="M160,-6 L146,-92 L204,-40 Z" fill="#d8b890"/><path d="M300,-6 L314,-92 L256,-40 Z" fill="#d8b890"/></g><path d="M164,-24 L156,-70 L186,-42 Z" fill="#e8b8a8"/><path d="M296,-24 L304,-70 L274,-42 Z" fill="#e8b8a8"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#d8b890', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .14 })}
      ${forma('M178,-30 C194,-52 266,-52 282,-30 C278,0 256,22 230,22 C204,22 182,0 178,-30 Z', '#b08a5a', { opSombra: .16, dentro: '<path d="M182,-18 C210,-28 250,-28 278,-18 M190,0 C214,-8 246,-8 270,0 M214,-48 L210,20 M246,-48 L250,20" fill="none" stroke="#151515" stroke-width="4" opacity=".45"/>' })}`,
  },
  // ---------- Antártida ----------
  patinadora: {
    color: `#2b6cb8`,
    arriba: 115,
    detras: `
      ${piernas('#2b6cb8', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- jersey de rayas y bufanda al viento -->
      ${forma(TORSO, '#2b6cb8', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,330 L324,330" stroke="#f4fbff" stroke-width="16"/><path d="M96,372 L324,372" stroke="#f4fbff" stroke-width="16"/>' })}
      ${forma('M262,262 C310,250 360,262 398,244 L404,272 C366,292 320,282 276,292 Z', '#c8372d', { opSombra: .16, dentro: '<path d="M380,250 L386,278 M350,256 L356,284" stroke="#f4fbff" stroke-width="5"/>' })}
      <path d="M146,254 C180,274 240,274 274,254" fill="none" stroke="#151515" stroke-width="22"/><path d="M146,254 C180,274 240,274 274,254" fill="none" stroke="#c8372d" stroke-width="14"/>
      <!-- las patas, cada una a un sitio -->
      ${miembro([[130, 292], [88, 286], [60, 254]], 40, 32, '#2b6cb8', { opSombra: .18 })}
      ${patita(56, 250, 20, 50)}
      ${miembro([[290, 292], [332, 304], [362, 336]], 40, 32, '#2b6cb8', { lado: 1, opSombra: .18 })}
      ${patita(366, 340, 20, -50)}
      <!-- las rayas del resbalón -->
      <path d="M40,466 L130,466 M300,468 L392,468 M70,452 L110,452" stroke="#bfe0f6" stroke-width="6" stroke-linecap="round"/>`,
    delante: `
      <!-- gorro con pompón -->
      ${forma('M136,52 C126,-14 174,-52 230,-52 C286,-52 334,-14 324,52 C296,32 164,32 136,52 Z', '#c8372d', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M132,26 C172,6 288,6 328,26" fill="none" stroke="#f4fbff" stroke-width="18"/>' })}
      <circle cx="230" cy="-66" r="24" fill="#f4fbff" ${L4}/>`,
  },
  foca: {
    color: `#8a98a6`,
    arriba: 65,
    detras: `
      <!-- la cola, de dos aletas -->
      <path d="M210,420 C170,440 150,470 176,472 C196,472 206,456 210,446 C214,456 224,472 244,472 C270,470 250,440 210,420 Z" fill="#8a98a6" ${L4}/>
      <!-- disfraz de foca: redonda -->
      ${forma('M210,236 C300,236 350,300 344,376 C338,440 280,462 210,462 C140,462 82,440 76,376 C70,300 120,236 210,236 Z', '#8a98a6', { opSombra: .16 })}
      ${forma('M210,290 C256,290 280,330 276,380 C272,426 244,446 210,446 C176,446 148,426 144,380 C140,330 164,290 210,290 Z', '#dfe6ec', { opSombra: .1, dentro: '<circle cx="186" cy="340" r="6" fill="#8a98a6"/><circle cx="236" cy="370" r="6" fill="#8a98a6"/><circle cx="200" cy="404" r="6" fill="#8a98a6"/>' })}
      <!-- las aletas -->
      ${forma('M96,320 C60,330 44,366 56,398 C78,396 100,376 108,350 Z', '#7a8896', { opSombra: .16 })}
      ${forma('M324,320 C360,330 376,366 364,398 C342,396 320,376 312,350 Z', '#7a8896', { opSombra: .16 })}`,
    delante: `
      <!-- capucha gris con bigotes -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#8a98a6', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      ${forma('M194,-30 C206,-44 254,-44 266,-30 C272,-10 256,8 230,8 C204,8 188,-10 194,-30 Z', '#dfe6ec', { opSombra: .1, dentro: '<path d="M222,-22 L238,-22 L230,-12 Z" fill="#151515"/>' })}
      <path d="M196,-16 L160,-24 M196,-8 L162,-4 M264,-16 L300,-24 M264,-8 L298,-4" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <circle cx="196" cy="-40" r="6" fill="#151515"/><circle cx="264" cy="-40" r="6" fill="#151515"/>`,
  },
  cientifica: {
    color: `#c8372d`,
    arriba: 85,
    detras: `
      ${piernas('#2a3a4c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- anorak rojo con bandas -->
      ${forma(TORSO, '#c8372d', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 L210,440" stroke="#151515" stroke-width="4" opacity=".5"/><path d="M96,392 L324,392" stroke="#f6c85a" stroke-width="12"/><path d="M150,300 h36 v26 h-36 Z" fill="#96241c"/><path d="M234,300 h36 v26 h-36 Z" fill="#96241c"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#c8372d', { opSombra: .18 })}
      ${patita(100, 360, 20, 20)}
      <!-- el termómetro -->
      ${miembro([[290, 292], [328, 296], [348, 268]], 40, 32, '#c8372d', { lado: 1, opSombra: .18 })}
      <path d="M356,270 L372,180" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M356,270 L372,180" stroke="#f4fbff" stroke-width="10" stroke-linecap="round"/><path d="M356,270 L364,226" stroke="#c8372d" stroke-width="5" stroke-linecap="round"/><circle cx="355" cy="274" r="13" fill="#c8372d" ${L4}/>
      ${patita(352, 262, 20, -40)}`,
    delante: `
      <!-- capucha con borde de pelo y gafas de ventisca -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8372d', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <g ${L4} fill="#f4ead8"><circle cx="140" cy="52" r="15"/><circle cx="150" cy="26" r="15"/><circle cx="170" cy="40" r="15"/><circle cx="198" cy="32" r="15"/><circle cx="230" cy="30" r="15"/><circle cx="262" cy="32" r="15"/><circle cx="290" cy="40" r="15"/><circle cx="310" cy="26" r="15"/><circle cx="320" cy="52" r="15"/></g>
      ${forma('M170,-34 C190,-46 270,-46 290,-34 L290,-6 C270,6 190,6 170,-6 Z', '#2a3a4c', { opSombra: .2, dentro: '<path d="M182,-28 C200,-36 260,-36 278,-28 L278,-10 C260,-2 200,-2 182,-10 Z" fill="#f6c85a"/><path d="M196,-26 L214,-8" stroke="#fff" stroke-width="5" opacity=".7"/>' })}`,
  },
  huevo: {
    color: `#f2b632`,
    arriba: 55,
    detras: `
      ${piernas('#1c2430', { opSombra: .2 })}
      <!-- frac de emperador, con la barriga blanca -->
      ${forma(TORSO, '#1c2430', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M160,256 C190,266 230,266 260,256 C282,310 280,390 262,430 C230,442 190,442 158,430 C140,390 138,310 160,256 Z', '#fbfdff', { opSombra: .1, dentro: '<path d="M160,262 C190,290 230,290 260,262 L260,250 L160,250 Z" fill="#f2b632"/>' })}
      ${forma('M110,286 C80,310 70,360 84,400 C100,396 116,372 120,340 Z', '#1c2430', { opSombra: .2 })}
      ${forma('M310,286 C340,310 350,360 336,400 C320,396 304,372 300,340 Z', '#1c2430', { opSombra: .2 })}
      <!-- el huevo, sobre las patas -->
      ${piesPerro(458, 22)}
      <path d="M210,372 C246,372 262,410 258,436 C254,458 234,468 210,468 C186,468 166,458 162,436 C158,410 174,372 210,372 Z" fill="#fbf6e6" ${L4}/><path d="M184,404 q10,-16 26,-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      <path d="M150,430 C170,418 250,418 270,430" fill="none" stroke="#151515" stroke-width="5" opacity=".35"/>`,
    delante: `
      <!-- capucha negra con las manchas naranjas -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#1c2430', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .22, dentro: '<path d="M134,20 C150,-10 170,-20 176,10 C170,30 150,46 136,52 Z" fill="#f2a032"/><path d="M326,20 C310,-10 290,-20 284,10 C290,30 310,46 324,52 Z" fill="#f2a032"/>' })}`,
  },
  polar: {
    color: `#a8743a`,
    arriba: 75,
    detras: `
      <!-- el trineo, detrás -->
      <path d="M260,440 L404,440 C414,440 414,456 404,456 L270,456" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M260,440 L404,440 C414,440 414,456 404,456 L270,456" fill="none" stroke="#a8743a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M300,392 h84 v46 h-84 Z" fill="#c8a878" ${L4}/><path d="M300,414 h84 M342,392 v46" stroke="#151515" stroke-width="4" opacity=".5"/>
      <path d="M274,330 L300,414" stroke="#151515" stroke-width="5"/>
      ${piernas('#5a4636', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- anorak de lona con cinturón -->
      ${forma(TORSO, '#c8a878', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,372 L324,372" stroke="#5a4636" stroke-width="14"/><path d="M196,360 h28 v24 h-28 Z" fill="#f6c85a"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#c8a878', { opSombra: .16 })}
      ${patita(100, 360, 22, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#c8a878', { lado: 1, opSombra: .16 })}
      ${patita(320, 360, 22, -20)}`,
    delante: `
      <!-- capucha con mucho pelo -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8a878', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <g ${L4} fill="#8a6a44"><circle cx="138" cy="54" r="18"/><circle cx="146" cy="22" r="18"/><circle cx="166" cy="-6" r="18"/><circle cx="196" cy="-22" r="18"/><circle cx="230" cy="-28" r="18"/><circle cx="264" cy="-22" r="18"/><circle cx="294" cy="-6" r="18"/><circle cx="314" cy="22" r="18"/><circle cx="322" cy="54" r="18"/></g>
      <!-- gafas de ventisca, con su rendija -->
      ${forma('M176,10 C196,0 264,0 284,10 L284,34 C264,44 196,44 176,34 Z', '#5a4636', { opSombra: .2, dentro: '<path d="M190,22 L220,22 M240,22 L270,22" stroke="#151515" stroke-width="6" stroke-linecap="round"/>' })}`,
  },
  emperadora: {
    color: `#1c2430`,
    arriba: 65,
    detras: `
      ${piernas('#1c2430', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- disfraz de pingüino emperador -->
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#1c2430', { opSombra: .2 })}
      ${forma('M158,262 C190,272 230,272 262,262 C288,310 286,390 266,432 C232,446 188,446 154,432 C134,390 132,310 158,262 Z', '#fbfdff', { opSombra: .1, dentro: '<path d="M156,262 C190,300 230,300 264,262 L264,250 L156,250 Z" fill="#f2b632"/>' })}
      <!-- las aletas, pegadas al cuerpo -->
      ${forma('M100,300 C66,326 56,380 72,420 C90,414 108,386 112,350 Z', '#1c2430', { opSombra: .2 })}
      ${forma('M320,300 C354,326 364,380 348,420 C330,414 312,386 308,350 Z', '#1c2430', { opSombra: .2 })}`,
    delante: `
      <!-- capucha negra, manchas naranjas y el pico -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#1c2430', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .22, dentro: '<path d="M134,20 C150,-10 170,-20 176,10 C170,30 150,46 136,52 Z" fill="#f2a032"/><path d="M326,20 C310,-10 290,-20 284,10 C290,30 310,46 324,52 Z" fill="#f2a032"/>' })}
      <path d="M210,-10 L250,-10 L230,34 Z" fill="#3a3f4a" ${L4}/><path d="M218,-2 L230,22 L242,-2" fill="none" stroke="#e8642f" stroke-width="5" stroke-linecap="round"/>
      <circle cx="196" cy="-24" r="8" fill="#fff"/><circle cx="264" cy="-24" r="8" fill="#fff"/><circle cx="197" cy="-23" r="4" fill="#151515"/><circle cx="263" cy="-23" r="4" fill="#151515"/>`,
  },
  // ---------- Australia ----------
  globera: {
    color: `#3fa9dd`,
    arriba: 70,
    detras: `
      ${piernas('#d8b46a', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      <!-- camiseta de tirantes, mojada por un lado -->
      ${forma(TORSO, '#ffd23f', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M240,250 C300,270 330,330 320,440 L340,440 L340,250 Z" fill="#3fa9dd" opacity=".45"/><circle cx="286" cy="320" r="5" fill="#3fa9dd"/><circle cx="300" cy="360" r="4" fill="#3fa9dd"/><circle cx="276" cy="392" r="5" fill="#3fa9dd"/>' })}
      ${miembro([[130, 292], [90, 290], [62, 262]], 40, 32, '#151515', { opSombra: .18 })}
      <path d="M50,202 C74,202 78,246 50,254 C22,246 26,202 50,202 Z" fill="#ef4f7a" ${L4}/><path d="M45,254 L55,254 L50,262 Z" fill="#ef4f7a" ${L4}/><path d="M38,218 q4,-10 12,-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      ${patita(60, 262, 20, 40)}
      ${miembro([[290, 292], [330, 286], [356, 252]], 40, 32, '#151515', { lado: 1, opSombra: .18 })}
      <path d="M368,194 C392,194 396,238 368,246 C340,238 344,194 368,194 Z" fill="#3fa9dd" ${L4}/><path d="M363,246 L373,246 L368,254 Z" fill="#3fa9dd" ${L4}/><path d="M356,210 q4,-10 12,-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      ${patita(356, 254, 20, -40)}
      <!-- un charco -->
      <path d="M96,468 C130,458 290,458 326,468 C290,476 130,476 96,468 Z" fill="#3fa9dd" opacity=".55"/>`,
    delante: `
      <!-- visera -->
      ${forma('M140,44 C132,-10 176,-44 230,-44 C284,-44 328,-10 320,44 C292,26 168,26 140,44 Z', '#ef4f7a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      ${forma('M150,36 C190,20 270,20 310,36 C330,56 290,70 230,70 C170,70 130,56 150,36 Z', '#c83a62', { opSombra: .12 })}`,
  },
  koala: {
    color: `#9aa2ae`,
    arriba: 60,
    detras: `
      <!-- el tronco al que se abraza -->
      ${forma('M300,180 C316,176 344,176 360,180 L366,472 L296,472 Z', '#e8dcc8', { opSombra: .14, dentro: '<path d="M316,200 q8,40 0,90 M344,260 q-8,50 0,110 M322,380 q10,30 2,70" fill="none" stroke="#a8906a" stroke-width="5" stroke-linecap="round"/>' })}
      <path d="M352,196 C380,176 404,180 410,200 C392,212 368,212 352,196 Z" fill="#7a9a78" ${L4}/>
      ${piernas('#9aa2ae', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#9aa2ae', { opSombra: .16 })}
      ${forma('M210,290 C252,290 276,330 272,380 C268,426 242,444 210,444 C178,444 152,426 148,380 C144,330 168,290 210,290 Z', '#e6e8ec', { opSombra: .1 })}
      ${miembro([[130, 300], [96, 326], [100, 360]], 40, 32, '#9aa2ae', { opSombra: .16 })}
      ${patita(100, 364, 20, 20)}
      ${miembro([[290, 300], [318, 310], [326, 330]], 40, 34, '#9aa2ae', { lado: 1, opSombra: .16 })}
      ${patita(326, 332, 20, -70)}`,
    delante: `
      <!-- capucha gris con orejas redondas y peludas -->
      <circle cx="142" cy="-14" r="40" fill="#9aa2ae" ${L4}/><circle cx="142" cy="-14" r="22" fill="#e6e8ec"/>
      <circle cx="318" cy="-14" r="40" fill="#9aa2ae" ${L4}/><circle cx="318" cy="-14" r="22" fill="#e6e8ec"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#9aa2ae', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <path d="M214,-34 C214,-48 246,-48 246,-34 L244,0 C240,10 220,10 216,0 Z" fill="#2c2a30" ${L4}/>
      <circle cx="194" cy="-26" r="6" fill="#151515"/><circle cx="266" cy="-26" r="6" fill="#151515"/>`,
  },
  cucaburra: {
    color: `#8a6a4a`,
    arriba: 85,
    detras: `
      <!-- la cola, rayada -->
      ${forma('M190,430 L230,430 L246,474 L174,474 Z', '#8a5a34', { opSombra: .16, dentro: '<path d="M176,446 h70 M172,460 h76" stroke="#3a2414" stroke-width="5"/>' })}
      ${piernas('#d8cab0', { opSombra: .14 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#f0e6d2', { opSombra: .12 })}
      <!-- las alas, pardas con motas azules -->
      ${forma('M104,290 C64,316 54,376 72,424 C96,416 116,384 122,344 Z', '#8a6a4a', { opSombra: .18, dentro: '<circle cx="84" cy="350" r="7" fill="#5ab4e0"/><circle cx="96" cy="376" r="6" fill="#5ab4e0"/><circle cx="80" cy="392" r="5" fill="#5ab4e0"/>' })}
      ${forma('M316,290 C356,316 366,376 348,424 C324,416 304,384 298,344 Z', '#8a6a4a', { opSombra: .18, dentro: '<circle cx="336" cy="350" r="7" fill="#5ab4e0"/><circle cx="324" cy="376" r="6" fill="#5ab4e0"/><circle cx="340" cy="392" r="5" fill="#5ab4e0"/>' })}`,
    delante: `
      <!-- capucha clara, antifaz pardo y pico grande -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f0e6d2', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .12, dentro: '<path d="M150,-46 C200,-60 260,-60 310,-46 L300,-26 C260,-38 200,-38 160,-26 Z" fill="#8a6a4a"/><path d="M130,20 C150,6 176,6 190,16 L184,34 C166,28 148,30 134,40 Z" fill="#6a4a30"/><path d="M330,20 C310,6 284,6 270,16 L276,34 C294,28 312,30 326,40 Z" fill="#6a4a30"/>' })}
      <path d="M196,-22 L264,-22 L300,-58 L286,-66 L244,-44 L206,-44 Z" fill="#3a2c24" ${L4}/><path d="M204,-22 L256,-22 L286,-46 L250,-34 L208,-34 Z" fill="#e8d8b0" ${L4}/>`,
  },
  corchos: {
    color: `#a8743a`,
    arriba: 60,
    detras: `
      ${piernas('#7a6a4a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- camisa de cuadros y chaleco -->
      ${forma(TORSO, '#c8693a', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M140,250 v200 M180,250 v200 M240,250 v200 M280,250 v200 M96,300 h228 M96,350 h228 M96,400 h228" stroke="#8a3a1a" stroke-width="4" opacity=".6"/>' })}
      ${forma('M118,262 C140,272 168,272 180,262 L176,440 L110,440 C100,380 102,310 118,262 Z', '#7a5a34', { opSombra: .16 })}
      ${forma('M302,262 C280,272 252,272 240,262 L244,440 L310,440 C320,380 318,310 302,262 Z', '#7a5a34', { opSombra: .16 })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#c8693a', { opSombra: .16 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [322, 322], [320, 356]], 40, 32, '#c8693a', { lado: 1, opSombra: .16 })}
      ${patita(320, 360, 20, -20)}`,
    delante: `
      <!-- sombrero de ala ancha, con corchos colgando -->
      <path d="M96,46 L92,88 M150,54 L148,100 M312,54 L314,100 M366,46 L370,88 M230,60 L230,96" stroke="#151515" stroke-width="3"/>
      <g fill="#d8b47a" ${L4}><rect x="84" y="86" width="16" height="22" rx="4"/><rect x="140" y="98" width="16" height="22" rx="4"/><rect x="306" y="98" width="16" height="22" rx="4"/><rect x="362" y="86" width="16" height="22" rx="4"/></g>
      ${forma('M70,30 C110,10 350,10 390,30 C400,50 340,62 230,62 C120,62 60,50 70,30 Z', '#a8743a', { opSombra: .18 })}
      ${forma('M150,26 C146,-30 180,-56 230,-56 C280,-56 314,-30 310,26 C280,36 180,36 150,26 Z', '#a8743a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M150,10 C190,22 270,22 310,10 L310,26 C270,38 190,38 150,26 Z" fill="#5a3a1c"/>' })}`,
  },
  ornitorrinca: {
    color: `#7a5a44`,
    arriba: 45,
    detras: `
      <!-- cola de castor -->
      ${forma('M170,410 C150,440 160,474 210,474 C260,474 270,440 250,410 Z', '#5a4030', { opSombra: .2, dentro: '<path d="M180,430 l60,30 M180,460 l60,-30 M196,420 l30,50" stroke="#3a2a1e" stroke-width="3" opacity=".6"/>' })}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#7a5a44', { opSombra: .18 })}
      ${forma('M210,300 C250,300 272,336 268,384 C264,426 240,444 210,444 C180,444 156,426 152,384 C148,336 170,300 210,300 Z', '#b89a7a', { opSombra: .1 })}
      <!-- pies de nadar -->
      <path d="M120,448 C100,452 90,470 100,474 L160,474 C166,462 150,446 120,448 Z" fill="#3a3a44" ${L4}/><path d="M300,448 C320,452 330,470 320,474 L260,474 C254,462 270,446 300,448 Z" fill="#3a3a44" ${L4}/>
      ${forma('M100,300 C66,320 58,360 72,392 C92,388 108,366 114,338 Z', '#7a5a44', { opSombra: .18 })}
      ${forma('M320,300 C354,320 362,360 348,392 C328,388 312,366 306,338 Z', '#7a5a44', { opSombra: .18 })}`,
    delante: `
      <!-- capucha parda y pico de pato -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#7a5a44', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      ${forma('M184,-30 C200,-44 260,-44 276,-30 C296,-6 280,22 230,22 C180,22 164,-6 184,-30 Z', '#3a3a44', { opSombra: .2, dentro: '<circle cx="216" cy="-22" r="4" fill="#151515"/><circle cx="244" cy="-22" r="4" fill="#151515"/><path d="M190,2 C210,12 250,12 270,2" fill="none" stroke="#151515" stroke-width="3" opacity=".5"/>' })}
      <circle cx="190" cy="-42" r="6" fill="#151515"/><circle cx="270" cy="-42" r="6" fill="#151515"/>`,
  },
  cangura: {
    color: `#c8693a`,
    arriba: 150,
    detras: `
      <!-- la cola, gorda -->
      <path d="M280,430 C330,438 366,426 374,396" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/><path d="M280,430 C330,438 366,426 374,396" fill="none" stroke="#c8693a" stroke-width="30" stroke-linecap="round"/>
      <!-- patas largas de saltar -->
      <path d="M120,440 C90,446 60,458 66,468 L170,468 C176,456 150,438 120,440 Z" fill="#c8693a" ${L4}/><path d="M300,440 C330,446 360,458 354,468 L250,468 C244,456 270,438 300,440 Z" fill="#c8693a" ${L4}/>
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#c8693a', { opSombra: .16 })}
      ${forma('M210,280 C254,280 280,326 276,380 C272,428 244,446 210,446 C176,446 148,428 144,380 C140,326 166,280 210,280 Z', '#f0d8b8', { opSombra: .1 })}
      <!-- la bolsa, con croquetas -->
      <g ${L4} fill="#c8862a"><ellipse cx="186" cy="372" rx="16" ry="11"/><ellipse cx="214" cy="366" rx="16" ry="11"/><ellipse cx="240" cy="374" rx="16" ry="11"/></g>
      ${forma('M150,376 C180,392 240,392 270,376 C272,420 248,444 210,444 C172,444 148,420 150,376 Z', '#e8c8a0', { opSombra: .12 })}
      ${miembro([[130, 296], [104, 318], [116, 344]], 34, 28, '#c8693a', { opSombra: .16 })}
      ${patita(118, 346, 18, 30)}
      ${miembro([[290, 296], [316, 318], [304, 344]], 34, 28, '#c8693a', { lado: 1, opSombra: .16 })}
      ${patita(302, 346, 18, -30)}`,
    delante: `
      <!-- capucha con orejas largas -->
      ${forma('M164,-30 C140,-80 136,-126 150,-140 C172,-120 190,-80 196,-40 Z', '#c8693a', { opSombra: .16, dentro: '<path d="M164,-50 C152,-84 150,-112 156,-124 C168,-108 178,-80 182,-52 Z" fill="#f0c0b0"/>' })}
      ${forma('M296,-30 C320,-80 324,-126 310,-140 C288,-120 270,-80 264,-40 Z', '#c8693a', { opSombra: .16, dentro: '<path d="M296,-50 C308,-84 310,-112 304,-124 C292,-108 282,-80 278,-52 Z" fill="#f0c0b0"/>' })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8693a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}`,
  },
  // ---------- Madagascar ----------
  mango: {
    color: `#f2a032`,
    arriba: 55,
    detras: `
      ${piernas('#4f8a5a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- camiseta verde -->
      ${forma(TORSO, '#4f8a5a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- el mango, enorme, abrazado -->
      ${forma('M210,270 C270,262 316,300 312,356 C308,412 262,440 208,438 C154,436 112,404 112,352 C112,304 154,276 210,270 Z', '#f2a032', { opSombra: .14, dentro: '<path d="M112,352 C112,304 154,276 210,270 C180,300 170,380 208,438 C154,436 112,404 112,352 Z" fill="#e8642f" opacity=".7"/><path d="M250,300 q30,20 30,60" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".5"/>' })}
      <path d="M210,270 C206,256 212,246 222,242" fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round"/>
      <path d="M222,244 C250,226 282,236 290,256 C262,266 236,262 222,244 Z" fill="#5a9a52" ${L4}/>
      ${miembro([[124, 300], [100, 340], [130, 372]], 38, 30, '#151515', { opSombra: .18 })}
      ${patita(134, 374, 20, 60)}
      ${miembro([[296, 300], [320, 340], [290, 372]], 38, 30, '#151515', { lado: 1, opSombra: .18 })}
      ${patita(286, 374, 20, -60)}`,
    delante: ``,
  },
  camaleona: {
    color: `#5aa84a`,
    arriba: 100,
    detras: `
      <!-- la cola, enroscada -->
      <path d="M300,420 C360,430 400,400 392,360 C386,330 350,326 342,350 C338,366 352,376 362,368" fill="none" stroke="#151515" stroke-width="30" stroke-linecap="round"/><path d="M300,420 C360,430 400,400 392,360 C386,330 350,326 342,350 C338,366 352,376 362,368" fill="none" stroke="#5aa84a" stroke-width="21" stroke-linecap="round"/>
      ${piernas('#5aa84a', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#5aa84a', { opSombra: .16, dentro: '<path d="M120,300 q90,-30 180,0 M104,350 q106,-30 212,0 M110,400 q100,-30 200,0" fill="none" stroke="#f2d23a" stroke-width="9" opacity=".8"/><circle cx="160" cy="330" r="7" fill="#e8642f"/><circle cx="250" cy="372" r="7" fill="#e8642f"/><circle cx="200" cy="420" r="7" fill="#e8642f"/>' })}
      ${miembro([[130, 300], [98, 326], [100, 358]], 38, 30, '#5aa84a', { opSombra: .16 })}
      ${patita(100, 362, 20, 20)}
      ${miembro([[290, 300], [322, 326], [320, 358]], 38, 30, '#5aa84a', { lado: 1, opSombra: .16 })}
      ${patita(320, 362, 20, -20)}`,
    delante: `
      <!-- capucha verde con cresta y dos ojos saltones, cada uno a lo suyo -->
      ${forma('M196,-44 C206,-84 254,-84 264,-44 Z', '#3f8a3a', { opSombra: .16 })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#5aa84a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <circle cx="158" cy="-10" r="30" fill="#7ac85a" ${L4}/><circle cx="148" cy="-16" r="9" fill="#151515"/>
      <circle cx="304" cy="-10" r="30" fill="#7ac85a" ${L4}/><circle cx="316" cy="-2" r="9" fill="#151515"/>`,
  },
  ayeaye: {
    color: `#4a4048`,
    arriba: 85,
    detras: `
      <!-- cola de plumero -->
      <path d="M300,430 C350,440 392,410 390,350" fill="none" stroke="#151515" stroke-width="46" stroke-linecap="round"/><path d="M300,430 C350,440 392,410 390,350" fill="none" stroke="#4a4048" stroke-width="36" stroke-linecap="round"/>
      ${piernas('#4a4048', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#4a4048', { opSombra: .2 })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#8a8088', { opSombra: .12 })}
      ${miembro([[130, 300], [98, 326], [100, 358]], 38, 30, '#4a4048', { opSombra: .2 })}
      ${patita(100, 362, 20, 20)}
      <!-- el dedo largo, dando golpecitos -->
      ${miembro([[290, 300], [330, 300], [352, 272]], 38, 30, '#4a4048', { lado: 1, opSombra: .2 })}
      <path d="M356,262 L372,180" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M356,262 L372,180" stroke="#8a8088" stroke-width="6" stroke-linecap="round"/>
      ${patita(354, 266, 20, -30)}
      <path d="M384,170 l12,-8 M388,186 l14,0 M378,158 l6,-12" stroke="#f2a032" stroke-width="4" stroke-linecap="round"/>`,
    delante: `
      <!-- capucha oscura con orejas enormes -->
      ${forma('M168,-20 C120,-50 96,-100 116,-130 C160,-120 190,-80 200,-36 Z', '#4a4048', { opSombra: .2, dentro: '<path d="M164,-36 C134,-60 120,-94 130,-112 C158,-100 178,-72 186,-44 Z" fill="#c8a8a0"/>' })}
      ${forma('M292,-20 C340,-50 364,-100 344,-130 C300,-120 270,-80 260,-36 Z', '#4a4048', { opSombra: .2, dentro: '<path d="M296,-36 C326,-60 340,-94 330,-112 C302,-100 282,-72 274,-44 Z" fill="#c8a8a0"/>' })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#4a4048', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .2 })}
      <circle cx="194" cy="-18" r="13" fill="#f2a032" ${L4}/><circle cx="266" cy="-18" r="13" fill="#f2a032" ${L4}/><circle cx="194" cy="-18" r="5" fill="#151515"/><circle cx="266" cy="-18" r="5" fill="#151515"/>`,
  },
  baobab: {
    color: `#8a5a48`,
    arriba: 165,
    detras: `
      ${piesPerro(458, 22)}
      <!-- el tronco, gordísimo -->
      ${forma('M110,250 C150,240 270,240 310,250 C336,320 340,400 322,462 L98,462 C80,400 84,320 110,250 Z', '#8a5a48', { opSombra: .18, dentro: '<path d="M150,270 q-10,90 4,180 M210,262 q6,100 0,196 M270,270 q10,90 -4,180" fill="none" stroke="#5a3a2c" stroke-width="6" stroke-linecap="round" opacity=".6"/>' })}
      <!-- dos agujeros para las patas -->
      ${miembro([[124, 320], [84, 330], [66, 360]], 36, 28, '#151515', { opSombra: .18 })}
      ${patita(64, 364, 18, 30)}
      ${miembro([[296, 320], [336, 330], [354, 360]], 36, 28, '#151515', { lado: 1, opSombra: .18 })}
      ${patita(356, 364, 18, -30)}`,
    delante: `
      <!-- arriba, las ramas que parecen raíces -->
      <g fill="none" stroke-linecap="round"><path d="M180,-40 C160,-70 130,-80 104,-76 M200,-46 C196,-80 180,-104 160,-116 M230,-50 L230,-120 M260,-46 C264,-80 280,-104 300,-116 M280,-40 C300,-70 330,-80 356,-76" stroke="#151515" stroke-width="20"/><path d="M180,-40 C160,-70 130,-80 104,-76 M200,-46 C196,-80 180,-104 160,-116 M230,-50 L230,-120 M260,-46 C264,-80 280,-104 300,-116 M280,-40 C300,-70 330,-80 356,-76" stroke="#8a5a48" stroke-width="12"/></g>
      <g fill="#5a9a52" ${L4}><circle cx="100" cy="-80" r="13"/><circle cx="158" cy="-122" r="13"/><circle cx="230" cy="-128" r="13"/><circle cx="302" cy="-122" r="13"/><circle cx="360" cy="-80" r="13"/></g>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#8a5a48', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}`,
  },
  piragua: {
    color: `#d8a84a`,
    arriba: 60,
    detras: `
      <!-- el remo -->
      <path d="M356,150 L330,420" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M356,150 L330,420" stroke="#a8743a" stroke-width="8" stroke-linecap="round"/>
      <path d="M322,400 C306,430 310,470 326,474 C346,472 354,432 342,402 Z" fill="#a8743a" ${L4}/>
      <!-- camisa clara -->
      ${forma(TORSO, '#f4ead8', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,330 h228 M96,350 h228" stroke="#b04a3a" stroke-width="7"/>' })}
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#f4ead8', { opSombra: .14 })}
      ${patita(100, 360, 20, 20)}
      ${miembro([[290, 292], [326, 296], [344, 270]], 40, 32, '#f4ead8', { lado: 1, opSombra: .14 })}
      ${patita(346, 266, 20, -40)}
      <!-- la piragua, con su balancín -->
      ${forma('M40,400 C100,420 300,420 366,400 C350,450 290,468 206,468 C120,468 60,450 40,400 Z', '#a8743a', { opSombra: .18, dentro: '<path d="M60,424 C120,440 290,440 350,424" fill="none" stroke="#5a3a1c" stroke-width="5" opacity=".6"/>' })}
      <path d="M30,470 L130,470" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M30,470 L130,470" stroke="#d8a84a" stroke-width="8" stroke-linecap="round"/><path d="M60,470 L84,430 M110,470 L120,436" stroke="#151515" stroke-width="5"/>`,
    delante: `
      <!-- sombrero de paja -->
      ${forma('M84,34 C120,10 340,10 376,34 C384,54 330,66 230,66 C130,66 76,54 84,34 Z', '#e8c86a', { opSombra: .16 })}
      ${forma('M156,26 C152,-24 184,-48 230,-48 C276,-48 308,-24 304,26 C276,36 184,36 156,26 Z', '#e8c86a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16, dentro: '<path d="M156,10 C190,22 270,22 304,10 L304,26 C270,38 190,38 156,26 Z" fill="#b04a3a"/>' })}`,
  },
  maki: {
    color: `#a8a8a4`,
    arriba: 95,
    detras: `
      <!-- la cola, larguísima, a rayas y bien alta -->
      <path d="M300,430 C372,420 404,340 392,240 C384,170 360,120 330,96" fill="none" stroke="#151515" stroke-width="42" stroke-linecap="round"/>
      <path d="M300,430 C372,420 404,340 392,240 C384,170 360,120 330,96" fill="none" stroke="#f4f4f0" stroke-width="32" stroke-linecap="round"/>
      <path d="M300,430 C372,420 404,340 392,240 C384,170 360,120 330,96" fill="none" stroke="#2a2a30" stroke-width="32" stroke-dasharray="22 24"/>
      ${piernas('#a8a8a4', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#a8a8a4', { opSombra: .16 })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#f4f4f0', { opSombra: .1 })}
      ${miembro([[130, 300], [98, 326], [100, 358]], 38, 30, '#a8a8a4', { opSombra: .16 })}
      ${patita(100, 362, 20, 20)}
      ${miembro([[290, 300], [318, 326], [316, 358]], 38, 30, '#a8a8a4', { lado: 1, opSombra: .16 })}
      ${patita(316, 362, 20, -20)}`,
    delante: `
      <!-- capucha blanca con orejas, coronilla gris y antifaz -->
      ${forma('M150,-10 L128,-62 L186,-40 Z', '#f4f4f0', { opSombra: .1 })}
      ${forma('M310,-10 L332,-62 L274,-40 Z', '#f4f4f0', { opSombra: .1 })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f4f4f0', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .1, dentro: '<path d="M160,-40 C200,-58 260,-58 300,-40 L290,-16 C260,-30 200,-30 170,-16 Z" fill="#a8a8a4"/>' })}
      <path d="M166,8 C176,-18 214,-18 222,6 C212,28 176,30 166,8 Z" fill="#2a2a30"/><path d="M238,6 C246,-18 284,-18 294,8 C284,30 248,28 238,6 Z" fill="#2a2a30"/>
      <circle cx="194" cy="6" r="9" fill="#f2a032"/><circle cx="266" cy="6" r="9" fill="#f2a032"/><circle cx="194" cy="6" r="4" fill="#151515"/><circle cx="266" cy="6" r="4" fill="#151515"/>`,
  },
  // ---------- Sudáfrica ----------
  fotografa: {
    color: `#b8a070`,
    arriba: 60,
    detras: `
      ${piernas('#8a7448', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- chaleco de bolsillos sobre camisa clara -->
      ${forma(TORSO, '#f2e2c4', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M104,262 C130,250 170,250 186,262 L186,440 C150,446 116,440 100,428 C92,370 94,310 104,262 Z', '#b8a070', { opSombra: .16, dentro: '<rect x="112" y="350" width="56" height="50" rx="6" fill="#a08858" stroke="#151515" stroke-width="5"/><path d="M112,366 h56" stroke="#151515" stroke-width="5"/>' })}
      ${forma('M316,262 C290,250 250,250 234,262 L234,440 C270,446 304,440 320,428 C328,370 326,310 316,262 Z', '#b8a070', { opSombra: .16, dentro: '<rect x="252" y="350" width="56" height="50" rx="6" fill="#a08858" stroke="#151515" stroke-width="5"/><path d="M252,366 h56" stroke="#151515" stroke-width="5"/>' })}
      ${miembro([[124, 300], [110, 340], [160, 352]], 38, 30, '#f2e2c4', { opSombra: .14 })}
      ${patita(164, 352, 20, 80)}
      ${miembro([[296, 300], [310, 340], [260, 352]], 38, 30, '#f2e2c4', { lado: 1, opSombra: .14 })}
      ${patita(256, 352, 20, -80)}
      <!-- la cámara, colgada -->
      <path d="M150,250 C170,290 190,300 210,310 C230,300 250,290 270,250" fill="none" stroke="#151515" stroke-width="7"/>
      ${forma('M160,300 h100 a10,10 0 0 1 10,10 v54 a10,10 0 0 1 -10,10 h-100 a10,10 0 0 1 -10,-10 v-54 a10,10 0 0 1 10,-10 Z', '#3a3a40', { opSombra: .2 })}
      <rect x="176" y="288" width="34" height="14" rx="4" fill="#3a3a40" ${L4}/>
      <circle cx="210" cy="338" r="26" fill="#6a8aa0" ${L4}/><circle cx="210" cy="338" r="13" fill="#151515"/><circle cx="203" cy="331" r="5" fill="#fff" opacity=".8"/>`,
    delante: `
      <!-- sombrero de ala ancha -->
      ${forma('M84,34 C120,10 340,10 376,34 C384,54 330,66 230,66 C130,66 76,54 84,34 Z', '#b8a070', { opSombra: .16 })}
      ${forma('M156,26 C152,-24 184,-48 230,-48 C276,-48 308,-24 304,26 C276,36 184,36 156,26 Z', '#b8a070', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16, dentro: '<path d="M156,10 C190,22 270,22 304,10 L304,26 C270,38 190,38 156,26 Z" fill="#5a4426"/>' })}`,
  },
  pinguina: {
    color: `#2a2a30`,
    arriba: 60,
    detras: `
      <!-- pies de pingüino -->
      <path d="M150,452 C130,456 122,470 128,476 L188,476 C190,464 176,452 150,452 Z" fill="#3a3a40" ${L4}/>
      <path d="M270,452 C290,456 298,470 292,476 L232,476 C230,464 244,452 270,452 Z" fill="#3a3a40" ${L4}/>
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#2a2a30', { opSombra: .2 })}
      <!-- tripa blanca con la raya negra en herradura y unas motas -->
      ${forma('M210,262 C262,262 296,316 292,380 C288,430 256,448 210,448 C164,448 132,430 128,380 C124,316 158,262 210,262 Z', '#f4f4f0', { opSombra: .1, dentro: '<path d="M150,300 C170,280 250,280 270,300 C286,340 286,400 270,436" fill="none" stroke="#2a2a30" stroke-width="13" stroke-linecap="round"/><path d="M150,300 C134,340 134,400 150,436" fill="none" stroke="#2a2a30" stroke-width="13" stroke-linecap="round"/><circle cx="196" cy="350" r="5" fill="#2a2a30"/><circle cx="230" cy="384" r="5" fill="#2a2a30"/><circle cx="204" cy="410" r="5" fill="#2a2a30"/>' })}
      <!-- aletas -->
      ${forma('M110,290 C70,320 58,376 76,408 C96,396 116,350 124,310 Z', '#2a2a30', { opSombra: .2 })}
      ${forma('M310,290 C350,320 362,376 344,408 C324,396 304,350 296,310 Z', '#2a2a30', { opSombra: .2 })}`,
    delante: `
      <!-- capucha negra con la franja blanca y la mancha rosa sobre el ojo -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#2a2a30', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .2, dentro: '<path d="M150,50 C150,-10 190,-36 230,-36 C270,-36 310,-10 310,50" fill="none" stroke="#f4f4f0" stroke-width="15"/>' })}
      <path d="M176,-2 q16,-14 32,0" fill="none" stroke="#f08a9a" stroke-width="10" stroke-linecap="round"/><path d="M252,-2 q16,-14 32,0" fill="none" stroke="#f08a9a" stroke-width="10" stroke-linecap="round"/>
      <circle cx="192" cy="14" r="7" fill="#f4f4f0"/><circle cx="268" cy="14" r="7" fill="#f4f4f0"/><circle cx="192" cy="14" r="3.500" fill="#151515"/><circle cx="268" cy="14" r="3.500" fill="#151515"/>`,
  },
  chacal: {
    color: `#c8904a`,
    arriba: 155,
    detras: `
      <!-- cola peluda con la punta negra -->
      ${forma('M296,420 C350,430 396,400 400,340 C386,330 370,340 362,360 C350,384 326,392 300,390 Z', '#c8904a', { opSombra: .16, dentro: '<path d="M372,330 C392,330 404,340 400,352 C388,350 376,344 372,330 Z" fill="#2a2a30"/>' })}
      ${piernas('#c8904a', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#c8904a', { opSombra: .16, dentro: '<path d="M88,376 C84,300 130,236 210,236 C290,236 336,300 332,376 C300,330 260,300 210,300 C160,300 120,330 88,376 Z" fill="#4a4448"/><path d="M130,300 l10,14 M170,280 l6,16 M250,280 l-6,16 M290,300 l-10,14" stroke="#d8d8d8" stroke-width="5" stroke-linecap="round"/>' })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#f2e2c4', { opSombra: .1 })}
      ${miembro([[130, 300], [98, 326], [100, 358]], 38, 30, '#c8904a', { opSombra: .16 })}
      ${patita(100, 362, 20, 20)}
      ${miembro([[290, 300], [322, 326], [320, 358]], 38, 30, '#c8904a', { lado: 1, opSombra: .16 })}
      ${patita(320, 362, 20, -20)}`,
    delante: `
      <!-- capucha con orejas grandes de punta -->
      ${forma('M150,0 C130,-60 136,-120 152,-146 C180,-120 200,-70 202,-36 Z', '#c8904a', { opSombra: .16, dentro: '<path d="M158,-20 C146,-60 150,-100 156,-120 C172,-100 184,-66 188,-40 Z" fill="#f2c8a8"/>' })}
      ${forma('M310,0 C330,-60 324,-120 308,-146 C280,-120 260,-70 258,-36 Z', '#c8904a', { opSombra: .16, dentro: '<path d="M302,-20 C314,-60 310,-100 304,-120 C288,-100 276,-66 272,-40 Z" fill="#f2c8a8"/>' })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8904a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16, dentro: '<path d="M170,-44 C200,-58 260,-58 290,-44 L280,-10 C250,-24 210,-24 180,-10 Z" fill="#4a4448"/>' })}`,
  },
  protea: {
    color: `#e8789a`,
    arriba: 150,
    detras: `
      <!-- pétalos de detrás -->
      <g ${L4}>${[-66,-44,-22,0,22,44,66].map(a => `<path d="M230,40 C200,-30 212,-90 230,-112 C248,-90 260,-30 230,40 Z" fill="#e8789a" transform="rotate(${a} 230 60)"/>`).join('')}</g>
      ${piernas('#5a8a4a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- cuerpo verde, de tallo, con dos hojas -->
      ${forma(TORSO, '#5a8a4a', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M110,330 C60,320 30,350 28,392 C70,400 104,380 118,350 Z', '#6aa056', { opSombra: .16 })}
      ${forma('M310,330 C360,320 390,350 392,392 C350,400 316,380 302,350 Z', '#6aa056', { opSombra: .16 })}
      ${miembro([[130, 292], [110, 322], [130, 356]], 40, 32, '#5a8a4a', { opSombra: .18 })}
      ${patita(132, 360, 20, 40)}
      ${miembro([[290, 292], [310, 322], [290, 356]], 40, 32, '#5a8a4a', { lado: 1, opSombra: .18 })}
      ${patita(288, 360, 20, -40)}`,
    delante: `
      <!-- pétalos de delante, más cortos y claros -->
      <g ${L4}>${[-55,-33,-11,11,33,55].map(a => `<path d="M230,40 C208,-4 216,-50 230,-68 C244,-50 252,-4 230,40 Z" fill="#f4a8bc" transform="rotate(${a} 230 60)"/>`).join('')}</g>
      ${forma('M140,58 C140,10 180,-20 230,-20 C280,-20 320,10 320,58 C290,40 170,40 140,58 Z', '#f2e2c4', { opSombra: .12 })}`,
  },
  celacanta: {
    color: `#3a5a9a`,
    arriba: 115,
    detras: `
      <!-- cola de tres lóbulos -->
      ${forma('M300,380 C340,360 380,340 404,350 C392,372 392,392 404,414 C380,424 340,420 300,410 Z', '#3a5a9a', { opSombra: .18 })}
      <path d="M396,372 C412,374 418,382 418,382 C418,382 412,390 396,392 Z" fill="#3a5a9a" ${L4}/>
      ${piesPerro(458, 22)}
      <!-- cuerpo de pez, azul con lunares blancos -->
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#3a5a9a', { opSombra: .18, dentro: '<g fill="#e8eef8"><circle cx="140" cy="320" r="9"/><circle cx="180" cy="290" r="7"/><circle cx="250" cy="300" r="10"/><circle cx="290" cy="340" r="8"/><circle cx="130" cy="390" r="8"/><circle cx="200" cy="360" r="11"/><circle cx="260" cy="400" r="9"/><circle cx="180" cy="424" r="7"/><circle cx="300" cy="410" r="6"/></g>' })}
      <!-- aletas con su muñón, que es lo raro de este pez -->
      ${forma('M110,330 C74,330 50,350 40,384 C62,396 96,388 116,362 Z', '#4a6ab0', { opSombra: .18 })}
      ${forma('M310,330 C346,330 370,350 380,384 C358,396 324,388 304,362 Z', '#4a6ab0', { opSombra: .18 })}
      ${forma('M150,440 C140,456 140,470 150,478 C166,474 176,460 174,444 Z', '#4a6ab0', { opSombra: .18 })}
      ${forma('M270,440 C280,456 280,470 270,478 C254,474 244,460 246,444 Z', '#4a6ab0', { opSombra: .18 })}`,
    delante: `
      <!-- capucha azul con aleta arriba y lunares -->
      ${forma('M200,-40 C196,-84 214,-104 236,-110 C252,-90 262,-64 262,-40 Z', '#4a6ab0', { opSombra: .18 })}
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#3a5a9a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<g fill="#e8eef8"><circle cx="180" cy="-10" r="8"/><circle cx="240" cy="-26" r="7"/><circle cx="290" cy="0" r="9"/><circle cx="210" cy="16" r="6"/></g>' })}`,
  },
  centinela: {
    color: `#d8b888`,
    arriba: 70,
    detras: `
      <!-- la cola, apoyada en el suelo: el tercer pie -->
      <path d="M290,440 C330,470 380,470 404,450" fill="none" stroke="#151515" stroke-width="26" stroke-linecap="round"/><path d="M290,440 C330,470 380,470 404,450" fill="none" stroke="#d8b888" stroke-width="17" stroke-linecap="round"/><path d="M392,458 L404,450" stroke="#3a2a1c" stroke-width="17" stroke-linecap="round"/>
      ${piernas('#d8b888', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      <!-- cuerpo largo y derecho -->
      ${forma('M210,236 C276,236 312,296 310,372 C308,436 270,456 210,456 C150,456 112,436 110,372 C108,296 144,236 210,236 Z', '#d8b888', { opSombra: .16, dentro: '<path d="M120,330 h180 M116,362 h188 M118,394 h184" stroke="#b89868" stroke-width="7" opacity=".7"/>' })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#f2e2c4', { opSombra: .1 })}
      <!-- las manos, recogidas delante -->
      ${miembro([[138, 296], [124, 334], [168, 352]], 36, 28, '#d8b888', { opSombra: .16 })}
      ${patita(172, 356, 18, 90)}
      ${miembro([[282, 296], [296, 334], [252, 352]], 36, 28, '#d8b888', { lado: 1, opSombra: .16 })}
      ${patita(248, 356, 18, -90)}`,
    delante: `
      <!-- capucha color arena con orejitas oscuras y antifaz -->
      <path d="M146,6 C128,-4 124,-22 134,-34 C150,-30 160,-16 160,0 Z" fill="#3a2a1c" ${L4}/>
      <path d="M314,6 C332,-4 336,-22 326,-34 C310,-30 300,-16 300,0 Z" fill="#3a2a1c" ${L4}/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#d8b888', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <path d="M166,10 C176,-14 212,-14 222,8 C212,30 176,30 166,10 Z" fill="#3a2a1c"/><path d="M238,8 C248,-14 284,-14 294,10 C284,30 248,30 238,8 Z" fill="#3a2a1c"/>
      <circle cx="194" cy="8" r="7" fill="#fff"/><circle cx="266" cy="8" r="7" fill="#fff"/><circle cx="194" cy="8" r="3.500" fill="#151515"/><circle cx="266" cy="8" r="3.500" fill="#151515"/>`,
  },
  // ---------- Kenia ----------
  corredora: {
    color: `#d83a2a`,
    arriba: 20,
    detras: `
      ${piernas('#1e5234', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- camiseta de tirantes roja, con el dorsal -->
      ${forma(TORSO, '#d83a2a', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,400 h230 v20 h-230 Z" fill="#1e5234"/>' })}
      <rect x="158" y="306" width="104" height="80" rx="6" fill="#fffdf4" ${L4}/>
      <circle cx="168" cy="316" r="3.500" fill="#151515"/><circle cx="252" cy="316" r="3.500" fill="#151515"/><circle cx="168" cy="376" r="3.500" fill="#151515"/><circle cx="252" cy="376" r="3.500" fill="#151515"/>
      <path d="M196,334 L214,320 L214,374" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      ${miembro([[122, 296], [96, 336], [118, 380]], 36, 30, '#2e2e34', { opSombra: .2 })}
      ${patita(120, 386, 20, 20)}
      ${miembro([[298, 296], [330, 320], [340, 270]], 36, 30, '#2e2e34', { lado: 1, opSombra: .2 })}
      ${patita(342, 262, 20, 180)}`,
    delante: `
      <!-- cinta del pelo -->
      <path d="M146,54 C176,26 284,26 314,54" fill="none" stroke="#151515" stroke-width="26" stroke-linecap="round"/>
      <path d="M146,54 C176,26 284,26 314,54" fill="none" stroke="#fffdf4" stroke-width="17" stroke-linecap="round"/>
      <path d="M172,36 C208,25 252,25 288,36" fill="none" stroke="#1e5234" stroke-width="6"/>`,
  },
  flamencarosa: {
    color: `#f08aa0`,
    arriba: 70,
    detras: `
      ${piernas('#f4a8b8', { opSombra: .14 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#f08aa0', { opSombra: .16, dentro: '<path d="M120,330 q20,14 40,0 M260,330 q20,14 40,0 M130,380 q20,14 40,0 M250,380 q20,14 40,0 M190,420 q20,12 40,0" fill="none" stroke="#d8607c" stroke-width="7" stroke-linecap="round"/>' })}
      <!-- alas, con la punta negra -->
      ${forma('M110,290 C70,320 58,376 76,408 C96,396 116,350 124,310 Z', '#f4a8b8', { opSombra: .16, dentro: '<path d="M60,380 L130,380 L130,420 L60,420 Z" fill="#2a2a30"/>' })}
      ${forma('M310,290 C350,320 362,376 344,408 C324,396 304,350 296,310 Z', '#f4a8b8', { opSombra: .16, dentro: '<path d="M290,380 L370,380 L370,420 L290,420 Z" fill="#2a2a30"/>' })}`,
    delante: `
      <!-- capucha rosa con el pico curvo, de punta negra -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f08aa0', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <circle cx="192" cy="6" r="8" fill="#fffdf4" ${L4}/><circle cx="268" cy="6" r="8" fill="#fffdf4" ${L4}/><circle cx="192" cy="6" r="3.500" fill="#151515"/><circle cx="268" cy="6" r="3.500" fill="#151515"/>
      ${forma('M210,4 C210,-18 250,-18 250,4 C250,24 242,38 230,46 C218,38 210,24 210,4 Z', '#fbe6da', { opSombra: .1, dentro: '<path d="M200,24 L260,24 L260,60 L200,60 Z" fill="#2a2a30"/>' })}`,
  },
  cebra: {
    color: `#f4f4f0`,
    arriba: 96,
    detras: `
      <!-- cola con mechón -->
      <path d="M300,420 C340,430 370,410 380,380" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M300,420 C340,430 370,410 380,380" fill="none" stroke="#f4f4f0" stroke-width="11" stroke-linecap="round"/><path d="M380,380 L388,356" stroke="#151515" stroke-width="20" stroke-linecap="round"/>
      ${piernas('#f4f4f0', { opSombra: .12, dentro: '' })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#f4f4f0', { opSombra: .12, dentro: '<path d="M80,300 C120,290 150,300 170,320 M76,344 C116,332 150,340 176,362 M80,390 C116,378 150,386 180,408 M96,432 C126,424 150,430 176,446 M340,300 C300,290 270,300 250,320 M344,344 C304,332 270,340 244,362 M340,390 C304,378 270,386 240,408 M324,432 C294,424 270,430 244,446 M190,246 L210,290 L230,246" fill="none" stroke="#2a2a30" stroke-width="13" stroke-linecap="round"/>' })}`,
    delante: `
      <!-- crin tiesa, orejas y capucha de rayas -->
      <path d="M200,-46 C200,-80 260,-80 260,-46 Z" fill="#2a2a30" ${L4}/>
      <path d="M150,2 C128,-20 124,-50 136,-70 C158,-58 172,-34 172,-8 Z" fill="#f4f4f0" ${L4}/><path d="M150,-14 C142,-30 140,-44 144,-54" fill="none" stroke="#2a2a30" stroke-width="9" stroke-linecap="round"/>
      <path d="M310,2 C332,-20 336,-50 324,-70 C302,-58 288,-34 288,-8 Z" fill="#f4f4f0" ${L4}/><path d="M310,-14 C318,-30 320,-44 316,-54" fill="none" stroke="#2a2a30" stroke-width="9" stroke-linecap="round"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f4f4f0', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .12, dentro: '<path d="M230,-50 L230,-14 M196,-44 L206,-10 M264,-44 L254,-10 M164,-26 L184,2 M296,-26 L276,2 M138,6 L166,24 M322,6 L294,24" fill="none" stroke="#2a2a30" stroke-width="12" stroke-linecap="round"/>' })}`,
  },
  tejedor: {
    color: `#f0c020`,
    arriba: 60,
    detras: `
      ${piernas('#e8a020', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#f0c020', { opSombra: .16 })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#f8dc60', { opSombra: .1 })}
      <!-- alas con plumas más oscuras -->
      ${forma('M110,290 C70,320 58,376 76,408 C96,396 116,350 124,310 Z', '#c89a18', { opSombra: .18, dentro: '<path d="M84,340 L120,350 M80,366 L114,376 M82,392 L106,398" stroke="#6a5210" stroke-width="6" stroke-linecap="round"/>' })}
      ${forma('M310,290 C350,320 362,376 344,408 C324,396 304,350 296,310 Z', '#c89a18', { opSombra: .18, dentro: '<path d="M336,340 L300,350 M340,366 L306,376 M338,392 L314,398" stroke="#6a5210" stroke-width="6" stroke-linecap="round"/>' })}
      <!-- el nido, colgando de una hierba -->
      <path d="M352,214 C356,236 350,250 352,268" fill="none" stroke="#6a8a3a" stroke-width="8" stroke-linecap="round"/>
      ${forma('M352,262 C384,262 400,290 398,322 C396,352 376,366 352,366 C328,366 308,352 306,322 C304,290 320,262 352,262 Z', '#b89858', { opSombra: .18, dentro: '<path d="M306,290 q46,-22 92,0 M304,316 q48,-22 96,0 M308,342 q44,-20 88,0 M330,266 q-14,50 4,98 M374,266 q14,50 -4,98" fill="none" stroke="#8a6e38" stroke-width="5"/>' })}
      <ellipse cx="352" cy="330" rx="15" ry="18" fill="#3a2a1c"/>`,
    delante: `
      <!-- capucha amarilla con antifaz negro y pico corto -->
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#f0c020', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <path d="M158,10 C172,-18 288,-18 302,10 C288,34 172,34 158,10 Z" fill="#2a2a30"/>
      <circle cx="194" cy="8" r="8" fill="#e84a2a"/><circle cx="266" cy="8" r="8" fill="#e84a2a"/><circle cx="194" cy="8" r="3.500" fill="#151515"/><circle cx="266" cy="8" r="3.500" fill="#151515"/>
      <path d="M214,10 L246,10 L230,42 Z" fill="#3a3a40" ${L4}/>`,
  },
  plantadora: {
    color: `#5a8a4a`,
    arriba: 60,
    detras: `
      ${piernas('#4a7a3c', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- peto verde sobre camisa clara -->
      ${forma(TORSO, '#f2e2c4', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M150,300 L270,300 L276,340 C300,350 312,380 300,414 L120,414 C108,380 120,350 144,340 Z', '#5a8a4a', { opSombra: .18, dentro: '<rect x="184" y="350" width="52" height="40" rx="6" fill="#4a7a3c" stroke="#151515" stroke-width="5"/>' })}
      <path d="M160,300 L146,250 M260,300 L274,250" stroke="#151515" stroke-width="22" stroke-linecap="round"/><path d="M160,300 L146,250 M260,300 L274,250" stroke="#5a8a4a" stroke-width="13" stroke-linecap="round"/>
      <circle cx="160" cy="304" r="7" fill="#e8c860" ${L4}/><circle cx="260" cy="304" r="7" fill="#e8c860" ${L4}/>
      <!-- el arbolito, recién plantado -->
      <path d="M318,476 q40,-26 80,0 Z" fill="#8a5a34" ${L4}/>
      <path d="M358,462 C356,440 360,424 358,406" fill="none" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M358,462 C356,440 360,424 358,406" fill="none" stroke="#6a8a3a" stroke-width="5" stroke-linecap="round"/>
      <path d="M358,418 C340,416 328,402 330,388 C348,390 358,402 358,418 Z" fill="#7ab85a" ${L4}/><path d="M358,410 C376,408 390,394 388,378 C370,380 358,394 358,410 Z" fill="#7ab85a" ${L4}/>
      <!-- la regadera -->
      ${miembro([[124, 300], [96, 336], [84, 372]], 38, 30, '#f2e2c4', { opSombra: .14 })}
      ${forma('M40,372 L112,372 L106,440 L46,440 Z', '#8ab0c8', { opSombra: .18 })}
      <path d="M44,390 L14,362" stroke="#151515" stroke-width="17" stroke-linecap="round"/><path d="M44,390 L14,362" stroke="#8ab0c8" stroke-width="8" stroke-linecap="round"/><path d="M112,384 C138,384 138,424 108,426" fill="none" stroke="#151515" stroke-width="8"/>
      ${patita(80, 368, 19, 0)}
      ${miembro([[296, 300], [310, 340], [262, 356]], 38, 30, '#f2e2c4', { lado: 1, opSombra: .14 })}
      ${patita(258, 356, 20, -80)}`,
    delante: `
      <!-- sombrero de paja -->
      ${forma('M84,34 C120,10 340,10 376,34 C384,54 330,66 230,66 C130,66 76,54 84,34 Z', '#e8c860', { opSombra: .14, dentro: '<path d="M90,44 C150,26 310,26 370,44" fill="none" stroke="#c8a040" stroke-width="5"/>' })}
      ${forma('M156,26 C152,-24 184,-48 230,-48 C276,-48 308,-24 304,26 C276,36 184,36 156,26 Z', '#e8c860', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .14, dentro: '<path d="M156,10 C190,22 270,22 304,10 L304,26 C270,38 190,38 156,26 Z" fill="#2f7048"/><path d="M162,-14 C200,-4 260,-4 298,-14 M172,-34 C205,-26 255,-26 288,-34" fill="none" stroke="#c8a040" stroke-width="5"/>' })}`,
  },
  gnu: {
    color: `#8a8a94`,
    arriba: 110,
    detras: `
      <!-- cola con mechón oscuro -->
      <path d="M300,420 C340,432 372,414 384,384" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M300,420 C340,432 372,414 384,384" fill="none" stroke="#8a8a94" stroke-width="11" stroke-linecap="round"/><path d="M384,384 L394,352" stroke="#151515" stroke-width="22" stroke-linecap="round"/>
      ${piernas('#6a6a74', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#8a8a94', { opSombra: .18, dentro: '<path d="M112,300 L118,410 M140,270 L146,440 M280,270 L274,440 M308,300 L302,410" stroke="#5c5c66" stroke-width="10" stroke-linecap="round"/>' })}
      <!-- la barba clara, por el pecho -->
      ${forma('M174,252 C190,244 230,244 246,252 C246,300 232,340 210,366 C188,340 174,300 174,252 Z', '#ecdfc0', { opSombra: .12, dentro: '<path d="M196,262 L200,320 M224,262 L220,320 M210,270 L210,344" stroke="#c8b890" stroke-width="5" stroke-linecap="round"/>' })}
      ${miembro([[122, 300], [104, 340], [112, 388]], 36, 30, '#8a8a94', { opSombra: .18 })}
      ${patita(112, 394, 19, 0)}
      ${miembro([[298, 300], [316, 340], [308, 388]], 36, 30, '#8a8a94', { lado: 1, opSombra: .18 })}
      ${patita(308, 394, 19, 0)}`,
    delante: `
      <!-- cuernos curvos: salen hacia fuera y suben -->
      <path d="M160,-10 C110,-4 70,-30 80,-84 C96,-52 122,-42 166,-44 Z" fill="#4a423c" ${L4}/>
      <path d="M300,-10 C350,-4 390,-30 380,-84 C364,-52 338,-42 294,-44 Z" fill="#4a423c" ${L4}/>
      <!-- orejas y capucha oscura con crin -->
      <path d="M140,14 C112,6 96,18 92,34 C112,42 132,38 148,28 Z" fill="#6a6a74" ${L4}/><path d="M320,14 C348,6 364,18 368,34 C348,42 328,38 312,28 Z" fill="#6a6a74" ${L4}/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#3e3e48', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .22, dentro: '<path d="M196,-52 L204,-16 M230,-54 L230,-14 M264,-52 L256,-16" stroke="#151515" stroke-width="12" stroke-linecap="round"/>' })}
      <circle cx="192" cy="12" r="7" fill="#fff"/><circle cx="268" cy="12" r="7" fill="#fff"/><circle cx="192" cy="12" r="3.500" fill="#151515"/><circle cx="268" cy="12" r="3.500" fill="#151515"/>`,
  },
  // ---------- Etiopía ----------
  jebena: {
    color: `#fffdf4`,
    arriba: 10,
    detras: `
      ${piernas('#fffdf4', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      <!-- delantal blanco con cenefa de colores -->
      ${forma(TORSO, '#fffdf4', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,384 h230 v10 h-230 Z" fill="#2f7048"/><path d="M96,394 h230 v9 h-230 Z" fill="#e8b020"/><path d="M96,403 h230 v10 h-230 Z" fill="#c8362a"/>' })}
      <!-- la jebena: barro negro, panza redonda, cuello largo, asa y pitorro -->
      <path d="M252,330 C290,322 300,362 262,372" fill="none" stroke="#151515" stroke-width="18"/><path d="M252,330 C290,322 300,362 262,372" fill="none" stroke="#3a3238" stroke-width="9"/>
      <path d="M168,352 L128,318" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M168,352 L128,318" stroke="#3a3238" stroke-width="11" stroke-linecap="round"/>
      ${forma('M196,262 L224,262 L222,316 C262,326 270,392 240,408 L180,408 C150,392 158,326 198,316 Z', '#3a3238', { opSombra: .22, luz: 'M244,340 C252,360 250,380 240,394', anchoLuz: 7 })}
      <path d="M188,262 h44" stroke="#151515" stroke-width="13" stroke-linecap="round"/><path d="M188,262 h44" stroke="#5a5058" stroke-width="5" stroke-linecap="round"/>
      ${miembro([[122, 298], [112, 350], [170, 388]], 38, 30, '#fffdf4', { opSombra: .12 })}
      ${patita(176, 394, 20, 60)}
      ${miembro([[298, 298], [312, 350], [262, 396]], 38, 30, '#fffdf4', { lado: 1, opSombra: .12 })}
      ${patita(256, 400, 20, -60)}`,
    delante: ``,
  },
  gelada: {
    color: `#8a6a48`,
    arriba: 70,
    detras: `
      ${piernas('#6a5038', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- cuerpo con melena larga -->
      ${forma('M210,232 C300,232 350,300 344,380 C338,440 290,458 210,458 C130,458 82,440 76,380 C70,300 120,232 210,232 Z', '#8a6a48', { opSombra: .18, dentro: '<path d="M96,300 q10,40 0,90 M124,270 q10,60 0,150 M296,270 q-10,60 0,150 M324,300 q-10,40 0,90 M152,430 q8,-20 0,-50 M268,430 q-8,-20 0,-50" fill="none" stroke="#6a5038" stroke-width="8" stroke-linecap="round"/>' })}
      <!-- la mancha roja del pecho, como un reloj de arena -->
      <path d="M176,278 C196,270 224,270 244,278 C236,308 226,318 222,332 C232,350 244,366 250,392 C226,404 194,404 170,392 C176,366 188,350 198,332 C194,318 184,308 176,278 Z" fill="#e0483a" ${L4}/>
      ${miembro([[122, 300], [102, 344], [116, 396]], 38, 30, '#8a6a48', { opSombra: .18 })}
      ${patita(116, 402, 19, 0)}
      ${miembro([[298, 300], [318, 344], [304, 396]], 38, 30, '#8a6a48', { lado: 1, opSombra: .18 })}
      ${patita(304, 402, 19, 0)}`,
    delante: `
      <!-- capucha de melena, con las cejas claras -->
      ${forma('M118,70 C100,-20 160,-60 230,-60 C300,-60 360,-20 342,70 C310,40 150,40 118,70 Z', '#8a6a48', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18, dentro: '<path d="M150,-30 q-10,40 0,80 M186,-52 q-6,30 0,60 M274,-52 q6,30 0,60 M310,-30 q10,40 0,80" fill="none" stroke="#6a5038" stroke-width="8" stroke-linecap="round"/>' })}
      <path d="M170,10 q22,-18 44,0 M246,10 q22,-18 44,0" fill="none" stroke="#ecdcc0" stroke-width="10" stroke-linecap="round"/>`,
  },
  palomitas: {
    color: `#e8b020`,
    arriba: 10,
    detras: `
      ${piernas('#2f7048', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#e8b020', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- el cuenco, lleno hasta arriba -->
      <g fill="#fffdf0" stroke="#151515" stroke-width="5"><circle cx="150" cy="322" r="20"/><circle cx="184" cy="306" r="22"/><circle cx="222" cy="300" r="23"/><circle cx="258" cy="310" r="21"/><circle cx="284" cy="326" r="18"/><circle cx="170" cy="334" r="18"/><circle cx="206" cy="328" r="20"/><circle cx="244" cy="332" r="19"/></g>
      <g fill="#f0d890"><circle cx="186" cy="304" r="6"/><circle cx="224" cy="298" r="6"/><circle cx="256" cy="312" r="5"/><circle cx="206" cy="330" r="5"/></g>
      ${forma('M118,336 L302,336 C302,400 262,426 210,426 C158,426 118,400 118,336 Z', '#b8623a', { opSombra: .2, dentro: '<path d="M110,352 h200 M110,366 h200" stroke="#fffdf0" stroke-width="5" opacity=".8"/>' })}
      ${miembro([[122, 298], [100, 350], [128, 384]], 38, 30, '#e8b020', { opSombra: .14 })}
      ${patita(130, 388, 20, 40)}
      ${miembro([[298, 298], [320, 350], [292, 384]], 38, 30, '#e8b020', { lado: 1, opSombra: .14 })}
      ${patita(290, 388, 20, -40)}`,
    delante: `
      <!-- una, en la punta de la nariz -->
      <g fill="#fffdf0" stroke="#151515" stroke-width="5"><circle cx="318" cy="118" r="13"/><circle cx="334" cy="110" r="11"/><circle cx="328" cy="126" r="10"/></g>`,
  },
  ibice: {
    color: `#a8784a`,
    arriba: 130,
    detras: `
      ${piernas('#8a5e36', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#a8784a', { opSombra: .18 })}
      ${forma('M210,290 C250,290 272,330 268,380 C264,424 240,442 210,442 C180,442 156,424 152,380 C148,330 170,290 210,290 Z', '#f0e2c8', { opSombra: .1 })}
      ${miembro([[122, 300], [104, 340], [112, 388]], 36, 30, '#a8784a', { opSombra: .18, dentro: '' })}
      ${patita(112, 394, 19, 0)}
      ${miembro([[298, 300], [316, 340], [308, 388]], 36, 30, '#a8784a', { lado: 1, opSombra: .18 })}
      ${patita(308, 394, 19, 0)}`,
    delante: `
      <!-- cuernos enormes, curvados hacia atrás, con sus anillos -->
      ${forma('M176,-30 C150,-90 100,-120 40,-104 C84,-96 116,-70 136,-14 Z', '#6a5a4a', { opSombra: .2, dentro: '<path d="M150,-70 l-14,22 M120,-92 l-12,24 M88,-104 l-8,24 M62,-108 l-4,22" stroke="#3e342a" stroke-width="7" stroke-linecap="round"/>' })}
      ${forma('M284,-30 C310,-90 360,-120 420,-104 C376,-96 344,-70 324,-14 Z', '#6a5a4a', { opSombra: .2, dentro: '<path d="M310,-70 l14,22 M340,-92 l12,24 M372,-104 l8,24 M398,-108 l4,22" stroke="#3e342a" stroke-width="7" stroke-linecap="round"/>' })}
      <path d="M140,14 C112,6 96,18 92,34 C112,42 132,38 148,28 Z" fill="#a8784a" ${L4}/><path d="M320,14 C348,6 364,18 368,34 C348,42 328,38 312,28 Z" fill="#a8784a" ${L4}/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#a8784a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .18 })}
      <circle cx="192" cy="12" r="7" fill="#fff"/><circle cx="268" cy="12" r="7" fill="#fff"/><circle cx="192" cy="12" r="3.500" fill="#151515"/><circle cx="268" cy="12" r="3.500" fill="#151515"/>`,
  },
  buscahuesos: {
    color: `#c8b080`,
    arriba: 60,
    detras: `
      ${piernas('#8a7448', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#c8b080', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 v170" stroke="#151515" stroke-width="5"/><circle cx="222" cy="300" r="5" fill="#151515"/><circle cx="222" cy="340" r="5" fill="#151515"/><rect x="130" y="330" width="52" height="44" rx="6" fill="#b89e6a" stroke="#151515" stroke-width="5"/>' })}
      <path d="M150,250 C180,274 240,274 270,250" fill="none" stroke="#d0483a" stroke-width="16" stroke-linecap="round"/>
      <!-- el hueso, recién desenterrado -->
      ${miembro([[298, 298], [326, 340], [300, 372]], 38, 30, '#c8b080', { lado: 1, opSombra: .14 })}
      <g transform="rotate(-24 300 380)"><path d="M232,372 h136" stroke="#151515" stroke-width="30" stroke-linecap="round"/><circle cx="226" cy="362" r="17" fill="#f4ecd8" stroke="#151515" stroke-width="5"/><circle cx="226" cy="390" r="17" fill="#f4ecd8" stroke="#151515" stroke-width="5"/><circle cx="374" cy="362" r="17" fill="#f4ecd8" stroke="#151515" stroke-width="5"/><circle cx="374" cy="390" r="17" fill="#f4ecd8" stroke="#151515" stroke-width="5"/><path d="M228,376 h144" stroke="#f4ecd8" stroke-width="21" stroke-linecap="round"/></g>
      ${patita(298, 378, 20, -40)}
      <!-- el pincel -->
      ${miembro([[122, 298], [96, 336], [110, 372]], 38, 30, '#c8b080', { opSombra: .14 })}
      <path d="M112,376 L60,420" stroke="#151515" stroke-width="17" stroke-linecap="round"/><path d="M112,376 L60,420" stroke="#b8623a" stroke-width="8" stroke-linecap="round"/>
      <path d="M66,414 L34,432 L44,452 L72,428 Z" fill="#ecdcb0" ${L4}/>
      ${patita(110, 374, 19, 20)}`,
    delante: `
      <!-- sombrero de explorar -->
      ${forma('M84,34 C120,10 340,10 376,34 C384,54 330,66 230,66 C130,66 76,54 84,34 Z', '#d8c498', { opSombra: .14 })}
      ${forma('M156,26 C152,-24 184,-48 230,-48 C276,-48 308,-24 304,26 C276,36 184,36 156,26 Z', '#d8c498', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .14, dentro: '<path d="M156,10 C190,22 270,22 304,10 L304,26 C270,38 190,38 156,26 Z" fill="#7a2e1e"/>' })}`,
  },
  lobaroja: {
    color: `#c8683a`,
    arriba: 110,
    detras: `
      <!-- cola de punta negra -->
      ${forma('M296,420 C350,430 396,400 400,340 C386,330 370,340 362,360 C350,384 326,392 300,390 Z', '#c8683a', { opSombra: .16, dentro: '<path d="M360,320 L410,320 L410,356 L360,350 Z" fill="#2a2a30"/>' })}
      ${piernas('#c8683a', { opSombra: .16 })}
      ${piesPerro(452, 22)}
      ${forma('M210,236 C290,236 336,300 332,376 C328,436 280,456 210,456 C140,456 92,436 88,376 C84,300 130,236 210,236 Z', '#c8683a', { opSombra: .16 })}
      <!-- el pecho blanco -->
      ${forma('M210,250 C246,250 270,300 266,372 C262,424 240,446 210,446 C180,446 158,424 154,372 C150,300 174,250 210,250 Z', '#fff6e6', { opSombra: .1 })}
      ${miembro([[122, 300], [104, 340], [112, 388]], 36, 30, '#c8683a', { opSombra: .16 })}
      ${patita(112, 394, 19, 0)}
      ${miembro([[298, 300], [316, 340], [308, 388]], 36, 30, '#c8683a', { lado: 1, opSombra: .16 })}
      ${patita(308, 394, 19, 0)}`,
    delante: `
      <!-- orejas grandes de punta y capucha roja -->
      <path d="M150,6 C124,-30 122,-74 136,-100 C166,-80 184,-44 184,-6 Z" fill="#c8683a" ${L4}/><path d="M152,-14 C142,-40 142,-62 146,-78 C160,-62 166,-40 166,-18 Z" fill="#fff6e6"/>
      <path d="M310,6 C336,-30 338,-74 324,-100 C294,-80 276,-44 276,-6 Z" fill="#c8683a" ${L4}/><path d="M308,-14 C318,-40 318,-62 314,-78 C300,-62 294,-40 294,-18 Z" fill="#fff6e6"/>
      ${forma('M130,60 C120,-14 170,-50 230,-50 C290,-50 340,-14 330,60 C300,36 160,36 130,60 Z', '#c8683a', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16 })}
      <circle cx="192" cy="12" r="7" fill="#fff"/><circle cx="268" cy="12" r="7" fill="#fff"/><circle cx="192" cy="12" r="3.500" fill="#151515"/><circle cx="268" cy="12" r="3.500" fill="#151515"/>
      <path d="M218,30 L242,30 L230,46 Z" fill="#151515"/>`,
  },
  // ---------- España: la vuelta a casa ----------
  maleta: {
    color: `#d8c8a0`,
    arriba: 10,
    detras: `
      ${piernas('#6a7a8a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#d8c8a0', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${miembro([[122, 298], [100, 340], [124, 372]], 38, 30, '#d8c8a0', { opSombra: .14 })}
      ${miembro([[298, 298], [320, 340], [296, 372]], 38, 30, '#d8c8a0', { lado: 1, opSombra: .14 })}
      <!-- la maleta, más grande que ella, llena de pegatinas -->
      <path d="M176,318 v-22 h68 v22" fill="none" stroke="#151515" stroke-width="17" stroke-linejoin="round"/><path d="M176,318 v-22 h68 v22" fill="none" stroke="#5a3a24" stroke-width="8" stroke-linejoin="round"/>
      ${forma('M92,318 h236 a14,14 0 0 1 14,14 v104 a14,14 0 0 1 -14,14 h-236 a14,14 0 0 1 -14,-14 v-104 a14,14 0 0 1 14,-14 Z', '#b8623a', { opSombra: .2, dentro: '<path d="M78,350 h264" stroke="#151515" stroke-width="5"/><rect x="120" y="318" width="20" height="132" fill="#7a3e22"/><rect x="280" y="318" width="20" height="132" fill="#7a3e22"/>' })}
      <g stroke="#151515" stroke-width="4"><circle cx="176" cy="392" r="20" fill="#e8b020"/><rect x="206" y="372" width="48" height="30" rx="4" fill="#2e6a94" transform="rotate(-8 230 387)"/><path d="M150,424 l22,-34 22,34 Z" fill="#4a7c52" transform="rotate(10 172 410)"/><rect x="216" y="412" width="40" height="26" rx="13" fill="#fff6e2" transform="rotate(6 236 425)"/><circle cx="268" cy="368" r="13" fill="#d8402e"/></g>
      <rect x="196" y="344" width="28" height="14" rx="3" fill="#e8b020" stroke="#151515" stroke-width="4"/>
      ${patita(128, 330, 20, 30)}
      ${patita(292, 330, 20, -30)}`,
    delante: ``,
  },
  medallas: {
    color: `#2e6a94`,
    arriba: 10,
    detras: `
      ${piernas('#2e6a94', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#2e6a94', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,300 h230" stroke="#fff6e2" stroke-width="12"/><path d="M96,322 h230" stroke="#fff6e2" stroke-width="5"/>' })}
      <!-- las cintas y las medallas: tantas que suena al andar -->
      <g fill="none" stroke-width="13" stroke-linejoin="round">
        <path d="M150,250 L176,352 L210,256" stroke="#d8402e"/><path d="M178,250 L226,372 L256,252" stroke="#4a7c52"/><path d="M206,250 L262,346 L276,252" stroke="#e8b020"/><path d="M160,250 L150,318" stroke="#7a4a9a"/>
      </g>
      <g stroke="#151515" stroke-width="5">
        <circle cx="150" cy="330" r="19" fill="#c8a070"/><circle cx="176" cy="366" r="23" fill="#e8b020"/><circle cx="226" cy="388" r="26" fill="#f0c030"/><circle cx="264" cy="360" r="22" fill="#d0d4d8"/>
      </g>
      <g fill="none" stroke="#a87a10" stroke-width="4"><circle cx="176" cy="366" r="13"/><circle cx="226" cy="388" r="15"/></g>
      <path d="M226,378 l4,8 9,1 -7,6 2,9 -8,-5 -8,5 2,-9 -7,-6 9,-1 Z" fill="#fff6c8"/>
      ${miembro([[122, 298], [98, 344], [110, 396]], 38, 30, '#2e6a94', { opSombra: .16 })}
      ${patita(110, 402, 19, 0)}
      ${miembro([[298, 298], [322, 344], [310, 396]], 38, 30, '#2e6a94', { lado: 1, opSombra: .16 })}
      ${patita(310, 402, 19, 0)}`,
    delante: ``,
  },
  copa: {
    color: `#b0452a`,
    arriba: 10,
    detras: `
      ${piernas('#3a3a44', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#b0452a', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- la copa, enorme, con sus asas -->
      <g fill="none" stroke-linecap="round"><path d="M148,300 C96,300 96,372 160,372" stroke="#151515" stroke-width="20"/><path d="M148,300 C96,300 96,372 160,372" stroke="#f0c030" stroke-width="10"/><path d="M272,300 C324,300 324,372 260,372" stroke="#151515" stroke-width="20"/><path d="M272,300 C324,300 324,372 260,372" stroke="#f0c030" stroke-width="10"/></g>
      ${forma('M140,280 L280,280 C280,356 250,392 222,398 L222,420 L254,426 L254,446 L166,446 L166,426 L198,420 L198,398 C170,392 140,356 140,280 Z', '#f0c030', { opSombra: .2, luz: 'M256,296 C256,340 244,366 228,380', anchoLuz: 9 })}
      <path d="M210,306 l8,17 18,2 -13,13 4,18 -17,-9 -17,9 4,-18 -13,-13 18,-2 Z" fill="#fff6c8" stroke="#a87a10" stroke-width="4" stroke-linejoin="round"/>
      ${miembro([[122, 298], [100, 350], [150, 410]], 38, 30, '#b0452a', { opSombra: .16 })}
      ${patita(156, 416, 20, 50)}
      ${miembro([[298, 298], [320, 350], [270, 410]], 38, 30, '#b0452a', { lado: 1, opSombra: .16 })}
      ${patita(264, 416, 20, -50)}`,
    delante: ``,
  },
  invicta: {
    color: `#fffdf4`,
    arriba: 40,
    detras: `
      <!-- la capa -->
      ${forma('M110,262 C60,330 50,410 70,452 L350,452 C370,410 360,330 310,262 Z', '#a8281e', { opSombra: .2 })}
      ${piernas('#fffdf4', { opSombra: .12 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#fffdf4', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,372 h230 v12 h-230 Z" fill="#e8b020"/><path d="M150,250 L270,330" stroke="#e8b020" stroke-width="12"/>' })}
      <circle cx="150" cy="262" r="15" fill="#f0c030" stroke="#151515" stroke-width="5"/>
      ${miembro([[122, 298], [98, 340], [120, 384]], 38, 30, '#fffdf4', { opSombra: .12 })}
      ${patita(122, 390, 19, 20)}
      ${miembro([[298, 298], [330, 320], [352, 280]], 38, 30, '#fffdf4', { lado: 1, opSombra: .12 })}
      ${patita(354, 274, 19, -160)}`,
    delante: `
      <!-- la corona de laurel -->
      <g fill="#4a8a4e" stroke="#151515" stroke-width="4" stroke-linejoin="round">
        <ellipse cx="138" cy="52" rx="22" ry="10" transform="rotate(-70 138 52)"/><ellipse cx="150" cy="20" rx="22" ry="10" transform="rotate(-50 150 20)"/><ellipse cx="174" cy="-4" rx="22" ry="10" transform="rotate(-30 174 -4)"/><ellipse cx="206" cy="-18" rx="22" ry="10" transform="rotate(-12 206 -18)"/>
        <ellipse cx="322" cy="52" rx="22" ry="10" transform="rotate(70 322 52)"/><ellipse cx="310" cy="20" rx="22" ry="10" transform="rotate(50 310 20)"/><ellipse cx="286" cy="-4" rx="22" ry="10" transform="rotate(30 286 -4)"/><ellipse cx="254" cy="-18" rx="22" ry="10" transform="rotate(12 254 -18)"/>
      </g>
      <circle cx="230" cy="-20" r="9" fill="#d8402e" stroke="#151515" stroke-width="4"/>`,
  },
  botijo: {
    color: `#6a8ab0`,
    arriba: 10,
    detras: `
      ${piernas('#5a4a3a', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#6a8ab0', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M96,290 h230 M96,330 h230 M96,370 h230 M96,410 h230" stroke="#fff6e2" stroke-width="5" opacity=".7"/>' })}
      <!-- el botijo: barro claro, el asa arriba, la boca ancha y el pitorro -->
      <g transform="translate(34 92) scale(.84)">
      <path d="M186,300 C186,262 234,262 234,300" fill="none" stroke="#151515" stroke-width="20"/><path d="M186,300 C186,262 234,262 234,300" fill="none" stroke="#d8a078" stroke-width="10"/>
      <path d="M150,318 L146,290 L172,290 L174,312 Z" fill="#d8a078" ${L4}/>
      <path d="M252,312 L262,284 L276,288 L270,318 Z" fill="#d8a078" ${L4}/>
      ${forma('M210,296 C270,296 296,336 290,384 C286,424 256,440 210,440 C164,440 134,424 130,384 C124,336 150,296 210,296 Z', '#d8a078', { opSombra: .2, luz: 'M266,340 C276,366 272,396 258,416', anchoLuz: 9 })}
      <path d="M270,282 q10,-14 4,-30" fill="none" stroke="#8ac8e8" stroke-width="6" stroke-linecap="round"/>
      </g>
      ${miembro([[122, 298], [100, 350], [140, 400]], 38, 30, '#6a8ab0', { opSombra: .16 })}
      ${patita(146, 404, 20, 50)}
      ${miembro([[298, 298], [320, 350], [280, 400]], 38, 30, '#6a8ab0', { lado: 1, opSombra: .16 })}
      ${patita(274, 404, 20, -50)}`,
    delante: ``,
  },
  tortilla: {
    color: `#fffdf4`,
    arriba: 10,
    detras: `
      ${piernas('#3a3a44', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- delantal de cuadros -->
      ${forma(TORSO, '#fffdf4', { sombra: TORSO_SOMBRA, opSombra: .12, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<g stroke="#d8402e" stroke-width="7" opacity=".8"><path d="M96,290 h230 M96,330 h230 M96,370 h230 M96,410 h230 M130,240 v220 M170,240 v220 M210,240 v220 M250,240 v220 M290,240 v220"/></g>' })}
      <!-- el plato y la tortilla, con un trozo de menos -->
      <ellipse cx="210" cy="372" rx="112" ry="26" fill="#fffdf4" stroke="#151515" stroke-width="5"/>
      <ellipse cx="210" cy="370" rx="84" ry="15" fill="none" stroke="#8ab0d0" stroke-width="4"/>
      ${forma('M132,338 C132,318 288,318 288,338 L288,358 C288,378 132,378 132,358 Z', '#f0c040', { opSombra: .18, dentro: '<path d="M132,338 C132,356 288,356 288,338" fill="none" stroke="#c8902a" stroke-width="5"/><g fill="#d8a030"><circle cx="170" cy="334" r="6"/><circle cx="214" cy="330" r="7"/><circle cx="252" cy="336" r="5"/></g>' })}
      <path d="M210,340 L262,318 L296,330 L296,372 L250,380 Z" fill="#fffdf4"/>
      <path d="M210,340 L262,320 M210,340 L250,378" stroke="#151515" stroke-width="5" stroke-linecap="round"/>
      <path d="M210,340 L250,378 L246,358 Z" fill="#f8dc80"/>
      ${miembro([[122, 298], [96, 344], [112, 376]], 38, 30, '#fffdf4', { opSombra: .12 })}
      ${patita(112, 380, 20, 40)}
      ${miembro([[298, 298], [324, 344], [308, 376]], 38, 30, '#fffdf4', { lado: 1, opSombra: .12 })}
      ${patita(308, 380, 20, -40)}`,
    delante: `
      <!-- una miga en el hocico: la prueba del delito -->
      <circle cx="322" cy="124" r="7" fill="#f0c040" stroke="#151515" stroke-width="4"/>`,
  },
  quijota: {
    color: `#9aa4ae`,
    arriba: 60,
    detras: `
      <!-- la lanza -->
      <path d="M352,470 L372,60" stroke="#151515" stroke-width="15" stroke-linecap="round"/><path d="M352,470 L372,60" stroke="#8a6238" stroke-width="7" stroke-linecap="round"/>
      <path d="M360,70 L376,10 L388,72 Z" fill="#d0d4d8" ${L4}/>
      ${piernas('#7a848e', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- el peto -->
      ${forma(TORSO, '#9aa4ae', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M210,250 v200" stroke="#151515" stroke-width="5"/><path d="M96,350 h230" stroke="#151515" stroke-width="5"/><g fill="#e8b020"><circle cx="130" cy="350" r="6"/><circle cx="290" cy="350" r="6"/><circle cx="210" cy="290" r="6"/></g>' })}
      ${miembro([[122, 298], [98, 344], [112, 396]], 38, 30, '#9aa4ae', { opSombra: .18 })}
      ${patita(112, 402, 19, 0)}
      ${miembro([[298, 298], [330, 330], [356, 320]], 38, 30, '#9aa4ae', { lado: 1, opSombra: .18 })}
      ${patita(360, 318, 19, -90)}`,
    delante: `
      <!-- la bacía de barbero, por casco -->
      ${forma('M56,40 C100,18 360,18 404,40 C410,56 340,66 230,66 C120,66 50,56 56,40 Z', '#d8b458', { opSombra: .16, dentro: '<path d="M84,44 C140,30 320,30 376,44" fill="none" stroke="#fff6c8" stroke-width="6" stroke-linecap="round"/><path d="M70,50 C130,62 330,62 390,50" fill="none" stroke="#8a6a1c" stroke-width="4"/>' })}
      <path d="M84,60 C92,40 124,40 132,62 Z" fill="#151515"/>
      ${forma('M158,32 C158,-8 186,-26 230,-26 C274,-26 302,-8 302,32 C276,42 184,42 158,32 Z', '#d8b458', { sombra: 'M110,-50 L184,-50 C158,-24 152,20 156,64 L110,64 Z', opSombra: .16, luz: 'M270,-8 C284,2 290,14 290,24', anchoLuz: 8 })}
      <path d="M196,-12 q10,-8 22,-8" fill="none" stroke="#fff6c8" stroke-width="7" stroke-linecap="round"/>`,
  },
  bisonte: {
    color: `#a87a4a`,
    arriba: 10,
    detras: `
      ${piernas('#7a5630', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- pieles, y un bisonte pintado como los de la cueva -->
      ${forma(TORSO, '#e8d8b8', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 10 })}
      <path d="M140,392 C132,356 150,322 190,318 C206,300 236,304 246,322 C270,322 286,340 284,362 C292,372 290,388 280,392 L272,392 L270,372 L254,380 L252,404 L240,404 L238,382 L186,384 L184,404 L172,404 L168,380 L152,372 L150,392 Z" fill="#b0452a" stroke="#3a2418" stroke-width="5" stroke-linejoin="round"/>
      <path d="M276,350 q12,-12 4,-24" fill="none" stroke="#3a2418" stroke-width="5" stroke-linecap="round"/>
      <circle cx="268" cy="356" r="3.500" fill="#3a2418"/>
      <path d="M190,318 C200,330 222,332 246,322" fill="none" stroke="#3a2418" stroke-width="5"/>
      <circle cx="306" cy="318" r="12" fill="#e8b020" stroke="#3a2418" stroke-width="4"/>
      ${miembro([[122, 298], [96, 340], [104, 392]], 38, 30, '#a87a4a', { opSombra: .18 })}
      ${patita(104, 398, 19, 0)}
      ${miembro([[298, 298], [326, 332], [330, 388]], 38, 30, '#a87a4a', { lado: 1, opSombra: .18 })}
      ${patita(330, 394, 19, 0)}
      <!-- las patas, rojas de pintura -->
      <g fill="#d8402e"><circle cx="96" cy="404" r="8"/><circle cx="110" cy="412" r="7"/><circle cx="324" cy="402" r="8"/><circle cx="338" cy="410" r="7"/></g>`,
    delante: ``,
  },
  milhuellas: {
    color: `#3e6a44`,
    arriba: 10,
    detras: `
      ${piernas('#3e6a44', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      ${forma(TORSO, '#3e6a44', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ, anchoLuz: 10 })}
      <!-- el pañuelo del viaje, con una mancha de cada sitio -->
      <path d="M136,246 C170,276 250,276 284,246 L276,290 C246,310 174,310 144,290 Z" fill="#d8402e" ${L4}/>
      <path d="M186,300 L210,340 L234,300 Z" fill="#d8402e" ${L4}/>
      <g><circle cx="166" cy="274" r="7" fill="#4a8a4e"/><circle cx="200" cy="286" r="6" fill="#c8683a"/><circle cx="232" cy="282" r="7" fill="#6a4a2a"/><circle cx="258" cy="270" r="5" fill="#f0c040"/><circle cx="210" cy="316" r="5" fill="#2e6a94"/></g>
      <!-- el pasaporte, abierto por la última hoja -->
      ${forma('M112,352 L206,340 L206,436 L112,448 Z', '#fff6e2', { opSombra: .12 })}
      ${forma('M214,340 L308,352 L308,448 L214,436 Z', '#fff6e2', { opSombra: .12 })}
      <path d="M206,338 h8 v100 h-8 Z" fill="#b0452a" stroke="#151515" stroke-width="4"/>
      <g transform="translate(142 376) scale(0.8)" fill="#2e6a94"><ellipse cx="0" cy="6" rx="9" ry="7.500"/><circle cx="-11" cy="-4" r="3.800"/><circle cx="-4" cy="-10" r="3.800"/><circle cx="4" cy="-10" r="3.800"/><circle cx="11" cy="-4" r="3.800"/></g><g transform="translate(178 410) scale(0.8)" fill="#4a8a4e"><ellipse cx="0" cy="6" rx="9" ry="7.500"/><circle cx="-11" cy="-4" r="3.800"/><circle cx="-4" cy="-10" r="3.800"/><circle cx="4" cy="-10" r="3.800"/><circle cx="11" cy="-4" r="3.800"/></g><g transform="translate(176 370) scale(0.6)" fill="#c8683a"><ellipse cx="0" cy="6" rx="9" ry="7.500"/><circle cx="-11" cy="-4" r="3.800"/><circle cx="-4" cy="-10" r="3.800"/><circle cx="4" cy="-10" r="3.800"/><circle cx="11" cy="-4" r="3.800"/></g><g transform="translate(144 422) scale(0.6)" fill="#7a4a9a"><ellipse cx="0" cy="6" rx="9" ry="7.500"/><circle cx="-11" cy="-4" r="3.800"/><circle cx="-4" cy="-10" r="3.800"/><circle cx="4" cy="-10" r="3.800"/><circle cx="11" cy="-4" r="3.800"/></g><g transform="translate(262 396) scale(1.5)" fill="#151515"><ellipse cx="0" cy="6" rx="9" ry="7.500"/><circle cx="-11" cy="-4" r="3.800"/><circle cx="-4" cy="-10" r="3.800"/><circle cx="4" cy="-10" r="3.800"/><circle cx="11" cy="-4" r="3.800"/></g>
      ${miembro([[122, 298], [92, 350], [108, 404]], 38, 30, '#3e6a44', { opSombra: .16 })}
      ${patita(108, 410, 20, 10)}
      ${miembro([[298, 298], [328, 350], [312, 404]], 38, 30, '#3e6a44', { lado: 1, opSombra: .16 })}
      ${patita(312, 410, 20, -10)}`,
    delante: ``,
  },
  lenadora: {
    color: `#b91c1c`,
    arriba: 60,
    detras: `
      ${piernas('#44403c', { opSombra: .2 })}
      ${piesPerro(452, 22)}
      <!-- camisa de cuadros -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,386 298,420 L122,420 C100,386 96,330 116,262 Z', '#b91c1c', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M150,240 L150,420 M190,240 L190,420 M230,240 L230,420 M270,240 L270,420 M100,290 L320,290 M100,330 L320,330 M100,370 L320,370" stroke="#450a0a" stroke-width="6" stroke-opacity=".55"/>' })}
      <!-- el hacha al hombro -->
      <g transform="translate(-10,0)"><path d="M322,356 L352,150" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M322,356 L352,150" stroke="#a16207" stroke-width="10" stroke-linecap="round"/>
      <path d="M338,150 L372,142 C392,160 392,196 372,214 L340,200 Z" fill="#cbd5e1" ${L4}/><path d="M374,150 C386,166 386,190 374,206" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>
      ${miembro([[290, 292], [326, 320], [316, 352]], 40, 32, '#b91c1c', { lado: 1, opSombra: .18 })}
      ${patita(312, 356, 20, -20)}
      <!-- un tarugo bajo la otra pata -->
      ${miembro([[130, 292], [98, 322], [100, 356]], 40, 32, '#b91c1c', { opSombra: .18 })}
      <g transform="translate(86,388)"><rect x="-34" y="-22" width="68" height="44" rx="12" fill="#a8743c" ${L4}/><ellipse cx="-28" cy="0" rx="10" ry="20" fill="#e7c896" ${L4}/><path d="M-28,-8 a4,8 0 1,0 .1,0" fill="none" stroke="#a8743c" stroke-width="3"/><path d="M-6,-10 L22,-10 M-2,6 L18,6" stroke="#7c4a1e" stroke-width="4" stroke-linecap="round"/></g>
      ${patita(100, 360, 20, 20)}`,
    delante: `
      <!-- gorro de piel con orejeras -->
      ${forma('M118,150 C104,96 112,40 136,22 L324,22 C348,40 356,96 342,150 C352,176 340,204 322,206 C306,196 306,120 312,60 L148,60 C154,120 154,196 138,206 C120,204 108,176 118,150 Z', '#57534e', { sombra: 'M100,22 L168,22 L160,210 L100,210 Z', opSombra: .22 })}
      ${forma('M132,40 C130,-30 180,-44 230,-44 C280,-44 330,-30 328,40 Z', '#78716c', { sombra: 'M120,-44 L186,-44 C160,-20 156,10 158,44 L120,44 Z', opSombra: .2, luz: 'M300,-24 C314,-8 318,10 318,26', anchoLuz: 6 })}
      ${forma('M126,18 C160,2 300,2 334,18 L334,58 C300,46 160,46 126,58 Z', '#a8a29e', { sombra: 'M120,44 L340,44 L340,62 L120,62 Z', opSombra: .2 })}`,
  },
  cisne: {
    color: `#fbcfe8`,
    arriba: 34,
    detras: `
      ${piernas('#fdf2f8', { opSombra: .1 })}
      <!-- zapatillas de punta, con sus cintas -->
      ${patita(166, 452, 22, 0, '#f9a8d4')}${patita(254, 452, 22, 0, '#f9a8d4')}
      <path d="M160,424 L192,408 M192,424 L160,408 M228,424 L260,408 M260,424 L228,408" stroke="#ec4899" stroke-width="4" stroke-linecap="round"/>
      <!-- el corpiño -->
      ${forma('M124,262 C156,240 264,240 296,262 C308,310 304,350 290,372 L130,372 C116,350 112,310 124,262 Z', '#fbcfe8', { sombra: TORSO_SOMBRA, opSombra: .14, luz: TORSO_LUZ, anchoLuz: 8, dentro: '<path d="M210,250 L210,372" stroke="#f472b6" stroke-width="4"/><path d="M170,262 C190,282 230,282 250,262" fill="none" stroke="#f472b6" stroke-width="5"/>' })}
      <!-- el tutú -->
      ${forma('M34,372 C90,336 330,336 386,372 C398,390 380,404 356,400 C300,388 120,388 64,400 C40,404 22,390 34,372 Z', '#fff', { sombra: 'M20,384 L400,384 L400,410 L20,410 Z', opSombra: .12, dentro: '<path d="M70,376 L60,398 M110,364 L104,390 M150,358 L148,386 M190,354 L190,384 M230,354 L230,384 M270,358 L272,386 M310,364 L316,390 M350,376 L360,398" stroke="#f9a8d4" stroke-width="4" stroke-linecap="round"/>' })}
      <!-- los brazos, en quinta -->
      ${miembro([[290, 292], [340, 262], [334, 214]], 38, 30, '#fdf2f8', { lado: 1, opSombra: .1 })}
      ${patita(334, 208, 19, -10)}
      ${miembro([[130, 292], [80, 262], [86, 214]], 38, 30, '#fdf2f8', { opSombra: .1 })}
      ${patita(86, 208, 19, 10)}`,
    delante: `
      <!-- diadema de plumas -->
      <path d="M150,30 C190,6 270,6 310,30" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/><path d="M150,30 C190,6 270,6 310,30" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
      <path d="M230,12 C214,-14 220,-36 230,-44 C240,-36 246,-14 230,12 Z" fill="#fff" ${L4}/>
      <path d="M196,16 C176,0 174,-18 180,-28 C194,-24 204,-8 196,16 Z" fill="#fff" ${L4}/><path d="M264,16 C284,0 286,-18 280,-28 C266,-24 256,-8 264,16 Z" fill="#fff" ${L4}/>
      <circle cx="230" cy="14" r="8" fill="#67e8f9" ${L4}/>`,
  },
  ajedrecista: {
    color: `#334155`,
    arriba: 40,
    detras: `
      ${piernas('#1e293b', { opSombra: .22 })}
      ${piesPerro(452, 22)}
      <!-- chaqueta, camisa y pajarita -->
      ${forma('M116,262 C150,238 270,238 304,262 C324,330 320,386 298,420 L122,420 C100,386 96,330 116,262 Z', '#334155', { sombra: TORSO_SOMBRA, opSombra: .22, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M176,244 L210,330 L244,244 Z" fill="#f8fafc"/><path d="M176,244 L210,330 L210,420 M244,244 L210,330" fill="none" stroke="#151515" stroke-width="4"/><circle cx="222" cy="360" r="5" fill="#151515"/><circle cx="222" cy="390" r="5" fill="#151515"/>' })}
      <path d="M210,262 L186,248 L186,278 Z M210,262 L234,248 L234,278 Z" fill="#b91c1c" ${L4}/><circle cx="210" cy="262" r="7" fill="#7f1d1d" ${L4}/>
      <!-- el tablero -->
      ${forma('M96,396 L324,396 L340,440 L80,440 Z', '#f1dfae', { sombra: 'M70,430 L350,430 L350,446 L70,446 Z', opSombra: .18, borde: L4, dentro: '<path d="M96,396 L153,396 L145,418 L88,418 Z M210,396 L267,396 L271,418 L210,418 Z M145,418 L210,418 L210,440 L137,440 Z M271,418 L332,418 L340,440 L275,440 Z" fill="#7c4a1e"/>' })}
      <!-- un peón en alto y la otra pata en el mentón -->
      ${miembro([[290, 292], [336, 300], [346, 258]], 40, 32, '#334155', { lado: 1, opSombra: .22 })}
      <g transform="translate(346,214) scale(.8)"><path d="M-20,34 L20,34 L12,10 C22,2 22,-14 12,-20 a17,17 0 1,0 -24,0 C-22,-14 -22,2 -12,10 Z" fill="#fafaf9" ${L4}/><path d="M-26,34 L26,34 L26,46 L-26,46 Z" fill="#fafaf9" ${L4}/></g>
      ${patita(346, 262, 20, -30)}
      ${miembro([[130, 292], [110, 330], [150, 318]], 40, 32, '#334155', { opSombra: .22 })}
      ${patita(156, 314, 20, 60)}`,
    delante: `
      <!-- gorra de plato, ladeada -->
      ${forma('M150,30 C150,-14 190,-30 236,-30 C286,-30 322,-10 318,30 Z', '#334155', { sombra: 'M140,-30 L196,-30 C176,-10 172,10 174,34 L140,34 Z', opSombra: .22, luz: 'M296,-10 C306,2 310,12 310,22', anchoLuz: 6 })}
      ${forma('M250,24 C290,14 340,22 362,44 C330,52 280,48 250,40 Z', '#1e293b', { borde: L4 })}`,
  },
  babushka: {
    color: `#7c3aed`,
    arriba: 44,
    detras: `
      ${piernas('#57534e', { opSombra: .18 })}
      ${piesPerro(452, 22)}
      <!-- vestido y delantal -->
      ${forma('M116,262 C150,238 270,238 304,262 C330,330 330,400 310,436 L110,436 C90,400 90,330 116,262 Z', '#7c3aed', { sombra: TORSO_SOMBRA, opSombra: .2, luz: TORSO_LUZ, anchoLuz: 10 })}
      ${forma('M156,300 L264,300 C272,350 270,400 262,432 L158,432 C150,400 148,350 156,300 Z', '#fef3c7', { sombra: 'M140,300 L176,300 L182,436 L140,436 Z', opSombra: .14, borde: L4, dentro: '<path d="M160,416 L260,416" stroke="#b91c1c" stroke-width="6"/><path d="M160,404 L260,404" stroke="#15803d" stroke-width="4"/>' })}
      <!-- la taza de té, con su platillo -->
      ${miembro([[290, 292], [334, 312], [330, 350]], 40, 32, '#7c3aed', { lado: 1, opSombra: .2 })}
      <g transform="translate(338,330)"><path d="M-14,-44 C-20,-56 -6,-60 -12,-74 M8,-44 C2,-56 16,-60 10,-74" fill="none" stroke="#a8a29e" stroke-width="5" stroke-linecap="round"/><path d="M22,-26 C40,-26 40,-4 22,-6" fill="none" stroke="#151515" stroke-width="12"/><path d="M22,-26 C40,-26 40,-4 22,-6" fill="none" stroke="#fff" stroke-width="5"/><path d="M-26,-36 L26,-36 L20,0 L-20,0 Z" fill="#fff" ${L4}/><path d="M-24,-26 L24,-26" stroke="#2563eb" stroke-width="5"/><ellipse cx="0" cy="4" rx="34" ry="8" fill="#fff" ${L4}/></g>
      ${patita(326, 352, 20, -10)}
      ${miembro([[130, 292], [100, 322], [116, 356]], 40, 32, '#7c3aed', { opSombra: .2 })}
      ${patita(120, 360, 20, 30)}`,
    delante: `
      <!-- pañuelo de flores, anudado bajo el hocico -->
      ${forma('M112,176 C92,40 168,-24 230,-24 C292,-24 368,40 348,176 C336,96 292,44 230,44 C168,44 124,96 112,176 Z', '#dc2626', { sombra: 'M100,-24 L176,-24 C140,30 126,100 124,180 L100,180 Z', opSombra: .2, luz: 'M316,40 C334,70 340,100 340,130', anchoLuz: 6, dentro: '<circle cx="150" cy="40" r="7" fill="#fde047"/><circle cx="150" cy="30" r="5" fill="#fff"/><circle cx="150" cy="50" r="5" fill="#fff"/><circle cx="140" cy="40" r="5" fill="#fff"/><circle cx="160" cy="40" r="5" fill="#fff"/><circle cx="230" cy="8" r="7" fill="#fde047"/><circle cx="230" cy="-2" r="5" fill="#fff"/><circle cx="230" cy="18" r="5" fill="#fff"/><circle cx="220" cy="8" r="5" fill="#fff"/><circle cx="240" cy="8" r="5" fill="#fff"/><circle cx="310" cy="40" r="7" fill="#fde047"/><circle cx="310" cy="30" r="5" fill="#fff"/><circle cx="310" cy="50" r="5" fill="#fff"/><circle cx="300" cy="40" r="5" fill="#fff"/><circle cx="320" cy="40" r="5" fill="#fff"/>' })}
      <path d="M230,248 L196,286 L226,280 Z M230,248 L264,286 L234,280 Z" fill="#dc2626" ${L4}/><circle cx="230" cy="250" r="12" fill="#b91c1c" ${L4}/>`,
  },
  cosmonauta: {
    color: `#f97316`,
    arriba: 56,
    detras: `
      ${piernas('#f97316', { opSombra: .18 })}
      ${patita(166, 452, 24, 0, '#44403c')}${patita(254, 452, 24, 0, '#44403c')}
      <!-- traje naranja con su panel -->
      ${forma('M112,262 C148,236 272,236 308,262 C330,330 326,390 302,424 L118,424 C94,390 90,330 112,262 Z', '#f97316', { sombra: TORSO_SOMBRA, opSombra: .18, luz: TORSO_LUZ, anchoLuz: 10, dentro: '<path d="M100,392 L320,392" stroke="#9a3412" stroke-width="6"/>' })}
      ${forma('M166,296 L254,296 L254,352 L166,352 Z', '#e2e8f0', { sombra: 'M160,340 L260,340 L260,356 L160,356 Z', opSombra: .16, borde: L4, dentro: '<circle cx="184" cy="314" r="7" fill="#dc2626"/><circle cx="206" cy="314" r="7" fill="#16a34a"/><circle cx="228" cy="314" r="7" fill="#2563eb"/><path d="M178,336 L242,336" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>' })}
      ${estrella(140, 300, 16, '#fde047')}
      <!-- saluda con una pata -->
      ${miembro([[290, 292], [344, 280], [356, 232]], 42, 34, '#f97316', { lado: 1, opSombra: .18 })}
      ${patita(358, 226, 22, -20, '#44403c')}
      ${miembro([[130, 292], [98, 324], [106, 360]], 42, 34, '#f97316', { opSombra: .18 })}
      ${patita(108, 366, 22, 20, '#44403c')}
      <!-- el aro del casco -->
      ${forma('M132,250 C170,232 290,232 328,250 L324,274 C290,258 170,258 136,274 Z', '#cbd5e1', { sombra: 'M126,262 L334,262 L334,278 L126,278 Z', opSombra: .2 })}`,
    delante: `
      <!-- el casco, de cristal -->
      <circle cx="236" cy="118" r="156" fill="#bae6fd" fill-opacity=".08" stroke="#151515" stroke-width="8"/>
      <circle cx="236" cy="118" r="149" fill="none" stroke="#f8fafc" stroke-width="5" stroke-opacity=".7"/>
      <path d="M318,18 C350,50 364,90 362,128" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-opacity=".85"/><path d="M296,2 L304,8" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-opacity=".85"/>`,
  },
  matrioshka: {
    color: `#dc2626`,
    arriba: 44,
    detras: `
      ${piesPerro(452, 22)}
      <!-- el cuerpo de muñeca: de una pieza, redondo y lacado -->
      ${forma('M130,250 C170,236 250,236 290,250 C350,290 372,360 352,412 C340,440 300,452 210,452 C120,452 80,440 68,412 C48,360 70,290 130,250 Z', '#dc2626', { sombra: 'M40,236 L140,236 C104,310 110,390 170,452 L40,452 Z', opSombra: .2, luz: 'M330,312 C346,344 348,380 336,408', anchoLuz: 10 })}
      ${forma('M210,290 C262,290 292,326 292,376 C292,420 258,440 210,440 C162,440 128,420 128,376 C128,326 158,290 210,290 Z', '#fef3c7', { sombra: 'M120,290 L170,290 C148,330 150,400 190,440 L120,440 Z', opSombra: .12, borde: L4, dentro: '<circle cx="210" cy="350" r="12" fill="#fde047"/><circle cx="210" cy="332" r="9" fill="#dc2626"/><circle cx="210" cy="368" r="9" fill="#dc2626"/><circle cx="192" cy="350" r="9" fill="#dc2626"/><circle cx="228" cy="350" r="9" fill="#dc2626"/><path d="M150,410 C180,426 240,426 270,410" fill="none" stroke="#15803d" stroke-width="6" stroke-linecap="round"/>' })}
      <path d="M92,330 C84,346 82,364 86,380 M328,330 C336,346 338,364 334,380" fill="none" stroke="#fde047" stroke-width="7" stroke-linecap="round"/>`,
    delante: `
      <!-- pañuelo amarillo de flores y coloretes -->
      ${forma('M112,176 C92,40 168,-24 230,-24 C292,-24 368,40 348,176 C336,96 292,44 230,44 C168,44 124,96 112,176 Z', '#fbbf24', { sombra: 'M100,-24 L176,-24 C140,30 126,100 124,180 L100,180 Z', opSombra: .2, luz: 'M316,40 C334,70 340,100 340,130', anchoLuz: 6, dentro: '<circle cx="150" cy="40" r="7" fill="#dc2626"/><circle cx="150" cy="30" r="5" fill="#fff"/><circle cx="150" cy="50" r="5" fill="#fff"/><circle cx="140" cy="40" r="5" fill="#fff"/><circle cx="160" cy="40" r="5" fill="#fff"/><circle cx="230" cy="8" r="7" fill="#dc2626"/><circle cx="230" cy="-2" r="5" fill="#fff"/><circle cx="230" cy="18" r="5" fill="#fff"/><circle cx="220" cy="8" r="5" fill="#fff"/><circle cx="240" cy="8" r="5" fill="#fff"/><circle cx="310" cy="40" r="7" fill="#dc2626"/><circle cx="310" cy="30" r="5" fill="#fff"/><circle cx="310" cy="50" r="5" fill="#fff"/><circle cx="300" cy="40" r="5" fill="#fff"/><circle cx="320" cy="40" r="5" fill="#fff"/>' })}
      <path d="M230,248 L198,282 L226,276 Z M230,248 L262,282 L234,276 Z" fill="#fbbf24" ${L4}/><circle cx="230" cy="250" r="12" fill="#f59e0b" ${L4}/>
      <circle cx="150" cy="168" r="15" fill="#fb7185" fill-opacity=".75"/><circle cx="310" cy="168" r="15" fill="#fb7185" fill-opacity=".75"/>`,
  },
  // ---------- La corte del «Solitario del café» (2026-12-28): solo para la baraja; van a wwwroot/img/solitario/, no son Briskas del Salón ----------
  sota: {
    color: `#f8fafc`,
    detras: `
      ${piernas('#1f2937')}
      ${piesPerro()}
      <!-- camisa blanca, chaleco negro y delantal largo de camarero de París -->
      ${forma(TORSO, '#f8fafc', { sombra: TORSO_SOMBRA, opSombra: .16, luz: TORSO_LUZ })}
      ${forma('M122,262 C140,250 168,246 184,250 L204,340 L190,402 L130,402 C108,374 104,316 122,262 Z', '#1f2937', { luz: 'M128,290 C120,320 122,350 130,376', anchoLuz: 5, colorLuz: '#9ca3af', opLuz: .5 })}
      ${forma('M298,262 C280,250 252,246 236,250 L216,340 L230,402 L290,402 C312,374 316,316 298,262 Z', '#1f2937', { luz: 'M296,290 C306,320 304,350 294,376', anchoLuz: 5, colorLuz: '#9ca3af', opLuz: .5 })}
      ${forma('M140,370 L280,370 L298,436 L122,436 Z', '#f8fafc', { sombra: 'M110,370 L160,370 L150,450 L110,450 Z', opSombra: .14, borde: L4 })}
      <!-- pajarita -->
      ${forma('M210,268 L174,250 L174,288 Z', '#dc2626', { borde: L4 })}${forma('M210,268 L246,250 L246,288 Z', '#dc2626', { borde: L4 })}<circle cx="210" cy="269" r="9" fill="#b91c1c" ${L4}/>
      ${miembro([[128, 290], [104, 340], [134, 372]], 42, 36, '#f8fafc', { opSombra: .14 })}${patita(142, 376, 18, -60)}
      <!-- la bandeja, con el café y el cruasán -->
      ${miembro([[292, 292], [344, 326], [352, 270]], 42, 34, '#f8fafc', { lado: 1, opSombra: .14 })}
      ${forma('M296,250 C296,236 416,236 416,250 C416,264 296,264 296,250 Z', '#d1d5db', { luz: 'M316,246 C340,240 370,240 392,246', anchoLuz: 4, borde: L4 })}
      ${forma('M312,212 L350,212 L346,244 L316,244 Z', '#f8fafc', { sombra: 'M300,232 L360,232 L360,250 L300,250 Z', opSombra: .2, borde: L4 })}<path d="M350,218 C366,218 366,236 348,236" fill="none" ${L4}/><path d="M322,200 q-6,-10 2,-18 M338,202 q-6,-10 2,-18" fill="none" stroke="#9ca3af" stroke-width="4" stroke-linecap="round"/>
      ${forma('M358,244 C362,222 398,218 410,244 C396,238 388,236 384,240 C376,236 368,238 358,244 Z', '#e59a2a', { borde: L4 })}
      ${patita(352, 266, 19, -170)}`,
    arriba: 50,
    delante: `
      <!-- la boina, ladeada -->
      ${forma('M96,44 C94,4 170,-30 244,-18 C310,-8 336,22 318,44 C268,30 170,28 96,44 Z', '#dc2626', { sombra: 'M90,30 C160,14 250,14 330,30 L330,60 L90,60 Z', opSombra: .24, luz: 'M150,4 C190,-14 240,-16 286,0', anchoLuz: 7, opLuz: .35 })}
      <path d="M212,-22 q6,-16 18,-16" fill="none" stroke="#151515" stroke-width="10" stroke-linecap="round"/>`,
  },
  dama: {
    color: `#be185d`,
    arriba: 70,
    detras: `
      ${forma('M118,262 C150,238 270,238 302,262 C330,322 356,388 362,440 L58,440 C64,388 90,322 118,262 Z', '#be185d', { sombra: 'M50,250 L150,250 C122,330 122,400 148,460 L50,460 Z', opSombra: .28, luz: 'M318,300 C332,346 342,390 348,428', anchoLuz: 9, opLuz: .3,
        dentro: '<path d="M60,414 C130,398 290,398 360,414 L362,442 L58,442 Z" fill="#fbbf24"/><path d="M60,414 C130,398 290,398 360,414" fill="none" stroke="#151515" stroke-width="4"/>' })}
      ${forma('M122,328 C170,346 250,346 298,328 L302,354 C250,374 170,374 118,354 Z', '#fbbf24', { borde: L4 })}
      <!-- el collar de perlas -->
      ${cuentas([[142, 262], [172, 296], [210, 308], [248, 296], [278, 262]], 10, 11, '#f8fafc')}
      ${miembro([[132, 292], [110, 350], [170, 376]], 40, 34, '#be185d', { opSombra: .28 })}${patita(180, 376, 18, -80)}
      <!-- una rosa -->
      ${miembro([[288, 292], [334, 336], [318, 372]], 40, 34, '#be185d', { lado: 1, opSombra: .28 })}
      <path d="M322,372 L352,262" fill="none" stroke="#151515" stroke-width="11" stroke-linecap="round"/><path d="M322,372 L352,262" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>
      ${forma('M354,268 C326,266 320,240 334,226 C338,208 368,206 376,224 C394,234 386,268 354,268 Z', '#dc2626', { luz: 'M368,230 C378,238 378,250 370,258', anchoLuz: 4, dentro: '<path d="M342,238 C350,226 366,230 364,242 C362,252 346,252 346,242" fill="none" stroke="#7f1d1d" stroke-width="4"/>' })}
      ${patita(320, 370, 18, -140)}`,
    delante: `
      ${forma('M112,44 L106,-30 L148,6 L170,-52 L206,-4 L240,-56 L268,-2 L310,-36 L316,40 C262,22 176,22 112,44 Z', '#fbbf24', { sombra: 'M100,22 C170,8 260,8 330,22 L330,60 L100,60 Z', opSombra: .24, luz: 'M128,6 L142,20 M262,-24 L274,6', anchoLuz: 5 })}
      <circle cx="170" cy="-52" r="9" fill="#f8fafc" ${L4}/><circle cx="240" cy="-56" r="9" fill="#f8fafc" ${L4}/><circle cx="106" cy="-30" r="8" fill="#f8fafc" ${L4}/><circle cx="310" cy="-36" r="8" fill="#f8fafc" ${L4}/>
      <circle cx="212" cy="14" r="11" fill="#dc2626" ${L4}/>`,
  },
  rey: {
    color: `#1d4ed8`,
    arriba: 70,
    detras: `
      <!-- la capa, con su cuello de armiño -->
      ${forma('M124,250 C60,290 34,370 40,444 L380,444 C386,370 360,290 296,250 Z', '#dc2626', { sombra: 'M20,250 L140,250 C90,320 80,390 96,460 L20,460 Z', opSombra: .28, luz: 'M338,306 C356,346 364,390 364,426', anchoLuz: 9, opLuz: .3 })}
      ${piernas('#1d4ed8')}${piesPerro()}
      ${forma(TORSO, '#1d4ed8', { sombra: TORSO_SOMBRA, opSombra: .28, luz: TORSO_LUZ, dentro: '<path d="M210,250 L210,420" stroke="#fbbf24" stroke-width="12"/><path d="M110,372 C170,390 250,390 310,372" fill="none" stroke="#fbbf24" stroke-width="16"/>' })}
      ${forma('M112,262 C130,232 290,232 308,262 C300,300 254,292 210,310 C166,292 120,300 112,262 Z', '#f8fafc', { sombra: 'M100,276 L320,276 L320,320 L100,320 Z', opSombra: .14, dentro: [[146, 268], [180, 282], [240, 282], [274, 268]].map(([x, y]) => `<path d="M${x},${y - 7} l4,12 l-8,0 Z" fill="#151515"/>`).join('') })}
      ${miembro([[128, 300], [102, 346], [148, 376]], 42, 36, '#1d4ed8', { opSombra: .28 })}${patita(156, 378, 19, -70)}
      <!-- el cetro: una barra de pan -->
      ${miembro([[292, 300], [334, 336], [320, 360]], 42, 36, '#1d4ed8', { lado: 1, opSombra: .28 })}
      <g transform="translate(346,278) rotate(16)">${forma('M-22,-104 C-6,-124 18,-116 20,-96 L24,96 C20,118 -12,118 -20,98 Z', '#d97706', { sombra: 'M-30,-130 L-6,-130 L-4,130 L-30,130 Z', opSombra: .24, luz: 'M10,-86 L12,70', anchoLuz: 5, borde: L4 })}${[-78, -44, -10, 24].map(y => `<path d="M-12,${y} L12,${y - 16}" stroke="#fde68a" stroke-width="7" stroke-linecap="round"/>`).join('')}</g>
      ${patita(322, 358, 19, -150)}`,
    delante: `
      ${forma('M106,46 L100,-22 C130,-6 148,-4 156,-10 C158,-34 180,-50 212,-50 C244,-50 266,-34 268,-10 C278,-4 296,-8 322,-24 L318,42 C262,22 174,22 106,46 Z', '#fbbf24', { sombra: 'M90,24 C170,8 260,8 340,24 L340,60 L90,60 Z', opSombra: .24, luz: 'M118,4 C130,12 138,14 146,12 M278,10 C290,8 300,4 308,-2', anchoLuz: 5 })}
      <path d="M212,-52 L212,-70 M202,-62 L222,-62" stroke="#151515" stroke-width="12" stroke-linecap="round"/><path d="M212,-52 L212,-70 M202,-62 L222,-62" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      <circle cx="212" cy="-4" r="12" fill="#dc2626" ${L4}/><circle cx="158" cy="6" r="7" fill="#2563eb" ${L4}/><circle cx="266" cy="4" r="7" fill="#16a34a" ${L4}/>`,
  },
};

// Contorno de la cabeza en la imagen original (sin el cuerpo de pájaro)
const CABEZA = [[90, 12], [120, 4], [165, 0], [215, 4], [236, 14], [254, 40], [268, 64], [269, 100], [267, 125], [266, 160], [248, 168], [232, 172], [222, 178], [206, 196], [196, 196], [170, 186], [140, 172], [128, 163], [118, 152], [104, 141], [90, 137], [80, 126], [66, 108], [48, 94], [38, 74], [44, 56], [60, 44], [80, 22]];
const cargar = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
// ARRIBA: espacio extra por encima de la cabeza (gorros, cuernos, tiaras); el lienzo crece hacia arriba
let ARRIBA = 0;
const MARGEN = 20;
const svg = cuerpo => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO + 2 * MARGEN}" height="${ALTO + ARRIBA}" viewBox="${-MARGEN} ${-ARRIBA} ${ANCHO + 2 * MARGEN} ${ALTO + ARRIBA}">${defs}${cuerpo}</svg>`);

// El cuerpo se sube y se agranda para que la cabeza se apoye en él (como BriskaBird: sin cuello)
const CUERPO = 'translate(210,205) scale(1.12) translate(-210,-250)';
window.salida = async () => {
  const b = BRISKAS[window.B];
  ARRIBA = b.arriba || 0;
  const H = ALTO + ARRIBA;
  const lienzo = () => { const c = document.createElement('canvas'); c.width = ANCHO + 2 * MARGEN; c.height = H; return c; };
  const c = lienzo(), g = c.getContext('2d');
  const pon = async (ctx, cuerpo) => ctx.drawImage(await cargar(svg(cuerpo)), 0, 0);
  // 1. Lo que va alrededor de la cabeza (melena, branquias, cuernos, crin)
  if (b.pelo) await pon(g, b.pelo);
  // 2. Cuerpo en su propia capa: relleno detrás de la cabeza + cuerpo, y luego sombreado solo sobre lo pintado
  const cc = lienzo(), gc = cc.getContext('2d');
  await pon(gc, `<path d="M104,236 C110,176 160,150 214,152 C272,154 322,180 330,236 C334,280 300,312 214,314 C130,312 100,284 104,236 Z" fill="${b.color || PIEL}" ${L}/>`);
  await pon(gc, `<g transform="${CUERPO}">${b.detras || ''}</g>`);
  gc.globalCompositeOperation = 'source-atop';
  // luz general desde arriba a la derecha (suave: la sombra de celda ya va dibujada en cada forma)
  const sombra = gc.createRadialGradient(300 + MARGEN, 160 + ARRIBA, 60, 250 + MARGEN, 260 + ARRIBA, 330);
  sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(0.55, 'rgba(0,0,0,0.03)'); sombra.addColorStop(1, 'rgba(10,10,40,0.22)');
  gc.fillStyle = sombra; gc.fillRect(0, 0, ANCHO + 2 * MARGEN, H);
  // sombra de la cabeza sobre el cuerpo
  gc.fillStyle = 'rgba(20,10,40,0.18)'; gc.beginPath(); gc.ellipse(246 + MARGEN, 262 + ARRIBA, 104, 26, -0.18, 0, Math.PI * 2); gc.fill();
  gc.globalCompositeOperation = 'source-over';
  g.drawImage(cc, 0, 0);
  // 3. Cabeza recortada
  g.save(); g.translate(MARGEN, ARRIBA);
  const cab = await cargar('briskabird.png');
  g.beginPath();
  CABEZA.forEach(([x, y], i) => { const X = 60 + (x - 36) * 1.3, Y = 10 + y * 1.3; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
  g.closePath(); g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(cab, 60 - 36 * 1.3, 10, cab.width * 1.3, cab.height * 1.3);
  g.restore();
  // 4. Adornos de delante y coloretes
  if (b.delante) await pon(g, b.delante);
  const extra = `<ellipse cx="226" cy="156" rx="17" ry="10" fill="#fb7185" opacity=".38"/>` + (window.B === 'sirena' ? `<g transform="${CUERPO}">` + Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 182 + t * 116, y = 262 + Math.sin(t * Math.PI) * 18; return `<circle cx="${x}" cy="${y}" r="7" fill="#fdf4ff" ${L4}/><circle cx="${x - 2}" cy="${y - 2}" r="2.2" fill="#fff"/>`; }).join('') + '</g>' : '');
  await pon(g, extra);
  document.body.appendChild(c);
  return c.toDataURL('image/png');
};

// ---------- Briska Noel con la cara de cada uno (Javier, 2026-12-14) ----------
// cabezas/{slug}.jpg es la caricatura original (864×1152, NO está en el repo). «cara»: contorno de la cara, en píxeles del original;
// «pelo»: melena suelta (con «eje», se repite en espejo al otro lado, para las que tienen algo delante); «banda»: altura del ribete del
// gorro; «menton»; «cx»: centro de la cara; «k»: escala; «gorro»: escala del gorro; «orejas»: x de las sienes, donde nacen.
const CARAS = {
  raquel: { cx: 388, menton: 436, banda: 240, k: 1.13, gorro: 1.13, orejas: [282, 490],
    pelo: [[264, 235], [256, 285], [246, 312], [232, 340], [230, 372], [226, 402], [230, 432], [224, 458], [232, 482], [252, 494], [276, 496], [300, 488], [314, 468], [322, 432], [350, 424], [430, 424], [446, 430], [470, 444], [482, 462], [496, 466], [502, 446], [508, 424], [516, 400], [510, 374], [512, 350], [500, 318], [490, 280], [488, 235]],
    cara: [[285, 235], [284, 300], [290, 360], [306, 392], [336, 418], [372, 436], [404, 437], [436, 422], [462, 392], [474, 350], [478, 300], [480, 235]] },
  javi: { cx: 386, menton: 462, banda: 234, k: 1.0, gorro: 1.06, orejas: [292, 480],
    cara: [[286, 225], [286, 262], [285, 300], [290, 350], [294, 378], [304, 402], [322, 427], [354, 450], [396, 461], [440, 449], [460, 423], [474, 398], [480, 374], [482, 345], [481, 300], [480, 262], [478, 225]] },
  naia: { cx: 440, menton: 543, banda: 262, k: .8, gorro: 1.14, orejas: [322, 560], espejo: true, eje: 440,
    pelo: [[560, 255], [602, 262], [607, 330], [616, 390], [616, 450], [612, 505], [616, 560], [606, 600], [588, 612], [572, 590], [556, 560], [536, 536], [520, 500], [520, 400]],
    cara: [[302, 255], [300, 330], [304, 360], [312, 400], [326, 440], [342, 478], [366, 510], [398, 534], [436, 545], [478, 539], [516, 512], [546, 474], [562, 440], [580, 400], [594, 350], [596, 255]] },
  marcos: { cx: 436, menton: 535, banda: 214, k: .69, gorro: 1.12, ojy: 16, orejas: [322, 572],
    cara: [[290, 205], [282, 240], [292, 278], [308, 305], [314, 350], [326, 385], [336, 425], [341, 448], [349, 474], [375, 499], [405, 524], [436, 535], [484, 521], [517, 500], [539, 474], [550, 448], [562, 415], [578, 375], [606, 320], [628, 270], [626, 205]] },
  elsa: { cx: 462, menton: 547, banda: 238, k: .74, gorro: 1.16, orejas: [326, 592], espejo: true, eje: 462, parches: [[363, 375, 17, 4, 28], [579, 365, 14, -8, 26]],
    pelo: [[320, 225], [296, 250], [276, 300], [266, 350], [248, 395], [226, 432], [204, 462], [190, 500], [194, 540], [216, 562], [246, 552], [290, 545], [330, 543], [372, 534], [398, 520], [400, 400]],
    cara: [[318, 225], [312, 300], [312, 360], [322, 410], [344, 440], [358, 474], [384, 506], [420, 535], [462, 548], [504, 536], [544, 502], [572, 460], [588, 425], [600, 370], [600, 300], [596, 225]] },
  miranda: { cx: 384, menton: 430, banda: 218, k: 1.04, gorro: 1.18, orejas: [300, 474], espejo: true, eje: 388,
    pelo: [[268, 205], [254, 245], [236, 280], [232, 310], [212, 336], [202, 366], [212, 396], [204, 430], [210, 464], [206, 494], [226, 512], [246, 500], [262, 488], [286, 468], [310, 452], [350, 440], [370, 400], [350, 250]],
    cara: [[290, 205], [282, 250], [286, 300], [290, 350], [308, 378], [330, 404], [356, 424], [386, 431], [416, 424], [440, 402], [458, 376], [468, 345], [472, 300], [478, 250], [474, 205]] },
  aroa: { hueco: '#2c1b10', cx: 444, menton: 660, banda: 330, k: .655, gorro: 1.16, orejas: [282, 606], espejo: true, eje: 462,
    pelo: [[600, 320], [640, 322], [650, 400], [660, 470], [678, 530], [696, 590], [694, 640], [670, 676], [640, 692], [606, 684], [576, 672], [556, 656], [566, 628], [594, 590], [614, 535], [622, 490], [630, 440], [626, 380]],
    cara: [[256, 320], [248, 380], [258, 430], [270, 480], [292, 520], [314, 543], [332, 566], [352, 597], [381, 622], [425, 647], [460, 658], [524, 633], [578, 584], [602, 535], [610, 500], [628, 440], [634, 380], [634, 320]] },
};
window.salidaCara = async slug => {
  window.CARA = slug;
  const q = CARAS[slug], n = BRISKAS.noel; ARRIBA = 124;
  const W = ANCHO + 2 * MARGEN, H = ALTO + ARRIBA, lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const c = lienzo(), g = c.getContext('2d'), pon = async (ctx, cuerpo) => ctx.drawImage(await cargar(svg(cuerpo)), 0, 0);
  g.imageSmoothingQuality = 'high';
  // 1. cuerpo (el de Briska Noel), con la misma luz general y la sombra de la cabeza
  const cc = lienzo(), gc = cc.getContext('2d');
  await pon(gc, `<g transform="${CUERPO}">${n.detras.replace(/<!--BRAZO-->[^]*?<!--FIN-->/, '')}</g>`);
  gc.globalCompositeOperation = 'source-atop';
  const sombra = gc.createRadialGradient(300 + MARGEN, 160 + ARRIBA, 60, 250 + MARGEN, 260 + ARRIBA, 330);
  sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(.55, 'rgba(0,0,0,.03)'); sombra.addColorStop(1, 'rgba(10,10,40,.22)');
  gc.fillStyle = sombra; gc.fillRect(0, 0, W, H); gc.globalCompositeOperation = 'source-over'; g.drawImage(cc, 0, 0);
  // 2. cuello de borreguito con cascabel: la unión
  await pon(g, borrego([[112, 234], [150, 256], [214, 266], [278, 256], [316, 234]], 21, 10));
  // 3. la cabeza, de la caricatura a su sitio
  const X = x => (x - q.cx) * q.k + 214, Y = y => (y - q.menton) * q.k + 240, img = await cargar(`cabezas/${slug}.jpg`);
  const traza = (pts, ctx, cerrar = true) => { const C = curva(cerrar ? [...pts, pts[0]] : pts, 160); ctx.beginPath(); C.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.closePath(); };
  const pega = (pts, borde) => {
    const t = lienzo(), k = t.getContext('2d'); k.imageSmoothingQuality = 'high'; k.translate(MARGEN, ARRIBA);
    if (borde) { traza(pts, k); k.lineWidth = 11; k.lineJoin = 'round'; k.strokeStyle = '#151515'; k.stroke(); }
    k.save(); traza(pts, k); k.clip(); k.drawImage(img, X(0), Y(0), img.width * q.k, img.height * q.k);
    for (const [x, y, r, dx, dy] of q.parches || []) {   // gotas de sudor: se tapan con piel de al lado, con el borde difuminado
      const m = document.createElement('canvas'); m.width = m.height = Math.ceil(r * 2); const e = m.getContext('2d'), d = e.createRadialGradient(r, r, r * .45, r, r, r);
      d.addColorStop(0, '#000'); d.addColorStop(1, 'transparent'); e.fillStyle = d; e.fillRect(0, 0, r * 2, r * 2); e.globalCompositeOperation = 'source-in'; e.drawImage(img, x - r + dx, y - r + dy, r * 2, r * 2, 0, 0, r * 2, r * 2);
      k.drawImage(m, X(x - r), Y(y - r), r * 2 * q.k, r * 2 * q.k);
    }
    // sombra del gorro sobre la frente y luz de la derecha, como en el cuerpo
    const s = k.createLinearGradient(0, Y(q.banda), 0, Y(q.banda) + 62); s.addColorStop(0, 'rgba(50,15,40,.5)'); s.addColorStop(1, 'rgba(50,15,40,0)'); k.fillStyle = s; k.fillRect(-MARGEN, -ARRIBA, W, H);
    k.restore(); return t;
  };
  if (q.pelo) { const p = pega(q.pelo, true); g.drawImage(p, 0, 0); if (q.espejo) { g.save(); g.translate(2 * (X(q.eje) + MARGEN), 0); g.scale(-1, 1); g.drawImage(p, 0, 0); g.restore(); } }
  if (q.hueco) { g.save(); g.translate(MARGEN, ARRIBA); g.beginPath(); g.rect(-MARGEN, Y(q.banda) + 70, W, H); g.clip(); traza(q.cara, g); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = q.hueco; g.stroke(); g.restore(); }   // pelo en sombra entre la cara y la melena
  g.drawImage(pega(q.cara, !q.pelo), 0, 0);
  // 4. orejas de labrador, recortadas de BriskaBird, en las sienes
  const bird = await cargar('briskabird.png'), OREJA = [[112, 12], [100, 12], [84, 22], [64, 40], [46, 54], [38, 68], [42, 84], [58, 102], [76, 114], [81, 129], [89, 140], [97, 137], [106, 122], [109, 90], [108, 50]];
  q.orejas.forEach((x, i) => { g.save(); g.translate(X(x) + MARGEN, Y(q.banda) + ARRIBA + (q.ojy ?? 7)); g.scale(i ? -1 : 1, 1); g.rotate(q.giro ?? .06); const z = q.oreja || 1.22; g.scale(z, z); g.translate(-100, -26); const O = curva([...OREJA, OREJA[0]], 120); g.beginPath(); O.forEach(([a, b], j) => j ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#151515'; g.stroke(); g.clip(); g.drawImage(bird, 0, 0); g.restore(); });
  // 5. gorro, brazo con la media croqueta y migas
  await pon(g, `<g transform="translate(214,${Y(q.banda)}) scale(${q.gorro}) translate(-226,-24)">${GORRO_NOEL}</g>`);
  await pon(g, `${miembro([[120, 290], [86, 314], [58, 300], [72, 264]], 42, 34, '#d92636', { opSombra: .28, lado: 1 })}
    <g transform="translate(70,206) rotate(-74) scale(1.15)">${forma('M-22,-14 C-8,-20 14,-21 25,-13 C30,-9 24,-5 28,0 C22,4 30,9 25,14 C12,21 -8,20 -22,14 C-31,8 -31,-8 -22,-14 Z', '#e59a2a', { sombra: 'M-34,4 L40,4 L40,30 L-34,30 Z', luz: 'M-16,-12 C-6,-15 6,-15 14,-12', anchoLuz: 5, borde: L4 })}<path d="M25,-13 C30,-9 24,-5 28,0 C22,4 30,9 25,14 C19,12 20,6 17,0 C20,-6 18,-10 25,-13 Z" fill="#fdf0c8" ${L4}/><circle cx="-10" cy="4" r="2.4" fill="#a16207"/><circle cx="4" cy="-4" r="2.4" fill="#a16207"/><circle cx="6" cy="9" r="2" fill="#a16207"/></g>
    ${patita(73, 240, 22, 186)}${borrego([[54, 266], [74, 270], [96, 264]], 12, 4)}
    <g fill="#e59a2a" stroke="#151515" stroke-width="2"><circle cx="98" cy="186" r="3.5"/><circle cx="50" cy="178" r="3"/>${(q.migas || []).map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="3"/>`).join('')}</g>
    <circle cx="214" cy="276" r="15" fill="url(#oro)" ${L4}/><path d="M203,279 h22 M214,279 v9" stroke="#151515" stroke-width="3" stroke-linecap="round"/><circle cx="209" cy="270" r="3.6" fill="#fff6d0"/>`);
  return c.toDataURL('image/png');
};
