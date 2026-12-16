'use strict';
// Task 11: the stepping engine and the order system.
const test = require('node:test'), assert = require('node:assert');
const T = require('./tactics.js'), OLD = require('./baseline/tactics.js'), S = require('./scenarios.js');
const SK = require('./skirmish.js'), SKOLD = require('./baseline/skirmish.js');

const sigU = U => JSON.stringify(U.map(u => [u.id, u.side, u.type, u.x, u.z, u.face, u.hp, u.M, u.S, u.state, u.alive, u.gone, u.form, u.cover, u.path]));
const sigR = r => sigU(r.units) + JSON.stringify([r.winner, r.t, r.decided, r.P, r.E, r.log]);
const sigM = m => sigU(m.units) + JSON.stringify([m.winner, m.reason, m.t, m.points, m.stats, m.cheats]);
// Irregular frame times, like a real page: 60 fps, a dropped frame, a fast frame, a 100 ms hitch.
const FRAMES = [0.0167, 0.0167, 0.033, 0.0167, 0.008, 0.05, 0.0167, 0.1, 0.0167, 0.021];
function byFrames(sim, tMax) { const run = T.createRunner(sim, { tMax }); let i = 0, n = 0; while (sim.t < tMax - 1e-9 && !sim.ended && n++ < 1e6) run.advance(FRAMES[i++ % FRAMES.length]); return sim; }
const big = () => ({ tMax: 40, units: [...S.row('P', 'rifle', 60, 8, { sp: 3 }), ...S.row('P', 'mortar', 20, 24, { sp: 9 }), ...S.row('P', 'tank', 20, 14, { sp: 9, u: { order: 'advance' } }), ...S.row('P', 'cav', 20, 40, { sp: 9, u: { order: 'charge' } }),
  ...S.row('E', 'rifle', 60, -8, { sp: 3 }), ...S.row('E', 'mg', 20, -12, { sp: 9 }), ...S.row('E', 'at', 20, -14, { sp: 9 }), ...S.row('E', 'rifle', 20, -40, { sp: 9, u: { order: 'advance' } })] });

// ---------- exact results ----------
test('every proof battle and a 240-squad battle: frame by frame = batch = the engine before this task, to the last decimal', () => {
  for (const c of [...S.cases.map(c => ({ id: c.id, scn: c.scn })), { id: '240 squads', scn: big }]) {
    const batch = T.simulate(c.scn()), old = OLD.simulate(c.scn()), b = byFrames(T.createBattle(c.scn()), c.scn().tMax || 300);
    assert.equal(sigR(batch), sigR(old), c.id + ': batch differs from the old engine');
    assert.equal(sigR(b.result()), sigR(batch), c.id + ': frame by frame differs from batch');
  }
});
test('four full AI matches (economy, production, two generals): frame by frame = batch = the code before this task', () => {
  const mk = T.makeConfig; T.makeConfig = o => { const c = mk(o); c.elev.closeR = 0; return c; }; // the Task 18 close-range height taper is a deliberate change; compare with it off
  try { for (const seed of [1, 2, 3, 4]) {
    const o = () => ({ P: { level: 'hard' }, E: { level: 'normal' }, seed });
    const batch = SK.runMatch(o()), old = SKOLD.runMatch(o()), m = SK.createMatch(o()); byFrames(m.battle, m.tMax);
    assert.equal(sigM(batch), sigM(old), 'seed ' + seed + ': batch differs from the old code');
    assert.equal(sigM(m.finish()), sigM(batch), 'seed ' + seed + ': frame by frame differs from batch');
  } } finally { T.makeConfig = mk; }
  for (const seed of [1, 2]) { const o = () => ({ P: { level: 'hard' }, E: { level: 'normal' }, seed }), m = SK.createMatch(o()); byFrames(m.battle, m.tMax); assert.equal(sigM(m.finish()), sigM(SK.runMatch(o())), 'with the taper on: frame by frame = batch'); }
});
test('the runner never runs more than 25 ticks in one frame, and a battle stops exactly at its end', () => {
  const b = T.createBattle(S.cases[0].scn()), run = T.createRunner(b, { tMax: 5 });
  assert.equal(run.advance(10), 25); assert.ok(Math.abs(b.t - 2.5) < 1e-9);
  while (run.advance(0.5)) ; assert.ok(b.t >= 5 - 1e-9 && b.t < 5.1);
});

