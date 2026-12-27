// «El pasaporte de las mil huellas · Episodio 1: China». Corto mudo de 2 min 30 s (1080 × 1920, 30 fps): once escenas de recortable.
// El guion sale de Seed/mundo/carta.md y Seed/mundo/china/llegada.md. Los tiempos van en fotogramas, contados desde el principio de cada escena.
import React from 'react';
import {AbsoluteFill, Audio, Img, Series, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, SERIF, SANS, PINCEL, tramo, visible, salta, Papel, Montes, Farol, Patio, Briska, Shi, Sello, Palabras, Bocadillo, Narra, Rotulo, Escena} from './piezas.jsx';

export const ESCENAS = [300, 450, 370, 472, 450, 390, 430, 540, 540, 390, 450];
// Las Briskas de China, en silueta hasta que se ganen (como en la portada y en el Salón)
const SILUETAS = true;
export const TOTAL = ESCENAS.reduce((a, b) => a + b, 0);

const SHI = {x: 292, y: 1480, k: 1.05}, BRI = {x: 812, y: 1490, k: 480};
const DiceShi = p => <Bocadillo x={440} y={p.y ?? 190} quien="El maestro Shi" pico="izq" {...p} />;
const DiceBriska = p => <Bocadillo x={750} y={p.y ?? 450} ancho={p.ancho ?? 600} quien="Briska" pico="der" {...p} />;

// ---------- 1 · Cortinilla ----------
const Cortinilla = () => {
  const f = useCurrentFrame();
  return (
    <Papel>
      <Montes y={1620} deriva={f / 60} />
      <Farol x={150} y={-20} k={1.7} /><Farol x={930} y={-20} k={1.7} fase={2} /><Farol x={330} y={-60} k={1.2} fase={4} /><Farol x={750} y={-60} k={1.2} fase={1} />
      <Sello x={540} y={520} txt="中国" lado={300} de={18} />
      <div style={{position: 'absolute', left: 70, right: 70, top: 740, textAlign: 'center'}}>
        <Palabras txt="El pasaporte de las mil huellas" de={45} cada={5} estilo={{fontFamily: SERIF, fontWeight: 600, fontSize: 124, lineHeight: 1, color: C.tinta}} />
        <div style={{marginTop: 34, fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: '.22em', textTransform: 'uppercase', color: C.rojo, opacity: tramo(f, 110, 130)}}>Episodio 1 · China</div>
        <div style={{margin: '30px auto 0', width: interpolate(tramo(f, 115, 150), [0, 1], [0, 420]), height: 4, background: C.oro}} />
      </div>
      <Narra lineas={[{de: 160, a: 295, txt: 'Me presento: Bripulgosa. Pulga, polizón y cronista de este viaje.'}]} />
    </Papel>
  );
};

