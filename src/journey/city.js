import * as THREE from 'three';
export function buildCity(quality) {
  const count = quality === 'low' ? 420 : quality === 'medium' ? 650 : quality === 'ultra' ? 1500 : 1000;
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8e948c, roughness: 0.78, metalness: 0.03 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTech = {value:0};
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vObjN; varying float vSeed;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vObjN = normal; vSeed = instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071;`);
    sh.fragmentShader = 'uniform float uTech; varying vec3 vWP; varying vec3 vObjN; varying float vSeed;\nfloat ch(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float hd = ch(floor(gl_FragCoord.xy));
        if (uTech > 0.01 && hd < uTech * 1.02) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (abs(vObjN.y) < 0.5) {
          float seed = floor(vSeed + 0.5);
          float along = abs(vObjN.x) > 0.5 ? vWP.z : vWP.x;
          float wv = 2.2 + fract(seed * 7.3) * 2.6;               // largura do módulo varia por prédio
          vec2 cell = vec2(along / wv, vWP.y / 3.2);
          vec2 f = fract(cell);
          float band = smoothstep(0.0, 0.08, f.y) * smoothstep(0.24, 0.16, f.y); // laje aparente
          diffuseColor.rgb *= 1.0 - band * 0.25;
          vec2 fw = fwidth(cell);
          float far = smoothstep(0.18, 0.45, max(fw.x, fw.y)); // longe: média do padrão (sem serrilhado)
          vec2 aa = fw * 1.5;
          float win = smoothstep(0.18 - aa.x, 0.18 + aa.x, f.x) * smoothstep(0.86 + aa.x, 0.86 - aa.x, f.x) * smoothstep(0.22 - aa.y, 0.22 + aa.y, f.y) * smoothstep(0.8 + aa.y, 0.8 - aa.y, f.y);
          float r = ch(floor(cell) + seed);
          float lit = step(0.84 + fract(seed * 3.1) * 0.12, r) * win;
          win = mix(win, 0.45, far); lit = mix(lit, 0.13, far);
          vec3 gl = mix(vec3(0.10,0.12,0.15), vec3(0.42,0.38,0.40), smoothstep(0.0, 1.0, f.y) * 0.5 + fract(seed * 7.3) * 0.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, gl, win * 0.85);
          totalEmissiveRadiance += vec3(1.0, 0.66, 0.36) * lit * (0.25 + 0.3 * fract(r * 13.0)) * (1.0 - uTech);
        }`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const col = new THREE.Color();
  let rnd = 1234567;
  const R = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  let i = 0, guard = 0;const occupied=new Set();
  while (i < count && guard++ < count * 20) {
    const ang = R() * Math.PI * 2;
    const dist = i<18?65+R()*100:185 + Math.pow(R(), 0.8) * 1000;
    let x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    // alinha à malha de quadras de 120 m, deixando as ruas livres
    const bx = Math.floor(x / 120), bz = Math.floor(z / 120);
    const lx = ((x % 60) + 60) % 60, lz = ((z % 60) + 60) % 60;
    if ((lx>19&&lx<51)||(lz>19&&lz<51)) continue;
    x=Math.round(x/60)*60;z=Math.round(z/60)*60;const key=x+':'+z;if(occupied.has(key)||(x===0&&z===0))continue;occupied.add(key);x+=(R()-.5)*6;z+=(R()-.5)*6;
    if (Math.abs(bx) < 1 && Math.abs(bz) < 1 && Math.hypot(x, z) < 60) continue;
    const w = 12 + R() * 13, d = 12 + R() * 13;
    let h = 12 + Math.pow(R(), 2.6) * 68;
    if (R() < 0.04) h = 80 + R() * 25;
    if (dist < 260) h = Math.min(h, 14 + R() * 26); // vizinhança baixa: o ÁUREA domina
    if (dist<160) h=7+R()*12;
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

