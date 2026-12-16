// Interiores que o visitante percorre: lobby (térreo), elevador panorâmico e
// o apartamento do 18º — a mesma planta do modelo BIM, agora mobiliada.
import * as THREE from 'three';
import { place } from './assets.js';
import { GeoBuilder } from './builder.js';
import { PLATE, LOBBY_H, ELEVATOR, CORE, ENTRY_DOOR, BALCONY, VISIT_FLOOR, floorBase, FLOOR_H, SLAB_T } from '../data/layout.js';

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,214,160,1)'); r.addColorStop(0.25, 'rgba(255,180,110,0.45)'); r.addColorStop(1, 'rgba(255,160,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let GLOW;
function glow(x, y, z, s, o = 0.8) {
  GLOW ||= glowTexture();
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.set(x, y, z); m.scale.set(s, s, s); m.renderOrder = 8; return m;
}

function finalize(group, B, M, shadowSet = new Set()) {
  for (const [k, b] of Object.entries(B)) {
    const m = b.mesh(M[k], { shadow: shadowSet.has(k), receive: !k.startsWith('light') });
    if (!m) continue; m.name = group.name + '-' + k;
    if (k.startsWith('glass')) m.renderOrder = 2;
    group.add(m);
  }
}

/* ───────── lobby ───────── */
export function buildLobby(M) {
  const g = new THREE.Group(); g.name = 'lobby';
  const B = {}; const get = (k) => (B[k] ||= new GeoBuilder());
  const H = LOBBY_H - SLAB_T - 0.6;
  get('marble').box(0, 0.025, -0.5, 22.8, 0.05, 17.8);
  // forro de ripas de madeira
  for (let x = -11.2; x <= 11.2; x += 0.32) get('wood').box(x, H - 0.05, -0.5, 0.08, 0.14, 17.6, undefined, { uvs: 2 });
  get('woodDark').box(0, H + 0.05, -0.5, 22.8, 0.04, 17.8);
  // revestimentos: núcleo em madeira, parede norte em travertino, leste em travertino com pórtico do elevador
  get('wood').box(0, H / 2, CORE.z1 + 0.04, 4.2, H, 0.06);
  get('travertine').box(0, H / 2, PLATE.z0 + 0.35, 22.6, H, 0.1);
  get('travertine').box(PLATE.x1 - 0.06, H / 2, -6.4, 0.1, H, 6);
  get('travertine').box(PLATE.x1 - 0.06, H / 2, 3, 0.1, H, 4);
  get('travertine').box(PLATE.x1 - 0.06, H - 1.6, -1.25, 0.1, 3.2, 3.2);
  get('bronze').box(PLATE.x1 - 0.12, 1.4, ELEVATOR.doorZ - 0.68, 0.12, 2.8, 0.1);
  get('bronze').box(PLATE.x1 - 0.12, 1.4, ELEVATOR.doorZ + 0.68, 0.12, 2.8, 0.1);
  get('bronze').box(PLATE.x1 - 0.12, 2.85, ELEVATOR.doorZ, 0.12, 0.1, 1.46);
  // recepção em travertino e estar
  get('travertine').box(-5.2, 0.55, -2.2, 4.4, 1.1, 1.0);
  get('bronze').box(-5.2, 1.12, -2.2, 4.5, 0.04, 1.1);
  get('linen').box(-6.5, 0.22, 4.2, 3.2, 0.44, 1.0); get('linen').box(-6.5, 0.6, 3.75, 3.2, 0.5, 0.25);
  get('linen').box(-6.5, 0.22, 7.2, 3.2, 0.44, 1.0); get('linen').box(-6.5, 0.6, 7.65, 3.2, 0.5, 0.25);
  get('travertine').cyl(-6.5, 0.05, 5.7, 0.9, 0.32, 24);
  get('rug').box(-6.5, 0.055, 5.7, 5, 0.01, 5.2);
  // jardim interno com árvore
  get('travertine').box(-9, 0.3, -6.6, 4.2, 0.6, 3.6);
  let rnd = 3; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 14; i++) get('foliage').blob(-9 + (R() - 0.5) * 3.6, 0.75, -6.6 + (R() - 0.5) * 3, 0.5, 0.35, 0.5, undefined, { color: [0.25 + R() * 0.1, 0.36 + R() * 0.1, 0.18] });
  get('woodDark').cyl(-9, 0.6, -6.6, 0.14, 3.4, 8, undefined, { r2: 0.08 });
  get('foliage').blob(-9, 4.2, -6.6, 1.9, 1.3, 1.6, undefined, { color: [0.3, 0.4, 0.2] });
  // escultura de luz (lustre linear) e sancas
  for (let i = 0; i < 7; i++) get('lightWarm').box(1 + (i % 2) * 0.6, 3.6 + i * 0.28, 2 - i * 0.35, 5 - i * 0.4, 0.03, 0.03);
  get('lightWarm').box(0, H - 0.2, PLATE.z0 + 0.5, 22, 0.04, 0.06);
  get('lightWarm').box(PLATE.x1 - 0.25, H - 0.2, -0.5, 0.06, 0.04, 17);
  // obra de arte sobre o núcleo (blocos de cor)
  [[-1.2, 3.6, [0.62, 0.36, 0.22]], [0.3, 3.2, [0.85, 0.78, 0.66]], [1.1, 4.2, [0.18, 0.17, 0.16]]].forEach(([x, y, c]) => get('art').box(x, y, CORE.z1 + 0.1, 1.4, 1.8, 0.04, undefined, { color: c }));
  finalize(g, B, M, new Set(['travertine', 'linen']));
  // portas de vidro de correr da entrada
  const doorGeo = new THREE.BoxGeometry(1.95, 3, 0.05);
  const doors = [-1, 1].map((s) => { const d = new THREE.Mesh(doorGeo, M.glass); d.position.set(-0.25 + s * 0.975, 1.5, PLATE.z1 - 0.1); d.renderOrder = 3; d.userData.s = s; g.add(d); return d; });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 0.14), M.bronze); frame.position.set(-0.25, 3.04, PLATE.z1 - 0.1); g.add(frame);
  g.add(glow(1.6, 4.6, 1.2, 4.5, 0.5));
  return { group: g, doors };
}

