// Taller de Briskas: cabeza recortada de briskabird.png + cuerpo dibujado en SVG (detrás) + adornos (delante).
// Lienzo 420x460. Cabeza: X = 60 + (x-36)*1.3, Y = 10 + y*1.3 (coordenadas de la imagen original).
const ANCHO = 420, ALTO = 460;
const L = 'stroke="#151515" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
const L4 = 'stroke="#151515" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const PIEL = '#2b2b2e', PIEL2 = '#3d3d42';
// Pata negra con almohadillas (para manos y pies)
const pata = (x, y, r = 22, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot})"><ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.85}" fill="${PIEL}" ${L}/><path d="M${-r * 0.45},${-r * 0.2} v${r * 0.5} M0,${-r * 0.3} v${r * 0.55} M${r * 0.45},${-r * 0.2} v${r * 0.5}" stroke="#151515" stroke-width="3" stroke-linecap="round"/></g>`;
const defs = `<defs>
  <linearGradient id="rojo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></linearGradient>
  <linearGradient id="azul" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
  <linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="croqueta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="verde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3e635"/><stop offset="1" stop-color="#4d7c0f"/></linearGradient>
  <linearGradient id="turquesa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5eead4"/><stop offset="1" stop-color="#0f766e"/></linearGradient>
  <linearGradient id="melena" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/></linearGradient>
  <linearGradient id="leon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c77f"/><stop offset="1" stop-color="#c58b3a"/></linearGradient>
  <linearGradient id="toga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6dbe3"/></linearGradient>
  <pattern id="rayas" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#fff"/><rect y="12" width="24" height="12" fill="#ef4444"/></pattern>
  <pattern id="cuadros" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#f8fafc"/><rect width="8" height="8" fill="#1f2937"/><rect x="8" y="8" width="8" height="8" fill="#1f2937"/></pattern>
  <linearGradient id="rosa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbcfe8"/><stop offset="1" stop-color="#ec4899"/></linearGradient>
  <linearGradient id="marron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2803a"/><stop offset="1" stop-color="#7c4a1a"/></linearGradient>
  <radialGradient id="naricita" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fecaca"/><stop offset=".35" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/></radialGradient>
  <radialGradient id="cristal" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".45"/><stop offset=".6" stop-color="#bae6fd" stop-opacity=".12"/><stop offset="1" stop-color="#7dd3fc" stop-opacity=".3"/></radialGradient>
  <linearGradient id="pulga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".45" stop-color="#c2410c"/><stop offset="1" stop-color="#7c2d12"/></linearGradient>
  <linearGradient id="lentejuela" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset=".5" stop-color="#7c3aed"/><stop offset="1" stop-color="#4c1d95"/></linearGradient>
  <radialGradient id="rejilla" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#f8fafc"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></radialGradient>
