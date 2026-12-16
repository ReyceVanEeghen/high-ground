// The battles the tests and the report both run. Each one isolates a single tactics system:
// it is fought twice, once with the system on and once with it off, and nothing else differs.
const row = (side, type, n, z, o = {}) => Array.from({ length: n }, (_, i) => Object.assign({ side, type, x: (i - (n - 1) / 2) * (o.sp || 5) + (o.x || 0), z }, o.u || {}));
const hill = (zc, h, w) => (x, z) => h * Math.exp(-(((z - zc) / w) ** 2));
const trench = { cover: 'trench', coverFace: 0 }, dug = { cover: 'dug', coverFace: 0 }, adv = { order: 'advance' };

module.exports = {
  row, hill,
  cases: [
    { id: 'elevation-duel', system: 'elevation', title: 'Two rifle squads on a 6-unit hill against two on the flat',
      scn: () => ({ height: hill(-4, 6, 5), units: [...row('P', 'rifle', 2, 5), ...row('E', 'rifle', 2, -4)] }), on: 'E', off: 'draw' },
    { id: 'elevation-uphill-attack', system: 'elevation', title: 'Five rifle squads attack four that hold a hill',
      scn: () => ({ tMax: 400, height: hill(-4, 6, 5), units: [...row('P', 'rifle', 5, 30, { u: adv }), ...row('E', 'rifle', 4, -4)] }), on: 'E', off: 'P' },
    { id: 'flank-rear', system: 'flank', title: 'Three against three, one squad placed behind the enemy line',
      scn: () => ({ units: [{ side: 'P', type: 'rifle', x: -2, z: 9 }, { side: 'P', type: 'rifle', x: 2, z: 9 }, { side: 'P', type: 'rifle', x: 0, z: -9 }, ...row('E', 'rifle', 3, 0, { sp: 4 })] }), on: 'P', off: 'undecided' },
    { id: 'cover-trench-frontal', system: 'cover', title: 'Three rifle squads attack two in a trench from the front',
      scn: () => ({ tMax: 400, units: [...row('P', 'rifle', 3, 30, { u: adv }), ...row('E', 'rifle', 2, 0, { u: trench })] }), on: 'E', off: 'P' },
    { id: 'suppression-mg-holds', system: 'suppression', title: 'Three rifle squads advance on one machine-gun nest',
      scn: () => ({ units: [...row('P', 'rifle', 3, 40, { u: adv }), { side: 'E', type: 'mg', x: 0, z: 0 }] }), on: 'E', off: 'P' },
    { id: 'morale-attack-breaks', system: 'morale', title: 'Five rifle squads advance on three in a trench',
      scn: () => ({ tMax: 400, units: [...row('P', 'rifle', 5, 30, { sp: 3, u: adv }), ...row('E', 'rifle', 3, 0, { sp: 3, u: trench })] }), on: 'E', off: 'P' },
    { id: 'formation-line-vs-column', system: 'formations', title: 'A squad in line trades fire with one in column',
      scn: () => ({ units: [{ side: 'P', type: 'rifle', x: 0, z: 5 }, { side: 'E', type: 'rifle', x: 0, z: -5, form: 'column' }] }), on: 'P', off: 'draw' },
    { id: 'formation-square-vs-cavalry', system: 'formations', title: 'Cavalry charge a squad that has formed square',
      scn: () => ({ units: [{ side: 'P', type: 'cav', x: 0, z: 30, order: 'charge' }, { side: 'E', type: 'rifle', x: 0, z: 0, form: 'square' }] }), on: 'E', off: 'P' },
    { id: 'counter-at-vs-tank', system: 'counters', title: 'Two anti-tank guns (60) against one tank (85)',
      scn: () => ({ units: [...row('P', 'at', 2, 12, { sp: 4 }), { side: 'E', type: 'tank', x: 0, z: 0, order: 'advance' }] }), on: 'P', off: 'E' },
    { id: 'counter-rifles-vs-at', system: 'counters', title: 'Two rifle squads (40) advance on one anti-tank gun (30)',
      scn: () => ({ units: [...row('P', 'rifle', 2, 30, { u: adv }), { side: 'E', type: 'at', x: 0, z: 0 }] }), on: 'P', off: 'E' },
  ],
  // Extra battles used by individual tests.
  frontal3v3: () => ({ units: [...row('P', 'rifle', 3, 9, { sp: 4 }), ...row('E', 'rifle', 3, 0, { sp: 4 })] }),
  trenchEnfilade: () => ({ tMax: 400, units: [{ side: 'P', type: 'rifle', x: 30, z: 0, order: 'advance' }, { side: 'P', type: 'rifle', x: 30, z: -4, order: 'advance' }, { side: 'P', type: 'rifle', x: 30, z: 4, order: 'advance' }, ...row('E', 'rifle', 2, 0, { sp: 3, u: trench })] }),
  supportedAttack: () => ({ units: [...row('P', 'rifle', 3, 30, { u: adv }), { side: 'P', type: 'mg', x: 0, z: 14 }, ...row('E', 'rifle', 4, 0, { sp: 3.5, u: dug })] }),
  cavVsLine: () => ({ units: [{ side: 'P', type: 'cav', x: 0, z: 30, order: 'charge' }, { side: 'E', type: 'rifle', x: 0, z: 0 }] }),
  mortarVs: form => ({ tMax: 20, units: [{ side: 'P', type: 'mortar', x: 0, z: 18 }, ...row('E', 'rifle', 2, 0, { sp: 2, u: { form } })] }),
  army: (side, comp, z, order) => { const out = []; let r = 0; for (const [t, n] of comp) { out.push(...row(side, t, n, z + (side === 'P' ? r * 4 : -r * 4), { sp: 4, u: { order } })); r++; } return out; },
  FORCES: { tanks: [['tank', 2]], rifles: [['rifle', 9]], at: [['at', 6]] },
};