// ---------- 2 · La carta ----------
const Lacre = ({k = 1}) => (
  <svg width={120 * k} height={120 * k} viewBox="0 0 60 60">
    <path d="M30 3c9 0 13 5 19 9s9 10 8 18-6 12-10 18-9 9-17 9-13-4-19-9S2 38 3 30 7 17 12 12 21 3 30 3z" fill={C.rojo} />
    <circle cx="30" cy="30" r="19" fill="none" stroke={C.rojoOsc} strokeWidth="2.5" />
    <g fill={C.crema}><ellipse cx="30" cy="35" rx="8" ry="6.5" /><circle cx="19.5" cy="27" r="3.6" /><circle cx="26" cy="21.5" r="3.6" /><circle cx="34" cy="21.5" r="3.6" /><circle cx="40.5" cy="27" r="3.6" /></g>
  </svg>
);
const Carta = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const sobre = salta(f, fps, 5), fuera = tramo(f, 78, 100), carta = salta(f, fps, 92, {damping: 14, stiffness: 90, mass: .9});
  return (
    <Papel>
      {/* el sobre, con su mordisco */}
      <div style={{position: 'absolute', left: 160, top: 330, width: 760, height: 500, opacity: 1 - fuera, transform: `translateY(${(1 - sobre) * -700 + fuera * 200}px) rotate(${-5 + (1 - sobre) * 20}deg)`}}>
        <svg width="760" height="500" viewBox="0 0 760 500" style={{filter: 'drop-shadow(0 18px 20px rgba(60,30,8,.3))'}}>
          <rect width="760" height="500" rx="14" fill="#f7efd9" stroke={C.linea} strokeWidth="5" />
          <path d="M0 14L380 290 760 14" fill="none" stroke={C.linea} strokeWidth="5" />
          <path d="M0 500L300 240M760 500L460 240" fill="none" stroke={C.linea} strokeWidth="4" opacity=".6" />
          {[[726, 26, 84], [636, -6, 56], [752, 122, 54]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={C.papel} />)}
        </svg>
        <div style={{position: 'absolute', left: 320, top: 230}}><Lacre /></div>
      </div>
      {/* la carta */}
      <div style={{position: 'absolute', left: 110, top: 210, width: 860, padding: '54px 64px 60px', boxSizing: 'border-box', background: C.tarjeta, border: `3px solid ${C.linea}`, borderRadius: 10, boxShadow: '0 22px 44px rgba(60,30,8,.3)', opacity: Math.min(1, carta * 1.5), transform: `translateY(${(1 - carta) * 240}px) rotate(${(1 - carta) * 4 - 1}deg)`}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 27, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc, textAlign: 'center'}}>Hermandad Internacional de Perros Guía</div>
        <div style={{height: 3, background: C.oro, margin: '22px 90px 34px'}} />
        <Palabras txt="Estimada aspirante: una perra guía de verdad guía en cualquier parte. Demuéstrelo por el mundo y vuelva con el pasaporte de las mil huellas sellado." de={108} cada={4}
          estilo={{fontFamily: SERIF, fontWeight: 600, fontSize: 62, lineHeight: 1.14, color: C.tinta}} />
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 22, marginTop: 30, opacity: tramo(f, 215, 235)}}>
          <span style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 44, color: C.suave}}>La Hermandad</span><Lacre k={.8} />
        </div>
      </div>
      <Briska x={540} y={1500} k={440} gira={f > 290 ? Math.sin((f - 290) / 5) * 5 * (1 - tramo(f, 380, 420)) : 0} opacidad={tramo(f, 60, 85)} />
      <Narra lineas={[{de: 16, a: 86, txt: 'Llegó con lacre, con membrete y con un mordisco.'}, {de: 300, a: 444, txt: 'Briska asintió muy seria. El mordisco era suyo.'}]} />
    </Papel>
  );
};

// ---------- 3 · Las normas ----------
const Normas = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const nota = salta(f, fps, 186, {damping: 8, stiffness: 200, mass: .6});
  const normas = ['Una prueba superada, un sello.', 'Se guía con la cabeza alta. Y el rabo, también.', 'No se admiten acompañantes.'];
  return (
    <Papel>
      <div style={{position: 'absolute', left: 90, top: 250, width: 900, padding: '54px 60px 70px', boxSizing: 'border-box', background: C.tarjeta, border: `3px solid ${C.linea}`, borderRadius: 10, boxShadow: '0 22px 44px rgba(60,30,8,.3)', transform: 'rotate(-1deg)'}}>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 84, color: C.rojo, textAlign: 'center'}}>Normas del viaje</div>
        <div style={{height: 3, background: C.oro, margin: '18px 120px 30px'}} />
        {normas.map((n, i) => {
          const u = tramo(f, 18 + i * 32, 34 + i * 32, Easing.out(Easing.cubic));
          return (
            <div key={i} style={{display: 'flex', gap: 26, alignItems: 'baseline', marginTop: 30, opacity: u, transform: `translateX(${(1 - u) * -40}px)`}}>
              <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: 80, color: C.oro, lineHeight: 1}}>{i + 1}</span>
              <span style={{fontFamily: SERIF, fontWeight: 600, fontSize: 62, lineHeight: 1.1, color: C.tinta}}>{n}</span>
            </div>
          );
        })}
      </div>
      {f >= 186 && (
        <div style={{position: 'absolute', left: 400, top: 1010, width: 600, padding: '34px 40px 40px', boxSizing: 'border-box', background: '#f6dd76', boxShadow: '0 16px 26px rgba(60,30,8,.35)', transformOrigin: '50% 0', transform: `rotate(${4 + (1 - nota) * 14}deg) scale(${2.2 - 1.2 * nota})`, opacity: Math.min(1, nota * 3)}}>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 70, lineHeight: 1.05, color: '#3b2a08'}}>Esta no la he leído.</div>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 30, color: '#7d5f0a', marginTop: 12, textAlign: 'right'}}>— B.</div>
          <div style={{position: 'absolute', left: 250, top: -22, width: 100, height: 40, background: 'rgba(255,255,255,.55)', transform: 'rotate(-3deg)'}} />
        </div>
      )}
      <Narra lineas={[{de: 240, a: 364, txt: 'Una servidora no es acompañante: es equipaje de mano.'}]} />
    </Papel>
  );
};

