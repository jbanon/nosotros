// «El pasaporte de las mil huellas · Episodio 7: Laponia». Mismo molde que los episodios 1 y 2: leyenda en pergamino, la verdad,
// la maestra, el entrenamiento de las cinco pruebas, el sello y el remate. Cine mudo con música. 1080 × 1920 a 30 fps.
// El guion sale de Seed/mundo/laponia/llegada.md y sello.md. El «cliente del norte» no sale ni se nombra: solo sus huellas.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, Series, staticFile, useCurrentFrame, Easing} from 'remotion';
import {C, SERIF, SANS, tramo, Papel, Briska, Sello, Bocadillo} from './piezas.jsx';
import {clave, Camara, Salpicon, Mancha, Velocidad, Rayos, Golpe, Rollo, Rotulazo, Cartela} from './tinta.jsx';
import {Fondo, Creditos} from './Corto2.jsx';
import {L, PINCEL_FI, Aurora, Tundra, Reno, Aila, CajaJuguetes, Trineo, Huellas} from './laponia.jsx';

const T = 60, D = 135, RAFAGA = 96;
export const ESCENAS7 = [240, 180, 210, T + 5 * D + RAFAGA, 330, 300, 390];
export const TOTAL7 = ESCENAS7.reduce((a, b) => a + b, 0);
const INICIO = ESCENAS7.map((_, i) => ESCENAS7.slice(0, i).reduce((a, b) => a + b, 0));
const Pulga = ({x, y, k = 200, giro = 0}) => { const f = useCurrentFrame(); return <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: x, top: y, width: k, transform: `rotate(${giro + Math.sin(f / 7) * 4}deg)`, filter: 'drop-shadow(0 8px 6px rgba(10,20,50,.3))'}} />; };
const Zetas = ({x, y, color = '#fff'}) => { const f = useCurrentFrame(); return [0, 1, 2].map(i => { const u = ((f + i * 20) % 60) / 60; return <div key={i} style={{position: 'absolute', left: x + u * 150, top: y - u * 220, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 60 + u * 60, color, opacity: (1 - u) * .9}}>z</div>; }); };
/** La ficha de cada prueba, con el sello en finés. */
const Ficha = ({sello, titulo, color = L.rojo}) => {
  const f = useCurrentFrame();
  const u = clave(f, [0, 6, 10], [1.8, .95, 1], Easing.out(Easing.quad));
  return (
    <div style={{position: 'absolute', left: 50, top: 120, display: 'flex', alignItems: 'center', gap: 26, transformOrigin: '0 0', transform: `scale(${u}) rotate(-3deg)`, opacity: Math.min(1, f / 3)}}>
      <div style={{width: 190, height: 170, display: 'grid', placeItems: 'center', background: color, color: '#fff', fontFamily: PINCEL_FI, fontWeight: 700, fontSize: sello.length > 5 ? 40 : 50, textTransform: 'uppercase', lineHeight: 1, paddingTop: 8, boxSizing: 'border-box', borderRadius: '30px 24px 34px 20px', boxShadow: `0 10px 0 ${L.tinta}, inset 0 0 0 8px ${color}, inset 0 0 0 13px rgba(255,255,255,.7)`}}>{sello}</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 112, lineHeight: 1, color: '#fff', WebkitTextStroke: `3px ${L.tinta}`, paintOrder: 'stroke fill', textShadow: `0 8px 0 ${L.tinta}`}}>{titulo}</div>
    </div>
  );
};
const SelloFi = ({x, y, lado = 300, de = 0, gira = 8}) => <Sello x={x} y={y} txt="LAPPI" lado={lado} de={de} gira={gira} letra={PINCEL_FI} fuente={lado * .25} />;

