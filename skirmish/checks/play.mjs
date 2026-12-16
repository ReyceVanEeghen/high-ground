// Play a Skirmish in the Lab build using only mouse clicks and the mouse wheel. Reads state through the read-only window.HG_SK().
//   node play.mjs [index.html] [skirmish seconds]
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const FILE = path.resolve(process.argv[2] || 'index.html'), SECS = +(process.argv[3] || 180), OUT = path.resolve('shots'); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(process.env.NOGL2 ? ['--disable-webgl2'] : [])] });
const pg = await (await b.newContext({ viewport: { width: 900, height: 540 } })).newPage(), errs = [], log = [];
pg.on('pageerror', e => errs.push(e.message));
await pg.route('**/*', r => { const u = r.request().url(); if (/three(\.min)?\.js/.test(u) && /^https?:/.test(u)) return r.fulfill({ path: '/home/claude/audit/harness/node_modules/three/build/three.min.js', contentType: 'application/javascript' }); if (/^https?:/.test(u)) return r.abort(); return r.continue(); });
await pg.goto(pathToFileURL(FILE).href + '?sk=' + SECS, { waitUntil: 'load' }); await pg.waitForTimeout(3000);
const proofs = await pg.evaluate(() => window.HG_PROOFS ? window.HG_PROOFS() : null);
const click = async (sel, why) => { const el = await pg.$(sel); if (!el || !(await el.isEnabled()) || !(await el.isVisible())) return false; await el.click(); log.push(why || sel); return true; };
await click('#btnPlay', 'Play'); await pg.waitForTimeout(2500);
if (!(await click('#mSkirm', 'Skirmish'))) { console.log('no Skirmish button', errs); process.exit(1); }
await pg.waitForTimeout(2500);
await click('#btnSpeed', 'speed 2x');
const S = () => pg.evaluate(() => window.HG_SK());
const t0 = Date.now(); let shotBase = false, shotFight = false, advanced = 0, plan = 0, perf = [];
while (Date.now() - t0 < 215000) {
  const s = await S(); if (!s) break; if (s.ended) break;
  // build: barracks, then depots as the army fills, a factory once steel allows, a second barracks
  const SPOT = { barracks: [[12, 4], [12, 14]], factory: [[-13, 4]], depot: [[0, 20], [-22, 14], [22, 16], [-10, 30]] }, dz = Math.sign(-s.hq.z) || -1;
  const placeB = async (k, label) => { await click('#skb-' + k, label); const n = k === 'depot' ? s.b.depot : k === 'barracks' ? s.b.barracks : 0, [ox, oz] = SPOT[k][Math.min(n, SPOT[k].length - 1)];
    const p = await pg.evaluate(([x, z]) => window.HG_SK_SCREEN(x, z), [s.hq.x + ox, s.hq.z + dz * oz]); await pg.mouse.click(p.x, p.y); log.push('place ' + k + ' on the ground'); await pg.waitForTimeout(150); };
  if (!s.building) { if (!s.b.barracks) await placeB('barracks', 'build barracks'); else if (s.pop >= s.cap - 3 && s.b.depot < 4) await placeB('depot', 'build depot');
    else if (!s.b.factory && s.res.st >= 110) await placeB('factory', 'build factory'); else if (s.b.barracks < 2 && s.res.mp > 120) await placeB('barracks', 'build barracks 2'); }
  // train: a mix, in turn
  for (let k = 0; k < 2; k++) { const t = s.units[plan % s.units.length]; if (await click('#skt-' + t, 'train ' + t)) plan++; else { plan++; } }
  if (!shotBase && s.t > 20) { await pg.screenshot({ path: OUT + '/1-base.jpg', type: 'jpeg', quality: 86 }); perf.push(Object.assign({ at: 'base', t: s.t, men: s.men }, await pg.evaluate(() => window.HG_SK_PERF()))); shotBase = true; }
  // every so often, all troops: advance once the army is big enough, hold when it is small
  if (s.army.P >= 3 && s.t - advanced > 15) { await click('button.ord[data-g="all"]', 'all troops'); await pg.waitForTimeout(150); await click('button.ord.cmd[data-c="adv"]', 'advance'); advanced = s.t; }
  if (!shotFight && advanced && s.t - advanced > 8 && s.army.E > 1) { await pg.mouse.move(700, 380); await pg.mouse.wheel(0, -240); await pg.waitForTimeout(800); await pg.screenshot({ path: OUT + '/2-battle.png' }); perf.push(Object.assign({ at: 'battle', t: s.t, men: s.men }, await pg.evaluate(() => window.HG_SK_PERF()))); shotFight = true; }
  await pg.waitForTimeout(700);
}
await pg.waitForTimeout(1800); const end = await S(); await pg.screenshot({ path: OUT + '/3-end.jpg', type: 'jpeg', quality: 86 });
const counts = log.reduce((m, k) => (m[k.split(' ')[0] + ' ' + (k.split(' ')[1] || '')] = (m[k.split(' ')[0] + ' ' + (k.split(' ')[1] || '')] || 0) + 1, m), {});
console.log(JSON.stringify({ proofs, realSeconds: Math.round((Date.now() - t0) / 1000), end, perf, inputs: log.length, counts, errors: errs.slice(0, 5) }, null, 1)); await b.close();
