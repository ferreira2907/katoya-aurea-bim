// Fotografa a experiência em pontos da linha do tempo (Chrome headless).
// uso: node scripts/shots.mjs <url> <saida> <largura>x<altura> p1,p2,...  [--q=high]
import { chromium } from 'playwright-core';
const [url = 'http://localhost:4180/', out = '/tmp/shots', size = '1280x720', list = '0,0.1,0.2'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const fs = await import('node:fs'); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: process.env.GPU ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.message));
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__aurea, null, { timeout: 120000 });
for (const ps of list.split(',')) {
  const p = parseFloat(ps);
  await page.evaluate((p) => {
    const a = window.__aurea; const cine = document.getElementById('cine');
    const len = cine.offsetHeight - innerHeight; a.lenis.scrollTo(cine.offsetTop + len * p, { immediate: true, force: true });
  }, p);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/p${p.toFixed(3)}.jpg`, type: 'jpeg', quality: 82 });
}
console.log(logs.filter((l) => !l.includes('GPU stall')).slice(0, 30).join('\n'));
console.log(JSON.stringify(await page.evaluate(() => ({ load: window.__aurea.loadMs, info: window.__aurea.renderer.info.render, programs: window.__aurea.renderer.info.programs.length }))));
await browser.close();
