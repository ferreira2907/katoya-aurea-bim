// Céu de fim de tarde, sol, cidade instanciada (São Paulo fictícia) e chão urbano.
import * as THREE from 'three';
import { U } from './builder.js';

export const SUN_DIR = new THREE.Vector3(-0.62, 0.16, -0.77).normalize();
const TECH_BG = new THREE.Color('#1d1e20');
const DUSK_FOG = new THREE.Color('#c99a7c');

export function buildSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN_DIR }, uTech: U.uTech },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 uSun; uniform float uTech;
      void main(){
        float h = vDir.y;
        vec3 top = vec3(0.10, 0.16, 0.32);
        vec3 mid = vec3(0.55, 0.45, 0.52);
        vec3 hor = vec3(1.00, 0.52, 0.26);
        vec3 col = mix(hor, mid, smoothstep(0.0, 0.18, h));
        col = mix(col, top, smoothstep(0.15, 0.75, h));
        col = mix(col, vec3(0.35,0.30,0.30), smoothstep(0.0, -0.2, h));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        col += vec3(1.0, 0.5, 0.2) * pow(s, 6.0) * 0.8;
        col += vec3(1.0, 0.6, 0.3) * pow(s, 40.0) * 0.8;
        col += vec3(1.0, 0.80, 0.55) * pow(s, 400.0) * 6.0;
        vec3 tech = mix(vec3(0.115,0.118,0.125), vec3(0.18,0.18,0.19), smoothstep(-0.2, 0.6, h));
        col = mix(col, tech, uTech);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/** mapa de ambiente para reflexos (vidros e mármore refletem o pôr do sol) */
export function buildEnvMap(renderer) {
  const scene = new THREE.Scene();
  const sky = buildSky();
  scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const prev = U.uTech.value; U.uTech.value = 0;
  const rt = pm.fromScene(scene, 0.02, 1, 5000);
  U.uTech.value = prev;
  pm.dispose(); sky.geometry.dispose(); sky.material.dispose();
  return rt.texture;
}

export function buildLights(quality) {
  const g = new THREE.Group();
  const sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.74, 0.5), 3.4);
  sun.position.copy(SUN_DIR).multiplyScalar(220);
  sun.target.position.set(0, 25, 0);
  if (quality !== 'low') {
    sun.castShadow = true;
    const s = quality === 'ultra' ? 4096 : quality === 'medium' ? 1024 : 2048;
    sun.shadow.mapSize.set(s, s);
    const c = sun.shadow.camera; c.left = -70; c.right = 70; c.top = 95; c.bottom = -40; c.near = 60; c.far = 420;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  }
  const hemi = new THREE.HemisphereLight(new THREE.Color('#9fb0d0'), new THREE.Color('#6d5240'), 0.9);
  g.add(sun, sun.target, hemi);
  return { group: g, sun, hemi };
}

