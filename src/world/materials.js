import * as THREE from 'three';
import { patchMaterial } from './builder.js';

/** paleta de materiais reais do empreendimento (todos com revelação BIM) */
export function buildMaterials(tex, env) {
  const rep = (t, r = 1) => { const c = t.clone(); c.repeat.set(r, r); c.needsUpdate = true; return c; };
  const std = (o, p = {}) => patchMaterial(new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.9, ...o }), p);
  const POCHE = '#b8442f';
  const M = {
    concrete: std({ map: rep(tex.concrete, 1 / 4.8), roughness: 0.86, metalness: 0 }, { poche: POCHE }),
    concreteDark: std({ map: rep(tex.concrete, 1 / 4.8), color: '#8d8a86', roughness: 0.9 }, { poche: POCHE }),
    plaster: std({ color: '#ece6dc', roughness: 0.95 }, { techMix: 0.4, poche: '#d8cdb8' }),
    wood: std({ map: rep(tex.wood, 1 / 2.4), roughness: 0.55 }, { techMix: 0.7 }),
    woodDark: std({ map: rep(tex.wood, 1 / 2.4), color: '#7a5a44', roughness: 0.5 }, { techMix: 0.7 }),
    travertine: std({ map: rep(tex.travertine, 1 / 2.4), roughness: 0.7 }, { techMix: 0.6 }),
    marble: std({ map: rep(tex.marble, 1 / 3), roughness: 0.18, envMapIntensity: 1.2 }, { techMix: 0.5 }),
    bronze: std({ color: '#5b4632', roughness: 0.32, metalness: 0.85 }, { techMix: 0.5 }),
    blackMetal: std({ color: '#1c1b1a', roughness: 0.4, metalness: 0.7 }, { techMix: 0.5 }),
    glass: std({ color: '#1f2a31', roughness: 0.03, metalness: 0.92, transparent: true, opacity: 0.5, envMapIntensity: 2.1, depthWrite: false }, { techMix: 0.0, highlight: false }),
    glassRail: std({ color: '#9fb4b8', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.18, depthWrite: false }, { techMix: 0, highlight: false }),
    foliage: std({ color: '#4d5f37', roughness: 0.92, vertexColors: true }, { techMix: 0.5 }),
    soil: std({ map: rep(tex.soil, 1 / 9), roughness: 1, envMapIntensity: 0.3 }, { poche: '#7a5638', techMix: 0.2 }),
    paving: std({ map: rep(tex.paving, 1 / 4), roughness: 0.8 }, { techMix: 0.5 }),
    asphalt: std({ color: '#3d3c3b', roughness: 0.9 }, { techMix: 0.4 }),
    linen: std({ map: rep(tex.linen, 1 / 0.8), roughness: 1, envMapIntensity: 0.5 }, { techMix: 0.4 }),
    leather: std({ color: '#6b4a33', roughness: 0.55 }, { techMix: 0.4 }),
    rug: std({ color: '#b9ab95', roughness: 1, envMapIntensity: 0.3 }, { techMix: 0.4 }),
    paint: std({ vertexColors: true, roughness: 0.35, metalness: 0.4 }, { techMix: 0.6 }),
    mepBlue: std({ color: '#2f6fd6', emissive: '#0d2a66', roughness: 0.4 }, { techMix: 0 }),
    mepYellow: std({ color: '#e2b23a', emissive: '#5a3a00', roughness: 0.4 }, { techMix: 0 }),
    mepCyan: std({ color: '#7fb9c4', roughness: 0.35, metalness: 0.5 }, { techMix: 0 }),
    stripe: std({ color: '#d9d2c2', roughness: 0.7 }, { techMix: 0 }),
    lightWarm: patchMaterial(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.78, 0.5).multiplyScalar(2.2), toneMapped: true }), { techMix: 0, highlight: false }),
    lightSoft: patchMaterial(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.74, 0.46).multiplyScalar(0.8) }), { techMix: 0, highlight: false }),
    art: std({ vertexColors: true, roughness: 0.9 }, { techMix: 0.6 }),
  };
  return M;
}
