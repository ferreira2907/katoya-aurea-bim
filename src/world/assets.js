// Assets reais (CC0, Poly Haven) quando existirem em /assets/ph/.
// Sem eles o site funciona com as texturas procedurais.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
const SIMPLIFY = {};

const BASE = '/assets/ph/';
function allStrings(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (o && typeof o === 'object') for (const v of Object.values(o)) allStrings(v, out);
  return out;
}

export async function loadAssets(renderer, quality = 'high') {
  const maps = quality === 'high' || quality === 'ultra'; // médio (GPU integrada): só a cor
  let man;
  try { const r = await fetch(BASE + 'manifest.json'); if (!r.ok) return null; man = await r.json(); } catch { return null; }
  const files = allStrings(man).filter((s) => /\.(jpg|jpeg|png|webp|hdr|gltf|glb)$/i.test(s));
  const url = (s) => (s.startsWith('http') || s.startsWith('/') ? s : BASE + s.replace(/^\.?\/?(public\/)?(assets\/ph\/)?/, ''));
  const find = (id, re) => { const f = files.find((s) => s.includes(id) && re.test(s)); return f ? url(f) : null; };
  const A = { textures: {}, models: {}, env: null };
  const tl = new THREE.TextureLoader();
  const tex = (u, srgb) => new Promise((res) => { if (!u) return res(null); tl.load(u, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maps ? 8 : 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)); });
  const jobs = [];
  for (const id of ['wood_floor', 'marble_01', 'white_plaster_02', 'granite_tile']) {
    jobs.push(Promise.all([tex(find(id, /diff.*\.(jpg|png|webp)$/i), true), maps ? tex(find(id, /nor_gl.*\.(jpg|png|webp)$/i)) : null, null]).then(([map, normalMap, roughnessMap]) => { if (map) A.textures[id] = { map, normalMap, roughnessMap }; }));
  }
  const gl = new GLTFLoader();
  for (const id of ['mid_century_lounge_chair', 'modern_coffee_table_01', ...(maps ? ['dining_chair_02'] : []), 'bar_chair_round_01', 'potted_plant_04']) {
    const u = find(id, /\.(gltf|glb)$/i); if (!u) continue;
    jobs.push(gl.loadAsync(u).then((g) => {
      if (SIMPLIFY[id]) { const t0 = performance.now(); g.scene.traverse((m) => { if (m.isMesh) { const geo = mergeVertices(m.geometry); const n = Math.floor(geo.attributes.position.count * SIMPLIFY[id]); m.geometry = new SimplifyModifier().modify(geo, n); } }); console.log('simplify', id, Math.round(performance.now() - t0) + 'ms'); }
      A.models[id] = g.scene; }).catch(() => {}));
  }
  await Promise.all(jobs);
  return A;
}

/** aplica as texturas fotográficas nos materiais (mantendo a escala em metros do modelo) */
export function applyTextures(M, A) {
  if (!A) return;
  const map = { concrete: ['white_plaster_02', 3.0], concreteDark: ['white_plaster_02', 3.0], wood: ['wood_floor', 1.6], woodDark: ['wood_floor', 1.6], marble: ['marble_01', 1.8], travertine: ['marble_01', 2.6], paving: ['granite_tile', 2.0] };
  for (const [k, [id, meters]] of Object.entries(map)) {
    const t = A.textures[id]; const m = M[k]; if (!t || !m) continue;
    for (const [slot, src] of Object.entries(t)) {
      if (!src) continue; const c = src.clone(); c.repeat.set(1 / meters, 1 / meters); c.needsUpdate = true; m[slot] = c;
    }
    const ns = k === 'travertine' ? 0.18 : k.startsWith('concrete') ? 0.5 : 0.8;
    if (t.normalMap) m.normalScale = new THREE.Vector2(ns, ns);
    if (t.roughnessMap) m.roughness = 1;
    if (k === 'travertine') { m.color.set('#e9d8bf'); m.roughness = 1; }
    if (k === 'woodDark') m.color.set('#8a6a52');
    if (k === 'concrete') m.color.set('#cfcac3');
    if (k === 'concreteDark') m.color.set('#9a958f');
    m.needsUpdate = true;
  }
}

/** coloca N cópias de um modelo encaixadas no piso: 1 InstancedMesh por parte (poucas chamadas de desenho) */
export function placeMany(group, src, list) {
  if (!src || !list.length) return;
  src.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(src); const s = new THREE.Vector3(); box.getSize(s); const c = new THREE.Vector3(); box.getCenter(c);
  const parts = []; src.traverse((m) => { if (m.isMesh) parts.push(m); });
  const M4 = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (const part of parts) {
    const im = new THREE.InstancedMesh(part.geometry, part.material, list.length);
    list.forEach((o, i) => {
      const k = o.h ? o.h / s.y : o.w / Math.max(s.x, s.z);
      T.makeTranslation(-c.x, -box.min.y, -c.z);
      M4.compose(new THREE.Vector3(o.x, o.y || 0, o.z), Q.setFromAxisAngle(Y, o.rot || 0), new THREE.Vector3(k, k, k)).multiply(T).multiply(part.matrixWorld);
      im.setMatrixAt(i, M4);
    });
    im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
    group.add(im);
  }
}
