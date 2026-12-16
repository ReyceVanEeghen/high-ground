// Pictures of the campaign map in each era: node tools/base/maps.cjs <outdir> [era ...]   env W,HH, T=seconds of animation
const { start } = require('./harness.cjs'), path = require('path'), fs = require('fs');
(async () => { const out = process.argv[2], eras = process.argv.slice(3); fs.mkdirSync(out, { recursive: true }); const X = await start({ dir: path.join(__dirname, '..', '..'), w: +(process.env.W || 1280), h: +(process.env.HH || 720) }), { page } = X; page.setDefaultTimeout(180000);
  await page.evaluate(() => { window.__noDraw = true; document.getElementById('title').hidden = true; __step(2); });
  for (const era of eras.length ? eras : ['ww', 'rome', 'nap', 'med']) { await page.evaluate(e => { __T.setEra(e); __step(3); }, era); for (let i = 0; i < 40; i++) { await page.evaluate(() => __step(4)); } await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, 'map-' + era + '.png'), timeout: 180000 }); }
  console.log(X.errors.filter(e => !/fonts|ERR_FAILED|GPU stall|Failed to load/.test(e)).slice(0, 4)); process.exit(0); })();
