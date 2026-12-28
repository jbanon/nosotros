// Piezas del recortable: colores, fondos, personajes, bocadillos y rótulos. Todo en un lienzo de 1080 × 1920.
import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

export const C = {
  papel: '#f4ecd8', papel2: '#ece0c2', tarjeta: '#fbf6e9', tinta: '#1c1a17', suave: '#5f5646', linea: '#d9c9a3',
  rojo: '#b3261e', rojoOsc: '#8c1c16', crema: '#fff4dc', oro: '#c9a227', jade: '#3a7d6b', jadeOsc: '#2b6455',
  piedra: '#d9d2c2', piedraLuz: '#efeadd', piedraLinea: '#4a443b',
};
export const SERIF = "'Cormorant Garamond', Georgia, serif";
export const SANS = "'Nunito', system-ui, sans-serif";
export const PINCEL = "'Pincel', serif";

const lim = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
/** 0→1 entre los fotogramas a y b (con suavizado). */
export const tramo = (f, a, b, e = Easing.inOut(Easing.cubic)) => interpolate(f, [a, b], [0, 1], {...lim, easing: e});
/** 1 mientras f está entre de y a, con fundido de entrada y salida. */
export const visible = (f, de, a, fundido = 8) => Math.min(tramo(f, de, de + fundido), 1 - tramo(f, a - fundido, a));
/** Rebote de muelle que empieza en el fotograma «de». */
export const salta = (f, fps, de, cfg = {damping: 11, stiffness: 150, mass: .7}) => spring({frame: f - de, fps, config: cfg});

// ---------- fondos ----------
export const Papel = ({children, color = C.papel}) => (
  <div style={{position: 'absolute', inset: 0, background: color, overflow: 'hidden'}}>
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
      <defs>
        <filter id="grano"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .09 0" /></filter>
        <radialGradient id="vineta" cx="50%" cy="45%" r="75%"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#5a3a12" stopOpacity=".22" /></radialGradient>
      </defs>
      <rect width="1080" height="1920" filter="url(#grano)" />
      <rect width="1080" height="1920" fill="url(#vineta)" />
    </svg>
    {children}
  </div>
);

/** Montes de tinta, en capas, con niebla. «y» es la línea de base. */
export const Montes = ({y = 1500, alto = 520, deriva = 0, tono = ['#c9b9a6', '#8f9a8c', '#55685c']}) => {
  const capa = (i, col, n) => {
    const pts = [];
    for (let x = -60; x <= 1140; x += 20) {
      const u = x / 1080 * 6 + i * 2.1;
      pts.push(`${x},${y - i * 90 - alto * (.5 - i * .1) * (.5 + .5 * Math.sin(u) * Math.cos(u * .63 + i) + .22 * Math.sin(u * 2.7 + i))}`);
    }
    return (
      <g key={n} transform={`translate(${deriva * (3 - i) * 5} 0)`}>
        <linearGradient id={`monte${n}`} x1="0" y1={y - i * 90 - alto * .6} x2="0" y2={y - i * 90 + 150} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={col} /><stop offset=".72" stopColor={col} /><stop offset="1" stopColor={C.papel} stopOpacity=".55" />
        </linearGradient>
        <polygon points={`-60,${1920} ${pts.join(' ')} 1140,${1920}`} fill={`url(#monte${n})`} />
      </g>
    );
  };
  return <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>{tono.map((c, n) => capa(2 - n, c, n))}</svg>;
};

