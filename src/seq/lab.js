// Página de teste da opção B (sequência de imagens controlada pelo scroll).
// /seq-lab.html?seq=apto  → lê /sequences/apto/manifest.json
import Lenis from 'lenis';
import { Loop } from '../core/loop.js';
import { PerfMonitor, makeOverlay } from '../core/perf.js';
import { FrameSequence } from './frame-sequence.js';

const qs = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const fit = () => { const r = Math.min(devicePixelRatio, 2); canvas.width = innerWidth * r; canvas.height = innerHeight * r; seq && (seq.needsDraw = true); };
let seq;
fit(); addEventListener('resize', fit);
seq = await new FrameSequence(canvas, '/sequences/' + (qs.get('seq') || 'apto'), { memoryMB: +(qs.get('mem') || 360) }).init();
const lenis = new Lenis({ autoRaf: false, lerp: 0.085 });
const loop = new Loop(); const mon = new PerfMonitor();
const info = document.getElementById('info');
loop.add((t, dt) => {
  lenis.raf(t);
  const c0 = performance.now();
  const max = document.documentElement.scrollHeight - innerHeight;
  seq.update(lenis.scroll / max);
  mon.push(dt, performance.now() - c0);
  if ((loop._n = (loop._n || 0) + 1) % 20 === 0) {
    const s = mon.stats();
    info.textContent = `quadro ${seq.target + 1}/${seq.count} (desenhado ${seq.drawn + 1})\ncache ${seq.cache.size} quadros · ${(seq.bytes / 1048576).toFixed(0)} MB (limite ${seq.maxFrames})\nbaixando ${seq.inflight.size} · decodificados ${seq.stats.decoded} · descartados ${seq.stats.evicted}\nfaltas ${seq.stats.misses} · usou vizinho ${seq.stats.fallbacks}\nfps ${s.fps} · p95 ${s.frameMs.p95} ms · >50ms ${s.over50ms} · CPU ${s.cpuMs.avg} ms`;
  }
});
loop.start();
window.__seq = { seq, lenis, mon };
