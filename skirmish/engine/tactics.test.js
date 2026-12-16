// Run with:  node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('./tactics.js');
const S = require('./scenarios.js');

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) <= eps, `expected ${b}, got ${a}`);
const off = sys => T.makeConfig({ on: { [sys]: false } });
const outcome = r => (r.decided || r.winner === 'draw' ? r.winner : 'undecided');

test('mirror match is an exact draw, so every difference below comes from the system under test', () => {
  const r = T.simulate({ units: [...S.row('P', 'rifle', 3, 6), ...S.row('E', 'rifle', 3, -6)] });
  assert.equal(r.winner, 'draw');
  assert.equal(r.P.men, r.E.men);
  assert.equal(r.P.firstRout, r.E.firstRout);
});

// ---- every system: same battle, system on and off, different result ----
for (const c of S.cases) {
  test(`${c.system}: ${c.title}`, () => {
    const on = T.simulate(c.scn()), without = T.simulate(c.scn(), off(c.system));
    assert.equal(outcome(on), c.on, `with ${c.system} on`);
    if (c.off === 'undecided') assert.ok(!(without.decided && without.winner === c.on), `with ${c.system} off the ${c.on} side must not win outright`);
    else assert.equal(outcome(without), c.off, `with ${c.system} off`);
    assert.notEqual(outcome(on), outcome(without), 'the system must change the result');
  });
}

// ---- elevation ----
test('elevation: formula values', () => {
  near(T.elevationDamage(0), 1); near(T.elevationDamage(4), 1.2285); near(T.elevationDamage(-4), 0.7715); near(T.elevationDamage(100), 1.3); near(T.elevationDamage(-100), 0.7);
  near(T.elevationRange(4), 2); near(T.elevationRange(40), 5); near(T.elevationRange(-40), -2);
  near(T.slopeSpeed(0), 1); near(T.slopeSpeed(0.2), 0.76); near(T.slopeSpeed(1), 0.55); near(T.slopeSpeed(-1), 1.15);
});
test('elevation: the hill is worth the same to whichever side holds it', () => {
  const a = T.simulate({ height: S.hill(-4, 6, 5), units: [...S.row('P', 'rifle', 2, 5), ...S.row('E', 'rifle', 2, -4)] });
  const b = T.simulate({ height: S.hill(4, 6, 5), units: [...S.row('P', 'rifle', 2, 4), ...S.row('E', 'rifle', 2, -5)] });
  assert.equal(a.winner, 'E'); assert.equal(b.winner, 'P');
  assert.equal(a.E.men, b.P.men); assert.equal(a.P.men, b.E.men);
});

// ---- flank ----
test('flank: arcs and multipliers', () => {
  const face = 0; // target faces +z
  near(T.angleOff(face, 0, 0, 0, 10), 0); near(T.angleOff(face, 0, 0, 10, 0), 90); near(T.angleOff(face, 0, 0, 0, -10), 180);
  assert.deepEqual([0, 60, 61, 120, 121, 180].map(d => T.flankArc(d)), [0, 0, 1, 1, 2, 2]);
  assert.deepEqual([0, 1, 2].map(a => T.flankDamage(a, 'INF', 'line')), [1, 1.35, 1.75]);
  assert.deepEqual([0, 1, 2].map(a => T.flankDamage(a, 'ARMOR', 'line')), [0.75, 1.3, 1.9]);
  assert.deepEqual([0, 1, 2].map(a => T.flankDamage(a, 'INF', 'square')), [1, 1, 1]);
  assert.deepEqual([0, 1, 2].map(a => T.flankMorale(a, 'line')), [1, 1.5, 2]);
});
test('flank: the same three squads draw from the front and win from the rear', () => {
  const frontal = T.simulate(S.frontal3v3()), rear = T.simulate(S.cases.find(c => c.id === 'flank-rear').scn());
  assert.equal(frontal.winner, 'draw');
  assert.equal(rear.winner, 'P'); assert.ok(rear.decided);
  assert.ok(rear.E.firstRout < frontal.E.firstRout / 4, `enemy broke at ${rear.E.firstRout}s against ${frontal.E.firstRout}s frontally`);
  assert.ok(rear.P.men >= 2 * frontal.P.men, `kept ${rear.P.men} men against ${frontal.P.men}`);
});

