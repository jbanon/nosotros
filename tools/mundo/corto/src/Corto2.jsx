// «El pasaporte de las mil huellas · Episodio 1: China», segunda versión (Javier, 2026-12-28: más energía, de artes marciales,
// con pergamino de tinta, montaje de entrenamiento, cámara que se mueve, salpicones de tinta y remate). Cine mudo con música.
// 1080 × 1920 a 30 fps. Los tiempos van en fotogramas desde el principio de cada escena.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, Series, staticFile, useCurrentFrame, useVideoConfig, Easing, interpolate} from 'remotion';
import {C, SERIF, SANS, PINCEL, tramo, salta, Papel, Montes, Patio, Farol, Briska, Shi, Sello, Bocadillo} from './piezas.jsx';
import {azar, clave, Camara, Salpicon, Mancha, Velocidad, Rayos, Golpe, Rollo, Jiaozi, Rotulazo, Cartela} from './tinta.jsx';

export const ESCENAS2 = [240, 180, 210, 900, 330, 330, 390];
export const TOTAL2 = ESCENAS2.reduce((a, b) => a + b, 0);
const INICIO = ESCENAS2.map((_, i) => ESCENAS2.slice(0, i).reduce((a, b) => a + b, 0));

// ---------- 1 · La leyenda, en pergamino ----------
const Leyenda = () => {
  const f = useCurrentFrame();
  const abre = tramo(f, 0, 50, Easing.out(Easing.cubic)), zoom = clave(f, [40, 240], [1, 1.5]);
  const pinta = tramo(f, 30, 110);   // la tinta va apareciendo de arriba abajo
  return (
    <Rollo abre={abre}>
      <Camara zoom={zoom} x={540} y={900}>
        <Papel>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><circle cx="700" cy="560" r="150" fill={C.rojo} opacity={tramo(f, 60, 90)} /></svg>
          <div style={{position: 'absolute', inset: 0, clipPath: `inset(0 0 ${100 - pinta * 100}% 0)`}}>
            <Montes y={1560} alto={760} tono={['#b9ad9a', '#7d8580', '#33393a']} />
            {/* el pico más alto, en tinta negra */}
            <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
              <path d="M300 1500 L420 1120 L470 1160 L520 960 L560 900 L610 990 L650 960 L720 1210 L800 1500Z" fill="#1c1a17" />
              <path d="M520 960 L560 900 L585 1010 L548 990Z" fill="#4a4a48" />
            </svg>
          </div>
          {/* la guerrera, a contraluz en la cima */}
          {f > 84 && <Briska cual="kungfu" x={556} y={912} k={300} silueta respira={false} opacidad={tramo(f, 84, 100)} />}
        </Papel>
      </Camara>
      <Rotulazo txt="Cuenta la leyenda…" y={250} de={62} a={128} tam={104} color={C.tinta} sombra="rgba(255,244,220,.9)" giro={-2} />
      <Rotulazo txt="…que una guerrera cruzó medio mundo." y={236} de={130} a={186} tam={86} color={C.tinta} sombra="rgba(255,244,220,.9)" giro={-2} ancho={820} />
      <Rotulazo txt="Sin miedo. Sin descanso." y={1480} de={188} a={240} tam={92} color={C.rojo} sombra="rgba(255,244,220,.95)" giro={2} ancho={820} />
    </Rollo>
  );
};

