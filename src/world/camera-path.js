// Trajetória de câmera: curvas Catmull-Rom (centrípetas) por posição e alvo,
// costuradas por chaves com p global. A cena do elevador é procedural
// (a cabine sobe junto). Sem suavização extra: o Lenis já amortece o scroll.
import * as THREE from 'three';
import { at, remap, smooth, easeInOut, lerp, local } from '../core/timeline.js';
import { floorBase, VISIT_FLOOR, ELEVATOR } from '../data/layout.js';

const AB = floorBase(VISIT_FLOOR);
const EYE = 1.65;
const CAB_X = (ELEVATOR.x0 + ELEVATOR.x1) / 2, CAB_Z = ELEVATOR.doorZ;

function orbit(id, t0, t1, th0, th1, r0, r1, y0, y1, ly0, ly1, n = 7, fov = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const th = (lerp(th0, th1, u) * Math.PI) / 180; const r = lerp(r0, r1, u);
    out.push({ p: at(id, lerp(t0, t1, u)), pos: [Math.cos(th) * r, lerp(y0, y1, smooth(u)), Math.sin(th) * r], look: [0, lerp(ly0, ly1, u), 0], fov });
  }
  return out;
}

// chaves fora do elevador (o elevador fica entre ENTRY_END e APT_START)
const KEYS_A = [
  { p: at('terreno', 0), pos: [7, 7, 64], look: [0, 6, -40], fov: 34 },
  { p: at('terreno', 1), pos: [18, 14, 66], look: [0, 3, 0], fov: 38 },
  { p: at('bim', 0.45), pos: [24, 46, 40], look: [0, 0, -1], fov: 42 },
  { p: at('bim', 1), pos: [56, 42, 60], look: [0, 16, 0], fov: 40 },
  { p: at('garagem', 0.28), pos: [36, 8, 50], look: [0, -3, 4], fov: 42 },
  { p: at('garagem', 0.62), pos: [24, -3.2, 36], look: [-3, -4.4, -2], fov: 48 },
  { p: at('garagem', 1), pos: [44, 14, 56], look: [0, 5, 0], fov: 42 },
  ...orbit('construcao', 0.08, 1, 52, 250, 74, 122, 16, 50, 6, 36, 9),
  ...orbit('final', 0.12, 1, 262, 418, 136, 124, 40, 26, 37, 34, 7, 34),
  { p: at('entrada', 0.24), pos: [24, 26, 52], look: [0, 22, 8], fov: 40 },
  { p: at('entrada', 0.5), pos: [3, 5.5, 31], look: [-0.3, 3.4, 8.5], fov: 44 },
  { p: at('entrada', 0.7), pos: [-0.3, 1.7, 14], look: [-0.3, 1.75, 8], fov: 50 },
  { p: at('entrada', 0.84), pos: [0.6, 1.7, 4.5], look: [6, 1.7, 0.5], fov: 54 },
  { p: at('entrada', 1), pos: [9.2, EYE, CAB_Z], look: [13, 1.6, CAB_Z], fov: 54 },
];
const KEYS_B = [
  { p: at('apto', 0), pos: [CAB_X, AB + EYE, CAB_Z], look: [8, AB + 1.6, CAB_Z], fov: 54 },
  { p: at('apto', 0.12), pos: [9.9, AB + EYE, -1.1], look: [9.9, AB + 1.5, 4], fov: 56 },
  { p: at('apto', 0.25), pos: [9.9, AB + EYE, 2.3], look: [5, AB + 1.2, 6], fov: 56 },
  { p: at('apto', 0.4), pos: [8.8, AB + EYE, 4.9], look: [3, AB + 1.0, 5.2], fov: 56 },
  { p: at('apto', 0.55), pos: [2.6, AB + EYE, 6.6], look: [-2, AB + 1.0, 4.4], fov: 56 },
  { p: at('apto', 0.68), pos: [-4.0, AB + EYE, 7.0], look: [-8.5, AB + 1.0, 4.4], fov: 56 },
  { p: at('apto', 0.8), pos: [-3.6, AB + 1.6, 7.5], look: [-2.4, AB + 1.3, 14], fov: 56 },
  { p: at('apto', 0.92), pos: [-2.4, AB + 1.6, 10.4], look: [0, AB + 0.2, 40], fov: 54 },
  { p: at('apto', 1), pos: [-2.0, AB + 2.4, 11.0], look: [10, AB - 7, 80], fov: 50 },
];

function makeTrack(keys) {
  const pos = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
  const look = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
  return { keys, pos, look };
}
const TA = makeTrack(KEYS_A), TB = makeTrack(KEYS_B);

function sampleTrack(T, p, outPos, outLook) {
  const k = T.keys; const n = k.length;
  let i = 0; while (i < n - 2 && p > k[i + 1].p) i++;
  const f = Math.min(1, Math.max(0, (p - k[i].p) / (k[i + 1].p - k[i].p)));
  const u = (i + f) / (n - 1);
  T.pos.getPoint(u, outPos); T.look.getPoint(u, outLook);
  return lerp(k[i].fov, k[i + 1].fov, smooth(f));
}

/** estado do elevador a partir do progresso local da cena */
export function elevatorState(e) {
  const ride = easeInOut(remap(e, 0.42, 0.86));
  const cabY = lerp(0, AB, ride);
  const doors = Math.max(smooth(remap(e, 0.0, 0.12)) * (1 - smooth(remap(e, 0.32, 0.42))), smooth(remap(e, 0.9, 1.0)));
  const floor = cabY < 3 ? 0 : Math.min(VISIT_FLOOR, Math.max(1, Math.round((cabY - 7) / 3.4) + 1));
  return { cabY, doors, ride, floor };
}

const tmpDir = new THREE.Vector3();
function yawLook(pos, yawDeg, pitch, out) {
  const y = (yawDeg * Math.PI) / 180;
  out.set(pos.x + Math.cos(y) * 5, pos.y + pitch * 5, pos.z + Math.sin(y) * 5);
}

/** câmera para um p global → posição, alvo e fov */
export function sampleCamera(p, outPos, outLook) {
  const e0 = at('elevador', 0), e1 = at('elevador', 1);
  if (p <= e0) return sampleTrack(TA, p, outPos, outLook);
  if (p >= e1) return sampleTrack(TB, p, outPos, outLook);
  const e = local(p, 'elevador');
  const { cabY } = elevatorState(e);
  // posição: lobby → centro da cabine (que sobe)
  const inT = smooth(remap(e, 0.12, 0.28));
  outPos.set(lerp(9.2, CAB_X, inT), cabY + EYE, CAB_Z);
  // direção (yaw em graus: 0 = +x leste, 180 = −x oeste, 45 ≈ sudeste)
  let yaw = 0, pitch = -0.01;
  if (e < 0.2) yaw = 0;
  else if (e < 0.32) yaw = lerp(0, 180, smooth(remap(e, 0.2, 0.32)));
  else if (e < 0.42) yaw = 180;
  else if (e < 0.52) yaw = lerp(180, 362, smooth(remap(e, 0.42, 0.52))); // gira para a vista (vidro leste/sul)
  else if (e < 0.86) { yaw = lerp(362, 368, remap(e, 0.52, 0.86)); pitch = lerp(-0.02, -0.16, remap(e, 0.52, 0.86)); }
  else { yaw = lerp(368, 540, smooth(remap(e, 0.86, 0.94))); pitch = lerp(-0.16, -0.01, remap(e, 0.86, 0.94)); }
  yawLook(outPos, yaw, pitch, outLook);
  return 54;
}
