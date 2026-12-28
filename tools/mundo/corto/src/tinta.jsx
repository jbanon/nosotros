// Lo que le da nervio al corto: cámara (zoom, paneo, temblor), salpicones de tinta para cambiar de escena, líneas de velocidad,
// golpes de efecto, el rollo de pergamino y las croquetas al vapor. Todo dibujado aquí; nada de fuera.
import React from 'react';
import {interpolate, useCurrentFrame, Easing} from 'remotion';
import {C, SERIF, SANS, tramo} from './piezas.jsx';

const lim = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
/** Número «al azar» fijo para un índice (el render tiene que dar siempre lo mismo). */
export const azar = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Valor entre puntos clave: clave(f, [0, 30, 60], [1, 1.4, 1]). */
export const clave = (f, t, v, e = Easing.inOut(Easing.cubic)) => interpolate(f, t, v, {...lim, easing: e});

/** Cámara: todo lo de dentro se ve con zoom hacia (x, y), girado y, si «tiembla», sacudido. */
export const Camara = ({zoom = 1, x = 540, y = 960, giro = 0, tiembla = 0, children}) => {
  const f = useCurrentFrame();
  const sx = tiembla ? (azar(f) - .5) * tiembla : 0, sy = tiembla ? (azar(f + 77) - .5) * tiembla : 0;
  // el punto (x, y) va al centro, pero sin enseñar nunca lo que hay fuera del lienzo
  const ajusta = (t, p, largo) => Math.max(largo * (1 - zoom) + p * (zoom - 1), Math.min(p * (zoom - 1), t));
  const tx = ajusta(540 - x, x, 1080) + sx, ty = ajusta(960 - y, y, 1920) + sy;
  return (
    <div style={{position: 'absolute', inset: 0, transformOrigin: `${x}px ${y}px`, transform: `translate(${tx}px, ${ty}px) scale(${zoom * (tiembla || giro ? 1.04 : 1)}) rotate(${giro}deg)`}}>
      {children}
    </div>
  );
};

