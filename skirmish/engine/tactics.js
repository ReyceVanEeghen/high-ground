/* High Ground tactics math: reference implementation.
 *
 * Two layers:
 *   1. Pure formula functions (elevation, flank, cover, suppression, morale, formations, counters)
 *      and resolveFire(), which composes them. These are the contract to port into Battle.fire(),
 *      Battle.hurt() and Battle.moveTo() in the game simulation.
 *   2. simulate(): a small deterministic battle loop used only by the tests, so each system can be
 *      switched on and off and the change in outcome measured.
 *
 * No randomness, no dependencies. Angles follow the game: a facing f points along (sin f, cos f),
 * the player faces -z (f = PI), the enemy faces +z (f = 0). Distances are world units.
 *
 * ONE SECOND OF DIRECT FIRE
 *   damage = dps x strength x K_counter x K_elev x K_flank x K_cover x K_form x K_supp x K_morale x K_pin
 *     strength  men standing / full strength (vehicles and bunkers: 1 until destroyed)
 *     K_counter weapon class against target class                          COUNTER table
 *     K_elev    1 + 0.30 * tanh(dh / 4)            dh = shooter height - target height
 *     K_flank   front 1.00 | side 1.35 | rear 1.75 (vehicles 0.75 | 1.30 | 1.90)
 *     K_cover   open 1 | woods .75 | dug in .55 | trench .40 | bunker .25, only inside the cover's arc
 *     K_form    shooter's fire front x target's exposure                    FORM table
 *     K_supp    1 - 0.6 * clamp((S - 20) / 60, 0, 1)   S = shooter's suppression, 0..100
 *     K_morale  0.75 when shaken (morale below 60), else 1
 *     K_pin     0.8 for small arms into a pinned squad, 1.5 for close assault into one
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.HG_TACTICS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const DEG = Math.PI / 180;

  const DEFAULTS = {
    // Each system can be switched off. Off means its multiplier is exactly 1 (or its state never changes).
    on: { elevation: true, flank: true, cover: true, suppression: true, morale: true, formations: true, counters: true },
    fallbackSpeed: 0.6, fallbackFire: false, // Task 18 tested fire on the move and 0.8 speed: neither saved men, and the AI's retreat got worse in matches; left as it was                    // a fighting withdrawal: front to the enemy, 60% speed, no fire
    elev: {
      dmg: 0.30, h0: 4, closeR: 0,         // Task 18 option, off: fading the ranged height bonus inside closeR (none at 3) did not fix the crest fight; 12+ changes the proofs                    // K_elev = 1 + dmg * tanh(dh / h0)
      rangePerM: 0.5, rangeMin: -2, rangeMax: 5, // range bonus = clamp(dh * rangePerM, min, max)
      slopeK: 1.2, slopeMin: 0.55, slopeMax: 1.15, // speed x clamp(1 - slopeK * slope, min, max)
      steadyAt: 2, steady: 0.85,           // morale loss x0.85 when hit from 2+ units below
    },
    flank: {
      sideDeg: 60, rearDeg: 120,           // angle off the target's facing where side and rear arcs begin
      soft: [1.0, 1.35, 1.75],             // front, side, rear: infantry, guns, cavalry
      hard: [0.75, 1.30, 1.90],            // front, side, rear: vehicles
      morale: [1.0, 1.5, 2.0],             // while a squad takes fire from this arc, all its morale loss is multiplied
    },
    cover: {
      //        direct  splash  arc(half-angle from the cover's facing)  morale  suppression
      open:   { direct: 1.00, splash: 1.00, arc: 180, morale: 1.00, supp: 1.00 },
      woods:  { direct: 0.75, splash: 0.85, arc: 180, morale: 0.80, supp: 0.80 },
      dug:    { direct: 0.55, splash: 0.75, arc: 90,  morale: 0.65, supp: 0.60 },
      trench: { direct: 0.40, splash: 0.60, arc: 75,  morale: 0.50, supp: 0.45 },
      bunker: { direct: 0.25, splash: 0.50, arc: 180, morale: 0.40, supp: 0.25 },
    },
    supp: {
      decay: 6,                            // points lost per second, always
      start: 20, full: 80,                 // effects ramp between these
      fireLoss: 0.6, speedLoss: 0.5,       // fire x(1 - 0.6 r), speed x(1 - 0.5 r), r = clamp((S-20)/60, 0, 1)
      pin: 80,                             // at or above: pinned, cannot advance
      pinnedTaken: 0.8, assaultVsPinned: 1.5,
      pinDrain: 3,                         // morale lost per second while pinned outside cover
      spill: 0.5, spillRadius: 4,          // direct fire also suppresses other squads this close to the target, at half strength
      classMult: { INF: 1, GUN: 1, CAV: 1.2, LIGHT: 0.3, ARMOR: 0.1, FORT: 0.25 },
    },
    morale: {
      loss: 1.2,                           // morale lost = loss * 100 * (damage / full hp) * context
      shaken: 60, rout: 25, rally: 50,
      shakenFire: 0.75, shakenSpeed: 0.9, routSpeed: 1.25,
      recover: 5, recoverDelay: 3, recoverMaxSupp: 40, rallyClear: 25,
      friendDied: 10, friendRouted: 6, contagionRadius: 14,
      charged: 12,
      oddsRadius: 20, oddsRatio: 2, outnumbered: 1.25,
      supportRadius: 12, supportCount: 2, supported: 0.8,
      suppressed: 1.25, suppressedAt: 40,
      shatter: 0.2,                        // a routing squad below this strength leaves the field
    },
    form: {
      //         fire   speed  splash  flank arcs apply  frontal fire taken  charge dealt  charge taken  morale loss
      line:   { fire: 1.00, speed: 1.00, splash: 1.00, flank: 1, front: 1.00, chargeOut: 1.00, chargeIn: 1.0, morale: 1.0 },
      column: { fire: 0.40, speed: 1.40, splash: 1.30, flank: 1, front: 1.15, chargeOut: 1.25, chargeIn: 1.2, morale: 1.0 },
      wedge:  { fire: 0.80, speed: 1.00, splash: 1.00, flank: 1, front: 1.00, chargeOut: 1.30, chargeIn: 1.0, morale: 1.0 },
      square: { fire: 0.60, speed: 0.35, splash: 1.50, flank: 0, front: 1.00, chargeOut: 0.50, chargeIn: 0.3, morale: 0.7 },
      reform: { seconds: 2.5, fire: 0.3, taken: 1.25 },
      // (digging in is in `dig` below)
      squareRiposte: 26,                   // damage a square deals back to each charge that hits it
    },
    // Weapon class (rows) against target class (columns).
    counter: {
      //          INF   GUN   CAV   LIGHT ARMOR FORT
      SMALL:   { INF: 1.0, GUN: 1.0, CAV: 1.2, LIGHT: 0.35, ARMOR: 0.05, FORT: 0.15 },
      MG:      { INF: 1.3, GUN: 1.2, CAV: 1.8, LIGHT: 0.50, ARMOR: 0.05, FORT: 0.20 },
      HE:      { INF: 1.0, GUN: 1.4, CAV: 1.0, LIGHT: 0.90, ARMOR: 0.40, FORT: 1.30 },
      AT:      { INF: 0.3, GUN: 0.6, CAV: 0.3, LIGHT: 1.80, ARMOR: 2.00, FORT: 1.20 },
      TANK:    { INF: 1.0, GUN: 1.2, CAV: 1.0, LIGHT: 1.30, ARMOR: 1.00, FORT: 1.30 },
      ASSAULT: { INF: 1.3, GUN: 1.6, CAV: 0.9, LIGHT: 0.60, ARMOR: 0.50, FORT: 1.50 },
      MELEE:   { INF: 1.1, GUN: 2.2, CAV: 1.0, LIGHT: 0.30, ARMOR: 0.10, FORT: 0.15 },
    },
    dig: { seconds: 8, fire: 0.5, leave: 1.5 },
    // Supply (used when a scenario gives supply sources). A squad outside every source of its side runs low after `grace` seconds:
    // it fires at `fireOut` and its morale no longer recovers. In supply and within `reinforceR` of a source that allows it, out of action
    // for `quiet` seconds, it gets a man back every `perMan` seconds, if the side can pay (scn.supply.pay(side, unit) returns true).
    supply: { grace: 4, fireOut: 0.35, reinforceR: 14, quiet: 8, perMan: 2.5, capture: { r: 8, seconds: 10, radius: 22 } },
    // Line of sight (used when a scenario sets sight: true). Ground above the line from eye to body blocks it.
    // An enemy must stay in view this long before it can be shot at; firing gives a squad away at once.
    sight: { base: 34, perHeight: 1.5, eye: 1.8, body: 1.2, step: 1.5, every: 0.5, spot: { moving: 0.5, open: 1.5, cover: 3 }, revealFire: 2, observer: 20, conceal: 12 }, // a squad standing still in cover is seen only within `conceal` until it fires // guns fire at what they see, or what a friendly within `observer` of the target sees // seconds to dig a foxhole line, fire while digging, distance that abandons it
    // Starter roster. Costs and base stats follow the current game's table so balance carries over.
    units: {
      rifle:   { cost: 20, cls: 'INF',   wpn: 'SMALL',   men: 12, hp: 156, dps: 9,  range: 12,   speed: 4.5, supp: 6 },
      assault: { cost: 30, cls: 'INF',   wpn: 'ASSAULT', men: 6,  hp: 210, dps: 21, range: 8.5,  speed: 5.2, supp: 8 },
      mg:      { cost: 40, cls: 'INF',   wpn: 'MG',      men: 3,  hp: 150, dps: 24, range: 15,   speed: 0,   supp: 45, nest: 'dug' },
      at:      { cost: 30, cls: 'GUN',   wpn: 'AT',      men: 3,  hp: 110, dps: 23, range: 14,   speed: 2,   supp: 2, nest: 'dug' },
      mortar:  { cost: 35, cls: 'GUN',   wpn: 'HE',      men: 3,  hp: 120, range: 21, minRange: 3, speed: 4.2, shell: { dmg: 34, r: 3.2, reload: 1.8, supp: 30 } },
      arty:    { cost: 55, cls: 'GUN',   wpn: 'HE',      men: 4,  hp: 117, range: 44, minRange: 10, speed: 2, shell: { dmg: 88, r: 4.4, reload: 5.2, supp: 60 } },
      cav:     { cost: 40, cls: 'CAV',   wpn: 'MELEE',   men: 6,  hp: 195, range: 0,  speed: 10, melee: { impact: 50, every: 1.5 } },
      acar:    { cost: 55, cls: 'LIGHT', wpn: 'MG',      men: 1,  hp: 265, dps: 18, range: 12.5, speed: 8.5, supp: 14, vehicle: 1 },
      tank:    { cost: 85, cls: 'ARMOR', wpn: 'TANK',    men: 1,  hp: 500, dps: 18, range: 13,   speed: 4.4, supp: 12, vehicle: 1 },
      bunker:  { cost: 65, cls: 'FORT',  wpn: 'MG',      men: 1,  hp: 950, dps: 16, range: 14,   speed: 0,   supp: 14, vehicle: 1 },
      hq:      { cost: 300, cls: 'FORT', wpn: 'MG',      men: 1,  hp: 1800, dps: 14, range: 13,  speed: 0,   supp: 10, vehicle: 1 },
    },
  };

  function merge(a, b) {
    if (!b) return a;
    const o = Array.isArray(a) ? a.slice() : Object.assign({}, a);
    for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k];
    return o;
  }
  /** makeConfig({ on: { morale: false } }) returns the defaults with those values replaced. */
  const makeConfig = over => merge(JSON.parse(JSON.stringify(DEFAULTS)), over);
  const CFG = makeConfig();

  // ---------- 1. Elevation ----------
  /** Damage multiplier for direct fire. dh = shooter height - target height. */
  function elevationDamage(dh, c = CFG) { return c.on.elevation ? 1 + c.elev.dmg * Math.tanh(dh / c.elev.h0) : 1; }
  /** Range added (or removed) by height. */
  function elevationRange(dh, c = CFG) { return c.on.elevation ? clamp(dh * c.elev.rangePerM, c.elev.rangeMin, c.elev.rangeMax) : 0; }
  /** Speed multiplier on a slope. slope = rise / run along the heading, positive uphill. */
  function slopeSpeed(slope, c = CFG) { return c.on.elevation ? clamp(1 - c.elev.slopeK * slope, c.elev.slopeMin, c.elev.slopeMax) : 1; }

  // ---------- 2. Flank ----------
  /** Angle in degrees between where the target faces and where the attacker stands. 0 = dead ahead. */
  function angleOff(face, tx, tz, ax, az) {
    const dx = ax - tx, dz = az - tz, d = Math.hypot(dx, dz) || 1;
    return Math.acos(clamp((Math.sin(face) * dx + Math.cos(face) * dz) / d, -1, 1)) / DEG;
  }
  /** 0 front, 1 side, 2 rear. */
  function flankArc(deg, c = CFG) { return deg <= c.flank.sideDeg ? 0 : deg <= c.flank.rearDeg ? 1 : 2; }
  function flankDamage(arc, cls, form, c = CFG) {
    if (!c.on.flank) return 1;
    if (c.on.formations && form && c.form[form] && !c.form[form].flank) return 1; // a square has no flank
    return (cls === 'ARMOR' || cls === 'LIGHT' ? c.flank.hard : c.flank.soft)[arc];
  }
  function flankMorale(arc, form, c = CFG) {
    if (!c.on.flank) return 1;
    if (c.on.formations && form && c.form[form] && !c.form[form].flank) return 1;
    return c.flank.morale[arc];
  }

  // ---------- 3. Cover ----------
  /** True when the attacker stands inside the arc the cover protects. coverFace is the way the parapet faces. */
  function coverApplies(kind, coverFace, tx, tz, ax, az, c = CFG) {
    const k = c.cover[kind]; if (!k || kind === 'open') return false;
    return k.arc >= 180 || angleOff(coverFace, tx, tz, ax, az) <= k.arc;
  }
  /** Multiplier on damage taken. mode: 'direct', 'splash' or 'close' (assault, flame and melee ignore cover). */
  function coverDamage(kind, applies, mode, c = CFG) {
    if (!c.on.cover || !applies || mode === 'close') return 1;
    return mode === 'splash' ? c.cover[kind].splash : c.cover[kind].direct;
  }

  // ---------- 4. Suppression ----------
  const suppRamp = (S, c) => clamp((S - c.supp.start) / (c.supp.full - c.supp.start), 0, 1);
  function suppFire(S, c = CFG) { return c.on.suppression ? 1 - c.supp.fireLoss * suppRamp(S, c) : 1; }
  function suppSpeed(S, c = CFG) { return c.on.suppression ? 1 - c.supp.speedLoss * suppRamp(S, c) : 1; }
  function isPinned(S, c = CFG) { return c.on.suppression && S >= c.supp.pin; }

  // ---------- 5. Morale ----------
  /** 'steady', 'shaken' or 'routing' for a morale value; routing is sticky until the squad rallies. */
  function moraleState(M, wasRouting, c = CFG) {
    if (!c.on.morale) return 'steady';
    if (wasRouting) return M >= c.morale.rally ? 'steady' : 'routing';
    return M < c.morale.rout ? 'routing' : M < c.morale.shaken ? 'shaken' : 'steady';
  }
  /** Morale lost for a hit. frac = damage / full hp. ctx carries the multipliers that apply. */
  function moraleLoss(frac, ctx, c = CFG) {
    if (!c.on.morale) return 0;
    return c.morale.loss * 100 * frac * (ctx.flank || 1) * (ctx.cover || 1) * (ctx.form || 1) * (ctx.suppressed ? c.morale.suppressed : 1) *
      (ctx.outnumbered ? c.morale.outnumbered : 1) * (ctx.supported ? c.morale.supported : 1) * (ctx.above ? c.elev.steady : 1);
  }

  // ---------- 6. Formations, 7. Counters ----------
  const formOf = (u, c) => (c.on.formations ? c.form[u.form] || c.form.line : c.form.line);
  function counter(wpn, cls, c = CFG) { return c.on.counters ? (c.counter[wpn] && c.counter[wpn][cls]) || 1 : 1; }

  // ---------- Composition ----------
  const strengthOf = (u, tp) => (tp.vehicle ? 1 : clamp(u.hp / tp.hp, 0, 1));
  const coverOf = (u, tp) => (u.cover && u.cover !== 'open' ? u.cover : !u.moving && tp.nest ? tp.nest : 'open');

  /**
   * One second of direct fire from a onto t. Returns the damage, suppression and morale loss it causes
   * and every multiplier that went into it, so the game can show the player why a fight went the way it did.
   */
  function resolveFire(a, t, world, c = CFG) {
    const ta = c.units[a.type], tt = c.units[t.type];
    const dh0 = world.h(a.x, a.z) - world.h(t.x, t.z), dd = Math.hypot(a.x - t.x, a.z - t.z), dh = c.elev.closeR ? dh0 * clamp((dd - 3) / (c.elev.closeR - 3), 0, 1) : dh0;
    const deg = angleOff(t.face, t.x, t.z, a.x, a.z), arc = flankArc(deg, c);
    const kind = coverOf(t, tt), close = ta.wpn === 'ASSAULT' || ta.wpn === 'MELEE';
    const inCover = coverApplies(kind, t.coverFace === undefined ? t.face : t.coverFace, t.x, t.z, a.x, a.z, c);
    const fa = formOf(a, c), ft = formOf(t, c), pinned = isPinned(t.S, c) && tt.cls === 'INF';
    const p = {
      strength: strengthOf(a, ta),
      counter: counter(ta.wpn, tt.cls, c),
      elevation: elevationDamage(dh, c),
      flank: flankDamage(arc, tt.cls, t.form, c),
      cover: coverDamage(kind, inCover, close ? 'close' : 'direct', c),
      form: fa.fire * (arc === 0 ? ft.front : 1) * (c.on.formations && a.reform > 0 ? c.form.reform.fire : 1) * (c.on.formations && t.reform > 0 ? c.form.reform.taken : 1),
      suppression: suppFire(a.S, c),
      morale: c.on.morale && a.state === 'shaken' ? c.morale.shakenFire : 1,
      pin: pinned ? (close ? c.supp.assaultVsPinned : ta.wpn === 'SMALL' || ta.wpn === 'MG' ? c.supp.pinnedTaken : 1) : 1,
      moving: (a.moving ? (ta.vehicle ? 0.7 : 0.3) : a.digging > 0 ? c.dig.fire : 1) * (a.outFor > c.supply.grace ? c.supply.fireOut : 1),
    };
    const damage = (ta.dps || 0) * p.strength * p.counter * p.elevation * p.flank * p.cover * p.form * p.suppression * p.morale * p.pin * p.moving;
    const supp = c.on.suppression ? (ta.supp || 0) * p.strength * p.suppression * p.moving * (c.on.cover && inCover ? c.cover[kind].supp : 1) * (c.supp.classMult[tt.cls] || 1) : 0;
    return { damage, supp, arc, deg, dh, inCover, kind, parts: p };
  }

  // ---------- Line of sight ----------
  /** Can an eye at (ax, az) see a body at (bx, bz) over the ground h? Samples the line every c.sight.step units. */
  function lineOfSight(h, ax, az, bx, bz, c = CFG) {
    const ha = h(ax, az) + c.sight.eye, hb = h(bx, bz) + c.sight.body, d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(d / c.sight.step));
    for (let i = 1; i < n; i++) { const f = i / n; if (h(ax + (bx - ax) * f, az + (bz - az) * f) > ha + (hb - ha) * f) return false; }
    return true;
  }

  // ---------- Orders: one system for the player and the AI ----------
  /**
   * Give one squad an order. cmd = { do, to?: [x, z], path?: [[x, z], ...], queue?: true, then?: 'hold' | 'advance', leash?, form?, target? }
   *   move        march to the point and keep marching under fire, shooting on the move at a penalty
   *   attackMove  march to the point, halt to fight anything in range, then march on
   *   hold        stay here and fight what comes into range; leash: r lets it step out up to r to meet an attack
   *   fallBack    withdraw to the point facing the enemy, at 60% speed, without firing
   *   charge      close with the enemy: the given target, or the nearest
   *   attack      fire at this target only, closing until it is in range (target: id)
   *   target      prefer this target while it is in range (the soft version the AI uses)
   *   formation   change formation (form: line | column | wedge | square); reforming costs a moment
   *   digIn       dig a foxhole line where the squad stands, facing where it faces (8 s, half fire while digging)
   *   stop        drop every order and hold where it stands
   * queue: true adds the waypoints to the end of the current route instead of replacing it.
   */
  const ORDERS = ['move', 'attackMove', 'hold', 'fallBack', 'charge', 'attack', 'target', 'formation', 'digIn', 'stop'];
  function applyOrder(u, cmd, c = CFG) {
    const tp = c.units[u.type], pts = cmd.path ? cmd.path.map(p => p.slice()) : cmd.to ? [cmd.to.slice()] : null;
    const route = () => { if (!pts) return; if (cmd.queue && u.path.length) u.path.push(...pts); else u.path = pts; };
    const clear = () => { u.forced = false; u.focus = 0; u.digging = 0; };
    switch (cmd.do) {
      case 'move': case 'attackMove': case 'fallBack':
        route(); clear(); u.order = cmd.then || 'hold'; u.fallback = cmd.do === 'fallBack'; u.forced = cmd.do === 'move';
        u.leash = cmd.leash === undefined || cmd.leash === null ? null : typeof cmd.leash === 'number' ? { x: pts ? pts[pts.length - 1][0] : u.x, z: pts ? pts[pts.length - 1][1] : u.z, r: cmd.leash } : cmd.leash;
        u.tgt = 0; break;
      case 'hold': u.path = []; clear(); u.order = 'hold'; u.fallback = false; u.leash = cmd.leash ? { x: u.x, z: u.z, r: cmd.leash } : null; u.tgt = 0; break;
      case 'stop': u.path = []; clear(); u.order = 'hold'; u.fallback = false; u.leash = null; u.tgt = 0; break;
      case 'charge': u.path = []; clear(); u.order = 'advance'; u.fallback = false; u.leash = null; u.focus = cmd.target || 0; u.tgt = cmd.target || 0; break;
      case 'attack': u.path = []; clear(); u.order = 'hold'; u.fallback = false; u.leash = null; u.focus = cmd.target || 0; u.tgt = cmd.target || 0; break;
      case 'target': u.tgt = cmd.target || 0; break;
      case 'formation': if (!tp.vehicle && c.form[cmd.form] && cmd.form !== u.form) { u.form = cmd.form; u.reform = c.form.reform.seconds; } break;
      case 'digIn': if (!tp.vehicle && tp.speed && u.cover === 'open') { u.path = []; clear(); u.order = 'hold'; u.fallback = false; u.leash = null; u.digging = c.dig.seconds; } break;
      default: throw new Error('Unknown order ' + cmd.do);
    }
    return u;
  }

  // ---------- The battle: stepped one tick at a time ----------
  /**
   * scn = { units: [{ side:'P'|'E', type, x, z, face?, form?, cover?, coverFace?, order?:'hold'|'advance'|'charge', path?:[[x,z],...] }],
   *         height?: (x, z) => number, tMax?: seconds, dt?: seconds, onStep?: (t, units, api) => void,
   *         endless?: true (ignore the built-in end rules), done?: (t, units) => boolean, grid?: false (all-pairs loops, for comparison),
   *         fx?: true (record shots, shells and melee hits each step, for drawing them) }
   * createBattle returns { step(): true when the battle is over, order(ids, cmd), result(), units, byId, t, dt, fx, log }.
   * simulate runs it to the end and returns { winner:'P'|'E'|'draw', t, P:{...}, E:{...}, units, log }.
   */
  function createBattle(scn, c = CFG) {
    const dt = scn.dt || 0.1, world = { h: scn.height || (() => 0) };
    const mk = (s, i) => {
      const tp = c.units[s.type]; if (!tp) throw new Error('Unknown unit type ' + s.type);
      return { id: i + 1, side: s.side, type: s.type, x: s.x, z: s.z, face: s.face === undefined ? (s.side === 'P' ? Math.PI : 0) : s.face * DEG,
        form: s.form || tp.form || 'line', cover: s.cover || 'open', coverFace: s.coverFace === undefined ? undefined : s.coverFace * DEG,
        order: s.order || 'hold', path: (s.path || []).map(p => p.slice()), hp: tp.hp, S: 0, M: 100, state: 'steady', alive: true, gone: false,
        tgt: 0, cd: 0, run: 0, moving: false, lastHit: -99, reform: 0, firstRout: null, contact: {}, dealt: 0, pinnedTime: 0,
        mv: null, fallback: false, leash: null, forced: false, focus: 0, digging: 0, dugAt: null, lastShot: -99, supplied: true, outFor: 0, regen: 0 }; // every field declared up front: one object shape, a faster loop
    };
    const U = scn.units.map(mk), by = new Map(U.map(u => [u.id, u])), log = [];
    // A caller that runs a longer game on top of this loop (economy, AI) adds units through api.add().
    const api = { add: s => { const u = mk(s, U.length); U.push(u); by.set(u.id, u); return u; }, log, world };
    // Neighbour queries go through a uniform grid, so a step costs in proportion to the number of squads, not its square.
    // Every query returns units in id order, which is the order the all-pairs loops used: results are identical with the grid on or off.
    const useGrid = scn.grid !== false, CELL = 12, cellKey = (cx, cz) => (cx + 2048) * 4096 + (cz + 2048);
    let cells = new Map(), live = [], foeAlive = { P: false, E: false };
    function rebuild() {
      live = U.filter(u => u.alive && !u.gone); foeAlive = { P: live.some(u => u.side === 'E'), E: live.some(u => u.side === 'P') };
      if (!useGrid) return; cells = new Map();
      for (const u of live) { const k = cellKey(Math.floor(u.x / CELL), Math.floor(u.z / CELL)); const a = cells.get(k); if (a) a.push(u); else cells.set(k, [u]); }
    }
    function around(x, z, r) {
      if (!useGrid) return live;
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL), out = [];
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const a = cells.get(cellKey(cx, cz)); if (a) for (let i = 0; i < a.length; i++) out.push(a[i]); }
      if (x0 !== x1 || z0 !== z1) out.sort((p, q) => p.id - q.id);
      return out;
    }
    /** Same squads as around(), unsorted: for yes/no questions where the order cannot matter (sight). */
    function aroundAny(x, z, r) {
      if (!useGrid) return live;
      const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL), out = [];
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const a = cells.get(cellKey(cx, cz)); if (a) for (let i = 0; i < a.length; i++) out.push(a[i]); }
      return out;
    }
    const foesAround = (x, z, r, side) => around(x, z, r).filter(e => e.alive && !e.gone && e.side !== side);
    function nearestFoe(u) { // nearest enemy, lowest id on a tie
      let e = null, d = 1e9;
      const look = list => { for (const q of list) { if (q.side === u.side || !q.alive || q.gone) continue; const dq = Math.hypot(u.x - q.x, u.z - q.z); if (dq < d || (dq === d && e && q.id < e.id)) { d = dq; e = q; } } };
      if (!useGrid) { look(live); return { e, d }; }
      const cx = Math.floor(u.x / CELL), cz = Math.floor(u.z / CELL);
      for (let k = 0; k <= 8; k++) { // ring by ring; anything not yet looked at is at least k cells away
        for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const a = cells.get(cellKey(cx + i, cz + j)); if (a) look(a); }
        if (e && d < k * CELL) return { e, d };
      }
      e = null; d = 1e9; look(live); return { e, d };
    }
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const effective = u => u.alive && !u.gone && u.state !== 'routing';
    let t = 0, quiet = 0, lastDamage = 0, ended = false, nextSight = 0;
    // supply: sources (fixed, or tied to a unit that must stay alive) and capture points that become sources for whoever holds them
    const SUP = scn.supply || null, points = SUP ? (SUP.points || []).map(p => ({ x: p.x, z: p.z, owner: p.owner || null, hold: 0, by: null })) : [];
    function supplyStep() {
      const cc = c.supply.capture;
      for (const p of points) { let a = 0, b = 0; for (const u of around(p.x, p.z, cc.r)) if (u.alive && !u.gone && u.state !== 'routing' && !c.units[u.type].vehicle && Math.hypot(u.x - p.x, u.z - p.z) <= cc.r) u.side === 'P' ? a++ : b++;
        const who = a && !b ? 'P' : b && !a ? 'E' : null; if (who && who !== p.owner) { p.hold = p.by === who ? p.hold + dt : dt; p.by = who; if (p.hold >= cc.seconds) { p.owner = who; p.hold = 0; log.push({ t: +t.toFixed(1), k: 'captured', side: who, x: p.x, z: p.z }); } } else if (!who) p.hold = Math.max(0, p.hold - dt); }
      const src = side => [...SUP.sources.filter(q => q.side === side && (!q.unit || (by.get(q.unit) && by.get(q.unit).alive))), ...points.filter(p => p.owner === side).map(p => ({ x: p.x, z: p.z, r: cc.radius }))];
      const S2 = { P: src('P'), E: src('E') };
      for (const u of U) { if (!u.alive || u.gone) continue; const own = S2[u.side];
        u.supplied = own.some(q => Math.hypot(u.x - q.x, u.z - q.z) <= q.r); u.outFor = u.supplied ? 0 : u.outFor + dt;
        const tp = c.units[u.type];
        if (u.supplied && !tp.vehicle && u.hp < tp.hp && t - u.lastHit >= c.supply.quiet && u.state !== 'routing' && SUP.pay &&
          own.some(q => q.reinforce !== false && Math.hypot(u.x - q.x, u.z - q.z) <= c.supply.reinforceR)) {
          if ((u.regen += dt) >= c.supply.perMan) { u.regen = 0; if (SUP.pay(u.side, u)) { u.hp = Math.min(tp.hp, u.hp + tp.hp / tp.men); log.push({ t: +t.toFixed(1), k: 'reinforced', id: u.id, side: u.side }); } } } else u.regen = 0; }
    }
    // sight: for each side, the enemies it can see now and since when. Off unless the scenario asks for it.
    const sightOn = !!scn.sight, seen = { P: new Map(), E: new Map() }, nearObs = { P: new Set(), E: new Set() }, gunLos = new Map();
    // sight lines sample a 1-unit height grid, filled in as it is needed: much cheaper than the exact terrain at every sample
    const hCache = new Map(), hGrid = (i, j) => { const k = (i + 4096) * 8192 + (j + 4096); let v = hCache.get(k); if (v === undefined) { v = world.h(i, j); hCache.set(k, v); } return v; };
    const hc = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j; return (hGrid(i, j) * (1 - u) + hGrid(i + 1, j) * u) * (1 - v) + (hGrid(i, j + 1) * (1 - u) + hGrid(i + 1, j + 1) * u) * v; };
    const spotDelay = e => e.moving ? c.sight.spot.moving : (e.cover !== 'open' || (!e.moving && c.units[e.type].nest)) ? c.sight.spot.cover : c.sight.spot.open;
    const fired = e => t - e.lastShot <= c.sight.revealFire, concealed = e => !e.moving && (e.cover !== 'open' || !!c.units[e.type].nest) && !fired(e);
    const canTarget = (side, e) => { if (!sightOn) return true; const s0 = seen[side].get(e.id); return s0 !== undefined && t - s0 >= (fired(e) ? c.sight.spot.moving : spotDelay(e)) - 1e-9; };
    function updateSight() {
      gunLos.clear();
      for (const side of ['P', 'E']) { const V = seen[side], N = nearObs[side]; N.clear();
        for (const e of live) { if (e.side === side) continue; let vis = false, close = false; const lim = concealed(e) ? c.sight.conceal : Infinity;
          for (const a of aroundAny(e.x, e.z, c.sight.base + 15)) { if (a.side !== side || !a.alive || a.gone) continue; const d = Math.hypot(a.x - e.x, a.z - e.z);
            if (d > lim || d > c.sight.base + c.sight.perHeight * hc(a.x, a.z) || (vis && (close || d > c.sight.observer))) continue;
            if (lineOfSight(hc, a.x, a.z, e.x, e.z, c)) { vis = true; if (d <= c.sight.observer && !c.units[a.type].shell) close = true; if (close) break; } }
          if (vis) { if (!V.has(e.id)) V.set(e.id, t); if (close) N.add(e.id); } else V.delete(e.id); }
        for (const id of [...V.keys()]) { const e = by.get(id); if (!e || !e.alive || e.gone) V.delete(id); } }
    }
    const fx = scn.fx ? { shots: [], shells: [], melee: [] } : null;

    // Movement is decided with everyone else still in place and carried out after all fire is resolved,
    // so the order units are listed in never changes a result.
    const go = (u, gx, gz, mult, onPath, keepFace) => { if (c.units[u.type].speed) { u.mv = { gx, gz, mult, onPath, keepFace }; u.moving = true; } };
    function applyMove(u) {
      const m = u.mv; u.mv = null; if (!m || !u.alive || u.gone) return;
      const tp = c.units[u.type], dx = m.gx - u.x, dz = m.gz - u.z, d = Math.hypot(dx, dz);
      if (d >= 0.05) {
        const nx = dx / d, nz = dz / d, slope = (world.h(u.x + nx * 0.8, u.z + nz * 0.8) - world.h(u.x, u.z)) / 0.8;
        const sp = tp.speed * m.mult * formOf(u, c).speed * slopeSpeed(slope, c) * suppSpeed(u.S, c) * (c.on.morale && u.state === 'shaken' ? c.morale.shakenSpeed : 1);
        const st = Math.min(d, sp * dt);
        u.x += nx * st; u.z += nz * st; u.face = m.keepFace === undefined ? Math.atan2(nx, nz) : m.keepFace; u.run += st;
        if (m.onPath && d - st < 0.3) u.path.shift();
      } else if (m.onPath) u.path.shift();
    }

    function step() {
      if (ended) return true;
      if (scn.fairOrder) U.reverse(); // Task 21 option: neither side is always processed first (off for the proof battles)
      t += dt; rebuild();
      if (fx) { fx.shots.length = 0; fx.shells.length = 0; fx.melee.length = 0; }
      if (sightOn && t >= nextSight - 1e-9) { nextSight = t + c.sight.every; updateSight(); }
      if (SUP) supplyStep();
      const dmg = new Map(), sup = new Map(), mor = new Map(), worst = new Map(), add = (m, id, v) => m.set(id, (m.get(id) || 0) + v);
      const hitFrom = (id, arc) => { if (arc > (worst.get(id) || 0)) worst.set(id, arc); };
      // local odds and support, from the state at the start of the step; worked out only for squads that are hit this step
      const ctxMemo = new Map(), ctxOf = { get: id => { let v = ctxMemo.get(id); if (v) return v; const u = by.get(id);
        let mine = 0, theirs = 0, friends = 0;
        for (const q of around(u.x, u.z, Math.max(c.morale.oddsRadius, c.morale.supportRadius))) {
          if (!q.alive || q.gone) continue; const d = dist(u, q), s = strengthOf(q, c.units[q.type]) * c.units[q.type].cost;
          if (d <= c.morale.oddsRadius) { if (q.side === u.side) { if (q.state !== 'routing') mine += s; } else if (q.state !== 'routing') theirs += s; }
          if (q !== u && q.side === u.side && q.state !== 'routing' && d <= c.morale.supportRadius) friends++;
        }
        v = { outnumbered: theirs >= c.morale.oddsRatio * mine, supported: friends >= c.morale.supportCount }; ctxMemo.set(id, v); return v; } };
      for (const u of U) {
        if (!u.alive || u.gone) continue;
        const tp = c.units[u.type]; u.moving = false; u.cd -= dt; u.reform = Math.max(0, u.reform - dt);
        if (!foeAlive[u.side]) continue;
        let near = null, nd = 1e9, looked = false, inReach = null;
        const need = () => { if (!looked) { const nf = nearestFoe(u); near = nf.e; nd = nf.d; looked = true; } }; // the nearest enemy is only searched for when a squad has to move or flee
        const observed = e => { if (!sightOn || !tp.shell || nearObs[u.side].has(e.id)) return true; const k = u.id * 100003 + e.id; let v = gunLos.get(k); if (v === undefined) { v = lineOfSight(hc, u.x, u.z, e.x, e.z, c); gunLos.set(k, v); } return v; };
        const E = () => inReach || (inReach = foesAround(u.x, u.z, (tp.range || 0) + c.elev.rangeMax + 0.01, u.side).filter(e => canTarget(u.side, e) && observed(e)));
        if (u.state === 'routing') { need(); go(u, u.x + (u.x - near.x) / (nd || 1) * 30, u.z + (u.side === 'P' ? 30 : -30), c.morale.routSpeed); continue; }
        const pinned = isPinned(u.S, c) && tp.cls !== 'ARMOR' && tp.cls !== 'FORT';
        if (pinned) u.pinnedTime += dt;
        // scripted path first
        // A squad ordered to fall back keeps its front to the enemy and moves at 60% speed; a routing squad runs with its back turned.
        // A squad marching to a point halts to fight any enemy that comes into range, then marches on (attack-move).
        let foc = u.focus ? by.get(u.focus) : null; if (foc && (!foc.alive || foc.gone)) { foc = null; u.focus = 0; }
        if (tp.melee || u.fallback) need();
        if (foc && tp.melee) { near = foc; nd = dist(u, foc); looked = true; } // a charge goes for its target, not the nearest enemy
        const onPath = u.path.length > 0 && !pinned && !(tp.melee && nd <= 3 && !u.forced), march = () => go(u, u.path[0][0], u.path[0][1], 1, true);
        let retreat = false; if (onPath && u.fallback) { go(u, u.path[0][0], u.path[0][1], c.fallbackSpeed, true, Math.atan2(near.x - u.x, near.z - u.z)); if (!c.fallbackFire || tp.shell || tp.melee) continue; retreat = true; }
        if (onPath && tp.melee) { march(); continue; }
        // melee: close to contact and hit on a timer
        if (tp.melee) {
          if (nd > 3) { if (u.order !== 'hold' && !pinned) go(u, near.x, near.z, 1.2); continue; }
          if (u.cd > 0) continue; u.cd = tp.melee.every;
          for (const e of foesAround(u.x, u.z, 3.4, u.side)) {
            if (dist(u, e) > 3.4) continue;
            const te = c.units[e.type], first = !u.contact[e.id]; u.contact[e.id] = 1;
            const dh = world.h(u.x, u.z) - world.h(e.x, e.z), arc = flankArc(angleOff(e.face, e.x, e.z, u.x, u.z), c), fe = formOf(e, c), fu = formOf(u, c);
            const kind = coverOf(e, te), inC = coverApplies(kind, e.coverFace === undefined ? e.face : e.coverFace, e.x, e.z, u.x, u.z, c);
            const runUp = first ? clamp(0.6 + u.run / 14, 0.6, 1.4) : 0.6;
            const d = tp.melee.impact * strengthOf(u, tp) * counter('MELEE', te.cls, c) * elevationDamage(dh, c) * flankDamage(arc, te.cls, e.form, c) *
              (c.on.cover && inC && (kind === 'trench' || kind === 'bunker') ? 0.75 : 1) * fu.chargeOut * fe.chargeIn * runUp * (c.on.morale && u.state === 'shaken' ? c.morale.shakenFire : 1);
            add(dmg, e.id, d / dt); u.dealt += d; u.lastShot = t; if (fx) fx.melee.push({ a: u.id, t: e.id });
            hitFrom(e.id, arc); add(mor, e.id, (moraleLoss(d / te.hp, Object.assign({ form: fe.morale }, ctxOf.get(e.id)), c) + (first && c.on.morale && fe.flank ? c.morale.charged : 0)) / dt);
            if (c.on.formations && e.form === 'square') add(dmg, u.id, c.form.squareRiposte / dt);
          }
          u.run = 0; continue;
        }
        // pick a target: keep the current one while it is alive and in range, otherwise the best shot available
        const inRange = e => { const d = dist(u, e), r = tp.range + elevationRange(world.h(u.x, u.z) - world.h(e.x, e.z), c); return d <= r && d >= (tp.minRange || 0); };
        let tg;
        if (foc) { // attack order: this target only; close in until it is in range
          if (!inRange(foc) || !canTarget(u.side, foc)) { if (onPath) march(); else if (!pinned && tp.speed) go(u, foc.x, foc.z, 1); continue; }
          tg = foc; u.tgt = foc.id;
        } else {
          tg = by.get(u.tgt); if (!tg || !tg.alive || tg.gone || !inRange(tg) || !canTarget(u.side, tg) || !observed(tg) || (tg.state === 'routing' && E().some(e => e.state !== 'routing' && inRange(e)))) tg = null;
          if (!tg) {
            let best = -1;
            for (const e of E()) { if (!inRange(e)) continue; const v = (tp.shell ? counter('HE', c.units[e.type].cls, c) * 10 : resolveFire(u, e, world, c).damage) * (e.state === 'routing' ? 0.25 : 1) + 1e-6 / (1 + dist(u, e)); if (v > best) { best = v; tg = e; } }
            u.tgt = tg ? tg.id : 0;
          }
        }
        if (!tg && retreat) continue;
        if (!tg) {
          if (!onPath) need();
          if (onPath) march();
          else if (u.leash && !pinned) { // defensive stance: step out to meet an enemy that comes near the post, never further than the leash, then go back
            const a = u.leash, d = dist(u, near);
            if (Math.hypot(near.x - a.x, near.z - a.z) <= a.r + tp.range) { const want = d - tp.range * 0.9; let gx = u.x + (near.x - u.x) / d * want, gz = u.z + (near.z - u.z) / d * want; const off = Math.hypot(gx - a.x, gz - a.z); if (off > a.r) { gx = a.x + (gx - a.x) / off * a.r; gz = a.z + (gz - a.z) / off * a.r; } go(u, gx, gz, 1); }
            else if (Math.hypot(u.x - a.x, u.z - a.z) > 1) go(u, a.x, a.z, 1);
          } else if (u.order !== 'hold' && !pinned) go(u, near.x, near.z, 1);
          continue;
        }
        if (retreat) u.face = u.face; // already moving back, front to the enemy
        else if (onPath && u.forced) march(); // a move order keeps marching and shoots on the move
        else if (onPath) u.face = Math.atan2(tg.x - u.x, tg.z - u.z);
        else if (u.order === 'advance' && !pinned && tp.speed && dist(u, tg) > tp.range * 0.9) go(u, tg.x, tg.z, 1);
        else u.face = Math.atan2(tg.x - u.x, tg.z - u.z);
        if (tp.shell) { // indirect fire: a shell every reload, on the target's position
          if (u.cd > 0 || u.moving) continue; u.cd = tp.shell.reload; u.lastShot = t; if (fx) fx.shells.push({ a: u.id, x: tg.x, z: tg.z, r: tp.shell.r });
          const k0 = strengthOf(u, tp) * suppFire(u.S, c) * (c.on.morale && u.state === 'shaken' ? c.morale.shakenFire : 1);
          for (const e of foesAround(tg.x, tg.z, tp.shell.r, u.side)) {
            const d = dist(e, tg); if (d >= tp.shell.r) continue;
            const te = c.units[e.type], kind = coverOf(e, te), fall = 1 - 0.5 * d / tp.shell.r, fe = formOf(e, c);
            const hit = tp.shell.dmg * k0 * fall * counter('HE', te.cls, c) * coverDamage(kind, kind !== 'open', 'splash', c) * fe.splash;
            add(dmg, e.id, hit / dt); u.dealt += hit;
            if (c.on.suppression) add(sup, e.id, tp.shell.supp * k0 * fall * (c.on.cover && kind !== 'open' ? c.cover[kind].supp : 1) * (c.supp.classMult[te.cls] || 1) / dt);
            add(mor, e.id, moraleLoss(hit / te.hp, Object.assign({ cover: c.on.cover && kind !== 'open' ? c.cover[kind].morale : 1, form: fe.morale, suppressed: e.S >= c.morale.suppressedAt }, ctxOf.get(e.id)), c) / dt);
          }
          continue;
        }
        const r = resolveFire(u, tg, world, c), tt = c.units[tg.type];
        add(dmg, tg.id, r.damage); add(sup, tg.id, r.supp); u.dealt += r.damage * dt; u.lastShot = t; if (fx) fx.shots.push({ a: u.id, t: tg.id });
        if (r.supp > 0) for (const e of foesAround(tg.x, tg.z, c.supp.spillRadius, u.side)) if (e !== tg && dist(e, tg) <= c.supp.spillRadius) { const ke = coverOf(e, c.units[e.type]); add(sup, e.id, r.supp * c.supp.spill * (c.on.cover && ke !== 'open' ? c.cover[ke].supp / (r.inCover ? c.cover[r.kind].supp : 1) : 1)); }
        hitFrom(tg.id, r.arc); add(mor, tg.id, moraleLoss(r.damage / tt.hp, Object.assign({ cover: c.on.cover && r.inCover ? c.cover[r.kind].morale : 1,
          form: formOf(tg, c).morale, suppressed: tg.S >= c.morale.suppressedAt, above: r.dh <= -c.elev.steadyAt && c.on.elevation }, ctxOf.get(tg.id)), c));
      }
      // apply everything at once, so two identical sides stay identical
      for (const u of U) applyMove(u);
      for (const u of U) { // digging in: progress while standing still; a squad that walks off its foxholes loses them
        if (u.dugAt && Math.hypot(u.x - u.dugAt.x, u.z - u.dugAt.z) > c.dig.leave) { u.cover = 'open'; u.dugAt = null; }
        if (u.digging > 0) { if (u.moving) u.digging = 0; else if ((u.digging -= dt) <= 1e-9) { u.digging = 0; u.cover = 'dug'; u.coverFace = u.face; u.dugAt = { x: u.x, z: u.z }; } }
      }
      rebuild();
      const died = [], routed = [];
      for (const u of U) {
        if (!u.alive || u.gone) continue; const tp = c.units[u.type];
        const d = (dmg.get(u.id) || 0) * dt; if (d > 0) { u.hp -= d; u.lastHit = t; }
        if (c.on.suppression) u.S = clamp(u.S + (sup.get(u.id) || 0) * dt - c.supp.decay * dt, 0, 100);
        if (c.on.morale && !tp.vehicle) {
          u.M -= (mor.get(u.id) || 0) * dt * flankMorale(worst.get(u.id) || 0, u.form, c);
          if (isPinned(u.S, c) && coverOf(u, tp) === 'open') u.M -= c.supp.pinDrain * dt;
          if (t - u.lastHit > c.morale.recoverDelay && u.S < c.morale.recoverMaxSupp && !(u.outFor > c.supply.grace)) u.M += c.morale.recover * dt;
          u.M = clamp(u.M, 0, 100);
        }
        if (u.hp <= 0) { u.alive = false; u.hp = 0; died.push(u); log.push({ t: +t.toFixed(1), k: 'destroyed', id: u.id, side: u.side, type: u.type }); continue; }
        if (c.on.morale && !tp.vehicle) {
          const was = u.state === 'routing'; let clear = true;
          if (was) for (const e of around(u.x, u.z, c.morale.rallyClear)) if (e.alive && !e.gone && e.side !== u.side && dist(u, e) < c.morale.rallyClear) { clear = false; break; }
          const ns = was && !clear ? 'routing' : moraleState(u.M, was, c);
          if (ns === 'routing' && !was) { routed.push(u); if (u.firstRout === null) u.firstRout = +t.toFixed(1); u.path = []; u.tgt = 0; log.push({ t: +t.toFixed(1), k: 'routed', id: u.id, side: u.side, type: u.type, strength: +(u.hp / tp.hp).toFixed(2) }); }
          if (ns !== 'routing' && was) log.push({ t: +t.toFixed(1), k: 'rallied', id: u.id, side: u.side });
          u.state = ns;
          if (u.state === 'routing' && u.hp / tp.hp < c.morale.shatter) { u.gone = true; log.push({ t: +t.toFixed(1), k: 'shattered', id: u.id, side: u.side }); }
          else if (u.state === 'routing' && scn.bounds && (Math.abs(u.x) > scn.bounds.x || Math.abs(u.z) > scn.bounds.z)) { u.gone = true; log.push({ t: +t.toFixed(1), k: 'fled', id: u.id, side: u.side }); } // left the field: out of the battle
        }
      }
      if (c.on.morale) for (const [list, loss] of [[died, c.morale.friendDied], [routed, c.morale.friendRouted]]) for (const x of list)
        for (const q of around(x.x, x.z, c.morale.contagionRadius)) if (q.alive && !q.gone && q !== x && q.side === x.side && !c.units[q.type].vehicle && dist(q, x) <= c.morale.contagionRadius) q.M = clamp(q.M - loss, 0, 100);
      const pe = U.some(u => u.side === 'P' && effective(u) && !c.units[u.type].bld), ee = U.some(u => u.side === 'E' && effective(u) && !c.units[u.type].bld);
      quiet = pe && ee ? 0 : quiet + dt;
      if (scn.onStep) scn.onStep(t, U, api);
      if (scn.done && scn.done(t, U)) return (ended = true);
      if (dmg.size || U.some(u => u.alive && !u.gone && u.moving && u.state !== 'routing')) lastDamage = t;
      if (!scn.endless && (quiet >= 3 || t - lastDamage >= (scn.stall || 12))) return (ended = true); // one side broken, or 12 seconds with nobody firing or advancing
      return false;
    }
    function result() {
    const sum = side => {
      const L = U.filter(u => u.side === side && !c.units[u.type].bld), eff = L.filter(effective), cost = l => l.reduce((a, u) => a + c.units[u.type].cost * strengthOf(u, c.units[u.type]) * (u.alive ? 1 : 0), 0);
      return { squads: L.length, effective: eff.length, destroyed: L.filter(u => !u.alive).length, routing: L.filter(u => u.alive && (u.state === 'routing' || u.gone)).length,
        men: L.reduce((a, u) => a + (u.alive ? Math.ceil(u.hp / c.units[u.type].hp * c.units[u.type].men) : 0), 0), menStart: L.reduce((a, u) => a + c.units[u.type].men, 0),
        value: +cost(eff).toFixed(3), valueStart: L.reduce((a, u) => a + c.units[u.type].cost, 0), firstRout: L.map(u => u.firstRout).filter(x => x !== null).sort((a, b) => a - b)[0] ?? null };
    };
    const P = sum('P'), E = sum('E');
    const winner = P.effective && !E.effective ? 'P' : E.effective && !P.effective ? 'E' : Math.abs(P.value - E.value) < 1e-6 ? 'draw' : P.value > E.value ? 'P' : 'E';
    return { winner, t: +t.toFixed(1), decided: !(P.effective && E.effective), P, E, units: U, log };
    }
    /** Give squads an order: ids is one id or a list; units that are dead, gone or routing ignore it. */
    function order(ids, cmd) {
      const list = [].concat(ids).map(id => by.get(id)).filter(u => u && u.alive && !u.gone && u.state !== 'routing');
      for (const u of list) applyOrder(u, cmd, c);
      return list.length;
    }
    return { step, result, order, units: U, byId: by, log, api, world, cfg: c, dt, fx, seen, canTarget, points, get t() { return t; }, get ended() { return ended; } };
  }
  function simulate(scn, c = CFG) {
    const b = createBattle(scn, c), tMax = scn.tMax || 300;
    while (b.t < tMax) if (b.step()) break;
    return b.result();
  }

  /** Drive a battle (or a match) from a page: call advance(seconds) every frame; it runs whole ticks and carries the remainder. */
  function createRunner(sim, o = {}) {
    let acc = 0; const maxSteps = o.maxSteps || 25, tMax = o.tMax === undefined ? Infinity : o.tMax;
    return {
      /** Run the ticks that fit into `seconds` of wall time (never more than maxSteps, so a stalled tab cannot freeze the page). Returns how many ran. */
      advance(seconds) { acc += seconds; let n = 0;
        while (acc >= sim.dt - 1e-9 && n < maxSteps && sim.t < tMax && !sim.ended) { acc -= sim.dt; n++; if (sim.step()) { acc = 0; break; } }
        if (n >= maxSteps) acc = 0; return n; },
      /** How far the next tick is, 0 to 1: draw positions interpolated by this for smooth motion between ticks. */
      get alpha() { return acc / sim.dt; } };
  }

  return { DEFAULTS, CFG, makeConfig, clamp, elevationDamage, elevationRange, slopeSpeed, angleOff, flankArc, flankDamage, flankMorale, coverApplies, coverDamage,
    suppFire, suppSpeed, isPinned, moraleState, moraleLoss, counter, resolveFire, ORDERS, applyOrder, lineOfSight, createBattle, createRunner, simulate };
});
