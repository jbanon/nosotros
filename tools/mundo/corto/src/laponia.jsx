// Recortable de Laponia: la tundra a la hora azul (con o sin aurora), la maestra Aila de cuerpo entero, los renos del rebaño,
// el trineo viejo, la caja de juguetes y las huellas. Todo dibujado aquí; nada de fuera.
import React from 'react';
import {useCurrentFrame} from 'remotion';

export const L = {noche: '#101c40', azul: '#27407c', hielo: '#c9d6ea', nieve: '#ffffff', nieve2: '#e4ebf5', aurora: '#46e0a0', lila: '#a070f0', rojo: '#a8243a', abeto: '#1f4a44', tinta: '#17233a', pelo: '#a8855f', pelo2: '#8a6a4e', cuerna: '#e6cfa4', oro: '#e0b354', madera: '#6a4426'};
export const PINCEL_FI = "'PincelFi', 'Nunito', sans-serif";

/** La aurora: tres cortinas que se mecen. «k»: cuánto se ve (0-1). */
export const Aurora = ({k = 1, y = 0}) => {
  const f = useCurrentFrame();
  const banda = (i, y0, alto, color) => {
    const a = Math.sin(f / 38 + i) * 40, b = Math.cos(f / 31 + i * 2) * 50;
    return <path key={i} d={`M-60 ${y0 + a} C240 ${y0 - 190 + b} 420 ${y0 + 150 - a} 620 ${y0 - 60 + b} S960 ${y0 - 200 + a} 1140 ${y0 - 40 - b} L1140 ${y0 + alto - b} C960 ${y0 + alto - 160 + a} 800 ${y0 + alto + 60 + b} 620 ${y0 + alto - 20 + b} S240 ${y0 + alto - 120 + b} -60 ${y0 + alto + a}Z`} fill={`url(#au${color})`} opacity={.55 + .3 * Math.sin(f / 23 + i * 1.7)} />;
  };
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: k}}>
      <defs>
        <linearGradient id="au0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={L.aurora} stopOpacity="0" /><stop offset=".5" stopColor={L.aurora} stopOpacity=".85" /><stop offset="1" stopColor={L.aurora} stopOpacity="0" /></linearGradient>
        <linearGradient id="au1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={L.lila} stopOpacity="0" /><stop offset=".5" stopColor={L.lila} stopOpacity=".7" /><stop offset="1" stopColor={L.aurora} stopOpacity="0" /></linearGradient>
      </defs>
      <g transform={`translate(0 ${y})`}>{banda(0, 520, 380, 0)}{banda(1, 330, 300, 1)}{banda(2, 700, 300, 0)}</g>
    </svg>
  );
};