/** cidade: um InstancedMesh com janelas procedurais (acesas ao entardecer) */
export function buildCity(quality) {
  const count = quality === 'low' ? 420 : quality === 'medium' ? 650 : quality === 'ultra' ? 1500 : 1000;
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.15 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTech = U.uTech;
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vObjN; varying float vSeed;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vObjN = normal; vSeed = instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071;`);
    sh.fragmentShader = 'uniform float uTech; varying vec3 vWP; varying vec3 vObjN; varying float vSeed;\nfloat ch(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float hd = ch(floor(gl_FragCoord.xy));
        if (uTech > 0.01 && hd < uTech * 1.02) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (abs(vObjN.y) < 0.5) {
          float along = abs(vObjN.x) > 0.5 ? vWP.z : vWP.x;
          float wv = 2.2 + fract(vSeed * 7.3) * 2.6;               // largura do módulo varia por prédio
          vec2 cell = vec2(along / wv, vWP.y / 3.2);
          vec2 f = fract(cell);
          float band = smoothstep(0.0, 0.08, f.y) * smoothstep(0.24, 0.16, f.y); // laje aparente
          diffuseColor.rgb *= 1.0 - band * 0.25;
          vec2 fw = fwidth(cell);
          float far = smoothstep(0.18, 0.45, max(fw.x, fw.y)); // longe: média do padrão (sem serrilhado)
          vec2 aa = fw * 1.5;
          float win = smoothstep(0.18 - aa.x, 0.18 + aa.x, f.x) * smoothstep(0.86 + aa.x, 0.86 - aa.x, f.x) * smoothstep(0.22 - aa.y, 0.22 + aa.y, f.y) * smoothstep(0.8 + aa.y, 0.8 - aa.y, f.y);
          float r = ch(floor(cell) + vSeed);
          float lit = step(0.84 + fract(vSeed * 3.1) * 0.12, r) * win;
          win = mix(win, 0.45, far); lit = mix(lit, 0.13, far);
          vec3 gl = mix(vec3(0.10,0.12,0.15), vec3(0.42,0.38,0.40), smoothstep(0.0, 1.0, f.y) * 0.5 + fract(vSeed * 7.3) * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, gl, win * 0.85);
          totalEmissiveRadiance += vec3(1.0, 0.66, 0.36) * lit * (0.25 + 0.3 * fract(r * 13.0)) * (1.0 - uTech);
        }`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let rnd = 1234567;
  const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  let i = 0, guard = 0;
  while (i < count && guard++ < count * 20) {
    const ang = R() * Math.PI * 2;
    const dist = 110 + Math.pow(R(), 0.8) * 1400;
    let x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    // alinha à malha de quadras de 120 m, deixando as ruas livres
    const bx = Math.floor(x / 120), bz = Math.floor(z / 120);
    const lx = ((x % 120) + 120) % 120, lz = ((z % 120) + 120) % 120;
    if (lx < 16 || lz < 16 || lx > 112 || lz > 112) continue;
    if (Math.abs(bx) < 1 && Math.abs(bz) < 1 && Math.hypot(x, z) < 60) continue;
    const w = 14 + R() * 20, d = 14 + R() * 20;
    let h = 12 + Math.pow(R(), 2.6) * 120;
    if (R() < 0.04) h = 140 + R() * 70;
    if (dist < 260) h = Math.min(h, 14 + R() * 26); // vizinhança baixa: o ÁUREA domina
    s.set(w, h, d); p.set(x, 0, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);
    m4.compose(p, q, s); mesh.setMatrixAt(i, m4);
    const t = R();
    col.setRGB(0.55 + t * 0.25, 0.53 + t * 0.22, 0.5 + t * 0.2);
    mesh.setColorAt(i, col);
    i++;
  }
  mesh.count = i;
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.computeBoundingSphere();
  return mesh;
}

/** chão urbano (com recorte para o terreno) e árvores de calçada */
export function buildGround(tex, quality) {
  const g = new THREE.Group();
  const t = tex.cityGround.clone(); t.needsUpdate = true;
  t.repeat.set(1 / 120, 1 / 120); t.offset.set(0, 0);
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTech = U.uTech;
    sh.fragmentShader = 'uniform float uTech;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.115,0.118,0.125), uTech);`);
  };
  // anel em volta da área do terreno (x ±24, z ±20)
  const S = 6000, X = 24, Z = 20;
  const parts = [
    [-S, -S, S, -Z], [-S, Z, S, S], [-S, -Z, -X, Z], [X, -Z, S, Z],
  ];
  const geos = parts.map(([x0, z0, x1, z1]) => {
    const pg = new THREE.PlaneGeometry(x1 - x0, z1 - z0); pg.rotateX(-Math.PI / 2);
    pg.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const uv = pg.attributes.uv, pos = pg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + 60, -pos.getZ(i) + 60);
    return pg;
  });
  for (const pg of geos) {
    const m = new THREE.Mesh(pg, mat); m.receiveShadow = true; g.add(m);
  }
  // árvores de calçada (instanciadas)
  const n = quality === 'low' ? 80 : 220;
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#5d6e3d', roughness: 0.9 }), n);
  const m4 = new THREE.Matrix4(); let k = 0; let rnd = 99;
  const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n * 3 && k < n; i++) {
    const along = (R() - 0.5) * 900, side = R() < 0.5 ? 1 : -1;
    const road = Math.round((R() - 0.5) * 8) * 120;
    const horiz = R() < 0.5;
    const off = road + (side > 0 ? 3 : 15) + (R() - 0.5);
    let x = horiz ? along : off, z = horiz ? off : along;
    if (Math.abs(x) < 30 && Math.abs(z) < 26) continue;
    if (z > 20 && z < 140 && Math.abs(x) < 70) continue; // livre na abertura
    const s = 1.8 + R() * 1.6;
    m4.makeScale(s, s * 0.9, s).setPosition(x, 3 + s * 0.6, z);
    crown.setMatrixAt(k++, m4);
  }
  crown.count = k; crown.castShadow = quality !== 'low';
  crown.computeBoundingSphere();
  g.add(crown);
  g.userData.techFade = [crown];
  return g;
}

export function applyAtmosphere(scene, tech) {
  scene.fog.color.copy(DUSK_FOG).lerp(TECH_BG, tech);
  scene.fog.density = 0.0019 * (1 - tech) + 0.0004 * tech;
}
