// Bairro detalhado em volta do Áurea: prédios vizinhos, árvores de rua e mobiliário urbano
// gerados na Higgsfield (Hyper3D Rodin Gen-2.5 Fast, PBR) e reduzidos para a web.
// Cada modelo vira um InstancedMesh: uma chamada de desenho por tipo, qualquer que seja a quantidade.
// Os blocos simples de buildCity() continuam ao fundo; os mais próximos dão lugar aos prédios novos.
import * as THREE from 'three';

export const ROADS = [-156, -96, 96, 156]; // eixos das ruas de city(), largura 12 m, meio-fio a 6,2 m
export const STREET = { half: 6.2, treeOffset: 8.2, furnitureOffset: 7.6, reach: 92 };

/** Posições na calçada externa das ruas mais próximas (±96), sem cruzamentos. */
export function streetSlots({ spacing, offset, phase = 0, reach = STREET.reach }) {
  const slots = [];
  for (const road of [-96, 96]) {
    const side = Math.sign(road) * offset; // calçada voltada para as quadras vizinhas
    for (let a = -reach + phase; a <= reach; a += spacing) {
      if (ROADS.some((r) => Math.abs(a - r) < 12)) continue;
      const yaw = road > 0 ? -Math.PI / 2 : Math.PI / 2; // de frente para a rua
      slots.push({ x: road + side, z: a, yaw, axis: 'x' }, { x: a, z: road + side, yaw: road > 0 ? Math.PI : 0, axis: 'z' });
    }
  }
  return slots;
}

function prepare(gltf) {
  gltf.scene.updateMatrixWorld(true);
  let mesh = null;
  gltf.scene.traverse((o) => { if (!mesh && o.isMesh) mesh = o; });
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  geo.computeBoundingBox();
  const b = geo.boundingBox, size = b.getSize(new THREE.Vector3());
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  const foot = Math.max(size.x, size.z);
  geo.scale(1 / foot, 1 / foot, 1 / foot); // pegada unitária, base em y = 0
  const mat = mesh.material;
  for (const k of ['map', 'normalMap', 'metallicRoughnessMap', 'roughnessMap', 'metalnessMap']) if (mat[k]) mat[k].anisotropy = 4;
  return { geo, mat, height: size.y / foot };
}

function instanced({ geo, mat }, items, shadow = false) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  items.forEach((it, i) => {
    q.setFromAxisAngle(up, it.yaw); p.set(it.x, it.y || 0, it.z); s.setScalar(it.scale);
    im.setMatrixAt(i, m4.compose(p, q, s)); im.setColorAt(i, c.setScalar(it.tint ?? 1));
  });
  im.count = items.length; im.castShadow = shadow; im.receiveShadow = false; im.computeBoundingSphere();
  return im;
}

export async function addNeighborhood(loader, cityGroups, { mobile = false } = {}) {
  const base = '/assets/context/';
  const [building, tree, furniture] = (await Promise.all(['building-lite.glb', 'tree-lite.glb', 'furniture-lite.glb'].map((f) => loader.loadAsync(base + f)))).map(prepare);
  const rand = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(9182);
  const maxBuildings = mobile ? 14 : 36;
  const made = [];
  for (const group of cityGroups) {
    const boxes = group.children.find((o) => o.isInstancedMesh && o.geometry.type === 'BoxGeometry');
    const items = [];
    if (boxes) {
      const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), cands = [];
      for (let i = 0; i < boxes.count; i++) { boxes.getMatrixAt(i, m4); m4.decompose(p, q, s); const d = Math.hypot(p.x, p.z); if (d < 340) cands.push({ i, x: p.x, z: p.z, w: s.x, d: s.z, dist: d }); }
      cands.sort((a, b) => a.dist - b.dist);
      for (const c of cands.slice(0, maxBuildings)) {
        boxes.setMatrixAt(c.i, m4.makeScale(0, 0, 0)); // o bloco simples sai, o prédio detalhado entra
        const yaw = Math.round(Math.atan2(-c.x, -c.z) / (Math.PI / 2)) * (Math.PI / 2);
        items.push({ x: c.x, z: c.z, yaw, scale: THREE.MathUtils.clamp(Math.min(c.w, c.d), 15, 23) * (0.95 + rand() * 0.1), tint: 0.88 + rand() * 0.14 });
      }
      boxes.instanceMatrix.needsUpdate = true; boxes.computeBoundingSphere();
    }
    const trees = streetSlots({ spacing: mobile ? 36 : 22, offset: STREET.treeOffset, phase: 4 })
      .map((t) => ({ ...t, yaw: rand() * Math.PI * 2, scale: 5.6 + rand() * 1.6, tint: 0.85 + rand() * 0.2 }));
    const sets = streetSlots({ spacing: mobile ? 72 : 44, offset: STREET.furnitureOffset, phase: 15 })
      .map((t) => ({ ...t, scale: 2.5 }));
    // Tudo fica fora do alcance das sombras do sol (±65 m em volta da torre): sem custo de sombra.
    const parts = [instanced(building, items), instanced(tree, trees), instanced(furniture, sets)];
    parts.forEach((o, k) => { o.name = ['Vizinhos detalhados', 'Árvores de rua', 'Mobiliário urbano'][k]; group.add(o); });
    made.push({ buildings: items.length, trees: trees.length, furniture: sets.length });
  }
  return made;
}
