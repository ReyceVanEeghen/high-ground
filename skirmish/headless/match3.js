'use strict';
// Task 18: a skirmish with three capture points and victory points, on any level of the live build, any era.
// Points: the dominant ground plus two flank points. A point is taken by holding it alone for 10 s with 2+ squads that can take ground
// (artillery, siege engines and buildings cannot). Each side starts with VP 1600. Every second, the side holding more points drains the
// other by the difference, and every squad lost costs its side 5 VP. 0 VP or a lost HQ loses. At tMax the side with more VP wins.
const T = require('../engine/tactics.js'), { ERAS, eraConfig } = require('../engine/eras.js'), TR = require('./terrain.js'), { createGeneral3, GUNS } = require('../engine/general3.js');
const MX = require('../engine/eras-matrix.js');
const R = { start: { mp: 150, steel: 80, fuel: 20 }, income: { hq: { mp: 2.5, steel: 1.2, fuel: 0.4 }, depot: { mp: 0.8, steel: 0.6, fuel: 0.3 } }, upkeep: { squad: { mp: 0.04 }, vehicle: { fuel: 0.05, steel: 0.02 } },
  pop: { base: 12, perDepot: 8 }, buildings: { depot: { mp: 50, steel: 30, fuel: 0, time: 14, max: 4 }, barracks: { mp: 60, steel: 30, fuel: 0, time: 18, max: 2 }, factory: { mp: 40, steel: 110, fuel: 15, time: 30, max: 1 } }, queueMax: 5,
  vp: 1600, lossVP: 5, capR: 9, capS: 10, capMin: 2, flank: 0.55, gunsCapture: false, layout: 'even' };