// ---------- 1 · La leyenda, en pergamino: el trineo por el cielo ----------
const Leyenda = () => {
  const f = useCurrentFrame();
  const abre = tramo(f, 0, 50, Easing.out(Easing.cubic)), zoom = clave(f, [40, 240], [1, 1.3]);
  const vuela = clave(f, [84, 240], [0, 1], Easing.out(Easing.quad));
  return (
    <Rollo abre={abre}>
      <Camara zoom={zoom} x={560} y={900}>
        <Papel color="#e9eef8">
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#101c40 0%,#27407c 55%,#e9eef8 78%)', opacity: tramo(f, 30, 80)}} />
          <Aurora k={tramo(f, 50, 110)} y={-40} />
          {/* el trineo, a contraluz, cruzando el cielo: cuatro renos y la musher */}
          {f > 84 && <div style={{position: 'absolute', inset: 0, opacity: tramo(f, 84, 100), filter: 'brightness(0) drop-shadow(0 0 4px rgba(170,255,220,.9))', transform: `translate(${-120 + vuela * 200}px, ${160 - vuela * 150}px) rotate(-12deg) scale(.8)`, transformOrigin: '50% 50%'}}>
            {[0, 1, 2, 3].map(i => <Reno key={i} x={560 + i * 110} y={900 - i * 6 + Math.sin(f / 5 + i) * 10} k={.62} />)}
            <Trineo x={330} y={930} k={.62} />
            <Briska cual="musher" x={330} y={900} k={230} respira={false} />
          </div>}
        </Papel>
      </Camara>
      <Rotulazo txt="Cuenta la leyenda…" y={1280} de={62} a={128} tam={104} color={C.crema} giro={-2} />
      <Rotulazo txt="…que una perra cruzó el cielo del norte en trineo." y={1240} de={130} a={186} tam={80} color={C.crema} giro={-2} ancho={820} />
      <Rotulazo txt="De noche. Sin tocar el suelo. Repartiendo croquetas." y={1480} de={188} a={240} tam={70} color={L.aurora} sombra="rgba(16,28,64,.95)" giro={2} ancho={940} />
    </Rollo>
  );
};

// ---------- 2 · La verdad: la caja de juguetes ----------
const Verdad = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 8, 96, 108, 180], [1.9, 1, 1, 1.45, 1.55], Easing.out(Easing.cubic));
  const ronca = Math.sin(f / 9) * 6, pom = f % 20 < 6 ? 1 : 0;
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={clave(f, [96, 108], [540, 700])} y={clave(f, [96, 108], [1100, 1280])} tiembla={f < 10 ? 30 - f * 3 : pom * 5}>
        <Tundra cabana />
        <Briska cual="viajera" x={470} y={1262 - ronca} k={430} gira={-74} respira={false} />
        <CajaJuguetes x={540} y={1560} oso={pom} />
        <Zetas x={600} y={830} />
        <Pulga x={110} y={1300} k={250} />
      </Camara>
      {f < 3 && <AbsoluteFill style={{background: '#fff'}} />}
      <Rotulazo txt="La leyenda vuelve a exagerar." y={600} de={14} a={96} tam={116} color="#fff" sombra={L.noche} giro={-4} ancho={900} />
      {f >= 30 && f < 96 && pom === 1 && <Rotulazo txt="pom" y={1000} de={0} tam={90} color={L.oro} sombra={L.noche} giro={8} fuente={SANS} cursiva={false} ancho={1700} />}
      <Cartela txt="Iba en una caja de juguetes. Con un oso que toca el tambor en cada bache." de={104} a={176} tam={54} />
    </AbsoluteFill>
  );
};

// ---------- 3 · La maestra, que es una señora ----------
const Maestra = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 18, 20, 38, 40, 58, 60, 112, 122], [1, 1, 1.4, 1.4, 1.9, 1.9, 2.5, 2.5, 1.05], Easing.out(Easing.quad));
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={clave(f, [0, 112, 122], [400, 400, 540])} y={clave(f, [0, 60, 112, 122], [1200, 960, 960, 1080])} tiembla={[20, 40, 60].some(g => f >= g && f < g + 5) ? 26 : 0}>
        <Tundra />
        <Aila x={400} y={1560} k={1.1} boca={f > 172 && f < 206 ? 3 + Math.sin(f / 2) * 3 : 0} mastica={f < 168 || f > 206} />
        {f >= 122 && <Briska cual="viajera" x={860} y={1600} k={360} espejo brinco={Math.abs(Math.sin(f / 6)) * 18} />}
      </Camara>
      {f >= 60 && f < 114 && <Velocidad cx={540} cy={820} hueco={470} color="rgba(255,255,255,.75)" />}
      <Rotulazo txt="La maestra Aila" y={1380} de={66} a={114} tam={132} color="#fff" sombra={L.noche} giro={-3} />
      <Bocadillo x={600} y={330} ancho={620} quien="Briska" txt="¡Un señor reno!" de={128} a={170} pico="der" tam={80} />
      <Bocadillo x={470} y={300} ancho={760} quien="La maestra Aila" txt="Señora. En febrero, todo lo que lleva cuernos es una señora." de={172} a={210} pico="izq" tam={62} />
    </AbsoluteFill>
  );
};