</defs>`

const BRISKAS = {
  cachas: {
    color: `${PIEL}`,
    detras: `
      <!-- brazos sacando bíceps -->
      <path d="M118,262 C80,250 48,262 40,292 C36,312 60,320 82,306 C100,296 116,290 128,292 Z" fill="${PIEL}" ${L}/>
      <path d="M44,296 C30,260 28,222 40,196 L74,200 C72,232 76,262 84,292 Z" fill="${PIEL}" ${L}/>
      <path d="M48,252 C58,242 78,242 88,252" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>
      ${pata(56, 190, 24, -10)}
      <path d="M302,262 C340,250 372,262 380,292 C384,312 360,320 338,306 C320,296 304,290 292,292 Z" fill="${PIEL}" ${L}/>
      <path d="M376,296 C390,260 392,222 380,196 L346,200 C348,232 344,262 336,292 Z" fill="${PIEL}" ${L}/>
      <path d="M332,252 C342,242 362,242 372,252" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>
      <!-- pesa de croquetas en la pata derecha -->
      <rect x="318" y="181" width="80" height="9" rx="4" fill="#9ca3af" ${L4}/>
      <ellipse cx="322" cy="185" rx="15" ry="26" fill="url(#croqueta)" ${L4}/>
      <ellipse cx="394" cy="185" rx="15" ry="26" fill="url(#croqueta)" ${L4}/>
      ${pata(364, 190, 24, 10)}
      <!-- piernas y pies -->
      <path d="M170,400 L162,440 M250,400 L258,440" stroke="${PIEL}" stroke-width="34" stroke-linecap="round"/>
      ${pata(160, 445, 22)} ${pata(260, 445, 22)}
      <!-- torso en V con camiseta de tirantes -->
      <path d="M108,262 C150,236 270,236 312,262 C320,320 290,370 268,405 L152,405 C130,370 100,320 108,262 Z" fill="${PIEL}" ${L}/>
      <path d="M150,262 C160,300 260,300 270,262 L276,300 C282,340 266,380 258,404 L162,404 C154,380 138,340 144,300 Z" fill="url(#rojo)" ${L}/>
      <text x="210" y="352" font-family="Arial Black, Arial, sans-serif" font-size="22" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-4 210 352)">BRISKA</text>
      <text x="210" y="374" font-family="Arial Black, Arial, sans-serif" font-size="14" font-weight="900" fill="#fde68a" text-anchor="middle" transform="rotate(-4 210 374)">GYM</text>
      <!-- pantalón corto -->
      <path d="M150,396 L270,396 L276,426 L216,428 L210,414 L204,428 L144,426 Z" fill="url(#azul)" ${L}/>
      <!-- gotitas de esfuerzo -->
      <path d="M30,140 q-8,14 0,20 q8,-6 0,-20 Z M392,120 q-8,14 0,20 q8,-6 0,-20 Z" fill="#7dd3fc" ${L4}/>`,
  },
  geko: {
    color: `#84cc16`,
    detras: `
      <!-- cola en espiral -->
      <path d="M250,420 C320,450 390,430 396,380 C402,336 360,318 336,338 C318,354 330,380 352,376" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M250,420 C320,450 390,430 396,380 C402,336 360,318 336,338 C318,354 330,380 352,376" fill="none" stroke="url(#verde)" stroke-width="28" stroke-linecap="round"/>
      <circle cx="380" cy="420" r="5" fill="#f97316"/><circle cx="396" cy="372" r="5" fill="#f97316"/><circle cx="350" cy="336" r="4" fill="#f97316"/>
      <!-- patas abiertas con deditos de ventosa -->
      <path d="M140,320 C110,310 82,296 66,278" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M140,320 C110,310 82,296 66,278" fill="none" stroke="#84cc16" stroke-width="22" stroke-linecap="round"/>
      <path d="M280,320 C310,310 338,296 354,278" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M280,320 C310,310 338,296 354,278" fill="none" stroke="#84cc16" stroke-width="22" stroke-linecap="round"/>
      <path d="M160,410 C130,425 104,432 86,446" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M160,410 C130,425 104,432 86,446" fill="none" stroke="#65a30d" stroke-width="22" stroke-linecap="round"/>
      <path d="M262,412 C288,428 300,438 312,450" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M262,412 C288,428 300,438 312,450" fill="none" stroke="#65a30d" stroke-width="22" stroke-linecap="round"/>
      ${[[66, 278, -150], [354, 278, -30], [86, 446, 160], [312, 450, 20]].map(([x, y, a]) => [-40, 0, 40].map(d => { const r = (a + d) * Math.PI / 180, fx = x + Math.cos(r) * 26, fy = y + Math.sin(r) * 26; return `<line x1="${x}" y1="${y}" x2="${fx}" y2="${fy}" stroke="#151515" stroke-width="13" stroke-linecap="round"/><line x1="${x}" y1="${y}" x2="${fx}" y2="${fy}" stroke="#84cc16" stroke-width="6" stroke-linecap="round"/><circle cx="${fx}" cy="${fy}" r="8" fill="#d9f99d" ${L4}/>`; }).join('')).join('')}
      <!-- una mosca que le tiene loca -->
      <path d="M392,250 C370,240 380,214 360,206 C344,200 340,218 326,214" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 6"/>
      <g transform="translate(398,252)"><ellipse cx="-6" cy="-9" rx="9" ry="6" fill="#e0f2fe" opacity=".9" ${L4}/><ellipse cx="6" cy="-9" rx="9" ry="6" fill="#e0f2fe" opacity=".9" ${L4}/><ellipse cx="0" cy="0" rx="8" ry="10" fill="#334155" ${L4}/><circle cx="-3" cy="-4" r="2" fill="#ef4444"/><circle cx="3" cy="-4" r="2" fill="#ef4444"/></g>
      <!-- cuerpo con barriga y manchas -->
      <ellipse cx="210" cy="350" rx="100" ry="96" fill="url(#verde)" ${L}/>
      <ellipse cx="216" cy="372" rx="60" ry="62" fill="#fef08a" opacity=".9"/>
      <path d="M180,350 h60 M176,372 h68 M182,394 h56" stroke="#eab308" stroke-width="3" opacity=".6" stroke-linecap="round"/>
      <circle cx="140" cy="340" r="9" fill="#f97316"/><circle cx="282" cy="352" r="10" fill="#f97316"/><circle cx="150" cy="398" r="7" fill="#f97316"/><circle cx="276" cy="400" r="7" fill="#f97316"/>`,
  },
  filosofa: {
    color: `#eef2f7`,
    detras: `
      <!-- pies con sandalias -->
      ${pata(170, 444, 21)} ${pata(250, 444, 21)}
      <path d="M152,440 h36 M232,440 h36" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>
      <!-- toga -->
      <path d="M118,262 C160,240 260,240 302,262 C318,330 322,390 316,436 L104,436 C98,390 102,330 118,262 Z" fill="url(#toga)" ${L}/>
      <path d="M132,262 C190,300 250,350 300,436" fill="none" stroke="#9ca3af" stroke-width="4"/>
      <path d="M150,300 C170,350 160,400 150,434 M200,330 C214,370 210,410 206,434 M260,330 C258,380 268,410 272,434" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <path d="M104,428 L316,428" stroke="#f59e0b" stroke-width="8"/>
      <!-- pergamino en la pata -->
      <g transform="rotate(-14 330 320)">
        <rect x="292" y="290" width="86" height="64" fill="#fef3c7" ${L4}/>
        <path d="M304,306 h60 M304,318 h52 M304,330 h58 M304,342 h40" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
        <rect x="282" y="282" width="16" height="80" rx="8" fill="#fde68a" ${L4}/>
        <rect x="372" y="282" width="16" height="80" rx="8" fill="#fde68a" ${L4}/>
      </g>
      ${pata(286, 330, 20, 20)}`,
    delante: `
      <!-- corona de laurel -->
      <path d="M96,96 C110,46 160,18 214,16 C268,16 318,40 336,86" fill="none" stroke="#65a30d" stroke-width="7" stroke-linecap="round"/>
      ${Array.from({ length: 14 }, (_, i) => { const t = i / 13, a = Math.PI * (1.05 - t * 1.1), x = 216 + Math.cos(a) * 128, y = 100 - Math.sin(a) * 84; const g = (a * 180 / Math.PI) + 90 + (i % 2 ? 35 : -35); return `<ellipse cx="${x}" cy="${y}" rx="15" ry="7" transform="rotate(${g} ${x} ${y})" fill="#84cc16" ${L4}/>`; }).join('')}
      <!-- barba de sabia griega -->
      <path d="M248,222 C262,232 300,236 330,222 C338,240 336,262 324,276 C330,292 318,306 302,304 C298,318 280,322 270,310 C256,318 242,306 246,292 C232,286 232,266 244,256 C238,244 240,232 248,222 Z" fill="#f8fafc" ${L4}/>
      <path d="M266,250 q8,8 0,18 M290,252 q8,10 0,22 M312,248 q6,8 0,16" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
      <!-- bocadillo pensante -->
      <circle cx="356" cy="40" r="6" fill="#fff" ${L4}/><circle cx="374" cy="22" r="9" fill="#fff" ${L4}/>`,
  },
  leona: {
    color: `#e7b66e`,
    pelo: `
      <!-- melena -->
      <path d="${(() => { let d = ''; const cx = 212, cy = 150, n = 20; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 150 : 196; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r * 0.92).toFixed(1); } return d + 'Z'; })()}" fill="url(#melena)" ${L}/>
      <circle cx="212" cy="150" r="140" fill="#d97706" opacity=".55"/>
`,
    detras: `
      <!-- cola con borla -->
      <path d="M290,420 C350,430 380,380 372,330" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round"/>
      <path d="M290,420 C350,430 380,380 372,330" fill="none" stroke="#e0b067" stroke-width="12" stroke-linecap="round"/>
      <path d="M372,300 C392,306 398,326 384,338 C372,346 356,340 358,326 C356,312 362,302 372,300 Z" fill="#92400e" ${L4}/>
      <!-- cuerpo sentado -->
      <ellipse cx="212" cy="356" rx="104" ry="96" fill="url(#leon)" ${L}/>
      <ellipse cx="218" cy="380" rx="58" ry="60" fill="#fbe3b5" opacity=".9"/>
      <path d="M168,380 L164,440 M256,380 L260,440" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M168,380 L164,440 M256,380 L260,440" stroke="#e7b66e" stroke-width="28" stroke-linecap="round"/>
      <g fill="#e7b66e" ${L4}><ellipse cx="160" cy="446" rx="24" ry="14"/><ellipse cx="264" cy="446" rx="24" ry="14"/></g>
      <path d="M150,446 v-6 M160,447 v-8 M170,446 v-6 M254,446 v-6 M264,447 v-8 M274,446 v-6" stroke="#151515" stroke-width="3" stroke-linecap="round"/>`,
    delante: `<g transform="rotate(18 340 40)"><path d="M306,56 L312,22 L328,42 L340,14 L352,42 L368,22 L374,56 Z" fill="url(#oro)" ${L4}/><circle cx="340" cy="44" r="5" fill="#ef4444"/><circle cx="320" cy="48" r="3.5" fill="#3b82f6"/><circle cx="360" cy="48" r="3.5" fill="#3b82f6"/></g>`,
  },
  astronauta: {
    color: `#f1f5f9`,
    detras: `
      <!-- mochila -->
      <rect x="104" y="248" width="212" height="170" rx="26" fill="#9ca3af" ${L}/>
      <!-- traje -->
      <path d="M126,262 C160,244 260,244 294,262 C310,320 308,380 296,420 L124,420 C112,380 110,320 126,262 Z" fill="#f8fafc" ${L}/>
      <!-- brazos: uno saludando -->
      <path d="M126,280 C96,300 84,334 92,362" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M126,280 C96,300 84,334 92,362" fill="none" stroke="#f8fafc" stroke-width="28" stroke-linecap="round"/>
      <circle cx="92" cy="370" r="18" fill="#fb923c" ${L4}/>
      <path d="M294,280 C330,266 352,236 356,204" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M294,280 C330,266 352,236 356,204" fill="none" stroke="#f8fafc" stroke-width="28" stroke-linecap="round"/>
      <circle cx="357" cy="194" r="18" fill="#fb923c" ${L4}/>
      <path d="M100,330 h24 M330,250 l14,10" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
      <!-- panel del pecho y parche -->
      <rect x="180" y="318" width="70" height="44" rx="8" fill="#e5e7eb" ${L4}/>
      <circle cx="198" cy="340" r="7" fill="#ef4444"/><circle cx="216" cy="340" r="7" fill="#facc15"/><circle cx="234" cy="340" r="7" fill="#3b82f6"/>
      <circle cx="152" cy="300" r="15" fill="#1d4ed8" ${L4}/><circle cx="152" cy="302" r="4" fill="#fff"/><circle cx="146" cy="296" r="2.2" fill="#fff"/><circle cx="152" cy="294" r="2.2" fill="#fff"/><circle cx="158" cy="296" r="2.2" fill="#fff"/>
      <!-- piernas y botas -->
      <path d="M172,410 L170,438 M248,410 L250,438" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M172,410 L170,438 M248,410 L250,438" stroke="#f8fafc" stroke-width="28" stroke-linecap="round"/>
      <g fill="#6b7280" ${L4}><rect x="146" y="432" width="50" height="22" rx="10"/><rect x="226" y="432" width="50" height="22" rx="10"/></g>
      <!-- estrellitas -->
      <path d="M30,60 l5,12 l12,5 l-12,5 l-5,12 l-5,-12 l-12,-5 l12,-5 Z M396,300 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#fde047"/>`,
    delante: `
      <!-- casco de cristal y cuello -->
      <ellipse cx="210" cy="142" rx="176" ry="156" fill="url(#cristal)" stroke="#e5e7eb" stroke-width="10"/>
      <ellipse cx="210" cy="142" rx="176" ry="156" fill="none" stroke="#151515" stroke-width="3"/>
      <path d="M90,80 C110,44 150,22 196,16" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>
      <path d="M96,282 C130,306 290,306 324,282 L320,300 C286,322 134,322 100,300 Z" fill="#d1d5db" ${L}/>`,
  },
  sirena: {
    color: `${PIEL}`,
    detras: `
      <!-- burbujas -->
      <circle cx="44" cy="120" r="10" fill="#bae6fd" ${L4} opacity=".9"/><circle cx="30" cy="160" r="6" fill="#bae6fd" ${L4}/><circle cx="390" cy="90" r="8" fill="#bae6fd" ${L4}/>
      <!-- cola -->
      <path d="M150,330 C140,400 200,440 270,430 C320,424 346,396 350,370 L330,366 C320,392 290,404 256,400 C220,396 238,350 264,330 Z" fill="url(#turquesa)" ${L}/>
      ${Array.from({ length: 12 }, (_, i) => { const x = 170 + (i % 4) * 26 + (Math.floor(i / 4) % 2) * 13, y = 350 + Math.floor(i / 4) * 24; return `<path d="M${x - 11},${y} q11,12 22,0" fill="none" stroke="#99f6e4" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
      <!-- aleta -->
      <path d="M336,368 C350,330 392,318 404,334 C392,350 380,362 360,372 C384,378 400,398 396,420 C374,418 350,400 338,378 Z" fill="#2dd4bf" ${L}/>
      <path d="M356,350 L388,334 M356,384 L384,410" stroke="#0f766e" stroke-width="3" stroke-linecap="round"/>
      <!-- torso y brazos -->
      <path d="M164,262 C186,250 236,250 258,262 C266,296 262,324 250,340 L172,340 C160,324 156,296 164,262 Z" fill="${PIEL}" ${L}/>
      <path d="M176,270 C186,262 236,262 246,270" fill="none" stroke="${PIEL2}" stroke-width="10" stroke-linecap="round"/>
      <!-- top de conchas -->
      <path d="M172,304 C172,282 206,282 208,304 Z M214,304 C216,282 250,282 250,304 Z" fill="#f0abfc" ${L4}/>
      <path d="M180,300 l9,-13 M190,302 l0,-16 M200,300 l-6,-13 M222,300 l9,-13 M232,302 l0,-16 M242,300 l-6,-13" stroke="#a21caf" stroke-width="2.5"/>
      <path d="M168,336 C186,344 236,344 254,336" fill="none" stroke="#facc15" stroke-width="8" stroke-linecap="round"/>
      ${pata(152, 318, 18, -20)} ${pata(270, 318, 18, 20)}
      <circle cx="270" cy="300" r="11" fill="#fdf4ff" ${L4}/><circle cx="267" cy="297" r="3" fill="#fff"/>
      <!-- collar de perlas (sobre el cuello) va delante -->
      <!-- estrella de mar -->
      <path d="M96,400 l8,-20 l8,20 l20,2 l-16,12 l6,20 l-18,-12 l-18,12 l6,-20 l-16,-12 Z" fill="#fb923c" ${L4}/>`,
  },
  superheroina: {
    color: `#2563eb`,
    detras: `
      <!-- capa -->
      <path d="M128,258 C90,330 50,400 30,450 C80,436 110,452 150,440 C190,452 230,440 270,452 C310,440 350,456 400,440 C380,390 340,320 292,258 Z" fill="url(#rojo)" ${L}/>
      <path d="M140,300 C110,370 90,410 80,440 M210,300 L208,446 M280,300 C310,370 330,410 350,440" fill="none" stroke="#9f1239" stroke-width="3" opacity=".6"/>
      <!-- brazo en alto y otro en la cadera -->
      <path d="M290,276 C326,250 346,214 352,174" fill="none" stroke="#151515" stroke-width="38" stroke-linecap="round"/>
      <path d="M290,276 C326,250 346,214 352,174" fill="none" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      ${pata(352, 158, 24, 0)}
      <path d="M134,282 C110,306 112,334 138,344" fill="none" stroke="#151515" stroke-width="38" stroke-linecap="round"/>
      <path d="M134,282 C110,306 112,334 138,344" fill="none" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <!-- traje -->
      <path d="M134,262 C164,246 256,246 286,262 C298,320 292,370 280,410 L140,410 C128,370 122,320 134,262 Z" fill="url(#azul)" ${L}/>
      <path d="M210,286 L246,306 L238,350 L210,370 L182,350 L174,306 Z" fill="#facc15" ${L4}/>
      <text x="210" y="344" font-family="Arial Black, Arial, sans-serif" font-size="34" font-weight="900" fill="#dc2626" text-anchor="middle">B</text>
      <rect x="138" y="378" width="144" height="16" rx="6" fill="#facc15" ${L4}/>
      <!-- piernas y botas -->
      <path d="M176,404 L172,430 M244,404 L248,430" stroke="#151515" stroke-width="38" stroke-linecap="round"/>
      <path d="M176,404 L172,430 M244,404 L248,430" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <g fill="#dc2626" ${L4}><path d="M150,424 h44 v18 c0,8 -6,12 -14,12 h-30 c-8,0 -10,-8 -6,-14 Z"/><path d="M226,424 h44 l6,16 c2,8 -2,14 -10,14 h-30 c-8,0 -10,-6 -10,-12 Z"/></g>`,
    delante: `
      <!-- antifaz -->
      <path fill-rule="evenodd" d="M172,92 C190,66 250,72 262,86 C276,72 330,64 344,86 C350,104 338,122 316,122 C296,122 278,110 262,104 C246,112 226,124 204,124 C182,122 166,110 172,92 Z M219,96 m-17,0 a17,14 0 1,0 34,0 a17,14 0 1,0 -34,0 Z M307,90 m-16,0 a16,13 0 1,0 32,0 a16,13 0 1,0 -32,0 Z" fill="#dc2626" ${L4}/>`,
  },

  axolote: {
    color: `#f9a8d4`,
    pelo: `
      <!-- branquias de axolote a los lados -->
      ${[0, 1, 2].map(k => { const y = 96 + k * 42; return `<path d="M108,${y + 14} C80,${y} 56,${y + 8} 30,${y - 10 + k * 6}" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M108,${y + 14} C80,${y} 56,${y + 8} 30,${y - 10 + k * 6}" fill="none" stroke="#f472b6" stroke-width="10" stroke-linecap="round"/>${[[82, y + 4], [62, y + 4], [44, y - 2 + k * 3]].map(([x, yy]) => `<circle cx="${x}" cy="${yy - 9}" r="7" fill="#ec4899" ${L4}/><circle cx="${x + 4}" cy="${yy + 9}" r="6" fill="#ec4899" ${L4}/>`).join('')}`; }).join('')}
      ${[0, 1, 2].map(k => { const y = 36 + k * 38; return `<path d="M330,${y + 16} C356,${y} 378,${y + 6} 404,${y - 8 + k * 6}" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="M330,${y + 16} C356,${y} 378,${y + 6} 404,${y - 8 + k * 6}" fill="none" stroke="#f472b6" stroke-width="10" stroke-linecap="round"/>${[[356, y + 6], [376, y + 6], [394, y]].map(([x, yy]) => `<circle cx="${x}" cy="${yy - 9}" r="7" fill="#ec4899" ${L4}/><circle cx="${x - 4}" cy="${yy + 9}" r="6" fill="#ec4899" ${L4}/>`).join('')}`; }).join('')}
`,
    detras: `
      <!-- cola con aleta -->
      <path d="M270,410 C330,440 392,420 404,360 C410,330 396,316 384,322 C380,360 340,392 290,380 Z" fill="#fbcfe8" ${L}/>
      <path d="M268,404 C320,424 372,404 388,350" fill="none" stroke="url(#rosa)" stroke-width="26" stroke-linecap="round"/>
      <!-- patitas con cuatro deditos -->
      ${[[132, 330, -1], [288, 330, 1], [150, 424, -1], [270, 424, 1]].map(([x, y, s]) => `<path d="M${x},${y} l${s * 26},${10}" stroke="#151515" stroke-width="26" stroke-linecap="round"/><path d="M${x},${y} l${s * 26},${10}" stroke="#f9a8d4" stroke-width="15" stroke-linecap="round"/>${[-12, -4, 4, 12].map(d => `<circle cx="${x + s * 40}" cy="${y + 10 + d}" r="5" fill="#f9a8d4" ${L4}/>`).join('')}`).join('')}
      <!-- cuerpo -->
      <ellipse cx="210" cy="356" rx="100" ry="94" fill="url(#rosa)" ${L}/>
      <ellipse cx="216" cy="380" rx="60" ry="60" fill="#fdf2f8"/>
      <circle cx="150" cy="350" r="4" fill="#db2777"/><circle cx="268" cy="356" r="4" fill="#db2777"/><circle cx="160" cy="396" r="3" fill="#db2777"/><circle cx="262" cy="404" r="3" fill="#db2777"/>
      <path d="M24,300 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#fde047"/>`,
  },
  reno: {
    color: `#a8692e`,
    pelo: `
      <!-- cuernos -->
      ${[`M152,42 C134,6 116,-18 100,-44 M130,4 L98,0 M114,-20 L128,-46`, `M292,34 C312,-2 330,-20 344,-44 M314,0 L344,-6 M328,-20 L314,-46`].map(d => `<path d="${d}" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a16207" stroke-width="10" stroke-linecap="round"/>`).join('')}
`,
    arriba: 50,
    detras: `
      <!-- cuerpo de reno -->
      <path d="M170,400 L166,440 M250,400 L254,440" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M170,400 L166,440 M250,400 L254,440" stroke="#9a5b23" stroke-width="22" stroke-linecap="round"/>
      <g fill="#3f2a14" ${L4}><path d="M150,436 h32 v14 h-32 Z"/><path d="M238,436 h32 v14 h-32 Z"/></g>
      <path d="M166,437 v13 M254,437 v13" stroke="#151515" stroke-width="3"/>
      <ellipse cx="300" cy="352" rx="14" ry="10" fill="#fff" ${L4}/>
      <ellipse cx="210" cy="350" rx="102" ry="96" fill="url(#marron)" ${L}/>
      <ellipse cx="216" cy="374" rx="60" ry="62" fill="#fdf0d5" opacity=".95"/>
      <!-- collar con cascabel -->
      <path d="M128,292 C170,316 250,316 294,292" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/>
      <path d="M128,292 C170,316 250,316 294,292" fill="none" stroke="#dc2626" stroke-width="12" stroke-linecap="round"/>
      <circle cx="210" cy="322" r="15" fill="url(#oro)" ${L4}/><path d="M200,324 h20 M210,324 v8" stroke="#151515" stroke-width="3"/>
      <path d="M30,120 l5,11 l11,5 l-11,5 l-5,11 l-5,-11 l-11,-5 l11,-5 Z M392,250 l4,8 l8,4 l-8,4 l-4,8 l-4,-8 l-8,-4 l8,-4 Z" fill="#fde047"/>`,
    delante: `
      <circle cx="320" cy="154" r="42" fill="#f87171" opacity=".22"/>
      <circle cx="320" cy="154" r="27" fill="url(#naricita)" ${L4}/>
      <ellipse cx="311" cy="145" rx="8" ry="5.5" fill="#fff" opacity=".85"/>`,
  },
  unicornio: {
    color: `#fdfbff`,
    pelo: `
      <!-- crin arcoíris: primero todos los contornos, luego los colores (franjas pegadas, sin rayas negras entre ellas) -->
      ${(() => { const cs = ['#fda4af', '#fdba74', '#fde68a', '#86efac', '#93c5fd', '#c4b5fd']; const d = i => `M${206 - i * 15},${-26 + i * 7} C${128 - i * 12},${8 + i * 5} ${94 - i * 10},${78 + i * 5} ${104 - i * 10},${150 + i * 4} C${112 - i * 10},${200} ${84 - i * 9},${236} ${60 - i * 7},${268}`;
        return cs.map((c, i) => `<path d="${d(i)}" fill="none" stroke="#151515" stroke-width="26" stroke-linecap="round"/>`).join('') + cs.map((c, i) => `<path d="${d(i)}" fill="none" stroke="${c}" stroke-width="17" stroke-linecap="round"/>`).join(''); })()}
`,
    arriba: 50,
    detras: `
      <!-- cola arcoíris -->
      ${(() => { const cs = ['#c4b5fd', '#93c5fd', '#86efac', '#fde68a', '#fdba74', '#fda4af']; const d = i => `M288,${400 + i * 5} C340,${418 + i * 5} ${396 - i * 7},${392} ${398 - i * 6},${326 + i * 9}`;
        return cs.map((c, i) => `<path d="${d(i)}" fill="none" stroke="#151515" stroke-width="20" stroke-linecap="round"/>`).join('') + cs.map((c, i) => `<path d="${d(i)}" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`).join(''); })()}
      <!-- cuerpo de poni -->
      <path d="M170,400 L166,440 M250,400 L254,440" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M170,400 L166,440 M250,400 L254,440" stroke="#f8fafc" stroke-width="22" stroke-linecap="round"/>
      <g fill="#c4b5fd" ${L4}><path d="M150,434 h32 v16 h-32 Z"/><path d="M238,434 h32 v16 h-32 Z"/></g>
      <ellipse cx="210" cy="350" rx="102" ry="96" fill="#fdfbff" ${L}/>
      <ellipse cx="236" cy="390" rx="40" ry="26" fill="#ede9fe" opacity=".9"/>
      <path d="M190,350 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#f9a8d4"/>
      <path d="M20,40 l5,11 l11,5 l-11,5 l-5,11 l-5,-11 l-11,-5 l11,-5 Z M398,200 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z M40,380 l3,7 l7,3 l-7,3 l-3,7 l-3,-7 l-7,-3 l7,-3 Z" fill="#fde047"/>`,
    delante: `
      <!-- cuerno dorado -->
      <path d="M226,46 L250,-44 L262,40 C252,46 236,48 226,46 Z" fill="url(#oro)" ${L4}/>
      <path d="M232,22 C244,26 252,24 258,18 M238,0 C246,4 252,2 256,-2 M242,-20 C248,-17 252,-18 254,-22" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
      <path d="M272,-30 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#fff"/>`,
  },
  chef: {
    color: `#f1f5f9`,
    arriba: 50,
    detras: `
      <!-- sartén con croqueta volando -->
      <path d="M318,300 L360,300" stroke="#151515" stroke-width="22" stroke-linecap="round"/><path d="M318,300 L360,300" stroke="#fff" stroke-width="12" stroke-linecap="round"/>
      <rect x="330" y="292" width="58" height="12" rx="6" fill="#78350f" ${L4} transform="rotate(-18 360 298)"/>
      <ellipse cx="392" cy="270" rx="26" ry="12" fill="#374151" ${L4} transform="rotate(-18 392 270)"/>
      <ellipse cx="388" cy="196" rx="20" ry="12" fill="url(#croqueta)" ${L4} transform="rotate(30 388 196)"/>
      <path d="M368,226 q-4,-10 0,-18 M402,230 q6,-10 2,-20" fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
      ${pata(312, 300, 18, 0)}
      <!-- pantalón de cuadros y zuecos -->
      <path d="M150,396 L270,396 L276,432 L216,434 L210,420 L204,434 L144,432 Z" fill="url(#cuadros)" ${L}/>
      <g fill="#f8fafc" ${L4}><ellipse cx="174" cy="444" rx="26" ry="11"/><ellipse cx="246" cy="444" rx="26" ry="11"/></g>
      <!-- chaqueta de cocinera cruzada -->
      <path d="M118,262 C160,240 260,240 302,262 C314,320 306,370 290,404 L130,404 C114,370 106,320 118,262 Z" fill="url(#toga)" ${L}/>
      <path d="M150,262 L250,400" stroke="#cbd5e1" stroke-width="3"/>
      ${[300, 330, 360].map(y => `<circle cx="${190 + (y - 300) / 4}" cy="${y}" r="5" fill="#94a3b8" ${L4}/><circle cx="${238 + (y - 300) / 4}" cy="${y}" r="5" fill="#94a3b8" ${L4}/>`).join('')}
      <path d="M118,280 C96,310 92,340 104,366" fill="none" stroke="#151515" stroke-width="36" stroke-linecap="round"/><path d="M118,280 C96,310 92,340 104,366" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round"/>
      ${pata(108, 372, 18, 0)}
      <!-- pañuelo rojo -->
      <path d="M160,272 L260,272 L214,316 Z" fill="#dc2626" ${L4}/>`,
    delante: `
      <!-- gorro de chef -->
      <circle cx="150" cy="-6" r="30" fill="#fff" ${L4}/><circle cx="198" cy="-30" r="36" fill="#fff" ${L4}/><circle cx="254" cy="-28" r="34" fill="#fff" ${L4}/><circle cx="302" cy="-2" r="28" fill="#fff" ${L4}/>
      <ellipse cx="226" cy="-8" rx="80" ry="28" fill="#fff"/>
      <path d="M124,46 C170,28 270,18 320,32 L322,2 C270,-12 170,-6 124,12 Z" fill="#fff" ${L4}/>
      <path d="M134,30 C180,16 266,10 314,20" fill="none" stroke="#e5e7eb" stroke-width="4"/>`,
  },
  pirata: {
    color: `#1f2937`,
    arriba: 50,
    detras: `
      <!-- sable -->
      <path d="M348,236 C376,206 394,170 398,126 C384,160 364,190 336,222 Z" fill="#e5e7eb" ${L4}/>
      <rect x="326" y="226" width="34" height="10" rx="4" fill="#f59e0b" ${L4} transform="rotate(-40 343 231)"/>
      <path d="M290,280 C318,268 334,252 344,238" fill="none" stroke="#151515" stroke-width="36" stroke-linecap="round"/><path d="M290,280 C318,268 334,252 344,238" fill="none" stroke="url(#rayas)" stroke-width="24" stroke-linecap="round"/>
      ${pata(346, 236, 18, -20)}
      <!-- piernas: una de madera -->
      <path d="M170,400 L166,438" stroke="#151515" stroke-width="34" stroke-linecap="round"/><path d="M170,400 L166,438" stroke="#7c2d12" stroke-width="22" stroke-linecap="round"/>
      <rect x="146" y="432" width="40" height="18" rx="8" fill="#1f2937" ${L4}/>
      <path d="M248,404 L252,452" stroke="#151515" stroke-width="18" stroke-linecap="round"/><path d="M248,404 L252,452" stroke="#d97706" stroke-width="10" stroke-linecap="round"/>
      <!-- camiseta de rayas, chaleco y fajín -->
      <path d="M118,262 C160,240 260,240 302,262 C314,320 306,370 292,404 L128,404 C114,370 106,320 118,262 Z" fill="url(#rayas)" ${L}/>
      <path d="M118,262 C130,320 136,370 140,404 L176,404 C170,340 164,300 162,252 Z M302,262 C290,320 284,370 280,404 L244,404 C250,340 256,300 258,252 Z" fill="#1f2937" ${L4}/>
      <path d="M130,372 C170,388 250,388 292,372 L292,396 C250,410 170,410 130,396 Z" fill="#dc2626" ${L4}/>
      <path d="M118,282 C96,310 94,340 108,364" fill="none" stroke="#151515" stroke-width="36" stroke-linecap="round"/><path d="M118,282 C96,310 94,340 108,364" fill="none" stroke="url(#rayas)" stroke-width="24" stroke-linecap="round"/>
      ${pata(110, 370, 18, 0)}
      <!-- monedas -->
      <g fill="url(#oro)" ${L4}><ellipse cx="300" cy="446" rx="14" ry="6"/><ellipse cx="318" cy="440" rx="14" ry="6"/><ellipse cx="310" cy="432" rx="14" ry="6"/></g>`,
    delante: `
      <!-- sombrero de tres picos -->
      <path d="M96,52 C130,8 176,-4 222,-6 C266,-4 306,4 344,34 C330,-22 284,-52 222,-54 C160,-52 112,-20 96,52 Z" fill="#111827" ${L4}/>
      <path d="M100,46 C140,12 186,2 222,0 C262,2 300,10 338,30" fill="none" stroke="#f59e0b" stroke-width="5"/>
      <g transform="translate(222,-24)"><path d="M-14,-10 L14,10 M-14,10 L14,-10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-2" r="8" fill="#fff"/><circle cx="-3" cy="-3" r="2" fill="#111827"/><circle cx="3" cy="-3" r="2" fill="#111827"/></g>
      <!-- parche en el ojo -->
      <path d="M196,72 L120,46 M240,84 L330,52" stroke="#78350f" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="219" cy="96" rx="22" ry="18" fill="#111827" stroke="#4b5563" stroke-width="3"/>`,
  },
  presentadora: {
    color: `${PIEL}`,
    arriba: 10,
    detras: `
      <!-- brazo izquierdo saludando al público -->
      <path d="M150,282 C112,270 88,236 84,192" fill="none" stroke="#151515" stroke-width="40" stroke-linecap="round"/><path d="M150,282 C112,270 88,236 84,192" fill="none" stroke="url(#lentejuela)" stroke-width="28" stroke-linecap="round"/>
      <path d="M92,214 l-14,-10" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
      ${pata(84, 180, 20, -12)}
      <!-- piernas con zapatos de charol -->
      <path d="M186,392 L180,440 M234,392 L240,440" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M186,392 L180,440 M234,392 L240,440" stroke="#1e1b4b" stroke-width="22" stroke-linecap="round"/>
      <g fill="#111" ${L4}><ellipse cx="172" cy="448" rx="22" ry="11"/><ellipse cx="248" cy="448" rx="22" ry="11"/></g>
      <path d="M160,444 q10,-6 20,-2 M236,444 q10,-6 20,-2" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none"/>
      <!-- chaqueta de lentejuelas -->
      <path d="M142,262 C170,244 250,244 278,262 C292,312 286,362 268,404 L152,404 C134,362 128,312 142,262 Z" fill="url(#lentejuela)" ${L}/>
      <!-- camisa y solapas -->
      <path d="M186,252 L210,332 L234,252 Z" fill="#fff" ${L4}/>
      <path d="M180,252 L210,336 L172,300 L182,286 L166,268 Z" fill="url(#oro)" ${L4}/>
      <path d="M240,252 L210,336 L248,300 L238,286 L254,268 Z" fill="url(#oro)" ${L4}/>
      <circle cx="210" cy="352" r="5" fill="url(#oro)" ${L4}/><circle cx="210" cy="376" r="5" fill="url(#oro)" ${L4}/>
      <!-- brillos de las lentejuelas -->
      <g fill="#fff" opacity=".85"><circle cx="160" cy="300" r="3"/><circle cx="262" cy="320" r="3"/><circle cx="170" cy="372" r="2.5"/><circle cx="252" cy="378" r="2.5"/><circle cx="150" cy="336" r="2"/><circle cx="270" cy="352" r="2"/></g>
      <!-- pajarita -->
      <path d="M210,262 L184,248 L184,278 Z M210,262 L236,248 L236,278 Z" fill="url(#rojo)" ${L4}/><circle cx="210" cy="262" r="8" fill="#be123c" ${L4}/>
      <!-- destellos de plató -->
      <path d="M40,320 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z M388,140 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z M372,360 l3,7 l7,3 l-7,3 l-3,7 l-3,-7 l-7,-3 l7,-3 Z" fill="#fde047"/>`,
    delante: `
      <!-- pajarita (asoma bajo la barbilla) -->
      <g transform="translate(204,258) rotate(-6)"><path d="M0,0 L-26,-13 L-26,15 Z M0,0 L26,-13 L26,15 Z" fill="url(#rojo)" ${L4}/><circle cx="0" cy="1" r="8" fill="#be123c" ${L4}/></g>
      <!-- brazo derecho con el micrófono -->
      <path d="M292,290 C318,292 338,280 346,262" fill="none" stroke="#151515" stroke-width="38" stroke-linecap="round"/><path d="M292,290 C318,292 338,280 346,262" fill="none" stroke="url(#lentejuela)" stroke-width="26" stroke-linecap="round"/>
      <rect x="331" y="206" width="13" height="58" rx="6" fill="#1f2937" ${L4} transform="rotate(-18 337 235)"/>
      <circle cx="328" cy="204" r="17" fill="url(#rejilla)" ${L4}/>
      <path d="M318,198 q8,-8 18,-4" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none"/>
      ${pata(346, 256, 18, -20)}`,
  },
  rasca: {
    // Briska sentada rascándose el culo contra el suelo: cuerpo redondito, patas traseras estiradas hacia delante y una patita levantada
    color: `${PIEL}`,
    detras: `
      <!-- rabo, a la izquierda, curvado sobre el suelo -->
      <path d="M128,418 C74,432 36,404 46,352" fill="none" stroke="#151515" stroke-width="26" stroke-linecap="round"/>
      <path d="M128,418 C74,432 36,404 46,352" fill="none" stroke="${PIEL}" stroke-width="15" stroke-linecap="round"/>
      <path d="M52,372 C56,388 66,398 80,404" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="4" stroke-linecap="round"/>
      <!-- pata trasera de atrás (más oscura), estirada hacia delante -->
      <path d="M200,420 C240,434 290,438 326,434" fill="none" stroke="#151515" stroke-width="44" stroke-linecap="round"/>
      <path d="M200,420 C240,434 290,438 326,434" fill="none" stroke="#202024" stroke-width="33" stroke-linecap="round"/>
      <ellipse cx="338" cy="434" rx="24" ry="16" fill="#202024" ${L}/>
      <path d="M332,424 v18 M342,424 v18 M352,428 v14" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <!-- barriga y espalda -->
      <path d="M142,258 C96,310 88,388 118,426 C148,452 262,452 296,424 C328,388 322,312 282,258 C250,238 176,238 142,258 Z" fill="${PIEL}" ${L}/>
      <path d="M130,300 C122,340 126,380 140,408" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="9" stroke-linecap="round"/>
      <path d="M236,270 C290,300 300,370 270,420" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="16" stroke-linecap="round"/>
      <!-- muslo grande, apoyado en el suelo -->
      <ellipse cx="162" cy="394" rx="58" ry="46" fill="${PIEL2}" ${L}/>
      <path d="M124,382 C136,360 168,354 192,364" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>
      <!-- pata trasera de delante, estirada hacia delante -->
      <path d="M176,410 C220,420 276,420 316,412" fill="none" stroke="#151515" stroke-width="46" stroke-linecap="round"/>
      <path d="M176,410 C220,420 276,420 316,412" fill="none" stroke="${PIEL}" stroke-width="35" stroke-linecap="round"/>
      <path d="M200,398 C240,404 280,404 306,400" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="330" cy="410" rx="26" ry="18" fill="${PIEL}" ${L}/>
      <path d="M322,400 v20 M332,399 v21 M342,402 v16" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <!-- brazo apoyado: baja del hombro y la patita toca el suelo -->
      <path d="M262,300 C282,330 296,362 312,392" fill="none" stroke="#151515" stroke-width="36" stroke-linecap="round"/>
      <path d="M262,300 C282,330 296,362 312,392" fill="none" stroke="${PIEL}" stroke-width="25" stroke-linecap="round"/>
      <ellipse cx="318" cy="396" rx="22" ry="14" fill="${PIEL}" ${L}/>
      <!-- brazo levantado, doblado, con la patita en alto y las almohadillas a la vista -->
      <path d="M250,306 C292,320 330,312 356,282" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/>
      <path d="M250,306 C292,320 330,312 356,282" fill="none" stroke="${PIEL2}" stroke-width="23" stroke-linecap="round"/>
      <g transform="translate(366,262) rotate(-24)"><ellipse cx="0" cy="0" rx="25" ry="22" fill="${PIEL}" ${L}/><ellipse cx="2" cy="4" rx="11" ry="9" fill="#8a5a44"/><circle cx="-12" cy="-9" r="5" fill="#8a5a44"/><circle cx="-3" cy="-14" r="5" fill="#8a5a44"/><circle cx="8" cy="-13" r="5" fill="#8a5a44"/><circle cx="16" cy="-6" r="4.5" fill="#8a5a44"/></g>
      <!-- rayitas de movimiento y polvo detrás -->
      <path d="M96,452 l-34,2 M110,466 l-40,6 M84,436 l-30,-6" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
      <g fill="#e7d9b8" opacity=".85"><circle cx="64" cy="440" r="9"/><circle cx="48" cy="452" r="6"/><circle cx="76" cy="456" r="5"/></g>`,
  },
  bripulgosa: {
    color: `#9a3412`,
    arriba: 60,
    detras: `
      <!-- patas traseras de saltadora (grandes y dobladas) -->
      <path d="M150,360 C110,350 92,392 70,430 L52,448" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M150,360 C110,350 92,392 70,430 L52,448" fill="none" stroke="url(#pulga)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M270,360 C310,350 328,392 350,430 L368,448" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M270,360 C310,350 328,392 350,430 L368,448" fill="none" stroke="url(#pulga)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#3f1d0b" ${L4}><ellipse cx="46" cy="450" rx="16" ry="8"/><ellipse cx="374" cy="450" rx="16" ry="8"/></g>
      <!-- patas del medio y de delante, finitas -->
      <path d="M160,320 C120,318 104,340 96,372 M260,320 C300,318 316,340 324,372" fill="none" stroke="#151515" stroke-width="16" stroke-linecap="round"/>
      <path d="M160,320 C120,318 104,340 96,372 M260,320 C300,318 316,340 324,372" fill="none" stroke="url(#pulga)" stroke-width="8" stroke-linecap="round"/>
      <path d="M168,286 C136,272 112,280 96,300 M252,286 C284,272 308,280 324,300" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round"/>
      <path d="M168,286 C136,272 112,280 96,300 M252,286 C284,272 308,280 324,300" fill="none" stroke="url(#pulga)" stroke-width="7" stroke-linecap="round"/>
      <!-- abdomen de pulga: ovalado, a segmentos y brillante -->
      <path d="M140,270 C150,240 270,240 280,270 C300,320 292,388 250,412 C230,424 190,424 170,412 C128,388 120,320 140,270 Z" fill="url(#pulga)" ${L}/>
      <path d="M150,300 C180,312 240,312 270,300 M146,336 C178,350 242,350 274,336 M154,370 C182,384 238,384 266,370" fill="none" stroke="#431407" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <path d="M178,268 C190,262 206,262 214,266" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="248" cy="300" rx="10" ry="18" fill="#fff" opacity=".28" transform="rotate(-18 248 300)"/>
      <!-- pelillos de pulga -->
      <path d="M140,300 l-12,-4 M136,340 l-12,0 M282,300 l12,-4 M286,340 l12,0" stroke="#151515" stroke-width="3" stroke-linecap="round"/>
      <!-- rayas de salto -->
      <path d="M30,220 l-18,6 M26,250 l-22,2 M392,220 l18,6 M396,250 l22,2" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>`,
    delante: `
      <!-- antenitas -->
      <path d="M196,24 C188,-6 170,-22 150,-30" fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round"/>
      <path d="M236,22 C248,-8 266,-24 288,-28" fill="none" stroke="#151515" stroke-width="7" stroke-linecap="round"/>
      <circle cx="148" cy="-32" r="10" fill="url(#pulga)" ${L4}/><circle cx="290" cy="-30" r="10" fill="url(#pulga)" ${L4}/>
      <circle cx="145" cy="-35" r="3" fill="#fff" opacity=".7"/><circle cx="287" cy="-33" r="3" fill="#fff" opacity=".7"/>`,
  },
  bailarina: {
    color: `${PIEL}`,
    arriba: 50,
    detras: `
      <!-- brazos de ballet -->
      <path d="M140,280 C96,262 72,222 74,176" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/><path d="M140,280 C96,262 72,222 74,176" fill="none" stroke="${PIEL}" stroke-width="22" stroke-linecap="round"/>
      ${pata(76, 168, 18, 0)}
      <path d="M282,282 C320,272 352,262 386,236" fill="none" stroke="#151515" stroke-width="34" stroke-linecap="round"/><path d="M282,282 C320,272 352,262 386,236" fill="none" stroke="${PIEL}" stroke-width="22" stroke-linecap="round"/>
      ${pata(392, 230, 18, 0)}
      <!-- piernas de puntillas con zapatillas y cintas -->
      <path d="M196,392 L190,446 M224,392 L240,446" stroke="#151515" stroke-width="30" stroke-linecap="round"/>
      <path d="M196,392 L190,446 M224,392 L240,446" stroke="${PIEL}" stroke-width="18" stroke-linecap="round"/>
      <g fill="#f9a8d4" ${L4}><path d="M180,430 h20 l-4,26 h-12 Z"/><path d="M230,430 h20 l-2,26 h-12 Z"/></g>
      <path d="M182,420 L200,434 M198,420 L180,434 M232,420 L250,434 M248,420 L230,434" stroke="#ec4899" stroke-width="3"/>
      <!-- maillot -->
      <path d="M150,262 C176,248 244,248 270,262 C278,306 272,344 260,370 L160,370 C148,344 142,306 150,262 Z" fill="url(#rosa)" ${L}/>
      <!-- tutú de capas -->
      <path d="M76,372 ${Array.from({ length: 12 }, (_, i) => `q${11},${16} ${22.5},0`).join(' ')} C300,402 120,402 76,372 Z" fill="#fbcfe8" opacity=".95" ${L4}/>
      <path d="M92,362 ${Array.from({ length: 10 }, (_, i) => `q${12},${16} ${23.6},0`).join(' ')} C300,388 120,388 92,362 Z" fill="#f9a8d4" ${L4}/>
      <ellipse cx="210" cy="360" rx="64" ry="12" fill="#f472b6" ${L4}/>
      <path d="M40,300 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z M380,330 l4,9 l9,4 l-9,4 l-4,9 l-4,-9 l-9,-4 l9,-4 Z" fill="#fde047"/>`,
    delante: `
      <!-- tiara -->
      <g transform="rotate(10 250 12)"><path d="M200,24 L210,-4 L226,14 L240,-16 L254,14 L270,-4 L280,24 Z" fill="#e5e7eb" ${L4}/><circle cx="240" cy="8" r="7" fill="#f472b6" ${L4}/><circle cx="214" cy="12" r="3" fill="#93c5fd"/><circle cx="266" cy="12" r="3" fill="#93c5fd"/></g>`,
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
  // luz desde arriba a la derecha: el lado izquierdo y la parte de abajo más oscuros
  const sombra = gc.createRadialGradient(300 + MARGEN, 160 + ARRIBA, 60, 250 + MARGEN, 260 + ARRIBA, 330);
  sombra.addColorStop(0, 'rgba(0,0,0,0)'); sombra.addColorStop(0.55, 'rgba(0,0,0,0.04)'); sombra.addColorStop(1, 'rgba(10,10,40,0.30)');
  gc.fillStyle = sombra; gc.fillRect(0, 0, ANCHO + 2 * MARGEN, H);
  // sombra de la cabeza sobre el cuerpo
  gc.fillStyle = 'rgba(20,10,40,0.16)'; gc.beginPath(); gc.ellipse(246 + MARGEN, 262 + ARRIBA, 104, 26, -0.18, 0, Math.PI * 2); gc.fill();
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
  const extra = `<ellipse cx="226" cy="156" rx="17" ry="10" fill="#fb7185" opacity=".38"/>` + (window.B === 'sirena' ? `<g transform="${CUERPO}">` + Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 182 + t * 116, y = 262 + Math.sin(t * Math.PI) * 18; return `<circle cx="${x}" cy="${y}" r="7" fill="#fdf4ff" ${L4}/>`; }).join('') + '</g>' : '');
  await pon(g, extra);
  document.body.appendChild(c);
  return c.toDataURL('image/png');
};
