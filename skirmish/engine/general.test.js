// Run with:  node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const { runMatch, RULES } = require('./skirmish.js');
const { LEVELS, NO_CHEATS } = require('./general.js');
const { series } = require('./tournament.js');
const SEEDS = 6;

test('no stat cheats: every level plays the same units, income and fog; only decisions differ', () => {
  const m = runMatch({ P: { level: 'hard' }, E: { level: 'easy' }, seed: 2, tMax: 60 });
  assert.deepEqual(m.cheats.P, NO_CHEATS); assert.deepEqual(m.cheats.E, NO_CHEATS);
  for (const k in LEVELS) for (const key of Object.keys(LEVELS[k])) assert.ok(!/damage|hp|income|speed|vision|cost/i.test(key), `${k}.${key} looks like a stat`);
});
test('an explicit cheat is possible and is reported in the result', () => {
  const m = runMatch({ P: { level: 'easy', cheats: { income: 1.5 } }, E: { level: 'easy' }, seed: 2, tMax: 60 });
  assert.equal(m.cheats.P.income, 1.5); assert.equal(m.cheats.E.income, 1);
});
test('fog: before contact the general knows only where the enemy HQ is; the vision cheat shows everything', () => {
  let fog = null, all = null;
  runMatch({ P: { level: 'normal' }, E: { level: 'normal' }, seed: 4, tMax: 12, onSecond: (t, S) => { if (Math.round(t) === 8) fog = [...S.P.belief.values()].map(e => e.type); } });
  runMatch({ P: { level: 'normal', cheats: { vision: 'all' } }, E: { level: 'normal' }, seed: 4, tMax: 12, onSecond: (t, S) => { if (Math.round(t) === 8) all = [...S.P.belief.values()].map(e => e.type); } });
  assert.deepEqual(fog, ['hq']); assert.ok(all.length >= 3 && all.includes('rifle'));
});
test('economy: never over the population cap, never in debt, no vehicle before the factory', () => {
  runMatch({ P: { level: 'hard' }, E: { level: 'normal' }, seed: 3, onSecond: (t, S, U) => {
    for (const k of ['P', 'E']) { const s = S[k]; assert.ok(s.pop <= s.cap, `${k} pop ${s.pop} over cap ${s.cap} at ${t}`); for (const r of ['mp', 'steel', 'fuel']) assert.ok(s.res[r] >= 0);
      if (U.some(u => u.side === k && (u.type === 'tank' || u.type === 'acar'))) assert.ok(s.b.factory >= 1); }
  } });
});
test('build order: the hard general follows its plan', () => {
  const m = runMatch({ P: { level: 'hard' }, E: { level: 'easy' }, seed: 5 });
  assert.deepEqual(m.stats.P.buildings.slice(0, 4), LEVELS.hard.buildOrder.slice(0, 4));
});
test('cadence: orders given never exceed the level budget', () => {
  for (const k of ['easy', 'normal', 'hard']) { const m = runMatch({ P: { level: k }, E: { level: 'normal' }, seed: 6 }), L = LEVELS[k];
    assert.ok(m.stats.P.orders <= Math.ceil(m.t / L.tactical + 1) * L.orders, `${k} gave ${m.stats.P.orders} orders in ${m.t}s`); }
});
test('high ground: the general puts squads on the ridge at once and holds it against the easy general', () => {
  let share = 0, easyShare = 0, pts = 0, easyPts = 0, n = 0;
  for (let s = 1; s <= SEEDS; s++) for (const flip of [0, 1]) { const m = runMatch({ P: { level: flip ? 'easy' : 'normal' }, E: { level: flip ? 'normal' : 'easy' }, seed: s * 7 + flip }), a = flip ? 'E' : 'P', b = flip ? 'P' : 'E';
    assert.ok(m.stats[a].firstCrest !== null && m.stats[a].firstCrest <= 30, `two squads on the crest at ${m.stats[a].firstCrest}s`);
    share += m.stats[a].crestShare; easyShare += m.stats[b].crestShare; pts += m.points[a]; easyPts += m.points[b]; n++; }
  assert.ok(share / n >= 0.08, `share on high ground ${(share / n).toFixed(2)}`); assert.ok(share > 4 * easyShare, `${share.toFixed(2)} against ${easyShare.toFixed(2)}`);
  assert.ok(pts > 3 * easyPts, `ridge points ${pts} against ${easyPts}`);
});
test('retreat: shaken squads are pulled out below the morale threshold, most come back, fewer are lost for good', () => {
  let orders = 0, returns = 0, shA = 0, shB = 0, fA = 0, fB = 0, wins = 0, games = 0;
  const fielded = st => Object.values(st.built).reduce((x, y) => x + y, 0) + RULES.start.units.length;
  for (let s = 1; s <= SEEDS; s++) for (const flip of [0, 1]) { const A = { level: 'normal' }, B = { level: 'normal', over: { retreatM: 0 } }, m = runMatch({ P: flip ? B : A, E: flip ? A : B, seed: s * 7 + flip }), a = flip ? 'E' : 'P', b = flip ? 'P' : 'E';
    for (const e of m.log[a]) { if (e.k === 'withdraw') { orders++; assert.ok(e.M <= LEVELS.normal.retreatM, `withdrawn at morale ${e.M}`); assert.ok(e.M >= 20, 'ordered out before it broke'); } if (e.k === 'return') { returns++; assert.ok(e.M >= 72); } }
    assert.equal(m.log[b].filter(e => e.k === 'withdraw').length, 0);
    shA += m.stats[a].shattered; shB += m.stats[b].shattered; fA += fielded(m.stats[a]); fB += fielded(m.stats[b]); games++; if (m.winner === a) wins++; }
  assert.ok(orders >= 10, `${orders} withdraw orders`); assert.ok(returns >= 0.6 * orders, `${returns} of ${orders} returned`);
  assert.ok(shA / fA < shB / fB, `shattered ${(100 * shA / fA).toFixed(0)}% with retreat, ${(100 * shB / fB).toFixed(0)}% without`);
  assert.ok(wins >= 0.5 * games, `${wins} of ${games}`);
});
test('rush: the ridge-holding general holds its own against a twin that only attacks, with ridge points switched off', () => {
  const r = series({ level: 'normal' }, { level: 'normal', over: { useHighGround: false } }, SEEDS, { victory: 'annihilation' });
  assert.ok(r.a / r.games >= 0.4, `won ${r.a} of ${r.games}`);
});
test('combined arms: the hard general pushes on the enemy base only with fire support and a full wave', () => {
  let pushes = 0;
  for (let s = 1; s <= SEEDS; s++) { const m = runMatch({ P: { level: 'hard' }, E: { level: 'normal' }, seed: s });
    for (const e of m.log.P) if (e.k === 'posture' && e.to === 'push') { pushes++; const n = Object.values(e.comp).reduce((x, y) => x + y, 0);
      assert.ok((e.comp.mg || 0) + (e.comp.mortar || 0) >= 1, 'a machine gun or mortar in the wave'); assert.ok(n >= LEVELS.hard.waveMin, `${n} squads`);
      if (e.enemyVehiclesSeen > 0) assert.ok((e.comp.at || 0) + (e.comp.tank || 0) >= 1, 'anti-armour when armour has been seen'); } }
  assert.ok(pushes >= 3, `${pushes} pushes seen`);
});
test('difficulty: harder levels win more, with no stat cheats', () => {
  const ne = series({ level: 'normal' }, { level: 'easy' }, SEEDS), hn = series({ level: 'hard' }, { level: 'normal' }, SEEDS), he = series({ level: 'hard' }, { level: 'easy' }, SEEDS);
  assert.ok(ne.a / ne.games >= 0.75, `normal beat easy ${ne.a} of ${ne.games}`);
  assert.ok(hn.a / hn.games >= 0.65, `hard beat normal ${hn.a} of ${hn.games}`);
  assert.ok(he.a / he.games >= 0.75, `hard beat easy ${he.a} of ${he.games}`);
});
