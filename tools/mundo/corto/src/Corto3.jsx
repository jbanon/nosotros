// «El pasaporte de las mil huellas · Episodio 2: Japón». Mismo molde que el episodio 1 (Corto2.jsx): leyenda en pergamino, la
// verdad, el maestro, el entrenamiento de las cinco pruebas, el sello y el remate. Cine mudo con música. 1080 × 1920 a 30 fps.
// El guion sale de Seed/mundo/japon/llegada.md y sello.md.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, Series, staticFile, useCurrentFrame, Easing} from 'remotion';
import {C, SERIF, SANS, tramo, Papel, Farol, Briska, Sello, Bocadillo} from './piezas.jsx';
import {clave, Camara, Salpicon, Mancha, Velocidad, Rayos, Golpe, Rollo, Rotulazo, Cartela} from './tinta.jsx';
import {CajaFaroles, Ficha, Fondo, Suelo, Creditos} from './Corto2.jsx';
import {J, PINCEL_JA, Santuario, Baozi, Ola, Paraguas, Bonsai, Melocoton} from './japon.jsx';

export const ESCENAS3 = [240, 180, 210, 1050, 430, 330, 390];
export const TOTAL3 = ESCENAS3.reduce((a, b) => a + b, 0);
const INICIO = ESCENAS3.map((_, i) => ESCENAS3.slice(0, i).reduce((a, b) => a + b, 0));
const Pulga = ({x, y, k = 200, giro = 0}) => { const f = useCurrentFrame(); return <Img src={staticFile('bripulgosa.webp')} style={{position: 'absolute', left: x, top: y, width: k, transform: `rotate(${giro + Math.sin(f / 7) * 4}deg)`, filter: 'drop-shadow(0 8px 6px rgba(40,20,5,.3))'}} />; };
const Zetas = ({x, y, color = C.tinta}) => { const f = useCurrentFrame(); return [0, 1, 2].map(i => { const u = ((f + i * 20) % 60) / 60; return <div key={i} style={{position: 'absolute', left: x + u * 150, top: y - u * 220, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 60 + u * 60, color, opacity: (1 - u) * .8}}>z</div>; }); };

// ---------- 1 · La leyenda, en pergamino: la ola ----------
const Leyenda = () => {
  const f = useCurrentFrame();
  const abre = tramo(f, 0, 50, Easing.out(Easing.cubic)), zoom = clave(f, [40, 240], [1, 1.45]);
  const pinta = tramo(f, 30, 110);
  return (
    <Rollo abre={abre}>
      <Camara zoom={zoom} x={600} y={940}>
        <Papel color={J.papel}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
            <circle cx="330" cy="620" r="140" fill={J.rojo} opacity={tramo(f, 60, 90)} />
            <g opacity={tramo(f, 50, 90)}><path d="M250 1420 L400 1190 Q440 1166 480 1190 L630 1420Z" fill="#8fa3bf" /><path d="M400 1190 Q440 1166 480 1190 L506 1232 L478 1220 L460 1246 L440 1222 L418 1246 L402 1220 L374 1232Z" fill="#fbf8f0" /></g>
          </svg>
          <div style={{position: 'absolute', inset: 0, clipPath: `inset(${100 - pinta * 100}% 0 0 0)`}}><Ola fase={f / 26} /></div>
          {/* la samurái, a contraluz en lo alto de la ola */}
          {f > 84 && <Briska cual="samurai" x={640} y={800 + Math.sin(f / 26) * 16} k={300} silueta respira={false} opacidad={tramo(f, 84, 100)} gira={-8} />}
        </Papel>
      </Camara>
      <Rotulazo txt="Cuenta la leyenda…" y={1280} de={62} a={128} tam={104} color={C.crema} giro={-2} />
      <Rotulazo txt="…que una samurái cruzó el mar a lomos de una ola." y={1240} de={130} a={186} tam={80} color={C.crema} giro={-2} ancho={800} />
      <Rotulazo txt="Sola. Despierta. Con billete." y={1500} de={188} a={240} tam={74} color={J.rojo} sombra="rgba(255,244,220,.95)" giro={2} ancho={940} />
    </Rollo>
  );
};

