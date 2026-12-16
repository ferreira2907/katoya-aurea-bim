// Linha do tempo da experiência: o scroll da seção #cine vira p ∈ [0,1].
// Cada cena tem um peso (em alturas de tela). Tudo é função pura de p:
// parar, avançar e voltar dão sempre o mesmo quadro.
export const SCENES = [
  { id: 'terreno', label: 'Terreno', vh: 110 },
  { id: 'bim', label: 'Projeto BIM', vh: 190 },
  { id: 'garagem', label: 'Fundações e garagem', vh: 230 },
  { id: 'construcao', label: 'Construção', vh: 380 },
  { id: 'final', label: 'Edifício', vh: 210 },
  { id: 'entrada', label: 'Entrada', vh: 230 },
  { id: 'elevador', label: 'Elevador', vh: 250 },
  { id: 'apto', label: 'Apartamento', vh: 360 },
];
export const TOTAL_VH = SCENES.reduce((s, x) => s + x.vh, 0);
{
  let acc = 0;
  for (const s of SCENES) { s.start = acc / TOTAL_VH; acc += s.vh; s.end = acc / TOTAL_VH; }
}
export const SCENE = Object.fromEntries(SCENES.map((s) => [s.id, s]));

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const remap = (x, a, b) => clamp01((x - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const lerp = (a, b, t) => a + (b - a) * t;
/** progresso local (0..1) de uma cena dentro de p global */
export const local = (p, id) => remap(p, SCENE[id].start, SCENE[id].end);
/** converte (cena, t local) em p global */
export const at = (id, t) => SCENE[id].start + (SCENE[id].end - SCENE[id].start) * t;
/** janela de entrada/saída: 0 → 1 → 0 */
export const window01 = (x, a, b, fade = 0.08) => Math.min(remap(x, a, a + fade), 1 - remap(x, b - fade, b));
export function sceneAt(p) {
  for (const s of SCENES) if (p < s.end) return s;
  return SCENES[SCENES.length - 1];
}