/* ───────── cabine do elevador (sobe com a câmera) ───────── */
export function buildElevator(M) {
  const g = new THREE.Group(); g.name = 'cab';
  const B = {}; const get = (k) => (B[k] ||= new GeoBuilder());
  const cx = (ELEVATOR.x0 + ELEVATOR.x1) / 2, cz = (ELEVATOR.z0 + ELEVATOR.z1) / 2;
  const w = ELEVATOR.x1 - ELEVATOR.x0 - 0.2, d = ELEVATOR.z1 - ELEVATOR.z0 - 0.2, h = 2.75;
  get('marble').box(cx, 0.03, cz, w, 0.06, d);
  get('woodDark').box(cx, h, cz, w, 0.06, d);
  get('lightWarm').box(cx, h - 0.04, cz, w - 0.5, 0.02, 0.08);
  get('wood').box(cx, h / 2, ELEVATOR.z0 + 0.12, w, h, 0.05); // parede norte em madeira
  get('bronze').box(cx + 0.2, 0.95, ELEVATOR.z0 + 0.18, w - 0.6, 0.04, 0.05); // corrimão
  get('glassRail').box(ELEVATOR.x1 - 0.12, h / 2, cz, 0.03, h, d); // vidro panorâmico leste
  get('glassRail').box(cx, h / 2, ELEVATOR.z1 - 0.12, w, h, 0.03); // vidro sul
  get('bronze').box(ELEVATOR.x0 + 0.1, h / 2, cz - 0.68, 0.1, h, 0.26);
  get('bronze').box(ELEVATOR.x0 + 0.1, h / 2, cz + 0.68, 0.1, h, 0.26);
  get('bronze').box(ELEVATOR.x0 + 0.1, h - 0.1, cz, 0.1, 0.2, 1.6);
  finalize(g, B, M);
  const doorGeo = new THREE.BoxGeometry(0.05, h - 0.2, ELEVATOR.doorW / 2);
  const doors = [-1, 1].map((s) => { const m = new THREE.Mesh(doorGeo, M.bronze); m.position.set(ELEVATOR.x0 + 0.1, (h - 0.2) / 2, cz + s * ELEVATOR.doorW / 4); m.userData.s = s; g.add(m); return m; });
  return { group: g, doors, cz };
}

