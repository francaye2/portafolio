// Avatar 3D (Microsoft Rocketbox, licencia MIT): carga, materiales, pose y gestos.
import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import {clone as clonar} from 'three/examples/jsm/utils/SkeletonUtils.js';

const cargarTextura = async (ruta, color) => {
  const t = await new THREE.TextureLoader().loadAsync(staticFile(ruta));
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Vestuario: cambia los colores de la ropa sin tocar la piel. Editar aqui para probar otros.
export const VESTUARIO = {
  m: {tela: [34, 56, 92], detalle: [196, 205, 218]},
  f: {tela: [24, 112, 118]},
};

const recolorear = (textura, carpeta) => {
  const img = textura.image;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  const ropa = VESTUARIO[carpeta];
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gr = p[i + 1], b = p[i + 2];
    const x = ((i / 4) % c.width) / c.width, y = Math.floor(i / 4 / c.width) / c.height;
    let color = null, luz = 1;
    if (carpeta === 'm') {
      // polo: torso al centro y mangas a los lados
      const enPolo = (x > 0.31 && x < 0.69 && y < 0.87) || (y > 0.43 && y < 0.63 && (x < 0.31 || x > 0.69));
      const sat = Math.max(r, gr, b) - Math.min(r, gr, b);
      const luma = (r + gr + b) / 3;
      if (enPolo && sat < 40 && luma > 120) { color = ropa.tela; luz = luma / 200; }
      else if (enPolo && sat < 45 && luma > 15) { color = ropa.detalle; luz = 0.55 + luma / 220; }
    } else if (r > gr * 1.3 && b > gr * 1.02 && r > 40) {
      color = ropa.tela; luz = r / 190;
    }
    if (color) for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, color[k] * luz);
  }
  g.putImageData(d, 0, 0);
  const nueva = new THREE.CanvasTexture(c);
  nueva.colorSpace = THREE.SRGBColorSpace;
  nueva.anisotropy = 8;
  return nueva;
};

const cargar = async (carpeta) => {
  const [fbx, bc, bn, hc, hn, op] = await Promise.all([
    new FBXLoader().loadAsync(staticFile(`${carpeta}/avatar.fbx`)),
    cargarTextura(`${carpeta}/body_color.jpg`, true),
    cargarTextura(`${carpeta}/body_normal.jpg`),
    cargarTextura(`${carpeta}/head_color.jpg`, true),
    cargarTextura(`${carpeta}/head_normal.jpg`),
    cargarTextura(`${carpeta}/opacity.png`, true),
  ]);
  const ropa = recolorear(bc, carpeta);
  fbx.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const materiales = [].concat(o.material).map((m) => {
      const esCabeza = /_head$/.test(m.name);
      const esPelo = /opacity/.test(m.name);
      const nuevo = esPelo
        ? new THREE.MeshStandardMaterial({map: op, transparent: true, alphaTest: 0.08, depthWrite: true, side: THREE.DoubleSide, roughness: 0.75})
        : new THREE.MeshStandardMaterial({map: esCabeza ? hc : ropa, normalMap: esCabeza ? hn : bn, roughness: esCabeza ? 0.62 : 0.82, metalness: 0});
      nuevo.name = m.name;
      return nuevo;
    });
    o.material = materiales.length > 1 ? materiales : materiales[0];
  });
  return fbx;
};

// ---------- utilidades de pose (todo en coordenadas del personaje) ----------
const v = (a) => new THREE.Vector3(...a);
const posMundo = (o) => o.getWorldPosition(new THREE.Vector3());

const aplicarGiroMundo = (hueso, giro) => {
  const padre = hueso.parent.getWorldQuaternion(new THREE.Quaternion());
  const actual = hueso.getWorldQuaternion(new THREE.Quaternion());
  hueso.quaternion.copy(padre.invert().multiply(giro.clone().multiply(actual)));
  hueso.updateMatrixWorld(true);
};

// apunta el hueso para que su hijo quede en la direccion pedida
const apuntar = (hueso, hijo, direccion) => {
  const d = posMundo(hijo).sub(posMundo(hueso)).normalize();
  aplicarGiroMundo(hueso, new THREE.Quaternion().setFromUnitVectors(d, v(direccion).normalize()));
};

const base = (dedos, palma) => {
  const x = dedos.clone().normalize();
  const z = palma.clone().sub(x.clone().multiplyScalar(palma.dot(x))).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};