// ---------- 2 · La verdad ----------
export const CajaFaroles = ({x, y, k = 1}) => (
  <svg width={760 * k} height={520 * k} viewBox="0 0 380 260" style={{position: 'absolute', left: x - 380 * k, top: y - 520 * k, overflow: 'visible', filter: 'drop-shadow(0 16px 12px rgba(40,20,5,.35))'}}>
    <path d="M20 96 L360 96 L340 250 L40 250Z" fill="#c79a5b" stroke="#5a3418" strokeWidth="6" strokeLinejoin="round" />
    <path d="M20 96 L360 96 L352 128 L28 128Z" fill="#a87c42" stroke="#5a3418" strokeWidth="6" strokeLinejoin="round" />
    {[100, 190, 280].map(px => <path key={px} d={`M${px} 130 L${px + (px - 190) * -.06} 248`} stroke="#5a3418" strokeWidth="4" opacity=".5" />)}
    <rect x="96" y="158" width="188" height="62" rx="6" fill={C.crema} stroke={C.rojo} strokeWidth="5" />
    <text x="190" y="184" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="20" fill={C.rojo} letterSpacing="2">FRÁGIL</text>
    <text x="190" y="208" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="17" fill={C.tinta} letterSpacing="1">FAROLILLOS</text>
  </svg>
);
const Verdad = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const zoom = clave(f, [0, 8, 96, 108, 180], [1.9, 1, 1, 1.5, 1.6], Easing.out(Easing.cubic));
  const ronca = Math.sin(f / 9) * 6;
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={540} y={clave(f, [96, 108], [1100, 1250])} tiembla={f < 10 ? 30 - f * 3 : 0}>
        <Patio />
        <Farol x={380} y={1010} k={1.1} fase={1} /><Farol x={700} y={1040} k={.9} fase={3} />
        <Briska cual="viajera" x={540} y={1330 - ronca} k={430} gira={-74} respira={false} />
        <CajaFaroles x={540} y={1560} />
        {[0, 1, 2].map(i => { const u = ((f + i * 20) % 60) / 60; return <div key={i} style={{position: 'absolute', left: 640 + u * 150, top: 900 - u * 220, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 60 + u * 60, color: C.tinta, opacity: (1 - u) * .8}}>z</div>; })}
        <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: 150, top: 1300, width: 250, transform: `rotate(${Math.sin(f / 7) * 4}deg)`, filter: 'drop-shadow(0 8px 6px rgba(40,20,5,.3))'}} />
      </Camara>
      {f < 3 && <AbsoluteFill style={{background: '#fff'}} />}
      <Rotulazo txt="La leyenda exagera." y={640} de={14} a={96} tam={128} color={C.crema} giro={-4} />
      <Cartela txt="Ha llegado dormida. En una caja. Y sin billete." de={104} a={176} />
    </AbsoluteFill>
  );
};

// ---------- 3 · El maestro ----------
const Maestro = () => {
  const f = useCurrentFrame();
  // tres acercamientos a golpe de tambor, como manda el género
  const zoom = clave(f, [0, 18, 20, 38, 40, 58, 60, 120, 130], [1, 1, 1.45, 1.45, 2.1, 2.1, 3, 3, 1.05], Easing.out(Easing.quad));
  const y = clave(f, [0, 60, 120, 130], [1100, 880, 880, 1000]);
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={clave(f, [0, 120, 130], [540, 540, 540])} y={y} tiembla={[20, 40, 60].some(g => f >= g && f < g + 5) ? 26 : 0}>
        <Patio />
        <Shi x={540} y={1500} k={1.5} rizo={f > 150 ? Math.sin(f / 2) * 14 : 0} boca={f > 66 && f < 120 ? 3 + Math.sin(f / 2) * 3 : 0} />
        {f >= 130 && <Briska cual="viajera" x={900} y={1560} k={380} espejo brinco={Math.abs(Math.sin(f / 6)) * 22} />}
      </Camara>
      {f >= 60 && f < 122 && <Velocidad cx={540} cy={820} hueco={420} color="rgba(28,26,23,.75)" />}
      <Rotulazo txt="Cinco pruebas, cachorra." y={1320} de={66} a={122} tam={124} color={C.rojo} sombra="rgba(255,244,220,.96)" giro={-3} />
      <Bocadillo x={560} y={300} ancho={700} quien="Briska" txt="¿Alguna es de comer?" de={138} a={206} pico="der" tam={78} />
    </AbsoluteFill>
  );
};

