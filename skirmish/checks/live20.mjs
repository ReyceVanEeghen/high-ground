// Task 19: full Skirmish matches inside the live page (index.html?test=1&auto=...): general 3 plays both sides, rendering paused while it runs.
import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const jobs = JSON.parse(process.argv[2]); // [[era, P, E], ...]
const b = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-webgl2'] });
const out = [];
for (const [era, P, E] of jobs) {
  const pg = await (await b.newContext({ viewport: { width: 900, height: 540 } })).newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => { const u = r.request().url(); if (/three(\.min)?\.js/.test(u) && /^https?:/.test(u)) return r.fulfill({ path: '/home/claude/audit/harness/node_modules/three/build/three.min.js', contentType: 'application/javascript' }); if (/^https?:/.test(u)) return r.abort(); return r.continue(); });
  await pg.goto(pathToFileURL(path.resolve('index.html')).href + `?test=1&auto=${P}&ai=${E}`, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  await pg.evaluate(e => window.HG_SK_TEST.era(e), era); await pg.click('#btnPlay'); await pg.waitForTimeout(800); await pg.click('#mSkirm'); await pg.waitForTimeout(800);
  let r; for (let i = 0; i < 20; i++) { r = await pg.evaluate(() => window.HG_SK_TEST.fast(60)); if (r.phase !== 'battle') break; }
  let endShown = false; for (let i = 0; i < 20 && !endShown; i++) { await pg.waitForTimeout(500); endShown = await pg.evaluate(() => !document.getElementById('skEnd').hidden); }
  const row = { era, P, E, winner: r.win === null ? '?' : r.win ? 'P' : 'E', min: +(r.t / 60).toFixed(1), why: r.why, vp: r.vp, owners: r.owners, lost: r.lost, built: r.built, endScreen: endShown, errors: errs.length, firstError: errs[0] || null };
  out.push(row); console.log(JSON.stringify(row)); await pg.context().close();
}
await b.close();
