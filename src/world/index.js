// Orquestra a cena 3D: constrói tudo no carregamento (em etapas, sem tarefa longa),
// pré-compila shaders e envia texturas à GPU, e a cada quadro só ajusta uniforms
// e a câmera a partir de p. Nada é criado nem destruído durante a rolagem.
import * as THREE from 'three';
import { U, CH, CUT_PLANE } from './builder.js';
import { buildTextures } from './textures.js';
import { buildMaterials } from './materials.js';
import { buildSky, buildEnvMap, buildLights, buildCity, buildGround, applyAtmosphere } from './environment.js';
import { buildBuilding, BUILD_WINDOW } from './building.js';
import { loadAssets, applyTextures } from './assets.js';
import { buildLobby, buildElevator, buildApartment } from './interiors.js';
import { sampleCamera, elevatorState } from './camera-path.js';
import { local, remap, smooth, lerp, at, window01 } from '../core/timeline.js';
import { floorBase, FLOORS, LOBBY_H, VISIT_FLOOR, PLATE } from '../data/layout.js';

const yieldFrame = () => new Promise((r) => setTimeout(r, 0));

export class World {
  constructor(renderer, quality) {
    this.renderer = renderer; this.quality = quality;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xc99a7c, 0.0011);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.08, 6000);
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
    this.state = { p: -1, floor: 0, cabFloor: 0, build: 0, clash: new THREE.Vector3(2, floorBase(10) - 0.75, 4.75) };
    this.lastChan = new Float32Array(16).fill(-1);
  }

  async build(onProgress = () => {}) {
    const q = this.quality;
    const assetsP = q === 'low' || /noassets/.test(location.search) ? Promise.resolve(null) : loadAssets(this.renderer, q);
    const tex = await buildTextures(q, (f) => onProgress(f * 0.35));
    const A = (this.assets = await assetsP);
    const env = (A && A.env) || buildEnvMap(this.renderer);
    this.scene.environment = null; // reflexos só onde importa (vidro, mármore)
    const M = (this.M = buildMaterials(tex, env));
    applyTextures(M, A);
    onProgress(0.4); await yieldFrame();
    this.sky = buildSky(); this.scene.add(this.sky);
    this.lights = buildLights(q); this.scene.add(this.lights.group);
    this.city = buildCity(q); this.scene.add(this.city);
    this.ground = buildGround(tex, q); this.scene.add(this.ground);
    onProgress(0.5); await yieldFrame();
    this.bld = buildBuilding(M, q); this.scene.add(this.bld.group);
    onProgress(0.7); await yieldFrame();
    this.lobby = buildLobby(M); this.scene.add(this.lobby.group);
    this.cab = buildElevator(M); this.scene.add(this.cab.group);
    this.apt = buildApartment(M, A); this.scene.add(this.apt.group);
    // 3 luzes pontuais fixas na raiz da cena, reposicionadas por ambiente.
    // A contagem nunca muda (mudar recompila todos os shaders e trava a rolagem).
    this.pool = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffc690, 0, 12, 2); this.scene.add(l); return l; });
    onProgress(0.8); await yieldFrame();
    this.textures = tex;
    await this.warmUp();
    onProgress(1);
  }

  /** envia texturas e compila TODOS os programas (inclusive sombras) antes da rolagem */
  async warmUp() {
    const r = this.renderer;
    for (const t of Object.values(this.textures)) r.initTexture(t);
    const seen = new Set();
    this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k] && !seen.has(m[k])) { seen.add(m[k]); r.initTexture(m[k]); } });
    U.uChan.value.fill(1); U.uTech.value = 0.5;
    const vis = [];
    this.scene.traverse((o) => { if (!o.visible) { vis.push(o); o.visible = true; } });
    this.camera.position.set(30, 30, 80); this.camera.lookAt(0, 20, 0); this.camera.updateMatrixWorld();
    try { if (r.compileAsync) await r.compileAsync(this.scene, this.camera); } catch (e) { /* segue com a renderização de aquecimento */ }
    // renderiza na própria tela (coberta pelo carregador): compila as variantes reais
    // (tone mapping, espaço de cor, sombras) e não variantes de render target
    const draw = () => (this.renderFn ? this.renderFn() : r.render(this.scene, this.camera));
    r.shadowMap.needsUpdate = true; draw();
    for (const [pos, look] of [[[9, floorBase(VISIT_FLOOR) + 1.6, 4], [0, floorBase(VISIT_FLOOR) + 1, 6]], [[4, 1.7, 4], [11, 1.7, -1]], [[24, -3, 36], [0, -4, 0]]]) {
      this.camera.position.set(...pos); this.camera.lookAt(...look); this.camera.updateMatrixWorld();
      r.shadowMap.needsUpdate = true; draw();
    }
    for (const o of vis) o.visible = false;
    this.programsAfterWarmup = r.info.programs.length;
    U.uChan.value.fill(0); U.uChan.value[CH.ALWAYS] = 1;
    this.state.p = -1;
  }

  setSize(w, h) {
    this.camera.aspect = w / h;
    this.aspectFov = w / h < 1 ? Math.min(1.75, 1 / (w / h) * 0.82) : 1; // celular em pé: mantém o enquadramento horizontal
    this.camera.updateProjectionMatrix();
  }

  /** aplica o estado de p. Retorna true se algo mudou e o quadro precisa ser desenhado. */
  update(p) {
    if (p === this.state.p) return false;
    this.state.p = p;
    const C = U.uChan.value;
    const lb = local(p, 'bim'), lg = local(p, 'garagem'), lc = local(p, 'construcao');
    const lf = local(p, 'final'), le = local(p, 'entrada'), lv = local(p, 'elevador'), la = local(p, 'apto');

    // canais BIM
    C[CH.PLAN] = remap(lb, 0.08, 0.62);
    C[CH.GHOST] = remap(lb, 0.55, 1.0);
    C[CH.GARAGE] = remap(lg, 0.05, 0.86);
    C[CH.EXCAV] = remap(C[CH.GARAGE], 0.12, 0.38);
    C[CH.BUILD] = remap(lc, 0.02, 0.86);
    C[CH.FINISH] = remap(lf, 0.0, 0.72);
    C[CH.LANDSCAPE] = remap(lf, 0.35, 0.9);
    const tech = smooth(remap(lb, 0.0, 0.3)) * (1 - smooth(remap(p, at('construcao', 0.84), at('final', 0.16))));
    U.uTech.value = tech;
    U.uHighlight.value = 1 - remap(p, at('construcao', 0.9), at('final', 0.05));
    applyAtmosphere(this.scene, tech);
    this.lights.hemi.intensity = lerp(0.9, 1.6, tech);
    this.lights.sun.intensity = lerp(3.4, 2.0, tech);

    // corte 3D da garagem: o plano varre a cena e depois sai
    const cutIn = smooth(remap(lg, 0.08, 0.3)), cutOut = smooth(remap(lg, 0.84, 1));
    CUT_PLANE.constant = lg > 0 && lg < 1 ? lerp(40, 13.6, cutIn * (1 - cutOut)) : 1e5;

    // linhas técnicas
    const L = this.bld.lines;
    const setOp = (l, o) => { if (!l) return; l.material.uniforms.uOpacity.value = o; l.visible = o > 0.003; };
    const planOp = Math.min(1, C[CH.PLAN] * 3) * (1 - remap(lg, 0.2, 0.5));
    setOp(L.plan, planOp * 0.95);
    setOp(L.ghost, C[CH.GHOST] > 0 ? 0.3 * (1 - remap(lc, 0.5, 0.9)) : 0);
    const structOp = (lg > 0 ? 1 : 0) * (1 - remap(p, at('construcao', 0.85), at('final', 0.2)));
    setOp(L.struct, structOp * 0.7);
    setOp(L.arch, structOp * 0.35);
    // disciplinas: cada uma ganha destaque na sua vez
    const disc = (a, b) => (C[CH.BUILD] > 0 ? 0.22 + 0.78 * window01(lc, a, b, 0.05) : 0) * (1 - remap(lc, 0.86, 0.96));
    setOp(L.hidr, disc(0.34, 0.52)); setOp(L.elet, disc(0.48, 0.64)); setOp(L.clim, disc(0.6, 0.76));
    for (const m of this.bld.labelGroup.children) m.material.opacity = remap(C[CH.PLAN], m.userData.at, m.userData.at + 0.08) * (1 - remap(lg, 0.15, 0.4));
    this.bld.labelGroup.visible = planOp > 0;

    // cidade e chão some no "espaço do modelo"
    this.ground.visible = tech < 0.995;

    // lobby, elevador e apartamento
    const { cabY, doors, floor } = elevatorState(lv);
    this.cab.group.position.y = p < at('elevador', 0) ? 0 : cabY;
    for (const d of this.cab.doors) d.position.z = this.cab.cz + d.userData.s * (0.275 + doors * 0.5);
    const lobbyDoor = smooth(remap(le, 0.6, 0.76));
    for (const d of this.lobby.doors) d.position.x = -0.25 + d.userData.s * (0.975 + lobbyDoor * 1.85);
    this.apt.pivot.rotation.y = -smooth(remap(la, 0.08, 0.22)) * 1.45;
    const slide = smooth(remap(la, 0.68, 0.82));
    this.apt.slides.forEach((m, i) => (m.position.x = m.userData.x0 + slide * (2.9 - i * 1.4)));
    const inLobby = p > at('final', 0.9) && (p < at('elevador', 0.6));
    const inApt = p > at('elevador', 0.55);
    this.lobby.group.visible = inLobby;
    this.apt.group.visible = inApt;
    this.cab.group.visible = p > at('final', 0.9) || inApt;
    const AB = floorBase(VISIT_FLOOR);
    const [L0, L1, L2] = this.pool;
    if (inApt) {
      L0.position.set(6, AB + 2.6, 4.5); L0.intensity = 26; L0.distance = 11;
      L1.position.set(-4.5, AB + 2.5, 4.6); L1.intensity = 34; L1.distance = 12;
      if (la < 0.3) { L2.position.set(9.8, AB + 2.5, -1.2); L2.intensity = 10; L2.distance = 6; }
      else { L2.position.set(-8.5, AB + 2.4, 4.4); L2.intensity = 16; L2.distance = 8; }
    } else if (inLobby) {
      L0.position.set(2, 5.2, 1); L0.intensity = cabY < 12 ? 60 : 0; L0.distance = 16;
      L1.position.set(-6, 4.5, 4); L1.intensity = cabY < 12 ? 40 : 0; L1.distance = 14;
      L2.position.set(12.8, this.cab.group.position.y + 2.45, -1.25); L2.intensity = 8; L2.distance = 5;
    } else if (this.cab.group.visible && p > at('elevador', 0)) {
      L0.intensity = 0; L1.intensity = 0;
      L2.position.set(12.8, cabY + 2.45, -1.25); L2.intensity = 8; L2.distance = 5;
    } else { L0.intensity = L1.intensity = L2.intensity = 0; }
    this.state.cabFloor = floor; this.state.cabY = cabY;

    // câmera
    const fov = sampleCamera(p, this.camPos, this.camLook);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    const f = fov * (this.aspectFov || 1);
    if (Math.abs(this.camera.fov - f) > 0.01) { this.camera.fov = f; this.camera.updateProjectionMatrix(); }
    // perto do chão e por dentro: near menor; no alto: near maior (menos z-fighting)
    const near = this.camPos.y > 40 && !inApt ? 0.5 : 0.06;
    if (this.camera.near !== near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }

    // sombras: só recalcula quando o modelo muda de forma
    let changed = false;
    for (let i = 0; i < 16; i++) if (Math.abs(C[i] - this.lastChan[i]) > 1e-4) { changed = true; this.lastChan[i] = C[i]; }
    // sombras: no máximo 1 recálculo a cada 3 quadros enquanto o modelo muda (+1 final quando para)
    this._shadowDirty = this._shadowDirty || changed || CUT_PLANE.constant < 1e4;
    this._shadowTick = (this._shadowTick || 0) + 1;
    if (this._shadowDirty && (this._shadowTick >= 3 || !changed)) { this.renderer.shadowMap.needsUpdate = true; this._shadowDirty = changed; this._shadowTick = 0; }

    this.state.build = C[CH.BUILD];
    this.state.floor = Math.min(FLOORS, Math.max(0, Math.floor((C[CH.BUILD] - 0.02) / 0.042)));
    return true;
  }
}
