// Fonte única da arquitetura do edifício ÁUREA.
// Referência: o prédio 3D em public/assets/reconstruction/aurea-construction-pbr.glb.
// A planta, as áreas, os textos e os ambientes 3D novos leem daqui, para que o
// apartamento visitado caiba exatamente no pavimento visto durante a construção.
// Unidades em metros. x = leste (+) / oeste (−), z = frente/sul (+) / fundos/norte (−), y = altura.
// Conferido no GLB: laje do pavimento x −9…9, z −8…8 (varandas até z = 10),
// térreo com 6,8 m e pavimentos de 3,3 m (PAV_01 em y = 6,8; PAV_18 em y = 62,9).

export const PLATE = { x0: -9, x1: 9, z0: -8, z1: 8 }; // 18 × 16 m
export const LOBBY_H = 6.8; // térreo com pé-direito duplo
export const FLOOR_H = 3.3; // piso a piso dos pavimentos-tipo
export const CEILING_H = 2.8; // forro acabado dos ambientes
export const FLOORS = 20; // pavimentos residenciais
export const SLAB_T = 0.3;
export const BEAM_H = 0.6;
export const VISIT_FLOOR = 18;
export const BASEMENT = { levels: 2, h: 3.4, pit: { x0: -17, x1: 17, z0: -15, z1: 15 } };

/** cota do piso acabado do pavimento k (0 = térreo, 1..20 = tipos) */
export const floorBase = (k) => (k <= 0 ? 0 : LOBBY_H + (k - 1) * FLOOR_H);
export const ROOF_Y = floorBase(FLOORS + 1);

// núcleo (elevador + escada) encostado na fachada dos fundos, no eixo central
export const CORE = { x0: -1.6, x1: 1.6, z0: -8, z1: -4.4 };
export const ELEVATOR = { x0: -1.6, x1: 1.6, z0: -8, z1: -4.4, doorZ: -4.4, doorW: 1.1 };

export const AXES_X = [-8.7, -3.5, 3.5, 8.7];
export const AXES_Z = [-7.7, 0.7, 7.7];
export const COLUMNS = [
  ...AXES_X.flatMap((x) => [[x, -7.7], [x, 7.7]]),
  [-8.7, 0.7], [8.7, 0.7],
];

// ambientes do apartamento-tipo; retângulos [x0, z0, x1, z1]
export const ROOMS = [
  { id: 'living', name: 'Living', rects: [[3.5, 1.4, 9, 8]], social: true },
  { id: 'jantar', name: 'Sala de jantar', rects: [[-0.5, 1.4, 3.5, 8]], social: true },
  { id: 'cozinha', name: 'Cozinha integrada', rects: [[-4.5, 1.4, -0.5, 8]], social: true },
  { id: 'hall', name: 'Hall privativo', rects: [[-1.6, -4.4, 1.6, 1.4]] },
  { id: 'corredor', name: 'Circulação íntima', rects: [[-9, 0, -1.6, 1.4], [1.6, 0, 9, 1.4]] },
  { id: 'master', name: 'Suíte master', rects: [[4.4, -8, 9, 0]] },
  { id: 'closet', name: 'Closet master', rects: [[1.6, -4.4, 4.4, 0]] },
  { id: 'banho', name: 'Banho master', rects: [[1.6, -8, 4.4, -4.4]] },
  { id: 'suite2', name: 'Suíte 2', rects: [[-9, -8, -5.3, 0]] },
  { id: 'suite3', name: 'Suíte 3', rects: [[-5.3, -8, -1.6, 0]] },
  { id: 'suite4', name: 'Suíte 4', rects: [[-9, 1.4, -4.5, 8]] },
];
export const BALCONY = { x0: -9, x1: 6.3, z0: 8, z1: 10, name: 'Varanda gourmet' };

export const roomArea = (r) => r.rects.reduce((s, [a, b, c, d]) => s + Math.abs((c - a) * (d - b)), 0);
export const TOTAL_AREA = ROOMS.reduce((s, r) => s + roomArea(r), 0);
export const BALCONY_AREA = (BALCONY.x1 - BALCONY.x0) * (BALCONY.z1 - BALCONY.z0);
export const fmtArea = (a) => a.toFixed(1).replace('.', ',') + ' m²';

// paredes internas [x0,z0,x1,z1], já com os vãos de porta
export const WALLS = [
  // z = 1,4 (circulação × social); o hall abre direto para o jantar
  [-9, 1.4, -8, 1.4], [-7.1, 1.4, -1.6, 1.4], [1.6, 1.4, 9, 1.4],
  [-4.5, 1.4, -4.5, 8],
  // z = 0 (suítes × circulação)
  [-9, 0, -8, 0], [-7.1, 0, -4.4, 0], [-3.5, 0, -1.6, 0],
  [1.6, 0, 6.2, 0], [7.1, 0, 9, 0],
  [-5.3, -8, -5.3, 0], [-1.6, -8, -1.6, 0], [1.6, -8, 1.6, 0],
  // núcleo, com a porta do elevador
  [-1.6, -4.4, -0.55, -4.4], [0.55, -4.4, 1.6, -4.4],
  // suíte master: dormitório × closet (porta) e closet × banho (vão)
  [4.4, -8, 4.4, -2.1], [4.4, -1, 4.4, 0],
  [1.6, -4.4, 2.4, -4.4], [3.3, -4.4, 4.4, -4.4],
];
export const ENTRY_DOOR = { x0: -1.6, x1: 1.6, z: 1.4 }; // hall privativo para o jantar
export const MASTER_DOOR = { x0: 6.2, x1: 7.1, z: 0 }; // circulação para a suíte master
export const MASTER_CLOSET_DOOR = { x: 4.4, z0: -2.1, z1: -1 };
