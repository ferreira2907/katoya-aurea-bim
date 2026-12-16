// Captura quadros do próprio modelo 3D: gera renders da galeria e uma sequência de
// teste para a opção B (sequência de imagens). Saída em WebP via ffmpeg.
// uso: node scripts/capture.mjs gallery | node scripts/capture.mjs seq <nome> <p0> <p1> <n> <w>x<h>
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [mode = 'gallery', ...rest] = process.argv.slice(2);
const URL = process.env.URL || 'http://localhost:4180/';
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: process.env.GPU ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(URL + '?capture&q=high', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__aurea, null, { timeout: 180000 });
  await page.evaluate(() => { window.__aurea.governor.min = 1; window.__aurea.governor.ratio = 1; window.__aurea.governor.sample = () => {}; window.__aurea.governor.fit(innerWidth, innerHeight); });
  return page;
}
const go = (page, p) => page.evaluate((p) => { const c = document.getElementById('cine'); window.__aurea.lenis.scrollTo(c.offsetTop + (c.offsetHeight - innerHeight) * p, { immediate: true, force: true }); }, p);
const tmp = '/tmp/cap'; fs.mkdirSync(tmp, { recursive: true });
if (mode === 'gallery') {
  const out = 'public/renders'; fs.mkdirSync(out, { recursive: true });
  const shots = { fachada: [0.515, 1200, 1500], living: [0.905, 1200, 1600], estrutura: [0.42, 1400, 1400], cozinha: [0.935, 1600, 1000], garagem: [0.205, 1600, 1000], lobby: [0.665, 1200, 1500], og: [0.545, 1200, 630] };
  for (const [name, [p, w, h]] of Object.entries(shots)) {
    const page = await open(w, h); await go(page, p); await page.waitForTimeout(900);
    await page.screenshot({ path: `${tmp}/${name}.png` }); await page.close();
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/${name}.png`, '-q:v', '82', `${out}/${name}.webp`]);
    console.log('render', name);
  }
} else {
  const [name = 'apto', p0 = '0.82', p1 = '1', n = '120', size = '1280x720'] = rest;
  const [w, h] = size.split('x').map(Number);
  const dir = `public/sequences/${name}/d`; fs.mkdirSync(dir, { recursive: true });
  const page = await open(w, h);
  for (let i = 0; i < +n; i++) {
    const p = +p0 + ((+p1 - +p0) * i) / (+n - 1);
    await go(page, p); await page.waitForTimeout(120);
    await page.screenshot({ path: `${tmp}/f.png` });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${tmp}/f.png`, '-q:v', '78', `${dir}/${String(i + 1).padStart(4, '0')}.webp`]);
  }
  fs.writeFileSync(`public/sequences/${name}/manifest.json`, JSON.stringify({ count: +n, fps: 30, source: 'capturado do modelo 3D (teste)', variants: { desktop: { w, h, path: 'd/%04d.webp' } } }, null, 2));
  console.log('sequência', name, n, 'quadros');
}
await browser.close();
