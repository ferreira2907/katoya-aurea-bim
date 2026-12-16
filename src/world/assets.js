// Assets reais (CC0, Poly Haven) quando existirem em /assets/ph/.
// Sem eles o site funciona com as texturas procedurais.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASE = '/assets/ph/';
function allStrings(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (o && typeof o === 'object') for (const v of Object.values(o)) allStrings(v, out);
  return out;
}

export async function loadAssets(renderer) {
  let man;
  try { const r = await fetch(BASE + 'manifest.json'); if (!r.ok) return null; man = await r.json(); } catch { return null; }
  const files = allStrings(man).filter((s) => /\.(jpg|jpeg|png|webp|hdr|gltf|glb)$/i.test(s));
  const url = (s) => (s.startsWith('http') || s.startsWith('/') ? s : BASE + s.replace(/^\.?\/?(public\/)?(assets\/ph\/)?/, ''));
  const find = (id, re) => { const f = files.find((s) => s.includes(id) && re.test(s)); return f ? url(f) : null; };
  const A = { textures: {}, models: {}, env: null };
  const tl = new THREE.TextureLoader();
  const tex = (u, srgb) => new Promise((res) => { if (!u) return res(null); tl.load(u, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)); });
  const jobs = [];
  // céu real → luz ambiente e reflexos
  const hdr = find('venice_sunset', /\.hdr$/i) || find('', /\.hdr$/i);
  if (hdr) jobs.push(new HDRLoader().loadAsync(hdr).then((t) => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); A.env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  }).catch(() => {}));
  const hdrIn = find('photostudio', /\.hdr$/i);
  if (hdrIn) jobs.push(new HDRLoader().loadAsync(hdrIn).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); A.envInterior = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); }).catch(() => {}));
  for (const id of ['precast_concrete_wall', 'wood_floor', 'marble_01', 'sandstone_cracks', 'white_plaster_02', 'asphalt_02', 'granite_tile']) {
    jobs.push(Promise.all([tex(find(id, /diff.*\.(jpg|png|webp)$/i), true), tex(find(id, /nor_gl.*\.(jpg|png|webp)$/i)), tex(find(id, /(rough|arm).*\.(jpg|png|webp)$/i))]).then(([map, normalMap, roughnessMap]) => { if (map) A.textures[id] = { map, normalMap, roughnessMap }; }));
  }
  const gl = new GLTFLoader();
  for (const id of ['sofa_03', 'mid_century_lounge_chair', 'modern_coffee_table_01', 'dining_chair_02', 'bar_chair_round_01', 'potted_plant_02', 'potted_plant_04', 'modern_ceiling_lamp_01']) {
    const u = find(id, /\.(gltf|glb)$/i); if (!u) continue;
    jobs.push(gl.loadAsync(u).then((g) => { A.models[id] = g.scene; }).catch(() => {}));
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

/** coloca um modelo encaixado numa caixa-alvo (largura x profundidade), no piso */
export function place(group, src, { x, y = 0, z, w, rot = 0, h }) {
  if (!src) return null;
  const o = src.clone(true);
  const box = new THREE.Box3().setFromObject(o); const s = new THREE.Vector3(); box.getSize(s);
  const k = h ? h / s.y : w / Math.max(s.x, s.z);
  o.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(o); const c = new THREE.Vector3(); b2.getCenter(c);
  const piv = new THREE.Group(); o.position.set(-c.x, -b2.min.y, -c.z); piv.add(o);
  piv.position.set(x, y, z); piv.rotation.y = rot;
  piv.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; } });
  group.add(piv); return piv;
}