export const Farol = ({x, y, k = 1, fase = 0}) => {
  const f = useCurrentFrame();
  const g = Math.sin(f / 22 + fase) * 5;
  return (
    <svg width={80 * k} height={200 * k} viewBox="0 0 40 100" style={{position: 'absolute', left: x - 40 * k, top: y, transformOrigin: '50% 0', transform: `rotate(${g}deg)`, overflow: 'visible'}}>
      <path d="M20 0v14" stroke={C.oro} strokeWidth="1.6" />
      <rect x="13" y="13" width="14" height="5" rx="1.5" fill={C.oro} />
      <ellipse cx="20" cy="38" rx="17" ry="21" fill="#c62f25" />
      <ellipse cx="14" cy="34" rx="6" ry="13" fill="#ffd28a" opacity=".45" />
      <path d="M20 17v42M12 19.5c-5 11-5 26 0 37M28 19.5c5 11 5 26 0 37" fill="none" stroke="#7d1610" strokeWidth="1.1" opacity=".55" />
      <rect x="13" y="58" width="14" height="5" rx="1.5" fill={C.oro} />
      <path d="M20 63v10M16 63v22M24 63v22M20 73v20" stroke="#c62f25" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};

/** El patio de la puerta roja: cielo de tarde, muro, puerta con clavos dorados, tejado y losas. */
export const Patio = () => (
  <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#f1d9b0 0%,#f6ead0 38%,#efe0c0 100%)', overflow: 'hidden'}}>
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
      <circle cx="860" cy="170" r="86" fill="#c8372b" />
      {/* tejado */}
      <path d="M-40 520 Q120 500 200 380 L880 380 Q960 500 1120 520 Q1010 560 960 560 L120 560 Q70 560 -40 520Z" fill="#dba62e" stroke="#a8791a" strokeWidth="4" />
      {Array.from({length: 27}, (_, i) => <path key={i} d={`M${540 + (i - 13) * 25} 384 L${540 + (i - 13) * 37} 558`} stroke="rgba(0,0,0,.13)" strokeWidth="3" />)}
      <rect x="190" y="366" width="700" height="18" rx="6" fill="#a8791a" />
      <rect x="60" y="560" width="960" height="46" fill="#2f6f73" />
      {Array.from({length: 32}, (_, i) => <rect key={i} x={70 + i * 30} y="570" width="16" height="26" fill="#d8b24a" />)}
      {/* muro y puerta */}
      <rect x="0" y="606" width="1080" height="700" fill="#a8281f" />
      <rect x="0" y="606" width="1080" height="24" fill="rgba(0,0,0,.18)" />
      <rect x="330" y="680" width="420" height="626" fill="#7d1610" stroke="#d8b24a" strokeWidth="8" />
      <path d="M540 684v620" stroke="#4d0c08" strokeWidth="6" />
      {Array.from({length: 7}, (_, r) => Array.from({length: 6}, (_, c) => <circle key={r + '-' + c} cx={372 + c * 67.2} cy={730 + r * 84} r="11" fill="#e3bd55" stroke="#8a6410" strokeWidth="2" />))}
      {[80, 250, 830, 1000].map(x => <g key={x}><rect x={x - 22} y="606" width="44" height="700" fill="#8c1c16" /><rect x={x - 22} y="606" width="12" height="700" fill="rgba(255,255,255,.13)" /></g>)}
      {/* suelo */}
      <rect x="0" y="1306" width="1080" height="614" fill="#d9d2c2" />
      <rect x="0" y="1306" width="1080" height="16" fill="#b9b09a" />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${540 + (i - 4) * 150} 1322 L${540 + (i - 4) * 420} 1920`} stroke="rgba(90,80,60,.2)" strokeWidth="3" />)}
      {[1380, 1470, 1600, 1780].map(y => <path key={y} d={`M0 ${y}H1080`} stroke="rgba(90,80,60,.16)" strokeWidth="3" />)}
    </svg>
    <Farol x={170} y={596} k={1.5} fase={0} />
    <Farol x={910} y={596} k={1.5} fase={2} />
  </div>
);

// ---------- personajes ----------
/** Una Briska recortable. «anda»: brinca; «gira»: grados; «k»: ancho en px. Se ancla por los pies en (x, y). */
export const Briska = ({cual = 'viajera', x, y, k = 420, gira = 0, brinco = 0, espejo = false, opacidad = 1, respira = true, silueta = false}) => {
  const f = useCurrentFrame();
  const r = respira ? 1 + Math.sin(f / 14) * .012 : 1;
  return (
    <Img src={staticFile(`${cual}.webp`)} style={{
      position: 'absolute', left: x - k / 2, top: y - k * 1.12 - brinco, width: k, height: k * 1.12, objectFit: 'contain', objectPosition: '50% 100%', opacity: opacidad,
      transformOrigin: '50% 100%', transform: `rotate(${gira}deg) scale(${espejo ? -1 : 1}, ${r})`, filter: silueta ? 'brightness(0) drop-shadow(0 0 3px rgba(255,236,170,.9))' : 'drop-shadow(0 10px 8px rgba(40,20,5,.28))',
    }} />
  );
};

/** El maestro Shi: león guardián de piedra, sentado en su pedestal, con la pelota bajo la pata. «rizo»: grados que se le mueve uno. */
export const Shi = ({x, y, k = 1, rizo = 0, boca = 0}) => {
  const rizos = Array.from({length: 11}, (_, i) => { const a = (-200 + i * 22) * Math.PI / 180; return [50 + 35 * Math.cos(a), 50 + 35 * Math.sin(a)]; });
  const L = C.piedraLinea;
  return (
    <svg width={520 * k} height={760 * k} viewBox="0 0 260 380" style={{position: 'absolute', left: x - 260 * k, top: y - 760 * k, overflow: 'visible', filter: 'drop-shadow(0 12px 10px rgba(40,20,5,.3))'}}>
      {/* pedestal */}
      <rect x="20" y="300" width="220" height="80" rx="6" fill="#c9c1ae" stroke={L} strokeWidth="5" />
      <rect x="8" y="286" width="244" height="26" rx="6" fill={C.piedraLuz} stroke={L} strokeWidth="5" />
      <path d="M44 346h20v-14h20v28h-34M108 346h20v-14h20v28h-34M172 346h20v-14h20v28h-34" fill="none" stroke={L} strokeWidth="4" opacity=".55" />
      {/* cuerpo sentado */}
      <path d="M62 290c-14-60-4-120 68-124s86 62 70 124z" fill={C.piedra} stroke={L} strokeWidth="5" />
      <path d="M182 196c16 30 20 62 12 92" fill="none" stroke={C.piedraLuz} strokeWidth="8" strokeLinecap="round" opacity=".8" />
      <path d="M92 214c-6 28-6 52 0 76h34c4-26 4-50 0-76z" fill={C.piedraLuz} stroke={L} strokeWidth="5" />
      <path d="M144 214c-4 22-4 38 0 52h36c4-18 4-34 0-52z" fill={C.piedraLuz} stroke={L} strokeWidth="5" />
      {/* la pelota bajo la pata */}
      <circle cx="166" cy="270" r="22" fill="#b9b09a" stroke={L} strokeWidth="5" />
      <path d="M150 262c10 8 22 8 32 0M152 280c8-6 20-6 28 0" fill="none" stroke={L} strokeWidth="3" opacity=".6" />
      <path d="M140 250c8-12 44-12 52 0 4 8-4 14-26 14s-30-6-26-14z" fill={C.piedraLuz} stroke={L} strokeWidth="5" />
      <path d="M86 290c0-10 44-10 44 0z" fill={C.piedraLuz} stroke={L} strokeWidth="5" />
      {/* collar con cascabel */}
      <path d="M84 178c30 18 70 18 96 0" fill="none" stroke={C.rojoOsc} strokeWidth="11" strokeLinecap="round" />
      <circle cx="132" cy="196" r="12" fill={C.oro} stroke={L} strokeWidth="4" />
      {/* cabeza (la misma del resto de la app) */}
      <g transform="translate(30 8) scale(2)">
        {rizos.map(([rx, ry], i) => (
          <g key={i} transform={i === 8 ? `rotate(${rizo} ${rx} ${ry})` : undefined}>
            <circle cx={rx} cy={ry} r="11.5" fill={C.piedra} stroke={L} strokeWidth="2" />
            <path d={`M${rx - 5.5} ${ry + 1}a5.5 5.5 0 1 1 5.5 5.5a3.2 3.2 0 1 1 3.2-3.2`} fill="none" stroke={L} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        ))}
        <path d="M22 50c0-18 12-29 28-29s28 11 28 29c0 20-10 36-28 36S22 70 22 50z" fill={C.piedra} stroke={L} strokeWidth="2.4" />
        <path d="M50 22c15 0 26 10 27.5 26-6-9-16-13-27.5-13S28.5 39 22.5 48C24 32 35 22 50 22z" fill={C.piedraLuz} opacity=".7" />
        <path d="M27 45c4-6 12-7 18-2M73 45c-4-6-12-7-18-2" fill="none" stroke={L} strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="37" cy="52" r="5.2" fill={C.papel} stroke={L} strokeWidth="2" /><circle cx="63" cy="52" r="5.2" fill={C.papel} stroke={L} strokeWidth="2" />
        <circle cx="38.6" cy="53" r="2.3" fill={L} /><circle cx="64.6" cy="53" r="2.3" fill={L} />
        <path d="M41 60c3-3 15-3 18 0 2 2-2 7-9 7s-11-5-9-7z" fill={L} />
        <path d="M50 67v4" stroke={L} strokeWidth="2" />
        <path d={`M31 69c5 6 12 5 19 2 7 3 14 4 19-2${-1 - boca * .2} ${10 + boca}-9 ${14 + boca}-19 ${14 + boca}s-18-4-19-${14 + boca}z`} fill={C.rojoOsc} stroke={L} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M37 72.5l3 5 3-4.3M63 72.5l-3 5-3-4.3" fill={C.papel} stroke={L} strokeWidth="1.4" strokeLinejoin="round" />
        <circle cx="50" cy="31" r="3.4" fill="none" stroke={L} strokeWidth="1.8" />
      </g>
    </svg>
  );
};

// ---------- sellos y texto ----------
/** Sello rojo con un carácter a pincel. Cae con un golpe en el fotograma «de». */
export const Sello = ({x, y, txt, lado = 220, de = 0, gira = -4, hueco = false, fuente, letra = PINCEL}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const s = spring({frame: f - de, fps, config: {damping: 9, stiffness: 190, mass: .6}});
  if (f < de) return null;
  return (
    <div style={{
      position: 'absolute', left: x - lado / 2, top: y - lado / 2, width: lado, height: lado, display: 'grid', placeItems: 'center',
      transform: `rotate(${gira}deg) scale(${interpolate(s, [0, 1], [2.4, 1])})`, opacity: Math.min(1, s * 2.5),
      borderRadius: `${lado * .19}px ${lado * .15}px ${lado * .21}px ${lado * .13}px`,
      background: hueco ? 'transparent' : C.rojo, border: hueco ? `${lado * .04}px dashed ${C.rojo}` : 'none', color: hueco ? C.rojo : C.crema,
      boxShadow: hueco ? 'none' : `inset 0 0 0 ${lado * .045}px ${C.rojo}, inset 0 0 0 ${lado * .075}px rgba(255,244,220,.7)`,
      fontFamily: letra, fontSize: fuente || lado * (txt.length > 1 ? .4 : .62), lineHeight: 1, whiteSpace: 'nowrap',
    }}>{txt}</div>
  );
};

/** Texto que aparece palabra a palabra. */
export const Palabras = ({txt, de = 0, cada = 3, estilo}) => {
  const f = useCurrentFrame();
  return (
    <span style={estilo}>
      {txt.split(' ').map((p, i) => {
        const u = tramo(f, de + i * cada, de + i * cada + 8, Easing.out(Easing.cubic));
        return <span key={i} style={{display: 'inline-block', opacity: u, transform: `translateY(${(1 - u) * 18}px)`, marginRight: '.26em'}}>{p}</span>;
      })}
    </span>
  );
};

/** Bocadillo de diálogo. «pico»: 'izq' | 'der' | 'abajo' (hacia quien habla). */
export const Bocadillo = ({x, y, ancho = 760, quien, txt, de, a, pico = 'izq', tam = 66, color = C.tarjeta}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  if (f < de || f >= a) return null;
  const s = salta(f, fps, de), fuera = 1 - tramo(f, a - 6, a);
  const p = pico === 'izq' ? {left: 54, bottom: -20} : pico === 'der' ? {right: 54, bottom: -20} : {left: ancho / 2 - 20, bottom: -20};
  return (
    <div style={{
      position: 'absolute', left: x - ancho / 2, top: y, width: ancho, padding: '26px 34px 30px', background: color, border: `4px solid ${C.piedraLinea}`, borderRadius: 38,
      boxShadow: '0 14px 30px rgba(60,30,8,.25)', opacity: fuera, transformOrigin: pico === 'der' ? '85% 100%' : pico === 'izq' ? '15% 100%' : '50% 100%', transform: `scale(${.6 + .4 * s}) translateY(${(1 - s) * 30}px)`,
    }}>
      {quien && <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: '.08em', textTransform: 'uppercase', color: C.rojo, marginBottom: 8}}>{quien}</div>}
      <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: tam, lineHeight: 1.12, color: C.tinta}}>{txt}</div>
      <div style={{position: 'absolute', ...p, width: 40, height: 40, background: color, borderRight: `4px solid ${C.piedraLinea}`, borderBottom: `4px solid ${C.piedraLinea}`, transform: 'rotate(45deg)'}} />
    </div>
  );
};

/** La voz de Bripulgosa: una tira de papel abajo, con ella asomando. Es el «subtítulo» del corto, que es mudo. */
export const Narra = ({lineas}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const l = lineas.find(q => f >= q.de && f < q.a);
  if (!l) return null;
  const s = salta(f, fps, l.de, {damping: 14, stiffness: 120, mass: .8}), fuera = 1 - tramo(f, l.a - 8, l.a);
  return (
    <div style={{position: 'absolute', left: 40, right: 40, bottom: 110, opacity: fuera, transform: `translateY(${(1 - s) * 60}px)`}}>
      <div style={{position: 'relative', marginLeft: 150, padding: '30px 40px 34px 76px', background: C.tarjeta, border: `3px solid ${C.linea}`, borderLeft: `12px solid ${C.jade}`, borderRadius: '10px 34px 34px 10px', boxShadow: '0 16px 34px rgba(60,30,8,.28)'}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 27, letterSpacing: '.1em', textTransform: 'uppercase', color: C.jadeOsc, marginBottom: 6}}>Bripulgosa, cronista</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: l.tam || 58, lineHeight: 1.12, color: C.tinta}}>{l.txt}</div>
      </div>
      <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: -14, bottom: -34, width: 230, transform: `rotate(${-6 + Math.sin(f / 9) * 3}deg)`, filter: 'drop-shadow(0 8px 6px rgba(40,20,5,.3))'}} />
    </div>
  );
};

/** Rótulo grande centrado (a pincel o con serifa). */
export const Rotulo = ({txt, y, de, a, tam = 110, color = C.rojo, fuente = SERIF, giro = 0}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  if (f < de || f >= a) return null;
  const s = salta(f, fps, de);
  return <div style={{position: 'absolute', left: 40, right: 40, top: y, textAlign: 'center', fontFamily: fuente, fontWeight: 700, fontSize: tam, lineHeight: 1.02, color, opacity: 1 - tramo(f, a - 8, a), transform: `scale(${.5 + .5 * s}) rotate(${giro}deg)`, textShadow: '0 4px 0 rgba(255,244,220,.9)'}}>{txt}</div>;
};

/** Cada escena entra y sale con un fundido corto a papel. */
export const Escena = ({dur, children}) => {
  const f = useCurrentFrame();
  const o = Math.min(tramo(f, 0, 10), 1 - tramo(f, dur - 10, dur));
  return <div style={{position: 'absolute', inset: 0, opacity: o}}>{children}</div>;
};