// ---------- 4 · El entrenamiento ----------
const CUADRO = {x: 150, y: 520, w: 780, h: 600};
const Entrenamiento = () => {
  const f = useCurrentFrame();
  const cual = Math.min(4, Math.floor((f - T) / D)), g = f - T - cual * D;
  const rafaga = f >= T + 5 * D;
  return (
    <AbsoluteFill style={{background: L.noche}}>
      {f < T && <AbsoluteFill style={{background: L.azul}}>
        <Mancha x={540} y={960} r={520} color={L.rojo} semilla={5} k={clave(f, [0, 10], [0, 1], Easing.out(Easing.back(1.5)))} />
        <Rotulazo txt="El entrenamiento" y={800} de={6} tam={150} color="#fff" giro={-5} />
        <Rotulazo txt="(séptima parte: a veinte bajo cero)" y={1130} de={26} tam={62} color={L.hielo} giro={-5} cursiva />
      </AbsoluteFill>}

      {/* leikki · reflejos: el trineo que no frena y la bola que engorda */}
      <Sequence from={T} durationInFrames={D}><Fondo a="#27407c" b="#c9d6ea">
        <Camara zoom={1.05} x={540} y={980} giro={-14} tiembla={g % 9 < 2 ? 10 : 0}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <rect x="-600" y="1180" width="2400" height="1400" fill="#fff" />
            {Array.from({length: 9}, (_, i) => { const x = (((i * 260 - g * 34) % 2300) + 2300) % 2300 - 600; return <g key={i} transform={`translate(${x} 1190) scale(${.7 + (i % 3) * .2})`}><path d="M0 -330 C28 -290 44 -230 48 -160 C56 -100 70 -50 82 0 L-82 0 C-70 -50 -56 -100 -48 -160 C-44 -230 -28 -290 0 -330Z" fill={L.abeto} /><path d="M0 -330 C24 -296 36 -260 40 -220 C16 -238 -16 -238 -40 -220 C-36 -260 -24 -296 0 -330Z" fill="#fff" /></g>; })}
            {/* la bola de nieve */}
            <g transform={`translate(${clave(g, [0, 120], [-120, 250])} ${1180 - clave(g, [0, 120], [70, 230])})`}><circle r={clave(g, [0, 120], [70, 230])} fill="#fff" stroke={L.tinta} strokeWidth="8" /><path d={`M-40 ${-20} a60 60 0 0 1 70 -30`} fill="none" stroke={L.hielo} strokeWidth="10" strokeLinecap="round" transform={`rotate(${g * 14})`} /></g>
          </svg>
          <Trineo x={700} y={1196} k={1} />
          <Briska cual="musher" x={690} y={1150 - (g > 70 && g < 90 ? Math.sin((g - 70) / 20 * Math.PI) * 160 : 0)} k={330} respira={false} gira={g > 70 && g < 90 ? -18 : 0} />
        </Camara>
        <Velocidad cx={540} cy={1000} hueco={600} opacidad={.5} />
        <Ficha sello="leikki" titulo="Reflejos" />
        <Cartela txt={g < 50 ? 'El trineo no frena.' : g < 96 ? 'La bola de nieve tampoco.' : 'Lo importante es llegar antes que ella.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* kuva · paciencia: doce piezas de cielo verde */}
      <Sequence from={T + D} durationInFrames={D}><Fondo a="#e9eef8" b="#c9d6ea">
        <Camara zoom={clave(g, [0, 86, 96, 135], [1.02, 1.02, 1.3, 1.36])} x={540} y={clave(g, [86, 96], [960, 1100])}>
          <div style={{position: 'absolute', left: CUADRO.x - 26, top: CUADRO.y - 26, width: CUADRO.w + 52, height: CUADRO.h + 52, background: L.madera, borderRadius: 14, boxShadow: '0 24px 40px rgba(10,20,50,.35)'}} />
          <div style={{position: 'absolute', left: CUADRO.x, top: CUADRO.y, width: CUADRO.w, height: CUADRO.h, overflow: 'hidden', background: L.noche}}>
            <div style={{position: 'absolute', left: -150, top: -200, width: 1080, height: 1920}}><Aurora /></div>
            {Array.from({length: 12}, (_, i) => {
              const orden = [5, 0, 9, 3, 7, 1, 10, 4, 8, 2, 6, 11][i], puesta = g > 10 + orden * 7;
              return puesta ? null : <div key={i} style={{position: 'absolute', left: (i % 4) * CUADRO.w / 4, top: Math.floor(i / 4) * CUADRO.h / 3, width: CUADRO.w / 4, height: CUADRO.h / 3, background: '#dfe6f2', boxShadow: 'inset 0 0 0 4px #9fb0cc'}} />;
            })}
            {Array.from({length: 3}, (_, i) => <div key={'v' + i} style={{position: 'absolute', left: (i + 1) * CUADRO.w / 4 - 2, top: 0, width: 4, height: CUADRO.h, background: 'rgba(255,255,255,.3)'}} />)}
            {Array.from({length: 2}, (_, i) => <div key={'h' + i} style={{position: 'absolute', top: (i + 1) * CUADRO.h / 3 - 2, left: 0, height: 4, width: CUADRO.w, background: 'rgba(255,255,255,.3)'}} />)}
          </div>
          <Briska cual="aurora" x={540} y={1700} k={400} gira={g > 96 ? clave(g, [96, 104], [0, 16]) : 0} />
        </Camara>
        <Ficha sello="kuva" titulo="Paciencia" color={L.abeto} />
        <Cartela txt={g < 60 ? 'Doce piezas de cielo verde.' : g < 98 ? 'Las doce, iguales.' : 'Lo ha montado. No sabe si del derecho.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* jälki · olfato: sigue un rastro, y es el suyo */}
      <Sequence from={T + 2 * D} durationInFrames={D}><Fondo a="#8f8fc4" b="#ffffff">
        <Camara zoom={clave(g, [0, 84, 94, 135], [1, 1, 1.3, 1.36])} x={540} y={1150}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
            <rect y="700" width="1080" height="1220" fill="#fff" />
            {/* el rastro, en círculo */}
            {Array.from({length: 22}, (_, i) => { const a = i / 22 * Math.PI * 2 - Math.PI / 2, u = i / 22; return u < g / 84 ? <ellipse key={i} cx={540 + Math.cos(a) * 330} cy={1250 + Math.sin(a) * 250} rx="20" ry="15" fill="#9fb0cc" transform={`rotate(${a * 57.3 + 90} ${540 + Math.cos(a) * 330} ${1250 + Math.sin(a) * 250})`} /> : null; })}
          </svg>
          {(() => { const a = Math.min(1, g / 84) * Math.PI * 2 - Math.PI / 2; return <Briska cual="pastora" x={540 + Math.cos(a) * 330} y={1300 + Math.sin(a) * 250} k={300} espejo={Math.sin(a) > 0} gira={g < 84 ? 14 : 0} brinco={g >= 84 && g < 96 ? Math.sin((g - 84) / 12 * Math.PI) * 70 : 0} />; })()}
        </Camara>
        {g > 10 && g < 80 && <Rotulazo txt="snif, snif" y={640} de={10} a={80} tam={90} color={L.azul} sombra="#fff" giro={6} />}
        <Golpe de={86} x={540} y={900} r={420} />
        <Ficha sello="jälki" titulo="Olfato" color={L.azul} />
        <Cartela txt={g < 50 ? 'Sigue un rastro en la nieve.' : g < 88 ? 'Lo sigue muy bien.' : 'Era el suyo. Caso resuelto.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* satu · oído: la maestra cuenta rumiando */}
      <Sequence from={T + 3 * D} durationInFrames={D}><AbsoluteFill>
        <Camara zoom={clave(g, [0, 60, 70, 135], [1, 1, 1.25, 1.3])} x={540} y={1150}>
          <Tundra noche={1} />
          <Aila x={380} y={1580} k={1} boca={g < 30 ? 3 + Math.sin(g / 2) * 3 : g > 112 ? 3 + Math.sin(g / 2) * 3 : 0} mastica={g >= 30 && g <= 112} />
          <Briska cual="sauna" x={800} y={1620} k={340} espejo gira={g > 70 && g < 112 ? clave(g, [70, 100], [0, 26]) : 0} />
          {g > 78 && g < 112 && <Zetas x={840} y={1160} />}
        </Camara>
        <Ficha sello="satu" titulo="Oído" color="#7a4a9a" />
        <Cartela txt={g < 30 ? 'La maestra cuenta un cuento.' : g < 70 ? 'Pausa. Está masticando.' : g < 112 ? 'Sigue la pausa.' : 'El cuento sigue. Nadie se ha dormido. Casi nadie.'} de={8} a={D - 1} tam={56} />
      </AbsoluteFill></Sequence>

      {/* muisto · memoria: por qué se enciende el cielo */}
      <Sequence from={T + 4 * D} durationInFrames={D}><AbsoluteFill>
        <Camara zoom={clave(g, [0, 135], [1, 1.12])} x={540} y={1000}>
          <Tundra noche={1} abetos={false} />
          <Aurora k={tramo(g, 6, 40)} y={-80} />
          <Briska cual="exploradora" x={540} y={1640} k={380} gira={clave(g, [20, 50, 80, 110], [0, -12, 12, 0])} />
        </Camara>
        <Ficha sello="muisto" titulo="Memoria" color={L.abeto} />
        <Bocadillo x={540} y={1040} ancho={700} quien="Briska" txt={g < 76 ? '¿Eso lo enciende un zorro o el sol?' : '¿Las dos cosas?'} de={24} a={104} pico="izq" tam={60} />
        <Cartela txt={g < 104 ? 'Hay un cuento y hay una explicación.' : 'Aquí arriba cabe todo. Hay sitio de sobra.'} de={8} a={D - 1} tam={58} />
      </AbsoluteFill></Sequence>

      {/* ráfaga final */}
      {rafaga && (() => {
        const r = f - T - 5 * D, cortes = [0, 20, 38, 54, 68, 80, 90];
        const n = cortes.filter(c => r >= c).length - 1, dentro = r - cortes[n];
        const quien = ['musher', 'aurora', 'pastora', 'sauna', 'exploradora', 'musher', 'aurora'][n], fondo = [L.rojo, L.abeto, L.azul, '#7a4a9a', '#c9762a', L.rojo, L.abeto][n];
        return <AbsoluteFill style={{background: fondo}}>
          <Rayos cx={540} cy={1000} color="rgba(255,255,255,.14)" giro={r * 2} />
          <Camara zoom={1 + dentro * .03} x={540} y={1000} tiembla={dentro < 3 ? 24 : 0}>
            <Briska cual={quien} x={540} y={1560} k={760} respira={false} espejo={n % 2 === 1} />
          </Camara>
          <Velocidad cx={540} cy={1000} hueco={560} opacidad={.5} />
          <Rotulazo txt={['−18°', '−20°', '−22°', '−22°', '−25°', '−25°', '−25°'][n]} y={170} de={0} tam={130} color="#fff" giro={-4} fuente={SANS} cursiva={false} />
        </AbsoluteFill>;
      })()}
      {[1, 2, 3, 4].map(i => <Salpicon key={i} en={T + i * D} dur={18} color={i % 2 ? L.rojo : L.noche} semilla={i + 10} />)}
      <Salpicon en={T} dur={18} semilla={9} color={L.noche} /><Salpicon en={T + 5 * D} dur={16} color="#fff" semilla={15} />
    </AbsoluteFill>
  );
};

// ---------- 5 · El rebaño y el sello ----------
const RENOS = Array.from({length: 14}, (_, i) => ({a: i / 14 * Math.PI * 2 + (i % 3) * .2, lejos: 620 + (i % 4) * 90, cerca: 270 + (i % 3) * 46}));
const Momento = () => {
  const f = useCurrentFrame();
  const P = 198, s = f - P;   // hasta P, el rebaño; después, el sello
  const quieta = f >= 96, junta = clave(f, [104, 176], [0, 1], Easing.inOut(Easing.cubic));
  const espanto = f < 96 ? 1 + Math.abs(Math.sin(f / 6)) * .25 : 1;
  return (
    <AbsoluteFill>
      {f < P ? <AbsoluteFill>
        <Camara zoom={clave(f, [0, 20, 96, 110, 190], [1.3, 1, 1, 1.08, 1.2])} x={540} y={1150} tiembla={f < 96 && f % 14 < 3 ? 14 : 0}>
          <Tundra abetos={false} />
          {RENOS.map((r, i) => { const d = (r.lejos * espanto) * (1 - junta) + r.cerca * junta, x = 540 + Math.cos(r.a) * d, y = 1500 + Math.sin(r.a) * d * .42; return <Reno key={i} x={x} y={y} k={.8 + (Math.sin(r.a) + 1) * .12} espejo={Math.cos(r.a) > 0 ? junta > .5 : junta <= .5} brinco={f < 96 ? Math.abs(Math.sin(f / 5 + i)) * 16 : 0} />; }).sort((a, b) => a.props.y - b.props.y)}
          <Briska cual="viajera" x={quieta ? 540 : 540 + Math.sin(f / 9) * 300} y={1560} k={320} espejo={!quieta && Math.cos(f / 9) < 0} brinco={quieta ? 0 : Math.abs(Math.sin(f / 4)) * 30} respira={!quieta} />
        </Camara>
        <Rotulazo txt="«Júntame el rebaño.»" y={330} de={4} a={34} tam={104} color="#fff" sombra={L.noche} giro={-4} ancho={960} />
        {[['Corre.', 34], ['Ladra.', 54], ['Se lo explica.', 74]].map(([txt, de], i) => <Rotulazo key={i} txt={txt} y={330} de={de} a={de + 20} tam={120} color="#fff" sombra={L.noche} giro={[-3, 4, -2][i]} />)}
        <Rotulazo txt="Se sienta." y={300} de={98} a={140} tam={150} color={L.aurora} sombra={L.noche} giro={-3} />
        <Rotulazo txt="Quieta. Muy quieta." y={520} de={112} a={140} tam={76} color="#fff" sombra={L.noche} giro={2} />
        <Rotulazo txt="200" y={300} de={170} a={P} tam={230} color={L.oro} sombra={L.noche} giro={-6} fuente={SANS} cursiva={false} />
        <Cartela txt="Una cosa negra, sentada, en mitad de todo lo blanco. Hay que ir a verlo." de={120} a={P - 2} tam={54} />
      </AbsoluteFill> : <Papel color="#e9eef8">
        <Camara zoom={clave(s, [0, 40, 46, 120], [1.3, 1.3, 1, 1.08])} x={540} y={980} tiembla={s >= 40 && s < 50 ? 40 : 0}>
          <div style={{position: 'absolute', left: 150, top: 480, width: 780, height: 980, background: C.tarjeta, borderRadius: 34, border: `10px solid ${C.jadeOsc}`, boxShadow: '0 30px 60px rgba(10,20,50,.35)', transform: 'rotate(-3deg)'}}>
            <div style={{margin: '50px 60px 0', fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>Pasaporte de las mil huellas</div>
            <div style={{margin: '14px 60px 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, lineHeight: 1, color: C.tinta}}>Laponia</div>
            <div style={{margin: '40px 60px', height: 520, border: `6px dashed ${C.linea}`, borderRadius: 26}} />
          </div>
          {/* la pezuña de la maestra, que baja despacio */}
          {s < 46 && <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}><g transform={`translate(560 ${clave(s, [0, 36, 40], [-300, 700, 1040], Easing.in(Easing.quad))})`}><rect x="-70" y="-900" width="140" height="900" fill={L.pelo} stroke={L.tinta} strokeWidth="10" /><path d="M-84 0 H84 V70 C84 110 50 120 8 120 V40 H-8 V120 C-50 120 -84 110 -84 70Z" fill={L.tinta} /></g></svg>}
          {s >= 40 && <>
            <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><g transform="translate(560 1080) rotate(-8)" opacity=".8"><path d="M-12 -100 C-90 -90 -110 20 -70 100 C-40 110 -14 100 -12 60Z M12 -100 C90 -90 110 20 70 100 C40 110 14 100 12 60Z" fill="#4a4f5c" /></g></svg>
            <SelloFi x={600} y={1310} lado={250} de={P + 62} gira={7} />
          </>}
        </Camara>
        <Golpe de={P + 40} x={560} y={1080} r={600} />
        <Rotulazo txt="¡TOC!" y={170} de={P + 42} a={P + 132} tam={230} color={L.rojo} sombra={L.tinta} giro={-8} fuente={SANS} cursiva={false} />
        <Rotulazo txt="El sello lo pone con la pata. No tiene otra cosa." y={1580} de={P + 70} tam={76} color={L.tinta} sombra="rgba(255,255,255,.95)" giro={-2} ancho={920} />
      </Papel>}
      {f >= P - 8 && f < P + 8 && <AbsoluteFill style={{background: '#fff', opacity: 1 - Math.abs(f - P) / 8}} />}
    </AbsoluteFill>
  );
};

// ---------- 6 · El remate: «Adiós, guía» y unas huellas que se acaban ----------
const Remate = () => {
  const f = useCurrentFrame();
  const sube = f >= 196;
  return (
    <AbsoluteFill>
      <Camara zoom={clave(f, [0, 60, 186, 196, 300], [1.6, 1.1, 1.1, 1, 1.2])} x={clave(f, [0, 186, 196, 300], [640, 640, 540, 700])} y={clave(f, [0, 60, 196, 300], [1000, 1100, 1100, 1250])}>
        <Tundra noche={1} cabana={false} />
        <Aurora k={.9} y={-120} />
        {sube && <Huellas k={clave(f, [200, 262], [0, 1], Easing.out(Easing.quad))} />}
        <Aila x={300} y={1580} k={.95} boca={f > 100 && f < 150 ? 3 + Math.sin(f / 2) * 3 : 0} mastica={f < 96 || f > 150} />
        <Briska cual="rena" x={640} y={1620} k={clave(f, [0, 14], [200, 500], Easing.out(Easing.back(2)))} brinco={f > 150 && f < 190 ? Math.abs(Math.sin(f / 5)) * 26 : 0} gira={sube ? clave(f, [200, 220], [0, -8]) : 0} />
        <Pulga x={760} y={1580} k={120} />
      </Camara>
      <Golpe de={2} x={640} y={1200} r={520} />
      <Rotulazo txt="Guía de Laponia" y={170} de={22} a={92} tam={140} color="#fff" sombra={L.noche} giro={-4} />
      <Bocadillo x={460} y={300} ancho={560} quien="La maestra Aila" txt="Adiós, guía." de={100} a={186} pico="izq" tam={92} />
      <Cartela txt="Toda la semana la llamó «la nueva». Hasta hoy." de={150} a={192} tam={58} />
      <Cartela txt="Las huellas del trineo suben por el monte… y se acaban. Huele a galleta." de={236} a={298} tam={54} />
    </AbsoluteFill>
  );
};

export const CREDITO_MUSICA7 = <>Música: un vals viejo y una jenkka a violín, grabados en Finlandia en 1957<br />por Sveriges Radio (Svenskt visarkiv, CC0)</>;

const LISTA = [Leyenda, Verdad, Maestra, Entrenamiento, Momento, Remate,
  () => <Creditos musica={CREDITO_MUSICA7} sello="LAPPI" fuente={PINCEL_FI} tamSello={.5} titulo="Episodio 7: Laponia" con={<>Con Briska, Bripulgosa<br />y la maestra Aila</>}
    gracias="Sin ellos, Briska seguiría contando renos." sigue="La caja lleva una o tachada. Continuará." />];
export const Corto7 = ({conMusica = true}) => (
  <AbsoluteFill style={{background: L.noche}}>
    <Series>
      {LISTA.map((E, i) => <Series.Sequence key={i} durationInFrames={ESCENAS7[i]}><E /></Series.Sequence>)}
    </Series>
    {[2, 3, 4, 5, 6].map(i => <Salpicon key={i} en={INICIO[i]} dur={24} color={i === 4 ? L.rojo : L.noche} semilla={i} />)}
    {conMusica && <Audio src={staticFile('musica7.m4a')} />}
  </AbsoluteFill>
);
