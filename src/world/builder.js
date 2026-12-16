// Gerador de geometria "BIM": cada elemento (pilar, viga, laje, vidro, móvel)
// vira caixas fundidas numa única malha por material. Cada vértice carrega
// a janela de revelação do elemento (aAnim) e o canal de progresso (aChan),
// e a GPU decide o que aparece. Resultado: o prédio inteiro custa ~1 draw call
// por material e zero trabalho de CPU por quadro durante a construção.
import * as THREE from 'three';

export const CH = {
  ALWAYS: 0, PLAN: 1, GHOST: 2, EXCAV: 3, GARAGE: 4, BUILD: 5, FINISH: 6, CUTSOIL: 7,
  LANDSCAPE: 8, LOBBY: 9, APT: 10, MEP: 11, CLASH: 12,
};
export const NCH = 16;

// uniforms compartilhados por todos os materiais
export const U = {
  uChan: { value: new Float32Array(NCH).fill(0) },
  uTech: { value: 0 },
  uHighlight: { value: 1 },
  uTime: { value: 0 },
};
U.uChan.value[CH.ALWAYS] = 1;

// plano de corte (garagem). Fica longe quando não está em uso: nada recompila.
export const CUT_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e5);

const ANIM_ALWAYS = { chan: CH.ALWAYS, start: -1, end: 0, base: 0, mode: 1 };
const tmpV = new THREE.Vector3();
const tmpN = new THREE.Vector3();

export class GeoBuilder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.a = []; this.c = []; this.idx = []; this.col = null; }
  get count() { return this.p.length / 3; }

  /** caixa alinhada (ou girada em y/x) — centro, dimensões, animação */
  box(cx, cy, cz, sx, sy, sz, anim = ANIM_ALWAYS, opt = {}) {
    const { rotY = 0, rotX = 0, uvs = 1, lines = null, color = null } = opt;
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const q = (rotY || rotX) ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, 0, 'YXZ')) : null;
    const faces = [
      [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]],
      [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]],
      [[0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]],
      [[0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]],
      [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
      [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
    ];
    const A = anim;
    for (const [nrm, quad] of faces) {
      const base = this.count;
      tmpN.set(nrm[0], nrm[1], nrm[2]); if (q) tmpN.applyQuaternion(q);
      for (const [x, y, z] of quad) {
        const wx = cx + x, wy = cy + y, wz = cz + z; // uv em coordenadas de mundo (texturas contínuas)
        let u, v;
        if (nrm[0]) { u = wz; v = wy; } else if (nrm[1]) { u = wx; v = wz; } else { u = wx; v = wy; }
        tmpV.set(x, y, z); if (q) tmpV.applyQuaternion(q);
        this.p.push(cx + tmpV.x, cy + tmpV.y, cz + tmpV.z);
        this.n.push(tmpN.x, tmpN.y, tmpN.z);
        this.uv.push(u / uvs, v / uvs);
        this.a.push(A.start, A.end, A.base ?? cy - hy, A.mode ?? 0);
        this.c.push(A.chan);
        if (color) { (this.col ||= []).push(color[0], color[1], color[2]); }
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    if (lines) {
      const cs = [];
      for (const sx2 of [-hx, hx]) for (const sy2 of [-hy, hy]) for (const sz2 of [-hz, hz]) {
        tmpV.set(sx2, sy2, sz2); if (q) tmpV.applyQuaternion(q);
        cs.push([cx + tmpV.x, cy + tmpV.y, cz + tmpV.z]);
      }
      const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (const [i, j] of E) lines.seg(cs[i], cs[j], A);
    }
    return this;
  }

  /** cilindro vertical (estacas, vasos, banquetas) */
  cyl(cx, y0, cz, r, h, seg = 10, anim = ANIM_ALWAYS, opt = {}) {
    const { r2 = r, uvs = 1, color = null } = opt;
    const A = anim;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const base = this.count;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const pts = [[c0 * r, y0, s0 * r, c0, s0], [c1 * r, y0, s1 * r, c1, s1], [c1 * r2, y0 + h, s1 * r2, c1, s1], [c0 * r2, y0 + h, s0 * r2, c0, s0]];
      for (const [x, y, z, nx, nz] of pts) {
        this.p.push(cx + x, y, cz + z); this.n.push(nx, 0, nz);
        this.uv.push(((i / seg) * Math.PI * 2 * r) / uvs, y / uvs);
        this.a.push(A.start, A.end, A.base ?? y0, A.mode ?? 0); this.c.push(A.chan);
        if (color) (this.col ||= []).push(...color);
      }
      this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      // tampa
      const tb = this.count;
      for (const [x, z] of [[0, 0], [c1 * r2, s1 * r2], [c0 * r2, s0 * r2]]) {
        this.p.push(cx + x, y0 + h, cz + z); this.n.push(0, 1, 0); this.uv.push(x / uvs, z / uvs);
        this.a.push(A.start, A.end, A.base ?? y0, A.mode ?? 0); this.c.push(A.chan);
        if (color) (this.col ||= []).push(...color);
      }
      this.idx.push(tb, tb + 1, tb + 2);
    }
    return this;
  }

  /** esfera achatada low-poly (folhagem, luminárias) */
  blob(cx, cy, cz, rx, ry, rz, anim = ANIM_ALWAYS, opt = {}) {
    const g = new THREE.IcosahedronGeometry(1, opt.detail ?? 1);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const base = this.count;
    const A = anim;
    const jitter = opt.jitter ?? 0.12;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const j = 1 + (Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + cx) * 0.5) * jitter;
      this.p.push(cx + x * rx * j, cy + y * ry * j, cz + z * rz * j);
      if (opt.smooth) { const l = Math.hypot(x, y, z) || 1; this.n.push(x / l, y / l, z / l); } else this.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.uv.push(x, y);
      this.a.push(A.start, A.end, A.base ?? cy - ry, A.mode ?? 1); this.c.push(A.chan);
      if (opt.color) (this.col ||= []).push(...opt.color);
    }
    for (let i = 0; i < pos.count; i++) this.idx.push(base + i);
    g.dispose();
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aAnim', new THREE.Float32BufferAttribute(this.a, 4));
    g.setAttribute('aChan', new THREE.Float32BufferAttribute(this.c, 1));
    if (this.col && this.col.length === this.p.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  mesh(material, { shadow = true, receive = true } = {}) {
    if (!this.count) return null;
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = shadow; m.receiveShadow = receive;
    if (shadow) m.customDepthMaterial = depthFor(material);
    m.matrixAutoUpdate = false; m.updateMatrix();
    return m;
  }
}

