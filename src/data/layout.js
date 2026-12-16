// Fonte única da arquitetura do edifício ÁUREA.
// O modelo 3D, a planta interativa e os textos leem daqui: o apartamento que
// o visitante vê nascer é o mesmo que ele visita e o mesmo da planta.
// Unidades em metros. x = leste (+) / oeste (−), z = sul (+) / norte (−), y = altura.

export const PLATE = { x0: -11.5, x1: 11.5, z0: -9.5, z1: 8.5 }; // 23 × 18 m
export const LOBBY_H = 7.0; // térreo com pé-direito duplo
export const FLOOR_H = 3.4; // piso a piso dos pavimentos-tipo
export const FLOORS = 20; // pavimentos residenciais
export const SLAB_T = 0.3;
export const BEAM_H = 0.6;
export const VISIT_FLOOR = 18;
export const BASEMENT = { levels: 2, h: 3.4, pit: { x0: -20, x1: 20, z0: -16, z1: 16 } };

/** cota do piso acabado do pavimento k (0 = térreo, 1..20 = tipos) */
export const floorBase = (k) => (k <= 0 ? 0 : LOBBY_H + (k - 1) * FLOOR_H);
export const ROOF_Y = floorBase(FLOORS + 1);

export const CORE = { x0: -2, x1: 2, z0: -9.5, z1: -5.5 };
export const ELEVATOR = { x0: 11.5, x1: 14.1, z0: -2.55, z1: 0.05, doorZ: -1.25, doorW: 1.1 };

// pilares (eixos estruturais) — perímetro + dois internos alinhados às paredes
export const AXES_X = [-11.5, -4.5, 2, 11.5];
export const AXES_Z = [-9.5, -3.2, 1, 8.5];
export const COLUMNS = [
  ...[-11.5, -4.5, 2, 11.5].flatMap((x) => [[x, -9.5], [x, 8.5]]),
  [-11.5, -3.2], [-11.5, 1], [11.5, -3.2], [11.5, 1],
  [-4.5, 1], [2, 1],
];

// ambientes do apartamento-tipo (≈ 400 m² internos)
export const ROOMS = [
  { id: 'living', name: 'Living', rects: [[1, 1, 11.5, 8.5]], social: true },
  { id: 'jantar', name: 'Sala de jantar', rects: [[-4.5, 1, 1, 8.5]], social: true },
  { id: 'cozinha', name: 'Cozinha integrada', rects: [[-11.5, 1, -4.5, 8.5]], social: true },
  { id: 'hall', name: 'Hall privativo', rects: [[8, -3.5, 11.5, 1]] },
  { id: 'office', name: 'Home office', rects: [[2, -3.5, 8, 1]] },
  { id: 'master', name: 'Suíte master', rects: [[2, -9.5, 11.5, -3.5]] },
  { id: 'suite2', name: 'Suíte 2', rects: [[-11.5, -9.5, -8.2, -3.2]] },
  { id: 'suite3', name: 'Suíte 3', rects: [[-8.2, -9.5, -4.9, -3.2]] },
  { id: 'suite4', name: 'Suíte 4', rects: [[-4.9, -9.5, -2, -3.2]] },
  { id: 'corredor', name: 'Circulação íntima', rects: [[-11.5, -3.2, 2, -2]] },
  { id: 'servico', name: 'Serviço', rects: [[-11.5, -2, -8, 1]] },
  { id: 'lavabo', name: 'Lavabo', rects: [[-8, -2, -6, 1]] },
  { id: 'estar', name: 'Estar íntimo', rects: [[-6, -2, 2, 1]] },
  { id: 'rouparia', name: 'Rouparia', rects: [[-2, -5.5, 2, -3.2]] },
];
export const BALCONY = { x0: -11.5, x1: 6, z0: 8.5, z1: 11.5, name: 'Varanda gourmet' };

export const roomArea = (r) => r.rects.reduce((s, [a, b, c, d]) => s + Math.abs((c - a) * (d - b)), 0);
export const TOTAL_AREA = ROOMS.reduce((s, r) => s + roomArea(r), 0);
export const fmtArea = (a) => a.toFixed(1).replace('.', ',') + ' m²';

// paredes internas [x0,z0,x1,z1] (já com os vãos de porta)
export const WALLS = [
  // z = 1 (setor íntimo × social)
  [-11.5, 1, -10.4, 1], [-9.4, 1, -7.4, 1], [-6.6, 1, -4, 1], [0, 1, 4, 1], [6.4, 1, 9.1, 1], [10.7, 1, 11.5, 1],
  [-8, -2, -8, 1], [-6, -2, -6, 1],
  [-11.5, -2, -6, -2],
  // z = -3.2 (suítes)
  [-11.5, -3.2, -9.6, -3.2], [-8.8, -3.2, -6.4, -3.2], [-5.6, -3.2, -3.6, -3.2], [-2.8, -3.2, -0.4, -3.2], [0.4, -3.2, 2, -3.2],
  [-8.2, -9.5, -8.2, -3.2], [-4.9, -9.5, -4.9, -3.2],
  // master / office / hall
  [2, -9.5, 2, 1], [2, -3.5, 2.6, -3.5], [3.6, -3.5, 11.5, -3.5], [8, -3.5, 8, 1],
];
export const ENTRY_DOOR = { x0: 9.1, x1: 10.7, z: 1 }; // porta pivotante do hall para o living