// ---------- 4 · El viaje ----------
const Caja = ({x, y, k = 1, tapa = 0, gira = 0}) => (
  <svg width={420 * k} height={400 * k} viewBox="0 0 210 200" style={{position: 'absolute', left: x - 210 * k, top: y - 400 * k, overflow: 'visible', transform: `rotate(${gira}deg)`, filter: 'drop-shadow(0 10px 8px rgba(40,20,5,.3))'}}>
    {tapa < .02 && [[62, 0], [146, 1.5]].map(([fx, s], i) => <g key={i} transform={`translate(${fx} 44)`}><ellipse rx="26" ry="30" fill="#c62f25" /><ellipse cx="-8" cy="-4" rx="8" ry="18" fill="#ffd28a" opacity=".45" /><rect x="-10" y="-34" width="20" height="7" rx="2" fill={C.oro} /></g>)}
    <rect x="10" y="62" width="190" height="136" rx="6" fill="#c89a5b" stroke="#5b3d22" strokeWidth="5" />
    <path d="M10 102H200M10 150H200M72 62V198M138 62V198" stroke="#5b3d22" strokeWidth="3" opacity=".4" />
    <rect x="26" y="108" width="158" height="48" rx="4" fill={C.crema} stroke="#5b3d22" strokeWidth="3" />
    <text x="105" y="141" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="19" letterSpacing="1.5" fill={C.rojo}>FAROLILLOS</text>
    <g transform={`translate(${tapa * 90} ${-tapa * 150}) rotate(${tapa * 50} 105 60)`} opacity={1 - tapa * .9}>
      <rect x="2" y="50" width="206" height="22" rx="5" fill="#d9ad6c" stroke="#5b3d22" strokeWidth="5" />
    </g>
  </svg>
);
const Viaje = () => {
  // f0 es el fotograma de verdad; f se para 22 fotogramas en el billete, para que dé tiempo a leer la tira
  const f0 = useCurrentFrame(), {fps} = useVideoConfig(), f = f0 < 138 ? f0 : Math.max(138, f0 - 22);
  const u = tramo(f, 170, 400), A = [490, 110], Q = [656, 20], B = [823, 111];
  const en = t => [(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * Q[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * Q[1] + t * t * B[1]];
  const [cx, cy] = en(u), esc = 1080 / 560, mx = x => (x - 380) * esc, my = y => 330 + (y - 20) * esc;
  const cae = salta(f, fps, 150, {damping: 12, stiffness: 160, mass: .8});
  return (
    <Papel>
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 36, letterSpacing: '.2em', textTransform: 'uppercase', color: C.jadeOsc}}>De casa a China</div>
      <svg width="1080" height={240 * esc} viewBox="380 20 560 240" style={{position: 'absolute', left: 0, top: 330}}>
        <rect x="380" y="20" width="560" height="240" fill="#e6dcc0" />
        <use href={`${staticFile('tierra.svg')}#t`} x="0" y="0" width="1000" height="400" fill="#cdb98a" stroke="#a48f5f" strokeWidth=".6" />
        <path d={`M${A} Q${Q} ${B}`} fill="none" stroke={C.rojo} strokeWidth="2.4" strokeDasharray="1 5" strokeLinecap="round" pathLength="100" style={{strokeDasharray: '1.2 2.2', clipPath: `inset(0 ${100 - u * 100}% 0 0)`}} opacity={f >= 150 ? 1 : 0} />
        <circle cx={A[0]} cy={A[1]} r="5" fill={C.jade} stroke={C.crema} strokeWidth="2" />
        <circle cx={B[0]} cy={B[1]} r={5 + (u >= 1 ? Math.abs(Math.sin(f / 6)) * 3 : 0)} fill={C.rojo} stroke={C.crema} strokeWidth="2" />
        <text x={A[0]} y={A[1] + 30} textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="21" fill={C.jadeOsc}>Casa</text>
        <text x={B[0]} y={B[1] + 30} textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="21" fill={C.rojo}>Pekín</text>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 322, height: 8, background: C.oro}} /><div style={{position: 'absolute', left: 0, right: 0, top: 330 + 240 * esc, height: 8, background: C.oro}} />
      {f >= 170 && f < 440 && <>
        <Caja x={mx(cx)} y={my(cy) + 30} k={.26} gira={Math.sin(f0 / 7) * 8} />
        <div style={{position: 'absolute', left: mx(cx) + 40, top: my(cy) - 110 - (f % 40), fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 44, color: C.suave, opacity: 1 - (f % 40) / 40}}>Zzz</div>
      </>}
      {/* abajo: Briska, el billete mordido y la caja */}
      {f < 200 && <Briska x={540} y={1460} k={470} opacidad={1 - tramo(f, 150, 165)} gira={Math.sin(f0 / 9) * 2} />}
      {f < 140 && (
        <div style={{position: 'absolute', left: 690, top: 1090, width: 300, height: 150, background: C.tarjeta, border: `4px solid ${C.jade}`, borderRadius: 14, transform: `rotate(${12 + Math.sin(f0 / 8) * 3}deg)`, boxShadow: '0 10px 18px rgba(60,30,8,.3)', overflow: 'hidden', opacity: visible(f, 6, 140)}}>
          <div style={{background: C.jade, color: C.crema, fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: '.1em', padding: '8px 18px'}}>BILLETE</div>
          <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 44, padding: '10px 18px', color: C.tinta}}>MAD → PEK</div>
          {[[300, 150, 62], [230, 160, 40], [310, 80, 42]].map(([x, y, r], i) => <div key={i} style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: C.papel}} />)}
        </div>
      )}
      {f >= 150 && f < 215 && <Caja x={540} y={1470 - (1 - cae) * 900 - tramo(f, 195, 215, Easing.in(Easing.cubic)) * 1700} k={1.15} gira={(1 - cae) * 10} />}
      <Rotulo txt="9.200 km" y={990} de={322} a={466} tam={190} fuente={SERIF} />
      <Rotulo txt="Dormida." y={1190} de={352} a={466} tam={96} color={C.jadeOsc} giro={-3} />
      <Narra lineas={[
        {de: 10, a: 164, txt: 'La Hermandad le mandó un billete de avión. Se lo comió. «Para que no se pierda.»', tam: 52},
        {de: 172, a: 314, txt: 'En el aeropuerto olió a frito, se metió en una caja de farolillos y se durmió.', tam: 52},
        {de: 362, a: 466, txt: 'Once horas de vuelo. Ni se enteró.'},
      ]} />
    </Papel>
  );
};