export class LineBuilder {
  constructor(color = [0.91, 0.85, 0.72]) { this.p = []; this.a = []; this.c = []; this.col = []; this.color = color; }
  seg(p0, p1, anim = ANIM_ALWAYS, color = this.color) {
    for (const p of [p0, p1]) {
      this.p.push(p[0], p[1], p[2]);
      this.a.push(anim.start, anim.end, anim.base ?? 0, anim.mode ?? 1);
      this.c.push(anim.chan); this.col.push(...color);
    }
    return this;
  }
  rect(x0, z0, x1, z1, y, anim, color) {
    this.seg([x0, y, z0], [x1, y, z0], anim, color); this.seg([x1, y, z0], [x1, y, z1], anim, color);
    this.seg([x1, y, z1], [x0, y, z1], anim, color); this.seg([x0, y, z1], [x0, y, z0], anim, color);
    return this;
  }
  lines(opacity = 1) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aAnim', new THREE.Float32BufferAttribute(this.a, 4));
    g.setAttribute('aChan', new THREE.Float32BufferAttribute(this.c, 1));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.LineSegments(g, lineMaterial(opacity));
    m.matrixAutoUpdate = false; m.updateMatrix();
    m.renderOrder = 5;
    return m;
  }
}

/* ───────────── shaders ───────────── */

