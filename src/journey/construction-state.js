/** Áurea construction, actual GLB geometry. Units: meters, glTF/Three Y-up.
 * Call before any architectural/structural-view filtering on EVERY update.
 * Always recalculates visibility, including visibility of intermediate groups.
 * Does not stretch, flatten or morph any building floor.
 */
export function updateAureaProgress(root, progress) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  const build = Math.max(0, Math.min(1, (p - 0.18) / 0.62));
  const completed = Math.min(20, Math.floor(build * 20) + Number(build >= 1));
  const finished = Math.max(0, Math.min(20, Math.floor((p - 0.35) / 0.60 * 20)));
  const active = Math.min(19, Math.max(0, completed - 1));
  const deckY = 6.8 + (active + 1) * 3.3;
  const craneHeight = p >= 0.18 ? Math.min(81, Math.max(24, Math.ceil((deckY + 11) / 3) * 3)) : 24;
  const trolleyX = 13 + 7 * (0.5 + 0.5 * Math.sin(p * Math.PI * 19));
  const cableLength = 5 + Math.max(2, craneHeight - deckY - 5) * (0.5 + 0.5 * Math.sin(p * Math.PI * 17));
  root.traverse((node) => {
    const { category: cat, phase, level = 0, segment = 0 } = node.userData || {};
    // glTF multi-primitive mesh children may carry no extras. Reset them too.
    let visible = true;
    if (cat === 'tower') {
      if (['slab', 'columns', 'beams'].includes(phase)) {
        visible = p >= 0.18 + 0.62 / 20 * (level + ({ slab: 0, columns: 0.25, beams: 0.6 }[phase]));
      } else visible = phase === 'greenery' ? p >= 0.93 + level / 20 * 0.035 : level < finished;
    } else if (cat === 'base') {
      visible = p >= ({ structure: 0.16, finish: 0.86, glass: 0.88, greenery: 0.95 }[phase] ?? 0.18);
    } else if (cat === 'roof') {
      visible = p >= ({ structure: 0.81, finish: 0.91, greenery: 0.96 }[phase] ?? 0.91);
    } else if (cat === 'foundation') visible = p >= 0.055;
    else if (cat === 'groundslab') visible = p >= 0.14;
    else if (cat === 'backfill') visible = p >= 0.20 && p < 0.96;
    else if (cat === 'finalpaving') visible = p >= 0.96;
    else if (cat === 'site') visible = p < 0.96;
    else if (cat?.startsWith('crane')) {
      visible = p < 0.97;
      if (cat === 'crane_mast') visible = visible && segment * 3 < craneHeight;
      else if (cat === 'crane_jib') {
        node.position.y = craneHeight;
        node.rotation.set(0, Math.PI / 10 + Math.sin(p * Math.PI * 11) * 0.65, 0);
      } else if (['crane_trolley', 'crane_cable', 'crane_hook', 'crane_load'].includes(cat)) {
        node.position.x = trolleyX;
        if (cat === 'crane_cable') {
          node.position.y = -cableLength / 2;
          node.scale.y = cableLength / 20;
        } else if (cat === 'crane_hook') node.position.y = -cableLength;
        else if (cat === 'crane_load') { node.position.y = -cableLength - 0.8; visible = visible && p < 0.90; }
      }
    } else if (cat === 'active_deck') node.position.y = deckY;
    else if (cat === 'working' || cat === 'workingperson') visible = p >= 0.18 && p < 0.85;
    node.visible = visible;
  });
  return { progress: p, structureFloors: p >= 0.18 ? Math.max(0, Math.min(20, Math.floor(build * 20) + 1)) : 0,
    finishedFloors: finished, craneHeight, phase: p < 0.18 ? 'foundation' : p < 0.8 ? 'structure' : p < 0.96 ? 'finishing' : 'complete' };
}
