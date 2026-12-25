// Presentacion completa en motion graphics (16:9, 1920x1080).
import React from 'react';
import {AbsoluteFill, Audio, Composition, registerRoot, staticFile} from 'remotion';
import {Personaje} from './Personaje';
import {C, LETRA, rampa, useT} from './ui';
import {EscenasVoz1} from './escenasVoz1';
import {EscenasVoz2} from './escenasVoz2';

const DURACION = 3951; // 131.7 s a 30 fps, igual que el audio

// [segundo, brazo izquierdo, brazo derecho]
const GESTOS_EL = [
  [0, 'cintura', 'reposo'], [1.9, 'cintura', 'saluda'], [3.6, 'cintura', 'cintura'], [5, 'explica', 'explica'], [9, 'cintura', 'senala'],
  [13.5, 'explica', 'abre'], [18.2, 'cintura', 'explica'], [23.5, 'cintura', 'senala'], [25.6, 'abre', 'abre'], [28, 'cintura', 'senala'],
  [34, 'cintura', 'explica'], [39, 'reposo', 'cintura'], [41.4, 'explica', 'explica'], [45, 'cintura', 'arriba'], [48, 'cintura', 'senala'],
  [53, 'abre', 'abre'], [55.6, 'cintura', 'explica'], [58, 'explica', 'arriba'], [60.4, 'cintura', 'senala'], [61.3, 'reposo', 'saluda'],
];
const GESTOS_ELLA = [
  [0, 'cintura', 'cintura'], [64.1, 'abre', 'abre'], [67.7, 'senala', 'cintura'], [71, 'explica', 'explica'], [75, 'senala', 'cintura'],
  [79.9, 'explica', 'cintura'], [82.4, 'arriba', 'cintura'], [84.5, 'senala', 'cintura'], [88.2, 'explica', 'explica'], [90.5, 'senala', 'cintura'],
  [94.5, 'abre', 'abre'], [97.1, 'senala', 'cintura'], [99.6, 'cintura', 'arriba'], [101.9, 'senala', 'cintura'], [107, 'explica', 'explica'],
  [111, 'senala', 'cintura'], [116.4, 'explica', 'explica'], [120.5, 'senala', 'cintura'], [124.2, 'abre', 'abre'], [128.6, 'cintura', 'saluda'],
];

const Fondo = () => {
  const {t} = useT();
  const relevo = rampa(t, 61.6, 63.8);
  return (
    <AbsoluteFill style={{background: C.fondo}}>
      <svg width="1920" height="1080">
        <circle cx={240 + Math.sin(t * 0.3) * 60} cy="140" r="330" fill={C.azul} opacity="0.1" />
        <circle cx={1700 + Math.cos(t * 0.25) * 70} cy="940" r="400" fill={C.violeta} opacity="0.1" />
        {/* plataforma de cada presentador */}
        <circle cx={370 - relevo * 900} cy="720" r={330 + Math.sin(t) * 6} fill={C.azul} opacity="0.2" />
        <circle cx={1560 + (1 - relevo) * 900} cy="720" r={330 + Math.sin(t) * 6} fill={C.turquesa} opacity="0.16" />
        {Array.from({length: 26}, (_, i) => (
          <circle key={i} cx={(i * 397) % 1920} cy={1080 - ((i * 211 + t * (14 + (i % 5) * 7)) % 1140)} r={3 + (i % 4) * 2} fill={[C.turquesa, C.ambar, C.coral, C.violeta][i % 4]} opacity="0.35" />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

const Presentacion = () => {
  const {t} = useT();
  const sale = rampa(t, 62.1, 63.2);
  const entra = rampa(t, 62.8, 64);
  const barrido = rampa(t, 62.2, 64.1);
  return (
    <AbsoluteFill style={{fontFamily: LETRA, color: C.blanco}}>
      <Fondo />
      <EscenasVoz1 />
      <EscenasVoz2 />

      {sale < 1 && (
        <div style={{position: 'absolute', left: 68 - sale * 800 - (1 - rampa(t, 0, 1.2)) * 700, top: 180}}>
          <Personaje tipo="el" t={t} gestos={GESTOS_EL} mirada={rampa(t, 8.9, 9.5) * 0.7 - rampa(t, 39, 39.6) * 0.4} />
        </div>
      )}
      {entra > 0 && (
        <div style={{position: 'absolute', left: 1280 + (1 - entra) * 800, top: 180}}>
          <Personaje tipo="ella" t={t} gestos={GESTOS_ELLA} mirada={-0.7 * rampa(t, 67.7, 68.3) + 0.7 * rampa(t, 128.6, 129.2)} />
        </div>
      )}

      {/* barrido de relevo */}
      {barrido > 0 && barrido < 1 &&
        [C.turquesa, C.violeta, C.fondo].map((color, i) => (
          <div key={color} style={{position: 'absolute', top: -100, height: 1300, width: 260 - i * 50, left: -700 + barrido * 3200 - i * 170, background: color, transform: 'skewX(-18deg)', opacity: i === 2 ? 0.6 : 0.9}} />
        ))}

      {/* avance de la presentacion */}
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 10, width: `${(t / (DURACION / 30)) * 100}%`, background: t < 63.2 ? C.azul : C.turquesa}} />
      <Audio src={staticFile('audio/completa.mp3')} />
    </AbsoluteFill>
  );
};

registerRoot(() => <Composition id="PresentacionMotion" component={Presentacion} durationInFrames={DURACION} fps={30} width={1920} height={1080} />);
