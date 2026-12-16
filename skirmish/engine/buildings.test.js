'use strict';
// Task 17: buildings are engine units with hit points (bld:1, not counted as army). A depot feeds supply round it; destroyed, its supply goes.
const test = require('node:test'), assert = require('node:assert');
const T = require('./tactics.js'), S = require('./scenarios.js');
const cfg = () => { const c = JSON.parse(JSON.stringify(T.CFG)); c.units.depot = { cost: 80, cls: 'LIGHT', wpn: 'SMALL', men: 1, hp: 300, dps: 0, range: 0, speed: 0, supp: 0, vehicle: 1, bld: 1 }; return c; };
// P: a dug-in rifle line at z=0 fed only by a forward depot. E: a rifle line 30 back that attacks at 25 s, and one raider beside the depot.
// Both runs have the same armies and timing; the raider either holds or is sent at the depot first.
function raid(p, e, rt, doRaid) {
  const units = [...S.row('P', 'rifle', p, 0, { u: { cover: 'dug' } }), ...S.row('E', 'rifle', e, -30, { u: { order: 'hold' } })], lineE = units.map((u, i) => u.side === 'E' ? i + 1 : 0).filter(Boolean);
  const d = units.push({ side: 'P', type: 'depot', x: 0, z: 30 }), r = units.push({ side: 'E', type: rt, x: 34, z: 48, order: 'hold' });
  const b = T.createBattle({ units, tMax: 400, stall: 40, supply: { sources: [{ side: 'P', x: 0, z: 30, r: 60, unit: d }, { side: 'E', x: 0, z: -60, r: 60 }] } }, cfg());
  if (doRaid) b.order([r], { do: 'attack', target: d });
  let lost = null, sent = false;
  while (b.t < 400) { if (!sent && b.t >= 25) { for (const id of lineE) b.order([id], { do: 'attackMove', to: [b.byId.get(id).x, 4] }); sent = true; } if (lost === null && !b.byId.get(d).alive) lost = b.t; if (b.step()) break; }
  const line = s => b.units.filter(u => u.side === s && u.type === 'rifle').reduce((a, u) => a + (u.alive && u.state !== 'routing' ? Math.ceil(u.hp / 156 * 12) : 0), 0);
  return { r: b.result(), lost, P: line('P'), E: line('E') };
}
test('a depot is a target and buildings are not army: destroying it does not change the army totals', () => {
  const x = raid(4, 4, 'mortar', true); assert.ok(x.lost !== null && x.lost < 30, 'depot destroyed at ' + x.lost);
  assert.equal(x.r.P.squads, 4, 'the depot is not counted as a P squad');
});
test('losing the forward depot flips a supplied fight: mortar raid, 4 v 4 and 5 v 6 (judged on the rifle lines left standing)', () => {
  for (const [p, e] of [[4, 4], [5, 6]]) { const kept = raid(p, e, 'mortar', false), cut = raid(p, e, 'mortar', true);
    assert.ok(kept.P > kept.E, `${p} v ${e} depot kept: P ${kept.P} men v E ${kept.E}`); assert.ok(cut.E > cut.P && cut.P === 0 && cut.r.decided !== false, `${p} v ${e} depot lost at ${cut.lost}: P ${cut.P} v E ${cut.E}`); }
});
test('timing matters: a slower raid (tank, depot lost at about 34 s) flips 5 v 6 but not 4 v 4', () => {
  const a = raid(5, 6, 'tank', true), b = raid(4, 4, 'tank', true); assert.ok(a.E > a.P, `5v6 ${a.P} v ${a.E}`); assert.ok(b.P > b.E, `4v4 ${b.P} v ${b.E}`);
});
