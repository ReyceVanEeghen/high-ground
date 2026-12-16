/* High Ground skirmish: the smallest complete game the general can be tested in.
 *
 * Two sides, each with an HQ, a barracks, a vehicle factory and depots; Manpower, Steel and Fuel;
 * a production queue per building; a population cap and upkeep. Combat is the tactics math, unchanged.
 * A ridge runs across the middle of the field. Hold it alone to score; first to 75 points wins.
 */
'use strict';
const T = require('./tactics.js');
const { createGeneral, NO_CHEATS } = require('./general.js');

const RULES = {
  field: { halfX: 50, baseZ: 80, crestH: 8, crestW: 12, band: 9 },
  start: { mp: 150, steel: 80, fuel: 20, units: ['rifle', 'rifle'] },
  income: { hq: { mp: 2.5, steel: 1.2, fuel: 0.4 }, depot: { mp: 0.8, steel: 0.6, fuel: 0.3 } },
  upkeep: { squad: { mp: 0.04 }, vehicle: { fuel: 0.05, steel: 0.02 } },
  pop: { base: 12, perDepot: 8 },
  buildings: {
    depot:    { mp: 50, steel: 30,  fuel: 0,  time: 14, max: 4 },
    barracks: { mp: 60, steel: 30,  fuel: 0,  time: 18, max: 2 },
    factory:  { mp: 40, steel: 110, fuel: 15, time: 30, max: 1 },
  },
  units: {
    rifle:   { mp: 22, steel: 0,  fuel: 0,  pop: 2, time: 7,  from: 'barracks' },
    assault: { mp: 28, steel: 6,  fuel: 0,  pop: 2, time: 9,  from: 'barracks' },
    mg:      { mp: 16, steel: 26, fuel: 0,  pop: 2, time: 11, from: 'barracks' },
    at:      { mp: 12, steel: 22, fuel: 0,  pop: 2, time: 11, from: 'barracks' },
    mortar:  { mp: 16, steel: 22, fuel: 0,  pop: 2, time: 11, from: 'barracks' },
    acar:    { mp: 10, steel: 34, fuel: 12, pop: 3, time: 15, from: 'factory' },
    tank:    { mp: 12, steel: 55, fuel: 28, pop: 4, time: 22, from: 'factory' },
  },
  queueMax: 5,
  sight: { base: 34, perHeight: 1.5 }, beliefAge: 40,
  victory: { hold: 75, minUnits: 2, tMax: 480 },
};
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/**
 * createMatch({ P: {level, over?, cheats?} | {human: true}, E: {...}, seed, victory?: 'hill' | 'annihilation', tMax?, onSecond?, fx? })
 * A match that a page steps one tick at a time: match.battle.step(), or T.createRunner(match.battle).advance(seconds) every frame.
 * A side with {human: true} has no general; it plays through match.control(side): build, train, order, setRally.
 * match.finish() returns the same result as runMatch.
 */
