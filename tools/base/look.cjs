// Close looks at a finished base: node tools/base/look.cjs <outdir> [era ...]   env W,HH
const { start } = require('./harness.cjs'), path = require('path'), fs = require('fs');
(async () => { const out = process.argv[2], eras = process.argv.slice(3); fs.mkdirSync(out, { recursive: true });
  for (const era of eras.length ? eras : ['ww', 'rome', 'nap', 'med']) { const X = await start({ dir: path.join(__dirname, '..', '..'), w: +(process.env.W || 1280), h: +(process.env.HH || 720) }), { page } = X; page.setDefaultTimeout(180000);
    await page.evaluate(() => { window.__noDraw = true; }); await page.waitForFunction(() => !HGV.on || HGV.ready, null, { polling: 200 }); await page.evaluate(e => { document.getElementById('title').hidden = true; __step(2); __T.setEra(e); HGV.on && HGV.needEras(); }, era); await page.waitForFunction(() => !HGV.on || HGV.eras, null, { polling: 200 });
    await page.evaluate(() => { __hgBase.openSetup(); document.getElementById('bsGo').click(); __step(4); const b = __T.battle; b.raise('P', 'fac', 1, true); b.raise('P', 'dep', 2, true); b.raise('P', 'dep', 3, false); b.eco.P.res = [250, 200, 100]; __step(60);
      const c = [...document.querySelectorAll('#tray .card')]; c[0].click(); c[1].click(); c[0].click(); c[6] && c[6].click(); c[2].click(); __step(60); b.generals = []; });
    const cam = (o, n) => page.evaluate(o => { Object.assign(__T.cam, o); Object.assign(__T.cs, __T.cam); window.__noDraw = false; __step(3); window.__noDraw = true; }, o).then(() => page.screenshot({ path: path.join(out, era + '-' + n + '.png'), timeout: 180000 }));
    await cam({ tx: 0, tz: 42, dist: 46, pitch: .55, yaw: .12 }, 'base'); if (process.env.CLOSE) await cam({ tx: 0, tz: 50, dist: 26, pitch: .35, yaw: 3.5 }, 'close');
    console.log(era, X.errors.filter(e => !/fonts|ERR_FAILED|GPU stall|Failed to load/.test(e)).slice(0, 3)); await X.close(); } process.exit(0); })();
