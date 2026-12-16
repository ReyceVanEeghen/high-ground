/* High Ground enemy general.
 *
 * The general sees only what its own units can see (plus what it remembers), spends the same
 * Manpower, Steel and Fuel as the player, and gives a limited number of orders per decision.
 * Difficulty changes how often it thinks, how many orders it can give, whether it adapts its army
 * to what it has seen, and whether it uses ground and withdraws shaken squads. It does not change
 * unit stats, income or vision unless a cheat is switched on explicitly.
 */
'use strict';

const LEVELS = {
  // strategic / tactical: seconds between decisions.   orders: orders it may give per tactical decision.
  // adapt: trains what counters the army it has seen.  scout: keeps an armoured car looking behind the ridge.
  // useHighGround: holds the crest and fights from it. retreatM: withdraws a squad below this morale (0 = never).
  // group: squads it gathers before sending them up.   retake: power ratio it wants before counter-attacking.
  // attackRatio / waveMin: odds and squads it wants before pushing on the enemy base.
  easy:   { strategic: 12, tactical: 4, orders: 2, adapt: false, scout: false, useHighGround: false, retreatM: 0,  maxResting: 0,    group: 1, retake: 0,   attackRatio: 0,    waveMin: 3, buildOrder: ['barracks'], factoryAt: 240, queueDepth: 1, focus: false, hedge: false, quick: false },
  normal: { strategic: 6,  tactical: 2, orders: 4, adapt: true,  scout: false, useHighGround: true,  retreatM: 30, maxResting: 0.34, leash: 9, group: 3, retake: 1.2, attackRatio: 1.3,  waveMin: 6, buildOrder: ['barracks', 'depot', 'factory', 'depot', 'depot'], queueDepth: 1, focus: false, hedge: false, quick: false },
  hard:   { strategic: 3,  tactical: 1, orders: 8, adapt: true,  scout: true,  useHighGround: true,  retreatM: 35, maxResting: 0.34, leash: 9, group: 3, retake: 1.3, attackRatio: 1.5,  waveMin: 7, buildOrder: ['barracks', 'depot', 'depot', 'factory', 'depot', 'barracks', 'depot'], queueDepth: 2, focus: true, hedge: true, quick: false },
};
// Cheats are off unless asked for by name. A match result always reports which were on.
const NO_CHEATS = { income: 1, vision: 'fog' };
const RALLY = { morale: 72, suppression: 20 }; // a withdrawn squad goes back into the line at this morale
const LINE = { rifle: 1, assault: 1, mg: 1, at: 1, tank: 1, acar: 1 }, SUPPORT = { mg: 1, mortar: 1 }, ANTI_ARMOUR = { at: 1, tank: 1 };

