'use strict';
const test = require('node:test'), assert = require('node:assert');
const T = require('../engine/tactics.js'), { ORDER, ERAS, eraConfig, WEAPONS, TARGETS } = require('../engine/eras.js'), B = require('./balance.js'), { eraProofs } = require('./proofs.js');
const BUDGETS = [220, 330, 550], M = {};
const matrix = (id, b) => M[id + b] || (M[id + b] = B.matrix(eraConfig(id), ERAS[id].field, b));

test('the eras are WWII, Rome, Napoleonic and Knights, in that order, and nothing else (no sci-fi)', () => {
  assert.deepEqual(ORDER, ['ww', 'rome', 'nap', 'med']); assert.deepEqual(Object.keys(ERAS), ORDER);
  const banned = /viking|samurai|wild west|cowboy|cold war|sci-?fi|hover|plasma|laser|ion cannon|alloy|energy/i;
  for (const id of ORDER) { assert.ok(!banned.test(ERAS[id].name)); assert.ok(!Object.values(ERAS[id].labels).some(l => banned.test(l)), id + ' labels'); for (const u of Object.values(ERAS[id].units)) assert.ok(!banned.test(u.name), u.name); }
});
test('every unit in every era is built from the shared weapon and target classes', () => {
  for (const id of ORDER) for (const [k, u] of Object.entries(ERAS[id].units)) {
    assert.ok(WEAPONS.includes(u.wpn), `${id} ${k} weapon ${u.wpn}`); assert.ok(TARGETS.includes(u.cls), `${id} ${k} class ${u.cls}`);
    for (const f of ['name', 'slot', 'role', 'from', 'cost', 'men', 'hp', 'price', 'pop', 'buildTime']) assert.ok(u[f] !== undefined, `${id} ${k} has no ${f}`);
    assert.ok(u.dps > 0 || u.shell || u.melee, `${id} ${k} cannot hurt anything`);
  }
});
test('an era config holds that era\'s units and no other era\'s', () => {
  for (const id of ORDER) assert.deepEqual(Object.keys(eraConfig(id).units).sort(), [...Object.keys(ERAS[id].units), 'hq'].sort());
  assert.deepEqual(eraConfig('rome').counter, T.DEFAULTS.counter, 'the counter table is shared, not per era');
});
test('every era fills the seven field roles the enemy general plans with, plus a fort', () => {
  for (const id of ORDER) for (const r of ['line', 'shock', 'support', 'indirect', 'siege', 'fast', 'heavy', 'fort']) assert.ok(ERAS[id].roles[r] && ERAS[id].roles[r].length, `${id} has no ${r}`);
});
test('prices: the three resources add up to the balance cost, line troops cost only manpower, vehicles burn fuel', () => {
  for (const id of ORDER) for (const [k, u] of Object.entries(ERAS[id].units)) {
    const p = u.price; assert.equal(p.manpower + p.steel + p.fuel, Math.round(u.cost * 1.1), `${id} ${k}`); assert.ok(p.manpower >= 0 && p.steel >= 0 && p.fuel >= 0);
    if (u.role === 'line') assert.equal(p.steel + p.fuel, 0, `${id} ${k}`);
    if (u.cls === 'LIGHT' || u.cls === 'ARMOR' || u.cls === 'CAV') assert.ok(p.fuel > 0, `${id} ${k} costs no ${ERAS[id].labels.fuel}`);
  }
});
test('duels are fought at equal cost: the two sides never differ by more than 6%', () => {
  for (const id of ORDER) { const c = eraConfig(id), k = ERAS[id].field; for (const b of BUDGETS) for (const x of k) for (const y of k) if (x !== y) assert.ok(B.counts(c, x, y, b).gap <= 0.06, `${id} ${x} v ${y} at ${b}`); }
});
for (const id of ORDER) {
  test(`${ERAS[id].name}: every unit has a counter at equal cost, at three army sizes`, () => {
    for (const b of BUDGETS) assert.deepEqual(matrix(id, b).noCounter, [], `nothing beats these at ${b}`);
  });
  test(`${ERAS[id].name}: no unit beats every other unit, at three army sizes`, () => {
    for (const b of BUDGETS) assert.deepEqual(matrix(id, b).dominant, [], `dominant at ${b}`);
  });
  test(`${ERAS[id].name}: no unit is useless (each beats at least one other), at three army sizes`, () => {
    for (const b of BUDGETS) assert.deepEqual(matrix(id, b).beatsNothing, [], `beats nothing at ${b}`);
  });
  test(`${ERAS[id].name}: a mirror match of line troops is a draw`, () => {
    const k = ERAS[id].roles.line[0], r = T.simulate({ tMax: 200, units: [...B.block(eraConfig(id), 'P', k, 4, 12, 'advance'), ...B.block(eraConfig(id), 'E', k, 4, -12, 'advance')] }, eraConfig(id));
    assert.equal(r.winner, 'draw'); assert.equal(r.P.men, r.E.men);
  });
  test(`${ERAS[id].name}: high ground, flank, cover, morale and formations each change who wins`, () => {
    const r = eraProofs(id).filter(x => ['elevation', 'flank', 'cover', 'morale', 'formations'].includes(x.system));
    assert.equal(r.length, 7); for (const x of r) assert.ok(x.holds, `${x.id}: ${x.on} with it on, ${x.off} with it off`);
  });
}
test('proof battles that depend on a particular weapon: 10 of 10 in WWII, 9 of 10 in Rome, 7 of 8 in the Napoleonic and Knights eras', () => {
  const n = id => { const r = eraProofs(id); return [r.filter(x => x.holds).length, r.filter(x => x.holds !== null).length]; };
  assert.deepEqual(n('ww'), [10, 10]); assert.deepEqual(n('med'), [7, 8]); assert.deepEqual(n('rome'), [9, 10]); assert.deepEqual(n('nap'), [7, 8]);
});
test('Rome: a war elephant is armoured but can panic; a tank cannot', () => {
  let panicked = false, tankPanicked = false;
  T.simulate({ tMax: 120, units: [{ side: 'P', type: 'elephant', x: 0, z: 14, order: 'advance' }, ...[-6, -2, 2, 6].map(x => ({ side: 'E', type: 'velites', x, z: -8 }))], onStep: (t, U) => { if (U[0].state === 'routing') panicked = true; } }, eraConfig('rome'));
  T.simulate({ tMax: 120, units: [{ side: 'P', type: 'tank', x: 0, z: 14, order: 'advance' }, ...[-6, -2, 2, 6].map(x => ({ side: 'E', type: 'at', x, z: -8 }))], onStep: (t, U) => { if (U[0].state === 'routing') tankPanicked = true; } }, eraConfig('ww'));
  assert.ok(panicked); assert.ok(!tankPanicked);
});
test('the classic counters hold in every era that has the units', () => {
  const beats = (id, a, b) => matrix(id, 330).beats[a].includes(b);
  assert.ok(beats('ww', 'at', 'tank')); assert.ok(beats('ww', 'mg', 'cav')); assert.ok(beats('ww', 'tank', 'rifle'));
  assert.ok(beats('rome', 'velites', 'elephant')); assert.ok(beats('rome', 'equites', 'archers')); assert.ok(beats('rome', 'legion', 'equites')); assert.ok(beats('rome', 'scorpion', 'equites'));
  assert.ok(beats('nap', 'hussars', 'cannon')); assert.ok(beats('nap', 'horsegun', 'cuirassiers')); assert.ok(beats('nap', 'line', 'hussars')); assert.ok(beats('nap', 'grenadiers', 'line'));
  assert.ok(beats('med', 'pikemen', 'knights')); assert.ok(beats('med', 'pikemen', 'hobelars')); assert.ok(beats('med', 'crossbow', 'knights')); assert.ok(beats('med', 'knights', 'longbow')); assert.ok(beats('med', 'knights', 'trebuchet'));
});