// ---------- 5 · La llegada ----------
const Llegada = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const tapa = tramo(f, 40, 58, Easing.out(Easing.cubic)), sube = salta(f, fps, 50, {damping: 10, stiffness: 120, mass: .8});
  const golpe = f >= 95 && f < 150 ? Math.sin((f - 95) / 2.2) * 9 * (1 - tramo(f, 120, 150)) : 0;
  return (
    <AbsoluteFill>
      <Patio />
      <Shi {...SHI} />
      <div style={{position: 'absolute', inset: 0, clipPath: 'inset(0 0 600px 0)'}}>
        {f >= 44 && <Briska x={BRI.x} y={BRI.y - 60 + (1 - sube) * 380} k={BRI.k} gira={golpe} brinco={f >= 95 && f < 125 ? Math.abs(Math.sin((f - 95) / 5)) * 40 : 0} />}
      </div>
      <Caja x={BRI.x} y={1560} k={1.25} tapa={tapa} />
      {f >= 96 && f < 152 && (
        <div style={{position: 'absolute', left: 520, top: 430, width: 520, height: 420, transform: `rotate(-8deg) scale(${.5 + .5 * salta(f, fps, 96)})`, opacity: 1 - tramo(f, 144, 152)}}>
          <svg width="520" height="420" viewBox="-260 -210 520 420" style={{position: 'absolute', inset: 0}}>
            <polygon points={Array.from({length: 24}, (_, i) => { const a = i / 24 * Math.PI * 2, r = i % 2 ? 1 : .72; return `${Math.cos(a) * 250 * r},${Math.sin(a) * 200 * r}`; }).join(' ')} fill={C.crema} stroke={C.rojo} strokeWidth="8" strokeLinejoin="round" />
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: 150, color: C.rojo}}>¡HAI!</div>
        </div>
      )}
      {[0, 1, 2].map(i => f >= 165 + i * 22 && f < 250 && <div key={i} style={{position: 'absolute', left: 200 + i * 70, top: 470, width: 40, height: 40, borderRadius: '50%', background: C.piedraLinea, opacity: 1 - tramo(f, 240, 250)}} />)}
      <DiceShi de={250} a={444} txt="Eso es Japón. Saliendo, a la derecha, cruzando un mar." />
      <Narra lineas={[{de: 8, a: 92, txt: 'Pekín. Una puerta roja, un león de piedra y una caja.', tam: 52}]} />
    </AbsoluteFill>
  );
};
const EnElPatio = ({children, rizo = 0, briska = {}}) => (
  <AbsoluteFill>
    <Patio />
    <Shi {...SHI} rizo={rizo} />
    <Briska x={BRI.x} y={BRI.y} k={BRI.k} {...briska} />
    {children}
  </AbsoluteFill>
);

