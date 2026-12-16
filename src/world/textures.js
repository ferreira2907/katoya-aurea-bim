// Texturas procedurais geradas no carregamento (sem downloads).
// Cada uma é desenhada uma vez num canvas e enviada à GPU antes do primeiro quadro.
import * as THREE from 'three';

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const p = period;
  const a = hash(((xi % p) + p) % p, ((yi % p) + p) % p);
  const b = hash((((xi + 1) % p) + p) % p, ((yi % p) + p) % p);
  const c = hash(((xi % p) + p) % p, (((yi + 1) % p) + p) % p);
  const d = hash((((xi + 1) % p) + p) % p, (((yi + 1) % p) + p) % p);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// fbm periódico (a textura repete sem emenda)
function fbm(x, y, period, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, period * f); f *= 2; a *= 0.5; }
  return s;
}

function make(size, painter) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  painter(img.data, size);
  ctx.putImageData(img, 0, 0);
  return c;
}

function toTex(canvas, { srgb = true, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);

// concreto aparente: fôrmas de 1,2 × 2,4 m, furos de tirante, manchas suaves
function concrete(d, n) {
  const P = 8;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    let g = 0.62 + (fbm(u * P, v * P, P, 5) - 0.5) * 0.22 + (fbm(u * 2, v * 2, 2, 3) - 0.5) * 0.12;
    const fx = (u * 2) % 1, fy = v % 1; // painel de fôrma (2 por tile em x, 1 em y)
    if (fx < 0.004 || fy < 0.003) g -= 0.1;
    for (const [tx, ty] of [[0.125, 0.25], [0.375, 0.25], [0.125, 0.75], [0.375, 0.75], [0.625, 0.25], [0.875, 0.25], [0.625, 0.75], [0.875, 0.75]]) {
      const dx = u - tx, dy = v - ty; if (dx * dx + dy * dy < 0.00004) g -= 0.22;
    }
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 238); d[i + 1] = clamp(g * 232); d[i + 2] = clamp(g * 224); d[i + 3] = 255;
  }
}

// madeira natural (freijó): veios longos em v
function wood(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const w = fbm(u * 6, v * 1.5, 6, 4);
    const ring = Math.sin((u * 40 + w * 6) * Math.PI) * 0.5 + 0.5;
    const plank = Math.floor(u * 6);
    const tone = 0.86 + hash(plank, 7) * 0.16;
    let g = (0.55 + ring * 0.12 + (fbm(u * 30, v * 4, 30, 2) - 0.5) * 0.15) * tone;
    if ((u * 6) % 1 < 0.012) g *= 0.6;
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 205); d[i + 1] = clamp(g * 142); d[i + 2] = clamp(g * 92); d[i + 3] = 255;
  }
}

// travertino: faixas horizontais com poros
function travertine(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const band = fbm(u * 2, v * 18, 2, 4);
    let g = 0.8 + (band - 0.5) * 0.25;
    const pore = fbm(u * 64, v * 128, 64, 2);
    if (pore > 0.72) g -= (pore - 0.72) * 1.3;
    if ((v * 4) % 1 < 0.004 || (u * 2) % 1 < 0.003) g -= 0.12;
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 236); d[i + 1] = clamp(g * 216); d[i + 2] = clamp(g * 186); d[i + 3] = 255;
  }
}

// mármore branco com veios cinza
function marble(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const t = fbm(u * 3, v * 3, 3, 6);
    const vein = Math.abs(Math.sin((u * 3 + v * 2 + t * 4) * Math.PI));
    let g = 0.93 - Math.pow(1 - vein, 14) * 0.45 - (fbm(u * 8, v * 8, 8, 3) - 0.5) * 0.06;
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 246); d[i + 1] = clamp(g * 243); d[i + 2] = clamp(g * 238); d[i + 3] = 255;
  }
}

// solo em corte (estratos) para o corte da garagem
function soil(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const s = fbm(u * 4, v * 10, 4, 4);
    const layer = Math.floor(v * 5 + s * 1.4);
    const base = [[120, 86, 60], [146, 104, 70], [110, 78, 56], [158, 120, 82], [130, 96, 66]][((layer % 5) + 5) % 5];
    const k = 0.85 + fbm(u * 40, v * 40, 40, 2) * 0.3;
    const i = (y * n + x) * 4;
    d[i] = clamp(base[0] * k); d[i + 1] = clamp(base[1] * k); d[i + 2] = clamp(base[2] * k); d[i + 3] = 255;
  }
}

// piso externo (placas de granito 1 × 1 m por tile 4 × 4)
function paving(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const cx = Math.floor(u * 4), cy = Math.floor(v * 4);
    let g = 0.55 + hash(cx, cy + 11) * 0.08 + (fbm(u * 16, v * 16, 16, 3) - 0.5) * 0.12;
    if ((u * 4) % 1 < 0.01 || (v * 4) % 1 < 0.01) g -= 0.18;
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 220); d[i + 1] = clamp(g * 210); d[i + 2] = clamp(g * 198); d[i + 3] = 255;
  }
}

// quadra urbana: asfalto, calçadas e faixas (tile = 1 quadra de 120 m)
function cityGround(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const road = u < 0.075 || v < 0.075;
    const walk = !road && (u < 0.1 || v < 0.1);
    let r, g, b;
    const nn = (fbm(u * 32, v * 32, 32, 2) - 0.5) * 18;
    if (road) {
      r = g = b = 44 + nn;
      const mid = Math.abs(u - 0.0375) < 0.0012 || Math.abs(v - 0.0375) < 0.0012;
      if (mid && ((u + v) * 60) % 1 < 0.5) { r = 190; g = 170; b = 120; }
    } else if (walk) { r = 120 + nn; g = 114 + nn; b = 106 + nn; }
    else { const k = fbm(u * 6, v * 6, 6, 3); r = 70 + k * 30 + nn; g = 76 + k * 34 + nn; b = 58 + k * 20 + nn; }
    const i = (y * n + x) * 4;
    d[i] = clamp(r); d[i + 1] = clamp(g); d[i + 2] = clamp(b); d[i + 3] = 255;
  }
}

// tecido do sofá (linho)
function linen(d, n) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n;
    const w = (Math.sin(u * n * 1.6) * Math.sin(v * n * 1.6)) * 0.04;
    const g = 0.86 + w + (fbm(u * 16, v * 16, 16, 2) - 0.5) * 0.08;
    const i = (y * n + x) * 4;
    d[i] = clamp(g * 226); d[i + 1] = clamp(g * 214); d[i + 2] = clamp(g * 196); d[i + 3] = 255;
  }
}

const RECIPES = { concrete, wood, travertine, marble, soil, paving, cityGround, linen };

/** gera as texturas cedendo a vez ao navegador entre cada uma (sem tarefa longa única) */
export async function buildTextures(quality = 'high', onStep = () => {}) {
  const size = quality === 'low' ? 256 : 512;
  const out = {};
  const names = Object.keys(RECIPES);
  for (let i = 0; i < names.length; i++) {
    const k = names[i];
    out[k] = toTex(make(k === 'cityGround' ? size * 2 : size, RECIPES[k]));
    onStep((i + 1) / names.length);
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

/** etiqueta de texto (eixos, cotas) como textura */
export function labelTexture(text, { size = 128, font = '600 54px Archivo Variable, sans-serif', color = '#e9d9b8', ring = false } = {}) {
  const c = document.createElement('canvas');
  c.width = size * (ring ? 1 : 3); c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4;
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (ring) { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillText(text, c.width / 2, size / 2 + 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
