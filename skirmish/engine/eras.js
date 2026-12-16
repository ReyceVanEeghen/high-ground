'use strict';
/**
 * High Ground: era rosters.
 * Four eras (WWII, Roman, Napoleonic, Knights) built on the same seven weapon classes and six target classes as
 * tactics.js, so every tactics rule (high ground, flank, cover, suppression, morale, formations, counters) works in
 * every era without era-specific code. An era is data only: units, names and labels.
 *
 *   const { eraConfig, ERAS } = require('./eras.js');
 *   const cfg = eraConfig('rome');          // a tactics config: pass it to simulate(scn, cfg) or resolveFire(..., cfg)
 *   ERAS.rome.field                         // the units a player can train, in menu order
 */
(function (root, factory) {
  if (typeof module !== 'undefined') module.exports = factory(require('./tactics.js'));
  else root.HG_ERAS = factory(root.HG_TACTICS);
})(this, function (T) {
  const ORDER = ['ww', 'rome', 'nap', 'med']; // WWII, Rome, Napoleonic, Knights (medieval). No sci-fi.

  // slot: the unit key the shipped game uses for this unit (its art, sounds and level data hang off that key).
  // role: what the unit is for, so the enemy general can pick by job instead of by name.
  // from: which building trains it.
  const ERAS = {
    ww: {
      name: 'World War II', labels: { manpower: 'Manpower', steel: 'Steel', fuel: 'Fuel', hq: 'Headquarters', barracks: 'Barracks', factory: 'Vehicle Factory', depot: 'Supply Depot' },
      units: {
        rifle:   { name: 'Riflemen',         slot: 'rifle',   role: 'line',     from: 'barracks', cost: 20, cls: 'INF',   wpn: 'SMALL',   men: 12, hp: 156, dps: 9,  range: 12,   speed: 4.5, supp: 6 },
        assault: { name: 'Assault Squad',    slot: 'assault', role: 'shock',    from: 'barracks', cost: 30, cls: 'INF',   wpn: 'ASSAULT', men: 6,  hp: 210, dps: 21, range: 8.5,  speed: 5.2, supp: 8 },
        mg:      { name: 'Machine-Gun Nest', slot: 'gunner',  role: 'support',  from: 'barracks', cost: 40, cls: 'INF',   wpn: 'MG',      men: 3,  hp: 150, dps: 24, range: 15,   speed: 0,   supp: 45, nest: 'dug' },
        at:      { name: 'Anti-Tank Gun',    slot: 'rocket',  role: 'breaker',  from: 'barracks', cost: 30, cls: 'GUN',   wpn: 'AT',      men: 3,  hp: 110, dps: 23, range: 14,   speed: 2,   supp: 2, nest: 'dug' },
        mortar:  { name: 'Mortar Team',      slot: 'mortar',  role: 'indirect', from: 'barracks', cost: 35, cls: 'GUN',   wpn: 'HE',      men: 3,  hp: 120, range: 21, minRange: 3, speed: 4.2, shell: { dmg: 34, r: 3.2, reload: 1.8, supp: 30 } },
        arty:    { name: 'Field Gun',        slot: 'arty',    role: 'siege',    from: 'factory',  cost: 55, cls: 'GUN',   wpn: 'HE',      men: 4,  hp: 117, range: 44, minRange: 10, speed: 2, shell: { dmg: 88, r: 4.4, reload: 5.2, supp: 60 } },
        cav:     { name: 'Cavalry',          slot: 'cav',     role: 'fast',     from: 'barracks', cost: 40, cls: 'CAV',   wpn: 'MELEE',   men: 6,  hp: 195, range: 0,  speed: 10, melee: { impact: 50, every: 1.5 } },
        acar:    { name: 'Armored Car',      slot: 'acar',    role: 'raider',   from: 'factory',  cost: 55, cls: 'LIGHT', wpn: 'MG',      men: 1,  hp: 265, dps: 18, range: 12.5, speed: 8.5, supp: 14, vehicle: 1 },
        tank:    { name: 'Tank',             slot: 'tank',    role: 'heavy',    from: 'factory',  cost: 85, cls: 'ARMOR', wpn: 'TANK',    men: 1,  hp: 500, dps: 18, range: 13,   speed: 4.4, supp: 12, vehicle: 1 },
        bunker:  { name: 'Bunker',           slot: 'bunker',  role: 'fort',     from: 'build',    cost: 65, cls: 'FORT',  wpn: 'MG',      men: 1,  hp: 950, dps: 16, range: 14,   speed: 0,   supp: 14, vehicle: 1 },
      },
    },
    rome: {
      name: 'Rome', labels: { manpower: 'Manpower', steel: 'Iron', fuel: 'Grain', hq: 'Praetorium', barracks: 'Barracks', factory: 'Siege Workshop', depot: 'Granary' },
      units: {
        archers:  { name: 'Archers',      slot: 'rifle',   role: 'line',     from: 'barracks', cost: 20, cls: 'INF',   wpn: 'SMALL',   men: 12, hp: 110, dps: 6.5, range: 18,  speed: 4.6, supp: 8 },
        legion:   { name: 'Legionaries',  slot: 'assault', role: 'shock',    from: 'barracks', cost: 30, cls: 'INF',   wpn: 'ASSAULT', men: 12, hp: 340, dps: 27,  range: 2.6, speed: 4.2, supp: 4 },
        scorpion: { name: 'Scorpion',     slot: 'gunner',  role: 'support',  from: 'barracks', cost: 40, cls: 'GUN',   wpn: 'MG',      men: 3,  hp: 130, dps: 14,  range: 20,  speed: 0,   supp: 36, nest: 'dug' },
        velites:  { name: 'Velites',      slot: 'sapper',  role: 'breaker',  from: 'barracks', cost: 28, cls: 'INF',   wpn: 'AT',      men: 8,  hp: 140, dps: 18,  range: 10,  speed: 5.6, supp: 4, split: [0.9, 0.1, 0] },
        onager:   { name: 'Onager',       slot: 'mortar',  role: 'indirect', from: 'factory',  cost: 35, cls: 'GUN',   wpn: 'HE',      men: 3,  hp: 120, range: 24, minRange: 5, speed: 2.5, shell: { dmg: 34, r: 3.2, reload: 2.4, supp: 30 } },
        ballista: { name: 'Ballista',     slot: 'arty',    role: 'siege',    from: 'factory',  cost: 55, cls: 'GUN',   wpn: 'HE',      men: 4,  hp: 117, range: 38, minRange: 10, speed: 2, shell: { dmg: 80, r: 3.5, reload: 5.2, supp: 50 } },
        equites:  { name: 'Equites',      slot: 'cav',     role: 'fast',     from: 'barracks', cost: 40, cls: 'CAV',   wpn: 'MELEE',   men: 6,  hp: 195, range: 0,  speed: 10, melee: { impact: 50, every: 1.5 } },
        elephant: { name: 'War Elephant', slot: 'tank',    role: 'heavy',    from: 'factory',  cost: 90, cls: 'ARMOR', wpn: 'TANK',    men: 1,  hp: 680, dps: 28,  range: 3.4, speed: 4.6, supp: 20, split: [0.3, 0.1, 0.6] }, // no vehicle flag: an elephant has morale and can panic
        tower:    { name: 'Watchtower',   slot: 'bunker',  role: 'fort',     from: 'build',    cost: 65, cls: 'FORT',  wpn: 'SMALL',   men: 1,  hp: 950, dps: 16,  range: 20,  speed: 0,   supp: 10, vehicle: 1 },
      },
    },
    nap: {
      name: 'Napoleonic', labels: { manpower: 'Manpower', steel: 'Iron', fuel: 'Fodder', hq: 'Headquarters', barracks: 'Barracks', factory: 'Artillery Park', depot: 'Supply Depot' },
      units: {
        line:        { name: 'Line Infantry',      slot: 'rifle',   role: 'line',     from: 'barracks', cost: 20, cls: 'INF', wpn: 'SMALL',   men: 12, hp: 170, dps: 11, range: 10, speed: 4.2, supp: 8 },
        grenadiers:  { name: 'Grenadiers',         slot: 'assault', role: 'shock',    from: 'barracks', cost: 30, cls: 'INF', wpn: 'ASSAULT', men: 8,  hp: 275, dps: 23, range: 7,  speed: 5,   supp: 8 },
        skirmishers: { name: 'Rifle Skirmishers',  slot: 'sniper',  role: 'screen',   from: 'barracks', cost: 30, cls: 'INF', wpn: 'SMALL',   men: 6,  hp: 90,  dps: 11, range: 18, speed: 5.2, supp: 14 },
        horsegun:    { name: 'Horse Artillery',    slot: 'gunner',  role: 'support',  from: 'factory',  cost: 40, cls: 'GUN', wpn: 'MG',      men: 4,  hp: 150, dps: 22, range: 12, speed: 5,   supp: 40 },
        howitzer:    { name: 'Howitzer',           slot: 'mortar',  role: 'indirect', from: 'factory',  cost: 35, cls: 'GUN', wpn: 'HE',      men: 3,  hp: 120, range: 24, minRange: 4, speed: 3, shell: { dmg: 34, r: 3.2, reload: 1.8, supp: 30 } },
        cannon:      { name: '12-pounder Cannon',  slot: 'arty',    role: 'siege',    from: 'factory',  cost: 55, cls: 'GUN', wpn: 'HE',      men: 4,  hp: 117, range: 35, minRange: 6, speed: 2, shell: { dmg: 80, r: 2.6, reload: 4.5, supp: 50 } },
        hussars:     { name: 'Hussars',            slot: 'cav',     role: 'fast',     from: 'barracks', cost: 40, cls: 'CAV', wpn: 'MELEE',   men: 6,  hp: 195, range: 0, speed: 10.5, melee: { impact: 50, every: 1.5 } },
        cuirassiers: { name: 'Cuirassiers',        slot: 'cav',     role: 'heavy',    from: 'barracks', cost: 55, cls: 'CAV', wpn: 'MELEE',   men: 6,  hp: 360, range: 0, speed: 8.5,  melee: { impact: 90, every: 1.6 } },
        redoubt:     { name: 'Redoubt',            slot: 'bunker',  role: 'fort',     from: 'build',    cost: 65, cls: 'FORT', wpn: 'SMALL',  men: 1,  hp: 950, dps: 16, range: 14, speed: 0, supp: 14, vehicle: 1 },
      },
    },
    med: {
      name: 'Knights', labels: { manpower: 'Manpower', steel: 'Iron', fuel: 'Food', hq: 'Keep', barracks: 'Muster Yard', factory: 'Siege Workshop', depot: 'Granary' },
      units: {
        longbow:   { name: 'Longbowmen',   slot: 'rifle',   role: 'line',     from: 'barracks', cost: 20, cls: 'INF',  wpn: 'SMALL',   men: 12, hp: 110, dps: 7,  range: 18,  speed: 4.5, supp: 8 },
        menatarms: { name: 'Men-at-Arms',  slot: 'assault', role: 'shock',    from: 'barracks', cost: 30, cls: 'INF',  wpn: 'ASSAULT', men: 12, hp: 320, dps: 25, range: 2.6, speed: 4.2, supp: 4 },
        crossbow:  { name: 'Crossbowmen',  slot: 'sniper',  role: 'support',  from: 'barracks', cost: 30, cls: 'INF',  wpn: 'SMALL',   men: 8,  hp: 110, dps: 12, range: 20,  speed: 4.2, supp: 14 }, // Task 21: was the MG class (supp 28): beat every non-siege unit. Still beats knights; hobelars and siege beat it
        pikemen:   { name: 'Pikemen',      slot: 'assault', role: 'guard',    from: 'barracks', cost: 25, cls: 'INF',  wpn: 'ASSAULT', men: 12, hp: 260, dps: 14, range: 2.8, speed: 4.2, supp: 2, form: 'square' }, // stands in a hedge of pikes
        mangonel:  { name: 'Mangonel',     slot: 'mortar',  role: 'indirect', from: 'factory',  cost: 35, cls: 'GUN',  wpn: 'HE',      men: 3,  hp: 120, range: 26, minRange: 5, speed: 2.5, shell: { dmg: 34, r: 3.2, reload: 2.4, supp: 30 } },
        trebuchet: { name: 'Trebuchet',    slot: 'arty',    role: 'siege',    from: 'factory',  cost: 55, cls: 'GUN',  wpn: 'HE',      men: 4,  hp: 117, range: 42, minRange: 12, speed: 1.5, shell: { dmg: 80, r: 3.5, reload: 6, supp: 50 } },
        hobelars:  { name: 'Hobelars',     slot: 'cav',     role: 'fast',     from: 'barracks', cost: 40, cls: 'CAV',  wpn: 'MELEE',   men: 6,  hp: 195, range: 0,  speed: 10.5, melee: { impact: 50, every: 1.5 } },
        knights:   { name: 'Knights',      slot: 'cav',     role: 'heavy',    from: 'barracks', cost: 55, cls: 'CAV',  wpn: 'MELEE',   men: 6,  hp: 360, range: 0,  speed: 8.5, melee: { impact: 95, every: 1.6 } },
        tower:     { name: 'Stone Tower',  slot: 'bunker',  role: 'fort',     from: 'build',    cost: 65, cls: 'FORT', wpn: 'SMALL',   men: 1,  hp: 950, dps: 16, range: 22,  speed: 0,   supp: 10, vehicle: 1 },
      },
    },
  };

  // How a unit's single balance cost is paid in the three resources, by what it is.
  // [manpower, steel, fuel] shares. A unit can carry its own `split` where the rule does not fit (an elephant eats grain, not iron).
  const SPLIT = { INF: [1, 0, 0], GUN: [0.4, 0.6, 0], CAV: [0.6, 0, 0.4], LIGHT: [0.2, 0.6, 0.2], ARMOR: [0.12, 0.58, 0.3], FORT: [0.3, 0.7, 0] };
  const CREWED = { MG: 1, AT: 1, HE: 1 }; // a crew-served weapon costs metal whoever carries it
  const POP = { INF: 2, GUN: 2, CAV: 3, LIGHT: 3, ARMOR: 4, FORT: 0 };
  for (const id of ORDER) {
    const E = ERAS[id]; E.id = id; E.field = Object.keys(E.units).filter(k => E.units[k].role !== 'fort'); E.roles = {};
    for (const k of Object.keys(E.units)) {
      const u = E.units[k], s = u.split || (u.cls === 'INF' ? (CREWED[u.wpn] ? SPLIT.GUN : u.wpn === 'ASSAULT' ? [0.85, 0.15, 0] : SPLIT.INF) : SPLIT[u.cls]), total = Math.round(u.cost * 1.1);
      const steel = Math.round(total * s[1]), fuel = Math.round(total * s[2]);
      u.price = { manpower: total - steel - fuel, steel, fuel }; u.pop = POP[u.cls]; u.buildTime = Math.round(4 + u.cost * 0.2);
      (E.roles[u.role] = E.roles[u.role] || []).push(k);
    }
  }

  /** A tactics config for one era: the shared rules with that era's units. */
  function eraConfig(id, over) {
    if (!ERAS[id]) throw new Error('no such era: ' + id);
    const c = T.makeConfig(over), hq = c.units.hq; c.units = JSON.parse(JSON.stringify(ERAS[id].units)); c.units.hq = hq; c.era = id;
    return c;
  }

  return { ORDER, ERAS, eraConfig, WEAPONS: Object.keys(T.DEFAULTS.counter), TARGETS: Object.keys(T.DEFAULTS.counter.SMALL) };
});