// ---------- 6 · El saludo ----------
const Saludo = () => {
  const f = useCurrentFrame();
  return (
    <EnElPatio>
      <DiceShi de={10} a={100} txt="Aquí se saluda así." />
      {f >= 100 && f < 190 && <div style={{position: 'absolute', left: 120, top: 250, width: 840, padding: '26px 20px 32px', boxSizing: 'border-box', textAlign: 'center', background: C.tarjeta, border: `3px dashed ${C.linea}`, borderRadius: 30, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 70, color: C.suave, opacity: visible(f, 100, 190)}}>(no hace absolutamente nada)</div>}
      <DiceShi de={190} a={250} txt="¿Lo has visto?" />
      <DiceBriska de={250} a={292} txt="No." ancho={360} />
      <DiceShi de={292} a={386} txt="Normal. Llevo seiscientos años perfeccionándolo." />
    </EnElPatio>
  );
};

// ---------- 7 · Shi, que se dice de dos maneras ----------
const Nombre = () => {
  const f = useCurrentFrame();
  const rizo = f >= 356 && f < 410 ? Math.sin((f - 356) / 2.5) * 22 * (1 - tramo(f, 384, 410)) : 0;
  return (
    <EnElPatio rizo={rizo}>
      <DiceShi de={8} a={150} tam={60} txt="Shi: «león» o «piedra», según el tono. En Europa nos llaman perros de Fu." />
      <DiceShi de={150} a={224} txt="Perros. Sin ánimo de ofender." />
      <DiceBriska de={224} a={352} tam={58} txt="Ninguno. Es lo más bonito que le han dicho a usted en seiscientos años." />
      {f >= 358 && f < 414 && <svg width="260" height="220" style={{position: 'absolute', left: 452, top: 640, opacity: visible(f, 358, 414)}}><path d="M230 20q-110 20-200 170m0 0l6-44m-6 44l42-16" fill="none" stroke={C.crema} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" /><path d="M230 20q-110 20-200 170m0 0l6-44m-6 44l42-16" fill="none" stroke={C.rojo} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      <Narra lineas={[{de: 350, a: 426, txt: 'Yo juraría que se le movió un rizo.'}]} />
    </EnElPatio>
  );
};

// ---------- 8 · La croqueta al vapor ----------
const Cestito = ({x, y, quedan}) => {
  const f = useCurrentFrame();
  return (
    <svg width="440" height="420" viewBox="0 0 220 210" style={{position: 'absolute', left: x - 220, top: y - 420, overflow: 'visible', filter: 'drop-shadow(0 10px 8px rgba(40,20,5,.3))'}}>
      {[0, 1, 2].map(i => { const t = ((f + i * 23) % 70) / 70; return <path key={i} d={`M${70 + i * 40} ${92 - t * 80}q-14 -16 0 -32t0 -32`} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity={(1 - t) * .75} />; })}
      {Array.from({length: Math.min(5, quedan)}, (_, i) => (
        <g key={i} transform={`translate(${46 + i * 32} ${108 - (i % 2) * 8})`}>
          <path d="M-20 14c-2-20 8-30 20-30s22 10 20 30z" fill="#fbf3dc" stroke="#5b3d22" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M-10 -8q4 8 0 14M0 -14q3 10 0 18M10 -8q-4 8 0 14" fill="none" stroke="#b08a52" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx="110" cy="122" rx="100" ry="20" fill="#b98b4a" stroke="#5b3d22" strokeWidth="4" />
      <path d="M10 122v52c0 12 45 22 100 22s100-10 100-22v-52c0 12-45 20-100 20S10 134 10 122z" fill="#d8b878" stroke="#5b3d22" strokeWidth="4" />
      <path d="M10 148c0 12 45 20 100 20s100-8 100-20" fill="none" stroke="#5b3d22" strokeWidth="3" opacity=".5" />
      {[40, 80, 110, 140, 180].map(vx => <path key={vx} d={`M${vx} ${140 + Math.abs(vx - 110) * -.06}v${50}`} stroke="#5b3d22" strokeWidth="2.5" opacity=".35" />)}
    </svg>
  );
};
const Croqueta = () => {
  const f = useCurrentFrame();
  const comidas = f < 110 ? 0 : Math.min(14, 1 + Math.floor(tramo(f, 150, 500, Easing.linear) * 13.99));
  const muerde = f >= 100 && f < 150 ? Math.abs(Math.sin((f - 100) / 6)) * 34 : comidas < 14 && f > 150 ? Math.abs(Math.sin(f / 9)) * 10 : 0;
  return (
    <EnElPatio briska={{brinco: muerde, gira: muerde / 6}}>
      <Cestito x={548} y={1660} quedan={Math.max(0, 5 - Math.floor(comidas / 3))} />
      {comidas > 0 && (
        <div style={{position: 'absolute', left: 60, top: 1560, padding: '14px 34px 18px', background: C.rojo, color: C.crema, borderRadius: 24, transform: `rotate(-5deg) scale(${1 + (f % 27 < 5 ? .08 : 0)})`, boxShadow: '0 10px 20px rgba(60,30,8,.3)', textAlign: 'center'}}>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: '.1em', textTransform: 'uppercase'}}>Lleva</div>
          <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 110, lineHeight: .9}}>{comidas}</div>
        </div>
      )}
      <DiceShi de={8} a={98} tam={60} txt="Jiaozi. Empanadillas al vapor. Aquí se comen desde hace dos mil años." />
      <DiceBriska de={150} a={222} txt="Es una croqueta." />
      <DiceShi de={222} a={268} txt="No es una croqueta." />
      <DiceBriska de={268} a={362} tam={60} txt="Es una croqueta al vapor. La croqueta se inventó aquí." />
      <DiceShi de={362} a={428} txt="La croqueta es francesa, cachorra." />
      <DiceBriska de={428} a={534} txt="Eso es lo que quieren que pienses." />
    </EnElPatio>
  );
};