// ---------- 2 · La verdad: la misma caja ----------
const Verdad = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 8, 96, 108, 180], [1.9, 1, 1, 1.5, 1.6], Easing.out(Easing.cubic));
  const ronca = Math.sin(f / 9) * 6;
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={540} y={clave(f, [96, 108], [1100, 1250])} tiembla={f < 10 ? 30 - f * 3 : 0}>
        <Santuario />
        <Briska cual="viajera" x={540} y={1262 - ronca} k={430} gira={-74} respira={false} />
        <CajaFaroles x={540} y={1560} />
        <Zetas x={640} y={830} />
        <Pulga x={150} y={1300} k={250} />
      </Camara>
      {f < 3 && <AbsoluteFill style={{background: '#fff'}} />}
      <Rotulazo txt="La leyenda vuelve a exagerar." y={600} de={14} a={96} tam={116} color={C.crema} giro={-4} ancho={900} />
      <Cartela txt="Vio una caja igual que la suya. Dijo: «Anda, mi habitación»." de={104} a={176} tam={58} />
    </AbsoluteFill>
  );
};

// ---------- 3 · El maestro, que es más bien de arroz ----------
const Maestro = () => {
  const f = useCurrentFrame();
  const zoom = clave(f, [0, 18, 20, 38, 40, 58, 60, 112, 122], [1, 1, 1.45, 1.45, 2.1, 2.1, 2.9, 2.9, 1.05], Easing.out(Easing.quad));
  const y = clave(f, [0, 60, 112, 122], [1200, 1040, 1040, 1080]);
  return (
    <AbsoluteFill>
      <Camara zoom={zoom} x={clave(f, [0, 112, 122], [420, 420, 540])} y={y} tiembla={[20, 40, 60].some(g => f >= g && f < g + 5) ? 26 : 0}>
        <Santuario faroles={false} />
        <Baozi x={420} y={1500} k={1.15} boca={f > 172 && f < 206 ? 3 + Math.sin(f / 2) * 3 : 0} manos={f > 66 && f < 112 ? .5 + Math.sin(f / 3) * .2 : 0} />
        {f >= 122 && <Briska cual="viajera" x={880} y={1590} k={360} espejo brinco={Math.abs(Math.sin(f / 6)) * 18} />}
      </Camara>
      {f >= 60 && f < 114 && <Velocidad cx={540} cy={820} hueco={460} color="rgba(28,26,23,.7)" />}
      <Rotulazo txt="El maestro Baozi" y={1330} de={66} a={114} tam={132} color={J.rojo} sombra="rgba(255,244,220,.96)" giro={-3} />
      <Bocadillo x={600} y={330} ancho={660} quien="Briska" txt="Usted no es de piedra." de={128} a={170} pico="der" tam={76} />
      <Bocadillo x={470} y={330} ancho={700} quien="El maestro Baozi" txt="No. Yo soy más bien de arroz." de={172} a={210} pico="izq" tam={72} />
    </AbsoluteFill>
  );
};