// ---------- orders ----------
const row = S.row, ids = (a, n) => Array.from({ length: n }, (_, i) => a + i);
/** Run a battle, giving orders at set times. Returns the result plus when unit `goal.id` reached `goal`. */
function play(units, orders, o = {}) {
  const b = T.createBattle({ units, height: o.height, endless: o.endless }); let arrived = null;
  if (o.setup) o.setup(b);
  while (b.t < (o.tMax || 120)) {
    for (const x of orders) if (!x.done && b.t >= x.at - 1e-9) { b.order(x.ids, x.cmd); x.done = true; }
    if (o.goal && arrived === null) { const u = b.byId.get(o.goal.id); if (u.alive && Math.hypot(u.x - o.goal.x, u.z - o.goal.z) < 1.2) arrived = b.t; }
    if (b.step()) break;
  }
  return Object.assign(b.result(), { arrived });
}
test('move: a squad ordered to move gets past an enemy squad; on attack-move it stops to fight and never arrives', () => {
  const scn = () => [{ side: 'P', type: 'rifle', x: 0, z: 30 }, { side: 'E', type: 'rifle', x: 9, z: 0 }];
  const mv = play(scn(), [{ at: 0, ids: 1, cmd: { do: 'move', to: [0, -30] } }], { goal: { id: 1, x: 0, z: -30 }, tMax: 40, endless: true });
  const am = play(scn(), [{ at: 0, ids: 1, cmd: { do: 'attackMove', to: [0, -30] } }], { goal: { id: 1, x: 0, z: -30 }, tMax: 40, endless: true });
  assert.ok(mv.arrived !== null && mv.arrived < 16, `move arrived at ${mv.arrived}`); assert.equal(am.arrived, null);
});
test('attack-move: three squads that attack-move into an enemy line kill 24 of its men; ordered to move through, they kill none', () => {
  const scn = () => [...row('P', 'rifle', 3, 30), ...row('E', 'rifle', 3, -5)];
  const mv = play(scn(), [{ at: 0, ids: [1, 2, 3], cmd: { do: 'move', to: [0, -40] } }]), am = play(scn(), [{ at: 0, ids: [1, 2, 3], cmd: { do: 'attackMove', to: [0, -40] } }]);
  assert.equal(mv.E.men, 36); assert.ok(am.E.men <= 12, `attack-move left the enemy ${am.E.men} men`);
});
test('hold: four squads that hold a hilltop beat five attackers; ordered to charge off it, they lose', () => {
  const hill = (x, z) => 6 * Math.exp(-(((z + 4) / 5) ** 2)), scn = () => [...row('P', 'rifle', 5, 28, { u: { order: 'advance' } }), ...row('E', 'rifle', 4, -4)];
  const hold = play(scn(), [{ at: 0, ids: ids(6, 4), cmd: { do: 'hold' } }], { height: hill }), chg = play(scn(), [{ at: 0, ids: ids(6, 4), cmd: { do: 'charge' } }], { height: hill });
  assert.equal(hold.winner, 'E'); assert.equal(chg.winner, 'P');
});
test('fall back: a squad that falls back keeps its front to the enemy and holds together about twice as long before it breaks', () => {
  // Two pursuits. Falling back delays the rout; it does not save men, because it is slower (see the report).
  const cases = [
    { units: () => [{ side: 'P', type: 'rifle', x: 0, z: 0 }, ...row('E', 'rifle', 2, -10, { u: { order: 'advance' } })], setup: b => { b.byId.get(1).M = 45; } },
    { units: () => [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'tank', x: 0, z: -12, order: 'advance' }] }];
  for (const c of cases) {
    const fb = play(c.units(), [{ at: 0, ids: 1, cmd: { do: 'fallBack', to: [0, 60] } }], { tMax: 40, setup: c.setup }), mv = play(c.units(), [{ at: 0, ids: 1, cmd: { do: 'move', to: [0, 60] } }], { tMax: 40, setup: c.setup });
    assert.ok(fb.units[0].firstRout >= 1.8 * mv.units[0].firstRout, `fall back broke at ${fb.units[0].firstRout} s, move at ${mv.units[0].firstRout} s`);
  }
  const b = T.createBattle({ units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'rifle', x: 0, z: -11 }] }); b.order(1, { do: 'fallBack', to: [0, 40] }); b.step(); b.step();
  assert.ok(Math.abs(T.angleOff(b.byId.get(1).face, 0, b.byId.get(1).z, 0, -11)) < 1, 'faces the enemy while withdrawing');
});
test('charge: cavalry told to charge the mortar rides past the rifle line, out of its range, and destroys it; a plain charge hits the rifles and the mortar survives', () => {
  const scn = () => [{ side: 'P', type: 'cav', x: 10, z: 30 }, ...row('E', 'rifle', 3, 0), { side: 'E', type: 'mortar', x: 40, z: -20 }];
  const plain = play(scn(), [{ at: 0, ids: 1, cmd: { do: 'charge' } }], { tMax: 60 }), aimed = play(scn(), [{ at: 0, ids: 1, cmd: { do: 'charge', target: 5 } }], { tMax: 60 });
  assert.equal(plain.units[4].alive, true); assert.equal(aimed.units[4].alive, false);
});
test('formation: a rifle squad formed in square beats the cavalry that beats it in line; in column it marches 40 units about 30% faster', () => {
  const scn = () => [{ side: 'P', type: 'cav', x: 0, z: 26, order: 'charge' }, { side: 'E', type: 'rifle', x: 0, z: 0 }];
  assert.equal(play(scn(), [], { tMax: 60 }).winner, 'P'); assert.equal(play(scn(), [{ at: 0, ids: 2, cmd: { do: 'formation', form: 'square' } }], { tMax: 60 }).winner, 'E');
  const walk = f => play([{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'bunker', x: 400, z: 400 }], [...(f ? [{ at: 0, ids: 1, cmd: { do: 'formation', form: f } }] : []), { at: 0, ids: 1, cmd: { do: 'move', to: [0, -40] } }], { goal: { id: 1, x: 0, z: -40 }, tMax: 30, endless: true }).arrived;
  assert.ok(walk('column') < 0.75 * walk(null), `column ${walk('column')} s, line ${walk(null)} s`);
  const b = T.createBattle({ units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'P', type: 'tank', x: 9, z: 0 }] }); b.order(1, { do: 'formation', form: 'wedge' }); b.order(2, { do: 'formation', form: 'square' });
  assert.equal(b.byId.get(1).reform, T.CFG.form.reform.seconds, 'reforming takes a moment'); assert.equal(b.byId.get(2).form, 'line', 'vehicles have no formations');
});
test('dig in: three squads that dig in beat four attackers; in the open they lose', () => {
  const scn = () => [...row('P', 'rifle', 4, 60, { u: { order: 'advance' } }), ...row('E', 'rifle', 3, -4)];
  const open = play(scn(), [], { tMax: 200 }), dug = play(scn(), [{ at: 0, ids: [5, 6, 7], cmd: { do: 'digIn' } }], { tMax: 200 });
  assert.equal(open.winner, 'P'); assert.equal(dug.winner, 'E'); assert.equal(dug.units[4].cover, 'dug');
  const b = T.createBattle({ units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'bunker', x: 400, z: 400 }], endless: true }); b.order(1, { do: 'digIn' });
  for (let i = 0; i < 79; i++) b.step(); assert.equal(b.byId.get(1).cover, 'open', 'not dug in before 8 s'); b.step(); b.step(); assert.equal(b.byId.get(1).cover, 'dug');
  b.order(1, { do: 'move', to: [0, 20] }); for (let i = 0; i < 10; i++) b.step(); assert.equal(b.byId.get(1).cover, 'open', 'walking off the position abandons it');
});
test('stop: three squads stopped two seconds into a march toward a machine gun keep all 36 men; without the stop they lose more than half', () => {
  const scn = () => [...row('P', 'rifle', 3, 30), { side: 'E', type: 'mg', x: 0, z: -10 }, ...row('E', 'rifle', 2, -12)];
  const go = [{ at: 0, ids: [1, 2, 3], cmd: { do: 'move', to: [0, -30] } }];
  const on = play(scn(), [...go], { tMax: 60, endless: true }), stopped = play(scn(), [...go.map(x => Object.assign({}, x)), { at: 2, ids: [1, 2, 3], cmd: { do: 'stop' } }], { tMax: 60, endless: true });
  assert.equal(stopped.P.men, 36); assert.ok(on.P.men < 18, `without stop ${on.P.men} men left`);
});