// ---------- 4 · El entrenamiento ----------
export const Ficha = ({sello, titulo, de, color = C.rojo, fuente = PINCEL, dur = 135}) => {
  const f = useCurrentFrame();
  if (f < de || f > de + dur) return null;
  const u = clave(f, [de, de + 6, de + 10], [1.8, .95, 1], Easing.out(Easing.quad));
  return (
    <div style={{position: 'absolute', left: 50, top: 120, display: 'flex', alignItems: 'center', gap: 26, transformOrigin: '0 0', transform: `scale(${u}) rotate(-3deg)`, opacity: Math.min(1, (f - de) / 3)}}>
      <div style={{width: 170, height: 170, display: 'grid', placeItems: 'center', background: color, color: C.crema, fontFamily: fuente, fontSize: 112, lineHeight: 1, borderRadius: '30px 24px 34px 20px', boxShadow: `0 10px 0 ${C.tinta}, inset 0 0 0 8px ${color}, inset 0 0 0 13px rgba(255,244,220,.7)`}}>{sello}</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 112, lineHeight: 1, color: C.crema, WebkitTextStroke: `3px ${C.tinta}`, paintOrder: 'stroke fill', textShadow: `0 8px 0 ${C.tinta}`}}>{titulo}</div>
    </div>
  );
};
export const Fondo = ({a, b, children}) => <AbsoluteFill style={{background: `linear-gradient(180deg, ${a}, ${b})`, overflow: 'hidden'}}>{children}</AbsoluteFill>;
export const Suelo = ({y = 1500, color = '#d9d2c2', linea = '#b9b09a'}) => <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><rect y={y} width="1080" height={1920 - y} fill={color} /><rect y={y} width="1080" height="14" fill={linea} /></svg>;
const Guerrero = ({x, y, k = 1}) => (
  <svg width={300 * k} height={560 * k} viewBox="0 0 150 280" style={{position: 'absolute', left: x - 150 * k, top: y - 560 * k, overflow: 'visible'}}>
    <path d="M40 276 L46 150 L30 150 L34 92 Q36 70 60 66 L90 66 Q114 70 116 92 L120 150 L104 150 L110 276Z" fill="#b08462" stroke="#5e4330" strokeWidth="5" strokeLinejoin="round" />
    {[100, 122, 144, 166, 188].map(yy => <path key={yy} d={`M48 ${yy}h54`} stroke="#5e4330" strokeWidth="3" opacity=".5" />)}
    <path d="M75 150v126" stroke="#5e4330" strokeWidth="4" opacity=".6" />
    <ellipse cx="75" cy="44" rx="23" ry="27" fill="#c09672" stroke="#5e4330" strokeWidth="5" />
    <path d="M60 14 Q75 -6 90 14 L86 24 L64 24Z" fill="#8a6548" stroke="#5e4330" strokeWidth="4" />
    <path d="M64 42h7M80 42h7" stroke="#5e4330" strokeWidth="3.5" strokeLinecap="round" /><path d="M66 58q9 5 18 0" fill="none" stroke="#5e4330" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const DIAS = ['Día 1', 'Día 2', 'Día 2 (tarde)', 'Día 9', 'Día 38'];
const Entrenamiento = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const T = 60, D = 135, cual = Math.min(4, Math.floor((f - T) / D)), g = f - T - cual * D;   // g: fotograma dentro de la ficha
  const rafaga = f >= T + 5 * D;
  return (
    <AbsoluteFill style={{background: C.tinta}}>
      {/* cartel de entrada */}
      {f < T && <AbsoluteFill style={{background: C.rojo}}>
        <Mancha x={540} y={960} r={520} color={C.tinta} semilla={5} k={clave(f, [0, 10], [0, 1], Easing.out(Easing.back(1.5)))} />
        <Rotulazo txt="El entrenamiento" y={800} de={6} tam={150} color={C.crema} giro={-5} />
        <Rotulazo txt="(o algo parecido)" y={1130} de={26} tam={70} color={C.oro} giro={-5} cursiva />
      </AbsoluteFill>}

      {/* 玩 · reflejos: croquetas que botan, y al final la pincha */}
      <Sequence from={T + 0 * D} durationInFrames={D}><Fondo a="#e9b98c" b="#f6e3c0">
        <Camara zoom={clave(g, [0, 60, 96, 104, 135], [1.15, 1, 1, 1.5, 1.6])} x={540} y={clave(g, [96, 104], [1100, 900])} tiembla={g >= 52 && g < 60 ? 30 : 0}>
          <Montes y={1560} alto={600} tono={['#d9bfa3', '#b9ab93', '#7f8e79']} /><Suelo y={1540} color="#b89d72" linea="#8c734f" />
          {[0, 1, 2].map(i => { const t = (g + i * 31) / 34, x = 180 + ((t * 260 + i * 300) % 760), y = 1420 - Math.abs(Math.sin(t * Math.PI)) * (520 + i * 120); return g < 96 || i ? <Jiaozi key={i} x={x} y={y} r={[86, 60, 44][i]} giro={g * 6} /> : null; })}
          <Briska cual="kungfu" x={clave(g, [0, 40, 52], [300, 620, 540])} y={1560} k={470} brinco={g > 96 ? clave(g, [96, 104, 116], [0, 300, 250]) : Math.abs(Math.sin(g / 5)) * 26} gira={g >= 52 && g < 84 ? clave(g, [52, 60], [0, 82]) : 0} />
          {g >= 52 && g < 84 && <Jiaozi x={560} y={1300} r={86} giro={30} />}
        </Camara>
        {g >= 100 && <Velocidad cx={540} cy={860} hueco={400} />}
        <Golpe de={52} x={540} y={1300} /><Golpe de={104} x={560} y={700} r={520} />
        <Ficha sello="玩" titulo="Reflejos" de={0} />
        <Cartela txt={g < 52 ? 'Intento 1.' : g < 96 ? 'Croquetazo. Intento 2… 3… 37…' : 'Intento 38. ¡Toma palillo!'} de={8} a={134} />
      </Fondo></Sequence>

      {/* 拼 · paciencia: quieta entre los guerreros de terracota. Casi */}
      <Sequence from={T + 1 * D} durationInFrames={D}><Fondo a="#6a4a3a" b="#2e1f18">
        <Camara zoom={clave(g, [0, 80, 92, 135], [1.25, 1.25, 1.9, 2])} x={clave(g, [0, 80, 92], [200, 760, 560])} y={clave(g, [80, 92], [1150, 1330])}>
          <Suelo y={1560} color="#8a6548" linea="#5e4330" />
          {[-1, 0, 1, 2, 3, 4].map(i => <Guerrero key={'f' + i} x={110 + i * 215} y={1360} k={.9} />)}
          {[0, 1, 3, 4].map(i => <Guerrero key={i} x={130 + i * 205} y={1600} k={1.25} />)}
          <Briska cual="terracota" x={560} y={1610} k={400} respira={false} gira={g > 92 ? Math.sin(g / 1.6) * 5 : 0} />
        </Camara>
        <Ficha sello="拼" titulo="Paciencia" de={0} color="#8c5a2e" />
        <Cartela txt={g < 88 ? 'Ocho mil guerreros. Ninguno se mueve.' : 'Ella ha aguantado cuatro segundos. Récord personal.'} de={8} a={134} />
      </Fondo></Sequence>

      {/* 案 · olfato: la detective de la ópera sigue un rastro */}
      <Sequence from={T + 2 * D} durationInFrames={D}><Fondo a="#3d1b46" b="#7d2f3a">
        <Camara zoom={clave(g, [0, 70, 82, 135], [1, 1, 1.7, 1.8])} x={clave(g, [70, 82], [540, 760])} y={clave(g, [70, 82], [960, 1380])}>
          <Rayos cx={540} cy={1000} color="rgba(255,200,120,.12)" giro={g * .4} />
          <Suelo y={1560} color="#2a1a26" linea="#1a0f18" />
          {[0, 1, 2, 3, 4, 5].map(i => g > 14 + i * 9 && <svg key={i} width="90" height="90" viewBox="0 0 32 32" style={{position: 'absolute', left: 150 + i * 118, top: 1640 + (i % 2) * 70, transform: 'rotate(80deg)', opacity: .8}}><ellipse cx="16" cy="21" rx="7.5" ry="6" fill={C.oro} /><ellipse cx="6.5" cy="13.5" rx="3" ry="4" fill={C.oro} /><ellipse cx="12.3" cy="7.5" rx="3" ry="4.2" fill={C.oro} /><ellipse cx="19.7" cy="7.5" rx="3" ry="4.2" fill={C.oro} /><ellipse cx="25.5" cy="13.5" rx="3" ry="4" fill={C.oro} /></svg>)}
          <Briska cual="opera" x={clave(g, [0, 70], [240, 480])} y={1570} k={480} gira={Math.sin(g / 4) * 3} brinco={Math.abs(Math.sin(g / 4)) * 14} />
          <Jiaozi x={860} y={1470} r={70} giro={20} />
        </Camara>
        <Golpe de={82} x={800} y={1100} r={380} />
        <Ficha sello="案" titulo="Olfato" de={0} color="#7d2f3a" />
        <Cartela txt={g < 82 ? 'Un rastro. Una pista. Un sospechoso.' : 'El culpable olía a relleno. Caso cerrado.'} de={8} a={134} />
      </Fondo></Sequence>

      {/* 书 · oído: seis cuentos del maestro */}
      <Sequence from={T + 3 * D} durationInFrames={D}><Fondo a="#bcd6cf" b="#eef0d2">
        <Camara zoom={clave(g, [0, 135], [1.05, 1.3])} x={640} y={1150}>
          <Montes y={1600} alto={520} tono={['#a9c4bf', '#7fa59d', '#517f77']} /><Suelo y={1580} color="#8fb56a" linea="#5f8a4a" />
          <Shi x={270} y={1620} k={1.05} boca={3 + Math.sin(g / 2.5) * 3} />
          <Briska cual="panda" x={770} y={1640} k={470} gira={clave(g, [50, 80, 96, 100], [0, 34, 34, 0])} respira />
          {g > 50 && g < 96 && [0, 1].map(i => { const u = ((g + i * 22) % 44) / 44; return <div key={i} style={{position: 'absolute', left: 900 + u * 90, top: 1050 - u * 190, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 70 + u * 50, color: C.tinta, opacity: 1 - u}}>z</div>; })}
        </Camara>
        <Golpe de={96} x={770} y={1300} r={300} />
        <Ficha sello="书" titulo="Oído" de={0} color={C.jadeOsc} />
        <Cartela txt={g < 96 ? 'Seis cuentos de la China clásica.' : 'Los ha oído casi enteros. Casi.'} de={8} a={134} />
      </Fondo></Sequence>

      {/* 史 · memoria: tres mil años a toda velocidad */}
      <Sequence from={T + 4 * D} durationInFrames={D}><Fondo a="#f4ecd8" b="#ece0c2">
        <Camara zoom={1.05} x={540} y={960}>
          <div style={{position: 'absolute', left: -clave(g, [0, 100], [0, 3300], Easing.in(Easing.quad)), top: 620, width: 4600, height: 520, background: C.tarjeta, borderTop: `14px solid #b9955a`, borderBottom: `14px solid #b9955a`, display: 'flex', alignItems: 'center', gap: 90, paddingLeft: 200, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, color: C.tinta, whiteSpace: 'nowrap'}}>
            {['huesos que hablan', 'el Primer Emperador', 'la seda', 'la pólvora', 'la Muralla', 'los poetas', 'los barcos', '¡la jirafa!'].map((t, i) => <span key={i} style={{color: i === 7 ? C.rojo : C.tinta}}>{t}<span style={{color: C.oro, marginLeft: 90}}>·</span></span>)}
          </div>
          <Suelo y={1580} color="#d9c9a3" linea="#b9955a" />
          <Briska cual="reymono" x={540} y={1620} k={500} brinco={g > 100 ? Math.abs(Math.sin((g - 100) / 4)) * 60 : 0} gira={Math.sin(g / 3) * (g < 100 ? 4 : 0)} />
        </Camara>
        {g < 100 && g > 30 && <Velocidad cx={540} cy={880} hueco={520} color="rgba(28,26,23,.35)" n={30} />}
        <Golpe de={100} x={540} y={880} r={460} />
        <Ficha sello="史" titulo="Memoria" de={0} color="#8c1c16" />
        <Cartela txt={g < 100 ? 'Tres mil años de historia, en ocho tardes.' : 'Se acuerda de la jirafa. Con eso vale.'} de={8} a={134} />
      </Fondo></Sequence>

      {/* ráfaga final: las cinco, cada vez más deprisa */}
      {rafaga && (() => {
        const r = f - T - 5 * D, cortes = [0, 22, 42, 60, 76, 90, 102, 112, 121, 129, 136, 142, 148, 153, 158, 162];
        const n = cortes.filter(c => r >= c).length - 1, dentro = r - cortes[n];
        const quien = ['kungfu', 'terracota', 'opera', 'panda', 'reymono'][n % 5], fondo = ['#b3261e', '#1c1a17', '#c9a227', '#2b6455', '#8c1c16'][n % 5];
        return <AbsoluteFill style={{background: fondo}}>
          <Rayos cx={540} cy={1000} color="rgba(255,244,220,.14)" giro={r * 2} />
          <Camara zoom={1 + dentro * .03} x={540} y={1000} tiembla={dentro < 3 ? 24 : 0}>
            <Briska cual={quien} x={540} y={1560} k={760} respira={false} espejo={n % 2 === 1} />
          </Camara>
          <Velocidad cx={540} cy={1000} hueco={560} opacidad={.5} />
          <Rotulazo txt={DIAS[Math.min(4, Math.floor(n / 3))]} y={170} de={T + 5 * D} tam={130} color={C.crema} giro={-4} />
        </AbsoluteFill>;
      })()}
      {[1, 2, 3, 4].map(i => <Salpicon key={i} en={T + i * D} dur={18} color={i % 2 ? C.rojo : C.tinta} semilla={i + 10} />)}
      <Salpicon en={T} dur={18} semilla={9} /><Salpicon en={T + 5 * D} dur={16} color={C.crema} semilla={15} />
    </AbsoluteFill>
  );
};