// orienta la mano: hacia donde van los dedos y hacia donde mira la palma
const orientarMano = (h, dedos, palma, lado) => {
  const mano = h(`${lado}_Hand`);
  const actualDedos = posMundo(h(`${lado}_Finger2`)).sub(posMundo(mano)).normalize();
  const ancho = posMundo(h(`${lado}_Finger1`)).sub(posMundo(h(`${lado}_Finger4`))).normalize();
  const actualPalma = new THREE.Vector3().crossVectors(ancho, actualDedos).normalize();
  if (lado === 'L') actualPalma.negate();
  const actual = base(actualDedos, actualPalma);
  const meta = base(v(dedos), v(palma));
  const giro = meta.multiply(actual.invert());
  // parte del giro de muneca la toma el antebrazo para que no se retuerza la manga
  const antebrazo = h(`${lado}_Forearm`);
  const eje = posMundo(mano).sub(posMundo(antebrazo)).normalize();
  const proy = eje.clone().multiplyScalar(eje.dot(new THREE.Vector3(giro.x, giro.y, giro.z)));
  const torsion = new THREE.Quaternion(proy.x, proy.y, proy.z, giro.w).normalize();
  const parcial = new THREE.Quaternion().slerp(torsion, 0.6);
  aplicarGiroMundo(antebrazo, parcial);
  aplicarGiroMundo(mano, giro.multiply(parcial.invert()));
};

const girarLocal = (hueso, ejeMundo, angulo) => aplicarGiroMundo(hueso, new THREE.Quaternion().setFromAxisAngle(ejeMundo, angulo));
const EJE_X = new THREE.Vector3(1, 0, 0);
const EJE_Y = new THREE.Vector3(0, 1, 0);
const EJE_Z = new THREE.Vector3(0, 0, 1);

const posar = (modelo, reposo, pose) => {
  const h = (n) => modelo.getObjectByName(`Bip01_${n}`);
  for (const [nombre, q] of reposo) modelo.getObjectByName(nombre).quaternion.copy(q);
  modelo.updateMatrixWorld(true);

  const {cabeza, torso, brazoL, brazoR, t} = pose;
  girarLocal(h('Spine1'), EJE_Y, torso.giro);
  girarLocal(h('Spine2'), EJE_X, Math.sin(t * 1.7) * 0.008);
  girarLocal(h('Spine'), EJE_Z, torso.lado);
  for (const [hueso, f] of [[h('Neck'), 0.4], [h('Head'), 0.6]]) {
    girarLocal(hueso, EJE_Y, cabeza.giro * f);
    girarLocal(hueso, EJE_X, cabeza.inclina * f);
    girarLocal(hueso, EJE_Z, cabeza.ladea * f);
  }
  for (const [lado, b] of [['L', brazoL], ['R', brazoR]]) {
    apuntar(h(`${lado}_UpperArm`), h(`${lado}_Forearm`), b.brazo);
    apuntar(h(`${lado}_Forearm`), h(`${lado}_Hand`), b.antebrazo);
    orientarMano(h, b.dedos, b.palma, lado);
    // dedos ligeramente flexionados
    const ancho = posMundo(h(`${lado}_Finger1`)).sub(posMundo(h(`${lado}_Finger4`))).normalize();
    for (let d = 1; d <= 4; d++) {
      for (const [suf, k] of [['', 0.5], ['1', 1], ['2', 0.8]]) {
        const f = h(`${lado}_Finger${d}${suf}`);
        if (f) girarLocal(f, ancho, (lado === 'L' ? 1 : -1) * b.cierre * k * (1 + d * 0.12));
      }
    }
  }
};

export const Avatar = ({carpeta, pose, cara, ...grupo}) => {
  const [datos, setDatos] = useState(null);
  const [espera] = useState(() => delayRender(`avatar ${carpeta}`, {timeoutInMilliseconds: 120000}));

  useEffect(() => {
    cargar(carpeta).then((original) => {
      const modelo = clonar(original);
      modelo.updateMatrixWorld(true);
      const reposo = [];
      modelo.traverse((o) => o.isBone && reposo.push([o.name, o.quaternion.clone()]));
      setDatos({modelo, reposo});
    });
  }, [carpeta]);

  useEffect(() => {
    if (datos) continueRender(espera);
  }, [datos, espera]);

  if (!datos) return null;

  posar(datos.modelo, datos.reposo, pose);
  datos.modelo.traverse((o) => {
    if (!o.isMesh || !o.morphTargetDictionary) return;
    o.morphTargetInfluences.fill(0);
    for (const [nombre, valor] of Object.entries(cara)) {
      const i = o.morphTargetDictionary[`blendShape1.${nombre}`];
      if (i !== undefined) o.morphTargetInfluences[i] = valor;
    }
  });

  return (
    <group {...grupo}>
      <primitive object={datos.modelo} />
    </group>
  );
};