// ---------- 9 · Las cinco pruebas ----------
const PRUEBAS = [
  ['玩', 'Reflejos', 'ver venir las cosas', 'kungfu'], ['拼', 'Paciencia', 'pieza a pieza', 'terracota'], ['案', 'Olfato', '¿quién rompió el jarrón?', 'opera'],
  ['书', 'Oído', 'cuentos de los buenos', 'panda'], ['史', 'Memoria', 'cuatro mil años, nada menos', 'reymono'],
];
const Pruebas = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  return (
    <Papel>
      <Montes y={1700} alto={380} />
      <div style={{position: 'absolute', left: 60, right: 60, top: 120, textAlign: 'center'}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.2em', textTransform: 'uppercase', color: C.jadeOsc, opacity: tramo(f, 5, 20)}}>Para llevarte mi sello</div>
        <Palabras txt="Las cinco pruebas" de={10} cada={5} estilo={{fontFamily: SERIF, fontWeight: 600, fontSize: 116, color: C.tinta}} />
      </div>
      {PRUEBAS.map(([han, nombre, que, briska], i) => {
        const de = 50 + i * 76, y = 372 + i * 222, u = tramo(f, de + 6, de + 22, Easing.out(Easing.cubic)), b = salta(f, fps, de + 26);
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: 60, right: 60, top: y, height: 196, background: C.tarjeta, border: `3px solid ${C.linea}`, borderRadius: 30, boxShadow: '0 10px 22px rgba(60,30,8,.16)', opacity: u, transform: `translateX(${(1 - u) * -60}px)`}}>
              <div style={{position: 'absolute', left: 230, top: 34}}>
                <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 80, lineHeight: 1, color: C.tinta}}>{nombre}</div>
                <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 32, color: C.suave, marginTop: 8}}>{que}</div>
              </div>
            </div>
            <Sello x={170} y={y + 98} txt={han} lado={140} de={de} gira={i % 2 ? 4 : -5} />
            {f >= de + 26 && <Briska cual={briska} x={890} y={y + (SILUETAS ? 186 : 206)} k={SILUETAS ? 176 : 222} brinco={(1 - b) * -60} gira={(1 - b) * 20} opacidad={Math.min(1, b * 2)} respira={false} silueta={SILUETAS} />}
          </React.Fragment>
        );
      })}
      <Narra lineas={[{de: 396, a: 534, txt: 'Cinco pruebas, cinco disfraces. Dice que le quedan «naturales».', tam: 50}]} />
    </Papel>
  );
};