// ---------- 4 · El entrenamiento ----------
const DIAS = ['Día 1', 'Día 3', 'Día 3 (merienda)', 'Día 12', 'Día 40'];
const COLORES = ['#c8372b', '#e0a53a', '#3f7fb5', '#5a9a6a', '#8c5aa8', '#d9d2c2', '#e58fa8'];
const ESTAMPA = {x: 150, y: 520, w: 780, h: 600};   // la estampa de la prueba de la paciencia: 4 × 3 piezas
const Entrenamiento = () => {
  const f = useCurrentFrame();
  const T = 60, D = 165, cual = Math.min(4, Math.floor((f - T) / D)), g = f - T - cual * D;
  const rafaga = f >= T + 5 * D;
  return (
    <AbsoluteFill style={{background: C.tinta}}>
      {f < T && <AbsoluteFill style={{background: J.indigo}}>
        <Mancha x={540} y={960} r={520} color={J.rojo} semilla={5} k={clave(f, [0, 10], [0, 1], Easing.out(Easing.back(1.5)))} />
        <Rotulazo txt="El entrenamiento" y={800} de={6} tam={150} color={C.crema} giro={-5} />
        <Rotulazo txt="(segunda parte: ahora con gente)" y={1130} de={26} tam={64} color={J.sakura} giro={-5} cursiva />
      </AbsoluteFill>}

      {/* 遊 · reflejos: el cruce con muchísima gente */}
      <Sequence from={T + 0 * D} durationInFrames={D}><Fondo a="#20263a" b="#3a4052">
        <Camara zoom={clave(g, [0, 96, 104, 135], [1, 1, 1.35, 1.45])} x={540} y={clave(g, [96, 104], [1100, 760])} tiembla={g >= 104 && g < 110 ? 26 : 0}>
          {/* edificios con letreros */}
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
            {[[0, 250, 330], [240, 120, 300], [520, 200, 250], [760, 90, 330]].map(([x, y0, w], i) => <g key={i}><rect x={x} y={y0} width={w} height={640 - y0} fill={['#2b3350', '#353d5c', '#27304a', '#303856'][i]} /><rect x={x + 40} y={y0 + 60} width={w - 120} height="120" rx="10" fill={[J.rojo, '#e0a53a', '#5fb0c9', J.sakura][i]} opacity={.75 + .25 * Math.sin(g / 5 + i * 2)} /></g>)}
            <rect y="640" width="1080" height="1280" fill="#4a4f5c" />
            {Array.from({length: 13}, (_, i) => <rect key={i} x="130" y={700 + i * 92} width="820" height="46" fill="#e9e6dc" opacity=".9" />)}
          </svg>
          {/* la gente: cuatro filas que van y vienen */}
          {[0, 1, 2, 3].map(r => Array.from({length: 5}, (_, i) => {
            const dir = r % 2 ? -1 : 1, v = 7 + r * 2.5, x = (((i * 290 + g * v * dir + r * 97) % 1450) + 1450) % 1450 - 180;
            return <Paraguas key={r + '-' + i} x={x} y={920 + r * 215} k={.92 + r * .12} color={COLORES[(i + r * 2) % COLORES.length]} espejo={dir < 0} />;
          }))}
          <Briska cual="karateka" x={clave(g, [0, 30, 56, 96, 104], [540, 460, 600, 520, 540])} y={clave(g, [0, 28, 30, 54, 56, 94, 96, 104], [1640, 1640, 1480, 1480, 1300, 1300, 1050, 900], Easing.out(Easing.quad))} k={330}
            brinco={[28, 54, 94].some(s => g >= s && g < s + 10) ? Math.sin((g - [28, 54, 94].find(s => g >= s && g < s + 10)) / 10 * Math.PI) * 110 : 0} gira={g >= 60 && g < 92 ? 24 : 0} />
        </Camara>
        {g >= 60 && g < 92 && <Rotulazo txt="snif, snif" y={900} de={60} a={92} tam={90} color={J.sakura} giro={6} />}
        <Golpe de={104} x={540} y={760} r={520} />
        <Ficha sello="遊" titulo="Reflejos" de={0} color={J.rojo} fuente={PINCEL_JA} dur={D} />
        <Cartela txt={g < 58 ? 'Tres mil personas cruzando a la vez.' : g < 100 ? 'Ella también. Parándose a olerlas.' : '¡Cruzado! Solo ha olido a once.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* 絵 · paciencia: la estampa de la ola, pieza a pieza */}
      <Sequence from={T + 1 * D} durationInFrames={D}><Fondo a="#f6e7dc" b="#f1d7d0">
        <Camara zoom={clave(g, [0, 86, 96, 135], [1.02, 1.02, 1.5, 1.6])} x={clave(g, [86, 96], [540, 760])} y={clave(g, [86, 96], [960, 1400])}>
          <div style={{position: 'absolute', left: ESTAMPA.x - 26, top: ESTAMPA.y - 26, width: ESTAMPA.w + 52, height: ESTAMPA.h + 52, background: '#6a4a2e', borderRadius: 14, boxShadow: '0 24px 40px rgba(60,30,8,.35)'}} />
          <div style={{position: 'absolute', left: ESTAMPA.x, top: ESTAMPA.y, width: ESTAMPA.w, height: ESTAMPA.h, overflow: 'hidden', background: J.papel}}>
            <div style={{position: 'absolute', left: -120, top: -640, width: 1080, height: 1920, transformOrigin: '0 0', transform: 'scale(.95)'}}>
              <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><circle cx="330" cy="860" r="110" fill={J.rojo} /></svg>
              <Ola />
            </div>
            {/* las piezas que faltan: se van destapando; la última no aparece */}
            {Array.from({length: 12}, (_, i) => {
              const orden = [5, 0, 9, 3, 7, 1, 10, 4, 8, 2, 6, 11][i], puesta = orden < 11 && g > 10 + orden * 7;
              return puesta ? null : <div key={i} style={{position: 'absolute', left: (i % 4) * ESTAMPA.w / 4, top: Math.floor(i / 4) * ESTAMPA.h / 3, width: ESTAMPA.w / 4, height: ESTAMPA.h / 3, background: '#e9dcc0', boxShadow: 'inset 0 0 0 4px #b9955a'}} />;
            })}
            {Array.from({length: 3}, (_, i) => <div key={'v' + i} style={{position: 'absolute', left: (i + 1) * ESTAMPA.w / 4 - 2, top: 0, width: 4, height: ESTAMPA.h, background: 'rgba(60,40,20,.25)'}} />)}
            {Array.from({length: 2}, (_, i) => <div key={'h' + i} style={{position: 'absolute', top: (i + 1) * ESTAMPA.h / 3 - 2, left: 0, height: 4, width: ESTAMPA.w, background: 'rgba(60,40,20,.25)'}} />)}
          </div>
          {/* la pieza que falta, debajo de ella */}
          {g > 96 && <div style={{position: 'absolute', left: 690, top: 1500, width: 190, height: 150, background: J.indigo, boxShadow: `inset 0 0 0 5px ${J.papel}, 0 8px 10px rgba(0,0,0,.25)`, transform: 'rotate(-8deg)'}} />}
          <Briska cual="maiko" x={clave(g, [0, 80], [300, 760])} y={1640} k={470} brinco={g > 96 ? clave(g, [96, 106], [0, 190], Easing.out(Easing.quad)) : Math.abs(Math.sin(g / 6)) * 14} gira={g > 96 ? -8 : 0} />
        </Camara>
        <Golpe de={98} x={780} y={1560} r={300} />
        <Ficha sello="絵" titulo="Paciencia" de={0} color="#b5546e" fuente={PINCEL_JA} dur={D} />
        <Cartela txt={g < 88 ? 'La gran ola, en doce piezas. Hay once.' : 'La que falta estaba debajo de ella. Calentita.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* 謎 · olfato: el bonsái con flequillo */}
      <Sequence from={T + 2 * D} durationInFrames={D}><Fondo a="#1d2440" b="#4a2f4a">
        <Camara zoom={clave(g, [0, 60, 70, 135], [1, 1, 1.7, 1.85])} x={clave(g, [60, 70], [540, 700])} y={clave(g, [60, 70], [1000, 1180])}>
          <Rayos cx={700} cy={1100} color="rgba(255,220,160,.1)" giro={g * .4} />
          <Suelo y={1560} color="#20182a" linea="#120d18" />
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><rect x="520" y="1400" width="360" height="26" rx="8" fill="#6a4a2e" /><rect x="560" y="1426" width="24" height="140" fill="#4a3320" /><rect x="816" y="1426" width="24" height="140" fill="#4a3320" /></svg>
          <Bonsai x={700} y={1404} k={1.15} podado />
          {[0, 1, 2, 3, 4, 5].map(i => <div key={i} style={{position: 'absolute', left: 470 + i * 70 + (i % 2) * 20, top: 1500 + (i * 37) % 50, width: 34, height: 16, borderRadius: '60% 40% 50% 50%', background: '#3c7a4e', transform: `rotate(${i * 50}deg)`}} />)}
          <Briska cual="kabuki" x={clave(g, [0, 60], [160, 330])} y={1580} k={460} gira={Math.sin(g / 4) * 3} brinco={Math.abs(Math.sin(g / 4)) * 14} />
        </Camara>
        <Golpe de={70} x={700} y={1050} r={420} />
        <Ficha sello="謎" titulo="Olfato" de={0} color="#7d2f3a" fuente={PINCEL_JA} dur={D} />
        <Cartela txt={g < 70 ? 'Alguien ha podado el bonsái de más.' : 'Tenía ochenta años. Ahora tiene flequillo.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* 話 · oído: el niño que salió de un melocotón */}
      <Sequence from={T + 3 * D} durationInFrames={D}><Fondo a="#cfe3da" b="#f1f0d6">
        <Camara zoom={clave(g, [0, 135], [1.05, 1.25])} x={600} y={1150}>
          <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}>
            <rect y="1000" width="1080" height="240" fill="#8fc0cf" />
            {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${((i * 230 + g * 5) % 1380) - 150} ${1050 + (i % 3) * 60} q40 -20 80 0 t80 0`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".7" />)}
          </svg>
          <Suelo y={1240} color="#9fc27a" linea="#6f9a54" />
          <Melocoton x={clave(g, [0, 135], [-140, 900])} y={1090 + Math.sin(g / 6) * 14} r={120} giro={Math.sin(g / 9) * 10} />
          <Baozi x={280} y={1640} k={.82} boca={g < 96 ? 3 + Math.sin(g / 2.5) * 3 : 0} manos={g < 96 ? .3 + Math.sin(g / 6) * .2 : 0} />
          <Briska cual="haiku" x={790} y={1650} k={450} gira={g > 96 ? clave(g, [96, 104], [0, -16]) : 0} brinco={g > 96 ? Math.abs(Math.sin((g - 96) / 5)) * 30 : 0} />
        </Camara>
        <Golpe de={96} x={790} y={1300} r={300} />
        <Ficha sello="話" titulo="Oído" de={0} color="#2f6f73" fuente={PINCEL_JA} dur={D} />
        <Cartela txt={g < 96 ? 'Un niño que salió de un melocotón.' : 'Ella solo ha preguntado qué fue del melocotón.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* 史 · memoria: la historia pasa deprisa, y el maestro se duerme */}
      <Sequence from={T + 4 * D} durationInFrames={D}><Fondo a={J.papel} b="#e6dcc6">
        <Camara zoom={1.05} x={540} y={960}>
          <div style={{position: 'absolute', left: -clave(g, [0, 100], [0, 3500], Easing.in(Easing.quad)), top: 620, width: 4900, height: 520, background: C.tarjeta, borderTop: `14px solid ${J.indigo}`, borderBottom: `14px solid ${J.indigo}`, display: 'flex', alignItems: 'center', gap: 90, paddingLeft: 200, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, color: C.tinta, whiteSpace: 'nowrap'}}>
            {['reinas', 'samuráis', 'castillos blancos', 'un país cerrado con llave', 'las estampas', '¡la vuelta al mundo!'].map((t, i) => <span key={i} style={{color: i === 5 ? J.rojo : C.tinta}}>{t}<span style={{color: C.oro, marginLeft: 90}}>·</span></span>)}
          </div>
          <Suelo y={1580} color="#d9cfb6" linea="#a99a78" />
          <Baozi x={250} y={1640} k={.78} duerme arroz={false} gira={12} />
          <Zetas x={330} y={1150} />
          <Briska cual="samurai" x={700} y={1630} k={500} brinco={g > 100 ? Math.abs(Math.sin((g - 100) / 4)) * 60 : 0} gira={Math.sin(g / 3) * (g < 100 ? 4 : 0)} />
        </Camara>
        {g < 100 && g > 30 && <Velocidad cx={540} cy={880} hueco={520} color="rgba(28,26,23,.3)" n={30} />}
        <Golpe de={100} x={700} y={1250} r={460} />
        <Ficha sello="史" titulo="Memoria" de={0} color={J.indigo} fuente={PINCEL_JA} dur={D} />
        <Cartela txt={g < 100 ? 'Mil quinientos años, de una sentada.' : 'El maestro se durmió en los samuráis. Ella, no.'} de={8} a={D - 1} />
      </Fondo></Sequence>

      {/* ráfaga final */}
      {rafaga && (() => {
        const r = f - T - 5 * D, cortes = [0, 22, 42, 60, 76, 90, 102, 112, 121, 129, 136, 142, 148, 153, 158, 162];
        const n = cortes.filter(c => r >= c).length - 1, dentro = r - cortes[n];
        const quien = ['karateka', 'maiko', 'kabuki', 'haiku', 'samurai', 'sumo'][n % 6], fondo = [J.rojo, '#b5546e', '#1d2440', '#2f6f73', J.indigo, '#c9a227'][n % 6];
        return <AbsoluteFill style={{background: fondo}}>
          <Rayos cx={540} cy={1000} color="rgba(255,244,220,.14)" giro={r * 2} />
          <Camara zoom={1 + dentro * .03} x={540} y={1000} tiembla={dentro < 3 ? 24 : 0}>
            <Briska cual={quien} x={540} y={1560} k={760} respira={false} espejo={n % 2 === 1} />
          </Camara>
          <Velocidad cx={540} cy={1000} hueco={560} opacidad={.5} />
          <Rotulazo txt={DIAS[Math.min(4, Math.floor(n / 3))]} y={170} de={T + 5 * D} tam={120} color={C.crema} giro={-4} />
        </AbsoluteFill>;
      })()}
      {[1, 2, 3, 4].map(i => <Salpicon key={i} en={T + i * D} dur={18} color={i % 2 ? J.rojo : J.indigoOsc} semilla={i + 10} />)}
      <Salpicon en={T} dur={18} semilla={9} color={J.indigoOsc} /><Salpicon en={T + 5 * D} dur={16} color={C.crema} semilla={15} />
    </AbsoluteFill>
  );
};

// ---------- 5 · El sello: primero hay que encontrarlo, y luego acertar ----------
const SITIOS = [['El altar.', 'No.'], ['Debajo del torii.', 'Tampoco.'], ['La máquina de bebidas.', 'Había que mirar.']];
const Mesa = () => <svg width="1080" height="1920" style={{position: 'absolute', inset: 0}}><rect x="140" y="760" width="800" height="90" rx="16" fill="#8a5a34" stroke="#3a2412" strokeWidth="8" /><rect x="200" y="850" width="60" height="420" fill="#6a4426" stroke="#3a2412" strokeWidth="8" /><rect x="820" y="850" width="60" height="420" fill="#6a4426" stroke="#3a2412" strokeWidth="8" /></svg>;
const Libreta = () => (
  <div style={{position: 'absolute', left: 300, top: 600, width: 480, height: 640, background: C.tarjeta, borderRadius: '14px 30px 30px 14px', border: `8px solid ${C.jadeOsc}`, borderLeftWidth: 44, boxShadow: '0 24px 40px rgba(60,30,8,.3)', transform: 'rotate(4deg)'}}>
    {[0, 1, 2, 3, 4, 5, 6].map(i => <div key={i} style={{margin: `${i ? 46 : 70}px 40px 0`, height: 6, background: C.linea}} />)}
  </div>
);
const Momento = () => {
  const f = useCurrentFrame();
  const P = 56, busca = f < 260, sitio = Math.min(2, Math.floor((f - 30) / P)), s = f - 270;   // s: fotograma dentro de la parte del sello
  const GOLPES = [14, 44, 74, 112];                                                     // mesa, barriga, libreta y, por fin, el pasaporte
  const n = GOLPES.filter(t => s >= t).length, vista = s < 40 ? 0 : s < 70 ? 1 : s < 100 ? 2 : 3;
  return (
    <AbsoluteFill>
      {busca ? <AbsoluteFill>
        <Camara zoom={clave(f, [0, 30, 198, 210, 252], [1.3, 1, 1, 2.3, 2.9])} x={clave(f, [198, 210], [540, 350])} y={clave(f, [198, 210], [1100, 1000])} tiembla={f >= 30 && f < 198 && (f - 30) % P < 4 ? 22 : 0}>
          <Santuario faroles={false} />
          <Baozi x={330} y={1500} k={1.05} manos={f < 198 ? .7 : 0} arroz={false} boca={f < 30 ? 4 : 0} />
          {/* el taco del sello, pegado al sombrero con un grano de arroz de hace tres años */}
          {f >= 214 && <svg width="1080" height="1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <g transform={`translate(436 ${clave(f, [214, 224], [900, 868], Easing.out(Easing.back(2)))}) rotate(18) scale(${clave(f, [214, 224], [.3, 1], Easing.out(Easing.back(2)))})`}>
              <rect x="-26" y="-44" width="52" height="70" rx="8" fill="#b9824a" stroke="#3a2412" strokeWidth="5" />
              <rect x="-26" y="14" width="52" height="16" rx="5" fill={J.rojo} stroke="#3a2412" strokeWidth="5" />
              <path d="M-12 -30v34M2 -30v34" stroke="#8a5a2e" strokeWidth="3" opacity=".6" />
              <ellipse cx="-30" cy="26" rx="9" ry="5" transform="rotate(-30 -30 26)" fill="#fff" stroke="#3a2412" strokeWidth="3" />
            </g>
          </svg>}
          <Briska cual="viajera" x={f < 198 ? [760, 560, 900][Math.max(0, sitio)] : clave(f, [198, 212], [900, 640])} y={1600} k={360} espejo brinco={f < 198 ? Math.abs(Math.sin(f / 4)) * 26 : 0} gira={f >= 212 ? -10 : 0} />
          <Pulga x={60} y={1560} k={170} />
        </Camara>
        <Rotulazo txt="¿Y el sello?" y={420} de={4} a={30} tam={170} color={C.crema} giro={-5} />
        {f >= 30 && f < 198 && <>
          <Rotulazo key={'a' + sitio} txt={SITIOS[sitio][0]} y={330} de={30 + sitio * P} a={30 + sitio * P + P} tam={sitio === 2 ? 96 : 112} color={C.crema} giro={-3} ancho={980} />
          <Rotulazo key={'b' + sitio} txt={SITIOS[sitio][1]} y={600} de={30 + sitio * P + 14} a={30 + sitio * P + P} tam={96} color={J.sakura} giro={3} />
        </>}
        {f >= 212 && <Velocidad cx={540} cy={760} hueco={clave(f, [212, 252], [680, 520])} opacidad={.6} />}
        <Rotulazo txt="Cámara lenta" y={300} de={214} a={256} tam={110} color={C.oro} giro={-3} />
        <Golpe de={214} x={600} y={640} r={300} />
        <Cartela txt="En el sombrero. Lo llevaba puesto. Tres años." de={216} a={260} tam={58} />
      </AbsoluteFill> : <Papel color={J.papel}>
        <Camara zoom={vista === 3 ? clave(s, [100, 112, 116, 160], [1.4, 1.4, 1, 1.1]) : 1.08} x={540} y={940} tiembla={GOLPES.some(t => s >= t && s < t + 8) ? (vista === 3 ? 40 : 20) : 0}>
          {vista === 0 && <><Mesa />{n >= 1 && <Sello x={540} y={800} txt="日本" lado={170} de={270 + GOLPES[0]} gira={-14} letra={PINCEL_JA} />}</>}
          {vista === 1 && <Baozi x={540} y={1500} k={1.7} sellada={n >= 2} boca={n >= 2 ? 5 : 0} manos={.4} arroz={false} />}
          {vista === 2 && <><Libreta />{n >= 3 && <Sello x={560} y={940} txt="日本" lado={250} de={270 + GOLPES[2]} gira={10} letra={PINCEL_JA} />}<Pulga x={640} y={1180} k={260} giro={10} /></>}
          {vista === 3 && <>
            <div style={{position: 'absolute', left: 150, top: 480, width: 780, height: 980, background: C.tarjeta, borderRadius: 34, border: `10px solid ${C.jadeOsc}`, boxShadow: '0 30px 60px rgba(60,30,8,.35)', transform: 'rotate(-3deg)'}}>
              <div style={{margin: '50px 60px 0', fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.16em', textTransform: 'uppercase', color: C.jadeOsc}}>Pasaporte de las mil huellas</div>
              <div style={{margin: '14px 60px 0', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 96, lineHeight: 1, color: C.tinta}}>Japón</div>
              <div style={{margin: '40px 60px', height: 520, border: `6px dashed ${C.linea}`, borderRadius: 26}} />
            </div>
            <Sello x={370} y={960} txt="中国" lado={230} de={0} gira={-6} />
            {n >= 4 && <Mancha x={700} y={1100} r={190} color={J.rojo} semilla={21} opacidad={.9} k={clave(s, [112, 117], [.4, 1], Easing.out(Easing.quad))} />}
            <Sello x={700} y={1100} txt="日本" lado={300} de={270 + GOLPES[3]} gira={13} letra={PINCEL_JA} />
          </>}
        </Camara>
        {GOLPES.map((t, i) => <Golpe key={i} de={270 + t} x={i === 3 ? 700 : 540} y={i === 3 ? 1100 : 900} r={i === 3 ? 640 : 380} />)}
        {[['En la mesa.', 0], ['En su barriga.', 1], ['En mi libreta.', 2]].map(([txt, i]) => <Rotulazo key={i} txt={txt} y={1560} de={270 + GOLPES[i] + 3} a={270 + [40, 70, 100][i]} tam={120} color={C.tinta} sombra="rgba(255,244,220,.95)" giro={-3} />)}
        {[0, 1, 2].map(i => <Rotulazo key={'t' + i} txt="toc" y={300} de={270 + GOLPES[i] + 1} a={270 + [40, 70, 100][i]} tam={150} color={J.rojo} sombra={C.tinta} giro={[-8, 6, -5][i]} fuente={SANS} cursiva={false} />)}
        <Rotulazo txt="¡TOC!" y={170} de={270 + GOLPES[3] + 2} a={420} tam={230} color={J.rojo} sombra={C.tinta} giro={-8} fuente={SANS} cursiva={false} />
        <Rotulazo txt="A la cuarta. Un poco torcido." y={1560} de={406} tam={92} color={C.tinta} sombra="rgba(255,244,220,.95)" giro={-2} ancho={900} />
      </Papel>}
      {f >= 256 && f < 274 && <AbsoluteFill style={{background: '#fff', opacity: 1 - Math.abs(f - 265) / 9}} />}
    </AbsoluteFill>
  );
};

// ---------- 6 · El remate ----------
const Remate = () => {
  const f = useCurrentFrame();
  const rueda = f > 236 ? clave(f, [236, 300], [0, 1], Easing.in(Easing.quad)) : 0;   // el maestro, que es redondo, se va rodando escaleras abajo
  return (
    <AbsoluteFill>
      <Camara zoom={clave(f, [0, 60, 150, 160, 330], [1.6, 1.1, 1.1, 1, 1.04])} x={clave(f, [0, 150, 160], [740, 740, 540])} y={clave(f, [0, 60], [1000, 1100])} tiembla={f >= 240 && f < 300 && f % 14 < 3 ? 18 : 0}>
        <Santuario faroles={false} />
        <Rayos cx={760} cy={1150} color="rgba(255,236,170,.2)" giro={f * .5} />
        <Baozi x={300 - rueda * 700} y={1540 + rueda * 420} k={1} gira={-rueda * 540} sellada boca={f > 96 && f < 150 ? 3 + Math.sin(f / 2) * 3 : f > 236 ? 6 : 0} manos={f > 236 ? .8 : 0} />
        <Briska cual="shogun" x={770} y={1600} k={clave(f, [0, 14], [200, 520], Easing.out(Easing.back(2)))} brinco={f > 160 && f < 232 ? Math.abs(Math.sin(f / 7)) * 16 : 0} />
      </Camara>
      <Golpe de={2} x={770} y={1200} r={520} />
      <Rotulazo txt="Guía de Japón" y={170} de={22} a={92} tam={150} color={C.crema} giro={-4} />
      <Bocadillo x={450} y={230} ancho={740} quien="El maestro Baozi" txt="A mí en tres años solo me han sellado la barriga." de={96} a={156} pico="izq" tam={66} />
      <Bocadillo x={640} y={330} ancho={760} quien="Briska" txt="Primera ley: nadie deja comida en el plato." de={164} a={232} pico="der" tam={68} />
      <Cartela txt="Vino para tres meses. Lleva tres años. Sin prisa." de={262} a={328} tam={58} />
    </AbsoluteFill>
  );
};

const CREDITO_MUSICA = <>Música: tambores taiko, grabados por kyles (CC0),<br />y la fiesta del santuario Kitano, grabada por Ignat (CC0)</>;

const LISTA = [Leyenda, Verdad, Maestro, Entrenamiento, Momento, Remate,
  () => <Creditos musica={CREDITO_MUSICA} sello="日本" fuente={PINCEL_JA} titulo="Episodio 2: Japón" con={<>Con Briska, Bripulgosa<br />y el maestro Baozi</>}
    gracias="Sin ellos, Briska seguiría en mitad del cruce." sigue="La caja no pone nada. Todavía. Continuará." />];
export const Corto3 = ({conMusica = true}) => (
  <AbsoluteFill style={{background: C.tinta}}>
    <Series>
      {LISTA.map((E, i) => <Series.Sequence key={i} durationInFrames={ESCENAS3[i]}><E /></Series.Sequence>)}
    </Series>
    {[2, 3, 4, 5, 6].map(i => <Salpicon key={i} en={INICIO[i]} dur={24} color={i === 4 ? J.rojo : C.tinta} semilla={i} />)}
    {conMusica && <Audio src={staticFile('musica3.m4a')} />}
  </AbsoluteFill>
);
