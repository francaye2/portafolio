// Cara: sincronia de labios (a partir de las palabras y sus tiempos), parpadeo, sonrisa y cejas.

const VISEMA = {
  a: 'AA_VI_10_aa', e: 'AA_VI_11_E', i: 'AA_VI_12_I', o: 'AA_VI_13_O', u: 'AA_VI_14_U',
  p: 'AA_VI_01_PP', b: 'AA_VI_01_PP', m: 'AA_VI_01_PP', v: 'AA_VI_01_PP', f: 'AA_VI_02_FF',
  d: 'AA_VI_04_DD', t: 'AA_VI_04_DD', k: 'AA_VI_05_KK', g: 'AA_VI_05_KK', C: 'AA_VI_06_CH',
  s: 'AA_VI_07_SS', n: 'AA_VI_08_nn', l: 'AA_VI_08_nn', r: 'AA_VI_09_RR', y: 'AA_VI_12_I',
};
const MANDIBULA = {a: 0.22, e: 0.12, o: 0.16, i: 0.05, u: 0.07};

// convierte una palabra escrita en sonidos del espanol
export const sonidos = (palabra) =>
  palabra
    .toLowerCase()
    .normalize('NFD')
    .replace(/n\u0303/g, 'n')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')
    .replace(/ch/g, 'C')
    .replace(/qu(?=[ei])/g, 'k')
    .replace(/gu(?=[ei])/g, 'g')
    .replace(/c(?=[ei])/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/ll/g, 'y')
    .replace(/[zx]/g, 's')
    .replace(/j/g, 'k')
    .replace(/w/g, 'u')
    .replace(/h/g, '')
    .split('');

// palabras: [[texto, inicio, fin], ...]  ->  [{s, ini, fin}]
export const lineaDeSonidos = (palabras) =>
  palabras.flatMap(([texto, inicio, fin]) => {
    const s = sonidos(texto);
    const pesos = s.map((c) => ('aeiou'.includes(c) ? 1.5 : 0.8));
    const total = pesos.reduce((a, b) => a + b, 0) || 1;
    let t = inicio;
    return s.map((c, i) => {
      const dura = ((fin - inicio) * pesos[i]) / total;
      const tramo = {s: c, ini: t, fin: t + dura};
      t += dura;
      return tramo;
    });
  });

const sumar = (obj, clave, valor) => {
  obj[clave] = (obj[clave] || 0) + valor;
};
const pulso = (t, centro, ancho) => Math.exp(-(((t - centro) / ancho) ** 2));

export const caraEn = (linea, t, {sonrisa = 0.35, parpadeos = [], cejas = [], mirada = 0} = {}) => {
  const cara = {};
  // promedio en una ventana corta para que la boca pase suave de un sonido a otro
  const muestras = [-0.05, -0.025, 0, 0.025, 0.05];
  const pesos = [0.1, 0.22, 0.36, 0.22, 0.1];
  let hablando = 0;
  muestras.forEach((d, i) => {
    const x = linea.find((l) => t + d >= l.ini && t + d < l.fin);
    if (!x) return;
    hablando += pesos[i];
    sumar(cara, VISEMA[x.s], 0.9 * pesos[i]);
    sumar(cara, 'AK_25_JawOpen', (MANDIBULA[x.s] || 0.02) * pesos[i]);
  });

  const s = sonrisa * (1 - 0.45 * hablando);
  Object.assign(cara, {
    AK_44_MouthSmileLeft: s, AK_45_MouthSmileRight: s,
    HB_07_MouthSmile: s * 0.45, AK_07_CheekSquintLeft: s * 0.35, AK_08_CheekSquintRight: s * 0.35,
  });
  const cierre = Math.min(1, 1.2 * parpadeos.reduce((m, p) => Math.max(m, pulso(t, p, 0.07)), 0));
  cara.AK_09_EyeBlinkLeft = cierre;
  cara.AK_10_EyeBlinkRight = cierre;
  const alza = cejas.reduce((m, p) => Math.max(m, pulso(t, p, 0.25)), 0);
  cara.AK_03_BrowInnerUp = 0.45 * alza;
  cara.AK_04_BrowOuterUpLeft = 0.35 * alza;
  cara.AK_05_BrowOuterUpRight = 0.35 * alza;
  // parpados algo relajados para que la mirada no se vea fija
  cara.AK_19_EyeSquintLeft = 0.28;
  cara.AK_20_EyeSquintRight = 0.28;
  cara.AU_41_LidDroop = 0.12;
  // mirada: positivo hacia la derecha de la pantalla
  if (mirada > 0) {
    cara.AK_15_EyeLookOutLeft = mirada;
    cara.AK_14_EyeLookInRight = mirada;
  } else if (mirada < 0) {
    cara.AK_13_EyeLookInLeft = -mirada;
    cara.AK_16_EyeLookOutRight = -mirada;
  }
  return cara;
};