/* ───────── apartamento do 18º ───────── */
export function buildApartment(M, A = null) {
  const has = (id) => !!(A && A.models && A.models[id]);
  const g = new THREE.Group(); g.name = 'apt';
  const base = floorBase(VISIT_FLOOR); g.position.y = base;
  const B = {}; const get = (k) => (B[k] ||= new GeoBuilder());
  const CH = FLOOR_H - SLAB_T - 0.25; // forro
  // pisos: madeira no social, mármore no hall, travertino na varanda
  get('wood').box(-0.25, 0.02, 4.75, 22.8, 0.04, 7.4, undefined, { uvs: 1.2 });
  get('wood').box(-4.75, 0.02, -1, 13.5, 0.04, 4, undefined, { uvs: 1.2 });
  get('marble').box(9.75, 0.025, -1.25, 3.4, 0.05, 4.4);
  get('travertine').box((BALCONY.x0 + BALCONY.x1) / 2, 0.03, (BALCONY.z0 + BALCONY.z1) / 2, BALCONY.x1 - BALCONY.x0, 0.06, BALCONY.z1 - BALCONY.z0);
  // forro com sancas de luz indireta
  get('plaster').box(-0.25, CH + 0.03, 4.75, 22.6, 0.06, 7.2);
  get('plaster').box(4.5, CH + 0.03, -1.25, 15, 0.06, 4.4);
  get('lightWarm').box(-0.25, CH - 0.02, 1.25, 22, 0.03, 0.08);
  get('lightWarm').box(PLATE.x1 - 0.3, CH - 0.02, 4.7, 0.08, 0.03, 7);
  get('lightWarm').box(9.75, CH - 0.02, -3.2, 3, 0.03, 0.06);
  // hall: travertino, aparador, porta pivotante
  get('travertine').box(8.12, CH / 2, -1.25, 0.06, CH, 4.4);
  get('woodDark').box(8.45, 0.8, -1.25, 0.5, 0.06, 2.2); get('woodDark').box(8.45, 0.4, -2.2, 0.4, 0.8, 0.06); get('woodDark').box(8.45, 0.4, -0.3, 0.4, 0.8, 0.06);
  get('bronze').cyl(8.45, 0.83, -1.6, 0.12, 0.45, 12, undefined, { r2: 0.05 });
  get('art').box(8.2, 1.9, -1.25, 0.04, 1.2, 1.6, undefined, { color: [0.7, 0.55, 0.38] });
  // living: painel de madeira com estante, tapete, sofá, poltronas, mesa de centro
  get('wood').box(4.55, CH / 2, 1.1, 7.0, CH, 0.06);
  for (let i = 0; i < 4; i++) get('woodDark').box(4.5, 0.6 + i * 0.55, 1.28, 2.6, 0.04, 0.32);
  get('woodDark').box(4.5, 0.25, 1.3, 6.4, 0.5, 0.4);
  get('rug').box(6.2, 0.045, 5.3, 6.2, 0.01, 4.4);
  // sofá em L (linho), costas para o norte, de frente para a vista
  if (!has('sofa_03')) { get('linen').box(6.0, 0.22, 3.55, 4.2, 0.44, 1.0); get('linen').box(6.0, 0.62, 3.13, 4.2, 0.48, 0.24);
  get('linen').box(3.95, 0.22, 4.55, 1.0, 0.44, 2.6); get('linen').box(3.53, 0.62, 4.5, 0.24, 0.48, 2.6);
  for (const x of [4.9, 5.9, 6.9]) get('linen').box(x, 0.56, 3.4, 0.7, 0.3, 0.2, undefined); }
  if (!has('modern_coffee_table_01')) get('travertine').cyl(6.4, 0.05, 5.4, 0.85, 0.3, 28);
  get('travertine').cyl(7.5, 0.05, 5.9, 0.5, 0.24, 24);
  get('bronze').cyl(6.2, 0.35, 5.2, 0.12, 0.18, 12);
  if (!has('mid_century_lounge_chair')) for (const [x, rot] of [[5.4, 0.25], [7.6, -0.25]]) {
    get('leather').box(x, 0.24, 7.3, 0.95, 0.3, 0.9, undefined, { rotY: rot });
    get('leather').box(x + Math.sin(rot) * 0.38, 0.55, 7.3 + 0.38, 0.95, 0.5, 0.16, undefined, { rotY: rot });
  }
  get('blackMetal').cyl(9.6, 0.04, 3.4, 0.02, 1.7, 6); get('lightWarm').cyl(9.6, 1.7, 3.4, 0.22, 0.3, 16, undefined, { r2: 0.12 });
  // jantar: mesa de madeira maciça, 8 cadeiras, pendentes
  get('wood').box(-1.75, 0.74, 4.6, 3.2, 0.06, 1.15);
  get('woodDark').box(-3.0, 0.36, 4.6, 0.12, 0.72, 0.9); get('woodDark').box(-0.5, 0.36, 4.6, 0.12, 0.72, 0.9);
  if (!has('dining_chair_02')) for (const x of [-2.9, -2.1, -1.4, -0.6]) for (const s of [-1, 1]) {
    get('leather').box(x, 0.46, 4.6 + s * 0.85, 0.48, 0.06, 0.46);
    get('woodDark').box(x, 0.75, 4.6 + s * 1.08, 0.48, 0.55, 0.05);
    get('woodDark').box(x, 0.22, 4.6 + s * 0.85, 0.42, 0.44, 0.4);
  }
  for (const x of [-2.7, -1.75, -0.8]) { get('blackMetal').box(x, 2.45, 4.6, 0.01, CH - 2.2, 0.01); get('bronze').cyl(x, 1.95, 4.6, 0.2, 0.32, 16, undefined, { r2: 0.07 }); get('lightWarm').cyl(x, 1.94, 4.6, 0.18, 0.02, 16); }
  // cozinha: ilha de mármore em cascata, banquetas, marcenaria
  get('marble').box(-8.0, 0.92, 4.9, 3.8, 0.06, 1.25);
  get('marble').box(-9.87, 0.46, 4.9, 0.06, 0.92, 1.25); get('marble').box(-6.13, 0.46, 4.9, 0.06, 0.92, 1.25);
  get('woodDark').box(-8.0, 0.45, 4.75, 3.6, 0.9, 0.9);
  if (!has('bar_chair_round_01')) for (const x of [-9.0, -8.0, -7.0]) { get('leather').cyl(x, 0.68, 5.95, 0.2, 0.06, 14); get('blackMetal').cyl(x, 0.02, 5.95, 0.03, 0.68, 6); }
  get('woodDark').box(-9.05, CH / 2, 1.35, 4.9, CH, 0.6); // armários altos
  get('marble').box(-9.05, 0.92, 1.95, 4.9, 0.05, 0.62);
  get('wood').box(-9.05, 0.45, 1.95, 4.9, 0.88, 0.6);
  get('marble').box(-9.05, 1.5, 1.7, 4.9, 1.1, 0.03);
  get('lightWarm').box(-9.05, 2.05, 1.95, 4.6, 0.02, 0.05);
  get('blackMetal').box(-8.0, 2.4, 4.9, 3.0, 0.05, 0.4); // coifa linear
  get('lightWarm').box(-8.0, 2.37, 4.9, 2.8, 0.01, 0.1);
  // varanda gourmet: bancada com churrasqueira, mesa externa, espreguiçadeiras
  get('travertine').box(-9.6, 0.46, 9.3, 3.4, 0.92, 0.8); get('blackMetal').box(-10.4, 1.3, 9.0, 1.0, 0.8, 0.5);
  get('wood').box(-4.5, 0.74, 10.0, 2.4, 0.06, 1.0);
  for (const x of [-5.2, -3.8]) for (const s of [-1, 1]) get('leather').box(x, 0.46, 10.0 + s * 0.75, 0.45, 0.06, 0.45);
  for (const x of [0.5, 2.6]) { get('woodDark').box(x, 0.2, 10.2, 0.8, 0.12, 1.9); get('linen').box(x, 0.32, 10.25, 0.72, 0.12, 1.8); get('linen').box(x, 0.48, 9.45, 0.72, 0.3, 0.3, undefined, { rotX: -0.6 }); }
  finalize(g, B, M, new Set());
  // porta pivotante do hall (madeira) e portas de correr da varanda
  const doorW = ENTRY_DOOR.x1 - ENTRY_DOOR.x0;
  const pivot = new THREE.Group(); pivot.position.set(ENTRY_DOOR.x0 + 0.2, 0, ENTRY_DOOR.z);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.1, 2.9, 0.08), M.wood); leaf.position.set((doorW - 0.1) / 2 - 0.2, 1.45, 0);
  pivot.add(leaf); g.add(pivot);
  const slideGeo = new THREE.BoxGeometry(1.5, CH, 0.04);
  const slides = [0, 1].map((i) => { const m = new THREE.Mesh(slideGeo, M.glass); m.position.set(-3.45 + i * 1.5, CH / 2, PLATE.z1 - 0.18 - i * 0.06); m.userData.x0 = m.position.x; m.renderOrder = 3; g.add(m); return m; });
  for (const x of [-2.7, -1.75, -0.8]) g.add(glow(x, 1.85, 4.6, 1.3, 0.55));
  g.add(glow(9.6, 1.85, 3.4, 1.2, 0.5));
  if (A && A.models) {
    const m = A.models;
    place(g, m.sofa_03, { x: 6.0, z: 3.5, w: 4.0, rot: 0 });
    place(g, m.modern_coffee_table_01, { x: 6.3, z: 5.4, w: 1.6 });
    place(g, m.mid_century_lounge_chair, { x: 5.2, z: 7.3, w: 0.9, rot: Math.PI - 0.3 });
    place(g, m.mid_century_lounge_chair, { x: 7.6, z: 7.3, w: 0.9, rot: Math.PI + 0.3 });
    for (const x of [-2.9, -2.1, -1.4, -0.6]) for (const s of [-1, 1]) place(g, m.dining_chair_02, { x, z: 4.6 + s * 0.95, h: 0.95, rot: s > 0 ? Math.PI : 0 });
    for (const x of [-9.0, -8.0, -7.0]) place(g, m.bar_chair_round_01, { x, z: 5.95, h: 1.0, rot: Math.PI });
    place(g, m.potted_plant_02, { x: 10.6, z: 6.8, h: 1.6 });
    place(g, m.potted_plant_04, { x: 2.6, z: 2.0, h: 1.3 });
    place(g, m.potted_plant_02, { x: -10.8, z: 10.8, h: 1.4 });
    place(g, m.potted_plant_04, { x: 8.8, z: -3.0, h: 1.1 });
  }
  return { group: g, pivot, slides };
}
