// Lienzo 3D transparente con la iluminacion comun a los dos presentadores.
import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';

export const ANCHO = 1920;
export const ALTO = 1080;

export const Escenario3D = ({children}) => (
  <ThreeCanvas
    width={ANCHO}
    height={ALTO}
    camera={{fov: 22, position: [0, 143, 262], near: 1, far: 1000}}
    onCreated={({camera, gl}) => {
      camera.lookAt(0, 143, 0);
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.05;
    }}
    style={{position: 'absolute', inset: 0}}
  >
    <hemisphereLight args={['#dfe9ff', '#4a3a34', 1.25]} />
    <directionalLight position={[-90, 210, 160]} intensity={2.1} color="#fff0e0" />
    <directionalLight position={[130, 160, 90]} intensity={0.75} color="#cfe0ff" />
    <directionalLight position={[60, 220, -140]} intensity={1.3} color="#a9dcff" />
    {children}
  </ThreeCanvas>
);
