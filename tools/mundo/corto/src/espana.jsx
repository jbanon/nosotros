// El recortable del episodio 25 (España, la vuelta a casa): la calle al caer la tarde, la casa con la puerta abierta, el felpudo,
// el buzón, la gaviota que cobra un pescado, las farolas y los cinco maestros que llegan en el tren de las cinco (una tortuga, un
// pingüino, una llama, un ajolote en un cubo y una caja con ruedas). Dibujo propio. La casa no es de ningún sitio: es casa.
import React from 'react';
import {useCurrentFrame} from 'remotion';

export const E = {noche: '#2b1d33', morado: '#5a3a5e', tarde: '#f2a65a', cielo: '#f9d39b', teja: '#b8402e', casa: '#fff3d6', luz: '#ffd866', tierra: '#c9a27a', acera: '#e0c8a6',
  hoja: '#4f8a4c', tinta: '#2a1d18', rojo: '#b8402e', oro: '#e8b84a', verde: '#3f6b4a', barro: '#7a4f2e', papel: '#fbf3e2', azul: '#3d5a80'};
const TR = {stroke: E.tinta, strokeWidth: 8, strokeLinejoin: 'round', strokeLinecap: 'round'};

/** La calle entera (1080 × 1920): cielo, tejados, la casa, el árbol, el felpudo y el buzón. «noche»: 0 tarde, 1 noche. */
export const Calle = ({noche = 0, casa = true, buzon = true, monticulo = 0}) => {
  const cielo = noche ? [E.noche, E.morado] : [E.tarde, E.cielo];
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs><linearGradient id="es-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cielo[0]} /><stop offset=".8" stopColor={cielo[1]} /></linearGradient></defs>
      <rect x="-800" y="-600" width="2680" height="2200" fill="url(#es-cielo)" />
      {noche ? [[120, 200], [300, 420], [520, 160], [760, 330], [940, 180], [220, 640], [860, 600], [620, 520]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5 + (i % 3) * 2} fill="#fff" opacity=".85" />) : null}
      <circle cx={noche ? 250 : 220} cy={noche ? 380 : 520} r="86" fill={noche ? '#eee6d8' : '#fff0b8'} opacity=".95" />
      {/* tejados del fondo */}
      <path d="M-800 1290h900l70-66 70 66h130v-90l90-74 90 74v90h200l66-60 66 60h1100v300h-2800z" fill={noche ? '#3d2a44' : '#d99a6c'} />
      {/* el árbol */}
      <g transform="translate(150 1500)" {...TR}><path d="M0 0v-150" strokeWidth="26" stroke="#6b4a2e" fill="none" /><circle cx="0" cy="-230" r="110" fill={E.hoja} /><circle cx="-76" cy="-170" r="68" fill={E.hoja} /><circle cx="76" cy="-170" r="68" fill={E.hoja} /></g>
      {casa && <g {...TR}>
        <path d="M420 1500v-470l300-230 300 230v470z" fill={noche ? '#e6d2b0' : E.casa} />
        <path d="M370 1066l350-268 350 268" fill="none" stroke={E.teja} strokeWidth="46" />
        <path d="M880 860v-140h74v196" fill={E.teja} />
        <path d="M500 1130h140v130h-140z" fill={E.luz} /><path d="M570 1130v130M500 1195h140" fill="none" />
        {/* la puerta, abierta, con luz dentro */}
        <path d="M760 1500v-290h160v290z" fill={E.luz} />
        <path d="M920 1210l86 44v270l-86-24z" fill={E.verde} />
      </g>}
      <rect x="-800" y="1500" width="2680" height="700" fill={noche ? '#6b5560' : E.tierra} />
      <rect x="-800" y="1500" width="2680" height="16" fill={E.tinta} opacity=".5" />
      {casa && <path d="M720 1512h250v40h-250z" fill={E.teja} {...TR} />}
      {buzon && <g transform="translate(600 1500)" {...TR}><path d="M0 0v-150" strokeWidth="18" fill="none" /><path d="M-60 -150v-60q0-44 60-44t60 44v60z" fill={E.azul} /><path d="M-30 -196h60" stroke="#fff" strokeWidth="10" fill="none" /></g>}
      {monticulo > 0 && <path d={`M992 1524q38 ${-70 * monticulo} 76 0z`} fill={E.barro} {...TR} strokeWidth="6" />}
    </svg>
  );
};

