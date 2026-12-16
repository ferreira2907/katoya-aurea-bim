// Medidor de desempenho embutido (?perf) e benchmark automático (?bench).
// Mede o que importa para a fluidez: intervalo entre quadros, p95/p99,
// quadros acima de 33 ms e 50 ms, custo de CPU por quadro, memória e draw calls.
export class PerfMonitor {
  constructor(size = 4000) { this.size = size; this.dt = new Float32Array(size); this.cpu = new Float32Array(size); this.n = 0; this.i = 0; }
  push(dt, cpu) { this.dt[this.i] = dt; this.cpu[this.i] = cpu; this.i = (this.i + 1) % this.size; this.n = Math.min(this.n + 1, this.size); }
  reset() { this.n = 0; this.i = 0; }
  stats() {
    const n = this.n; if (!n) return null;
    const a = Array.from(this.dt.subarray(0, n)).sort((x, y) => x - y);
    const c = Array.from(this.cpu.subarray(0, n)).sort((x, y) => x - y);
    const sum = a.reduce((s, v) => s + v, 0);
    const q = (arr, f) => arr[Math.min(arr.length - 1, Math.floor(arr.length * f))];
    return {
      frames: n,
      fps: +(1000 / (sum / n)).toFixed(1),
      frameMs: { avg: +(sum / n).toFixed(2), p50: +q(a, 0.5).toFixed(2), p95: +q(a, 0.95).toFixed(2), p99: +q(a, 0.99).toFixed(2), max: +a[n - 1].toFixed(1) },
      over33ms: a.filter((v) => v > 33.4).length,
      over50ms: a.filter((v) => v > 50).length,
      cpuMs: { avg: +(c.reduce((s, v) => s + v, 0) / n).toFixed(2), p95: +q(c, 0.95).toFixed(2) },
    };
  }
}

export function memInfo(renderer) {
  const m = performance.memory;
  const info = renderer?.info;
  return {
    jsHeapMB: m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null,
    gpuGeometries: info?.memory.geometries, gpuTextures: info?.memory.textures,
    drawCalls: info?.render.calls, triangles: info?.render.triangles, programs: info?.programs?.length,
  };
}

export function makeOverlay() {
  const el = document.createElement('pre');
  el.id = 'perf';
  el.style.cssText = 'position:fixed;right:10px;top:64px;z-index:999;margin:0;padding:10px 12px;background:rgba(10,10,10,.78);color:#e8dcc4;font:11px/1.45 ui-monospace,monospace;border-radius:8px;pointer-events:none;white-space:pre;';
  document.body.appendChild(el);
  return el;
}

/** roteiro do benchmark: ida lenta, inversões rápidas, volta rápida, saltos */
export async function runBench({ monitor, lenis, cineEnd, renderer, onPhase }) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const wheel = (dy) => window.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, bubbles: true, cancelable: true }));
  const results = {};
  const phase = async (name, fn) => {
    onPhase?.(name); monitor.reset();
    const t0 = performance.now(); await fn(); const t1 = performance.now();
    results[name] = { ...monitor.stats(), seconds: +((t1 - t0) / 1000).toFixed(1), ...memInfo(renderer) };
  };
  lenis.scrollTo(0, { immediate: true }); await sleep(800);
  await phase('ida_lenta', async () => { while (lenis.scroll < cineEnd - 20) { wheel(60); await sleep(16); } await sleep(600); });
  await phase('inversoes', async () => {
    lenis.scrollTo(cineEnd * 0.42, { immediate: true }); await sleep(300);
    for (let i = 0; i < 24; i++) { for (let j = 0; j < 6; j++) { wheel(i % 2 ? -140 : 140); await sleep(16); } await sleep(120); }
    await sleep(400);
  });
  await phase('volta_rapida', async () => { lenis.scrollTo(cineEnd, { immediate: true }); await sleep(200); while (lenis.scroll > 30) { wheel(-320); await sleep(16); } await sleep(500); });
  await phase('saltos', async () => {
    const pts = [0.9, 0.1, 0.55, 0.3, 0.8, 0.05, 0.65, 0.45, 0.98, 0.2];
    for (const f of pts) { lenis.scrollTo(cineEnd * f, { immediate: true }); await sleep(450); }
  });
  onPhase?.('fim');
  return results;
}
