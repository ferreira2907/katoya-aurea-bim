// Dados puros da suíte master (sem DOM), compartilhados pelo 3D e pelos testes.
// Coordenadas = src/data/layout.js; piso acabado em y = 0.
import { ROOMS, MASTER_DOOR, MASTER_CLOSET_DOOR, CEILING_H } from '../data/layout.js';

const rect = (id) => ROOMS.find((r) => r.id === id).rects;
export const BEDROOM = rect('master')[0];
export const CLOSET = rect('closet')[0];
export const BATH = rect('banho')[0];
export const CORRIDOR_EAST = rect('corredor')[1];
export { MASTER_DOOR, MASTER_CLOSET_DOOR, CEILING_H };

export const EYE = 1.6;
// Percurso à altura dos olhos: circulação → porta → vista da cama →
// canto da janela → porta do closet, espiando closet e banho.
export const MASTER_PATH = {
  positions: [
    [6.65, EYE, 1.0],
    [6.65, EYE, -0.6],
    [7.7, EYE, -2.3],
    [8.35, 1.55, -6.5],
    [7.25, EYE, -2.2],
    [5.0, EYE, -1.55],
  ],
  looks: [
    [6.4, 1.3, -4],
    [5.6, 1.1, -4.4],
    [4.7, 1.0, -4.6],
    [4.8, 1.05, -3.6],
    [3.4, 1.4, -1.6],
    [2.6, 1.25, -5.6],
  ],
};

/** O ponto (x, z) está num ambiente percorrível da suíte, a `m` metros das paredes? */
export function walkable(x, z, m = 0.25) {
  const inside = ([a, b, c, d]) => x >= a + m && x <= c - m && z >= b + m && z <= d - m;
  const inDoor = (x0, x1, zc) => x >= x0 + 0.1 && x <= x1 - 0.1 && Math.abs(z - zc) <= m + 0.15;
  return inside(BEDROOM) || inside(CORRIDOR_EAST) || inDoor(MASTER_DOOR.x0, MASTER_DOOR.x1, MASTER_DOOR.z);
}

// Projeção em planta dos móveis do dormitório [x0, z0, x1, z1]; a câmera mantém distância deles.
export const FURNITURE = {
  bed: [4.45, -5.65, 6.7, -3.55],
  nightstandN: [4.5, -6.3, 5.05, -5.75],
  nightstandS: [4.5, -3.45, 5.05, -2.9],
  bench: [6.85, -5.3, 7.3, -3.9],
  lounge: [7.15, -7.75, 7.9, -6.95],
  dresser: [4.6, -0.55, 6.0, -0.05],
};
export const clearOfFurniture = (x, z, m = 0.2) =>
  Object.values(FURNITURE).every(([a, b, c, d]) => x < a - m || x > c + m || z < b - m || z > d + m);