// Una mancha de tinta: contorno de lóbulos irregulares alrededor de (0, 0)
const mancha = (r, semilla, lobulos = 13) => {
  const p = [];
  for (let i = 0; i < lobulos * 2; i++) {
    const a = i / (lobulos * 2) * Math.PI * 2, rr = r * (i % 2 ? .78 + azar(semilla + i) * .1 : 1 + azar(semilla + i) * .28);
    p.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  let d = `M${(p[0][0] + p[p.length - 1][0]) / 2} ${(p[0][1] + p[p.length - 1][1]) / 2}`;
  for (let i = 0; i < p.length; i++) { const n = p[(i + 1) % p.length]; d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + n[0]) / 2} ${(p[i][1] + n[1]) / 2}`; }
  return d + 'Z';
};

/** Salpicón de tinta que tapa la pantalla alrededor del fotograma «en» (el corte va debajo) y se retira. */
export const Salpicon = ({en, dur = 26, color = C.tinta, semilla = 1}) => {
  const f = useCurrentFrame(), de = en - dur / 2;
  if (f < de || f > de + dur) return null;
  const entra = tramo(f, de, en - 1, Easing.out(Easing.cubic)), sale = tramo(f, en + 2, de + dur, Easing.in(Easing.cubic));
  const centros = [[220, 380], [820, 300], [540, 900], [180, 1300], [900, 1240], [520, 1700], [960, 760], [100, 820], [640, 1380]];
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
      {centros.map(([x, y], i) => {
        const tarde = i * .05, u = Math.max(0, Math.min(1, (entra - tarde) / (1 - tarde))), v = Math.max(0, Math.min(1, sale * 1.25 - i * .03));
        const k = u * (1 - v);
        if (k <= 0) return null;
        return <path key={i} d={mancha(560, semilla * 31 + i * 7)} fill={color} transform={`translate(${x} ${y}) rotate(${azar(semilla + i) * 360}) scale(${k})`} />;
      })}
      {Array.from({length: 26}, (_, i) => {
        const a = azar(semilla * 3 + i) * Math.PI * 2, d = 200 + azar(i + 9) * 900, u = entra * (1 - sale);
        return <circle key={'g' + i} cx={540 + Math.cos(a) * d * entra} cy={960 + Math.sin(a) * d * entra} r={(8 + azar(i + 40) * 30) * u} fill={color} />;
      })}
    </svg>
  );
};

/** Una salpicadura suelta (decoración): mancha con gotas alrededor. */
export const Mancha = ({x, y, r = 200, color = C.rojo, semilla = 3, k = 1, opacidad = 1, gotas = 1}) => (
  <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: opacidad, overflow: 'visible'}}>
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={mancha(r, semilla, 11)} fill={color} />
      {Array.from({length: 12}, (_, i) => { const a = azar(semilla + i * 3) * Math.PI * 2, d = r * (1.2 + azar(semilla + i) * .9 * gotas); return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={r * (.03 + azar(i + semilla * 2) * .09)} fill={color} />; })}
    </g>
  </svg>
);

/** Líneas de velocidad: cuñas que salen del borde hacia (cx, cy) y bailan a cada fotograma. */
export const Velocidad = ({cx = 540, cy = 960, n = 46, color = '#fff', hueco = 330, opacidad = .9}) => {
  const f = useCurrentFrame();
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, opacity: opacidad}}>
      {Array.from({length: n}, (_, i) => {
        const a = (i + azar(i + f * 13) * .8) / n * Math.PI * 2, r0 = hueco * (1 + azar(i * 7 + f * 3) * .7), w = .012 + azar(i + f) * .02;
        const p = (r, g) => `${cx + Math.cos(g) * r},${cy + Math.sin(g) * r}`;
        return <polygon key={i} points={`${p(r0, a)} ${p(2400, a - w)} ${p(2400, a + w)}`} fill={color} />;
      })}
    </svg>
  );
};

/** Rayos de gloria girando despacio detrás de alguien. */
export const Rayos = ({cx = 540, cy = 900, n = 16, color = 'rgba(255,236,170,.55)', giro = 0}) => (
  <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
    <g transform={`rotate(${giro} ${cx} ${cy})`}>
      {Array.from({length: n}, (_, i) => { const a = i / n * Math.PI * 2, w = Math.PI / n * .5, p = g => `${cx + Math.cos(g) * 2600},${cy + Math.sin(g) * 2600}`; return <polygon key={i} points={`${cx},${cy} ${p(a - w)} ${p(a + w)}`} fill={color} />; })}
    </g>
  </svg>
);

/** Golpe de efecto: fogonazo y estrella de impacto en (x, y) durante unos fotogramas desde «de». */
export const Golpe = ({de, x = 540, y = 960, r = 420, color = '#fff4dc', borde = C.rojo}) => {
  const f = useCurrentFrame();
  if (f < de || f > de + 12) return null;
  const u = (f - de) / 12, puntas = 14;
  const pts = Array.from({length: puntas * 2}, (_, i) => { const a = i / (puntas * 2) * Math.PI * 2, rr = r * (i % 2 ? .46 : 1) * (.5 + u * .9); return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`; }).join(' ');
  return (
    <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
      {f - de < 2 && <rect width="1080" height="1920" fill="#fff" opacity=".85" />}
      <polygon points={pts} fill={color} stroke={borde} strokeWidth="14" strokeLinejoin="round" opacity={1 - u * u} />
    </svg>
  );
};

/** Pergamino colgado que se desenrolla: «abre» va de 0 a 1. Lo de dentro se pinta sobre el papel. */
export const Rollo = ({abre = 1, children}) => {
  const alto = 150 + 1560 * abre, y0 = 110;
  const varilla = y => (
    <g>
      <rect x="70" y={y - 26} width="940" height="52" rx="26" fill="#5a3418" />
      <rect x="70" y={y - 26} width="940" height="16" rx="8" fill="rgba(255,220,170,.25)" />
      {[58, 1022].map(x => <g key={x}><circle cx={x} cy={y} r="34" fill={C.oro} /><circle cx={x} cy={y} r="18" fill="#8a6410" /></g>)}
    </g>
  );
  return (
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, #3a2416 0%, #1a100a 80%)'}}>
      <div style={{position: 'absolute', left: 110, top: y0, width: 860, height: alto, overflow: 'hidden', background: C.papel, boxShadow: '0 30px 60px rgba(0,0,0,.6), inset 0 0 0 10px #b9955a, inset 0 0 0 16px #e9d9b4, inset 0 0 120px rgba(120,80,20,.25)'}}>
        <div style={{position: 'absolute', left: -110, top: -y0, width: 1080, height: 1920}}>{children}</div>
      </div>
      <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
        {varilla(y0)}{varilla(y0 + alto)}
        <path d={`M300 ${y0 - 26} Q540 -60 780 ${y0 - 26}`} fill="none" stroke={C.oro} strokeWidth="6" />
      </svg>
    </div>
  );
};