// ---- cover ----
test('cover: values, and cover only works inside its arc', () => {
  const c = T.CFG.cover;
  assert.deepEqual(['open', 'woods', 'dug', 'trench', 'bunker'].map(k => c[k].direct), [1, 0.75, 0.55, 0.4, 0.25]);
  const at = deg => [Math.sin(deg * Math.PI / 180) * 10, Math.cos(deg * Math.PI / 180) * 10];
  assert.equal(T.coverApplies('trench', 0, 0, 0, ...at(74)), true);
  assert.equal(T.coverApplies('trench', 0, 0, 0, ...at(76)), false);
  assert.equal(T.coverApplies('woods', 0, 0, 0, ...at(170)), true);
  near(T.coverDamage('trench', true, 'direct'), 0.4); near(T.coverDamage('trench', true, 'splash'), 0.6);
  near(T.coverDamage('trench', true, 'close'), 1); near(T.coverDamage('trench', false, 'direct'), 1);
});
test('cover: a trench that stops a frontal attack falls to the same squads from its flank', () => {
  const frontal = T.simulate(S.cases.find(c => c.id === 'cover-trench-frontal').scn()), enfilade = T.simulate(S.trenchEnfilade());
  assert.equal(frontal.winner, 'E'); assert.equal(enfilade.winner, 'P');
  assert.ok(enfilade.P.men > frontal.P.men);
});

// ---- suppression ----
test('suppression: formula values', () => {
  near(T.suppFire(0), 1); near(T.suppFire(20), 1); near(T.suppFire(50), 0.7); near(T.suppFire(80), 0.4); near(T.suppFire(100), 0.4);
  near(T.suppSpeed(50), 0.75); near(T.suppSpeed(80), 0.5);
  assert.equal(T.isPinned(79.9), false); assert.equal(T.isPinned(80), true);
});
test('suppression: a machine gun halves the fire of a squad in the open within three seconds', () => {
  let halvedAt = null;
  T.simulate({ tMax: 8, units: [{ side: 'P', type: 'rifle', x: 0, z: 14 }, { side: 'E', type: 'mg', x: 0, z: 0 }], onStep: (t, U) => { if (halvedAt === null && T.suppFire(U[0].S) <= 0.6) halvedAt = t; } });
  assert.ok(halvedAt !== null && halvedAt <= 3, `fire halved at ${halvedAt}s`);
});
test('suppression: a machine gun pins a dug-in squad before it breaks', () => {
  let pinnedAt = null, routedAt = null;
  T.simulate({ tMax: 20, units: [{ side: 'P', type: 'rifle', x: 0, z: 14, cover: 'dug', coverFace: 180 }, { side: 'E', type: 'mg', x: 0, z: 0 }],
    onStep: (t, U) => { if (pinnedAt === null && T.isPinned(U[0].S)) pinnedAt = t; if (routedAt === null && U[0].state === 'routing') routedAt = t; } });
  assert.ok(pinnedAt !== null && pinnedAt <= 8, `pinned at ${pinnedAt}s`);
  assert.ok(routedAt === null || routedAt > pinnedAt, `routed at ${routedAt}s`);
});
test('suppression: covering fire costs the attacker fewer men', () => {
  const on = T.simulate(S.supportedAttack()), without = T.simulate(S.supportedAttack(), off('suppression'));
  assert.equal(on.winner, 'P');
  assert.ok(on.P.men >= without.P.men + 4, `${on.P.men} men left with suppression, ${without.P.men} without`);
  assert.equal(on.P.firstRout, null);
});

// ---- morale ----
test('morale: thresholds and loss', () => {
  assert.equal(T.moraleState(60, false), 'steady'); assert.equal(T.moraleState(59.9, false), 'shaken');
  assert.equal(T.moraleState(24.9, false), 'routing'); assert.equal(T.moraleState(49.9, true), 'routing'); assert.equal(T.moraleState(50, true), 'steady');
  near(T.moraleLoss(0.1, {}), 12); near(T.moraleLoss(0.1, { cover: 0.5 }), 6); near(T.moraleLoss(0.1, { outnumbered: true, suppressed: true }), 18.75);
});
test('morale: a beaten side breaks and keeps men; with morale off it dies where it stands', () => {
  const scn = () => ({ units: [...S.row('P', 'rifle', 3, 4), ...S.row('E', 'rifle', 2, -4)] });
  const on = T.simulate(scn()), without = T.simulate(scn(), off('morale'));
  assert.equal(on.winner, 'P'); assert.equal(without.winner, 'P');
  assert.ok(on.E.men > 0 && on.E.destroyed === 0); assert.equal(without.E.men, 0);
  assert.ok(on.t < without.t);
});
test('morale: losing a neighbouring squad costs 10 morale', () => {
  let seen = null;
  T.simulate({ tMax: 30, units: [...S.row('P', 'arty', 3, 30, { sp: 3 }), { side: 'E', type: 'mg', x: 0, z: 0 }, { side: 'E', type: 'rifle', x: 10, z: 0 }],
    onStep: (t, U) => { const mg = U[3], rifle = U[4]; if (seen === null && !mg.alive) seen = rifle.M; } });
  assert.ok(seen !== null, 'the nest was destroyed'); near(seen, 90, 0.6);
});

