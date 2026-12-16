// Task 17 browser test: place barracks, factory and depot by real clicks, check they are drawn, destroy the depot, measure draw calls.
import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const STAGE = process.argv[2] || 'all';
const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', ...(process.env.NOGL2 ? ['--disable-webgl2'] : [])] });
const pg = await (await b.newContext({ viewport: { width: 1100, height: 640 } })).newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => { const u = r.request().url(); if (/three(\.min)?\.js/.test(u) && /^https?:/.test(u)) return r.fulfill({ path: '/home/claude/audit/harness/node_modules/three/build/three.min.js', contentType: 'application/javascript' }); if (/^https?:/.test(u)) return r.abort(); return r.continue(); });
await pg.goto(pathToFileURL(path.resolve('index.html')).href + '?sk=600&test=1', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
await pg.click('#btnPlay'); await pg.waitForTimeout(1500); await pg.click('#mSkirm'); await pg.waitForTimeout(1500); await pg.click('#btnSpeed');
const S = () => pg.evaluate(() => window.HG_SK()), X = (f, ...a) => pg.evaluate(([f, a]) => window.HG_SK_TEST[f](...a), [f, a]);
const log = []; const L = (...a) => { log.push(a.join(' ')); console.log(...a); };
const s0 = await S(); const hq = s0.hq; L('HQ', JSON.stringify(hq), 'res', JSON.stringify(s0.res));
const perf0 = await pg.evaluate(() => window.HG_SK_PERF()); L('draw calls before buildings', perf0.calls);
async function place(k, x, z) { await pg.click('#skb-' + k); await pg.waitForTimeout(150); const p = await X('screen', x, z); const before = (await S()).building; await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(200); const s = await S(); L('place', k, 'at', x.toFixed(1), z.toFixed(1), 'screen', p.x.toFixed(0), p.y.toFixed(0), '->', s.building ? 'under construction (' + s.building.type + ')' : 'refused', before ? '(busy)' : ''); return !!s.building; }
async function waitBuilt(k, n, maxReal = 70000) { const t0 = Date.now(); while (Date.now() - t0 < maxReal) { const s = await S(); if (s.b[k] >= n && !s.building) return s.t; await pg.waitForTimeout(500); } return null; }
const dir = Math.sign(-hq.z) || -1; // toward the field
// 1. refused placement: a factory far from the HQ
await place('factory', hq.x, hq.z + dir * 60); L('factory far from HQ refused:', !(await S()).building);
// 2. barracks, factory, depot
for (const [k, dx, dz] of [['barracks', 12, 4], ['factory', -13, 4], ['depot', 0, 20]]) { const ok = await place(k, hq.x + dx, hq.z + dir * dz); const t = ok ? await waitBuilt(k, 1) : null; L(k, ok ? 'built at game t ' + (t && t.toFixed(1)) : 'NOT placed'); }
const st = await S(); L('buildings now', JSON.stringify(st.b), 'drawn', JSON.stringify(await X('drawn')), 'engine', JSON.stringify(await X('buildings')));
const perf1 = await pg.evaluate(() => window.HG_SK_PERF()); L('draw calls with 3 buildings', perf1.calls, 'extra', perf1.calls - perf0.calls);
await pg.screenshot({ path: 'shots/17-built.png' });
// 3. supply covered by the depot, then destroy it
const d = await X('destroy', 'P', 'depot'); await pg.waitForTimeout(800); const s2 = await S(); L('depot destroyed by test hook:', d, 'buildings now', JSON.stringify(s2.b), 'drawn', JSON.stringify(await X('drawn')));
const perf2 = await pg.evaluate(() => window.HG_SK_PERF()); L('draw calls after', perf2.calls);
L('errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close();