// ---------- order rules ----------
test('order rules: queued waypoints, routing and dead squads ignore orders, unknown orders are refused', () => {
  const b = T.createBattle({ units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'P', type: 'rifle', x: 5, z: 0 }, { side: 'E', type: 'bunker', x: 400, z: 400 }], endless: true });
  b.order(1, { do: 'move', to: [10, 0] }); b.order(1, { do: 'move', to: [10, 10], queue: true }); assert.deepEqual(b.byId.get(1).path, [[10, 0], [10, 10]]);
  b.order(1, { do: 'attackMove', to: [0, 30] }); assert.deepEqual(b.byId.get(1).path, [[0, 30]], 'a new order replaces the route');
  b.byId.get(2).state = 'routing'; assert.equal(b.order([1, 2], { do: 'stop' }), 1);
  assert.throws(() => b.order(1, { do: 'dance' }), /Unknown order/);
  assert.deepEqual(T.ORDERS, ['move', 'attackMove', 'hold', 'fallBack', 'charge', 'attack', 'target', 'formation', 'digIn', 'stop']);
});

// ---------- a human side in a full match ----------
test('a human side builds, trains, sets a rally point and orders its squads through the same controls; the AI plays the other side', () => {
  const m = SK.createMatch({ P: { human: true }, E: { level: 'normal' }, seed: 3 }), c = m.control('P'), R = m.rules, run = T.createRunner(m.battle);
  assert.equal(c.train('rifle'), false, 'no barracks yet');
  const mp0 = m.sides.P.res.mp; assert.equal(c.build('barracks'), true); assert.equal(m.sides.P.res.mp, mp0 - R.buildings.barracks.mp);
  assert.equal(c.build('depot'), false, 'one building at a time');
  for (let i = 0; i < 19 * 60; i++) run.advance(1 / 60);
  assert.equal(m.sides.P.b.barracks, 1); c.setRally(0, 40);
  let trained = 0; while (c.train('rifle')) trained++;
  assert.ok(trained >= 1); assert.equal(c.can.train('rifle'), false); assert.ok(m.view('P').pop <= m.view('P').cap);
  for (let i = 0; i < 12 * 60; i++) run.advance(1 / 60);
  const fresh = m.view('P').mine.filter(u => u.id > 6); assert.ok(fresh.length >= 1); assert.deepEqual(fresh[0].path.length ? fresh[0].path[0] : [fresh[0].x, fresh[0].z].map(Math.round), [0, 40]);
  const mine = m.view('P').mine.map(u => u.id), theirs = m.view('E').mine.map(u => u.id);
  assert.equal(c.order(mine, { do: 'attackMove', to: [0, 10] }), true); assert.equal(c.order(theirs, { do: 'stop' }), false, 'cannot order the enemy');
  for (let i = 0; i < 60 * 60; i++) run.advance(1 / 60);
  assert.ok(m.sides.E.stats.orders > 0, 'the AI is playing'); assert.ok(m.view('E').mine.length + m.sides.E.stats.lostSquads > 2, 'the AI has trained');
});
