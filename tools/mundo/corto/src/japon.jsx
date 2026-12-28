// Recortable de Japón: el santuario de la escalera, el maestro Baozi de cuerpo entero, la ola de tinta y lo que sale en las
// pruebas (gente con paraguas, el bonsái, el melocotón). Todo dibujado aquí; nada de fuera.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, Farol} from './piezas.jsx';

export const J = {indigo: '#25406e', indigoOsc: '#162a4c', sakura: '#f6b9c8', rojo: '#c8372b', papel: '#f4efe2', tinta: '#1c1a17'};
export const PINCEL_JA = "'PincelJa', 'Pincel', serif";

/** El santuario: cielo de tarde, el Fuji al fondo, cedros, la puerta roja (torii) y la escalera de piedra, de frente. */
export const Santuario = ({faroles = true}) => (
  <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#f3c9b6 0%,#fbe6d2 34%,#e6ecec 62%)', overflow: 'hidden'}}>
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
      <circle cx="800" cy="250" r="96" fill={J.rojo} />
      {/* el monte, lejos */}
      <path d="M250 1010 L470 640 Q540 600 610 640 L830 1010Z" fill="#9db0c9" />
      <path d="M470 640 Q540 600 610 640 L650 708 L610 690 L580 730 L540 694 L500 732 L468 692 L430 708Z" fill="#fbf8f0" />
      <rect x="0" y="960" width="1080" height="260" fill="#c9d6c4" />
      {/* cedros a los lados */}
      {[[-30, 1.25], [120, 1], [960, 1], [1110, 1.25]].map(([x, k], i) => (
        <g key={i} transform={`translate(${x} 1200) scale(${k})`}>
          <rect x="-14" y="-120" width="28" height="140" fill="#4a3320" />
          {[0, 1, 2, 3, 4].map(n => <path key={n} d={`M0 ${-760 + n * 130} L${-70 - n * 22} ${-560 + n * 130} L${70 + n * 22} ${-560 + n * 130}Z`} fill={n % 2 ? '#2f5a48' : '#274d3e'} />)}
        </g>
      ))}
      {/* el torii */}
      <g>
        {[262, 818].map(x => <g key={x}><rect x={x - 34} y="560" width="68" height="650" fill={J.rojo} /><rect x={x - 34} y="560" width="18" height="650" fill="rgba(255,255,255,.16)" /><rect x={x - 46} y="1150" width="92" height="60" fill="#2a2420" /></g>)}
        <rect x="170" y="690" width="740" height="52" fill={J.rojo} /><rect x="170" y="690" width="740" height="12" fill="rgba(255,255,255,.16)" />
        <rect x="506" y="590" width="68" height="100" fill={J.rojo} />
        <path d="M96 520 Q540 590 984 520 L972 584 Q540 648 108 584Z" fill={J.rojo} />
        <path d="M70 478 Q540 556 1010 478 L992 528 Q540 598 88 528Z" fill="#2a2420" />
      </g>
      {/* la escalera */}
      {Array.from({length: 8}, (_, i) => (
        <g key={i}>
          <rect x="0" y={1200 + i * 92} width="1080" height="92" fill={i % 2 ? '#cfc8b8' : '#dbd5c6'} />
          <rect x="0" y={1200 + i * 92} width="1080" height="14" fill="#f1ecdf" />
          <rect x="0" y={1278 + i * 92} width="1080" height="14" fill="rgba(70,60,40,.2)" />
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={i} cx={90 + i * 190 + (i % 2) * 40} cy={1250 + i * 110} rx="46" ry="9" fill="rgba(90,120,70,.25)" />)}
    </svg>
    {faroles && <><Farol x={380} y={736} k={1.25} fase={0} /><Farol x={700} y={736} k={1.25} fase={2} /></>}
  </div>
);

/** Una bola de arroz (onigiri), para las manos del maestro. */
const Onigiri = ({x, y, k = 1, giro = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${k})`}>
    <path d="M0 -20 Q8 -20 18 2 Q24 16 12 18 L-12 18 Q-24 16 -18 2 Q-8 -20 0 -20Z" fill="#fff" stroke={J.tinta} strokeWidth="3" strokeLinejoin="round" />
    <rect x="-9" y="4" width="18" height="15" rx="2" fill="#23302a" />
  </g>
);

/**
 * El maestro Baozi, sentado: panda muy redondo, cinturón blanco, sombrero de paja a la espalda y una bola de arroz en cada mano.
 * Se ancla por abajo en (x, y). «gira»: grados que rueda; «boca»: cuánto la abre; «sellada»: lleva el sello en la barriga;
 * «duerme»: ojos cerrados; «manos»: lo que levanta los brazos (0-1).
 */
export const Baozi = ({x, y, k = 1, gira = 0, boca = 0, sellada = false, duerme = false, manos = 0, arroz = true}) => {
  const T = J.tinta;
  return (
    <svg width={520 * k} height={640 * k} viewBox="0 0 260 320" style={{position: 'absolute', left: x - 260 * k, top: y - 640 * k, overflow: 'visible', transformOrigin: '50% 62%', transform: `rotate(${gira}deg)`, filter: 'drop-shadow(0 12px 10px rgba(40,20,5,.3))'}}>
      {/* patas de atrás */}
      <ellipse cx="62" cy="292" rx="44" ry="26" fill={T} /><ellipse cx="198" cy="292" rx="44" ry="26" fill={T} />
      <ellipse cx="50" cy="294" rx="16" ry="11" fill="#4a443b" /><ellipse cx="210" cy="294" rx="16" ry="11" fill="#4a443b" />
      {/* la barriga */}
      <ellipse cx="130" cy="226" rx="108" ry="86" fill="#fbf8f0" stroke={T} strokeWidth="5" />
      <path d="M52 176 Q130 150 208 176 Q190 150 130 146 Q70 150 52 176Z" fill={T} />
      <ellipse cx="96" cy="206" rx="34" ry="22" fill="#fff" opacity=".8" />
      {sellada && <g transform="translate(150 232) rotate(9)"><rect x="-27" y="-27" width="54" height="54" rx="9" fill={J.rojo} opacity=".92" /><rect x="-20" y="-20" width="40" height="40" rx="5" fill="none" stroke="#fff4dc" strokeWidth="2.5" opacity=".8" /><path d="M-9 -10h18v20h-18zM-9 0h18" fill="none" stroke="#fff4dc" strokeWidth="4" /></g>}
      {/* el cinturón blanco, que es el único que le cierra */}
      <path d="M26 252 Q130 284 234 252" fill="none" stroke={T} strokeWidth="19" strokeLinecap="round" />
      <path d="M26 252 Q130 284 234 252" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" />
      <path d="M122 270 l-16 34 M138 270 l14 36" stroke={T} strokeWidth="13" strokeLinecap="round" /><path d="M122 270 l-16 34 M138 270 l14 36" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="130" cy="270" r="10" fill="#fff" stroke={T} strokeWidth="3.5" />
      {/* brazos, con sus bolas de arroz */}
      <g transform={`rotate(${-manos * 70} 44 196)`}><ellipse cx="34" cy="216" rx="24" ry="44" transform="rotate(18 34 216)" fill={T} />{arroz && <Onigiri x={22} y={256} k={1.15} giro={-12} />}</g>
      <g transform={`rotate(${manos * 70} 216 196)`}><ellipse cx="226" cy="216" rx="24" ry="44" transform="rotate(-18 226 216)" fill={T} />{arroz && <Onigiri x={238} y={256} k={1.15} giro={12} />}</g>
      {/* la cabeza (la misma del resto de la app), con el sombrero detrás */}
      <g transform="translate(30 -6) scale(2)">
        <ellipse cx="50" cy="40" rx="46" ry="33" fill="#dcb96c" stroke="#3a2a14" strokeWidth="2.2" />
        <ellipse cx="50" cy="40" rx="33" ry="23" fill="none" stroke="#3a2a14" strokeWidth="1" opacity=".45" />
        <ellipse cx="50" cy="40" rx="20" ry="13.5" fill="none" stroke="#3a2a14" strokeWidth="1" opacity=".4" />
        <path d="M50 7v12M21 16l9 9M79 16l-9 9M5 37h13M95 37H82" stroke="#3a2a14" strokeWidth="1" opacity=".4" />
        <circle cx="24" cy="33" r="12.5" fill={T} /><circle cx="76" cy="33" r="12.5" fill={T} />
        <circle cx="24.5" cy="34" r="5.5" fill="#4a443b" /><circle cx="75.5" cy="34" r="5.5" fill="#4a443b" />
        <path d="M50 26c22 0 37 14 37 34 0 19-15 32-37 32S13 79 13 60c0-20 15-34 37-34z" fill="#fbf8f0" stroke={T} strokeWidth="2.4" />
        <path d="M50 28c19 0 32 11 34.5 27-8-10-20-15-34.5-15S23.5 45 15.5 55C18 39 31 28 50 28z" fill="#fff" opacity=".8" />
        <ellipse cx="34" cy="56" rx="9.5" ry="11.5" transform="rotate(24 34 56)" fill={T} />
        <ellipse cx="66" cy="56" rx="9.5" ry="11.5" transform="rotate(-24 66 56)" fill={T} />
        {duerme
          ? <path d="M31.5 56q4.500 3.500 9 0M59.500 56q4.500 3.500 9 0" fill="none" stroke="#fbf8f0" strokeWidth="2" strokeLinecap="round" />
          : <><circle cx="36" cy="55" r="4" fill="#fbf8f0" /><circle cx="64" cy="55" r="4" fill="#fbf8f0" /><circle cx="36.8" cy="55.6" r="2.2" fill={T} /><circle cx="63.2" cy="55.6" r="2.2" fill={T} /><circle cx="37.6" cy="54.6" r=".8" fill="#fff" /><circle cx="64" cy="54.6" r=".8" fill="#fff" /></>}
        <circle cx="25" cy="70" r="6" fill="#f0a39a" opacity=".55" /><circle cx="75" cy="70" r="6" fill="#f0a39a" opacity=".55" />
        <path d="M45 66.500c2.500-2 7.500-2 10 0 1.400 1.200-1.400 4.500-5 4.500s-6.400-3.300-5-4.500z" fill={T} />
        {boca > 0
          ? <ellipse cx="50" cy={77 + boca * .3} rx={5 + boca * .25} ry={2 + boca * .8} fill="#8c1c16" stroke={T} strokeWidth="1.8" />
          : <path d="M50 71v3.500M41 76c3 3.600 6.500 3.200 9-1.500 2.500 4.700 6 5.100 9 1.500" fill="none" stroke={T} strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />}
        <ellipse cx="62" cy="82" rx="3" ry="1.7" transform="rotate(-28 62 82)" fill="#fff" stroke={T} strokeWidth="1" />
      </g>
    </svg>
  );
};

/** La ola de tinta: un rizo grande con dedos de espuma, que sube y baja un poco. «fase» la mueve. */
export const Ola = ({fase = 0, y = 0}) => {
  const b = Math.sin(fase) * 16;
  const espuma = [[986, 862], [1012, 912], [1004, 968], [968, 1010], [918, 1040], [960, 820], [918, 786], [868, 764], [812, 752]];
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <g transform={`translate(0 ${y + b})`}>
        <path d="M-60 1540 C120 1420 250 1060 500 860 C680 720 900 720 1000 880 C930 800 810 810 770 900 C730 990 800 1080 900 1070 C780 1170 650 1120 610 1020 C560 1200 660 1420 1140 1520 L1140 1980 L-60 1980Z" fill={J.indigo} />
        <path d="M60 1560 C220 1440 330 1150 520 960 M200 1600 C330 1480 420 1260 560 1090 M360 1640 C440 1540 500 1400 590 1260" fill="none" stroke="#6f8fc0" strokeWidth="14" strokeLinecap="round" opacity=".7" />
        <path d="M-60 1540 C120 1420 250 1060 500 860 C680 720 900 720 1000 880" fill="none" stroke={J.papel} strokeWidth="26" strokeLinecap="round" />
        {espuma.map(([x, yy], i) => <g key={i}><circle cx={x} cy={yy} r={26 - (i % 3) * 5} fill={J.papel} stroke={J.indigo} strokeWidth="5" /><circle cx={x + 30} cy={yy + 34} r={9} fill={J.papel} stroke={J.indigo} strokeWidth="4" /></g>)}
        <path d="M-60 1700 Q200 1620 420 1700 T900 1700 T1140 1680 L1140 1980 L-60 1980Z" fill={J.indigoOsc} />
        <path d="M-60 1700 Q200 1620 420 1700 T900 1700 T1140 1680" fill="none" stroke={J.papel} strokeWidth="12" strokeLinecap="round" />
      </g>
    </svg>
  );
};

/** Alguien que cruza con paraguas (de perfil, muy simple). */
export const Paraguas = ({x, y, k = 1, color = '#c8372b', espejo = false}) => {
  const f = useCurrentFrame(), paso = Math.sin(f / 3 + x / 90) * 8;
  return (
    <svg width={200 * k} height={300 * k} viewBox="0 0 100 150" style={{position: 'absolute', left: x - 100 * k, top: y - 300 * k, overflow: 'visible', transform: espejo ? 'scaleX(-1)' : undefined}}>
      <path d={`M42 146 L${46 - paso * .5} 104 M58 146 L${54 + paso * .5} 104`} stroke="#23262e" strokeWidth="9" strokeLinecap="round" />
      <path d="M36 60 Q50 50 64 60 L62 108 L38 108Z" fill="#3b4254" stroke="#23262e" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="50" cy="44" r="11" fill="#e8c9a8" stroke="#23262e" strokeWidth="3" />
      <path d="M62 74 L70 24" stroke="#23262e" strokeWidth="3" />
      <path d="M22 26 Q70 -22 118 26 Q106 20 94 26 Q82 20 70 26 Q58 20 46 26 Q34 20 22 26Z" fill={color} stroke="#23262e" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
};

/** El bonsái de ochenta años. «podado»: con flequillo. */
export const Bonsai = ({x, y, k = 1, podado = false}) => (
  <svg width={400 * k} height={460 * k} viewBox="0 0 200 230" style={{position: 'absolute', left: x - 200 * k, top: y - 460 * k, overflow: 'visible', filter: 'drop-shadow(0 12px 10px rgba(0,0,0,.35))'}}>
    <path d="M40 180 L160 180 L148 226 L52 226Z" fill="#3f5f8c" stroke={J.tinta} strokeWidth="5" strokeLinejoin="round" />
    <rect x="32" y="170" width="136" height="18" rx="6" fill="#5f84b8" stroke={J.tinta} strokeWidth="5" />
    <path d="M96 172 C88 140 118 126 104 100 C96 84 70 86 62 70 M104 118 C124 110 138 96 146 78" fill="none" stroke="#5a3a20" strokeWidth="14" strokeLinecap="round" />
    {podado
      ? <>
        <path d="M22 78 L22 52 L112 52 L112 78 Q67 88 22 78Z" fill="#3c7a4e" stroke={J.tinta} strokeWidth="5" strokeLinejoin="round" />
        {[34, 46, 58, 70, 82, 94, 104].map(px => <path key={px} d={`M${px} 56v20`} stroke={J.tinta} strokeWidth="2.5" opacity=".5" />)}
        <path d="M118 84 L118 62 L182 62 L182 84 Q150 92 118 84Z" fill="#3c7a4e" stroke={J.tinta} strokeWidth="5" strokeLinejoin="round" />
        {[130, 142, 154, 166].map(px => <path key={px} d={`M${px} 66v16`} stroke={J.tinta} strokeWidth="2.5" opacity=".5" />)}
      </>
      : <>
        <path d="M16 74 Q10 40 44 36 Q58 12 86 28 Q116 22 118 52 Q124 78 92 80 Q50 92 16 74Z" fill="#3c7a4e" stroke={J.tinta} strokeWidth="5" strokeLinejoin="round" />
        <path d="M112 84 Q104 58 132 54 Q150 36 170 52 Q194 58 184 82 Q150 96 112 84Z" fill="#3c7a4e" stroke={J.tinta} strokeWidth="5" strokeLinejoin="round" />
        <path d="M34 60 Q46 44 62 52 M132 72 Q146 60 160 68" fill="none" stroke="#7fb58a" strokeWidth="5" strokeLinecap="round" />
      </>}
  </svg>
);

/** El melocotón del cuento, río abajo. */
export const Melocoton = ({x, y, r = 110, giro = 0}) => (
  <svg width={r * 2.4} height={r * 2.4} viewBox="-120 -120 240 240" style={{position: 'absolute', left: x - r * 1.2, top: y - r * 1.2, overflow: 'visible', transform: `rotate(${giro}deg)`, filter: 'drop-shadow(0 10px 8px rgba(40,20,5,.25))'}}>
    <path d="M0 -84 C70 -110 112 -30 96 30 C82 86 30 104 0 96 C-30 104 -82 86 -96 30 C-112 -30 -70 -110 0 -84Z" fill="#f7a8a0" stroke="#7d2f3a" strokeWidth="8" strokeLinejoin="round" />
    <path d="M0 -84 C-14 -30 -12 40 0 96" fill="none" stroke="#7d2f3a" strokeWidth="6" opacity=".6" />
    <ellipse cx="-46" cy="-30" rx="22" ry="34" transform="rotate(-24 -46 -30)" fill="#fff" opacity=".5" />
    <path d="M0 -86 C26 -126 70 -118 84 -104 C56 -84 26 -80 0 -86Z" fill="#4f8f5a" stroke="#23432b" strokeWidth="6" strokeLinejoin="round" />
  </svg>
);
