/* High Ground: Base Battle rules. Every number for the base, the economy, troop prices and the enemy general lives here.
   Income and upkeep are per minute of battle time. Prices are [first, second, third] resource. Troop keys are the live game's own unit types. */
(function (root) {
'use strict';
const SHARED = {
  /* nerve lost to hits is multiplied by this (campaign untouched). 0.8 brings the worst moment from about 48% of an army running to 42% (tools/tactics/README.md) */
  calm: .8,
  plots: 5, queueMax: 5, repeatBuilding: .5,                  // each further copy of a building adds half its list price
  hp: { hq: 3000, bar: 800, fac: 1000, dep: 500 }, hqGun: { dps: 24, range: 13 },
  max: { bar: 3, fac: 2, dep: 3 },
  surcharge: { per: .15, most: 2 },                           // past the free copies, each one adds 15%, up to double
  refund: .75, killPay: .1, killPayBehind: 2,                // paid in the second resource, doubled while the enemy owns the ridge
  reserves: { speed: 2.5, window: 45, within: 24 },          // faster training while the enemy owns the ridge and you are fighting for it
  refit: { perSec: .05, price: .5, unhurt: 5 }, hqTrain: .5,
  capture: { secs: 6, ridge: 10, supply: 8 },
  score: { from: 60, lead: 140, clock: 420 },
  arms: { near: 18, need: 3, dmg: 1.15, guard: .85 },                     // combined arms: three different troops close together deal 15% more and take 15% less
  /* When a squad breaks, friends near it lose nerve. Mixed groups and squares lose half. Panic alone can shake a squad down to `floor`
     but never break it (a squad breaks under 22), so one bad moment can't run down the whole line by itself. */
  trample: 1, panic: { near: 12, loss: 7, firm: .5, floor: 26 },
  /* Napoleon drills, the same for both sides: march in column, fight in line, form square when horse is close. */
  drill: { square: 18, march: 14, clear: 30, hold: 2.5, wedge: 34 },
};
const B = (bar, fac, dep) => ({ bar, fac, dep });
const ERAS = {
  ww: {
    res: ['Manpower', 'Steel', 'Fuel'], names: { hq: 'HQ', bar: 'Barracks', fac: 'Factory', dep: 'Depot' },
    start: [100, 100, 20], army: { rifle: 4, mortar: 1 },
    income: { hq: [270, 120, 12], dep: [0, 40, 0], point: [0, 0, 30], ridge: [-120, 0, 0] },
    pop: 50, free: 12, freeDep: 5, upkeep: [5, 0, 0], burn: 2, store: [250, 200, 100], storeDep: [50, 50, 25],
    build: B({ cost: [30, 30, 0], time: 14 }, { cost: [40, 90, 10], time: 35 }, { cost: [30, 40, 0], time: 16 }),
    units: {
      rifle:   { role: 'line',     cost: [20, 0, 0],   pop: 2, time: 10, from: 'bar', free: 6 },
      rocket:  { role: 'breaker',  cost: [15, 10, 0],  pop: 1, time: 12, from: 'bar', free: 3 },
      assault: { role: 'shock',    cost: [25, 5, 0],   pop: 2, time: 16, from: 'bar', free: 3 },
      cav:     { role: 'fast',     cost: [25, 5, 15],  pop: 3, time: 20, from: 'bar', free: 3 },
      sniper:  { role: 'support',  cost: [25, 10, 0],  pop: 1, time: 18, from: 'bar', free: 2 },
      mortar:  { role: 'indirect', cost: [25, 25, 0],  pop: 3, time: 24, from: 'bar', free: 2 },
      acar:    { role: 'raider',   cost: [20, 45, 20], pop: 4, time: 22, from: 'fac', free: 2 },
      tank:    { role: 'heavy',    cost: [15, 65, 35], pop: 5, time: 40, from: 'fac', free: 2 },
      arty:    { role: 'siege',    cost: [30, 55, 5],  pop: 5, time: 40, from: 'fac', free: 1 },
    },
  },
  rome: {
    res: ['Manpower', 'Iron', 'Grain'], names: { hq: 'Praetorium', bar: 'Barracks', fac: 'Siege Workshop', dep: 'Granary' },
    start: [100, 100, 20], army: { rifle: 2, assault: 2, sapper: 1 },
    income: { hq: [310, 75, 20], dep: [20, 20, 0], point: [0, 0, 30], ridge: [-150, 0, 0] },
    pop: 56, free: 14, freeDep: 8, upkeep: [4, 0, 1], store: [250, 200, 100], storeDep: [50, 50, 25], hungry: 1,
    build: B({ cost: [30, 30, 0], time: 14 }, { cost: [30, 70, 0], time: 28 }, { cost: [30, 40, 0], time: 16 }),
    units: {
      rifle:   { role: 'line',     cost: [30, 0, 0],   pop: 2, time: 11, from: 'bar', free: 6 },
      sapper:  { role: 'breaker',  cost: [25, 5, 0],   pop: 2, time: 12, from: 'bar', free: 4 },
      assault: { role: 'shock',    cost: [25, 5, 0],   pop: 2, time: 12, from: 'bar', free: 6 },
      cav:     { role: 'fast',     cost: [30, 5, 20],  pop: 3, time: 22, from: 'bar', free: 3 },
      mortar:  { role: 'indirect', cost: [30, 40, 0],  pop: 3, time: 27, from: 'fac', free: 2 },
      tank:    { role: 'heavy',    cost: [25, 20, 55], pop: 5, time: 35, from: 'fac', free: 2 },
      arty:    { role: 'siege',    cost: [30, 55, 0],  pop: 5, time: 40, from: 'fac', free: 1 },
    },
  },
  nap: {
    res: ['Manpower', 'Iron', 'Fodder'], names: { hq: 'HQ', bar: 'Barracks', fac: 'Artillery Park', dep: 'Depot' },
    start: [100, 100, 20], army: { rifle: 4, sniper: 1 },
    income: { hq: [290, 90, 12], dep: [20, 20, 0], point: [0, 0, 30], ridge: [-150, 0, 0] },
    pop: 50, free: 12, freeDep: 5, upkeep: [5, 0, 0], store: [250, 200, 100], storeDep: [50, 50, 25], drill: { per: .15, most: .3 }, forms: 1,
    build: B({ cost: [30, 30, 0], time: 14 }, { cost: [40, 80, 0], time: 30 }, { cost: [30, 40, 0], time: 16 }),
    units: {
      rifle:   { role: 'line',     cost: [20, 5, 0],   pop: 2, time: 11, from: 'bar', free: 6 },
      assault: { role: 'shock',    cost: [30, 5, 0],   pop: 2, time: 17, from: 'bar', free: 3 },
      sniper:  { role: 'support',  cost: [30, 10, 0],  pop: 2, time: 20, from: 'bar', free: 3 },
      cav:     { role: 'fast',     cost: [25, 5, 20],  pop: 3, time: 20, from: 'bar', free: 3 },
      mortar:  { role: 'indirect', cost: [30, 35, 0],  pop: 3, time: 28, from: 'fac', free: 2 },
      arty:    { role: 'siege',    cost: [30, 50, 5],  pop: 5, time: 36, from: 'fac', free: 2 },
    },
  },
  med: {
    res: ['Manpower', 'Iron', 'Food'], names: { hq: 'Keep', bar: 'Muster Yard', fac: 'Siege Workshop', dep: 'Granary' },
    start: [100, 100, 20], army: { rifle: 3, assault: 2 },
    income: { hq: [420, 80, 16], dep: [20, 15, 5], point: [0, 0, 30], ridge: [-330, -20, 0] },
    pop: 48, free: 8, freeDep: 5, upkeep: [10, 0, 0], store: [250, 200, 100], storeDep: [50, 50, 25], muster: { bank: 15, most: .5 },
    build: B({ cost: [30, 30, 0], time: 14 }, { cost: [30, 70, 0], time: 28 }, { cost: [30, 40, 0], time: 16 }),
    units: {
      rifle:   { role: 'line',     cost: [20, 0, 0],   pop: 2, time: 8, from: 'bar', free: 6 },
      assault: { role: 'shock',    cost: [25, 5, 0],   pop: 2, time: 10, from: 'bar', free: 4 },
      sniper:  { role: 'support',  cost: [35, 20, 0],  pop: 2, time: 24, from: 'bar', free: 3 },
      cav:     { role: 'heavy',    cost: [30, 15, 40], pop: 4, time: 24, from: 'bar', free: 3 },
      mortar:  { role: 'indirect', cost: [35, 40, 0],  pop: 3, time: 30, from: 'fac', free: 2 },
      arty:    { role: 'siege',    cost: [35, 55, 0],  pop: 5, time: 40, from: 'fac', free: 1 },
    },
  },
};
/* think: seconds between base decisions. act: seconds between troop orders. orders: squads it can redirect each time.
   plots: most buildings it adds. Nobody gets extra income, cheaper troops or better stats at any level. */
const LEVELS = {
  easy:   { name: 'Easy',     think: 18, act: 5,   orders: 4,  plots: 3, adapt: 0,   contest: .85, push: 1.2, refit: .2,  horn: 20, focus: 0 },
  medium: { name: 'Standard', think: 11, act: 3.4, orders: 5,  plots: 3, adapt: .15, contest: .9,  push: 1.2, refit: .2,  horn: 17, focus: 0 },
  normal: { name: 'Normal',   think: 8,  act: 2.7, orders: 7,  plots: 3, adapt: .35, contest: 1,   push: 1.4, refit: .3,  horn: 14, focus: 0 },
  hard:   { name: 'Hard',     think: 6,  act: 1,   orders: 99, plots: 4, adapt: .5,  contest: 1.25, push: 1.6, refit: .35, horn: 10, focus: 0 },
};
/* Each era's general: building order and army plan (share of army value by troop). */
const GENERALS = {
  ww:   { name: 'The Armored Fist',  build: ['fac', 'dep', 'bar', 'dep'], mix: { rifle: .22, tank: .26, mortar: .14, acar: .12, assault: .1, rocket: .14, cav: .04, sniper: .04 } },
  rome: { name: 'The Hammer',        build: ['dep', 'fac', 'bar', 'dep'], mix: { assault: .4, rifle: .22, mortar: .12, sapper: .1, tank: .08, cav: .05, arty: .03 } },
  nap:  { name: 'The Grand Battery', build: ['dep', 'fac', 'bar', 'dep'], mix: { rifle: .28, arty: .2, mortar: .12, assault: .2, sniper: .08, cav: .12 } },
  med:  { name: 'The Lance',         build: ['dep', 'bar', 'fac', 'dep'], mix: { rifle: .4, cav: .14, sniper: .16, assault: .2, mortar: .07, arty: .03 } },
};
/* Four point-symmetric fields, so neither side starts with better ground. */
const MAPS = {
  ridge: { name: 'The Long Ridge', terrain: [{ t: 'ridge', z: 0, w: 9, h: 6.5 }, { t: 'hill', x: -38, z: -26, rx: 11, rz: 9, h: 3 }, { t: 'hill', x: 38, z: 26, rx: 11, rz: 9, h: 3 }], woods: [{ x: -46, z: 24, r: 8 }, { x: 46, z: -24, r: 8 }] },
  hill:  { name: 'The Lone Hill',  terrain: [{ t: 'hill', x: 0, z: 0, rx: 20, rz: 13, h: 8 }, { t: 'hill', x: -42, z: 22, rx: 9, rz: 8, h: 2.5 }, { t: 'hill', x: 42, z: -22, rx: 9, rz: 8, h: 2.5 }], woods: [{ x: -40, z: -14, r: 9 }, { x: 40, z: 14, r: 9 }] },
  low:   { name: 'Open Ground',    terrain: [{ t: 'hill', x: 0, z: 0, rx: 26, rz: 12, h: 2.6 }, { t: 'hill', x: -30, z: -30, rx: 12, rz: 9, h: 2 }, { t: 'hill', x: 30, z: 30, rx: 12, rz: 9, h: 2 }], woods: [{ x: -24, z: 16, r: 7 }, { x: 24, z: -16, r: 7 }, { x: 48, z: 4, r: 7 }, { x: -48, z: -4, r: 7 }] },
  twin:  { name: 'Twin Hills',     terrain: [{ t: 'hill', x: 0, z: 0, rx: 12, rz: 10, h: 1.6 }, { t: 'hill', x: -25, z: 0, rx: 10, rz: 11, h: 6 }, { t: 'hill', x: 25, z: 0, rx: 10, rz: 11, h: 6 }], woods: [{ x: -10, z: -24, r: 7 }, { x: 10, z: 24, r: 7 }] },
  /* back in: held out after 75-92% for your side in 15 matches; now 49% of 80 in Napoleon, and of 40 each 50% WWII, 45% Rome, 60% Knights. tools/tactics/vale.cjs */
  vale:  { name: 'The Long Vale',  terrain: [{ t: 'hill', x: 0, z: 0, rx: 14, rz: 10, h: 3.2 }, { t: 'ridgeX', x: -48, w: 11, h: 5.5 }, { t: 'ridgeX', x: 48, w: 11, h: 5.5 }], woods: [{ x: -20, z: -8, r: 6 }, { x: 20, z: 8, r: 6 }] },
};
/* Who fights in the Napoleon era. Same troops, prices and income. What differs is how they are used:
   France keeps a production line running, Britain stands in line and shoots. */
const NATIONS = {
  nap: {
    fr: { name: 'French',  drill: { per: .2, most: .6 }, line: 1, nerve: 1, say: 'Training the same troops again and again speeds up more. March and mass.' },
    br: { name: 'British', drill: { per: .15, most: .3 }, line: 1.12, nerve: .85, say: 'Infantry in line shoot 12% harder and hold their nerve longer.' },
  },
};
const RULES = { SHARED, ERAS, LEVELS, GENERALS, NATIONS, MAPS, FIELD: { hqz: 50, fz: 66, points: [[0, 0], [-34, 10], [34, -10]], plots: [[-15, 1], [15, 1], [-28, -2], [28, -2], [0, 10]] } };
if (typeof module !== 'undefined' && module.exports) module.exports = RULES; else root.HG_BASE_RULES = RULES;
})(typeof window !== 'undefined' ? window : globalThis);