function createMatch(opts) {
  const R = RULES, F = R.field, rand = rng(opts.seed || 1), cfg = T.makeConfig({ units: { mg: { speed: 3.2 } } });
  const height = (x, z) => F.crestH * Math.exp(-((z / F.crestW) ** 2));
  const victory = opts.victory || 'hill', tMax = opts.tMax || R.victory.tMax;
  const mkSide = (side, o) => ({ side, sign: side === 'P' ? 1 : -1, res: { mp: R.start.mp, steel: R.start.steel, fuel: R.start.fuel }, b: { depot: 0, barracks: 0, factory: 0 }, building: null,
    queues: { barracks: [], factory: [] }, belief: new Map(), points: 0, cheats: Object.assign({}, NO_CHEATS, o.cheats || {}), human: !!o.human, general: o.human ? null : createGeneral(side, o.level, o.over), rally: null,
    nextS: 1 + rand() * 2, nextT: 1 + rand() * 2,
    stats: { builtValue: 0, killedValue: 0, built: {}, buildings: [], lostSquads: 0, routs: 0, shattered: 0, orders: 0, crestTime: 0, fieldTime: 0, firstCrest: null, floatMp: 0, samples: 0 } });
  const S = { P: mkSide('P', opts.P || {}), E: mkSide('E', opts.E || {}) };
  const units = [];
  for (const k of ['P', 'E']) { const s = S[k]; units.push({ side: k, type: 'hq', x: 0, z: s.sign * F.baseZ }); R.start.units.forEach((t, i) => units.push({ side: k, type: t, x: (i - 0.5) * 8, z: s.sign * (F.baseZ - 8) })); }
  const strength = u => (cfg.units[u.type].vehicle ? 1 : u.hp / cfg.units[u.type].hp), live = u => u.alive && !u.gone;
  let result = null, second = 0;

  function economy(s, U, dt) {
    const mine = U.filter(u => u.side === s.side && live(u) && u.type !== 'hq'); let up = { mp: 0, steel: 0, fuel: 0 };
    for (const u of mine) { const k = cfg.units[u.type].vehicle ? R.upkeep.vehicle : R.upkeep.squad; for (const r in k) up[r] += k[r]; }
    for (const r of ['mp', 'steel', 'fuel']) s.res[r] = Math.max(0, s.res[r] + ((R.income.hq[r] + R.income.depot[r] * s.b.depot) * s.cheats.income - up[r]) * dt);
    if (s.building && (s.building.left -= dt) <= 0) { s.b[s.building.type]++; s.stats.buildings.push(s.building.type); s.building = null; }
  }
  const pop = (s, U) => U.reduce((n, u) => n + (u.side === s.side && live(u) && u.type !== 'hq' ? R.units[u.type].pop : 0), 0) + ['barracks', 'factory'].reduce((n, b) => n + s.queues[b].reduce((m, q) => m + R.units[q.type].pop, 0), 0);
  const cap = s => R.pop.base + R.pop.perDepot * s.b.depot;
  const afford = (s, c) => s.res.mp >= c.mp && s.res.steel >= c.steel && s.res.fuel >= c.fuel;
  const pay = (s, c) => { s.res.mp -= c.mp; s.res.steel -= c.steel; s.res.fuel -= c.fuel; };

  function onStep(t, U, api) {
    const dt = 0.2;
    for (const k of ['P', 'E']) {
      const s = S[k]; economy(s, U, dt);
      for (const b of ['barracks', 'factory']) { const q = s.queues[b]; if (!q.length || !s.b[b]) continue; q[0].left -= dt * s.b[b];
        if (q[0].left <= 0) { const type = q.shift().type, nu = api.add({ side: k, type, x: (rand() - 0.5) * 24, z: s.sign * (F.baseZ - 8), order: 'hold' }); s.stats.built[type] = (s.stats.built[type] || 0) + 1; s.stats.builtValue += cfg.units[type].cost;
          if (s.rally) T.applyOrder(nu, { do: 'attackMove', to: s.rally }, cfg); } }
    }
    for (const u of U) { // bookkeeping: routs and losses, counted once each
      const s = S[u.side], foe = S[u.side === 'P' ? 'E' : 'P'];
      if (u.state === 'routing' && u._s !== 'routing') s.stats.routs++; u._s = u.state;
      if (!live(u) && !u._dead) { u._dead = 1; if (u.type !== 'hq') { s.stats.lostSquads++; if (u.gone && u.alive) s.stats.shattered++; foe.stats.killedValue += cfg.units[u.type].cost; foe.belief.delete(u.id); } }
    }
    second += dt;
    if (second >= 1) { second = 0;
      for (const k of ['P', 'E']) { // what this side can see, and what it remembers
        const s = S[k], mine = U.filter(u => u.side === k && live(u)), bel = s.belief;
        for (const e of U) { if (e.side === k || !live(e)) continue; const seen = s.cheats.vision === 'all' || e.type === 'hq' || mine.some(u => Math.hypot(u.x - e.x, u.z - e.z) <= R.sight.base + R.sight.perHeight * height(u.x, u.z));
          if (seen) bel.set(e.id, { id: e.id, type: e.type, x: e.x, z: e.z, strength: strength(e), t }); }
        for (const [id, e] of bel) if (t - e.t > R.beliefAge && e.type !== 'hq') bel.delete(id);
        const field = mine.filter(u => u.type !== 'hq' && Math.abs(u.z) < F.baseZ - 25), high = field.filter(u => height(u.x, u.z) >= 6);
        if (t >= 60 && t <= 180) { s.stats.fieldTime += field.length; s.stats.crestTime += high.length; }
        if (s.stats.firstCrest === null && high.length >= 2) s.stats.firstCrest = +t.toFixed(0);
        s.stats.floatMp += s.res.mp; s.stats.samples++;
      }
      if (opts.onSecond) opts.onSecond(t, { P: { res: S.P.res, b: S.P.b, pop: pop(S.P, U), cap: cap(S.P), belief: S.P.belief }, E: { res: S.E.res, b: S.E.b, pop: pop(S.E, U), cap: cap(S.E), belief: S.E.belief } }, U);
      const on = k => U.filter(u => u.side === k && live(u) && u.type !== 'hq' && u.state !== 'routing' && Math.abs(u.z) <= F.band).length, p = on('P'), e = on('E');
      if (p >= R.victory.minUnits && e === 0) S.P.points++; else if (e >= R.victory.minUnits && p === 0) S.E.points++;
    }
    for (const k of ['P', 'E']) {
      const s = S[k], g = s.general; if (!g || (t < s.nextS && t < s.nextT)) continue;
      const mine = U.filter(u => u.side === k && live(u) && u.type !== 'hq');
      const view = { t, side: k, sign: s.sign, res: s.res, b: s.b, building: s.building, queues: s.queues, pop: pop(s, U), cap: cap(s), mine, rules: R, cfg, stats: s.stats,
        belief: [...s.belief.values()].map(e => Object.assign({ age: t - e.t }, e)) };
      const act = {
        build: type => { const c = R.buildings[type]; if (s.building || s.b[type] >= c.max || !afford(s, c)) return false; pay(s, c); s.building = { type, left: c.time }; return true; },
        train: type => { const c = R.units[type], q = s.queues[c.from]; if (!s.b[c.from] || q.length >= R.queueMax || !afford(s, c) || view.pop + c.pop > view.cap) return false; pay(s, c); q.push({ type, left: c.time }); view.pop += c.pop; return true; },
        // The general's orders go through the same order system as the player's (tactics.js applyOrder).
        order: (u, o) => { s.stats.orders++; T.applyOrder(u, { do: o.fallback ? 'fallBack' : 'attackMove', path: o.path && o.path.map(clampPt), then: o.order, leash: o.leash || null }, cfg); },
        target: (u, id) => { s.stats.orders++; T.applyOrder(u, { do: 'target', target: id }, cfg); },
      };
      if (t >= s.nextS) { s.nextS = t + g.L.strategic; g.strategic(view, act); }
      if (t >= s.nextT) { s.nextT = t + g.L.tactical; g.tactical(view, act); }
    }
    const hq = k => U.find(u => u.side === k && u.type === 'hq');
    if (!hq('P').alive) result = { winner: 'E', reason: 'HQ destroyed' }; else if (!hq('E').alive) result = { winner: 'P', reason: 'HQ destroyed' };
    else if (victory === 'hill' && S.P.points >= R.victory.hold) result = { winner: 'P', reason: 'held the ridge' }; else if (victory === 'hill' && S.E.points >= R.victory.hold) result = { winner: 'E', reason: 'held the ridge' };
  }
  const clampPt = p => [Math.max(-F.halfX, Math.min(F.halfX, p[0])), Math.max(-F.baseZ - 6, Math.min(F.baseZ + 6, p[1]))];
  const battle = T.createBattle({ dt: 0.2, endless: true, height, units, onStep, done: () => !!result, grid: opts.grid, fx: opts.fx }, cfg);

  /** What a side knows: the same view the general gets. */
  function view(k) {
    const s = S[k], U = battle.units, t = battle.t;
    return { t, side: k, sign: s.sign, res: s.res, b: s.b, building: s.building, queues: s.queues, pop: pop(s, U), cap: cap(s), points: s.points, rally: s.rally,
      mine: U.filter(u => u.side === k && live(u) && u.type !== 'hq'), belief: [...s.belief.values()].map(e => Object.assign({ age: t - e.t }, e)), rules: R, cfg };
  }
  /** The controls a human side plays with. Every call returns true if it was carried out. */
  function control(k) {
    const s = S[k], U = () => battle.units;
    return {
      build: type => { const c = R.buildings[type]; if (!c || s.building || s.b[type] >= c.max || !afford(s, c)) return false; pay(s, c); s.building = { type, left: c.time }; s.stats.orders++; return true; },
      train: type => { const c = R.units[type]; if (!c) return false; const q = s.queues[c.from]; if (!s.b[c.from] || q.length >= R.queueMax || !afford(s, c) || pop(s, U()) + c.pop > cap(s)) return false; pay(s, c); q.push({ type, left: c.time }); s.stats.orders++; return true; },
      order: (ids, cmd) => { const mine = [].concat(ids).filter(id => { const u = battle.byId.get(id); return u && u.side === k && u.type !== 'hq'; }); if (!mine.length) return false;
        const c2 = Object.assign({}, cmd); if (c2.to) c2.to = clampPt(c2.to); if (c2.path) c2.path = c2.path.map(clampPt); s.stats.orders++; return battle.order(mine, c2) > 0; },
      setRally: (x, z) => { s.rally = x === null ? null : clampPt([x, z]); return true; },
      can: { build: type => { const c = R.buildings[type]; return !!c && !s.building && s.b[type] < c.max && afford(s, c); },
        train: type => { const c = R.units[type]; return !!c && !!s.b[c.from] && s.queues[c.from].length < R.queueMax && afford(s, c) && pop(s, U()) + c.pop <= cap(s); } },
    };
  }
  function finish() {
  const out = battle.result();
  const value = k => out.units.filter(u => u.side === k && live(u)).reduce((n, u) => n + cfg.units[u.type].cost * (u.type === 'hq' ? u.hp / cfg.units.hq.hp : strength(u)), 0);
  if (!result) { const dp = S.P.points - S.E.points, dv = value('P') - value('E');
    result = victory === 'hill' && dp !== 0 ? { winner: dp > 0 ? 'P' : 'E', reason: 'more time on the ridge' } : Math.abs(dv) > 1 ? { winner: dv > 0 ? 'P' : 'E', reason: 'stronger army at the end' } : { winner: 'draw', reason: 'even' }; }
  for (const k of ['P', 'E']) { const st = S[k].stats; st.crestShare = st.fieldTime ? +(st.crestTime / st.fieldTime).toFixed(3) : 0; st.avgFloatMp = Math.round(st.floatMp / Math.max(1, st.samples)); st.armyValue = Math.round(value(k)); st.depots = S[k].b.depot; }
  return Object.assign(result, { t: out.t, points: { P: S.P.points, E: S.E.points }, cheats: { P: S.P.cheats, E: S.E.cheats }, stats: { P: S.P.stats, E: S.E.stats }, log: { P: S.P.general ? S.P.general.log : [], E: S.E.general ? S.E.general.log : [] }, units: out.units });
  }
  return { battle, finish, view, control, sides: S, rules: R, cfg, height, tMax, get result() { return result; }, get over() { return !!result || battle.t >= tMax; } };
}

/** runMatch(opts): play a whole match without a page. Same options as createMatch. */
function runMatch(opts) {
  const m = createMatch(opts), b = m.battle;
  while (b.t < m.tMax) if (b.step()) break;
  return m.finish();
}

module.exports = { createMatch, runMatch, RULES };