function createGeneral(side, level, over) {
  const L = Object.assign({}, LEVELS[level] || LEVELS.normal, over || {});
  const g = { side, level, L, posture: 'muster', log: [], scoutId: 0 };

  const census = view => {
    const have = {}; for (const u of view.mine) have[u.type] = (have[u.type] || 0) + 1;
    for (const k in view.queues) for (const q of view.queues[k]) have[q.type] = (have[q.type] || 0) + 1;
    const en = { veh: 0, inf: 0, stat: 0, at: 0, power: 0 };
    for (const e of view.belief) {
      const tp = view.cfg.units[e.type]; if (e.type === 'hq') continue;
      if (tp.cls === 'ARMOR' || tp.cls === 'LIGHT') en.veh++; else if (e.type === 'mg' || e.type === 'at' || e.type === 'mortar') en.stat++; else en.inf++;
      if (e.type === 'at') en.at++;
      en.power += tp.cost * e.strength * Math.max(0.3, 1 - e.age / view.rules.beliefAge);
    }
    return { have, en };
  };

  // ---- what to build next ----
  function nextBuilding(view) {
    const n = { depot: view.b.depot, barracks: view.b.barracks, factory: view.b.factory }, want = { depot: 0, barracks: 0, factory: 0 };
    for (const b of L.buildOrder) { want[b]++; if (n[b] < want[b]) return b; }
    if (L.factoryAt && view.t >= L.factoryAt && !view.b.factory) return 'factory';
    if (view.pop >= view.cap - (L.adapt ? 3 : 0) && view.b.depot < view.rules.buildings.depot.max) return 'depot';
    return null;
  }
  // ---- which unit to train: the largest gap between the army wanted and the army held ----
  function pick(view, building, c) {
    const from = t => view.rules.units[t].from === building, n = t => c.have[t] || 0;
    if (!L.adapt) return building === 'factory' ? 'tank' : ['rifle', 'rifle', 'rifle', 'mg'][(n('rifle') + n('mg')) % 4];
    const e = c.en, want = {
      rifle: 4 + Math.floor(e.stat / 2), mg: 1 + Math.floor(e.inf / 4), mortar: 1 + Math.floor(e.stat / 2) + (e.inf >= 6 ? 1 : 0),
      at: e.veh > 0 ? 1 + e.veh : view.t > 150 ? 1 : 0, assault: 1 + (e.stat >= 2 ? 1 : 0),
      tank: Math.max(0, 1 + Math.floor(e.inf / 5) - (e.at >= 2 ? 1 : 0)), acar: L.scout ? 1 : 0,
    };
    if (building === 'factory' && L.scout && !n('acar')) return 'acar';
    let best = null, gap = 0;
    for (const t in want) { if (!from(t) || want[t] <= 0) continue; const d = (want[t] - n(t)) / want[t]; if (d > gap) { gap = d; best = t; } }
    return best || (building === 'barracks' ? 'rifle' : e.at < 3 ? 'tank' : null);
  }

  // ---- posture: muster -> holdCrest <-> regroup -> retake -> holdCrest, and holdCrest -> push when the odds are there ----
  function decide(view) {
    const c = census(view), tp = u => view.cfg.units[u.type], F = view.rules.field;
    const mine = view.mine.filter(u => u.state !== 'routing' && u.job !== 'rest'), pw = l => l.reduce((s, u) => s + tp(u).cost * (tp(u).vehicle ? 1 : u.hp / tp(u).hp), 0);
    const power = pw(mine), linePower = pw(mine.filter(u => u.job === 'line'));
    // Uncertainty: what has been seen is a floor. A careful general assumes the enemy has built about as much as it has.
    const enemy = L.hedge ? Math.max(c.en.power, 0.75 * (view.stats.builtValue - view.stats.killedValue)) : c.en.power;
    const near = view.belief.filter(e => e.type !== 'hq' && e.age < 8 && Math.abs(e.z) < 26).reduce((s, e) => s + view.cfg.units[e.type].cost * e.strength, 0);
    const support = mine.some(u => SUPPORT[u.type]), anti = c.en.veh === 0 || mine.some(u => ANTI_ARMOUR[u.type]);
    const threat = view.belief.filter(e => e.type !== 'hq' && e.age < 6 && Math.abs(e.z - view.sign * F.baseZ) < 28).reduce((s, e) => s + view.cfg.units[e.type].cost * e.strength, 0) > 40;
    const was = g.posture; let to = was;
    if (threat) to = 'defend';
    else if (!L.useHighGround) to = mine.length >= L.waveMin || was === 'push' ? 'push' : 'muster';
    else if (was === 'push') to = power < 0.7 * enemy ? 'holdCrest' : 'push';
    else if (was === 'regroup') to = near < 15 ? 'holdCrest' : power >= L.retake * near ? 'retake' : 'regroup';
    else if (was === 'retake') to = near < 0.4 * power ? 'holdCrest' : power < 0.6 * near ? 'regroup' : 'retake';
    else to = mine.length >= L.waveMin && support && anti && power >= L.attackRatio * Math.max(enemy, 40) && view.pop >= 0.6 * view.cap ? 'push' : 'holdCrest';
    if (to !== was) { g.posture = to; const comp = {}; for (const u of mine) comp[u.type] = (comp[u.type] || 0) + 1;
      g.log.push({ t: +view.t.toFixed(1), k: 'posture', from: was, to, power: Math.round(power), near: Math.round(near), enemy: Math.round(enemy), comp, enemyVehiclesSeen: c.en.veh }); }
    return { near, power };
  }

  /** Slow thinking: buildings, production, posture. */
  g.strategic = (view, act) => {
    const c = census(view);
    if (!view.building) { const b = nextBuilding(view); if (b) act.build(b); }
    for (const b of ['barracks', 'factory']) { if (!view.b[b]) continue; let guard = 0; while (view.queues[b].length < L.queueDepth * view.b[b] && guard++ < 4) { const t = pick(view, b, c); if (!t || !act.train(t)) break; c.have[t] = (c.have[t] || 0) + 1; } }
    decide(view);
  };

  /** Fast thinking: withdraw shaken squads, gather reinforcements, put the line where the posture wants it, concentrate fire. */
  g.tactical = (view, act) => {
    const sign = view.sign, F = view.rules.field, tpOf = u => view.cfg.units[u.type], STAGE = sign * 34, REST = sign * 17;
    if (L.quick) decide(view);                                       // the hard general re-reads the situation on every tactical decision
    let budget = L.orders;
    const send = (u, key, o) => { if (u.goal === key) return true; if (budget <= 0) return false; budget--; u.goal = key; act.order(u, o); return true; };
    const mine = view.mine.slice().sort((a, b) => a.M - b.M);       // most shaken first: they get the orders if orders run short
    const lineN = mine.filter(u => u.job === 'line').length; let resting = mine.filter(u => u.job === 'rest').length;
    for (const u of mine) {
      const tp = tpOf(u), str = tp.vehicle ? 1 : u.hp / tp.hp;
      if (u.job === 'rest') { if (u.M >= RALLY.morale && u.S < RALLY.suppression) { u.job = 'stage'; u.goal = null; resting--; g.log.push({ t: +view.t.toFixed(1), k: 'return', id: u.id, M: Math.round(u.M), strength: +str.toFixed(2) }); } continue; }
      if (L.retreatM > 0 && u.job === 'line' && !tp.vehicle && u.state !== 'routing' && u.S < 80 && view.t - u.lastHit < 4 && u.M < L.retreatM && str >= 0.3 && resting < Math.max(1, L.maxResting * (lineN + resting))) {
        if (budget <= 0) break; budget--; resting++; u.job = 'rest'; u.goal = 'rest'; act.order(u, { path: [[u.x, REST]], order: 'hold', fallback: true });
        g.log.push({ t: +view.t.toFixed(1), k: 'withdraw', id: u.id, M: Math.round(u.M), strength: +str.toFixed(2) });
      }
    }
    const active = mine.filter(u => u.job !== 'rest' && u.state !== 'routing').sort((a, b) => a.id - b.id);
    for (const u of active) if (!u.job) u.job = 'stage';
    if (L.scout) { // one armoured car looks behind the ridge and comes home when hurt
      let s = active.find(u => u.id === g.scoutId); if (!s) { s = active.find(u => u.type === 'acar'); g.scoutId = s ? s.id : 0; }
      if (s) { s.job = 'scout'; if (s.hp / tpOf(s).hp < 0.5) send(s, 'scout-home', { path: [[0, STAGE]], order: 'hold' }); else if (!s.path.length) { s.goal = null; s.leg = ((s.leg || 0) + 1) % 4; send(s, 'scout' + s.leg, { path: [[[-34, -sign * 30], [34, -sign * 30], [34, sign * 6], [-34, sign * 6]][s.leg]], order: 'hold' }); } }
    }
    const P = g.posture, staged = active.filter(u => u.job === 'stage'), arrived = staged.filter(u => Math.abs(u.z - STAGE) < 7 || Math.abs(u.z) < Math.abs(STAGE));
    const near = view.belief.filter(e => e.type !== 'hq' && e.age < 8 && Math.abs(e.z) < 26).reduce((s, e) => s + view.cfg.units[e.type].cost * e.strength, 0);
    const linePow = active.filter(u => u.job === 'line').reduce((s, u) => s + tpOf(u).cost * (tpOf(u).vehicle ? 1 : u.hp / tpOf(u).hp), 0);
    if (!L.useHighGround || P === 'push' || P === 'retake' || P === 'defend') for (const u of staged) u.job = 'line';
    else if (P === 'regroup') { for (const u of active) if (u.job === 'line') { u.job = 'stage'; u.goal = null; } }
    else if (P === 'holdCrest') for (const u of staged) u.job = 'line';   // every squad goes straight to the ridge: strength on the crest at first contact is what the high ground pays for
    const line = active.filter(u => u.job === 'line'), stage = active.filter(u => u.job === 'stage');
    stage.forEach((u, i) => { const x = (i - (stage.length - 1) / 2) * 5; if (Math.hypot(u.x - x, u.z - STAGE) > 3) send(u, 'stage' + i + '/' + stage.length, { path: [[x, STAGE]], order: 'hold' }); });
    if (P === 'push' || P === 'retake' || !L.useHighGround) { for (const u of line) send(u, 'attack', { path: [], order: 'advance' }); }
    else if (P === 'defend') { for (const u of line) send(u, 'defend', { path: [[u.x * 0.5, sign * (F.baseZ - 12)]], order: 'advance' }); }
    else if (P === 'holdCrest') {
      // A compact block just on our side of the crest, centred on where the enemy is coming from; mortars stay behind it.
      // Each squad holds its post in a defensive stance: it steps out to meet an attack near it, so the whole block closes on the threatened end.
      const front = line.filter(u => LINE[u.type]), back = line.filter(u => !LINE[u.type]), seen = view.belief.filter(e => e.type !== 'hq' && e.age < 8 && Math.abs(e.z) < 40);
      const cx = seen.length ? Math.round(Math.max(-30, Math.min(30, seen.reduce((n, e) => n + e.x, 0) / seen.length)) / 10) * 10 : 0, contact = near > 15;
      front.forEach(u => { if (u.slot === undefined) { const used = new Set(front.map(q => q.slot)); let k = 0; while (used.has(k)) k++; u.slot = k; }
        const i = u.slot, col = [0, 1, -1, 2, -2, 3, -3, 4][i % 8], x = cx + col * 3.2, z = sign * (1.5 + 3.5 * Math.floor(i / 8)), key = 'crest' + i + '@' + cx;
        send(u, key, { path: [[x, z]], order: 'hold', leash: { x, z, r: L.leash } }); });   // one standing order: hold this post, step out up to the leash to meet an attack
      back.forEach((u, i) => { const x = cx + (i - (back.length - 1) / 2) * 7, z = sign * 12; if (Math.hypot(u.x - x, u.z - z) > 2.5) send(u, 'behind' + i + '/' + back.length + '@' + cx, { path: [[x, z]], order: 'hold' }); });
    }
    if (L.focus && budget > 0) { // everyone who can reach the weakest visible enemy shoots it
      let best = null; for (const e of view.belief) { if (e.age > 1.5 || e.type === 'hq') continue; const reach = line.filter(u => Math.hypot(u.x - e.x, u.z - e.z) <= tpOf(u).range).length; if (reach >= 2 && (!best || e.strength < best.strength)) best = e; }
      if (best) for (const u of line) { if (budget <= 0) break; if (u.tgt !== best.id && !u.path.length && Math.hypot(u.x - best.x, u.z - best.z) <= tpOf(u).range) { budget--; act.target(u, best.id); } }
    }
  };
  return g;
}

module.exports = { createGeneral, LEVELS, NO_CHEATS, RALLY };
