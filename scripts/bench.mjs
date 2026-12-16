// Benchmark no Chrome: abre ?bench, espera o relatório e grava JSON + trace.
// uso: node scripts/bench.mjs <url> <largura>x<altura> <saida.json> [--gpu]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const [url = 'http://localhost:4180/', size = '1280x720', out = '/tmp/bench.json'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const gpu = process.argv.includes('--gpu');
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: !gpu,
  args: gpu ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-frame-rate-limit'],
});
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => logs.push(m.text()));
page.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
const t0 = Date.now();
await page.goto(url + (url.includes('?') ? '&' : '?') + 'bench', { waitUntil: 'load' });
await page.waitForFunction(() => window.__aurea, null, { timeout: 180000 });
const ready = Date.now() - t0;
await page.waitForFunction(() => window.__bench, null, { timeout: 600000, polling: 1000 });
const bench = await page.evaluate(() => window.__bench);
const extra = await page.evaluate(() => ({ programsAfterWarmup: window.__aurea.world.programsAfterWarmup, programsNow: window.__aurea.renderer.info.programs.length, gl: (() => { const g = window.__aurea.renderer.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/d'; })() }));
const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
const res = { url, size, readyMs: ready, ...bench, ...extra, chrome: { JSHeapUsedMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), Nodes: m.Nodes, LayoutCount: m.LayoutCount, RecalcStyleCount: m.RecalcStyleCount, TaskDurationS: +m.TaskDuration.toFixed(2), ScriptDurationS: +m.ScriptDuration.toFixed(2) }, errors: logs.filter((l) => /error/i.test(l)).slice(0, 5) };
fs.writeFileSync(out, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 1));
await browser.close();
