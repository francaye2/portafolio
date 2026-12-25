// Avatares ilustrados (estilo motion graphics): boca, parpadeo, cabeza y brazos animados.
import React from 'react';
import {lineaDeSonidos} from '../avatar/cara';
import {VOZ1, VOZ2} from '../datos/palabras';

export const INICIO_VOZ1 = 2;
export const INICIO_VOZ2 = 64.12;

const mover = (palabras, d) => palabras.map(([p, a, b]) => [p, a + d, b + d]);
const LINEAS = {
  el: lineaDeSonidos(mover(VOZ1, INICIO_VOZ1)),
  ella: lineaDeSonidos(mover(VOZ2, INICIO_VOZ2)),
};

// [apertura, ancho]
const FORMA = {a: [1, 1], e: [0.65, 1.12], i: [0.38, 1.18], o: [0.85, 0.68], u: [0.5, 0.56], m: [0, 0.95], b: [0, 0.95], p: [0, 0.95], f: [0.15, 1], v: [0.12, 1]};

const bocaEn = (linea, t) => {
  let abre = 0, ancho = 0, habla = 0;
  [[-0.05, 0.2], [-0.02, 0.25], [0.01, 0.3], [0.04, 0.25]].forEach(([d, p]) => {
    const x = linea.find((l) => t + d >= l.ini && t + d < l.fin);
    const [a, w] = x ? FORMA[x.s] || [0.32, 1] : [0, 1];
    abre += a * p;
    ancho += w * p;
    habla += x ? p : 0;
  });
  return {abre, ancho, habla};
};

// angulos en grados: [brazo, antebrazo]; 0 = hacia abajo, positivo = hacia afuera, 180 = arriba
const GESTOS = {
  reposo: [10, 4], cintura: [16, -62], explica: [16, 58], abre: [13, 68], senala: [22, 112], saluda: [34, 170], arriba: [22, 150],
};
const suave = (x) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};
const brazoEn = (linea, t, lado) => {
  let [a, b] = GESTOS[linea[0][lado]];
  for (let i = 1; i < linea.length; i++) {
    if (t < linea[i][0]) break;
    const [na, nb] = GESTOS[linea[i][lado]];
    const p = suave((t - linea[i][0]) / 0.6);
    a += (na - a) * p;
    b += (nb - b) * p;
  }
  return [a, b];
};

const ESTILOS = {
  el: {piel: '#d99a73', sombra: '#bd7c58', pelo: '#2b1b17', ropa: '#2f5fd0', ropa2: '#24489e', interior: '#f4f6fb', labio: '#9c4a41'},
  ella: {piel: '#e7ad86', sombra: '#cd8d68', pelo: '#3d2118', ropa: '#12a594', ropa2: '#0c7d70', interior: '#fdf3e7', labio: '#c2545c'},
};

const Brazo = ({x, signo, angulos, e}) => {
  const [a, b] = angulos.map((g) => (g * Math.PI) / 180);
  const codo = [x + signo * Math.sin(a) * 150, 455 + Math.cos(a) * 150];
  const mano = [codo[0] + signo * Math.sin(b) * 135, codo[1] + Math.cos(b) * 135];
  const giro = (-signo * angulos[1]) + 180;
  return (
    <g strokeLinecap="round" fill="none">
      <path d={`M${x} 455L${codo}`} stroke={e.ropa} strokeWidth="82" />
      <path d={`M${codo}L${mano}`} stroke={e.ropa} strokeWidth="64" />
      <path d={`M${codo}L${mano}`} stroke={e.ropa2} strokeWidth="6" opacity="0.6" />
      <g transform={`translate(${mano}) rotate(${giro})`}>
        <path d="M0 -6V-30" stroke={e.interior} strokeWidth="52" />
        <ellipse cx="0" cy="-58" rx="27" ry="32" fill={e.piel} />
        <path d="M-17 -74L-21 -106M-5 -80L-6 -118M8 -80L10 -115M19 -72L25 -100" stroke={e.piel} strokeWidth="13" />
        <path d={`M${-20 * signo} -54L${-44 * signo} -82`} stroke={e.piel} strokeWidth="15" />
      </g>
    </g>
  );
};

