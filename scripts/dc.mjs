import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
await pg.goto(process.argv[2]); await pg.waitForFunction(() => window.__aurea, null, { timeout: 120000 });
for (const p of [0.3, 0.55, 0.9, 0.95]) {
  await pg.evaluate((p) => { const a = window.__aurea, c = document.getElementById('cine'); a.lenis.scrollTo(c.offsetTop + (c.offsetHeight - innerHeight) * p, { immediate: true, force: true }); }, p);
  await pg.waitForTimeout(600);
  console.log(p, JSON.stringify(await pg.evaluate(() => { const r = window.__aurea.renderer; r.info.autoReset = false; r.info.reset(); window.__aurea.world.state.p = -1; return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { const i = r.info.render; res({ calls: i.calls, tris: i.triangles }); r.info.autoReset = true; }))); })));
}
console.log(await pg.evaluate(() => window.__aurea.loadMs));
await b.close();
