// Bateria de testes de desempenho no Google Chrome instalado (com a placa de vídeo real).
// Roda o roteiro ?bench em Full HD, 2K, 4K e celular e grava docs/perf-<data>.json + .md
// uso: npm run build && npm run preview  (em outro terminal)  →  node scripts/perf-suite.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
const URL = process.env.URL || 'http://localhost:4180/';
const SETS = [
  { name: 'Full HD', w: 1920, h: 1080, dpr: 1 },
  { name: '2K', w: 2560, h: 1440, dpr: 1 },
  { name: '4K', w: 3840, h: 2160, dpr: 1 },
  { name: 'Notebook 1280×720 @150%', w: 1280, h: 720, dpr: 1.5 },
  { name: 'Celular (390×844 @3x)', w: 390, h: 844, dpr: 3, mobile: true },
];
const only = process.argv[2];
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  headless: false, args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-position=0,0'],
});
const results = [];
for (const s of SETS) {
  if (only && !s.name.toLowerCase().includes(only.toLowerCase())) continue;
  try {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, isMobile: !!s.mobile, hasTouch: !!s.mobile });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(URL + '?bench' + (process.env.Q ? '&' + process.env.Q : ''), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__aurea, null, { timeout: 180000 });
  const ready = Date.now() - t0;
  await page.waitForFunction(() => window.__bench, null, { timeout: 900000, polling: 1000 });
  const b = await page.evaluate(() => ({ ...window.__bench, programsAfterWarmup: window.__aurea.world.programsAfterWarmup, programsNow: window.__aurea.renderer.info.programs.length, gpu: (() => { const g = window.__aurea.renderer.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/d'; })() }));
  results.push({ set: s.name, readyMs: ready, ...b });
  console.log(s.name, JSON.stringify(Object.fromEntries(Object.entries(b.phases).map(([k, v]) => [k, { fps: v.fps, p95: v.frameMs.p95, over50: v.over50ms }]))));
  await ctx.close();
  } catch (e) { console.log(s.name, 'FALHOU:', e.message); results.push({ set: s.name, error: e.message, phases: {}, renderPx: [0, 0], loadMs: 0 }); }
}
await browser.close();
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + (only ? '-' + only.replace(/\W+/g, '') : '');
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync(`docs/perf-${stamp}.json`, JSON.stringify({ host: os.hostname(), cpu: os.cpus()[0]?.model, results }, null, 2));
let md = `# Testes de desempenho · ${stamp}\n\nMáquina: ${os.cpus()[0]?.model} · GPU: ${results.find((r) => r.gpu)?.gpu} · qualidade: ${results.map((r) => r.quality).join('/')}\n\n| Tela | Fase | FPS | quadro p95 (ms) | > 33 ms | > 50 ms | CPU/quadro (ms) | resolução renderizada | memória JS (MB) | shaders compilados na rolagem |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for (const r of results) for (const [k, v] of Object.entries(r.phases)) md += `| ${r.set} | ${k} | ${v.fps} | ${v.frameMs.p95} | ${v.over33ms} | ${v.over50ms} | ${v.cpuMs.avg} | ${r.renderPx.join('×')} | ${v.jsHeapMB} | ${r.programsNow - r.programsAfterWarmup} |\n`;
md += `\nCarregamento até o 1º quadro: ${results.map((r) => `${r.set} ${(r.loadMs / 1000).toFixed(1)} s`).join(' · ')}\n`;
fs.writeFileSync(`docs/perf-${stamp}.md`, md);
console.log(md);