/** Croqueta al vapor (jiaozi redondo, como en el juego). */
export const Jiaozi = ({x, y, r = 90, giro = 0, opacidad = 1}) => (
  <svg width={r * 2.4} height={r * 2.4} viewBox="-120 -120 240 240" style={{position: 'absolute', left: x - r * 1.2, top: y - r * 1.2, opacity: opacidad, overflow: 'visible'}}>
    <defs><radialGradient id="masa" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fffdf4" /><stop offset=".55" stopColor="#f6e7c6" /><stop offset="1" stopColor="#d9b982" /></radialGradient></defs>
    <circle cx="5" cy="9" r="100" fill="rgba(40,24,10,.22)" />
    <circle r="100" fill="url(#masa)" stroke="#5b3d22" strokeWidth="9" />
    <g transform={`rotate(${giro})`} fill="none" stroke="rgba(132,92,48,.8)" strokeWidth="7" strokeLinecap="round">
      {Array.from({length: 7}, (_, i) => { const a = i / 7 * Math.PI * 2, p = (g, k) => `${Math.cos(g) * k} ${Math.sin(g) * k}`; return <path key={i} d={`M${p(a, 12)}Q${p(a + .7, 45)} ${p(a + .95, 72)}`} />; })}
      <circle r="13" fill="#e7cf9f" stroke="none" />
    </g>
    <ellipse cx="-42" cy="-50" rx="20" ry="11" transform="rotate(-40 -42 -50)" fill="rgba(255,255,255,.8)" />
  </svg>
);

/** Rótulo de golpe: letras grandes que entran de sopetón, con su sombra de tinta. «de»: fotograma en que cae. */
export const Rotulazo = ({txt, y, de, a = 1e9, tam = 150, color = C.crema, sombra = C.tinta, giro = -3, fuente = SERIF, cursiva = true, ancho = 1000}) => {
  const f = useCurrentFrame();
  if (f < de || f >= a) return null;
  const u = clave(f, [de, de + 5, de + 9], [2.2, .94, 1], Easing.out(Easing.quad)), o = Math.min(1, (f - de) / 2) * (1 - tramo(f, a - 6, a));
  return (
    <div style={{position: 'absolute', left: 540 - ancho / 2, width: ancho, top: y, textAlign: 'center', fontFamily: fuente, fontStyle: cursiva ? 'italic' : 'normal', fontWeight: fuente === SANS ? 800 : 700, fontSize: tam, lineHeight: .98, color, opacity: o,
      transform: `rotate(${giro}deg) scale(${u})`, textShadow: `0 8px 0 ${sombra}, 0 0 40px rgba(0,0,0,.35)`, WebkitTextStroke: `${Math.max(4, tam / 22)}px ${sombra}`, paintOrder: 'stroke fill'}}>{txt}</div>
  );
};

/** Cartela de cine mudo: una línea (o dos) de texto sobre una franja de tinta, abajo. */
export const Cartela = ({txt, de, a, y = 1690, tam = 64}) => {   // abajo del todo: a la altura de antes (1560) tapaba a Briska
  const f = useCurrentFrame();
  if (f < de || f >= a) return null;
  const u = tramo(f, de, de + 7, Easing.out(Easing.cubic)), o = 1 - tramo(f, a - 6, a);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, opacity: o, transform: `translateX(${(1 - u) * -80}px)`}}>
      <div style={{margin: '0 50px', padding: '26px 40px 30px', background: 'rgba(28,26,23,.92)', borderLeft: `14px solid ${C.rojo}`, borderRadius: '6px 30px 30px 6px', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: tam, lineHeight: 1.1, color: C.crema, boxShadow: '0 14px 30px rgba(0,0,0,.4)'}}>{txt}</div>
    </div>
  );
};