export const Personaje = ({tipo, t, gestos, mirada = 0}) => {
  const e = ESTILOS[tipo];
  const ella = tipo === 'ella';
  const {abre, ancho, habla} = bocaEn(LINEAS[tipo], t);
  const ciclo = (t + (ella ? 1.3 : 0)) % 3.7;
  const ojo = ciclo < 0.16 ? Math.abs(ciclo - 0.08) / 0.08 : 1;
  const cabeza = Math.sin(t * 1.7) * 1.8 + Math.sin(t * 4.3) * 0.9 * habla + mirada * 3;
  const sube = Math.sin(t * 2.1) * 3;
  const w = 36 * ancho;
  const h = 34 * abre;
  const boca = `M${300 - w} 318Q300 ${322 - h * 0.15} ${300 + w} 318Q${300 + w * 0.55} ${326 + h * 1.25} 300 ${327 + h * 1.25}Q${300 - w * 0.55} ${326 + h * 1.25} ${300 - w} 318Z`;

  return (
    <svg width="600" height="900" viewBox="0 0 600 900" style={{overflow: 'visible'}}>
      <ellipse cx="300" cy="880" rx="250" ry="34" fill="#000" opacity="0.25" />
      <g transform={`translate(0 ${sube})`}>
        {/* pelo posterior */}
        <g transform={`rotate(${cabeza} 300 390)`}>
          {ella && <path d="M172 260C150 120 250 80 320 92C420 90 452 180 436 300C430 380 462 430 448 470C400 500 370 440 372 390L228 390C226 450 190 500 146 470C150 420 182 370 172 260Z" fill={e.pelo} />}
        </g>
        {/* torso */}
        <path d={ella ? 'M172 505C190 440 240 415 300 415C360 415 410 440 428 505L415 640C405 700 420 760 440 900H160C180 760 195 700 185 640Z' : 'M150 505C165 440 230 410 300 410C370 410 435 440 450 505L422 900H178Z'} fill={e.ropa} />
        <path d="M262 360V425Q300 458 338 425V360Z" fill={e.sombra} />
        {ella ? (
          <path d="M254 418L300 512L346 418Q300 462 254 418Z" fill={e.piel} />
        ) : (
          <path d="M255 416L300 560L345 416Q300 470 255 416Z" fill={e.interior} />
        )}
        <path d={ella ? 'M254 416L300 512L268 520L232 436ZM346 416L300 512L332 520L368 436Z' : 'M255 412L300 560L244 500L222 432ZM345 412L300 560L356 500L378 432Z'} fill={e.ropa2} />
        {!ella && <g fill={e.interior}><circle cx="300" cy="610" r="7" /><circle cx="300" cy="660" r="7" /></g>}
        {ella && <path d="M300 520V860" stroke={e.ropa2} strokeWidth="5" />}

        {/* cabeza */}
        <g transform={`rotate(${cabeza} 300 390)`}>
          <circle cx="188" cy="262" r="24" fill={e.sombra} />
          <circle cx="412" cy="262" r="24" fill={e.sombra} />
          {ella && <g fill="#ffd166"><circle cx="186" cy="292" r="8" /><circle cx="414" cy="292" r="8" /></g>}
          <path d="M190 230C190 140 240 115 300 115C360 115 410 140 410 230C412 310 370 388 300 390C230 388 188 310 190 230Z" fill={e.piel} />
          {ella ? (
            <path d="M184 250C172 140 232 96 306 98C384 98 432 148 418 258C404 214 396 190 376 172C330 210 262 222 214 208C200 220 188 234 184 250Z" fill={e.pelo} />
          ) : (
            <path d="M186 232C164 150 204 96 270 94C290 66 372 74 388 112C430 130 428 182 412 240C404 206 394 180 378 168C338 186 262 180 232 160C220 180 196 190 186 232Z" fill={e.pelo} />
          )}
          {/* cejas */}
          <g stroke={e.pelo} strokeWidth={ella ? 8 : 11} fill="none" strokeLinecap="round" transform={`translate(0 ${-habla * 4})`}>
            <path d="M225 222Q248 210 272 220M328 220Q352 210 375 222" />
          </g>
          {[250, 350].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="256" rx="21" ry={Math.max(1.5, 17 * ojo)} fill="#fff" />
              <ellipse cx={x + mirada * 7} cy="257" rx="11" ry={Math.max(1.2, 13 * ojo)} fill="#2a1710" />
              {ojo > 0.6 && <circle cx={x + mirada * 7 + 4} cy="251" r="4" fill="#fff" />}
              <path d={`M${x - 23} ${255 - 17 * ojo}Q${x} ${247 - 25 * ojo} ${x + 23} ${255 - 17 * ojo}`} stroke={e.pelo} strokeWidth={ella ? 6 : 3.5} fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M300 262Q293 292 288 298Q300 308 314 298" stroke={e.sombra} strokeWidth="6" fill="none" strokeLinecap="round" />
          <g fill="#ef6f6c" opacity="0.28"><ellipse cx="226" cy="300" rx="20" ry="11" /><ellipse cx="374" cy="300" rx="20" ry="11" /></g>
          {abre > 0.07 ? (
            <g>
              <clipPath id={`boca-${tipo}`}><path d={boca} /></clipPath>
              <path d={boca} fill="#4a161b" />
              <g clipPath={`url(#boca-${tipo})`}>
                <rect x={300 - w} y="308" width={w * 2} height="21" fill="#fff" />
                <ellipse cx="300" cy={331 + h * 1.2} rx={w * 0.65} ry={h * 0.55} fill="#e0676b" />
              </g>
              <path d={boca} fill="none" stroke={e.labio} strokeWidth="6" strokeLinejoin="round" />
            </g>
          ) : (
            <path d={`M${300 - w - 6} 316Q300 ${344 - habla * 14} ${300 + w + 6} 316`} stroke={e.labio} strokeWidth="9" fill="none" strokeLinecap="round" />
          )}
        </g>

        <Brazo x={ella ? 190 : 176} signo={-1} angulos={brazoEn(gestos, t, 1)} e={e} />
        <Brazo x={ella ? 410 : 424} signo={1} angulos={brazoEn(gestos, t, 2)} e={e} />
      </g>
    </svg>
  );
};
