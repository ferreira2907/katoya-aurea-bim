import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/inter';
import '@fontsource/instrument-serif/400-italic.css';
import './styles/main.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import { Loop, Governor } from './core/loop.js';
import { PerfMonitor, memInfo, makeOverlay, runBench } from './core/perf.js';
import { TOTAL_VH, at } from './core/timeline.js';
import { World } from './world/index.js';
import { makePost } from './world/post.js';
import { Hud } from './ui/hud.js';
import { splitWords, reveals, plan, map, form, cursor } from './ui/site.js';

const qs = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const small = Math.min(screen.width, screen.height) < 820;
const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
// GPU integrada (Intel Iris/UHD, AMD Radeon Graphics de notebook) → nível "medium"
function gpuName() {
  try { const g = document.createElement('canvas').getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); const n = d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return n || ''; } catch { return ''; }
}
const GPU = gpuName();
const integrated = /Intel|Iris|UHD|HD Graphics|Radeon\(TM\) Graphics|Radeon Graphics|Mali|Adreno|PowerVR/i.test(GPU) && !/Arc/i.test(GPU);
const quality = qs.get('q') || (coarse && small ? 'low' : weak ? 'low' : integrated ? 'medium' : 'high');

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality !== 'low', powerPreference: 'high-performance', stencil: false, alpha: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.localClippingEnabled = true;
renderer.shadowMap.enabled = quality !== 'low';
renderer.shadowMap.type = quality === 'medium' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // sombras só quando o modelo muda
renderer.setClearColor(0x16161a);

const governor = new Governor(renderer, {
  max: Math.min(devicePixelRatio || 1, quality === 'low' ? 1.5 : 2),
  min: quality === 'low' ? 0.55 : 0.65,
  maxPixels: quality === 'low' ? 1.3e6 : quality === 'medium' ? 1.1e6 : quality === 'ultra' ? 8.3e6 : 3.7e6, // 4K renderiza em ~1440p e o navegador amplia
});

const world = new World(renderer, quality);
// efeitos de imagem só em GPU dedicada (no Iris Xe custavam metade do quadro); ?post força
const post = qs.has('nopost') || (quality !== 'high' && quality !== 'ultra' && !qs.has('post')) ? null : makePost(renderer, world.scene, world.camera, quality);
if (post) { governor.onApply = (w, h, r) => post.resize(w, h, r); world.renderFn = () => post.render(); }
const draw = () => (post ? post.render() : renderer.render(world.scene, world.camera));
const loop = new Loop();
const monitor = new PerfMonitor();
let lenis, hud, cineTop = 0, cineLen = 1, vh = innerHeight, glOn = true, dirty = true;

document.documentElement.style.setProperty('--cine-h', TOTAL_VH + 'vh');
if (qs.has('capture')) document.documentElement.classList.add('capture');

function measure() {
  vh = innerHeight;
  const cine = document.getElementById('cine');
  cineTop = cine.offsetTop; cineLen = Math.max(1, cine.offsetHeight - vh);
  world.setSize(innerWidth, innerHeight);
  governor.fit(innerWidth, innerHeight);
  hud?.resize(innerWidth, innerHeight);
  dirty = true;
}

async function boot() {
  const pct = document.getElementById('ld-pct'), fill = document.querySelector('.ld-fill');
  const t0 = performance.now();
  await document.fonts.ready;
  await world.build((f) => { pct.textContent = Math.round(f * 100); fill.style.setProperty('--p', f.toFixed(3)); });
  const loadMs = performance.now() - t0;

  splitWords(); plan(); map(); form();
  hud = new Hud(world);

  lenis = new Lenis({
    autoRaf: false,
    lerp: reduced ? 1 : 0.085,           // amortecimento dependente do tempo (Lenis usa dt)
    smoothWheel: !reduced,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    syncTouch: false,                    // toque nativo: o mais fluido no celular
  });
  measure();
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);

  // o laço central
  loop.add((t) => lenis.raf(t), 0);
  loop.add((t, dt) => {
    const c0 = performance.now();
    const y = lenis.scroll;
    const p = Math.min(1, Math.max(0, (y - cineTop) / cineLen));
    const inCine = y < cineTop + cineLen + vh;
    if (inCine !== glOn) { glOn = inCine; canvas.classList.toggle('off', !inCine); document.getElementById('hud').classList.toggle('off', !inCine); dirty = true; }
    if (inCine) {
      const changed = world.update(p);
      hud.update(p, true);
      if (changed || dirty) { draw(); dirty = false; governor.sample(dt); }
    }
    monitor.push(dt, performance.now() - c0);
  }, 10);
  reveals(loop); cursor(loop);

  document.getElementById('skip').addEventListener('click', () => lenis.scrollTo('#manifesto', { duration: reduced ? 0 : 1.6 }));
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) return; e.preventDefault();
    lenis.scrollTo(id === '#cine' ? 0 : id, { duration: reduced ? 0 : 1.8 });
  }));
  document.addEventListener('visibilitychange', () => (document.hidden ? loop.stop() : loop.start()));

  loop.start();
  document.body.classList.remove('is-loading');

  // ?perf: painel ao vivo · ?bench: roteiro automático com relatório
  if (qs.has('perf') || qs.has('bench')) {
    const el = makeOverlay(); let phase = '';
    loop.add(() => {
      if ((loop._n = (loop._n || 0) + 1) % 30) return;
      const s = monitor.stats(); if (!s) return;
      el.textContent = `ÁUREA · perf ${phase}\n${GPU}\nqualidade ${quality} · dpr ${governor.ratio.toFixed(2)} · ${renderer.domElement.width}×${renderer.domElement.height}\nfps ${s.fps} · quadro p95 ${s.frameMs.p95} ms · máx ${s.frameMs.max}\n>33ms ${s.over33ms} · >50ms ${s.over50ms} · CPU ${s.cpuMs.avg} ms\n` +
        Object.entries(memInfo(renderer)).map(([k, v]) => `${k} ${v}`).join(' · ') + `\ncarregamento ${(loadMs / 1000).toFixed(2)} s`;
    }, 90);
    if (qs.has('bench')) {
      await new Promise((r) => setTimeout(r, 1200));
      const res = await runBench({ monitor, lenis, cineEnd: cineTop + cineLen, renderer, onPhase: (n) => (phase = '· ' + n) });
      window.__bench = { quality, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, renderPx: [renderer.domElement.width, renderer.domElement.height], loadMs: Math.round(loadMs), phases: res };
      console.log('BENCH', JSON.stringify(window.__bench));
    }
  }
  window.__aurea = { world, lenis, renderer, monitor, governor, at, loadMs, quality, gpu: GPU };
}

boot().catch((e) => { console.error(e); document.getElementById('ld-pct').textContent = 'erro: ' + e.message; });