const mapCache = new Map();
function mapInfo(level) { let m = mapCache.get(level); if (m) return m; const map = TR.readTerrain(level), both = TR.readBoth(map, level.hq.player, level.hq.enemy);
  m = { D: both.dominant.pos || { x: 0, z: 0 } }; mapCache.set(level, m); return m; }
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function runMatch3({ era = 'ww', level, P, E, seed = 1, tMax = 900, rules = {} }) {
  const RR = Object.assign({}, R, rules), SIDES = RR.eFirst ? ['E', 'P'] : ['P', 'E'], cfg = eraConfig(era), E0 = ERAS[era], roster = E0.field, rand = rng(seed), info = (rules.layout || R.layout) === 'dominant' ? mapInfo(level) : { D: { x: 0, z: 0 } }, hqz = level.hq.player.z, bx = level.bounds.x;
  const price = {}, role = {}; for (const k of roster) { const u = E0.units[k]; price[k] = { mp: u.price.manpower, steel: u.price.steel, fuel: u.price.fuel, pop: u.pop, time: u.buildTime, from: u.from === 'factory' ? 'factory' : 'barracks' }; role[k] = u.role; }
  const mx = MX.find(m => m.id === era), idx = Object.fromEntries(mx.units.map((u, i) => [u.key, i])), beats = (a, b) => { const c = mx.cells[idx[a]] && mx.cells[idx[a]][idx[b]]; return c ? c[1] : 0; };
  const D = info.D, fx = Math.max(Math.abs(D.x) + 18, RR.flank * bx), clampX = x => Math.max(-bx + 6, Math.min(bx - 6, x));
  // even: three points on the centre line, the same distance from both HQs (default); dominant: the map's dominant ground and two flanks
  const fxE = RR.flank * bx, pts0 = RR.layout === 'dominant' ? [{ x: D.x, z: D.z }, { x: clampX(D.x - fx), z: D.z * 0.5 }, { x: clampX(D.x + fx), z: D.z * 0.5 }] : [{ x: 0, z: 0 }, { x: -fxE, z: 0 }, { x: fxE, z: 0 }];
  const points = (RR.points ? RR.points.map(([x, z]) => ({ x, z })) : pts0).map(p => ({ ...p, owner: null, by: null, hold: 0 }));
  const units = [], S = {}, line = roster.find(k => role[k] === 'line');
  for (const sd of SIDES) { const g = sd === 'P' ? 1 : -1; S[sd] = { sign: g, res: { ...RR.start }, b: { depot: 0, barracks: 0, factory: 0 }, building: null, queues: { barracks: [], factory: [] }, vp: RR.vp, held: 0, built: 0, lost: 0, general: createGeneral3(sd, sd === 'P' ? P : E, era) };
    units.push({ side: sd, type: 'hq', x: 0, z: g * (hqz + 4) }); for (const x of [-5, 5]) units.push({ side: sd, type: line, x, z: g * (hqz - 6) }); }
  const live = u => u.alive && !u.gone; let result = null, sec = 0, b;
  const takes = u => live(u) && u.type !== 'hq' && u.state !== 'routing' && (RR.gunsCapture || !GUNS[role[u.type]]) && !cfg.units[u.type].bld && cfg.units[u.type].cls !== 'FORT';
  const pop = (s, sd, U) => U.reduce((n, u) => n + (u.side === sd && live(u) && u.type !== 'hq' ? price[u.type].pop : 0), 0) + ['barracks', 'factory'].reduce((n, k) => n + s.queues[k].reduce((m, q) => m + price[q.type].pop, 0), 0);
  const cap = s => RR.pop.base + RR.pop.perDepot * s.b.depot, afford = (s, c) => s.res.mp >= c.mp && s.res.steel >= c.steel && s.res.fuel >= c.fuel, pay = (s, c) => { s.res.mp -= c.mp; s.res.steel -= c.steel; s.res.fuel -= c.fuel; };
  function onStep(t, U, api) {
    if (RR.alternate) { const odd = Math.round(t / 0.2) & 1; SIDES[0] = odd ? 'E' : 'P'; SIDES[1] = odd ? 'P' : 'E'; } // Task 21: neither side always goes first
    const dt = 0.2;
    for (const sd of SIDES) { const s = S[sd], up = { mp: 0, steel: 0, fuel: 0 };
      for (const u of U) if (u.side === sd && live(u) && u.type !== 'hq') { const k = cfg.units[u.type].vehicle ? RR.upkeep.vehicle : RR.upkeep.squad; for (const r in k) up[r] += k[r]; }
      for (const r of ['mp', 'steel', 'fuel']) s.res[r] = Math.max(0, s.res[r] + (RR.income.hq[r] + RR.income.depot[r] * s.b.depot - up[r]) * dt);
      if (s.building && (s.building.left -= dt) <= 0) { s.b[s.building.type]++; s.building = null; }
      for (const k of ['barracks', 'factory']) { const q = s.queues[k]; if (!q.length || !s.b[k]) continue; q[0].left -= dt * s.b[k];
        if (q[0].left <= 0) { api.add({ side: sd, type: q.shift().type, x: (rand() - 0.5) * 20, z: s.sign * (hqz - 6), order: 'hold' }); s.built++; } } }
    for (const u of U) if (!live(u) && !u._d) { u._d = 1; if (u.type !== 'hq') { S[u.side].lost++; S[u.side].vp -= RR.lossVP; } }
    if ((sec += dt) >= 1 - 1e-9) { sec = 0;
      for (const p of points) { const n = sd => U.filter(u => u.side === sd && takes(u) && Math.hypot(u.x - p.x, u.z - p.z) <= RR.capR).length, a = n('P'), e = n('E'), who = a >= RR.capMin && !e ? 'P' : e >= RR.capMin && !a ? 'E' : null;
        if (who && who !== p.owner) { p.hold = p.by === who ? p.hold + 1 : 1; p.by = who; if (p.hold >= RR.capS) { p.owner = who; p.hold = 0; } } else if (!who) { p.by = null; p.hold = 0; } }
      const own = sd => points.filter(p => p.owner === sd).length, d = own('P') - own('E'); if (d > 0) { S.E.vp -= d; S.P.held++; } else if (d < 0) { S.P.vp += d; S.E.held++; } }
    for (const sd of SIDES) { const s = S[sd], mine = U.filter(u => u.side === sd && live(u));
      const seen = [...b.seen[sd].keys()].map(id => b.byId.get(id)).filter(e => e && live(e)), ehq = { x: 0, z: -s.sign * (hqz + 4) };
      const pts = points.map(p => ({ x: p.x, z: p.z, owner: p.owner, facing: Math.atan2(ehq.x - p.x, ehq.z - p.z) }));
      const view = { t, side: sd, res: s.res, b: s.b, building: s.building, queues: s.queues, pop: pop(s, sd, U), cap: cap(s), mine, seen, cfg, roster, price, role, beats, points: pts,
        objective: { x: D.x, z: D.z }, home: { x: 0, z: s.sign * (hqz - 10) }, enemyHQ: ehq, slots: (key, n) => TR.slots(key, n).map(p => ({ x: Math.max(-bx + 3, Math.min(bx - 3, p.x)), z: p.z })) };
      s.general.decide(view, { build: k => { const c = RR.buildings[k]; if (s.building || s.b[k] >= c.max || !afford(s, c)) return false; pay(s, c); s.building = { type: k, left: c.time }; return true; },
        train: k => { const c = price[k], q = s.queues[c.from]; if (!s.b[c.from] || q.length >= RR.queueMax || !afford(s, c) || view.pop + c.pop > view.cap) return false; pay(s, c); q.push({ type: k, left: c.time }); view.pop += c.pop; return true; },
        order: (u, cmd) => T.applyOrder(u, cmd, cfg) }); }
    const hq = sd => U.find(u => u.side === sd && u.type === 'hq');
    if (!hq('P').alive) result = { winner: 'E', reason: 'HQ destroyed' }; else if (!hq('E').alive) result = { winner: 'P', reason: 'HQ destroyed' };
    else if (S.P.vp <= 0) result = { winner: 'E', reason: 'victory points' }; else if (S.E.vp <= 0) result = { winner: 'P', reason: 'victory points' };
  }
  b = T.createBattle({ dt: 0.2, endless: true, fairOrder: !!RR.fairOrder, height: level.height, bounds: { x: bx + 4, z: level.bounds.z + 4 }, units, onStep, done: () => !!result, sight: true, supply: { sources: [{ side: 'P', x: 0, z: hqz + 4, r: 34 }, { side: 'E', x: 0, z: -hqz - 4, r: 34 }], points: points.map(p => ({ x: p.x, z: p.z })) } }, cfg);
  // the engine's own supply points mirror ours (capture is ours: artillery cannot take them)
  b.points.forEach((q, i) => Object.defineProperty(q, 'owner', { get: () => points[i].owner, set: () => {} }));
  while (b.t < tMax) if (b.step()) break;
  if (!result) { const d = S.P.vp - S.E.vp; result = d ? { winner: d > 0 ? 'P' : 'E', reason: 'more victory points at time' } : { winner: 'draw', reason: 'even' }; }
  return Object.assign(result, { t: +b.t.toFixed(1), vp: { P: S.P.vp, E: S.E.vp }, held: { P: S.P.held, E: S.E.held }, owners: points.map(p => p.owner), built: { P: S.P.built, E: S.E.built }, lost: { P: S.P.lost, E: S.E.lost } });
}
module.exports = { runMatch3, R };