// ---------- 10 · El sello ----------
const Trato = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const e = salta(f, fps, 300);
  return (
    <EnElPatio>
      <DiceBriska de={8} a={70} txt="¿Y si las paso?" />
      <DiceShi de={70} a={160} txt="Sello. Rojo. Con mi pata." />
      <DiceBriska de={160} a={215} txt="¿Y si no?" ancho={480} />
      <DiceShi de={215} a={300} txt="Meriendas igual. No somos monstruos." />
      {f >= 300 && <>
        <svg width="1080" height="1080" viewBox="-540 -540 1080 1080" style={{position: 'absolute', left: 0, top: 30, opacity: e * .9, transform: `rotate(${f / 3}deg) scale(${e})`}}>
          {Array.from({length: 16}, (_, i) => <path key={i} d="M0 0L-46 -520 46 -520Z" fill={i % 2 ? '#f6c343' : '#fde9a9'} opacity=".8" transform={`rotate(${i * 22.5})`} />)}
        </svg>
        <Briska cual="emperatriz" x={540} y={860} k={520} brinco={(1 - e) * -200} opacidad={Math.min(1, e * 2)} silueta={SILUETAS} />
      </>}
      <Narra lineas={[{de: 318, a: 386, txt: 'Esa es para el final.'}]} />
    </EnElPatio>
  );
};

