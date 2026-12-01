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
  <radialGradient id="cristal" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e0f2fe" stop-opacity=".45"/><stop offset=".6" stop-color="#bae6fd" stop-opacity=".12"/><stop offset="1" stop-color="#7dd3fc" stop-opacity=".3"/></radialGradient>
</defs>`;

const BRISKAS = {
  cachas: {
    detras: `
      <!-- brazos sacando bíceps -->
      <path d="M118,262 C80,250 48,262 40,292 C36,312 60,320 82,306 C100,296 116,290 128,292 Z" fill="${PIEL}" ${L}/>
      <path d="M44,296 C30,260 28,222 40,196 L74,200 C72,232 76,262 84,292 Z" fill="${PIEL}" ${L}/>
      <ellipse cx="66" cy="262" rx="30" ry="22" fill="${PIEL2}" opacity=".9"/>
      ${pata(56, 190, 24, -10)}
      <path d="M302,262 C340,250 372,262 380,292 C384,312 360,320 338,306 C320,296 304,290 292,292 Z" fill="${PIEL}" ${L}/>
      <path d="M376,296 C390,260 392,222 380,196 L346,200 C348,232 344,262 336,292 Z" fill="${PIEL}" ${L}/>
      <ellipse cx="354" cy="262" rx="30" ry="22" fill="${PIEL2}" opacity=".9"/>
      <!-- pesa de croquetas en la pata derecha -->
      <rect x="318" y="181" width="96" height="9" rx="4" fill="#9ca3af" ${L4}/>
      <ellipse cx="322" cy="185" rx="15" ry="26" fill="url(#croqueta)" ${L4}/>
      <ellipse cx="408" cy="185" rx="15" ry="26" fill="url(#croqueta)" ${L4}/>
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
      <ellipse cx="210" cy="362" rx="88" ry="76" fill="url(#verde)" ${L}/>
      <ellipse cx="210" cy="378" rx="54" ry="52" fill="#fef08a" opacity=".9"/>
      <path d="M180,350 h60 M176,372 h68 M182,394 h56" stroke="#eab308" stroke-width="3" opacity=".6" stroke-linecap="round"/>
      <circle cx="140" cy="340" r="9" fill="#f97316"/><circle cx="282" cy="352" r="10" fill="#f97316"/><circle cx="150" cy="398" r="7" fill="#f97316"/><circle cx="276" cy="400" r="7" fill="#f97316"/>`,
  },
  filosofa: {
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
    detras: `
      <!-- melena -->
      <path d="${(() => { let d = ''; const cx = 212, cy = 150, n = 20; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 150 : 196; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r * 0.92).toFixed(1); } return d + 'Z'; })()}" fill="url(#melena)" ${L}/>
      <circle cx="212" cy="150" r="140" fill="#d97706" opacity=".55"/>
      <!-- cola con borla -->
      <path d="M290,420 C350,430 380,380 372,330" fill="none" stroke="#151515" stroke-width="22" stroke-linecap="round"/>
      <path d="M290,420 C350,430 380,380 372,330" fill="none" stroke="#e0b067" stroke-width="12" stroke-linecap="round"/>
      <path d="M372,300 C392,306 398,326 384,338 C372,346 356,340 358,326 C356,312 362,302 372,300 Z" fill="#92400e" ${L4}/>
      <!-- cuerpo sentado -->
      <ellipse cx="212" cy="370" rx="98" ry="80" fill="url(#leon)" ${L}/>
      <ellipse cx="212" cy="388" rx="52" ry="50" fill="#fbe3b5" opacity=".9"/>
      <path d="M168,380 L164,440 M256,380 L260,440" stroke="#151515" stroke-width="40" stroke-linecap="round"/>
      <path d="M168,380 L164,440 M256,380 L260,440" stroke="#e7b66e" stroke-width="28" stroke-linecap="round"/>
      <g fill="#e7b66e" ${L4}><ellipse cx="160" cy="446" rx="24" ry="14"/><ellipse cx="264" cy="446" rx="24" ry="14"/></g>
      <path d="M150,446 v-6 M160,447 v-8 M170,446 v-6 M254,446 v-6 M264,447 v-8 M274,446 v-6" stroke="#151515" stroke-width="3" stroke-linecap="round"/>`,
    delante: `<g transform="rotate(18 340 40)"><path d="M306,56 L312,22 L328,42 L340,14 L352,42 L368,22 L374,56 Z" fill="url(#oro)" ${L4}/><circle cx="340" cy="44" r="5" fill="#ef4444"/><circle cx="320" cy="48" r="3.5" fill="#3b82f6"/><circle cx="360" cy="48" r="3.5" fill="#3b82f6"/></g>`,
  },
  astronauta: {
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
      <ellipse cx="210" cy="146" rx="176" ry="168" fill="url(#cristal)" stroke="#e5e7eb" stroke-width="10"/>
      <ellipse cx="210" cy="146" rx="176" ry="168" fill="none" stroke="#151515" stroke-width="3"/>
      <path d="M90,80 C110,44 150,22 196,16" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="210" cy="288" rx="112" ry="22" fill="#d1d5db" ${L}/>`,
  },
  sirena: {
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
};

// Contorno de la cabeza en la imagen original (sin el cuerpo de pájaro)
const CABEZA = [[90, 12], [120, 4], [165, 0], [215, 4], [236, 14], [254, 40], [268, 64], [269, 100], [267, 125], [266, 160], [248, 168], [232, 172], [222, 178], [206, 196], [196, 196], [170, 186], [140, 172], [128, 163], [118, 152], [104, 141], [90, 137], [80, 126], [66, 108], [48, 94], [38, 74], [44, 56], [60, 44], [80, 22]];
const cargar = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
const svg = cuerpo => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">${defs}${cuerpo}</svg>`);

window.salida = async () => {
  const b = BRISKAS[window.B];
  const c = document.createElement('canvas'); c.width = ANCHO; c.height = ALTO; const g = c.getContext('2d');
  // Cuello de pelo negro detrás de la cabeza (tapa el corte del recorte)
  if (b.cuello !== false) g.drawImage(await cargar(svg(`<path d="M150,196 C190,214 250,240 300,232 C318,250 318,286 300,300 C250,318 170,318 128,300 C116,270 124,226 150,196 Z" fill="${PIEL}" ${L}/><path d="M168,236 C200,252 240,262 280,258" fill="none" stroke="${PIEL2}" stroke-width="8" stroke-linecap="round"/>`)), 0, 0);
  g.drawImage(await cargar(svg(b.detras || '')), 0, 0);
  // Cabeza recortada
  const cab = await cargar('briskabird.png');
  g.save(); g.beginPath();
  CABEZA.forEach(([x, y], i) => { const X = 60 + (x - 36) * 1.3, Y = 10 + y * 1.3; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
  g.closePath(); g.clip();
  g.drawImage(cab, 60 - 36 * 1.3, 10, cab.width * 1.3, cab.height * 1.3);
  g.restore();
  if (b.delante) g.drawImage(await cargar(svg(b.delante)), 0, 0);
  // Coloretes (todas) y collar de perlas (sirena)
  const extra = `<ellipse cx="226" cy="156" rx="17" ry="10" fill="#fb7185" opacity=".38"/>` + (window.B === 'sirena' ? Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 182 + t * 116, y = 262 + Math.sin(t * Math.PI) * 18; return `<circle cx="${x}" cy="${y}" r="7" fill="#fdf4ff" ${L4}/>`; }).join('') : '');
  g.drawImage(await cargar(svg(extra)), 0, 0);
  document.body.appendChild(c);
  return c.toDataURL('image/png');
};