// ---- formations ----
test('formations: table values', () => {
  const f = T.CFG.form;
  assert.deepEqual(['line', 'column', 'wedge', 'square'].map(k => f[k].fire), [1, 0.4, 0.8, 0.6]);
  assert.deepEqual(['line', 'column', 'wedge', 'square'].map(k => f[k].speed), [1, 1.4, 1, 0.35]);
  assert.deepEqual(['line', 'column', 'wedge', 'square'].map(k => f[k].splash), [1, 1.3, 1, 1.5]);
});
test('formations: a column marches 1.4 times as far as a line in the same time', () => {
  const end = {};
  T.simulate({ tMax: 5, units: [{ side: 'P', type: 'rifle', x: -5, z: 100, path: [[-5, 0]] }, { side: 'P', type: 'rifle', x: 5, z: 100, form: 'column', path: [[5, 0]] }, { side: 'E', type: 'rifle', x: 0, z: -200 }],
    onStep: (t, U) => { end.line = 100 - U[0].z; end.column = 100 - U[1].z; } });
  near(end.column / end.line, 1.4, 0.01);
});
test('formations: cavalry ride down a line and break on a square', () => {
  const line = T.simulate(S.cavVsLine()), square = T.simulate(S.cases.find(c => c.id === 'formation-square-vs-cavalry').scn());
  assert.equal(line.winner, 'P'); assert.equal(square.winner, 'E');
});
test('formations: a square pays for it under mortar fire', () => {
  const line = T.simulate(S.mortarVs('line')), square = T.simulate(S.mortarVs('square'));
  const lost = r => r.E.menStart - r.E.men;
  assert.ok(lost(square) >= 1.4 * lost(line), `square lost ${lost(square)} men, line lost ${lost(line)}`);
});

// ---- counters ----
test('counters: table values', () => {
  near(T.counter('SMALL', 'ARMOR'), 0.05); near(T.counter('AT', 'ARMOR'), 2); near(T.counter('MG', 'CAV'), 1.8); near(T.counter('MELEE', 'GUN'), 2.2); near(T.counter('HE', 'FORT'), 1.3);
});
test('counters: tanks beat rifles, rifles beat anti-tank guns, anti-tank guns beat tanks, at equal cost', () => {
  const F = S.FORCES, fight = (a, b, aOrder, bOrder) => T.simulate({ tMax: 400, units: [...S.army('P', F[a], aOrder === 'advance' ? 30 : 8, aOrder), ...S.army('E', F[b], bOrder === 'advance' ? -30 : -8, bOrder)] });
  const cost = k => F[k].reduce((s, [t, n]) => s + T.CFG.units[t].cost * n, 0);
  assert.ok(Math.max(cost('tanks'), cost('rifles'), cost('at')) / Math.min(cost('tanks'), cost('rifles'), cost('at')) < 1.07);
  const r1 = fight('tanks', 'rifles', 'advance', 'hold'), r2 = fight('rifles', 'at', 'advance', 'hold'), r3 = fight('at', 'tanks', 'hold', 'advance');
  for (const r of [r1, r2, r3]) { assert.equal(r.winner, 'P'); assert.ok(r.decided); }
});
test('counters: without the table the cycle is gone', () => {
  const F = S.FORCES, c = off('counters');
  const r = T.simulate({ tMax: 400, units: [...S.army('P', F.at, 8, 'hold'), ...S.army('E', F.tanks, -30, 'advance')] }, c);
  const q = T.simulate({ tMax: 400, units: [...S.army('P', F.rifles, 30, 'advance'), ...S.army('E', F.at, -8, 'hold')] }, c);
  assert.ok(!(r.winner === 'P' && r.decided) || !(q.winner === 'P' && q.decided), 'at least one leg of the cycle must fail');
});

