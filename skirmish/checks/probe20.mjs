// Task 20: 1,000+ men in a Skirmish; draw calls measured in software WebGL with the new visuals (WebGL2) or the classic renderer.
import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [mode = 'aaa', era = 'ww', per = '45'] = process.argv.slice(2);
const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(mode === 'classic' ? ['--disable-webgl2'] : [])] });
const pg = await (await b.newContext({ viewport: { width: 1100, height: 640 } })).newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => { const u = r.request().url(); if (/three(\.min)?\.js/.test(u) && /^https?:/.test(u)) return r.fulfill({ path: '/home/claude/audit/harness/node_modules/three/build/three.min.js', contentType: 'application/javascript' }); if (/^https?:/.test(u)) return r.abort(); return r.continue(); });
await pg.goto(pathToFileURL(path.resolve('index.html')).href + '?test=1&ai=normal', { waitUntil: 'load' }); await pg.waitForTimeout(4000);
await pg.evaluate(e => window.HG_SK_TEST.era(e), era); await pg.click('#btnPlay'); await pg.waitForTimeout(3000); await pg.click('#mSkirm'); await pg.waitForTimeout(4000);
const pin = () => pg.evaluate(() => { const H = window.HGV; if (H && H.on && H.setQ) { H.setQ(0); H.setQ = () => {}; return 'pinned q0'; } return 'classic'; }); const q = await pin(); await pg.waitForTimeout(3000);
const base = await pg.evaluate(() => ({ perf: window.HG_SK_PERF(), c: window.HG_SK_TEST.counts() }));
const ty = { ww: ['rifle', 'assault'], rome: ['archers', 'legion'], nap: ['line', 'grenadiers'], med: ['longbow', 'menatarms'] }[era]; const n = await pg.evaluate(([k, t]) => window.HG_SK_TEST.spawn(k, t, ['P']), [+per, ty]); await pg.evaluate(() => window.HG_SK_TEST.fast(1.5)); await pg.evaluate(() => window.HG_SK_TEST.freeze());
await pg.waitForTimeout(mode === 'aaa' ? 25000 : 6000);
const after = await pg.evaluate(() => ({ perf: window.HG_SK_PERF(), c: window.HG_SK_TEST.counts() }));
const fps = await pg.evaluate(() => new Promise(res => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 4000) requestAnimationFrame(f); else res(n / 4); }; requestAnimationFrame(f); }));
await pg.screenshot({ path: `shots/20-${mode}-${era}.png` }); console.log(JSON.stringify({ mode, q, era, squadsSpawned: n, before: base, after, softwareFps: +fps.toFixed(2), errs: errs.slice(0, 3) })); await b.close();
