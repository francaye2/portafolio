// Piezas graficas reutilizables. Todos los tiempos en segundos del video completo.
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const C = {fondo: '#0d1b33', panel: '#16294a', blanco: '#f6f8fc', gris: '#a8bbd8', turquesa: '#2ee6c5', ambar: '#ffc247', coral: '#ff6f61', violeta: '#8b7cff', azul: '#4ba3ff'};
export const LETRA = '"Segoe UI", Arial, sans-serif';

export const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {t: f / fps, f, fps};
};

export const rampa = (t, a, b) => interpolate(t, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => x * x * (3 - 2 * x)});

export const useResorte = (en, config = {damping: 14, mass: 0.7}) => {
  const {f, fps} = useT();
  return f < en * fps ? 0 : spring({frame: f - en * fps, fps, config});
};

// elemento que entra en `en` (desde: abajo, izquierda, derecha o escala)
export const Entra = ({en, x, y, w, h, desde = 'abajo', estilo, children}) => {
  const p = useResorte(en);
  const r = 1 - p;
  const mov = {abajo: `translateY(${r * 70}px)`, izquierda: `translateX(${-r * 120}px)`, derecha: `translateX(${r * 120}px)`, escala: `scale(${0.4 + 0.6 * p})`}[desde];
  return <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: Math.min(1, p * 1.3), transform: mov, ...estilo}}>{children}</div>;
};

export const Escena = ({de, a, children}) => {
  const {t} = useT();
  if (t < de || t > a) return null;
  const salida = rampa(t, a - 0.45, a);
  return <div style={{position: 'absolute', inset: 0, opacity: 1 - salida, transform: `translateY(${-salida * 50}px)`}}>{children}</div>;
};

export const Rotulo = ({children, color = C.turquesa}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 18, fontSize: 30, fontWeight: 700, letterSpacing: 5, color, textTransform: 'uppercase'}}>
    <div style={{width: 56, height: 6, borderRadius: 3, background: color}} />
    {children}
  </div>
);

export const Caja = ({color = C.turquesa, children, estilo}) => (
  <div style={{boxSizing: 'border-box', width: '100%', height: '100%', background: C.panel, borderRadius: 30, borderTop: `8px solid ${color}`, boxShadow: '0 22px 50px rgba(0,0,0,0.35)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24, gap: 14, ...estilo}}>
    {children}
  </div>
);

// linea que se dibuja sola
export const Trazo = ({d, en, dura = 0.8, color = C.turquesa, grosor = 7}) => {
  const {t} = useT();
  const p = rampa(t, en, en + dura);
  return p > 0 ? <path d={d} pathLength="1" fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - p} /> : null;
};

export const Lienzo = ({children}) => <svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>{children}</svg>;

const ICONOS = {
  libro: 'M50 28C38 17 22 15 8 19V78C22 74 38 76 50 87C62 76 78 74 92 78V19C78 15 62 17 50 28ZM50 28V87',
  birrete: 'M50 20L94 40L50 60L6 40ZM24 50V70Q50 88 76 70V50M90 42V68',
  lupa: 'M42 12a30 30 0 1 0 .1 0ZM64 64L90 90',
  enlace: 'M22 34a14 14 0 1 0 .1 0ZM78 14a14 14 0 1 0 .1 0ZM70 62a14 14 0 1 0 .1 0ZM34 42L66 30M32 58L60 72',
  idea: 'M50 8a28 28 0 0 0-14 52V72H64V60A28 28 0 0 0 50 8ZM38 82H62M43 92H57',
  meta: 'M16 92V10M16 14H82L68 32L82 50H16',
  video: 'M8 20H92V80H8ZM40 34V66L68 50Z',
  audio: 'M10 40H28L52 18V82L28 60H10ZM66 34Q78 50 66 66M76 22Q98 50 76 78',
  imagen: 'M8 16H92V84H8ZM8 70L34 44L56 66L70 52L92 74M66 30a7 7 0 1 0 .1 0Z',
  pantalla: 'M8 14H92V70H8ZM34 90H66M50 70V90',
  persona: 'M50 10a18 18 0 1 0 .1 0ZM16 92C16 40 84 40 84 92Z',
  pin: 'M50 94C30 66 18 52 18 36a32 32 0 0 1 64 0C82 52 70 66 50 94ZM50 24a12 12 0 1 0 .1 0Z',
  check: 'M14 52L40 78L88 26',
  estrella: 'M50 8L62 38L94 40L69 60L78 92L50 74L22 92L31 60L6 40L38 38Z',
  manos: 'M18 58L40 36Q50 28 60 36L82 58M30 46V84M70 46V84M42 62H58',
};

export const Icono = ({n, tam = 90, color = C.blanco, en, grosor = 6}) => {
  const {t} = useT();
  const p = en === undefined ? 1 : rampa(t, en, en + 1);
  return (
    <svg width={tam} height={tam} viewBox="0 0 100 100" fill="none" stroke={color} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONOS[n]} pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};
