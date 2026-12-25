// Gestos. Coordenadas del personaje: +x es su izquierda (derecha de la pantalla), +y arriba, +z hacia la camara.
// Cada gesto se define para el brazo L; para el R se refleja en x.

export const GESTOS = {
  reposo: {brazo: [0.2, -1, 0.02], antebrazo: [0.06, -1, 0.22], dedos: [0, -1, 0.15], palma: [-1, 0, 0], cierre: 0.22},
  cintura: {brazo: [0.24, -1, 0.1], antebrazo: [-0.42, -0.22, 0.9], dedos: [-0.55, 0.05, 0.83], palma: [-0.45, 0.85, -0.2], cierre: 0.18},
  explica: {brazo: [0.2, -1, 0.14], antebrazo: [0.02, 0.22, 0.97], dedos: [0.2, 0.25, 0.95], palma: [-0.25, 0.95, -0.2], cierre: 0.1},
  abre: {brazo: [0.52, -0.82, 0.2], antebrazo: [0.62, 0.05, 0.8], dedos: [0.75, 0.15, 0.65], palma: [-0.1, 0.92, 0.35], cierre: 0.05},
  enfatiza: {brazo: [0.28, -0.92, 0.3], antebrazo: [-0.22, 0.5, 0.84], dedos: [-0.15, 0.85, 0.5], palma: [-0.75, 0.05, 0.65], cierre: 0.25},
  saluda: {brazo: [0.3, -0.92, 0.28], antebrazo: [0.06, 0.92, 0.42], dedos: [0.05, 1, 0.1], palma: [0, 0.05, 1], cierre: 0.03},
  senala: {brazo: [0.72, -0.62, 0.3], antebrazo: [0.86, 0.2, 0.47], dedos: [0.92, 0.22, 0.32], palma: [-0.15, 0.55, 0.82], cierre: 0.06},
};

const reflejar = (g) => Object.fromEntries(Object.entries(g).map(([k, a]) => [k, Array.isArray(a) ? [-a[0], a[1], a[2]] : a]));
const mezclar = (a, b, p) => Object.fromEntries(Object.keys(a).map((k) => [k, Array.isArray(a[k]) ? a[k].map((n, i) => n + (b[k][i] - n) * p) : a[k] + (b[k] - a[k]) * p]));
const suave = (x) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

// linea: [[segundo, gesto], ...]; cada cambio tarda `dura` segundos
export const brazoEn = (linea, t, lado, dura = 0.55) => {
  let g = GESTOS[linea[0][1]];
  for (let i = 1; i < linea.length; i++) {
    const [inicio, nombre] = linea[i];
    if (t < inicio) break;
    g = mezclar(g, GESTOS[nombre], suave((t - inicio) / dura));
  }
  return lado === 'R' ? reflejar(g) : g;
};
