// O edifício ÁUREA inteiro como modelo BIM procedural: desenho (planta), volumetria
// fantasma, escavação e garagem, estrutura pavimento a pavimento, disciplinas
// (hidráulica, elétrica, climatização) e acabamentos. Tudo lido de data/layout.js.
import * as THREE from 'three';
import { GeoBuilder, LineBuilder, CH, patchMaterial } from './builder.js';
import { labelTexture } from './textures.js';
import {
  PLATE, FLOORS, FLOOR_H, LOBBY_H, SLAB_T, BEAM_H, floorBase, ROOF_Y, CORE, ELEVATOR,
  COLUMNS, AXES_X, AXES_Z, WALLS, BALCONY, VISIT_FLOOR, BASEMENT, ENTRY_DOOR,
} from '../data/layout.js';

const W = (chan, start, end, mode = 0, base) => ({ chan, start, end, mode, base });
const lerp = (a, b, t) => a + (b - a) * t;

export const BUILD_WINDOW = (k) => { const s = 0.02 + k * 0.042; return [s, s + 0.12]; };
export const FINISH_WINDOW = (k) => { const s = k * 0.038; return [s, s + 0.2]; };

export function balconyFor(k) {
  if (k === VISIT_FLOOR) return { x0: BALCONY.x0, x1: BALCONY.x1, z0: BALCONY.z0, z1: BALCONY.z1 };
  const sh = Math.round((0.5 + 0.5 * Math.sin(k * 0.78 + 0.6)) * 5.5 * 2) / 2;
  const dz = k % 3 === 0 ? 2.4 : 3;
  return { x0: BALCONY.x0 + sh, x1: BALCONY.x1 + sh, z0: BALCONY.z0, z1: BALCONY.z0 + dz };
}