const VERT_PARS = /* glsl */ `
attribute vec4 aAnim;
attribute float aChan;
uniform float uChan[${NCH}];
varying float vReveal;
varying float vMode;
`;
const VERT_MAIN = /* glsl */ `
{
  float ch = uChan[int(aChan + 0.5)];
  float dn = aAnim.y - aAnim.x; dn = abs(dn) < 1e-4 ? 1e-4 : dn;
  float t = clamp((ch - aAnim.x) / dn, 0.0, 1.0);
  float te = t * t * (3.0 - 2.0 * t);
  int md = int(aAnim.w + 0.5);
  if (md == 0) transformed.y = aAnim.z + (transformed.y - aAnim.z) * max(te, 1e-4);
  else if (md == 2) transformed.y += (1.0 - te) * 2.6;
  else if (md == 3) transformed.y = aAnim.z + (transformed.y - aAnim.z) * te;
  vReveal = t;
  vMode = aAnim.w;
}
`;
const FRAG_PARS = /* glsl */ `
varying float vReveal;
varying float vMode;
uniform float uTech;
uniform float uHighlight;
uniform float uTechMix;
uniform vec3 uPoche;
float rvHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;
const FRAG_DISCARD = /* glsl */ `
if (vReveal <= 0.0) discard;
if (vMode > 0.5 && vMode < 2.5 && vReveal < 1.0 && rvHash(floor(gl_FragCoord.xy)) > vReveal) discard;
`;

const depthCache = new WeakMap();

/** injeta revelação, realce BIM, modo técnico e poché de corte num material padrão */
export function patchMaterial(mat, { techMix = 0.65, poche = null, highlight = true } = {}) {
  mat.clippingPlanes = [CUT_PLANE];
  if (poche) mat.side = THREE.DoubleSide;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uChan = U.uChan;
    sh.uniforms.uTech = U.uTech;
    sh.uniforms.uHighlight = highlight ? U.uHighlight : { value: 0 };
    sh.uniforms.uTechMix = { value: techMix };
    sh.uniforms.uPoche = { value: new THREE.Color(poche || '#000') };
    sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
    let f = FRAG_PARS + sh.fragmentShader;
    f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FRAG_DISCARD);
    f = f.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.79, 0.77), uTech * uTechMix);');
    f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float fresh = (vReveal > 0.0 && vReveal < 1.0) ? (1.0 - vReveal) : 0.0;
      totalEmissiveRadiance += vec3(1.0, 0.78, 0.45) * fresh * uHighlight * 1.4;`);
    if (poche) {
      f = f.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (!gl_FrontFacing) gl_FragColor = vec4(uPoche, 1.0);`);
    }
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'rv' + (poche ? 'p' : '') + (highlight ? 'h' : '') + techMix;
  return mat;
}

export function depthFor(mat) {
  if (depthCache.has(mat)) return depthCache.get(mat);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.clippingPlanes = [CUT_PLANE];
  d.onBeforeCompile = (sh) => {
    sh.uniforms.uChan = U.uChan;
    sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
    sh.fragmentShader = 'varying float vReveal; varying float vMode;\nfloat rvHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
      sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FRAG_DISCARD);
  };
  d.customProgramCacheKey = () => 'rvdepth';
  depthCache.set(mat, d);
  return d;
}

/** material de linhas BIM (desenho técnico, eixos, disciplinas) */
export function lineMaterial(opacity = 1) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, clipping: true, vertexColors: true,
    uniforms: { uChan: U.uChan, uOpacity: { value: opacity }, uTime: U.uTime },
    vertexShader: /* glsl */ `
      #include <clipping_planes_pars_vertex>
      ${VERT_PARS}
      varying vec3 vCol;
      void main(){
        vec3 transformed = position;
        ${VERT_MAIN}
        vCol = color;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <clipping_planes_pars_fragment>
      varying float vReveal; varying float vMode; varying vec3 vCol;
      uniform float uOpacity;
      void main(){
        #include <clipping_planes_fragment>
        if (vReveal <= 0.0) discard;
        float a = uOpacity * (vMode > 0.5 && vMode < 2.5 ? vReveal : 1.0);
        gl_FragColor = vec4(vCol, a);
        #include <colorspace_fragment>
      }`,
  });
  m.clippingPlanes = [CUT_PLANE];
  return m;
}