// ---------- 5 · El momento: la última croqueta, a cámara lenta, y el sello ----------
const Momento = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const lenta = f < 170;
  // el salto: sube deprisa, se queda casi parada en lo alto (cámara lenta) y pincha
  const salto = clave(f, [10, 40, 150, 168], [0, 560, 760, 800], Easing.out(Easing.cubic));
  const cae = clave(f, [0, 40, 150, 168], [-300, 250, 520, 600]);
  const sello = f - 200;
  return (
    <AbsoluteFill>
      {lenta ? <Fondo a="#17103a" b="#93403a">
        <Camara zoom={clave(f, [0, 40, 150, 168], [1, 1.25, 1.9, 2.3])} x={540} y={clave(f, [0, 40, 150], [1200, 900, 760])} giro={clave(f, [40, 150], [0, -6])}>
          <Rayos cx={540} cy={700} color="rgba(255,200,120,.1)" giro={f * .3} />
          {[0, 1, 2, 3, 4, 5, 6].map(i => <Farol key={i} x={90 + i * 150} y={120 + (i % 2) * 60} k={1.1} fase={i} />)}
          <Suelo y={1600} color="#2a1a26" linea="#1a0f18" />
          <Jiaozi x={560} y={cae} r={170} giro={f * (f < 40 ? 6 : .6)} />
          <Briska cual="kungfu" x={540} y={1620} k={520} brinco={salto} gira={clave(f, [10, 40, 150], [0, -14, -20])} respira={false} />
          <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: 660, top: 1500 - salto * .96, width: 150, transform: `rotate(${12 + Math.sin(f / 3) * 6}deg)`}} />
        </Camara>
        {f >= 40 && <Velocidad cx={540} cy={820} hueco={clave(f, [40, 168], [620, 380])} opacidad={.75} />}
        <Rotulazo txt="Cámara lenta" y={1440} de={46} a={150} tam={120} color={C.oro} giro={-3} />
        <Rotulazo txt="(la pulga no ha entrenado nada)" y={1610} de={84} a={150} tam={68} color={C.crema} giro={-3} />
      </Fondo> : <Papel>
        <Camara zoom={clave(sello, [0, 26, 30, 130], [1.5, 1.5, 1, 1.12])} x={540} y={900} tiembla={sello >= 26 && sello < 40 ? 40 - (sello - 26) * 2.6 : 0}>
          {/* el pasaporte */}
          <div style={{position: 'absolute', left: 150, top: 480, width: 780, height: 980, background: C.tarjeta, borderRadius: 34, border: `10px solid ${C.jadeOsc}`, boxShadow: '0 30px 60px rgba(60,30,8,.35)', transform: 'rotate(-3deg)'}}>
            <div style={{margin: '50px 60px 0', fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>Pasaporte de las mil huellas</div>
            <div style={{margin: '14px 60px 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, lineHeight: 1, color: C.tinta}}>China</div>
            <div style={{margin: '40px 60px', height: 520, border: `6px dashed ${C.linea}`, borderRadius: 26}} />
          </div>
          {sello >= 26 && <Mancha x={560} y={1010} r={250} color={C.rojo} semilla={21} opacidad={.9} k={clave(sello, [26, 31], [.4, 1], Easing.out(Easing.quad))} />}
          <Sello x={560} y={1010} txt="中国" lado={400} de={26} gira={-7} />
          {/* la zarpa de piedra que estampa */}
          {sello < 40 && <div style={{position: 'absolute', left: 380, top: clave(sello, [0, 22, 26, 32, 40], [-700, -500, 620, 620, -700], Easing.in(Easing.quad)), width: 360, height: 520, background: `linear-gradient(90deg, ${C.piedra}, ${C.piedraLuz} 45%, ${C.piedra})`, border: `10px solid ${C.piedraLinea}`, borderRadius: '40px 40px 150px 150px'}} />}
        </Camara>
        <Golpe de={26} x={560} y={1010} r={640} />
        <Rotulazo txt="¡TOC!" y={170} de={28} a={84} tam={230} color={C.rojo} sombra={C.tinta} giro={-8} fuente={SANS} cursiva={false} />
        <Rotulazo txt="China, superada" y={1560} de={66} tam={120} color={C.tinta} sombra="rgba(255,244,220,.95)" giro={-2} />
      </Papel>}
      {f >= 164 && f < 174 && <AbsoluteFill style={{background: '#fff', opacity: 1 - Math.abs(f - 168) / 6}} />}
      <Golpe de={166} x={560} y={700} r={700} />
    </AbsoluteFill>
  );
};

// ---------- 6 · El remate ----------
const Remate = () => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const cae = f > 232 ? clave(f, [232, 262], [0, 84], Easing.in(Easing.quad)) : 0;   // el maestro, que es de piedra, se cae de espaldas
  return (
    <AbsoluteFill>
      <Camara zoom={clave(f, [0, 60, 150, 160, 330], [1.6, 1.1, 1.1, 1, 1.04])} x={clave(f, [0, 150, 160], [740, 740, 540])} y={clave(f, [0, 60], [1000, 1100])} tiembla={f >= 262 && f < 276 ? 34 : 0}>
        <Patio />
        <Rayos cx={760} cy={1150} color="rgba(255,236,170,.2)" giro={f * .5} />
        <div style={{position: 'absolute', inset: 0, transformOrigin: '300px 1560px', transform: `rotate(${-cae}deg)`}}>
          <Shi x={290} y={1560} k={1.02} boca={f > 96 && f < 150 ? 3 + Math.sin(f / 2) * 3 : f > 222 ? 8 : 0} rizo={f > 200 && f < 232 ? Math.sin(f) * 18 : 0} />
        </div>
        <Briska cual="emperatriz" x={770} y={1580} k={clave(f, [0, 14], [200, 520], Easing.out(Easing.back(2)))} brinco={f > 160 && f < 232 ? Math.abs(Math.sin(f / 7)) * 16 : 0} />
      </Camara>
      <Golpe de={2} x={770} y={1200} r={520} /><Golpe de={262} x={300} y={1500} r={420} />
      <Rotulazo txt="Guía de China" y={170} de={22} a={92} tam={150} color={C.crema} giro={-4} />
      <Bocadillo x={440} y={230} ancho={720} quien="El maestro Shi" txt="Cinco de cinco. Lo negaré todo." de={96} a={156} pico="izq" tam={70} />
      <Bocadillo x={640} y={330} ancho={760} quien="Briska" txt="Entonces… ¿la croqueta al vapor la inventé yo?" de={164} a={232} pico="der" tam={66} />
      <Cartela txt="Seiscientos años sin moverse. Hasta hoy." de={270} a={328} />
    </AbsoluteFill>
  );
};

