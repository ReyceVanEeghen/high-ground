// The keyboard in the general's view: nothing sticks, nothing acts behind a dialog. node tools/reliability/keys.cjs
const { start } = require('../visuals/harness.cjs');
(async () => {
  const H = await start({ dir: require('path').join(__dirname, '../..'), w: 900, h: 520 }), { page } = H;
  page.setDefaultTimeout(60000);
  let bad = 0;
  const ok = (n, v, x) => { if (!v) bad++; console.log(v ? 'PASS' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)); };
  await page.evaluate(() => { window.__noDraw = true; });
  await page.waitForFunction(() => window.HGV && HGV.ready, null, { polling: 200 });
  await page.evaluate(() => {
    window.el = i => document.getElementById(i);
    window.key = (t, k, o) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true, cancelable: true, ...o }));
    window.drift = () => { __step(40, 33); __T.cam.tx = __T.cam.tz = 0; /* away from the edge, where a stuck key would not show */ __step(15, 33); return +Math.hypot(__T.cam.tx, __T.cam.tz).toFixed(2); };
    window.isPaused = () => !el('pzBar').hidden;
    el('btnPlay').click(); el('title').hidden = true;
  });
  for (const [open, id] of [['mSet', 'settings'], ['mRec', 'recM'], ['mDay', 'dayM']]) {
    const r = await page.evaluate(([open, id]) => { el(open).click(); const a = !el(id).hidden; key('keydown', 'Escape'); key('keyup', 'Escape'); return [a, el(id).hidden]; }, [open, id]);
    ok('Escape closes ' + id, r[0] && r[1], r);
  }
  await page.evaluate(() => {
    for (const id of ['settings', 'recM', 'dayM']) el(id).hidden = true;
    __T.setEra('ww'); __T.startLevel(2); __step(3, 33); if (el('dOrdX')) el('dOrdX').click();
    __T.applyPlan(0); el('btnStart').click(); __T.endIntro(); __step(60, 33);
  });
  let r = await page.evaluate(() => { key('keydown', 'd'); __step(5, 33); window.dispatchEvent(new Event('blur')); const d = drift(); key('keyup', 'd'); return d; });
  ok('a key held while the window loses focus lets go', r < .05, r);
  r = await page.evaluate(() => { key('keydown', 'Meta', { metaKey: true }); key('keydown', 'a', { metaKey: true }); key('keyup', 'Meta'); const d = drift(); key('keyup', 'a'); return d; });
  ok('Cmd with a letter does not drive the camera', r < .05, r);
  r = await page.evaluate(() => { key('keydown', 'a'); key('keydown', 'Meta', { metaKey: true }); key('keyup', 'Meta'); const d = drift(); key('keyup', 'a'); return d; });
  ok('a letter let go while Cmd is down does not stick', r < .05, r);
  r = await page.evaluate(() => { const a = drift(); key('keydown', 'w'); __step(12, 33); const z = __T.cam.tz; __step(12, 33); const m = Math.abs(__T.cam.tz - z); key('keyup', 'w'); return [a, m, drift()]; });
  ok('W still moves the camera, and stops', r[0] < .05 && r[1] > .5 && r[2] < .05, r);
  r = await page.evaluate(() => { key('keydown', 'w'); HGV.front.general(); __step(3, 33); key('keyup', 'w'); HGV.front.stop(); __step(60, 33); const d = drift(); key('keyup', 'w'); return d; });
  ok('a key let go while leading in person does not stick afterwards', r < .05, r);
  r = await page.evaluate(() => { const a = isPaused(); key('keydown', ' '); key('keydown', ' ', { repeat: true }); const b = isPaused(); key('keyup', ' '); return [a, b]; });
  ok('holding Space pauses once', !r[0] && r[1], r);
  r = await page.evaluate(() => {
    if (!isPaused()) el('btnPause').click();
    el('pzSet').click(); key('keydown', ' '); key('keyup', ' ');
    const still = isPaused(); if (!still) el('btnPause').click();
    key('keydown', '1'); key('keyup', '1');
    const card = !!document.querySelector('#tray .card.sel');
    el('pzHow').click(); const both = !el('info').hidden;
    key('keydown', 'Escape'); const one = [el('info').hidden, el('settings').hidden];
    key('keydown', 'Escape');
    return { still, card, both, one, shut: el('settings').hidden, paused: isPaused() };
  });
  ok('with Settings open, Space and number keys leave the battle alone', r.still && !r.card, r);
  ok('Escape closes the top dialog only, then the next, and the battle stays paused', r.both && r.one[0] && !r.one[1] && r.shut && r.paused, r);
  await H.close();
  console.log(bad ? bad + ' FAILED' : 'ALL PASS');
  process.exit(bad ? 1 : 0);
})();