// ---------- 11 · Cierre y créditos ----------
const Cierre = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const p = salta(f, fps, 4, {damping: 13, stiffness: 100, mass: .9}), late = 1 + Math.sin(f / 7) * .04;
  return (
    <Papel>
      <Montes y={1930} alto={190} />
      <div style={{position: 'absolute', left: 190, top: 200, width: 700, height: 760, transform: `translateY(${(1 - p) * 300}px) rotate(${-3 + (1 - p) * 8}deg)`, opacity: Math.min(1, p * 2)}}>
        <div style={{position: 'absolute', inset: 0, background: '#2f6f5e', borderRadius: '18px 34px 34px 18px', boxShadow: '0 24px 44px rgba(40,20,5,.4), inset 14px 0 0 rgba(0,0,0,.18)'}} />
        <div style={{position: 'absolute', left: 50, top: 34, right: 26, bottom: 30, background: C.tarjeta, borderRadius: '8px 24px 24px 8px', border: `3px solid ${C.linea}`}}>
          <div style={{textAlign: 'center', marginTop: 40, fontFamily: SANS, fontWeight: 800, fontSize: 25, letterSpacing: '.1em', textTransform: 'uppercase', color: C.jadeOsc}}>Pasaporte de las mil huellas</div>
          <div style={{height: 3, background: C.oro, margin: '18px 80px 0'}} />
          <div style={{position: 'absolute', left: 0, right: 0, top: 170, height: 340, transform: `scale(${late})`}}><Sello x={312} y={170} txt="中国" lado={290} hueco /></div>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: 54, color: C.rojo}}>China · en curso</div>
        </div>
      </div>
      <div style={{position: 'absolute', left: 70, right: 70, top: 1000, textAlign: 'center', opacity: tramo(f, 150, 172)}}>
        <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 70, lineHeight: 1.05, color: C.tinta}}>El pasaporte de las mil huellas</div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: '.2em', textTransform: 'uppercase', color: C.rojo, marginTop: 10}}>Episodio 1 · China</div>
        <div style={{height: 3, background: C.oro, margin: '24px 220px'}} />
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 42, lineHeight: 1.3, color: C.suave}}>
          <b style={{color: C.tinta}}>Música:</b> «Yu Da Ba Jiao» (Lluvia sobre el platanero), tradicional cantonesa en arreglo de Qiu Hechou (1917). Gaohu: Zhang Peijian. Licencia CC BY-SA 4.0, Wikimedia Commons.<br />
          <b style={{color: C.tinta}}>Letras:</b> Ma Shan Zheng, Cormorant Garamond y Nunito (OFL).<br />
          Hecho en casa, con una perra, una pulga y un león de piedra.
        </div>
      </div>
      <Narra lineas={[{de: 26, a: 142, txt: 'Mañana, más. Si madruga.'}]} />
    </Papel>
  );
};

const LISTA = [Cortinilla, Carta, Normas, Viaje, Llegada, Saludo, Nombre, Croqueta, Pruebas, Trato, Cierre];
export const Corto = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.papel}}>
      <Series>
        {LISTA.map((E, i) => <Series.Sequence key={i} durationInFrames={ESCENAS[i]}><Escena dur={ESCENAS[i]}><E /></Escena></Series.Sequence>)}
      </Series>
      <Audio src={staticFile('musica.mp3')} volume={Math.min(tramo(f, 0, 30), 1 - tramo(f, TOTAL - 100, TOTAL - 5)) * .85} />
    </AbsoluteFill>
  );
};