// ---- composition ----
test('resolveFire: damage is exactly the product of its parts', () => {
  const world = { h: (x, z) => (z < 0 ? 5 : 0) };
  const a = { type: 'rifle', x: 0, z: -6, face: 0, form: 'line', hp: 120, S: 50, state: 'shaken', cover: 'open' };
  const t = { type: 'rifle', x: 0, z: 4, face: 0, form: 'line', hp: 156, S: 0, state: 'steady', cover: 'open' };
  const r = T.resolveFire(a, t, world), p = r.parts;
  near(r.damage, 9 * p.strength * p.counter * p.elevation * p.flank * p.cover * p.form * p.suppression * p.morale * p.pin * p.moving, 1e-9);
  near(p.strength, 120 / 156); near(p.elevation, 1 + 0.3 * Math.tanh(5 / 4)); assert.equal(r.arc, 2); near(p.flank, 1.75); near(p.suppression, 0.7); near(p.morale, 0.75);
});
test('every system switched off gives a plain damage race', () => {
  const none = T.makeConfig({ on: { elevation: false, flank: false, cover: false, suppression: false, morale: false, formations: false, counters: false } });
  const r = T.resolveFire({ type: 'rifle', x: 0, z: -6, face: 0, form: 'column', hp: 156, S: 90, state: 'shaken' }, { type: 'tank', x: 0, z: 4, face: 0, form: 'line', hp: 500, S: 0, state: 'steady', cover: 'trench' }, { h: () => 0 }, none);
  near(r.damage, 9);
});

// ---- orders added while building the enemy general ----
test('defensive stance: a squad on a leash steps out to meet an attack, never past the leash, and goes back after', () => {
  let far = 0, endOff = null;
  T.simulate({ tMax: 80, endless: true, units: [{ side: 'P', type: 'rifle', x: 0, z: 0, order: 'hold' }, { side: 'E', type: 'cav', x: 9, z: -14, order: 'hold' }],
    onStep: (t, U) => { if (t < 0.3) U[0].leash = { x: 0, z: 0, r: 6 }; const off = Math.hypot(U[0].x, U[0].z); if (off > far) far = off; endOff = off; } });
  assert.ok(far > 2, `stepped out ${far.toFixed(1)}`); assert.ok(far <= 6.01, `stayed inside the leash: ${far.toFixed(2)}`); assert.ok(endOff < 1.5, `returned to its post: ${endOff.toFixed(2)}`);
});
test('fall back: a squad ordered to withdraw keeps its front to the enemy; a marching squad halts to return fire', () => {
  let face = null, halted = false;
  T.simulate({ tMax: 6, endless: true, units: [{ side: 'P', type: 'rifle', x: 0, z: 8, path: [[0, 40]] }, { side: 'P', type: 'rifle', x: 12, z: 30, path: [[12, 4]] }, { side: 'E', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'rifle', x: 12, z: -6 }],
    onStep: (t, U) => { if (t < 0.3) U[0].fallback = true; if (t > 2 && t < 2.3) face = U[0].face; if (t > 5.5 && U[1].z > 5.5) halted = true; } });
  assert.ok(Math.abs(Math.cos(face) - Math.cos(Math.PI)) < 0.05, 'still facing the enemy while moving away'); assert.ok(halted, 'stopped short of its destination to fight');
});

// ---- spatial grid ----
test('grid: every proof battle and a 240-squad battle end identically with the grid on and off', () => {
  const sig = r => JSON.stringify(r.units.map(u => [u.id, u.x, u.z, u.hp, u.M, u.S, u.state, u.alive, u.gone])) + r.winner + r.t;
  for (const c of S.cases) assert.equal(sig(T.simulate(c.scn())), sig(T.simulate(Object.assign(c.scn(), { grid: false }))), c.id);
  const big = () => ({ tMax: 40, units: [...S.row('P', 'rifle', 60, 8, { sp: 3 }), ...S.row('P', 'mortar', 20, 24, { sp: 9 }), ...S.row('P', 'tank', 20, 14, { sp: 9, u: { order: 'advance' } }), ...S.row('P', 'cav', 20, 40, { sp: 9, u: { order: 'charge' } }),
    ...S.row('E', 'rifle', 60, -8, { sp: 3 }), ...S.row('E', 'mg', 20, -12, { sp: 9 }), ...S.row('E', 'at', 20, -14, { sp: 9 }), ...S.row('E', 'rifle', 20, -40, { sp: 9, u: { order: 'advance' } })] });
  assert.equal(sig(T.simulate(big())), sig(T.simulate(Object.assign(big(), { grid: false }))), '240 squads');
});
