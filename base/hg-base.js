/* High Ground: Base Battle engine. Bases, production queues, three resources, supply points, the ridge and the enemy general,
   on top of the live game's own Battle class. Pure simulation: no DOM, no three.js, same seed gives the same battle. */
(function (root) {
'use strict';
function create(SIM, RULES) {
const { SHARED: H, ERAS, LEVELS, GENERALS, NATIONS, MAPS, FIELD } = RULES, T = SIM.T, M = SIM.M, RAD = SIM.RAD, FX = SIM.FX;
const clamp = SIM.clamp, hyp = Math.hypot, BT = { hq: 'bhq', bar: 'bbar', fac: 'bfac', dep: 'bdep' }, ISB = { bhq: 'hq', bbar: 'bar', bfac: 'fac', bdep: 'dep' };
const BRAD = { bhq: 4.6, bbar: 3.6, bfac: 4, bdep: 3 }, SG = { P: 1, E: -1 }, FOE = { P: 'E', E: 'P' }, K3 = [0, 1, 2];
const HORSE = { cav: 1 }, GUN = { arty: 1, mortar: 1 }, BACK = { arty: 1, mortar: 1, sniper: 1 }, VEHICLE = { tank: 1, acar: 1 };
const CW = { arty: .5, sniper: .6, rifle: .8, sapper: .8, mortar: .6, assault: .9, rocket: .8, cav: 1 }; // who cavalry goes for first, as in the campaign
const sum = a => a[0] + a[1] + a[2];
const FOOT = { rifle: 1, assault: 1 }, NERVE = { rifle: 1, para: 1, assault: 1, cav: 1, sniper: 1, rocket: 1, mortar: 1 }; // the troops that can break, as in the campaign

/** Buildings are units that never move, so every gun, shell and order in the game already works on them. */
function install(era) {
  const E = ERAS[era];
  for (const k in BT) {
    const b = BT[k], hq = k === 'hq';
    T[b] = { name: E.names[k], cost: hq ? 400 : sum(E.build[k].cost), hp: H.hp[k], range: hq ? H.hqGun.range : 0, dps: hq ? H.hqGun.dps : 0, speed: 0, blurb: '' };
    RAD[b] = BRAD[b];
    for (const a in M) if (M[a] && typeof M[a] === 'object') M[a][b] = M[a].bunker === undefined ? .6 : clamp(M[a].bunker, .3, 1.6);
  }
}
function makeLevel(era, map, level, you) {
  const E = ERAS[era], mp = MAPS[map], pal = { ww: 'meadow', rome: 'meadow', med: 'meadow', nap: 'autumn' }[era], i = Object.keys(MAPS).indexOf(map);
  const N = NATIONS[era], me = N && (N[you] ? you : Object.keys(N)[0]);
  return { base: 1, nat: N ? { P: me, E: Object.keys(N).find(k => k !== me) } : null, era, map, level, id: 'base-' + map, name: mp.name, place: 'Base battle', mode: 'attack', time: H.score.clock, supply: 0, tr: 0, pal, rough: 0 /* the ground's random bumps aren't symmetric, and they decided close fights */, fz: FIELD.fz, hqz: FIELD.hqz, units: Object.keys(E.units), callins: [], ecalls: [], etr: 0, ereinf: 0,
    terrain: mp.terrain, woods: mp.woods, roads: [[[0, -FIELD.hqz], [i ? 6 : 0, -18], [0, 0], [i ? -6 : 0, 18], [0, FIELD.hqz]]], enemy: [], goal: 'Own the ridge until you lead by ' + H.score.lead + ' points, or destroy the enemy ' + E.names.hq + '.', intel: '', tip: '' };
}

class BaseBattle extends SIM.Battle {
  constructor(L, seed) {
    install(L.era); super(L, seed);
    this.R = ERAS[L.era]; this.era = L.era; this.phase = 'deploy'; this.cap = 0; this.horn = null; this.arms = { P: 0, E: 0 };
    this.points = FIELD.points.map((p, i) => ({ x: p[0], z: p[1], r: i ? H.capture.supply : H.capture.ridge, ridge: !i, owner: null, by: null, prog: 0 }));
    this.nat = {}; for (const s of ['P', 'E']) this.nat[s] = L.nat ? NATIONS[L.era][L.nat[s]] : null;
    this.eco = {}; this.lastRidge = { P: -99, E: -99 };
    for (const s of ['P', 'E']) {
      const R = this.R, e = this.eco[s] = { res: R.start.slice(), net: [0, 0, 0], plots: FIELD.plots.map(() => null), hqLine: { k: 'hq', queue: [], cur: null, idle: 0, up: true }, rally: null, score: 0, upkeep: 0, lost: [0, 0, 0], earned: [0, 0, 0], made: {}, blocked: 0, waiting: 0, busy: 0, up: 0, kills: 0, broke: 0, rallied: 0 };
      e.rally = { x: 0, z: SG[s] * (FIELD.hqz - 20) };
      e.hq = this.addB(s, 'hq', 0, SG[s] * FIELD.hqz); this.raise(s, 'bar', 0, true);
      const list = []; for (const k in R.army) for (let i = 0; i < R.army[k]; i++) list.push(k);
      list.sort((a, b) => (BACK[a] ? 1 : 0) - (BACK[b] ? 1 : 0)); const fr = list.filter(k => !BACK[k]).length;
      list.forEach((k, i) => { const b = BACK[k], j = b ? i - fr : i, n = b ? list.length - fr : fr, u = this.enlist(s, k, (j - (n - 1) / 2) * 6.2 * SG[s], SG[s] * (FIELD.hqz - (b ? 13 : 19))); u.post = { x: u.x, z: u.z }; });
    }
    this.refresh(0);
  }
  /* ----- pieces ----- */
  addB(s, k, x, z) { const u = this.add(s, BT[k], x, z); u.order = 'hold'; u.bld = k; u.name = (s === 'E' ? 'Enemy ' : '') + this.R.names[k]; u.face = u.cf = s === 'P' ? Math.PI : 0; return u; }
  enlist(s, k, x, z) { const u = this.add(s, k, clamp(x, -FX + 2, FX - 2), clamp(z, -FIELD.fz + 2, FIELD.fz - 2)); u.order = 'hold'; u.post = { x: u.x, z: u.z }; u.face = u.cf = s === 'P' ? Math.PI : 0; this.eco[s].made[k] = (this.eco[s].made[k] || 0) + 1; if (s === 'P') { this.placed.push(u); this.value += T[k].cost; } return u; }
  plotAt(s, i) { const p = FIELD.plots[i]; return [p[0] * SG[s], SG[s] * (FIELD.hqz + p[1])]; }
  raise(s, k, i, now) { const [x, z] = this.plotAt(s, i), u = this.addB(s, k, x, z), b = { k, i, id: u.id, queue: [], cur: null, up: !!now, left: now ? 0 : this.R.build[k].time, total: this.R.build[k].time, repeat: null, idle: this.t, first: !!now, last: null, run: 0 }; if (!now) { u.hp = u.max * .35; u.raising = 1; } this.eco[s].plots[i] = b; return b; }
  count(s) { if (s === undefined) return super.count(); let n = 0; for (const u of this.units) if (u.alive && u.side === s && !u.bld && u.type !== 'mine') n++; return n; }
  army(s) { return this.units.filter(u => u.alive && u.side === s && !u.bld && u.type !== 'mine'); }
  plotsOf(s, k) { return this.eco[s].plots.filter(b => b && (!k || b.k === k)); }
  producers(s) { const e = this.eco[s], l = e.plots.filter(b => b && b.k !== 'dep'); if (!l.some(b => b.k === 'bar')) l.push(e.hqLine); return l; }
  num(s, k) { let n = 0; for (const u of this.units) if (u.alive && u.side === s && u.type === k) n++; for (const b of this.producers(s)) if (b.cur && b.cur.k === k) n++; return n; }
  slots(s) { let n = 0; for (const u of this.units) if (u.alive && u.side === s && !u.bld) n += (this.R.units[u.type] || { pop: 0 }).pop; for (const b of this.producers(s)) if (b.cur) n += this.R.units[b.cur.k].pop; return n; }
  /* ----- prices ----- */
  surcharge(s, k) { return Math.min(H.surcharge.most, 1 + H.surcharge.per * Math.max(0, this.num(s, k) + 1 - this.R.units[k].free)); }
  price(s, k) { const m = this.surcharge(s, k); return this.R.units[k].cost.map(c => Math.round(c * m)); }
  buildPrice(s, k) { let n = 0; for (const b of this.plotsOf(s, k)) if (!b.first) n++; return this.R.build[k].cost.map(c => Math.round(c * (1 + H.repeatBuilding * n))); }
  can(s, c) { const r = this.eco[s].res; return r[0] >= c[0] && r[1] >= c[1] && r[2] >= c[2]; }
  pay(s, c) { for (const i of K3) this.eco[s].res[i] -= c[i]; }
  gain(s, c) { const e = this.eco[s]; for (const i of K3) { e.res[i] += c[i]; if (c[i] > 0) e.earned[i] += c[i]; } }
  short(s, c) { const r = this.eco[s].res; for (const i of K3) if (r[i] < c[i]) return this.R.res[i]; return null; }
  /* ----- commands: a string back means why not, the way place() already works ----- */
  build(s, k, i) {
    const e = this.eco[s]; if (this.phase === 'over') return 'The battle is over'; if (!this.R.build[k]) return 'Unknown building';
    if (e.plots.some(b => b && !b.up)) return 'One building goes up at a time';
    if (i === undefined || i === null) i = e.plots.findIndex(b => !b); if (i < 0) return 'All five plots are in use'; if (e.plots[i]) return 'That plot is taken';
    if (this.plotsOf(s, k).length >= H.max[k]) return 'You can have ' + H.max[k] + ' at most'; if (k === 'fac' && !this.plotsOf(s, 'bar').some(b => b.up)) return 'Needs a standing ' + this.R.names.bar;
    const c = this.buildPrice(s, k), q = this.short(s, c); if (q) return 'Not enough ' + q; this.pay(s, c); this.ev.push({ k: 'bstart', side: s }); return this.raise(s, k, i);
  }
  /** Picks the shortest queue that can train this troop unless a building is named. */
  train(s, k, b) {
    const U = this.R.units[k]; if (this.phase === 'over') return 'The battle is over'; if (!U) return 'Not available in this era';
    const ok = this.producers(s).filter(p => (p.up || !p.left) && (p.k === U.from || (p.k === 'hq' && U.role === 'line')));
    if (b) { if (!ok.includes(b)) return this.R.names[b.k] + ' cannot train that'; } else { if (!ok.length) return 'Build a ' + this.R.names[U.from] + ' first'; const load = p => (p.cur ? p.cur.left : 0) + p.queue.reduce((a, q) => a + this.R.units[q].time, 0); b = ok.sort((x, y) => load(x) - load(y))[0]; }
    if (b.queue.length + (b.cur ? 1 : 0) >= H.queueMax) return 'That queue is full'; b.queue.push(k); return b;
  }
  cancel(s, b, i) { if (i === 'cur') { if (!b.cur) return 'Nothing is training'; const c = b.cur; b.cur = null; b.idle = this.t; b.repeat = null; this.gain(s, c.paid.map(v => v * H.refund)); for (const q of K3) this.eco[s].earned[q] -= c.paid[q] * H.refund; return true; } if (i < 0 || i >= b.queue.length) return 'Nothing there'; b.queue.splice(i, 1); return true; }
  setRepeat(b, k) { b.repeat = k || null; return true; }
  setRally(s, x, z) { this.eco[s].rally = { x: clamp(x, -FX + 3, FX - 3), z: clamp(z, -FIELD.fz + 3, FIELD.fz - 3) }; return true; }
  /* ----- every step ----- */
  trainSpeed(s, b, U) { let v = b.k === 'hq' ? H.hqTrain : 1; const rg = this.points[0]; if (rg.owner === FOE[s] && this.t - this.lastRidge[s] < H.reserves.window) v *= H.reserves.speed; if (this.R.drill && b.cur && b.cur.drill) v *= 1 + b.cur.drill; return v; }
  refresh(dt) {
    const R = this.R;
    for (const s of ['P', 'E']) {
      const e = this.eco[s], deps = this.plotsOf(s, 'dep').filter(b => b.up).length, pts = this.points.filter(p => !p.ridge && p.owner === s).length, used = this.slots(s);
      e.cap = R.store.map((c, i) => c + R.storeDep[i] * deps); e.used = used; e.freeSlots = R.free + R.freeDep * deps; const over = Math.max(0, used - e.freeSlots); let veh = 0;
      if (R.burn) for (const u of this.units) if (u.alive && u.side === s && VEHICLE[u.type]) veh++;
      for (const i of K3) { let v = R.income.hq[i] + R.income.dep[i] * deps + R.income.point[i] * pts + (this.points[0].owner === s ? R.income.ridge[i] : 0) - over * R.upkeep[i]; if (i === 2 && veh) v -= veh * R.burn; e.net[i] = v; }
      e.upkeep = over * R.upkeep[0];
      for (const i of K3) { const g = e.net[i] / 60 * dt; if (g > 0) e.earned[i] += g; let v = e.res[i] + g; if (v > e.cap[i]) { e.lost[i] += v - e.cap[i]; v = e.cap[i]; } e.res[i] = Math.max(0, v); }
      e.dry = e.res[2] < .5 && e.net[2] <= 0;
    }
  }
  spawn(s, b, k) {
    const e = this.eco[s], at = b.k === 'hq' ? e.hq : this.by.get(b.id), n = e.out = (e.out || 0) + 1, sg = SG[s], u = this.enlist(s, k, at.x + sg * ((n % 3) - 1) * 3, at.z - sg * 7);
    const back = BACK[k] ? 7 : 0, col = (n % 5) - 2, row = Math.floor(n / 5) % 2; this.command(u, e.rally.x + sg * col * 5.6, e.rally.z + sg * (back + row * 4.6), u.face, true); u.fresh = this.t;
    this.ev.push({ k: 'trained', id: u.id, side: s }); if (this.onSpawn) this.onSpawn(u, b); return u;
  }
  produce(dt) {
    for (const s of ['P', 'E']) {
      const e = this.eco[s], R = this.R;
      for (const b of e.plots) if (b && !b.up) { b.left -= dt; const u = this.by.get(b.id), f = dt / b.total * .65 * u.max; u.hp = Math.min(u.max, u.hp + f); if (b.left <= 0) { b.up = true; b.left = 0; u.raising = 0; b.idle = this.t; this.ev.push({ k: 'raised', id: u.id, side: s }); if (s === 'P') this.ev.push({ k: 'alert', msg: R.names[b.k] + ' is ready.' }); } }
      for (const b of this.producers(s)) {
        if (b.k !== 'hq' && !b.up) continue;
        e.up += dt;
        if (b.cur) { e.busy += dt; b.cur.left -= dt * this.trainSpeed(s, b); if (b.cur.left <= 0) { const k = b.cur.k; b.cur = null; b.idle = this.t; this.spawn(s, b, k); } }
        b.wait = null; if (b.cur) continue; if (!b.queue.length) { if (b.repeat) b.queue.push(b.repeat); else continue; }
        const k = b.queue[0], U = R.units[k], c = this.price(s, k), q = this.short(s, c);
        if (this.slots(s) + U.pop > R.pop) { b.wait = 'army limit'; e.blocked += dt; continue; } if (q) { b.wait = q; e.waiting += dt; continue; }
        this.pay(s, c); b.queue.shift(); let time = U.time, drill = 0; if (R.drill) { const D = this.nat[s] ? this.nat[s].drill : R.drill; b.run = b.last === k ? b.run + 1 : 0; b.last = k; drill = Math.min(D.most, D.per * b.run); }
        if (R.muster && b.k !== 'hq') time -= Math.min(this.t - b.idle, R.muster.bank, time * R.muster.most);
        b.cur = { k, left: time, total: time, paid: c, drill };
      }
    }
  }
  capture(dt) {
    for (const p of this.points) {
      const n = { P: 0, E: 0 }; for (const u of this.units) if (u.alive && !u.bld && !u.rout && u.type !== 'mine' && hyp(u.x - p.x, u.z - p.z) < p.r) n[u.side]++;
      const s = n.P && !n.E ? 'P' : n.E && !n.P ? 'E' : null; p.contested = !!(n.P && n.E);
      if (s && s !== p.owner) { if (p.by !== s) { p.by = s; p.prog = 0; } p.prog += dt; if (p.prog >= H.capture.secs) { p.owner = s; p.by = null; p.prog = 0; this.ev.push({ k: 'taken', side: s, ridge: p.ridge, x: p.x, z: p.z }); this.ev.push({ k: 'alert', msg: (s === 'P' ? 'You hold ' : 'The enemy holds ') + (p.ridge ? 'the ridge.' : 'a supply point.'), bad: s === 'E' ? 1 : 0 }); } }
      else if (!p.contested) { p.prog = Math.max(0, p.prog - dt); if (!p.prog) p.by = null; }
    }
    for (const u of this.units) if (u.alive && !u.bld && (u.firing || this.t - (u.hurtT === undefined ? -9 : u.hurtT) < 1) && hyp(u.x, u.z) < H.reserves.within) this.lastRidge[u.side] = this.t;
  }
  /** Troops of three different jobs fighting close together cover for each other. Recounted twice a second. */
  combined() {
    for (const u of this.units) { if (!u.alive || u.bld) continue; const r = this.R.units[u.type], seen = {}; if (!r) continue; if (this.noArms === u.side) { u.arms = false; continue; } let n = 0; for (const q of this.units) { if (!q.alive || q.side !== u.side || q.bld || q.rout) continue; const w = this.R.units[q.type]; if (!w || seen[w.role] || hyp(q.x - u.x, q.z - u.z) > H.arms.near) continue; seen[w.role] = 1; n++; } u.arms = n >= H.arms.need; }
  }
  refit(dt) {
    for (const u of this.units) {
      if (!u.alive || u.bld || u.hp >= u.max || u.raising) continue; const sg = SG[u.side]; if (sg * u.z < FIELD.hqz - 16 || this.t - (u.hurtT === undefined ? -9 : u.hurtT) < H.refit.unhurt || u.moving) continue;
      const r = this.R.units[u.type]; if (!r) continue; const g = Math.min(u.max - u.hp, u.max * H.refit.perSec * dt), c = sum(r.cost) * H.refit.price * g / u.max, i = VEHICLE[u.type] ? 1 : 0, e = this.eco[u.side]; if (e.res[i] < c) continue; e.res[i] -= c; u.hp += g;
    }
    if (this.R.hungry) for (const s of ['P', 'E']) if (this.eco[s].dry) for (const u of this.units) if (u.alive && u.side === s && u.mor < 100 && !u.bld) u.mor = Math.max(0, u.mor - 2.7 * dt);
  }
  hurt(u, d) {
    const was = u.alive, n = this.ev.length, atk = this._imp ? this.striker(u) : this._src; if (atk && atk.side !== u.side) d *= atk.edge || this.edge(atk); if (u.arms) d *= H.arms.guard; const m0 = u.mor; super.hurt(u, d); const nt = this.nat[u.side], k = (nt ? nt.nerve : 1) * (H.calm || 1); if (k !== 1 && NERVE[u.type] && u.alive && u.mor < m0) u.mor = m0 - (m0 - u.mor) * k;
    if (!was || u.alive) return; const s = FOE[u.side], e = this.eco[s];
    if (u.bld) { const o = this.eco[u.side]; this.ev.push({ k: 'boom', x: u.x, z: u.z, r: 5 }); if (u.bld === 'hq') { this._real = true; this.done(u.side === 'E', 'hq'); } else { const i = o.plots.findIndex(b => b && b.id === u.id); if (i >= 0) o.plots[i] = null; this.ev.push({ k: 'alert', msg: u.side === 'P' ? 'Your ' + this.R.names[u.bld] + ' has fallen.' : 'You destroyed an enemy ' + this.R.names[u.bld] + '.', bad: u.side === 'P' ? 1 : 0 }); } for (let i = n; i < this.ev.length; i++) if (this.ev[i].k === 'coin') this.ev.splice(i--, 1); return; }
    const r = this.R.units[u.type]; if (!r || !e) return; e.kills++; const g = Math.round(sum(r.cost) * H.killPay * (this.points[0].owner === u.side ? H.killPayBehind : 1)); e.res[1] += g; e.earned[1] += g;
    for (let i = n; i < this.ev.length; i++) if (this.ev[i].k === 'coin') this.ev[i].n = g;
  }
  /** How much harder a squad hits: mixed troops, and Britain's infantry in line. */
  edge(a) { const n = this.nat[a.side]; return (a.arms ? H.arms.dmg : 1) * (n && n.line !== 1 && a.type === 'rifle' && a.form === 'line' && !(a.rf > 0) ? n.line : 1); }
  /** Riding men down is the campaign's rule. `trample` scales it here: lost nerve, the moment on the ground and the shove. */
  ride(u, e, hx, hz, f) { const k = H.trample; if (!k) return; if (k === 1) return super.ride(u, e, hx, hz, f); const m = e.mor, z = e.daze || 0; super.ride(u, e, hx, hz, f); if (!e.alive) return; e.mor = m - (m - e.mor) * k; if ((e.daze || 0) > this.t) e.daze = Math.max(z, this.t + (e.daze - this.t) * k); }
  /** A squad that breaks shakes the friends around it. */
  panic() {
    const P = H.panic; for (const u of this.units) { if (!u.alive || u.bld || !!u.rout === !!u.wasR) continue; u.wasR = u.rout; if (!u.rout) { this.eco[u.side].rallied++; continue; } u.formSet = false; this.eco[u.side].broke++;
      for (const q of this.units) { if (q === u || !q.alive || q.side !== u.side || q.rout || !NERVE[q.type] || hyp(q.x - u.x, q.z - u.z) > P.near) continue; const n = this.nat[q.side], l = P.loss * (q.arms || q.form === 'square' ? P.firm : 1) * (n ? n.nerve : 1); if (q.mor > P.floor) { q.mor = Math.max(P.floor, q.mor - l); q.hitT = this.t; } } }
  }
  fire(u, tp, inb, ind, dt) { const n = this.dq ? this.dq.length : 0; this._src = u; super.fire(u, tp, inb, ind, dt); this._src = null; if (this.dq) for (let i = n; i < this.dq.length; i++) this.dq[i].src = { side: u.side, edge: this.edge(u) }; }
  /* arrows and musket balls land later, so they remember who loosed them */
  flushDQ() { const D = this.dq; if (!D) return; for (let i = D.length - 1; i >= 0; i--) { const q = D[i]; if (q.t > this.t) continue; D.splice(i, 1); const e = this.by.get(q.id); if (e && e.alive) { this._src = q.src || null; this.hurt(e, q.d); this._src = null; } } }
  cavHit(u) { this._src = u; super.cavHit(u); this._src = null; }
  /* the campaign doesn't say who struck a melee blow, but it stamps the attacker just before the hit */
  impacts() { this._imp = true; super.impacts(); this._imp = false; }
  striker(u) { for (const a of this.units) if (a.side !== u.side && a.imp && a.imp[u.id] === this.t) { const s = a.impS || (a.impS = {}); if (s[u.id] !== this.t) { s[u.id] = this.t; return a; } } return null; }
  explode(p) { this._src = p.armed ? { side: p.side, edge: H.arms.dmg } : null; super.explode(p); this._src = null; }
  ai() {}
  /** Whoever stands first in the list moves and shoots first, so the list is reshuffled every second. */
  shuffle() { const a = this.units; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } }
  /** Base Battle drills both sides itself (drill() below), so the campaign's drill stands aside. */
  get selfDrill() { return !!this.R.forms; }
  /** Regiment names follow the nation each side leads: playing the British, your regiments are Foot and Light Dragoons. */
  facSide(s) { return this.nat && this.nat.P && this.nat.P.name === 'British' ? FOE[s] : s; }
  /** The campaign only drills in WWII. An era with `forms` drills here too, by the same speeds, firepower and cavalry rules. */
  setForm(u, f) {
    const own = this.R.forms && !this._auto; if (own && u.side === 'E') return false; /* the campaign's own drill for the enemy: this battle drills both sides itself */
    if (u.side === 'P' && !this._auto) u.formSet = true;
    if (!this.R.forms) return super.setForm(u, f); if (!(FOOT[u.type] || u.type === 'cav') || u.form === f || u.rout || !{ line: 1, column: 1, wedge: 1, square: 1 }[f]) return false;
    u.form = f; u.rf = 1.6; u.fmT = this.t; this.ev.push({ k: 'form', id: u.id, f }); return true;
  }
  drill() {
    const D = H.drill; for (const u of this.units) {
      if (!u.alive || u.bld || u.rout || u.formSet || !(FOOT[u.type] || u.type === 'cav')) continue; let horse = 1e9, foe = 1e9, want;
      for (const e of this.units) { if (!e.alive || e.side === u.side || e.type === 'mine') continue; const d = hyp(e.x - u.x, e.z - u.z); if (e.type === 'cav' && !e.rout) { if (d < horse) horse = d; } else if (!e.bld && d < foe) foe = d; }
      if (u.type === 'cav') want = Math.min(horse, foe) < D.wedge ? 'wedge' : 'line';
      else want = horse < D.square ? 'square' : u.dest && foe > D.clear && horse > D.clear && hyp(u.dest.x - u.x, u.dest.z - u.z) > D.march ? 'column' : u.form === 'column' && u.dest && foe > D.clear - 6 && horse > D.clear - 6 ? 'column' : 'line';
      if (want === u.form || (want !== 'square' && this.t - (u.fmT === undefined ? -9 : u.fmT) < D.hold)) continue; this._auto = true; this.setForm(u, want); this._auto = false;
    }
  }
  /** Squads that hold a spot fight back by one rule for both sides. The campaign's own version is for the player only, so it is switched off here (hf 2) and this one runs instead. */
  reflex() {
    const us = this.units;
    for (const u of us) {
      if (!u.alive || u.bld || u.hf === 1) continue; const tp = T[u.type]; if (!tp.speed || u.rout || u.focus || u.dest || u.follow || u.hf || u.order !== 'hold' || GUN[u.type] || u.ch) continue;
      if (u.type === 'cav') {
        if (this.t - (u.hurtT === undefined ? -9 : u.hurtT) < 2.5 && (u.rsT || 0) < this.t) { u.rsT = this.t + 1; let b = null, s = 48; for (const e of us) { if (!e.alive || e.side === u.side || e.type === 'mine') continue; const d = hyp(e.x - u.x, e.z - u.z); if (d < s) { s = d; b = e; } } if (b) { u.focus = b.id; continue; } }
        let b = null, s = 1e9; for (const e of us) { if (!e.alive || e.side === u.side || e.bld || e.type === 'tank' || e.type === 'acar' || e.type === 'bunker' || e.type === 'mine') continue; const d = hyp(e.x - u.x, e.z - u.z); if (d > 30 || hyp(e.x - u.post.x, e.z - u.post.z) > 34) continue; const w = d * (CW[e.type] || 1); if (w < s) { s = w; b = e; } }
        if (b) { const dx = b.x - u.x, dz = b.z - u.z, d = hyp(dx, dz) || 1; u.ch = { x: clamp(b.x + dx / d * 8, -FX, FX), z: clamp(b.z + dz / d * 8, -FIELD.fz, FIELD.fz) }; u.cht = d / T.cav.speed + 2.5; if (this.t - (u.lastCh || -9) > 3.5) { u.lastCh = this.t; this.ev.push({ k: 'charge', id: u.id, side: u.side }); } }
        continue; }
      if ((u.auT || 0) > this.t) continue; u.auT = this.t + 1.2; const rg = tp.range || 0, hot = this.t - (u.hurtT === undefined ? -9 : u.hurtT) < 2.5; let b = null, q = tp.melee ? (hot ? 48 : 26) : rg + (hot ? 18 : 14);
      for (const e of us) { if (!e.alive || e.side === u.side || e.type === 'mine') continue; const d = hyp(e.x - u.x, e.z - u.z); if (d < q && (hot || hyp(e.x - u.post.x, e.z - u.post.z) < 38)) { q = d; b = e; } }
      if (b && q > rg * .95 && q >= (tp.minRange || 0)) u.focus = b.id;
    }
    /* the campaign gives these drills to the enemy only: squares against cavalry, cavalry in column on the road and in a wedge to charge. Here yours do it too, until you pick a formation yourself. */
    if (this.R.forms) return this.drill();
    for (const u of us) { if (!u.alive || u.side !== 'P' || u.bld || u.rf > 0 || u.rout || u.formSet || !(u.type === 'rifle' || u.type === 'assault' || u.type === 'cav')) continue; let near = false, en = 1e9; for (const e of us) if (e.alive && e.side === 'E' && e.type !== 'mine') { const d = hyp(e.x - u.x, e.z - u.z); if (d < en) en = d; if (e.type === 'cav' && d < 15) near = true; }
      const want = u.type === 'cav' ? (en < 34 ? 'wedge' : 'column') : near ? 'square' : 'line'; if (want !== u.form) { this._auto = true; this.setForm(u, want); this._auto = false; } }
  }
  step(dt) {
    if (this.phase !== 'battle') return; const p0 = this.pending.length; this.shT = (this.shT || 0) - dt; if (this.shT <= 0) { this.shT = 1; this.shuffle(); } this.reflex(); for (const u of this.units) if (u.side === 'P' && !u.hf) u.hf = 2; super.step(dt); for (const u of this.units) if (u.hf === 2) u.hf = 0; this.panic(); this.cap = 0; this.ever = false; if (this.phase !== 'battle') return;
    for (let i = Math.min(p0, this.pending.length); i < this.pending.length; i++) { const p = this.pending[i]; if (p.dmg && p.armed === undefined) { p.armed = false; for (const u of this.units) if (u.alive && u.arms && u.side === p.side && u.cd > 0 && GUN[u.type] && hyp(u.x - p.x, u.z - p.z) <= (T[u.type].range || 0) + 4 && Math.abs(u.cd - (T[u.type].shell ? T[u.type].shell.reload : 0)) < .05) { p.armed = true; break; } } }
    if (this.R.burn) for (const u of this.units) if (u.alive && VEHICLE[u.type] && this.eco[u.side].dry && u.moving) { const b = u.px === undefined ? null : [u.px, u.pz]; if (b) { u.x = (u.x + b[0]) / 2; u.z = (u.z + b[1]) / 2; } }
    for (const u of this.units) if (VEHICLE[u.type]) { u.px = u.x; u.pz = u.z; }
    this.armT = (this.armT || 0) - dt; if (this.armT <= 0) { this.armT = .5; this.combined(); }
    this.capture(dt); this.refresh(dt); this.produce(dt); this.refit(dt); if (this.phase !== 'battle') return;
    const o = this.points[0].owner; if (this.t >= H.score.from && o) this.eco[o].score += dt; const d = this.eco.P.score - this.eco.E.score;
    const gs = this.generals || [], gf = gs.length > 1 && this.rand() < .5; for (let i = 0; i < gs.length; i++) gs[gf ? gs.length - 1 - i : i].tick(dt);
    if (Math.abs(d) >= H.score.lead) return this.done(d > 0, 'score'); if (this.t >= H.score.clock) { const a = d || this.worth('P') - this.worth('E'); return this.done(a >= 0, 'clock'); }
    if (this.units.length > 160) this.units = this.units.filter(u => u.alive || this.t - (u.hurtT || 0) < 20);
  }
  worth(s) { let v = 0; for (const u of this.units) if (u.alive && u.side === s && this.R.units[u.type]) v += sum(this.R.units[u.type].cost) * u.hp / u.max; return v; }
  finish() { /* the campaign's own win rules do not apply here */ }
  done(win, how) { if (this.phase === 'over') return; super.finish(win); const a = this.eco.P, b = this.eco.E; this.result.how = how; this.result.stars = win ? 1 + (a.score - b.score >= H.score.lead * .5 || how === 'hq' ? 1 : 0) + (this.result.frac >= .4 ? 1 : 0) : 0; }
}

/* ---------- The general: the same commands as the player, for either side ---------- */
const COUNTER = { line: { fast: 1.3, shock: 1.1 }, shock: { line: 1.3, support: 1.4, breaker: 1.3 }, breaker: { heavy: 1.8, raider: 1.6 }, indirect: { line: 1.4, shock: 1.4, support: 1.2 }, siege: { indirect: 1.3, support: 1.2, heavy: 1.3, siege: 1.2 }, fast: { indirect: 1.6, siege: 1.6, support: 1.4 }, raider: { indirect: 1.6, siege: 1.6, support: 1.3 }, heavy: { line: 1.4, shock: 1.3, support: 1.4 }, support: { line: 1.2, indirect: 1.5, siege: 1.4, breaker: 1.2 } };
class General {
  constructor(b, side, level, plan) { Object.assign(this, { b, side, foe: FOE[side], sg: SG[side], L: typeof level === 'string' ? LEVELS[level] : level, G: plan || GENERALS[b.era] }); this.tb = b.rand() * 2; this.ta = 1 + b.rand(); this.stance = 'hold'; this.hornT = 0; (b.generals = b.generals || []).push(this); }
  tick(dt) { this.tb -= dt; this.ta -= dt; if (this.tb <= 0) { this.tb = this.L.think; this.base(); } if (this.ta <= 0) { this.ta = this.L.act; this.field(); } }
  strength(us) { let v = 0; for (const u of us) { const r = this.b.R.units[u.type]; if (r) v += sum(r.cost) * (.35 + .65 * u.hp / u.max); else if (u.bld === 'hq') v += 70; } return v; }
  /* ----- base ----- */
  want() { const mix = Object.assign({}, this.G.mix), a = this.L.adapt; if (!a) return mix; const R = this.b.R, foe = this.b.army(this.foe); let tot = 0; const sh = {}; for (const u of foe) { const r = R.units[u.type]; if (!r) continue; const v = sum(r.cost); sh[r.role] = (sh[r.role] || 0) + v; tot += v; } if (!tot) return mix;
    for (const k in mix) { const c = COUNTER[R.units[k].role] || {}; let m = 0; for (const r in sh) m += sh[r] / tot * (c[r] || 1); mix[k] *= 1 + (m - 1) * 2.2 * a; } return mix; }
  base() {
    const b = this.b, s = this.side, R = b.R, e = b.eco[s], own = b.army(s), val = this.strength(own), built = e.plots.filter(p => p && !p.first), plan = this.G.build.slice(0, this.L.plots); let save = null;
    if (!e.plots.some(p => p && !p.up)) { const have = {}; for (const p of built) have[p.k] = (have[p.k] || 0) + 1; const need = {}; let nx = null; for (const k of plan) { need[k] = (need[k] || 0) + 1; if ((have[k] || 0) < need[k]) { nx = k; break; } } if (nx && val >= (this.G.minArmy || 90) && e.plots.some(p => !p)) { const r = b.build(s, nx); if (typeof r === 'string' && /Not enough/.test(r)) save = b.buildPrice(s, nx); } }
    const mix = this.want(), v = {}; let tot = 1; for (const u of own) { const r = R.units[u.type]; if (r) { v[u.type] = (v[u.type] || 0) + sum(r.cost); tot += sum(r.cost); } } for (const p of b.producers(s)) for (const k of [p.cur && p.cur.k, ...p.queue]) if (k) { v[k] = (v[k] || 0) + sum(R.units[k].cost); tot += sum(R.units[k].cost); }
    let ms = 0; for (const k in mix) ms += mix[k];
    const deep = this.L.think > 5 ? 2 : 1;
    for (const p of b.producers(s)) { if (p.k !== 'hq' && !p.up) continue; let guard = 0; while (p.queue.length + (p.cur ? 1 : 0) < deep && guard++ < 3) {
      let bk = null, bs = -1e9; for (const k in mix) { const U = R.units[k]; if (!U || (p.k === 'hq' ? U.role !== 'line' : U.from !== p.k)) continue; const c = b.price(s, k); let d = mix[k] / ms - (v[k] || 0) / tot; const q = b.short(s, c); if (q) d -= .12; if (b.slots(s) + U.pop > R.pop) d -= .5; if (save && K3.some(i => save[i] && e.res[i] - c[i] < save[i] * .8)) d -= .3; if (d > bs) { bs = d; bk = k; } }
      if (!bk || (save && bs < -.2)) break; if (typeof b.train(s, bk, p) === 'string') break; const c = sum(R.units[bk].cost); v[bk] = (v[bk] || 0) + c; tot += c; } }
    if (!e.rallySet) { e.rallySet = 1; b.setRally(s, 0, this.sg * (FIELD.hqz - 22)); }
  }
  /* ----- field ----- */
  near(us, x, z, r) { return us.filter(u => hyp(u.x - x, u.z - z) < r); }
  field() {
    const b = this.b, s = this.side, sg = this.sg, L = this.L, G = this.G, rg = b.points[0], mine = b.army(s).filter(u => !u.rout), foe = b.army(this.foe), e = b.eco[s], f = b.eco[this.foe]; if (!mine.length) return; let n = L.orders;
    const lead = e.score - f.score, gone = clamp(Math.max(-lead / H.score.lead, b.t > H.score.clock - 90 && lead < 0 ? .8 : 0), 0, 1), bold = 1 - .6 * gone;
    const move = (u, x, z) => { x = clamp(x, -FX + 2, FX - 2); z = clamp(z, -FIELD.fz + 2, FIELD.fz - 2); const c = u.dest || (u.focus ? null : u.post); if (c && hyp(c.x - x, c.z - z) < 3.5) return false; if (n-- <= 0) return false; b.command(u, x, z, s === 'P' ? Math.PI : 0, true); return true; };
    const hit = (u, t) => { if (u.focus === t.id) return false; if (n-- <= 0) return false; b.attack(u, t.id); return true; };
    const free = new Set(mine);
    /* home first */
    const home = foe.filter(u => sg * u.z > FIELD.hqz - 26);
    if (home.length) { const need = this.strength(home) * 1.5, by = [...free].sort((a, c) => hyp(a.x - home[0].x, a.z - home[0].z) - hyp(c.x - home[0].x, c.z - home[0].z)); let got = 0; for (const u of by) { if (got >= need) break; got += this.strength([u]); free.delete(u); if (GUN[u.type]) { if (hyp(u.x - home[0].x, u.z - home[0].z) > T[u.type].range * .9) move(u, home[0].x * .5, sg * (FIELD.hqz - 8)); } else hit(u, home.reduce((a, c) => hyp(u.x - c.x, u.z - c.z) < hyp(u.x - a.x, u.z - a.z) ? c : a)); } }
    /* weak squads go home to refit */
    if (L.refit) for (const u of [...free]) { if (u.hp / u.max < L.refit && !GUN[u.type]) u.mend = 1; if (u.mend) { if (u.hp / u.max > .85 || b.can(s, [10, 0, 0]) === false) { u.mend = 0; continue; } free.delete(u); move(u, clamp(u.x, -20, 20), sg * (FIELD.hqz - 9)); } }
    /* one fast squad, or the nearest, for a supply point nobody is holding */
    b.points.slice(1).sort((a, c) => sg * (c.z - a.z)).forEach(p => { if (p.owner === s) return; if (this.near(foe, p.x, p.z, 16).length > 1 || (sg * p.z < 0 && L.plots < 3)) return; const c = [...free].filter(u => !GUN[u.type] && u.type !== 'tank'); if (c.length < 3) return; const u = c.sort((a, q) => (hyp(a.x - p.x, a.z - p.z) / (T[a.type].speed)) - (hyp(q.x - p.x, q.z - p.z) / (T[q.type].speed)))[0]; free.delete(u); move(u, p.x, p.z); });
    /* raiders go for guns left alone */
    if (L.focus) for (const u of [...free]) if (HORSE[u.type] || u.type === 'acar') { const t = foe.filter(q => BACK[q.type] && !this.near(foe, q.x, q.z, 9).some(w => w !== q && !BACK[w.type])); if (t.length) { free.delete(u); hit(u, t.reduce((a, c) => hyp(u.x - c.x, u.z - c.z) < hyp(u.x - a.x, u.z - a.z) ? c : a)); } }
    const main = [...free]; if (!main.length) return; const atR = this.near(foe, 0, 0, 24), mv = this.strength(main), fv = this.strength(atR), all = this.strength(foe) + 60, up = this.near(main, 0, 0, 28), uv = this.strength(up);
    /* stance */
    const ratio = (G.push || L.push) * (rg.owner === s ? (lead > 20 ? 1.8 : 1) : 1.35) * bold; let st = this.stance;
    if (st === 'push') { if (mv < this.pushV * .4 || mv < all * .55 * bold) { st = 'hold'; this.hornT = 0; this.rest = b.t + 35; } }
    else if (b.t > (G.first || 90) && b.t > (this.rest || 0) && mv > all * ratio && mv > 150) { if (!this.hornT) { this.hornT = b.t + L.horn; b.ev.push({ k: 'horn', side: s }); if (b.onHorn) b.onHorn(s); if (s === 'E') b.ev.push({ k: 'alert', msg: 'Their horn sounds. They are coming for your base.', bad: 1 }); } if (b.t >= this.hornT) { st = 'push'; this.pushV = mv; this.hornT = 0; } }
    else { if (this.hornT && mv < all * ratio * .8) this.hornT = 0; }
    if (st !== 'push') { if (rg.owner === this.foe || fv > 0) { const cont = (G.contest || 1) * L.contest * bold; st = st === 'assault' ? (mv < fv * cont * .5 ? 'gather' : 'assault') : mv >= fv * cont && (fv === 0 || this.strength(this.near(main, 0, sg * 18, 26)) >= mv * .6) ? 'assault' : rg.owner === s && uv >= fv * .7 ? 'hold' : 'gather'; } else st = 'hold'; }
    this.stance = st;
    const role = u => BACK[u.type] ? 2 : HORSE[u.type] || u.type === 'acar' ? 1 : 0, front = main.filter(u => role(u) === 0).sort((a, c) => sg * (a.x - c.x)), wing = main.filter(u => role(u) === 1).sort((a, c) => sg * (a.x - c.x)), back = main.filter(u => role(u) === 2).sort((a, c) => sg * (a.x - c.x));
    const form = (z, w) => { const per = 7; front.forEach((u, i) => { const r = Math.floor(i / per), m = Math.min(per, front.length - r * per); move(u, sg * ((i % per) - (m - 1) / 2) * w, z + sg * r * 5); }); wing.forEach((u, i) => move(u, sg * (i % 2 ? 1 : -1) * (24 + (i >> 1) * 5.5), z + sg * 5)); back.forEach((u, i) => move(u, sg * (i - (back.length - 1) / 2) * 5.8, z + sg * (GUN[u.type] ? (T[u.type].range > 30 ? 20 : 11) : 8))); };
    const strike = (u, list) => { let t = null, q = 1e9; const rgx = T[u.type].range || 0; for (const c of list) { const d = hyp(u.x - c.x, u.z - c.z), k = d + (L.focus ? c.hp / c.max * 6 : 0) + (c.bld ? 8 : 0) + (u.type === 'cav' && (c.type === 'tank' || c.type === 'acar' || c.bld) ? 60 : 0); if (k < q) { q = k; t = c; } } return t && hyp(u.x - t.x, u.z - t.z) < Math.max(rgx + 10, 20) ? t : null; };
    if (st === 'hold') form(sg * 1, 5.8);
    else if (st === 'gather') form(sg * 25, 5.8);
    else if (st === 'assault') { for (const u of front.concat(wing)) { const t = strike(u, foe); if (t && hyp(t.x, t.z) < 34) hit(u, t); else move(u, clamp(u.x * .6, -16, 16), 0); } back.forEach((u, i) => move(u, sg * (i - (back.length - 1) / 2) * 5.8, sg * (T[u.type].range > 30 ? 24 : 13))); }
    else { const blds = b.units.filter(u => u.alive && u.bld && u.side === this.foe), lz = front.length ? front.reduce((a, u) => a + sg * u.z, 0) / front.length : 0; for (const u of front.concat(wing)) { const t = strike(u, foe.concat(blds)); if (t) hit(u, t); else if (sg * u.z > lz - 12) move(u, clamp(u.x * .5, -18, 18), -sg * (FIELD.hqz - 4)); } back.forEach((u, i) => move(u, sg * (i - (back.length - 1) / 2) * 5.8, sg * Math.max(lz + (T[u.type].range > 30 ? 24 : 13), -FIELD.hqz + 20))); }
  }
}
return { BaseBattle, General, makeLevel, install, RULES, ISB, BT, sum };
}
if (typeof module !== 'undefined' && module.exports) module.exports = create; else root.HG_BASE = create;
})(typeof window !== 'undefined' ? window : globalThis);
