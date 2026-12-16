'use strict';
// Task 13: line of sight and spotting.
const test = require('node:test'), assert = require('node:assert');
const T = require('./tactics.js'), S = require('./scenarios.js');
const ridge = (x, z) => 6 * Math.exp(-((z / 7) ** 2)), flat = () => 0;
const bombard = (dz, sight) => ({ height: ridge, sight, tMax: 180, units: [...S.row('P', 'rifle', 3, dz), ...S.row('E', 'arty', 2, -30, { sp: 8 }), ...S.row('E', 'rifle', 2, -16, { sp: 8 })] });

test('line of sight: a 6 m ridge hides a squad 9 units behind it from a squad on the far side; on flat ground it is seen', () => {
  assert.equal(T.lineOfSight(ridge, 0, -16, 0, 9), false); assert.equal(T.lineOfSight(ridge, 0, -16, 0, -6), true);
  assert.equal(T.lineOfSight(ridge, 0, 0, 0, 9), true, 'from the crest you see down the back slope'); assert.equal(T.lineOfSight(flat, 0, -16, 0, 9), true);
});
test('reverse slope: three squads behind the crest come through two field guns and their observers untouched; seen, they are destroyed', () => {
  const hidden = T.simulate(bombard(9, true)), seen = T.simulate(bombard(9, false)), forward = T.simulate(bombard(-6, true));
  assert.equal(hidden.P.men, 36, `behind the crest with sight: ${hidden.P.men} men left`); assert.equal(hidden.decided, false, 'a standoff: nobody broke');
  assert.equal(seen.winner, 'E'); assert.ok(seen.P.men <= 6, `seen: ${seen.P.men} men left`);
  assert.equal(forward.winner, 'E', 'the same squads on the forward slope are seen and lose');
});
test('spotting: defenders behind the crest are first seen when the attackers reach the crest; on the forward slope within a second', () => {
  const first = dz => { const b = T.createBattle({ height: ridge, sight: true, tMax: 120, units: [...S.row('P', 'rifle', 3, dz), ...S.row('E', 'rifle', 3, -40, { u: { order: 'advance' } }), ...S.row('E', 'mortar', 2, -48, { sp: 8, u: { order: 'advance' } })] });
    while (b.t < 120 && !b.step()) if ([1, 2, 3].some(id => b.seen.E.has(id))) return { t: b.t, lead: Math.max(...b.units.filter(u => u.side === 'E' && u.type === 'rifle').map(u => u.z)) }; return null; };
  const rev = first(9), fwd = first(-6);
  assert.ok(rev && rev.lead >= -2, `behind the crest: first seen with the lead squad at z = ${rev && rev.lead.toFixed(1)}`); assert.ok(fwd && fwd.t <= 1, `forward slope: seen at ${fwd && fwd.t.toFixed(1)} s`);
});
test('ambush: a dug-in squad is seen only within 12 units, so it gets the first shots at a squad walking toward it', () => {
  const b = T.createBattle({ height: flat, sight: true, tMax: 60, units: [{ side: 'P', type: 'rifle', x: 0, z: 0, cover: 'dug' }, { side: 'E', type: 'rifle', x: 0, z: -40, order: 'advance' }] });
  let pFirst = null, eFirst = null; while (b.t < 60 && !b.step()) { const [p, e] = b.units; if (pFirst === null && p.lastShot > 0) pFirst = b.t; if (eFirst === null && e.lastShot > 0) eFirst = b.t; if (pFirst && eFirst) break; }
  assert.ok(pFirst !== null && (eFirst === null || eFirst - pFirst >= 0.4), `dug-in squad fired at ${pFirst}, the walking squad at ${eFirst}`);
});
test('sight off (the default) changes nothing: every proof battle gives the same result with sight left out', () => {
  for (const c of S.cases) assert.equal(JSON.stringify(T.simulate(c.scn()).units.map(u => [u.x, u.z, u.hp])), JSON.stringify(T.simulate(Object.assign(c.scn(), { sight: false })).units.map(u => [u.x, u.z, u.hp])));
});