// ---------- 7 · Créditos ----------
// Tres tiempos: el título, la familia (retratos enmarcados con sus caricaturas, de Seed/pensar/img) y el «continuará».
const FAMILIA = [['javi', 'Javi'], ['raquel', 'Raquel'], ['naia', 'Naia'], ['marcos', 'Marcos'], ['elsa', 'Elsa'], ['miranda', 'Miranda'], ['aroa', 'Aroa']];
const HUECOS = [[300, 380], [780, 380], [190, 840], [540, 840], [890, 840], [300, 1300], [780, 1300]];   // centro de cada marco
const Retrato = ({quien, nombre, x, y, de, giro}) => {
  const f = useCurrentFrame();
  if (f < de) return null;
  const u = clave(f, [de, de + 7, de + 12], [0, 1.08, 1], Easing.out(Easing.quad)), vaiven = Math.sin((f - de) / 14) * 1.2 * Math.max(0, 1 - (f - de) / 70);
  return (
    <div style={{position: 'absolute', left: x - 150, top: y - 190, width: 300, transformOrigin: '150px -30px', transform: `rotate(${giro + vaiven}deg) scale(${u})`}}>
      {/* el cordel y el clavo */}
      <svg width="300" height="60" style={{position: 'absolute', left: 0, top: -50, overflow: 'visible'}}><path d="M60 52 L150 8 L240 52" fill="none" stroke="#5a3418" strokeWidth="5" strokeLinejoin="round" /><circle cx="150" cy="8" r="9" fill={C.oro} stroke="#5a3418" strokeWidth="4" /></svg>
      <div style={{padding: 16, background: `linear-gradient(135deg, #8c1c16, ${C.rojo} 45%, #8c1c16)`, borderRadius: 10, boxShadow: `0 16px 26px rgba(60,30,8,.4), inset 0 0 0 5px ${C.oro}, inset 0 0 0 9px #5e100c`}}>
        <Img src={staticFile(`familia/${quien}.jpg`)} style={{display: 'block', width: 268, height: 357, objectFit: 'cover', borderRadius: 3, boxShadow: `0 0 0 4px ${C.oro}`}} />
      </div>
      <div style={{margin: '-14px auto 0', width: 'fit-content', padding: '4px 26px 8px', background: C.oro, color: C.tinta, borderRadius: 8, border: '4px solid #8a6410', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 40, lineHeight: 1, position: 'relative'}}>{nombre}</div>
    </div>
  );
};
export const Creditos = ({musica, sello = '中国', fuente = PINCEL, tamSello = 1, titulo = 'Episodio 1: China', con = <>Con Briska, Bripulgosa<br />y el maestro Shi</>, gracias = 'Sin ellos, Briska seguiría en la caja.', sigue = 'La caja pone «Japón». Continuará.', briska = 'viajera'}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig();
  const A = 120, B = 300;   // en A entra la familia; en B, el «continuará»
  const uno = 1 - tramo(f, A - 12, A), dos = tramo(f, A - 4, A + 8) * (1 - tramo(f, B - 12, B)), tres = tramo(f, B - 4, B + 8);
  return (
    <Papel>
      {f < A && <div style={{position: 'absolute', inset: 0, opacity: uno}}>
        {/* la mancha, recogida: ninguna gota llega al título */}
        <Mancha x={540} y={400} r={250} color={C.rojo} semilla={33} k={Math.min(1.06, salta(f, fps, 0))} gotas={.12} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 288, textAlign: 'center', fontFamily: fuente, fontSize: 200 * tamSello, lineHeight: 200 / 200, height: 200, display: 'grid', placeItems: 'center', color: C.crema, opacity: tramo(f, 6, 16)}}>{sello}</div>
        <div style={{position: 'absolute', left: 60, right: 60, top: 880, textAlign: 'center', opacity: tramo(f, 14, 28)}}>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>El pasaporte de las mil huellas</div>
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 110, lineHeight: 1.02, color: C.tinta, marginTop: 10}}>{titulo}</div>
          <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 52, lineHeight: 1.25, color: C.suave, marginTop: 44}}>{con}</div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.4, color: C.suave, marginTop: 60}}>{musica}</div>
        </div>
      </div>}
      {f >= A - 4 && f < B && <div style={{position: 'absolute', inset: 0, opacity: dos}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 56, textAlign: 'center', fontFamily: SANS, fontWeight: 800, fontSize: 36, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>Y la familia que la ha guiado</div>
        {FAMILIA.map(([q, n], i) => <Retrato key={q} quien={q} nombre={n} x={HUECOS[i][0]} y={HUECOS[i][1]} de={A + 6 + i * 9} giro={[-3, 2.5, -2, 1.5, 3, 2, -2.5][i]} />)}
        <div style={{position: 'absolute', left: 60, right: 60, top: 1590, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 66, lineHeight: 1.1, color: C.tinta, opacity: tramo(f, A + 80, A + 92)}}>{gracias}</div>
        <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: 480, top: 1716, width: 120, opacity: tramo(f, A + 80, A + 92), transform: `rotate(${Math.sin(f / 7) * 5}deg)`}} />
      </div>}
      {f >= B - 4 && <div style={{position: 'absolute', inset: 0, opacity: tres}}>
        <Mancha x={540} y={520} r={230} color={C.rojo} semilla={33} gotas={.12} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', fontFamily: fuente, fontSize: 180 * tamSello, height: 180, display: 'grid', placeItems: 'center', lineHeight: 1, color: C.crema}}>{sello}</div>
        <Briska cual={briska} x={540} y={1480} k={460} brinco={Math.abs(Math.sin(f / 8)) * 14} />
        <Cartela txt={sigue} de={B + 10} a={B + 200} y={1600} tam={60} />
      </div>}
    </Papel>
  );
};

const CREDITO_MUSICA = <>Música: tambores de la Torre del Tambor de Pekín, grabados por Philip Jägenstedt (dominio público)<br />y danza del león de Hong Kong, grabada por ivolipa (CC0)</>;

const LISTA = [Leyenda, Verdad, Maestro, Entrenamiento, Momento, Remate, () => <Creditos musica={CREDITO_MUSICA} />];
export const Corto2 = ({conMusica = true}) => (
  <AbsoluteFill style={{background: C.tinta}}>
    <Series>
      {LISTA.map((E, i) => <Series.Sequence key={i} durationInFrames={ESCENAS2[i]}><E /></Series.Sequence>)}
    </Series>
    {/* salpicones entre escenas (el corte queda debajo); de la leyenda a la verdad se pasa a golpe, sin tinta */}
    {[2, 3, 4, 5, 6].map(i => <Salpicon key={i} en={INICIO[i]} dur={24} color={i === 4 ? C.rojo : C.tinta} semilla={i} />)}
    {conMusica && <Audio src={staticFile('musica2.m4a')} />}
  </AbsoluteFill>
);
