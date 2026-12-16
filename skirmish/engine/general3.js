'use strict';
/* High Ground enemy general 3 (Task 18): general 2 extended to several capture points and victory points.
   Holds: spreads its line over the points nearest home first. Attacks: keeps two on each point it owns, sends the rest at the
   enemy-held (or neutral) point closest to it. Artillery stays behind the line it supports (it cannot take points). */
const LEVELS = {
  easy:   { think: 8, orders: 2, counter: false, ground: false, withdraw: false, attackAt: 3, ratio: 0,   focus: false },
  normal: { think: 4, orders: 4, counter: false, ground: true,  withdraw: true,  attackAt: 6, ratio: 1.3, focus: false },
  hard:   { think: 2, orders: 8, counter: true,  ground: true,  withdraw: true,  attackAt: 7, ratio: 1.5, focus: true, blend: 3, dig: true, wM: 45, wBack: 65, strat: true,
            byEra: { nap: { blend: 0 }, med: { wM: 30, wBack: 72 } } }, // Task 19; strat (memory, weakest point, scout, defend) and per-era settings: Task 22 (40-match evidence per era on the Skirmish map)
};
const MIX = ['line', 'line', 'support', 'shock', 'indirect', 'line', 'heavy', 'breaker', 'fast', 'guard', 'siege', 'raider', 'screen'];
const WANT = [['barracks', 1], ['depot', 1], ['factory', 1], ['depot', 2], ['barracks', 2], ['depot', 3], ['depot', 4]];
const WANT_ECO = [['barracks', 1], ['depot', 1], ['barracks', 2], ['depot', 2], ['depot', 3], ['factory', 1], ['depot', 4]]; // more production and pop first
const GUNS = { indirect: 1, siege: 1 };
function createGeneral3(side, spec, era) {
  const m = typeof spec === 'string' && spec.match(/^spam(hold)?:(.+)$/), spam = m ? m[2] : null, holds = !!(m && m[1]);
  const L = Object.assign({}, LEVELS[typeof spec === 'string' ? (spam ? 'normal' : spec) : spec.level] || LEVELS.normal, typeof spec === 'object' ? spec : {}, spam && !holds ? { ground: false, attackAt: 5, ratio: 0, withdraw: false } : {});
  if (era && L.byEra && L.byEra[era]) Object.assign(L, L.byEra[era]); // per-era settings for this era
  let next = 0, posture = 'gather', mixI = 0;
  const g = { side, L, spam, get posture() { return posture; } };
  g.decide = (v, act) => {
    if (v.t < next) return; next = v.t + L.think; let budget = L.orders;
    for (const [k, n] of (L.eco ? WANT_ECO : WANT)) { if (v.b[k] >= n) continue; if (k === 'factory' && !v.roster.some(t => v.price[t].from === 'factory')) continue; if (!v.building) act.build(k); break; }
    const seenTypes = {}; for (const e of v.seen) if (e.type !== 'hq') seenTypes[e.type] = (seenTypes[e.type] || 0) + 1;
    for (const from of ['barracks', 'factory']) { if (!v.b[from]) continue;
      for (let k = 0; k < 2 && v.queues[from].length < 2; k++) { let pick = null;
        if (spam) pick = v.price[spam].from === from ? spam : null;
        else if (L.counter && Object.keys(seenTypes).length && (!L.blend || (g.nTrain = (g.nTrain || 0) + 1) % L.blend === 0)) { const sc = []; for (const t of v.roster) { if (v.price[t].from !== from) continue; let s = 0; for (const e in seenTypes) s += seenTypes[e] * v.beats(t, e); s -= 0.4 * v.mine.filter(u => u.type === t).length; if (GUNS[v.role[t]]) s -= 0.6 * v.mine.filter(u => GUNS[v.role[u.type]]).length; sc.push([s, t]); }
          sc.sort((x, y) => y[0] - x[0]); pick = sc.length ? sc[0][1] : null;
          if (L.rank) { let done = false; for (const [, t] of sc.slice(0, 4)) { if (!v.cfg.units[t].speed && v.mine.filter(u => !v.cfg.units[u.type].speed && u.type !== 'hq').length >= 2) continue; if (act.train(t)) { done = true; break; } } if (done) continue; break; } }
        else { let j = mixI; for (let n = 0; n < MIX.length && !pick; n++, j++) { const role = MIX[j % MIX.length], t = v.roster.find(x => v.role[x] === role && v.price[x].from === from); if (t) pick = t; }
          if (pick && act.train(pick)) { mixI = j; continue; } break; } // the mix moves on only when the unit was actually trained (Task 19 fix)
        if (pick && !v.cfg.units[pick].speed && v.mine.filter(u => !v.cfg.units[u.type].speed && u.type !== 'hq').length + v.queues[from].filter(q => !v.cfg.units[q.type].speed).length >= 2) pick = v.roster.find(x => v.role[x] === 'line' && v.price[x].from === from) || null; // at most two guns that cannot move
        if (!pick || !act.train(pick)) break; } }
    const army = v.mine.filter(u => u.type !== 'hq' && v.cfg.units[u.type].speed > 0), power = l => l.reduce((n, u) => n + v.cfg.units[u.type].cost * (v.cfg.units[u.type].vehicle ? 1 : u.hp / v.cfg.units[u.type].hp), 0);
    const ok = army.filter(u => u.state !== 'routing'), mine = power(ok), theirs = power(v.seen.filter(e => e.type !== 'hq'));
    if (posture !== 'attack' && ok.length >= L.attackAt && v.t > 90 && (!L.ratio || mine >= L.ratio * Math.max(theirs, 60))) posture = 'attack';
    else if (posture === 'attack' && ok.length < Math.ceil(L.attackAt / 2)) posture = L.ground ? 'hold' : 'gather';
    else if (posture === 'gather' && L.ground && ok.length >= 3) posture = 'hold';
    // Task 22 (strat): remember what was seen, judge each point by the enemy strength remembered near it
    if (L.strat) { g.mem = g.mem || new Map(); g.look = g.look || {}; for (const e of v.seen) if (e.type !== 'hq') g.mem.set(e.id, { x: e.x, z: e.z, w: v.cfg.units[e.type].cost * (v.cfg.units[e.type].vehicle ? 1 : e.hp / v.cfg.units[e.type].hp), t: v.t });
      for (const [id, m] of g.mem) if (v.t - m.t > 45) g.mem.delete(id);
      v.points.forEach((p, i) => { if (v.mine.some(u => Math.hypot(u.x - p.x, u.z - p.z) < 22)) g.look[i] = v.t; }); }
    const foeNear = (p, r = 14) => { let w = 0; if (g.mem) for (const m of g.mem.values()) if (Math.hypot(m.x - p.x, m.z - p.z) < r) w += m.w; return w; };
    const ownNear = (p, r = 14) => power(ok.filter(u => Math.hypot(u.x - p.x, u.z - p.z) < r));
    const send = (u, key, cmd) => { if (u.goal === key || budget <= 0) return; budget--; u.goal = key; act.order(u, cmd); };
    if (L.withdraw) for (const u of ok) { if (u.M < (L.wM || 30) && u.goal !== 'rest') send(u, 'rest', { do: 'fallBack', to: [u.x, v.home.z] }); else if (u.goal === 'rest' && u.M > (L.wBack || 72)) u.goal = null; }
    const avail = ok.filter(u => u.goal !== 'rest'), guns = avail.filter(u => GUNS[v.role[u.type]]), line = avail.filter(u => !GUNS[v.role[u.type]]);
    const P = v.points, dHome = p => Math.hypot(p.x - v.home.x, p.z - v.home.z), mir = Math.sign(v.home.z) || 1, byHome = P.map((p, i) => i).sort((a, b) => (dHome(P[a]) - dHome(P[b])) || (P[a].x - P[b].x) * mir); // ties broken mirror-symmetrically (Task 21)
    const goTo = (u, i, key, n, k) => { const sl = v.slots(P[i], n)[k] || P[i]; send(u, key, { do: 'attackMove', to: [sl.x, sl.z], leash: 9 }); };
    const nearest = (u, list) => list.slice().sort((a, b) => Math.hypot(P[a].x - u.x, P[a].z - u.z) - Math.hypot(P[b].x - u.x, P[b].z - u.z))[0];
    if (!L.ground && posture !== 'attack') { line.forEach((u, i) => send(u, 'gather' + i, { do: 'attackMove', to: [(i - (line.length - 1) / 2) * 5, v.home.z] })); }
    else if (spam && !holds) { line.forEach(u => send(u, 'charge', { do: 'attackMove', to: [v.enemyHQ.x, v.enemyHQ.z], then: 'advance' })); }
    else if (posture === 'attack') {
      const owned = byHome.filter(i => P[i].owner === v.side), keep = []; let targets = byHome.filter(i => P[i].owner !== v.side);
      if (L.two && owned.length >= 2 && mine < 2 * Math.max(theirs, 60)) targets = []; // two of three is a majority: only reach for the third with twice their strength
      for (const i of owned) { const near = line.filter(u => !keep.includes(u)).sort((a, b) => Math.hypot(a.x - P[i].x, a.z - P[i].z) - Math.hypot(b.x - P[i].x, b.z - P[i].z)).slice(0, 2); near.forEach((u, k) => { keep.push(u); goTo(u, i, 'garrison' + i + '/' + k, 2, k); }); }
      const rest = line.filter(u => !keep.includes(u));
      if (targets.length) { let tgt = nearest(rest[0] || v.home, targets);
        if (L.strat) { const cx = rest.length ? rest.reduce((a, u) => a + u.x, 0) / rest.length : v.home.x, cz = rest.length ? rest.reduce((a, u) => a + u.z, 0) / rest.length : v.home.z;
          const score = i => foeNear(P[i]) + 0.8 * Math.hypot(P[i].x - cx, P[i].z - cz); let best = targets[0]; for (const i of targets) if (score(i) < score(best)) best = i;
          tgt = g.tgt !== undefined && targets.includes(g.tgt) && !(foeNear(P[best]) < 0.6 * foeNear(P[g.tgt]) - 10) ? g.tgt : best; g.tgt = tgt; }
        if (L.mass) { // gather short of the point, go in together once most of the group is there
          const p = P[tgt], d = dHome(p) || 1, st = { x: p.x + (v.home.x - p.x) / d * 16, z: p.z + (v.home.z - p.z) / d * 16 }, near = rest.filter(u => Math.hypot(u.x - st.x, u.z - st.z) < 9 || (u.goal || '').startsWith('take'));
          g.go = g.go && g.goT === tgt && rest.length >= 2 ? true : near.length >= Math.max(3, Math.ceil(rest.length * 0.75)); g.goT = tgt;
          rest.forEach((u, k) => g.go ? goTo(u, tgt, 'take' + tgt + '/' + k + '/' + rest.length, rest.length, k) : send(u, 'stage' + tgt + '/' + k, { do: 'attackMove', to: [st.x + (k % 4 - 1.5) * 4, st.z], leash: 8 })); }
        else rest.forEach((u, k) => goTo(u, tgt, 'take' + tgt + '/' + k + '/' + rest.length, rest.length, k)); }
      else if (L.two && owned.length < P.length) rest.forEach((u, k) => { const i = owned[k % owned.length]; goTo(u, i, 'reinf' + i + '/' + k, rest.length, k); });
      else rest.forEach(u => send(u, 'attack', { do: 'attackMove', to: [v.enemyHQ.x, v.enemyHQ.z], then: 'advance' }));
    } else { // hold: split over the points, nearest home first; with few squads take the near two
      const n = line.length, use = n >= 6 && !L.two ? byHome : byHome.slice(0, Math.max(1, Math.min(2, n))), per = use.map((_, j) => Math.floor(n / use.length) + (j < n % use.length ? 1 : 0)); let k = 0;
      use.forEach((i, j) => { for (let q = 0; q < per[j]; q++, k++) goTo(line[k], i, 'hold' + i + '/' + q + '/' + per[j], per[j], q); });
    }
    // guns: behind the nearest point the side owns or is going for, 12 back toward home
    guns.forEach((u, k) => { const i = nearest(u, byHome.slice(0, 2)), p = P[i], d = dHome(p) || 1, bx = p.x + (v.home.x - p.x) / d * 12 + (k % 3 - 1) * 4, bz = p.z + (v.home.z - p.z) / d * 12; send(u, 'gun' + i + '/' + k, { do: 'attackMove', to: [bx, bz], leash: 6 }); });
    if (L.strat && posture !== 'gather') {
      // scout: one fast squad looks at the point we have not seen for longest, if over 30 s
      const stale = P.map((p, i) => i).filter(i => v.t - (g.look[i] || -99) > 30).sort((a, b) => (g.look[a] || -99) - (g.look[b] || -99))[0];
      const fast = avail.filter(u => v.cfg.units[u.type].speed >= 7 && !GUNS[v.role[u.type]]).sort((a, b) => b.hp - a.hp)[0];
      if (stale !== undefined && fast && budget > 0) { const p = P[stale], d = Math.hypot(p.x - fast.x, p.z - fast.z) || 1; send(fast, 'scout' + stale, { do: 'move', to: [p.x - (p.x - fast.x) / d * 8, p.z - (p.z - fast.z) / d * 8] }); }
      // defend: an owned point under a stronger attack gets up to two squads from elsewhere
      for (const i of byHome) { if (P[i].owner !== v.side) continue; const foe = foeNear(P[i], 18), mine = ownNear(P[i], 14); if (foe <= 1.2 * mine || foe < 40) continue;
        const help = line.filter(u => Math.hypot(u.x - P[i].x, u.z - P[i].z) > 18 && !(u.goal || '').startsWith('garrison')).sort((a, b) => Math.hypot(a.x - P[i].x, a.z - P[i].z) - Math.hypot(b.x - P[i].x, b.z - P[i].z)).slice(0, 2);
        help.forEach((u, k) => goTo(u, i, 'defend' + i + '/' + k, 2, k)); break; } }
    if (L.dig) for (const u of line) { if (budget <= 0) break; if (u.goal && /^(hold|garrison)/.test(u.goal) && !u.moving && !u.path.length && u.cover === 'open' && !u.digging && !v.cfg.units[u.type].vehicle && v.cfg.units[u.type].speed && u.digT !== u.goal) { u.digT = u.goal; budget--; act.order(u, { do: 'digIn' }); } }
    if (L.focus) { const tg = v.seen.filter(e => e.type !== 'hq').sort((a, b) => a.hp - b.hp)[0]; if (tg) for (const u of avail) { if (budget <= 0) break; if (u.tgt !== tg.id && Math.hypot(u.x - tg.x, u.z - tg.z) <= v.cfg.units[u.type].range) { budget--; act.order(u, { do: 'target', target: tg.id }); } } }
  };
  return g;
}
module.exports = { createGeneral3, LEVELS, GUNS };