/** La gaviota de Noruega, de pie (en el buzón). */
export const Gunnar = ({x, y, k = 1, pico = 0}) => (
  <svg width={260 * k} height={260 * k} viewBox="-130 -230 260 260" style={{position: 'absolute', left: x - 130 * k, top: y - 230 * k, overflow: 'visible'}}>
    <g {...TR}>
      <path d="M-14 0v-36M22 0v-36" stroke={E.oro} strokeWidth="9" fill="none" />
      <path d="M-84 -70q10 -70 84 -74q70 0 86 50l34 -6l-38 40q-30 30 -90 28q-60 0 -76 -38z" fill="#fff" />
      <path d="M-84 -70q30 -40 100 -30q40 6 62 34q-30 30 -90 28q-56 -2 -72 -32z" fill="#9aa7b4" />
      <circle cx="-66" cy="-150" r="46" fill="#fff" />
      <path d={`M-108 -150l-58 ${8 - pico}l56 ${18 + pico}z`} fill={E.oro} />
      <circle cx="-82" cy="-160" r="7" fill={E.tinta} stroke="none" />
    </g>
  </svg>
);

/** La tortuga de Olimpia. */
export const Tortuga = ({x, y, k = 1, paso = 0}) => (
  <svg width={300 * k} height={200 * k} viewBox="-150 -170 300 200" style={{position: 'absolute', left: x - 150 * k, top: y - 170 * k, overflow: 'visible'}}>
    <g {...TR}>
      <path d={`M-70 0v${-26 - paso}M-20 0v${-26 + paso}M40 0v${-26 - paso}M86 0v${-26 + paso}`} stroke="#6f8f4a" strokeWidth="26" fill="none" />
      <path d="M-110 -30q0 -110 110 -110t110 110z" fill="#7a5a3a" />
      <path d="M-60 -34q10 -60 60 -62q50 2 60 62M0 -136v40M-56 -112l26 30M56 -112l-26 30" fill="none" strokeWidth="6" opacity=".6" />
      <path d="M100 -50q40 -40 60 -6q10 30 -30 34z" fill="#8fae5c" />
      <circle cx="138" cy="-48" r="6" fill={E.tinta} stroke="none" />
    </g>
  </svg>
);

/** El pingüino de la Antártida, con su anilla, de pie y mirando al frente. */
export const Pinguino = ({x, y, k = 1}) => (
  <svg width={160 * k} height={280 * k} viewBox="-80 -260 160 280" style={{position: 'absolute', left: x - 80 * k, top: y - 260 * k, overflow: 'visible'}}>
    <g {...TR}>
      <path d="M-30 0h-24M30 0h24" stroke={E.oro} strokeWidth="16" fill="none" />
      <path d="M-60 -20q-10 -150 20 -200q40 -50 80 0q30 50 20 200z" fill={E.tinta} />
      <path d="M-34 -24q-6 -120 14 -150q20 -20 40 0q20 30 14 150z" fill="#fff" />
      <path d="M40 -200l44 12l-44 14z" fill={E.oro} />
      <circle cx="24" cy="-204" r="7" fill="#fff" stroke="none" />
      <path d="M-58 -150q-30 60 -14 110" fill="none" />
      <path d="M-46 -8h24" stroke={E.rojo} strokeWidth="12" fill="none" />
    </g>
  </svg>
);

/** La llama de las terrazas, masticando. */
export const Llama = ({x, y, k = 1, paso = 0, boca = 0}) => (
  <svg width={300 * k} height={400 * k} viewBox="-150 -380 300 400" style={{position: 'absolute', left: x - 150 * k, top: y - 380 * k, overflow: 'visible'}}>
    <g {...TR}>
      <path d={`M-70 0v${-110 - paso}M-30 0v${-110 + paso}M40 0v${-110 - paso}M80 0v${-110 + paso}`} stroke="#d9c7a3" strokeWidth="24" fill="none" />
      <path d="M-110 -130q-10 -90 80 -90h70q20 -70 30 -110q30 -30 60 0q10 60 -10 200q-10 60 -90 60h-90q-50 0 -50 -60z" fill="#efe2c4" />
      <path d="M96 -344l-10 -36M130 -344l12 -34" fill="none" strokeWidth="12" />
      <circle cx="120" cy="-312" r="7" fill={E.tinta} stroke="none" />
      <path d={`M132 ${-286 + boca}h20`} fill="none" strokeWidth="6" />
      <path d="M-60 -196h120v60h-120z" fill={E.rojo} /><path d="M-60 -166h120" stroke={E.oro} strokeWidth="8" fill="none" />
    </g>
  </svg>
);

/** El ajolote de los canales: va en un cubo con agua, sonriendo. */
export const Cubo = ({x, y, k = 1}) => {
  const f = useCurrentFrame(), ola = Math.sin(f / 6) * 4;
  return (
    <svg width={220 * k} height={260 * k} viewBox="-110 -240 220 260" style={{position: 'absolute', left: x - 110 * k, top: y - 240 * k, overflow: 'visible'}}>
      <g {...TR}>
        <path d="M-80 -120q80 -90 160 0" fill="none" strokeWidth="7" />
        <g transform={`translate(0 ${ola})`}>
          <path d="M-44 -122q0 -50 44 -50t44 50z" fill="#f4a9b8" />
          <path d="M-46 -150l-26 -14M-42 -162l-20 -24M46 -150l26 -14M42 -162l20 -24" stroke="#d9607c" fill="none" strokeWidth="7" />
          <circle cx="-16" cy="-144" r="6" fill={E.tinta} stroke="none" /><circle cx="16" cy="-144" r="6" fill={E.tinta} stroke="none" />
          <path d="M-14 -130q14 10 28 0" fill="none" strokeWidth="5" />
        </g>
        <path d="M-90 -122h180l-22 122h-136z" fill="#8fb7d6" />
        <path d={`M-86 -104q43 ${-12 + ola} 86 0t86 0`} fill="none" stroke="#fff" strokeWidth="6" opacity=".8" />
      </g>
    </svg>
  );
};