const Abeto = ({x, y, k = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 -330 C28 -290 44 -230 48 -160 C56 -100 70 -50 82 0 L-82 0 C-70 -50 -56 -100 -48 -160 C-44 -230 -28 -290 0 -330Z" fill={L.abeto} />
    <path d="M0 -330 C24 -296 36 -260 40 -220 C16 -238 -16 -238 -40 -220 C-36 -260 -24 -296 0 -330Z M-50 -160 C-18 -182 18 -182 50 -160 L58 -110 C22 -132 -22 -132 -58 -110Z M-66 -56 C-24 -82 24 -82 66 -56 L74 -14 C26 -40 -26 -40 -74 -14Z" fill={L.nieve} />
  </g>
);

/** La tundra: cielo de la hora azul, estrellas, dos montes pelados, abetos cargados y nieve hasta abajo. */
export const Tundra = ({noche = 0, cabana = false, abetos = true}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${noche ? '#070c1e' : '#27407c'} 0%, ${noche ? '#1b2a58' : '#8f8fc4'} 40%, ${noche ? '#2b3f78' : '#f0c9d2'} 62%)`, overflow: 'hidden'}}>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
        {Array.from({length: 26}, (_, i) => <circle key={i} cx={(i * 197 + 60) % 1080} cy={(i * 131 + 40) % 760} r={2 + (i % 3)} fill="#fff" opacity={.35 + .45 * Math.abs(Math.sin(f / 20 + i))} />)}
        <path d="M0 1130 C120 1010 260 960 390 990 C470 1010 530 1070 610 1070 C710 1070 790 940 930 930 C1000 926 1050 950 1080 980 L1080 1300 L0 1300Z" fill={noche ? '#1b2848' : '#6f84b4'} />
        <path d="M290 986 C330 976 380 978 420 990 C450 1000 474 1016 496 1030 C430 1016 360 1000 290 986Z M880 938 C930 928 986 936 1030 956 C1050 966 1068 980 1080 992 C1014 968 948 950 880 938Z" fill="#fff" opacity=".5" />
        <path d="M0 1200 C180 1150 400 1150 620 1180 S940 1200 1080 1160 L1080 1920 L0 1920Z" fill={noche ? '#c3d0e8' : L.nieve} />
        <path d="M0 1420 C220 1370 480 1380 700 1420 S980 1440 1080 1410 L1080 1920 L0 1920Z" fill={noche ? '#aebde0' : L.nieve2} />
        {abetos && <><Abeto x={70} y={1300} k={1.25} /><Abeto x={230} y={1240} k={.8} /><Abeto x={1010} y={1310} k={1.3} /><Abeto x={870} y={1236} k={.75} /></>}
        {cabana && <g transform="translate(250 1250) scale(1.5)">
          <path d="M-70 60 V4 H70 V60Z" fill={L.madera} /><path d="M-70 22 H70 M-70 40 H70" stroke="#3a2412" strokeWidth="3" opacity=".5" />
          <path d="M-90 8 L0 -58 L90 8Z" fill={L.nieve} stroke={L.madera} strokeWidth="4" strokeLinejoin="round" />
          <rect x="-48" y="18" width="30" height="26" fill="#f9c860" /><path d="M-33 18 V44 M-48 31 H-18" stroke={L.madera} strokeWidth="3" />
          <rect x="14" y="14" width="28" height="46" fill={L.rojo} />
        </g>}
      </svg>
    </div>
  );
};

/** Un reno del rebaño, de lado. Se ancla por las patas en (x, y). */
export const Reno = ({x, y, k = 1, espejo = false, brinco = 0}) => (
  <svg width={240 * k} height={220 * k} viewBox="0 0 120 110" style={{position: 'absolute', left: x - 120 * k, top: y - 220 * k - brinco, overflow: 'visible', transform: espejo ? 'scaleX(-1)' : 'none'}}>
    <g stroke={L.cuerna} strokeWidth="5" strokeLinecap="round" fill="none"><path d="M84 30 C82 16 88 6 100 2 M88 16 C80 10 78 4 80 -2 M92 10 C100 12 106 10 110 4" /></g>
    <path d="M30 104 V72 M44 104 V74 M74 104 V74 M88 104 V72" stroke={L.tinta} strokeWidth="9" strokeLinecap="round" />
    <path d="M30 104 V72 M44 104 V74 M74 104 V74 M88 104 V72" stroke={L.pelo2} strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="58" cy="62" rx="40" ry="22" fill={L.pelo} stroke={L.tinta} strokeWidth="4" />
    <path d="M84 56 C86 40 88 34 92 30 C104 28 112 34 114 42 C112 50 104 52 96 50 C94 58 90 64 84 66Z" fill={L.pelo} stroke={L.tinta} strokeWidth="4" strokeLinejoin="round" />
    <ellipse cx="18" cy="56" rx="7" ry="9" fill="#f4ead8" stroke={L.tinta} strokeWidth="3" />
    <circle cx="100" cy="38" r="2.6" fill={L.tinta} /><circle cx="113" cy="43" r="3" fill={L.tinta} />
  </svg>
);

/**
 * La maestra Aila, de frente y de cuerpo entero: rena parda con la pechera clara, cuerna de invierno y cencerro.
 * Se ancla por abajo en (x, y). «mastica»: rumia; «pata»: lo que levanta la pata delantera (0-1); «boca»: la abre para hablar.
 */
export const Aila = ({x, y, k = 1, mastica = true, pata = 0, boca = 0, espejo = false}) => {
  const f = useCurrentFrame();
  const m = mastica ? Math.sin(f / 5) * 5 : 0, T = L.tinta;
  return (
    <svg width={600 * k} height={760 * k} viewBox="0 0 300 380" style={{position: 'absolute', left: x - 300 * k, top: y - 760 * k, overflow: 'visible', transform: espejo ? 'scaleX(-1)' : 'none', filter: 'drop-shadow(0 12px 10px rgba(10,20,50,.35))'}}>
      {/* patas de atrás */}
      <path d="M96 372 V280 M204 372 V280" stroke={T} strokeWidth="30" strokeLinecap="round" /><path d="M96 372 V280 M204 372 V280" stroke={L.pelo2} strokeWidth="20" strokeLinecap="round" />
      {/* cuerpo */}
      <ellipse cx="150" cy="262" rx="92" ry="70" fill={L.pelo} stroke={T} strokeWidth="6" />
      <path d="M150 210 C186 210 200 250 196 290 C190 322 172 334 150 334 C128 334 110 322 104 290 C100 250 114 210 150 210Z" fill="#f4ead8" />
      {/* patas de delante: una se levanta para sellar */}
      <path d="M124 372 V300" stroke={T} strokeWidth="30" strokeLinecap="round" /><path d="M124 372 V300" stroke={L.pelo} strokeWidth="20" strokeLinecap="round" /><path d="M112 372 h24" stroke={T} strokeWidth="12" strokeLinecap="round" />
      <g transform={`rotate(${-pata * 62} 178 300)`}><path d="M178 372 V300" stroke={T} strokeWidth="30" strokeLinecap="round" /><path d="M178 372 V300" stroke={L.pelo} strokeWidth="20" strokeLinecap="round" /><path d="M166 372 h24" stroke={T} strokeWidth="12" strokeLinecap="round" /></g>
      {/* la cuerna */}
      {[1, -1].map(s => <g key={s} transform={`translate(150 0) scale(${s} 1)`}>
        <path d="M30 92 C44 60 70 40 106 26 M58 58 C56 34 62 16 74 0 M84 40 C102 40 118 48 130 62 M40 74 C56 66 72 66 86 74" fill="none" stroke={T} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M30 92 C44 60 70 40 106 26 M58 58 C56 34 62 16 74 0 M84 40 C102 40 118 48 130 62 M40 74 C56 66 72 66 86 74" fill="none" stroke={L.cuerna} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </g>)}
      {/* orejas y cabeza */}
      <path d="M96 118 C70 108 50 114 38 132 C54 146 74 148 96 138Z M204 118 C230 108 250 114 262 132 C246 146 226 148 204 138Z" fill={L.pelo2} stroke={T} strokeWidth="6" strokeLinejoin="round" />
      <path d="M150 78 C190 78 214 106 214 142 C214 166 204 182 198 200 C192 222 174 234 150 234 C126 234 108 222 102 200 C96 182 86 166 86 142 C86 106 110 78 150 78Z" fill={L.pelo} stroke={T} strokeWidth="6" strokeLinejoin="round" />
      <g transform={`translate(${m} 0)`}>
        <path d="M150 164 C178 164 192 180 192 200 C192 220 174 232 150 232 C126 232 108 220 108 200 C108 180 122 164 150 164Z" fill="#f4ead8" />
        <path d="M130 178 C136 170 164 170 170 178 C170 190 162 196 150 196 C138 196 130 190 130 178Z" fill={T} />
        {boca > 0 ? <ellipse cx="152" cy="214" rx="14" ry={3 + boca} fill="#5a1f2a" stroke={T} strokeWidth="3" /> : <path d="M132 212 C144 220 160 218 172 208" fill="none" stroke={T} strokeWidth="5" strokeLinecap="round" />}
      </g>
      <path d="M116 138 C122 130 132 130 138 138 M162 138 C168 130 178 130 184 138" fill="none" stroke={T} strokeWidth="6" strokeLinecap="round" />
      <path d="M110 122 L134 116 M190 122 L166 116" stroke={T} strokeWidth="5" strokeLinecap="round" />
      {/* collar y cencerro */}
      <path d="M106 240 C134 256 166 256 194 240" fill="none" stroke={L.rojo} strokeWidth="13" strokeLinecap="round" />
      <path d="M138 250 H162 L170 282 H130Z" fill={L.oro} stroke={T} strokeWidth="5" strokeLinejoin="round" /><circle cx="150" cy="286" r="6" fill={T} />
    </svg>
  );
};

/** La caja de juguetes, con su etiqueta. */
export const CajaJuguetes = ({x, y, k = 1, oso = 0}) => (
  <svg width={760 * k} height={520 * k} viewBox="0 0 380 260" style={{position: 'absolute', left: x - 380 * k, top: y - 520 * k, overflow: 'visible', filter: 'drop-shadow(0 16px 12px rgba(10,20,50,.35))'}}>
    {/* el oso del tambor, que asoma */}
    <g transform={`translate(300 ${92 - oso * 8})`}><circle cx="-16" cy="-34" r="9" fill="#8a5a34" stroke="#3a2412" strokeWidth="4" /><circle cx="16" cy="-34" r="9" fill="#8a5a34" stroke="#3a2412" strokeWidth="4" /><circle cx="0" cy="-16" r="24" fill="#a8743c" stroke="#3a2412" strokeWidth="4" /><circle cx="-8" cy="-20" r="3" fill="#3a2412" /><circle cx="8" cy="-20" r="3" fill="#3a2412" /><ellipse cx="0" cy="-8" rx="8" ry="6" fill="#e7c896" stroke="#3a2412" strokeWidth="3" /></g>
    <path d="M20 96 L360 96 L340 250 L40 250Z" fill="#c79a5b" stroke="#5a3418" strokeWidth="6" strokeLinejoin="round" />
    <path d="M20 96 L360 96 L352 128 L28 128Z" fill="#a87c42" stroke="#5a3418" strokeWidth="6" strokeLinejoin="round" />
    {[100, 190, 280].map(px => <path key={px} d={`M${px} 130 L${px + (px - 190) * -.06} 248`} stroke="#5a3418" strokeWidth="4" opacity=".5" />)}
    <rect x="86" y="158" width="208" height="62" rx="6" fill="#fff4dc" stroke={L.rojo} strokeWidth="5" />
    <text x="190" y="186" textAnchor="middle" fontFamily="PincelFi, Nunito, sans-serif" fontWeight="700" fontSize="24" fill={L.rojo} letterSpacing="2">SÄRKYVÄÄ</text>
    <text x="190" y="208" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="15" fill={L.tinta} letterSpacing="1">JUGUETES · LAPPI</text>
  </svg>
);

/** El trineo viejo de Eero, de lado. */
export const Trineo = ({x, y, k = 1, giro = 0}) => (
  <svg width={520 * k} height={200 * k} viewBox="0 0 260 100" style={{position: 'absolute', left: x - 260 * k, top: y - 200 * k, overflow: 'visible', transform: `rotate(${giro}deg)`, transformOrigin: '50% 100%'}}>
    <path d="M14 92 H214 C240 92 250 76 244 58" fill="none" stroke="#3a2412" strokeWidth="12" strokeLinecap="round" /><path d="M14 92 H214 C240 92 250 76 244 58" fill="none" stroke="#b9824a" strokeWidth="6" strokeLinecap="round" />
    <path d="M50 90 V62 M120 90 V62 M190 90 V62" stroke="#3a2412" strokeWidth="9" />
    <rect x="30" y="48" width="180" height="18" rx="6" fill={L.rojo} stroke="#3a2412" strokeWidth="5" />
  </svg>
);

/** Dos rayas de trineo y pisadas que suben por el monte y se acaban. «k»: cuánto se han dibujado (0-1). */
export const Huellas = ({k = 1, dx = 150}) => {
  const d1 = 'M620 1900 C560 1700 600 1560 700 1470 S860 1330 880 1230', d2 = 'M700 1900 C640 1710 680 1580 770 1500 S920 1360 944 1250';
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible', transform: `translateX(${dx}px)`}}>
      {[d1, d2].map((d, i) => <path key={i} d={d} fill="none" stroke="#5f76a8" strokeWidth="12" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - k} />)}
      {Array.from({length: 12}, (_, i) => { const u = i / 12; return u < k ? <ellipse key={i} cx={660 - Math.sin(u * 3) * 40 + u * 250 + (i % 2) * 26} cy={1880 - u * 640} rx="12" ry="8" fill="#5f76a8" /> : null; })}
    </svg>
  );
};
