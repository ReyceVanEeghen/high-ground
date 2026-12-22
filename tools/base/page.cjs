// Plays Base Battle in the real page through its own buttons. node tools/base/page.cjs <outdir> [era ...]   env W,HH size, CLASSIC=1, SHOT=0 to skip pictures
const { start } = require('./harness.cjs'), path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2], eras = process.argv.slice(3), W = +(process.env.W || 1280), HH = +(process.env.HH || 720), pics = process.env.SHOT !== '0'; fs.mkdirSync(out, { recursive: true }); let bad = 0;
  for (const era of eras.length ? eras : ['ww', 'rome', 'nap', 'med']) {
    const X = await start({ dir: path.join(__dirname, '..', '..'), w: W, h: HH }), { page } = X, log = (...a) => console.log(era, ...a);
    const ok = (n, v, x) => { if (!v) bad++; log(v ? 'PASS' : 'FAIL', n, x === undefined ? '' : JSON.stringify(x)); };
    const shot = async n => { if (!pics) return; await page.evaluate(() => { window.__noDraw = false; __step(1); window.__noDraw = true; }); await page.screenshot({ path: path.join(out, era + '-' + n + '.png'), timeout: 180000 }); };
    const step = async n => { for (; n > 0; n -= 300) await page.evaluate(m => __step(m), Math.min(n, 300)); };
    try {
      page.setDefaultTimeout(180000); await page.evaluate(() => { window.__noDraw = true; if (window.HGV) HGV.noWarm = 1; }); await page.waitForFunction(() => !window.HGV || !HGV.on || HGV.ready, null, { timeout: 180000, polling: 200 });
      const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /progress/.test(k)).map(k => [k, localStorage[k]])));
      await page.evaluate(() => { __step(2); document.getElementById('btnPlay').click(); document.getElementById('title').hidden = true; __step(2); });
      const click = s => page.evaluate(q => { const b = document.querySelector(q); if (!b) throw Error('no ' + q); b.click(); }, s);
      await click('#mBase'); await click('[data-g="era"][data-v="' + era + '"]'); await page.evaluate(() => __step(2)); if (process.env.SETUP) await shot('setup');
      if (era !== 'ww') { await page.evaluate(() => HGV.on && HGV.needEras()); await page.waitForFunction(() => !HGV.on || HGV.eras, null, { timeout: 180000, polling: 200 }); }
      if (process.env.NAT && era === 'nap') { await click('[data-g="nat"][data-v="' + process.env.NAT + '"]'); if (process.env.SETUP) await shot('setup-' + process.env.NAT); }
      await click('[data-g="level"][data-v="' + (process.env.LEVEL || 'medium') + '"]'); await click('#bsGo'); await step(6);
      if (era === 'nap') { const w = await page.evaluate(() => ({ you: __T.battle.nat && __T.battle.nat.P && __T.battle.nat.P.name, swap: !!HGV.swap, red: (HGV.team.P.main >> 16) > (HGV.team.P.main & 255) })); const br = process.env.NAT === 'br'; ok('you lead the ' + (br ? 'British, in red' : 'French, in blue'), w.swap === br && w.red === br && w.you === (br ? 'British' : 'French'), w); }
      const st = () => page.evaluate(() => { const b = __T.battle, e = b.eco.P; return { t: +b.t.toFixed(1), res: e.res.map(Math.round), net: e.net.map(Math.round), used: e.used, army: b.army('P').length, foe: b.army('E').length, plots: e.plots.map(p => p && p.k + (p.up ? '' : '*')), q: b.producers('P').map(p => [p.k, p.cur && p.cur.k, p.queue.join()]), score: [e.score, b.eco.E.score].map(Math.round), own: b.points.map(p => p.owner), phase: b.phase }; });
      ok('battle starts from the setup sheet', (await st()).phase === 'battle', await st());
      await shot('1-start');
      /* train three, build a depot, set the rally by tapping the map */
      const line = await page.evaluate(() => document.querySelector('#tray .card').dataset.k);
      for (let i = 0; i < 3; i++) await click('#tray .card[data-k="' + line + '"]'); await click('#tray .card[data-b="dep"]'); await step(8);
      let s = await st(); ok('one trains, two wait in the queue', s.q[0][1] === line && s.q[0][2] === [line, line].join(), s.q); ok('depot goes up on a plot', s.plots.includes('dep*'), s.plots);
      await click('#btnRally'); const c = await page.evaluate(() => { const v = new THREE.Vector3(-14, __T.curH(-14, 22), 22).project(__T.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }); await page.mouse.click(c[0], c[1]); await step(2);
      const r = await page.evaluate(() => __T.battle.eco.P.rally); ok('rally point set by a tap', Math.hypot(r.x + 14, r.z - 22) < 5, r);
      const n0 = s.army; await step(300); await shot('2-base');
      await step(300); s = await st(); ok('new troops arrive', s.army > n0, { from: n0, to: s.army }); const near = await page.evaluate(() => { const b = __T.battle, r = b.eco.P.rally; return b.army('P').filter(u => u.fresh !== undefined && Math.hypot(u.x - r.x, u.z - r.z) < 20).length; }); ok('they gather at the rally point', near > 0, near);
      /* cancel from the queue gives 75% back */
      for (let i = 0; i < 2; i++) await click('#tray .card[data-k="' + line + '"]'); await step(8); const a = await page.evaluate(() => { const b = __T.battle, p = b.producers('P')[0]; if (!p.cur) return null; const r0 = b.eco.P.res[0], paid = p.cur.paid[0]; document.querySelector('#bQ .cur').click(); return [b.eco.P.res[0] - r0, paid]; }); ok('cancel refunds 75%', a && Math.abs(a[0] - a[1] * .75) < .01, a);
      /* the player side now follows the same general so a whole match can be watched */
      await page.evaluate(() => { const b = __T.battle; new __hgBase.E.General(b, 'P', 'normal'); Object.assign(__T.cam, { tx: 0, tz: 6, dist: 62, pitch: .62, yaw: 0 }); Object.assign(__T.cs, __T.cam); });
      for (let i = 0; i < 14; i++) { await step(150); const f = await page.evaluate(() => { const b = __T.battle; return b.units.filter(u => u.alive && u.firing).length; }); if (f >= 5 && i > 3) break; }
      await page.evaluate(() => { const b = __T.battle, f = b.units.filter(u => u.alive && u.firing && !u.bld); if (f.length) { const x = f.reduce((a, u) => a + u.x, 0) / f.length, z = f.reduce((a, u) => a + u.z, 0) / f.length; Object.assign(__T.cam, { tx: x, tz: z + 2, dist: 46, pitch: .5, yaw: .25 }); Object.assign(__T.cs, __T.cam); } });
      await step(2); await shot('3-battle'); log('mid', JSON.stringify(await st()));
      for (let i = 0; i < 90 && (await st()).phase === 'battle'; i++) await step(300);
      s = await st(); ok('match ends', s.phase === 'over', s); const t0 = Date.now(); await page.waitForFunction(() => !document.getElementById('result').hidden, null, { timeout: 20000, polling: 200 }); await shot('4-result');
      ok('result sheet', /Ridge points/.test(await page.evaluate(() => document.getElementById('result').textContent)));
      await click('#brAgain'); await step(4); ok('fight again', (await st()).t < 1); await page.evaluate(() => { document.getElementById('btnExit').click(); document.getElementById('btnExit').click(); }); await step(2);
      const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /progress/.test(k)).map(k => [k, localStorage[k]]))); ok('campaign progress untouched', before === after, [before, after]);
      ok('campaign still has 15 battles', await page.evaluate(() => __T.LEVELS.length) === 15); await page.evaluate(() => { __T.startLevel(0); __step(5); }); if (era === 'nap') { const w = await page.evaluate(() => ({ swap: !!HGV.swap, blue: (HGV.team.P.main & 255) > (HGV.team.P.main >> 16), name: __T.battle.units.find(u => u.side === 'P' && u.type === 'rifle')?.name })); ok('campaign: you are the French again, in blue', !w.swap && w.blue && /Ligne$/.test(w.name || 'Ligne'), w); }
      ok('campaign screen is back to normal', await page.evaluate(() => !document.body.classList.contains('bm') && !__T.battle.eco && !document.getElementById('btnStart').hidden));
    } catch (e) { bad++; log('FAIL', e.message.slice(0, 400)); }
    const er = X.errors.filter(e => !/fonts|ERR_FAILED|GPU stall|Failed to load resource/.test(e)); ok('no page errors', !er.length, er.slice(0, 4)); await X.close();
  }
  console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