/** La caja de madera con ruedas en la que llega el maestro Shi. */
export const Caja = ({x, y, k = 1, gira = 0}) => (
  <svg width={340 * k} height={340 * k} viewBox="-170 -320 340 340" style={{position: 'absolute', left: x - 170 * k, top: y - 320 * k, overflow: 'visible'}}>
    <g {...TR}>
      <path d="M-140 -40v-250h280v250z" fill="#c79a62" />
      <path d="M-140 -206h280M-140 -124h280M-50 -290v250M50 -290v250" fill="none" strokeWidth="5" opacity=".5" />
      <path d="M-60 -250h120v40h-120z" fill={E.papel} strokeWidth="5" />
      {[-90, 90].map(c => <g key={c} transform={`translate(${c} -20) rotate(${gira})`}><circle r="34" fill={E.tinta} /><path d="M-22 0h44M0 -22v44" stroke="#c79a62" strokeWidth="6" /></g>)}
    </g>
  </svg>
);

/** Una farola de la calle. */
export const Farola = ({x, y = 1500, encendida = 1}) => (
  <svg width="200" height="700" viewBox="-100 -680 200 700" style={{position: 'absolute', left: x - 100, top: y - 680, overflow: 'visible'}}>
    {encendida ? <circle cx="0" cy="-600" r="120" fill={E.luz} opacity=".28" /> : null}
    <g {...TR}><path d="M0 0v-560" strokeWidth="16" fill="none" /><path d="M-40 -560h80l-16 -80h-48z" fill={encendida ? E.luz : '#d8d0c0'} /><path d="M-46 -640h92" strokeWidth="12" fill="none" /></g>
  </svg>
);

/** Una huella de perra: la almohadilla y cuatro dedos, un poco torcida. */
export const Huella = ({x, y, k = 1, color = E.barro, gira = -8, opacidad = 1}) => (
  <svg width={300 * k} height={300 * k} viewBox="-150 -150 300 300" style={{position: 'absolute', left: x - 150 * k, top: y - 150 * k, overflow: 'visible', opacity: opacidad}}>
    <g transform={`rotate(${gira})`} fill={color}>
      <path d="M0 -6c50 0 86 40 82 82c-4 34 -36 40 -82 40s-78 -6 -82 -40c-4 -42 32 -82 82 -82z" />
      <ellipse cx="-92" cy="-34" rx="30" ry="40" transform="rotate(-24 -92 -34)" /><ellipse cx="-36" cy="-88" rx="30" ry="42" transform="rotate(-8 -36 -88)" />
      <ellipse cx="36" cy="-88" rx="30" ry="42" transform="rotate(8 36 -88)" /><ellipse cx="92" cy="-34" rx="30" ry="40" transform="rotate(24 92 -34)" />
    </g>
  </svg>
);

/** La tortilla en su plato; «falta»: con la cuña que alguien ha cobrado. */
export const Tortilla = ({x, y, k = 1, falta = true}) => (
  <svg width={420 * k} height={220 * k} viewBox="-210 -150 420 220" style={{position: 'absolute', left: x - 210 * k, top: y - 150 * k, overflow: 'visible'}}>
    <g {...TR}>
      <ellipse cx="0" cy="20" rx="200" ry="44" fill="#fff" />
      <path d="M-150 0q0 -70 150 -70t150 70q0 30 -150 30t-150 -30z" fill={E.oro} />
      <ellipse cx="0" cy="-22" rx="150" ry="48" fill="#f3d27a" />
      {falta && <path d="M0 -22l96 -40q40 20 52 40z" fill="#fff" strokeWidth="6" />}
    </g>
  </svg>
);

/** Una morcilla, la más hermosa que ha habido en el mundo. */
export const Morcilla = ({x, y, k = 1}) => (
  <svg width={300 * k} height={160 * k} viewBox="-150 -80 300 160" style={{position: 'absolute', left: x - 150 * k, top: y - 80 * k, overflow: 'visible'}}>
    <g {...TR}><path d="M-120 20q-20 -60 40 -70q80 -10 120 30q30 40 -20 60q-80 20 -140 -20z" fill="#3a2320" /><path d="M-130 30l-24 14M96 34l30 6" fill="none" strokeWidth="6" /><path d="M-70 -24q50 -16 96 6" fill="none" stroke="#fff" strokeWidth="6" opacity=".35" /></g>
  </svg>
);
