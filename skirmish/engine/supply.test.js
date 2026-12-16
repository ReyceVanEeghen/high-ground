'use strict';
// Task 14: supply, capture points and reinforcement.
const test = require('node:test'), assert = require('node:assert');
const T = require('./tactics.js'), S = require('./scenarios.js');

// Task 14's flip test was replaced in Task 17: it killed a bunker as the depot, and the bunker's own army value made the flip,
// not supply (re-checked with the line's men: 3v4 P 12 v E 22 kept, P 9 v E 24 cut). The honest test is in buildings.test.js.
test('out of supply: after 4 s a squad fires at 35% and its morale stops recovering', () => {
  const b = T.createBattle({ endless: true, tMax: 30, units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'bunker', x: 300, z: 300 }], supply: { sources: [{ side: 'P', x: 200, z: 200, r: 10 }] } });
  const u = b.byId.get(1); for (let i = 0; i < 30; i++) b.step(); assert.ok(u.outFor < 4 + 1e-9 && u.outFor > 2.9);
  for (let i = 0; i < 60; i++) b.step(); assert.ok(u.outFor > 4);
  const tgt = { id: 9, side: 'E', type: 'rifle', x: 0, z: -8, face: 0, form: 'line', cover: 'open', hp: 156, S: 0, M: 100, state: 'steady', moving: false };
  const full = T.resolveFire(Object.assign({}, u, { outFor: 0 }), tgt, b.world), low = T.resolveFire(u, tgt, b.world);
  assert.ok(Math.abs(low.damage / full.damage - 0.35) < 1e-9); u.M = 50; u.lastHit = -99; b.step(); b.step(); assert.equal(u.M, 50, 'no recovery while cut off');
});
test('reinforcement: a battered squad near its depot gets men back, paying the same Manpower for every man; none when out of range or broke', () => {
  const price = Math.round(T.CFG.units.rifle.cost * 1.1) / T.CFG.units.rifle.men; let paid = 0, purse = 1e9;
  const pay = () => { if (purse < price) return false; purse -= price; paid += price; return true; };
  const run = (x, money) => { purse = money; paid = 0; const b = T.createBattle({ endless: true, tMax: 60, units: [{ side: 'P', type: 'rifle', x, z: 0 }, { side: 'E', type: 'bunker', x: 300, z: 300 }], supply: { sources: [{ side: 'P', x: 0, z: 10, r: 40 }], pay } });
    const u = b.byId.get(1); u.hp = 156 / 12 * 5; for (let i = 0; i < 400; i++) b.step(); return { men: Math.ceil(u.hp / 156 * 12 - 1e-9), paid }; };
  const near = run(0, 1e9); assert.equal(near.men, 12); assert.ok(Math.abs(near.paid - 7 * price) < 1e-6, `paid ${near.paid} for 7 men at ${price}`);
  assert.equal(run(30, 1e9).men, 5, 'in supply but too far from the depot: no reinforcements'); assert.equal(run(0, price * 2).men, 7, 'stops when the money runs out');
});
test('capture points: holding a point alone for 10 s takes it, and it then supplies squads within 22 units', () => {
  const b = T.createBattle({ endless: true, tMax: 40, units: [{ side: 'P', type: 'rifle', x: 0, z: 0 }, { side: 'E', type: 'bunker', x: 300, z: 300 }], supply: { sources: [{ side: 'P', x: 0, z: 90, r: 20 }], points: [{ x: 2, z: 2 }] } });
  const u = b.byId.get(1); for (let i = 0; i < 95; i++) b.step(); assert.equal(b.points[0].owner, null); assert.equal(u.supplied, false);
  for (let i = 0; i < 10; i++) b.step(); assert.equal(b.points[0].owner, 'P'); b.step(); assert.equal(u.supplied, true);
});