export function buildBuilding(M, quality) {
  const group = new THREE.Group();
  const B = {}; // um GeoBuilder por material
  const get = (k) => (B[k] ||= new GeoBuilder());
  const L = {
    struct: new LineBuilder([0.92, 0.82, 0.62]),
    arch: new LineBuilder([0.95, 0.93, 0.9]),
    plan: new LineBuilder([0.93, 0.86, 0.72]),
    ghost: new LineBuilder([0.85, 0.85, 0.85]),
    hidr: new LineBuilder([0.3, 0.6, 1.0]),
    elet: new LineBuilder([1.0, 0.8, 0.25]),
    clim: new LineBuilder([0.45, 0.92, 0.85]),
  };
  const labels = [];

  /* ── 1. terreno, solo e escavação ─────────────────────────── */
  const P = BASEMENT.pit; const PE = 0.6; // contenção
  const OUT = { x0: -24, x1: 24, z0: -20, z1: 20 };
  const soil = get('soil'), dirt = get('dirt');
  const ring = [
    [OUT.x0, OUT.z0, OUT.x1, P.z0 - PE], [OUT.x0, P.z1 + PE, OUT.x1, OUT.z1],
    [OUT.x0, P.z0 - PE, P.x0 - PE, P.z1 + PE], [P.x1 + PE, P.z0 - PE, OUT.x1, P.z1 + PE],
  ];
  const PIT_D = 7.6;
  for (const [x0, z0, x1, z1] of ring) {
    soil.box((x0 + x1) / 2, -PIT_D / 2 - 0.15, (z0 + z1) / 2, x1 - x0, PIT_D - 0.3, z1 - z0);
    dirt.box((x0 + x1) / 2, -0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0);
  }
  soil.box(0, -16, 0, 48, 16, 40); // bloco inferior (−24 a −8)
  soil.box(0, -7.8, 0, 48, 0.4, 40);
  // aterro dentro da cava (some com a escavação: canal EXCAV invertido)
  const pitW = P.x1 - P.x0 + 2 * PE, pitD = P.z1 - P.z0 + 2 * PE;
  soil.box(0, -PIT_D / 2 - 0.15, 0, pitW, PIT_D - 0.3, pitD, W(CH.EXCAV, 1, 0, 3, -PIT_D));
  dirt.box(0, -0.15, 0, pitW, 0.3, pitD, W(CH.EXCAV, 1, 0.92, 1));

  /* ── 2. contenção, estacas, blocos, subsolos ─────────────── */
  const conc = get('concrete'), concD = get('concreteDark');
  const G = (a, b, mode = 0, base) => W(CH.GARAGE, a, b, mode, base);
  // parede diafragma em painéis de 4 m
  const panels = [];
  for (let x = P.x0; x < P.x1; x += 4) { panels.push([x + 2, P.z0 - PE / 2, 4, PE]); panels.push([x + 2, P.z1 + PE / 2, 4, PE]); }
  for (let z = P.z0; z < P.z1; z += 4) { panels.push([P.x0 - PE / 2, z + 2, PE, 4]); panels.push([P.x1 + PE / 2, z + 2, PE, 4]); }
  panels.forEach(([x, z, sx, sz], i) => {
    const t = 0.0 + (i / panels.length) * 0.1;
    concD.box(x, -4.75, z, sx - 0.04, 9.5, sz, G(t, t + 0.06, 0, 0), { lines: L.struct });
  });
  // pilares da garagem = pilares da torre + malha periférica
  const gcols = [...COLUMNS];
  for (const z of [-12.5, -3.2, 1, 12.5]) gcols.push([-16.5, z], [16.5, z]);
  for (const x of [-11.5, -4.5, 2, 11.5]) gcols.push([x, -12.5], [x, 12.5]);
  const RAFT = -7.2;
  gcols.forEach(([x, z], i) => {
    const tower = COLUMNS.some(([a, b]) => a === x && b === z);
    const piles = tower ? [[-0.7, -0.5], [0.7, -0.5], [0, 0.7]] : [[0, 0]];
    piles.forEach(([dx, dz], j) => {
      const t = 0.08 + ((i * 3 + j) / (gcols.length * 3)) * 0.14;
      concD.cyl(x + dx, -22, z + dz, 0.4, 22 + RAFT - 1.2, 10, G(t, t + 0.05, 0, RAFT - 1.2), { uvs: 2 });
    });
    const t2 = 0.32 + (i / gcols.length) * 0.08;
    conc.box(x, RAFT - 0.6, z, tower ? 2.6 : 1.6, 1.2, tower ? 2.4 : 1.6, G(t2, t2 + 0.04, 1), { lines: L.struct });
  });
  // radier + lajes dos subsolos + laje do térreo (com aberturas das rampas)
  conc.box(0, RAFT + 0.2, 0, P.x1 - P.x0, 0.4, P.z1 - P.z0, G(0.38, 0.48, 2), { lines: L.struct });
  const G1 = -3.4;
  const slabG1 = [[P.x0, P.z0, 16.2, P.z1], [16.2, 2.2, P.x1, P.z1]];
  slabG1.forEach(([x0, z0, x1, z1]) => conc.box((x0 + x1) / 2, G1 - 0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, G(0.52, 0.6, 2), { lines: L.struct }));
  const slab0 = [[-16.2, P.z0, P.x1, P.z1], [P.x0, P.z0, -16.2, -0.2]];
  slab0.forEach(([x0, z0, x1, z1]) => conc.box((x0 + x1) / 2, -0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, G(0.64, 0.72, 2), { lines: L.struct }));
  gcols.forEach(([x, z], i) => {
    const t = 0.45 + (i / gcols.length) * 0.06;
    conc.box(x, (RAFT + 0.4 + G1 - 0.3) / 2, z, 0.6, G1 - 0.3 - RAFT - 0.4, 0.6, G(t, t + 0.05, 0), { lines: L.struct });
    const t1 = 0.58 + (i / gcols.length) * 0.06;
    conc.box(x, (G1 - 0.3) / 2, z, 0.6, -(G1) - 0.3, 0.6, G(t1, t1 + 0.04, 0), { lines: L.struct });
  });
  // rampas: rua → G1 (oeste), G1 → G2 (leste)
  const rampA = Math.atan2(3.4, 15.5);
  conc.box(-18.1, -1.7 - 0.15, 8.1, 3.4, 0.3, 15.8 / Math.cos(rampA), G(0.66, 0.74, 1), { rotX: rampA, lines: L.struct });
  conc.box(18.1, G1 - 1.7 - 0.15, -5.9, 3.4, 0.3, 15.8 / Math.cos(rampA), G(0.68, 0.76, 1), { rotX: -rampA, lines: L.struct });
  // vagas (faixas) e carros — 2 níveis
  const stripe = get('stripe'), paint = get('paint'), glassCar = get('blackMetal');
  let rnd = 7; const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const carColors = [[0.08, 0.08, 0.09], [0.75, 0.74, 0.72], [0.32, 0.33, 0.35], [0.12, 0.16, 0.22], [0.55, 0.5, 0.44], [0.9, 0.9, 0.88]];
  for (const lvl of [RAFT + 0.4, G1]) {
    const rows = [[-13.5, 1], [-6.25, -1], [-1.25, 1], [13.5, -1]];
    rows.forEach(([zc, dir], ri) => {
      for (let i = 0; i < 12; i++) {
        const x = -14.5 + i * 2.5 + 1.25;
        const t = 0.74 + ((ri * 12 + i) / 48) * 0.1;
        stripe.box(x - 1.25, lvl + 0.01, zc, 0.1, 0.02, 5, G(t, t + 0.02, 1));
        if (R() < 0.72) {
          const c = carColors[Math.floor(R() * carColors.length)];
          const cz = zc + dir * 0.1;
          paint.box(x, lvl + 0.42, cz, 1.85, 0.62, 4.6, G(t + 0.02, t + 0.05, 2), { color: c });
          paint.box(x, lvl + 0.95, cz - dir * 0.15, 1.6, 0.46, 2.5, G(t + 0.02, t + 0.05, 2), { color: c.map((v) => v * 0.6) });
          glassCar.box(x, lvl + 0.96, cz - dir * 0.15, 1.64, 0.36, 2.2, G(t + 0.03, t + 0.05, 1));
        }
      }
      stripe.box(14.5 - 1.25 + 2.5, lvl + 0.01, zc, 0.1, 0.02, 5, G(0.85, 0.86, 1));
    });
  }
  // instalações da garagem: hidráulica (azul), elétrica (amarelo), luminárias
  const blue = get('mepBlue'), yel = get('mepYellow'), lamp = get('lightSoft');
  for (const lvl of [G1, 0]) {
    const under = lvl - 0.3 - 0.35;
    [-9, -4, 6, 10].forEach((z, i) => blue.box(0, under, z, 36, 0.16, 0.16, G(0.8 + i * 0.02, 0.86 + i * 0.02, 1)));
    [-11, 3, 8].forEach((z, i) => yel.box(0, under + 0.12, z, 36, 0.07, 0.4, G(0.84 + i * 0.02, 0.9 + i * 0.02, 1)));
    for (let x = -15; x <= 15; x += 5) for (const z of [-10, -3.75, 4.5, 10.5]) lamp.box(x, lvl - 0.33, z, 1.4, 0.04, 0.12, G(0.88, 0.95, 1));
  }
  for (const [x, z] of [[-2.4, -5.2], [2.4, -5.2]]) blue.cyl(x, RAFT + 0.4, z, 0.1, -RAFT - 0.4, 8, G(0.82, 0.9, 0, RAFT + 0.4));

  /* ── 3. desenho técnico sobre o terreno (PLAN) ────────────── */
  const y0 = 0.035;
  const PL = (a, b) => W(CH.PLAN, a, b, 1);
  const axisCol = [0.85, 0.42, 0.32];
  AXES_X.forEach((x, i) => {
    L.plan.seg([x, y0, -17], [x, y0, 15], PL(0.0 + i * 0.03, 0.12 + i * 0.03), axisCol);
    labels.push({ text: 'ABCD'[i], pos: [x, 0.05, -18.4], ring: true, at: 0.1 + i * 0.03 });
  });
  AXES_Z.forEach((z, i) => {
    L.plan.seg([-18, y0, z], [16, y0, z], PL(0.05 + i * 0.03, 0.17 + i * 0.03), axisCol);
    labels.push({ text: String(i + 1), pos: [17.4, 0.05, z], ring: true, at: 0.14 + i * 0.03 });
  });
  L.plan.rect(PLATE.x0, PLATE.z0, PLATE.x1, PLATE.z1, y0, PL(0.2, 0.32));
  L.plan.rect(PLATE.x0 - 0.3, PLATE.z0 - 0.3, PLATE.x1 + 0.3, PLATE.z1 + 0.3, y0, PL(0.22, 0.34));
  L.plan.rect(BALCONY.x0, BALCONY.z0, BALCONY.x1, BALCONY.z1, y0, PL(0.3, 0.4));
  L.plan.rect(ELEVATOR.x0, ELEVATOR.z0, ELEVATOR.x1, ELEVATOR.z1, y0, PL(0.3, 0.38));
  L.plan.rect(CORE.x0, CORE.z0, CORE.x1, CORE.z1, y0, PL(0.3, 0.38));
  COLUMNS.forEach(([x, z], i) => L.plan.rect(x - 0.3, z - 0.3, x + 0.3, z + 0.3, y0, PL(0.32 + i * 0.006, 0.4 + i * 0.006)));
  WALLS.forEach(([x0, z0, x1, z1], i) => {
    const t = 0.38 + (i / WALLS.length) * 0.2;
    const hor = z0 === z1; const o = 0.075;
    if (hor) { L.plan.seg([x0, y0, z0 - o], [x1, y0, z1 - o], PL(t, t + 0.06)); L.plan.seg([x0, y0, z0 + o], [x1, y0, z1 + o], PL(t, t + 0.06)); }
    else { L.plan.seg([x0 - o, y0, z0], [x1 - o, y0, z1], PL(t, t + 0.06)); L.plan.seg([x0 + o, y0, z0], [x1 + o, y0, z1], PL(t, t + 0.06)); }
  });
  // giro da porta de entrada (arco)
  { const r = ENTRY_DOOR.x1 - ENTRY_DOOR.x0; let prev = null;
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; const p = [ENTRY_DOOR.x0 + Math.cos(a) * r, y0, ENTRY_DOOR.z + Math.sin(a) * r]; if (prev) L.plan.seg(prev, p, PL(0.6, 0.66)); prev = p; } }
  // cotas
  const dimY = y0, dz = PLATE.z1 + 5.2, dx = PLATE.x1 + 5.2;
  const xs = AXES_X; const zs = AXES_Z;
  L.plan.seg([xs[0], dimY, dz], [xs[xs.length - 1], dimY, dz], PL(0.62, 0.72));
  xs.forEach((x, i) => { L.plan.seg([x, dimY, dz - 0.5], [x, dimY, dz + 0.5], PL(0.64, 0.7)); if (i) labels.push({ text: (x - xs[i - 1]).toFixed(2).replace('.', ','), pos: [(x + xs[i - 1]) / 2, 0.05, dz + 1.1], at: 0.7 }); });
  L.plan.seg([dx, dimY, zs[0]], [dx, dimY, zs[zs.length - 1]], PL(0.66, 0.76));
  zs.forEach((z, i) => { L.plan.seg([dx - 0.5, dimY, z], [dx + 0.5, dimY, z], PL(0.68, 0.74)); if (i) labels.push({ text: (z - zs[i - 1]).toFixed(2).replace('.', ','), pos: [dx + 1.6, 0.05, (z + zs[i - 1]) / 2], at: 0.74, rot: true }); });
  labels.push({ text: '23,00', pos: [0, 0.05, dz + 2.6], at: 0.78, big: true });
  labels.push({ text: '18,00', pos: [dx + 3.2, 0.05, -0.5], at: 0.8, big: true, rot: true });
  // contorno da garagem tracejado
  for (let x = P.x0; x < P.x1; x += 1.2) { L.plan.seg([x, y0, P.z0], [x + 0.6, y0, P.z0], PL(0.8, 0.92), axisCol); L.plan.seg([x, y0, P.z1], [x + 0.6, y0, P.z1], PL(0.8, 0.92), axisCol); }
  for (let z = P.z0; z < P.z1; z += 1.2) { L.plan.seg([P.x0, y0, z], [P.x0, y0, z + 0.6], PL(0.82, 0.94), axisCol); L.plan.seg([P.x1, y0, z], [P.x1, y0, z + 0.6], PL(0.82, 0.94), axisCol); }

  /* ── 4. volumetria fantasma (GHOST): o desenho vira 3D ─────── */
  for (let k = 0; k <= FLOORS + 1; k++) {
    const y = floorBase(k); const s = (k / (FLOORS + 1)) * 0.62; const a = W(CH.GHOST, s, s + 0.3, 3, 0);
    L.ghost.rect(PLATE.x0, PLATE.z0, PLATE.x1, PLATE.z1, y, a);
    if (k >= 1 && k <= FLOORS) { const b = balconyFor(k); L.ghost.rect(b.x0, b.z0, b.x1, b.z1, y, a); }
  }
  for (const [x, z] of [[PLATE.x0, PLATE.z0], [PLATE.x1, PLATE.z0], [PLATE.x0, PLATE.z1], [PLATE.x1, PLATE.z1]]) L.ghost.seg([x, 0, z], [x, ROOF_Y, z], W(CH.GHOST, 0.1, 0.95, 3, 0));

  /* ── 5. estrutura pavimento a pavimento (BUILD) ──────────── */
  const plaster = get('plaster');
  const perimBeams = [];
  const ext = [[-11.5, -9.5], [-4.5, -9.5], [2, -9.5], [11.5, -9.5], [11.5, -3.2], [11.5, 1], [11.5, 8.5], [2, 8.5], [-4.5, 8.5], [-11.5, 8.5], [-11.5, 1], [-11.5, -3.2]];
  for (let i = 0; i < ext.length; i++) perimBeams.push([ext[i], ext[(i + 1) % ext.length]]);
  for (let k = 0; k <= FLOORS; k++) {
    const y0k = floorBase(k), y1k = floorBase(k + 1), H = y1k - y0k;
    const [s, e] = BUILD_WINDOW(k); const w = e - s;
    const A = (a, b, mode = 0, base) => W(CH.BUILD, s + a * w, s + b * w, mode, base);
    // pilares
    COLUMNS.forEach(([x, z], i) => {
      const d = i / COLUMNS.length * 0.15;
      conc.box(x, y0k + (H - SLAB_T) / 2, z, 0.6, H - SLAB_T, 0.6, A(d, 0.4 + d, 0, y0k), { lines: L.struct });
    });
    // núcleo rígido (paredes de concreto)
    const cw = 0.3;
    conc.box(0, y0k + (H - SLAB_T) / 2, CORE.z0 + cw / 2, CORE.x1 - CORE.x0, H - SLAB_T, cw, A(0.1, 0.55, 0, y0k), { lines: L.struct });
    conc.box(CORE.x0 + cw / 2, y0k + (H - SLAB_T) / 2, (CORE.z0 + CORE.z1) / 2, cw, H - SLAB_T, CORE.z1 - CORE.z0, A(0.12, 0.57, 0, y0k), { lines: L.struct });
    conc.box(CORE.x1 - cw / 2, y0k + (H - SLAB_T) / 2, (CORE.z0 + CORE.z1) / 2, cw, H - SLAB_T, CORE.z1 - CORE.z0, A(0.14, 0.59, 0, y0k), { lines: L.struct });
    conc.box(-1.2, y0k + (H - SLAB_T) / 2, CORE.z1 - cw / 2, 1.6, H - SLAB_T, cw, A(0.16, 0.6, 0, y0k));
    conc.box(1.4, y0k + (H - SLAB_T) / 2, CORE.z1 - cw / 2, 1.2, H - SLAB_T, cw, A(0.16, 0.6, 0, y0k));
    // vigas de borda
    perimBeams.forEach(([[ax, az], [bx, bz]], i) => {
      const len = Math.hypot(bx - ax, bz - az); const hor = az === bz;
      const yb = y1k - SLAB_T - BEAM_H / 2; const d = (i / perimBeams.length) * 0.15;
      conc.box((ax + bx) / 2, yb, (az + bz) / 2, hor ? len : 0.3, BEAM_H, hor ? 0.3 : len, A(0.38 + d, 0.6 + d, 0, y1k - SLAB_T - BEAM_H), { lines: L.struct });
    });
    // laje do pavimento seguinte + varanda
    conc.box(0, y1k - SLAB_T / 2, (PLATE.z0 + PLATE.z1) / 2, PLATE.x1 - PLATE.x0 + 0.3, SLAB_T, PLATE.z1 - PLATE.z0 + 0.3, A(0.55, 0.85, 2), { lines: L.struct });
    if (k + 1 <= FLOORS) {
      const b = balconyFor(k + 1);
      conc.box((b.x0 + b.x1) / 2, y1k - SLAB_T / 2, (b.z0 + b.z1) / 2 + 0.07, b.x1 - b.x0, SLAB_T, b.z1 - b.z0 + 0.15, A(0.62, 0.9, 2), { lines: L.struct });
      conc.box((b.x0 + b.x1) / 2, y1k + 0.12, b.z1 - 0.12, b.x1 - b.x0, 0.24, 0.24, A(0.7, 0.92, 1)); // mureta (jardineira)
    }
    // estrutura metálica da torre do elevador
    for (const [x, z] of [[ELEVATOR.x1, ELEVATOR.z0], [ELEVATOR.x1, ELEVATOR.z1]]) get('blackMetal').box(x - 0.08, y0k + H / 2, z, 0.16, H, 0.16, A(0.2, 0.6, 0, y0k));
    get('blackMetal').box((ELEVATOR.x0 + ELEVATOR.x1) / 2, y1k - 0.1, (ELEVATOR.z0 + ELEVATOR.z1) / 2, ELEVATOR.x1 - ELEVATOR.x0, 0.2, ELEVATOR.z1 - ELEVATOR.z0, A(0.5, 0.8, 1));
    // alvenaria (paredes internas da planta) — só nos tipos
    if (k >= 1) {
      WALLS.forEach(([x0, z0, x1, z1], i) => {
        const hor = z0 === z1; const len = hor ? x1 - x0 : z1 - z0;
        const d = (i / WALLS.length) * 0.12;
        plaster.box((x0 + x1) / 2, y0k + (H - SLAB_T) / 2, (z0 + z1) / 2, hor ? len : 0.15, H - SLAB_T, hor ? 0.15 : len, A(0.78 + d, 0.88 + d, 0, y0k), { lines: k === VISIT_FLOOR ? null : L.arch });
      });
      // disciplinas MEP (linhas coloridas sob a laje)
      const yc = y1k - SLAB_T - 0.25;
      const M1 = A(0.6, 0.95, 1);
      L.hidr.seg([-2.4, y0k, -5.2], [-2.4, y1k, -5.2], M1); L.hidr.seg([2.4, y0k, -5.2], [2.4, y1k, -5.2], M1);
      L.hidr.seg([-2.4, yc, -5.2], [-2.4, yc, -1], M1); L.hidr.seg([-2.4, yc, -1], [-9, yc, -1], M1); L.hidr.seg([-9, yc, -1], [-9, yc, 4], M1);
      L.hidr.seg([-2.4, yc, -5.2], [-10, yc, -5.2], M1); L.hidr.seg([2.4, yc, -5.2], [9, yc, -5.2], M1); L.hidr.seg([-6.5, yc, -5.2], [-6.5, yc, -8.6], M1);
      L.elet.seg([-1.6, y0k, -5.2], [-1.6, y1k, -5.2], M1);
      for (const z of [-7, -1, 4.5]) L.elet.seg([-10.5, yc + 0.1, z], [10.5, yc + 0.1, z], M1);
      L.elet.seg([-1.6, yc + 0.1, -5.2], [-1.6, yc + 0.1, 4.5], M1);
      L.clim.seg([0, yc - 0.15, -5.3], [0, yc - 0.15, 0.3], M1); L.clim.seg([-10.6, yc - 0.15, 0.3], [10.6, yc - 0.15, 0.3], M1);
      L.clim.seg([-10.6, yc - 0.35, 0.3], [10.6, yc - 0.35, 0.3], M1);
      for (const x of [-8, -2, 4, 9]) L.clim.seg([x, yc - 0.15, 0.3], [x, yc - 0.15, 7.6], M1);
    }
  }
  // coroamento / cobertura
  {
    const [s, e] = BUILD_WINDOW(FLOORS); const A = W(CH.BUILD, e - 0.01, e + 0.02, 2);
    conc.box(0, ROOF_Y + 0.6, PLATE.z0 + 0.15, 23.3, 1.2, 0.3, A); conc.box(0, ROOF_Y + 0.6, PLATE.z1 - 0.15, 23.3, 1.2, 0.3, A);
    conc.box(PLATE.x0 + 0.15, ROOF_Y + 0.6, -0.5, 0.3, 1.2, 18, A); conc.box(PLATE.x1 - 0.15, ROOF_Y + 0.6, -0.5, 0.3, 1.2, 18, A);
    conc.box(0, ROOF_Y + 2.2, (CORE.z0 + CORE.z1) / 2, 4.4, 4.4, 4.4, A, { lines: L.struct }); // casa de máquinas
  }

  /* ── 6. acabamentos (FINISH): vidro, madeira, pedra, verde, luz ─ */
  const glass = get('glass'), bronze = get('bronze'), wood = get('wood'), trav = get('travertine');
  const rail = get('glassRail'), leaf = get('foliage'), warm = get('lightWarm');
  const leafCol = () => { const t = R(); return [0.24 + t * 0.12, 0.33 + t * 0.12, 0.17 + t * 0.06]; };
  for (let k = 0; k <= FLOORS; k++) {
    const y0k = floorBase(k), y1k = floorBase(k + 1);
    const [s, e] = FINISH_WINDOW(k); const w = e - s;
    const F = (a, b, mode = 1, base) => W(CH.FINISH, s + a * w, s + b * w, mode, base);
    const top = y1k - SLAB_T - BEAM_H; const gh = top - y0k; const gy = y0k + gh / 2;
    // fachada sul (vidro piso-teto entre pilares) e montantes
    const southSeg = k === 0 ? [[-11.2, -4.8], [-4.2, -2.3], [2.3, 11.2]]
      : k === VISIT_FLOOR ? [[-11.2, -4.8], [-0.3, 1.7], [2.3, 11.2]] : [[-11.2, -4.8], [-4.2, 1.7], [2.3, 11.2]];
    if (k === 0) glass.box(-0.3, 3.0 + (gh - 3.0) / 2 + 0.02, PLATE.z1 - 0.1, 4, gh - 3.0, 0.04, F(0.0, 0.4)); // bandeira sobre as portas
    for (const [xa, xb] of southSeg) {
      glass.box((xa + xb) / 2, gy, PLATE.z1 - 0.1, xb - xa, gh, 0.04, F(0.0, 0.4));
      for (let x = xa + 1.6; x < xb - 0.3; x += 1.6) bronze.box(x, gy, PLATE.z1 - 0.06, 0.06, gh, 0.12, F(0.1, 0.45));
    }
    // fachada oeste: vidro + brises verticais de madeira
    glass.box(PLATE.x0 + 0.1, gy, -0.5, 0.04, gh, 17.4, F(0.05, 0.45));
    if (k >= 1) for (let z = -9.2; z < 8.3; z += 0.45) wood.box(PLATE.x0 - 0.32, gy, z, 0.08, gh, 0.3, F(0.3, 0.8, 0, y0k));
    // fachada leste: vidro + lâmina de travertino (a "costura" de pedra)
    glass.box(PLATE.x1 - 0.1, gy, 4.7, 0.04, gh, 7.4, F(0.05, 0.45));
    trav.box(PLATE.x1 + 0.3, y0k + (y1k - y0k) / 2, (-9.5 - 3.4) / 2, 0.6, y1k - y0k, 6.1, F(0.15, 0.6, 0, y0k));
    // fachada norte: concreto com janelas em fita (suítes)
    if (k >= 1) {
      for (const [xa, xb] of [[-11.2, -8.4], [-8, -5.1], [-4.7, -2.3], [2.4, 11.2]]) {
        glass.box((xa + xb) / 2, y0k + 0.9 + (gh - 0.9) / 2, PLATE.z0 + 0.1, xb - xa, gh - 0.9, 0.04, F(0.05, 0.4));
        get('concreteDark').box((xa + xb) / 2, y0k + 0.45, PLATE.z0 + 0.15, xb - xa, 0.9, 0.2, F(0.0, 0.3, 0, y0k));
      }
    } else {
      glass.box(0, gy, PLATE.z0 + 0.1, 22, gh, 0.04, F(0, 0.4));
    }
    // torre do elevador panorâmico
    glass.box(ELEVATOR.x1 - 0.02, y0k + (y1k - y0k) / 2, (ELEVATOR.z0 + ELEVATOR.z1) / 2, 0.04, y1k - y0k, ELEVATOR.z1 - ELEVATOR.z0, F(0.1, 0.5));
    glass.box((ELEVATOR.x0 + ELEVATOR.x1) / 2, y0k + (y1k - y0k) / 2, ELEVATOR.z1, ELEVATOR.x1 - ELEVATOR.x0, y1k - y0k, 0.04, F(0.1, 0.5));
    glass.box((ELEVATOR.x0 + ELEVATOR.x1) / 2, y0k + (y1k - y0k) / 2, ELEVATOR.z0, ELEVATOR.x1 - ELEVATOR.x0, y1k - y0k, 0.04, F(0.1, 0.5));
    // varanda: guarda-corpo de vidro, jardineira, forro de madeira
    if (k >= 1) {
      const b = balconyFor(k);
      rail.box((b.x0 + b.x1) / 2, y0k + 0.55, b.z1 - 0.02, b.x1 - b.x0, 1.1, 0.03, F(0.3, 0.6));
      if (k === VISIT_FLOOR || k === VISIT_FLOOR + 1) {
        // andar visitado: folhagem fina (vários tufos pequenos, normais suaves)
        for (let x = b.x0 + 0.3; x < b.x1 - 0.2; x += 0.16) for (let j = 0; j < 2; j++) leaf.blob(x + (R() - 0.5) * 0.14, y0k + 0.3 + R() * 0.22, b.z1 - 0.32 + (R() - 0.5) * 0.22, 0.12 + R() * 0.08, 0.1 + R() * 0.12, 0.12 + R() * 0.06, F(0.5, 0.95, 1), { color: leafCol(), detail: 2, jitter: 0.5, smooth: true });
      } else for (let x = b.x0 + 0.5; x < b.x1 - 0.3; x += 0.55) leaf.blob(x + (R() - 0.5) * 0.2, y0k + 0.34, b.z1 - 0.32, 0.38, 0.28 + R() * 0.22, 0.26, F(0.5, 0.95, 1), { color: leafCol(), detail: 0 });
      if (k % 2 === 0) { leaf.blob(b.x0 + 0.8, y0k + 1.4, b.z1 - 0.8, 0.7, 1.1, 0.7, F(0.6, 1), { color: leafCol() }); get('woodDark').cyl(b.x0 + 0.8, y0k, b.z1 - 0.8, 0.45, 0.6, 10, F(0.5, 0.8)); }
      const bAbove = k + 1 <= FLOORS ? balconyFor(k + 1) : null;
      if (bAbove) {
        const x0 = Math.max(b.x0, bAbove.x0), x1 = Math.min(b.x1, bAbove.x1);
        if (x1 > x0) wood.box((x0 + x1) / 2, y1k - SLAB_T - 0.02, (PLATE.z1 + Math.min(b.z1, bAbove.z1)) / 2, x1 - x0, 0.04, Math.min(b.z1, bAbove.z1) - PLATE.z1, F(0.4, 0.8));
      }
      // luz interna quente (sancas) vista de fora ao entardecer
      if (k !== VISIT_FLOOR) {
        warm.box(0, y1k - SLAB_T - 0.06, PLATE.z1 - 0.6, 21, 0.05, 0.25, F(0.7, 1));
        warm.box(PLATE.x0 + 0.6, y1k - SLAB_T - 0.06, 0, 0.25, 0.05, 15, F(0.75, 1));
        if (R() < 0.62) get('lightSoft').box(-1 + (R() - 0.5) * 6, y0k + 1.4, 0.95, 8 + R() * 10, 2.6, 0.05, F(0.7, 1)); // ambientes acesos (nem todos)
      }
    }
  }
  // térreo: marquise de madeira e pórtico de entrada
  {
    const F = W(CH.FINISH, 0.02, 0.15, 1);
    wood.box(0, LOBBY_H - 0.9, PLATE.z1 + 2.6, 9, 0.25, 5.2, F);
    trav.box(-4.7, (LOBBY_H - 0.9) / 2, PLATE.z1 + 2.4, 0.5, LOBBY_H - 0.9, 0.5, W(CH.FINISH, 0.02, 0.12, 0, 0));
    trav.box(4.7, (LOBBY_H - 0.9) / 2, PLATE.z1 + 2.4, 0.5, LOBBY_H - 0.9, 0.5, W(CH.FINISH, 0.02, 0.12, 0, 0));
    get('lightWarm').box(0, LOBBY_H - 1.04, PLATE.z1 + 2.6, 7.5, 0.03, 0.1, F);
  }
  // cobertura: pérgola de madeira e piscina
  {
    const F = W(CH.FINISH, 0.86, 1, 1);
    for (let x = -10; x <= 10; x += 0.8) wood.box(x, ROOF_Y + 3.4, 3.5, 0.12, 0.3, 9, F);
    get('mepCyan').box(-5, ROOF_Y + 0.1, 4, 9, 0.2, 3.5, F);
  }

  /* ── 7. paisagismo do térreo (LANDSCAPE) ───────────────────── */
  const pav = get('paving');
  const LS = (a, b, m = 1) => W(CH.LANDSCAPE, a, b, m);
  pav.box(0, 0.03, 0, 48, 0.06, 40, LS(0.0, 0.3));
  for (const [x, z, sx, sz] of [[-18, 14, 9, 7], [18, 14, 7, 7], [-19, -12, 7, 10], [18, -13, 8, 9], [-13, 17.5, 6, 3]]) {
    get('travertine').box(x, 0.3, z, sx, 0.6, sz, LS(0.2, 0.5));
    for (let i = 0; i < 6; i++) leaf.blob(x + (R() - 0.5) * sx * 0.8, 0.9, z + (R() - 0.5) * sz * 0.8, 0.8 + R() * 0.6, 0.6 + R() * 0.5, 0.8 + R() * 0.6, LS(0.3, 0.7), { color: leafCol(), detail: 2, jitter: 0.35, smooth: true });
    const tx = x + (R() - 0.5) * 2, tz = z + (R() - 0.5) * 2;
    get('woodDark').cyl(tx, 0.6, tz, 0.18, 4, 8, LS(0.4, 0.7, 0, 0.6), { r2: 0.12 });
    leaf.blob(tx, 6, tz, 3, 2.4, 3, LS(0.5, 0.9), { color: leafCol(), detail: 3, jitter: 0.3, smooth: true });
  }
  get('glass').box(8, 0.08, 14.5, 9, 0.04, 4, LS(0.5, 0.8)); // espelho d'água

  /* ── malhas finais ─────────────────────────────────────────── */
  const dirtMat = patchMaterial(new THREE.MeshStandardMaterial({ color: '#6c5843', roughness: 1 }), { poche: '#7a5638', techMix: 0.3 });
  const meshes = {};
  const shadowless = new Set(['glass', 'glassRail', 'lightWarm', 'lightSoft', 'stripe', 'mepBlue', 'mepYellow']);
  for (const [k, b] of Object.entries(B)) {
    const mat = k === 'dirt' ? dirtMat : M[k];
    const m = b.mesh(mat, { shadow: !shadowless.has(k) && quality !== 'low', receive: !k.startsWith('light') });
    if (!m) continue;
    m.name = 'bld-' + k;
    if (k === 'glass' || k === 'glassRail') m.renderOrder = 2;
    meshes[k] = m; group.add(m);
  }
  const lines = {};
  for (const [k, lb] of Object.entries(L)) {
    const op = { struct: 0.75, arch: 0.35, plan: 0.95, ghost: 0.22, hidr: 0.9, elet: 0.9, clim: 0.9 }[k];
    const l = lb.lines(op); if (!l) continue;
    l.name = 'line-' + k; lines[k] = l; group.add(l);
  }
  // etiquetas da planta (eixos, cotas)
  const labelGroup = new THREE.Group();
  for (const lb of labels) {
    const tex = labelTexture(lb.text, { ring: lb.ring, font: lb.big ? '600 64px Archivo Variable, sans-serif' : '500 46px Archivo Variable, sans-serif' });
    const asp = tex.image.width / tex.image.height;
    const h = lb.ring ? 1.6 : lb.big ? 1.5 : 1.0;
    const geo = new THREE.PlaneGeometry(h * asp, h); geo.rotateX(-Math.PI / 2);
    if (lb.rot) geo.rotateY(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
    const m = new THREE.Mesh(geo, mat); m.position.set(...lb.pos); m.userData.at = lb.at; m.renderOrder = 6;
    labelGroup.add(m);
  }
  group.add(labelGroup);
  return { group, meshes, lines, labelGroup };
}
