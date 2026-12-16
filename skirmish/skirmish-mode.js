/* ---------- Skirmish mode: a base, three resources, production queues and an enemy general, on the Lab build's own battle ----------
   Added inside the interface script (it uses battle, startLevel, LEVELS, T, ERA ...). The battle simulation itself is not changed:
   units are added with Battle.add() and ordered with Battle.command()/stance(), exactly as the campaign does. */
const SK = { on: false };
const SKR = { start: { mp: 150, st: 80, fu: 20 }, income: { hq: { mp: 2.5, st: 1.2, fu: 0.4 }, depot: { mp: 0.8, st: 0.6, fu: 0.3 } }, upkeep: { sq: { mp: 0.04 }, veh: { fu: 0.05, st: 0.02 } },
  pop: { base: 12, per: 8 }, bld: { barracks: { mp: 60, st: 30, fu: 0, time: 18, max: 2, hp: 800 }, factory: { mp: 40, st: 110, fu: 15, time: 30, max: 1, hp: 1000 }, depot: { mp: 50, st: 30, fu: 0, time: 14, max: 4, hp: 300 } }, depotR: 25, nearHQ: 26, spacing: 7,
  queueMax: 5, vp: 1600, lossVP: 5, capR: 9, capS: 10, hold: 75, band: 7, sight: 34, perH: 1.5,
  supply: { hq: 32, point: 22, grace: 10, drain: 1.5, reinforceR: 14, quiet: 8, perMan: 2.5 }, points: [[-36, 0], [0, 0], [36, 0]], pointIncome: { mp: 0.6, st: 0.3, fu: 0.1 }, capture: { r: 8, seconds: 10 } };
const SK_LBL = { ww: ['Manpower', 'Steel', 'Fuel', 'Headquarters', 'Barracks', 'Vehicle Factory', 'Supply Depot'], rome: ['Manpower', 'Iron', 'Grain', 'Praetorium', 'Barracks', 'Siege Workshop', 'Granary'],
  nap: ['Manpower', 'Iron', 'Fodder', 'Headquarters', 'Barracks', 'Artillery Park', 'Supply Depot'], med: ['Manpower', 'Iron', 'Food', 'Keep', 'Muster Yard', 'Siege Workshop', 'Granary'] };
const SK_VEH = { tank: 1, acar: 1, htrack: 1, stug: 1, mammoth: 1 }, SK_GUN = { arty: 1, mortar: 1, gunner: 1 }, SK_SKIP = { mine: 1, pit: 1, para: 1, fort: 1, bunker: 1, aa: 1 };
const skQ = new URLSearchParams(location.search), SK_TMAX = +(skQ.get('sk') || 900), SK_AI = skQ.get('ai') || 'normal', SK_TEST = skQ.has('test');
const skCls = t => SK_VEH[t] ? 'veh' : t === 'cav' ? 'cav' : SK_GUN[t] ? 'gun' : 'inf';
function skPriceLive(t) { const c = Math.round(T[t].cost * 1.1), k = skCls(t), s = { inf: [1, 0, 0], gun: [0.4, 0.6, 0], cav: [0.6, 0, 0.4], veh: [0.15, 0.6, 0.25] }[k], st = Math.round(c * s[1]), fu = Math.round(c * s[2]);
  return { mp: c - st - fu, st, fu, pop: { inf: 2, gun: 2, cav: 3, veh: 4 }[k], time: Math.round(5 + T[t].cost * 0.18), from: k === 'veh' || t === 'arty' ? 'factory' : 'barracks' }; }
const skLive = u => u && u.alive && u.type !== 'mine';
const kOf = u => u.eng ? u.eng.type : u.type, skName = k => SK.E0 && SK.E0.units[k] ? SK.E0.units[k].name : T[k].name;
function skPrice(k) { const u = SK.E0 && SK.E0.units[k]; if (!u) return skPriceLive(k); return { mp: u.price.manpower, st: u.price.steel, fu: u.price.fuel, pop: u.pop, time: u.buildTime, from: u.from === 'factory' ? 'factory' : 'barracks' }; }
const skVeh = u => SK.cfg && u.eng ? !!SK.cfg.units[u.eng.type].vehicle : !!SK_VEH[u.type];
/* ---------- The engine bridge: in Skirmish, combat runs in tactics.js; each engine squad is paired with a live unit the game draws ---------- */
function skSpawn(b, side, key, x, z) {
  const slot = key === 'hq' ? 'bunker' : SK.E0.units[key].slot, e = SK.eng.api.add({ side, type: key, x, z, order: 'hold' }), u = b.add(side, slot, x, z);
  u.order = 'hold'; u.eng = e; e.live = u; SK.pair.set(e.id, u);
  if (key === 'hq') { u.hp = u.max = 1800; u.skHQ = 1; SK.sources.push({ side, x, z, r: SKR.supply.hq, unit: e.id }); }
  return u;
}
function skBridge(b) {
  const E = SK.eng, now = E.t;
  for (const [id, u] of SK.pair) { if (!u.alive) continue; const e = E.byId.get(id), tp = SK.cfg.units[e.type];
    if (!e.alive || e.gone) { u.alive = false; u.hp = 0; b.ev.push({ k: 'die', id: u.id, x: u.x, z: u.z }); continue; }
    u.x = e.x; u.z = e.z; u.y = b.h(e.x, e.z); u.face = u.cf = e.face; u.moving = e.moving; u.firing = now - e.lastShot < 0.5;
    u.hp = Math.max(1, e.hp / tp.hp * u.max); u.rout = e.state === 'routing'; u.mor = e.M; u.dug = e.cover !== 'open'; }
  for (const sh of E.fx.shots) { const a = SK.pair.get(sh.a), t = SK.pair.get(sh.t), ea = E.byId.get(sh.a); if (!a || !t || now - (ea.fxT || -9) < 0.7) continue; ea.fxT = now; b.ev.push({ k: 'shot', a: a.id, b: t.id, ty: a.type }); }
  for (const sh of E.fx.shots) { const t = E.byId.get(sh.t); if (!t || !SK.cfg.units[t.type].bld || now - (t.fxT || -9) < 1.2) continue; t.fxT = now; b.ev.push({ k: 'boom', x: t.x + (Math.random() - 0.5) * 3, z: t.z + (Math.random() - 0.5) * 3, r: 1.2, src: '' }); }
  for (const sh of E.fx.shells) b.ev.push({ k: 'boom', x: sh.x, z: sh.z, r: sh.r, src: '' });
}
function skMeshes() { // one instanced mesh per building kind: 3 draw calls however many are built
  const box = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); const n = g.attributes.position.count, col = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) col.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const merge = gs => { const out = new THREE.BufferGeometry(), keys = ['position', 'normal', 'color']; for (const k of keys) { const parts = gs.map(g => (g.index ? g.toNonIndexed() : g).attributes[k].array), len = parts.reduce((n, a) => n + a.length, 0), arr = new Float32Array(len); let o = 0; for (const a of parts) { arr.set(a, o); o += a.length; } out.setAttribute(k, new THREE.BufferAttribute(arr, k === 'normal' || k === 'position' || k === 'color' ? 3 : 1)); } return out; };
  const G = { barracks: merge([box(10, 2.6, 4.4, 0, 1.3, 0, 0x8a8a7c), box(10.4, 0.5, 4.8, 0, 2.85, 0, 0x5e5b52), box(1.2, 1.8, 0.2, 0, 0.9, 2.3, 0x3e3a30)]),
    factory: merge([box(10, 5, 8, 0, 2.5, 0, 0x8c8577), box(10.6, 0.7, 8.6, 0, 5.3, 0, 0x5e5a52), box(1, 6, 1, 3.6, 5, -2.4, 0x6a5a4a), box(5, 3.4, 0.2, 0, 1.7, 4.05, 0x3d3b35)]),
    depot: merge([box(2, 1.4, 2, -1.4, 0.7, 0, 0x7d6748), box(2, 1.4, 2, 1.1, 0.7, 0.4, 0x8a7452), box(2, 1.4, 2, -0.2, 2.1, 0.2, 0x7d6748), box(6.5, 0.12, 4.2, 0, 2.95, 0, 0x6a7058)]) };
  SK.mesh = {}; for (const k in G) { const m = new THREE.InstancedMesh(G[k], new THREE.MeshLambertMaterial({ vertexColors: true }), 12); m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(36), 3); m.visible = false; unitsG.add(m); SK.mesh[k] = m; }
}
function skDrawBuildings(b) { const o = new THREE.Object3D(), C = new THREE.Color(); const n = { barracks: 0, factory: 0, depot: 0 };
  const put = (k, x, z, sd, sy, hp) => { const m = SK.mesh[k], i = n[k]++; if (i >= 12) return; o.position.set(x, b.h(x, z), z); o.rotation.set(0, sd === 'P' ? Math.PI : 0, 0); o.scale.set(1, sy, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); C.set(sd === 'P' ? 0xc8d4e6 : 0xe6cbc4).multiplyScalar(0.55 + 0.45 * hp); m.setColorAt(i, C); };
  for (const B of SK.blds) if (B.e.alive) put(B.k, B.e.x, B.e.z, B.sd, 1, B.e.hp / SK.cfg.units[B.k].hp);
  for (const sd of ['P', 'E']) { const c = SK.S[sd].building; if (c) put(c.type, c.x, c.z, sd, Math.max(0.12, 1 - c.left / SKR.bld[c.type].time), 1); }
  for (const k in SK.mesh) { const m = SK.mesh[k]; m.count = Math.min(12, n[k]); m.visible = m.count > 0; // an empty kind costs no draw call (Task 20)
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
function skEngineAttach(b) {
  const cfg = HER.eraConfig(ERA), E0 = HER.ERAS[ERA]; Object.assign(SK, { cfg, E0, pair: new Map(), sources: [], acc: 0, blds: [], placing: null });
  for (const k in SKR.bld) cfg.units[k] = { cost: SKR.bld[k].mp + SKR.bld[k].st, cls: k === 'depot' ? 'LIGHT' : 'FORT', wpn: 'SMALL', men: 1, hp: SKR.bld[k].hp, dps: 0, range: 0, speed: 0, supp: 0, vehicle: 1, bld: 1 };
  skMeshes();
  const mx = HMX.find(m => m.id === ERA), ix = Object.fromEntries(mx.units.map((u, i) => [u.key, i])); SK.beats = (a, c) => { const r = mx.cells[ix[a]] && mx.cells[ix[a]][ix[c]]; return r ? r[1] : 0; };
  SK.eng = HT.createBattle({ dt: 0.1, endless: true, fairOrder: true, bounds: { x: FX + 4, z: SIM.FZ + 4 }, height: (x, z) => b.h(x, z), units: [], sight: true, fx: true,
    supply: { sources: SK.sources, points: SKR.points.map(([x, z]) => ({ x, z })), pay: (side, eu) => { const s = SK.S[side], k = E0.units[eu.type], c = Math.max(1, Math.round(k.price.manpower / k.men)); if (s.res.mp < c) return false; s.res.mp -= c; s.reinf = (s.reinf || 0) + 1; return true; } } }, cfg);
  SK.eng.points.forEach((q, i) => Object.defineProperty(q, 'owner', { get: () => SK.pts3 ? SK.pts3[i].owner : null, set: () => {} })); // Task 19: capture follows the Skirmish rules
  // the game's own order calls become engine orders
  const ord = (u, cmd) => { if (u && u.eng && u.eng.alive) HT.applyOrder(u.eng, cmd, cfg); return true; };
  b.command = (u, x, z, face, hold, append) => ord(u, { do: 'attackMove', to: [clamp(x, -FX + 2, FX - 2), clamp(z, -SIM.FZ + 2, SIM.FZ - 2)], queue: !!append });
  b.stance = (u, o) => ord(u, o === 'advance' ? { do: 'charge' } : { do: 'hold' });
  b.attack = (u, id) => { const t = b.by.get(id); return ord(u, t && t.eng ? { do: 'attack', target: t.eng.id } : { do: 'stop' }); };
  b.setForm = (u, f) => { ord(u, { do: 'formation', form: f }); return true; };
  b.step = dt => { if (b.phase !== 'battle') return; const t0 = performance.now(); skDrawBuildings(b); b.t += dt; SK.acc += dt; while (SK.acc >= SK.eng.dt - 1e-9) { SK.acc -= SK.eng.dt; SK.eng.step(); skBridge(b); } if (SK.on && SK.b === b) skTick(b, dt); SK.simMs = (SK.simMs || 0) + performance.now() - t0; };
}
const skAfford = (s, c) => s.res.mp >= c.mp && s.res.st >= c.st && s.res.fu >= c.fu;
const skPay = (s, c) => { s.res.mp -= c.mp; s.res.st -= c.st; s.res.fu -= c.fu; };
function skPop(b, sd) { const s = SK.S[sd]; let n = 0; for (const u of b.units) if (u.side === sd && skLive(u) && !u.skHQ) n += skPrice(kOf(u)).pop; for (const k of ['barracks', 'factory']) for (const q of s.q[k]) n += skPrice(q.type).pop; return n; }
const skCap = sd => SKR.pop.base + SKR.pop.per * SK.S[sd].b.depot;
/* ---------- Buildings: engine units with hit points, placed on the ground; a depot supplies 25 units round it ---------- */
function skCanPlace(sd, k, x, z) {
  const hq = SK.S[sd].hq, near = (a, r) => Math.hypot(x - a.x, z - a.z) <= r;
  if (Math.abs(x) > FX - 4 || Math.abs(z) > SIM.FZ - 2) return 'Outside the field';
  if ([...SK.eng.units].some(e => e.alive && (e.type === 'hq' || SKR.bld[e.type]) && Math.hypot(e.x - x, e.z - z) < SKR.spacing) || (SK.S[sd].building && Math.hypot(SK.S[sd].building.x - x, SK.S[sd].building.z - z) < SKR.spacing)) return 'Too close to another building';
  if (k !== 'depot') return near(hq, SKR.nearHQ) ? true : 'Build it near your ' + (SK_LBL[ERA] || SK_LBL.ww)[3];
  const own = SK.sources.filter(q => q.side === sd && (!q.unit || (SK.eng.byId.get(q.unit) || {}).alive)).concat(SK.eng.points.filter(p => p.owner === sd).map(p => ({ x: p.x, z: p.z, r: 22 })));
  return own.some(q => near(q, q.r)) ? true : 'A depot must go inside your supply area';
}
function skBuild(sd, k, x, z) { const s = SK.S[sd], c = SKR.bld[k]; if (s.building || s.b[k] >= c.max || !skAfford(s, c)) return false;
  if (x === undefined) { if (sd !== 'P') return false; SK.placing = k; toast('Click the ground to place the ' + (SK_LBL[ERA] || SK_LBL.ww)[{ barracks: 4, factory: 5, depot: 6 }[k]] + ' (Esc cancels)'); return true; }
  const ok = skCanPlace(sd, k, x, z); if (ok !== true) { if (sd === 'P') toast(ok, 1); return false; }
  skPay(s, c); s.building = { type: k, left: c.time / (SK_TEST && !skQ.has('auto') && sd === 'P' ? 3 : 1), x, z }; return true; }
function skFinishBuilding(sd, k, x, z) {
  const e = SK.eng.api.add({ side: sd, type: k, x, z, order: 'hold' }); SK.blds.push({ e, sd, k });
  if (k === 'depot') SK.sources.push({ side: sd, x, z, r: SKR.depotR, unit: e.id });
}
function skTrain(sd, t) { const s = SK.S[sd], c = skPrice(t), q = s.q[c.from]; if (!s.b[c.from] || q.length >= SKR.queueMax || !skAfford(s, c) || skPop(battle, sd) + c.pop > skCap(sd)) return false; skPay(s, c); q.push({ type: t, left: c.time }); return true; }

function skStart() {
  const base = LEVELS[0], L = JSON.parse(JSON.stringify(base));
  Object.assign(L, { id: 'skirmish', name: 'Skirmish', mode: 'defense', supply: 0, tr: 0, etr: 0, es0: 0, ecalls: [], callins: [], waves: [[]], time: 1e7, enemy: [], boss: null, bossWin: false, grand: 0, fz: 44, hqz: 35, reserves: [], goal: 'Take and hold more of the three points, or destroy the enemy headquarters', tip: '', intel: '' });
  L.terrain = [{ t: 'ridge', z: 0, w: 9, h: 6 }, { t: 'hill', x: -38, z: -20, rx: 10, rz: 9, h: 3 }, { t: 'hill', x: 38, z: 20, rx: 10, rz: 9, h: 3 },
    ...[[-20, -30], [20, 30], [24, -12], [-24, 12], [-50, 30], [50, -30]].map(([x, z]) => ({ t: 'hill', x, z, rx: 7, rz: 6, h: 1.2 }))]; L.rough = 0; // Task 21: mirror-symmetric ground (the default roughness is not)
  L.woods = [{ x: -42, z: 8, r: 7 }, { x: 42, z: -8, r: 7 }]; L.roads = [[[0, -44], [0, 44]]]; delete L.water; delete L.etrench; delete L.ewire; delete L.epits;
  SK.units = HER.ERAS[ERA].field.slice(); L.units = [...new Set(SK.units.map(k => HER.ERAS[ERA].units[k].slot))];
  LEVELS.push(L); startLevel(LEVELS.length - 1); LEVELS.pop();
  const b = battle; Object.assign(SK, { on: true, b, t: 0, sec: 0, aiS: 2, aiT: 3, post: 'muster', ended: false, rally: { x: 0, z: SIM.HQZ - 14 }, log: [] });
  const mk = () => ({ res: { ...SKR.start }, b: { barracks: 0, factory: 0, depot: 0 }, building: null, q: { barracks: [], factory: [] }, pts: 0, vp: SKR.vp, hq: null, built: 0, lost: 0 });
  SK.S = { P: mk(), E: mk() }; if (SK_TEST && !skQ.has('auto')) SK.S.P.res = { mp: 3000, st: 3000, fu: 3000 };
  skEngineAttach(b); SK.gen = { E: HG3.createGeneral3('E', SK_AI, ERA) }; if (SK_TEST && skQ.has('auto')) SK.gen.P = HG3.createGeneral3('P', skQ.get('auto') || 'normal', ERA);
  SK.priceMap = Object.fromEntries(SK.units.map(k => [k, skPrice(k)])); SK.roleMap = Object.fromEntries(SK.units.map(k => [k, SK.E0.units[k].role]));
  const line = SK.units.find(k => SK.E0.units[k].role === 'line');
  for (const sd of ['P', 'E']) { const g = sd === 'P' ? 1 : -1; SK.S[sd].hq = skSpawn(b, sd, 'hq', 0, g * (SIM.HQZ + 4)); for (const x of [-5, 5]) skSpawn(b, sd, line, x, g * (SIM.HQZ - 6)); }
  SK.pts3 = SKR.points.map(([x, z], i) => ({ x, z, name: ['the west point', 'the ridge centre', 'the east point'][i], owner: null, hold: 0, by: null }));
  { // the three capture rings are one instanced mesh: one draw call (Task 20)
    const g = new THREE.RingGeometry(7.2, 8, 48); g.rotateX(-Math.PI / 2); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }), SK.pts3.length), o = new THREE.Object3D(), C = new THREE.Color(0xe9c46a);
    SK.pts3.forEach((q, i) => { o.position.set(q.x, b.h(q.x, q.z) + 0.25, q.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C); q.ring = i; });
    m.renderOrder = 3; m.frustumCulled = false; unitsG.add(m); SK.ringMesh = m; }
  b.start(); try { tutGo(-1); } catch (e) { /* no tutorial running */ } sel = null; selU.clear(); hideRet(); paintZone(null); renderTray();
  $('hudMode').textContent = 'skirmish'; $('hudName').textContent = 'Skirmish';
  document.body.classList.add('skm'); skPanel(); $('skEnd').hidden = true; toast('Skirmish: build a barracks, train troops, hold more points than the enemy');
}

function skTick(b, dt) {
  if (SK.ended) return; SK.t += dt;
  for (const sd of ['P', 'E']) { const s = SK.S[sd], was = { ...s.b }; s.b = { barracks: 0, factory: 0, depot: 0 }; for (const B of SK.blds) if (B.sd === sd && B.e.alive) s.b[B.k]++;
    for (const k in was) if (s.b[k] < was[k]) { s.lostB = (s.lostB || 0) + was[k] - s.b[k]; if (sd === 'P') toast((SK_LBL[ERA] || SK_LBL.ww)[{ barracks: 4, factory: 5, depot: 6 }[k]] + ' destroyed', 1); } }
  for (const sd of ((SK.etk = (SK.etk || 0) + 1) & 1 ? ['E', 'P'] : ['P', 'E'])) { // Task 21: alternate which side is paid and spawned first
    const s = SK.S[sd], g = sd === 'P' ? 1 : -1; let up = { mp: 0, st: 0, fu: 0 };
    for (const u of b.units) if (u.side === sd && skLive(u) && !u.skHQ) { const k = skVeh(u) ? SKR.upkeep.veh : SKR.upkeep.sq; for (const r in k) up[r] += k[r]; }
    const owned = SK.pts3.filter(q => q.owner === sd).length;
    for (const r of ['mp', 'st', 'fu']) s.res[r] = Math.max(0, s.res[r] + (SKR.income.hq[r] + SKR.income.depot[r] * s.b.depot + SKR.pointIncome[r] * owned - up[r]) * dt);
    if (s.building && (s.building.left -= dt) <= 0) { skFinishBuilding(sd, s.building.type, s.building.x, s.building.z); if (sd === 'P') toast(SK_LBL[ERA][s.building.type === 'barracks' ? 4 : s.building.type === 'factory' ? 5 : 6] + ' ready'); s.building = null; }
    for (const k of ['barracks', 'factory']) { const q = s.q[k]; if (!q.length || !s.b[k]) continue; q[0].left -= dt * s.b[k];
      if (q[0].left <= 0) { const t = q.shift().type, u = skSpawn(b, sd, t, (Math.random() - 0.5) * 16, g * (SIM.HQZ - 6)); s.built++;
        if (sd === 'P' && !(SK.gen && SK.gen.P) && SK.cfg.units[t].speed) b.command(u, clamp(SK.rally.x + (Math.random() - 0.5) * 14, -FX + 4, FX - 4), SK.rally.z, u.face, true); } }
  }
  for (const u of b.units) if (!u.alive && !u.skDead && u.type !== 'mine') { u.skDead = 1; if (!u.skHQ) { SK.S[u.side].lost++; SK.S[u.side].vp -= SKR.lossVP; } }
  skSupply(b);
  if ((SK.sec += dt) >= 1) { SK.sec -= 1;
    // a point is taken by holding it alone for 10 s with 2+ squads that can take ground (not artillery, siege engines or buildings)
    const takes = e => e.alive && !e.gone && e.type !== 'hq' && e.state !== 'routing' && !SK.cfg.units[e.type].bld && SK.cfg.units[e.type].cls !== 'FORT' && !HG3.GUNS[(SK.E0.units[e.type] || {}).role];
    for (const q of SK.pts3) { const n = sd => SK.eng.units.filter(e => e.side === sd && takes(e) && Math.hypot(e.x - q.x, e.z - q.z) <= SKR.capR).length, a = n('P'), e = n('E'), who = a >= 2 && !e ? 'P' : e >= 2 && !a ? 'E' : null;
      if (who && who !== q.owner) { q.hold = q.by === who ? q.hold + 1 : 1; q.by = who; if (q.hold >= SKR.capS) { q.owner = who; q.hold = 0; toast((who === 'P' ? 'We took ' : 'The enemy took ') + q.name, who !== 'P'); } } else if (!who) { q.by = null; q.hold = 0; } }
    const own = sd => SK.pts3.filter(q => q.owner === sd).length, d = own('P') - own('E'); if (d > 0) { SK.S.E.vp -= d; SK.S.P.pts++; } else if (d < 0) { SK.S.P.vp += d; SK.S.E.pts++; } }
  { const ord = (SK.tick = (SK.tick || 0) + 1) & 1 ? ['E', 'P'] : ['P', 'E']; for (const sd of ord) if (SK.gen[sd]) skAi3(b, sd, SK.gen[sd]); } // Task 21: neither side always first SK.post = SK.gen.E.posture;
  const P = SK.S.P, E = SK.S.E, val = sd => b.units.filter(u => u.side === sd && skLive(u) && !u.skHQ).reduce((n, u) => n + SK.cfg.units[kOf(u)].cost * u.hp / u.max, 0);
  if (b.phase === 'battle') {
    if (!P.hq.alive) { SK.why = 'Your headquarters is destroyed'; b.finish(false); } else if (!E.hq.alive) { SK.why = 'The enemy headquarters is destroyed'; b.finish(true); }
    else if (P.vp <= 0) { SK.why = 'You ran out of victory points'; b.finish(false); } else if (E.vp <= 0) { SK.why = 'The enemy ran out of victory points'; b.finish(true); }
    else if (SK.t >= SK_TMAX) { const d = P.vp - E.vp, w = d ? d > 0 : val('P') >= val('E'); SK.why = (d ? (w ? 'You' : 'The enemy') + ' had more victory points' : (w ? 'Your' : 'The enemy') + ' army was stronger') + ' when time ran out'; b.finish(w); }
  }
  if (b.phase === 'over') { SK.ended = true; resultShown = true; if (!SK.why) SK.why = b.result && b.result.win ? 'The enemy army is destroyed' : 'Your base was overrun'; setTimeout(skEndScreen, 700); }
}

/* The enemy general: the same rules as the player. It builds and trains with what it has, counters what its troops have seen,
   gathers, takes the ridge and holds it, and attacks only when its army is clearly stronger. No extra income, no map vision. */
/* Fog of war: a squad sees an enemy within its sight radius if no ground rises above the line between them (same rule as tactics.js). */
function skLos(b, a, e) { const ha = b.h(a.x, a.z) + 1.8, he = b.h(e.x, e.z) + 1.2, d = Math.hypot(e.x - a.x, e.z - a.z), n = Math.max(1, Math.floor(d / 1.5));
  for (let i = 1; i < n; i++) { const f = i / n; if (b.h(a.x + (e.x - a.x) * f, a.z + (e.z - a.z) * f) > ha + (he - ha) * f) return false; } return true; }
/* Supply and territory: the HQ supplies 32 units round it, a captured point 22. Cut off for 10 s, a squad's morale drains.
   In supply, near the HQ and out of action for 8 s, a squad gets men back, paying Manpower per man. */
function skSupply(b) { // supply, capture points and reinforcement run in the engine (tactics.js); this reads them for the panel and rings
  SK.eng.points.forEach((p, i) => { const q = SK.pts3[i]; if (p.owner !== q.owner && p.owner) toast((p.owner === 'P' ? 'We took ' : 'The enemy took ') + q.name, p.owner !== 'P'); q.owner = p.owner; });
  SK.outP = SK.eng.units.filter(e => e.side === 'P' && e.alive && !e.gone && e.type !== 'hq' && e.outFor > SK.cfg.supply.grace).length;
  if (SK.ringMesh) { const C = new THREE.Color(); for (const q of SK.pts3) SK.ringMesh.setColorAt(q.ring, C.setHex(q.owner === 'P' ? 0x5da9ff : q.owner === 'E' ? 0xff6b5a : 0xe9c46a)); SK.ringMesh.instanceColor.needsUpdate = true; }
}
const skSees = (b, side, e) => b.units.some(a => a.side === side && skLive(a) && Math.hypot(a.x - e.x, a.z - e.z) <= SKR.sight + SKR.perH * b.h(a.x, a.z) && skLos(b, a, e));
function skSeen(b) { return [...SK.eng.seen.E.keys()].map(id => SK.pair.get(id)).filter(u => u && skLive(u) && !u.skHQ); }
function skFog(b) { let hid = 0, shown = 0; SK.hide = new Set(); for (const u of b.units) { if (u.side !== 'E' || !skLive(u)) continue; const see = u.skHQ || (u.eng && SK.eng.seen.P.has(u.eng.id)); if (!see) SK.hide.add(u.id); if (!u.skHQ) see ? shown++ : hid++; } SK.fog = { shown, hidden: hid }; }
// The interface redraws every unit each frame, so the fog is applied right after it does.
{ const sync0 = syncUnits; syncUnits = function (dt) { if (!(SK.on && battle === SK.b && SK.hide && SK.hide.size)) return sync0(dt);
  const all = battle.units; battle.units = all.filter(u => !SK.hide.has(u.id)); try { sync0(dt); } finally { battle.units = all; } }; } // draw only what the player's troops can see
const SK_SLOT = { barracks: [[-14, 6], [14, 6]], factory: [[0, 12]], depot: [[0, 22], [-24, 6], [24, 6], [-12, 16]] }; // offsets from the HQ toward the field
function skSlots(pos, n, spacing = 3.2, depth = 3.5, perRank = 8) { const fx = Math.sin(pos.facing), fz = Math.cos(pos.facing), rx = fz, rz = -fx, cols = [0, 1, -1, 2, -2, 3, -3, 4];
  return Array.from({ length: n }, (_, i) => { const c = cols[i % perRank] * spacing, r = Math.floor(i / perRank) * depth; return { x: clamp(pos.x + rx * c - fx * r, -FX + 3, FX - 3), z: pos.z + rz * c - fz * r }; }); }
function skAi3(b, sd, gen) { // general 3 (Task 18/19) drives a side through the engine; it sees only what its squads see
  const s = SK.S[sd], E = SK.eng, g = sd === 'P' ? 1 : -1, ehq = SK.S[sd === 'P' ? 'E' : 'P'].hq, ok = u => u && u.alive && !u.gone && !SK.cfg.units[u.type].bld;
  const view = { t: SK.t, side: sd, res: s.res, b: s.b, building: s.building, queues: s.q, pop: skPop(b, sd), cap: skCap(sd), mine: E.units.filter(u => u.side === sd && ok(u)),
    seen: [...E.seen[sd].keys()].map(id => E.byId.get(id)).filter(ok), cfg: SK.cfg, roster: SK.units, price: SK.priceMap, role: SK.roleMap, beats: SK.beats,
    points: SK.pts3.map(q => ({ x: q.x, z: q.z, owner: q.owner, facing: Math.atan2(ehq.x - q.x, ehq.z - q.z) })), objective: { x: 0, z: 0 }, home: { x: 0, z: g * (SIM.HQZ - 10) }, enemyHQ: { x: ehq.x, z: ehq.z }, slots: skSlots };
  gen.decide(view, { build: k => { for (const [dx, dz] of SK_SLOT[k]) if (skBuild(sd, k, s.hq.x + g * dx, s.hq.z - g * dz)) return true; return false; }, train: k => skTrain(sd, k), order: (u, cmd) => { E.order([u.id], cmd); return true; } });
}
function skAiStrategic(b) {
  const s = SK.S.E, want = [['barracks', 1], ['depot', 1], ['factory', 1], ['depot', 2], ['barracks', 2], ['depot', 3], ['depot', 4]];
  const SLOT = { barracks: [[-14, 6], [14, 6]], factory: [[0, 12]], depot: [[0, 22], [-24, 6], [24, 6], [-12, 16]] }, hq = s.hq; // offsets from the HQ toward the field
  if (!s.building) for (const [k, n] of want) { if (s.b[k] >= n) continue; if (k === 'factory' && !SK.units.some(t => skPrice(t).from === 'factory')) continue;
    for (const [dx, dz] of SLOT[k]) if (skBuild('E', k, hq.x + dx, hq.z + dz)) break; break; }
  const MIX = ['line', 'line', 'support', 'shock', 'indirect', 'line', 'heavy', 'breaker', 'fast', 'guard', 'siege', 'raider', 'screen'];
  for (const from of ['barracks', 'factory']) { if (!s.b[from]) continue;
    for (let k = 0; k < 2 && s.q[from].length < 2; k++) { let pick = null; for (let n = 0; n < MIX.length && !pick; n++) { const role = MIX[(SK.mix = (SK.mix || 0) + 1) % MIX.length]; pick = SK.units.find(t => SK.E0.units[t].role === role && skPrice(t).from === from) || null; }
      if (!pick || !skTrain('E', pick)) break; } }
}
function skAiTactical(b) {
  const army = b.units.filter(u => u.side === 'E' && skLive(u) && !u.skHQ && SK.cfg.units[kOf(u)].speed && !u.rout), seen = skSeen(b);
  const pow = l => l.reduce((n, u) => n + SK.cfg.units[kOf(u)].cost * u.hp / u.max, 0), ep = pow(army), pp = pow(seen);
  if (SK.post === 'muster' && army.length >= 6) SK.post = 'ridge';
  if (SK.post === 'ridge' && army.length >= 8 && SK.t > 120 && ep >= 1.4 * Math.max(pp, 60)) SK.post = 'attack';
  if (SK.post !== 'muster' && army.length < 4) SK.post = 'muster';
  if (SK.post === 'attack' && ep < 0.8 * pp) SK.post = 'ridge';
  army.sort((a, b2) => a.x - b2.x).forEach((u, i) => {
    const key = SK.post + ':' + i + '/' + army.length; if (u.skGoal === key) return; u.skGoal = key;
    if (SK.post === 'attack') { b.stance(u, 'advance'); return; }
    const flank = SK.post === 'ridge' && army.length >= 6 && (i === 0 || i === army.length - 1) && !SK_GUN[u.type] ? SK.pts3[i === 0 ? 0 : 2] : null;
    const x = flank ? flank.x : clamp((i - (army.length - 1) / 2) * 5, -FX + 6, FX - 6), z = flank ? flank.z - 2 : SK.post === 'ridge' ? -3 - (SK_GUN[u.type] ? 8 : 0) : -(SIM.HQZ - 12);
    b.command(u, x, z, 0, true);
  });
}

/* ---------- Skirmish panel and end screen ---------- */
function skPanel() {
  let el = $('skPanel');
  if (!el) {
    const css = document.createElement('style');
    css.textContent = `.skm #tray,.skm #trayMore,.skm .chipbox:has(#hudTimer),.skm .chipbox:has(#hudSupply),.skm #resBox{display:none!important}
#skPanel{position:fixed;right:10px;top:calc(env(safe-area-inset-top,0px) + 62px);width:318px;background:rgba(13,22,28,.92);border:1px solid rgba(233,196,106,.35);border-radius:10px;padding:9px 10px;color:#e4ebee;font:12px/1.3 inherit;z-index:30}
#skPanel h4{margin:6px 0 4px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#9fb1ba;display:flex;justify-content:space-between}
#skPanel .rs{display:flex;gap:4px}#skPanel .rs div{flex:1;background:rgba(255,255,255,.05);border-radius:6px;padding:3px 6px}#skPanel .rs i{display:block;font-style:normal;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#9fb1ba}#skPanel .rs b{font-size:15px}#skPanel .rs u{text-decoration:none;font-size:9px;color:#9fd39a;margin-left:3px}
#skPanel .g{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}#skPanel button{font:inherit;font-size:11px;text-align:left;color:#e4ebee;background:#18303c;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:4px 6px;cursor:pointer}#skPanel button:disabled{opacity:.38;cursor:default}#skPanel button small{display:block;color:#9fb1ba;font-size:9.5px}
#skPanel .bar{height:3px;background:rgba(255,255,255,.1);margin-top:4px}#skPanel .bar i{display:block;height:100%;background:#e9c46a;width:0}#skPanel .pts{display:flex;gap:6px;align-items:center;margin-top:6px}#skPanel .pts .m{flex:1;height:5px;background:rgba(255,255,255,.1);border-radius:3px;overflow:hidden}#skPanel .pts .m i{display:block;height:100%}
#skEnd{position:fixed;inset:0;background:rgba(6,11,14,.7);display:flex;align-items:center;justify-content:center;z-index:40}#skEnd[hidden]{display:none}#skEnd .box{background:rgba(13,22,28,.96);border:1px solid rgba(233,196,106,.4);border-radius:12px;padding:24px 34px;text-align:center;min-width:420px}#skEnd h2{margin:0;font-size:44px;letter-spacing:.16em;text-transform:uppercase}#skEnd .st{display:grid;grid-template-columns:auto auto auto;gap:3px 18px;margin:14px auto;width:max-content;text-align:left}`;
    document.head.append(css);
    el = document.createElement('div'); el.id = 'skPanel'; document.body.append(el);
    const end = document.createElement('div'); end.id = 'skEnd'; end.hidden = true; end.innerHTML = '<div class="box"><h2 id="skT"></h2><div id="skW" style="color:#9fb1ba;font-size:15px"></div><div class="st" id="skS"></div><button class="btn" id="skAgain">Play again</button> <button class="btn ghost" id="skMap">Map</button></div>'; document.body.append(end);
    $('skAgain').onclick = () => { $('skEnd').hidden = true; skStart(); }; $('skMap').onclick = () => { $('skEnd').hidden = true; SK.on = false; showMap(); };
  }
  const L = SK_LBL[ERA] || SK_LBL.ww, cost = c => [c.mp && c.mp + ' ' + L[0].slice(0, 2).toLowerCase(), c.st && c.st + ' ' + L[1].slice(0, 2).toLowerCase(), c.fu && c.fu + ' ' + L[2].slice(0, 2).toLowerCase()].filter(Boolean).join(' · ');
  el.innerHTML = `<div class="rs"><div><i>${L[0]}</i><b id="skMp"></b><u id="skIm"></u></div><div><i>${L[1]}</i><b id="skSt"></b><u id="skIs"></u></div><div><i>${L[2]}</i><b id="skFu"></b><u id="skIf"></u></div><div><i>Army</i><b id="skPop"></b></div></div>
    <div class="pts"><b id="skPp" style="color:#7fc0ff;min-width:20px">0</b><div class="m"><i id="skPm" style="background:#7fc0ff;margin-left:auto"></i></div><b id="skClk">0:00</b><div class="m"><i id="skEm" style="background:#ff8a7a"></i></div><b id="skEp" style="color:#ff8a7a;min-width:20px">0</b></div>
    <div id="skFogL" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9fb1ba;text-align:center"></div>
    <div id="skRidge" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9fb1ba;text-align:center;margin-top:2px"></div>
    <h4><span>Build</span><span id="skBld"></span></h4><div class="g">${['barracks', 'factory', 'depot'].map((k, i) => `<button id="skb-${k}">${L[4 + i]} <span id="skn-${k}"></span><small>${cost(SKR.bld[k])}</small></button>`).join('')}</div><div class="bar"><i id="skBp"></i></div>
    <h4><span>Train</span><span id="skNote"></span></h4><div class="g">${SK.units.map(t => `<button id="skt-${t}">${skName(t)}<small>${cost(skPrice(t))}</small></button>`).join('')}</div><div id="skQ" style="color:#9fb1ba;margin-top:6px"></div>`;
  for (const k of ['barracks', 'factory', 'depot']) $('skb-' + k).onclick = () => { if (!skBuild('P', k)) toast('Cannot build that now', 1); skHud(); };
  for (const t of SK.units) $('skt-' + t).onclick = () => { if (!skTrain('P', t)) toast(SK.S.P.b[skPrice(t).from] ? 'Not enough resources or army at its limit' : 'Build a ' + (skPrice(t).from === 'factory' ? L[5] : L[4]) + ' first', 1); skHud(); };
  el.hidden = false; skHud();
}
function skHud() {
  if (!SK.on || !$('skPanel')) return; const s = SK.S.P, b = SK.b, L = SK_LBL[ERA] || SK_LBL.ww;
  const up = { mp: 0, st: 0, fu: 0 }; for (const u of b.units) if (u.side === 'P' && skLive(u) && !u.skHQ) { const k = SK_VEH[u.type] ? SKR.upkeep.veh : SKR.upkeep.sq; for (const r in k) up[r] += k[r]; }
  for (const [id, r, i] of [['skMp', 'mp', 'skIm'], ['skSt', 'st', 'skIs'], ['skFu', 'fu', 'skIf']]) { $(id).textContent = Math.floor(s.res[r]); const v = SKR.income.hq[r] + SKR.income.depot[r] * s.b.depot - up[r]; $(i).textContent = (v >= 0 ? '+' : '') + v.toFixed(1) + '/s'; }
  $('skPop').textContent = skPop(b, 'P') + '/' + skCap('P'); $('skPp').textContent = Math.max(0, s.vp); $('skEp').textContent = Math.max(0, SK.S.E.vp); $('skPm').style.width = Math.max(0, s.vp / SKR.vp * 100) + '%'; $('skEm').style.width = Math.max(0, SK.S.E.vp / SKR.vp * 100) + '%';
  if (SK.fog) $('skFogL').textContent = 'In sight: ' + SK.fog.shown + ' · hidden: ' + SK.fog.hidden + ' · points: you ' + SK.pts3.filter(q => q.owner === 'P').length + ', enemy ' + SK.pts3.filter(q => q.owner === 'E').length + (SK.outP ? ' · ' + SK.outP + ' cut off' : '');
  const left = Math.max(0, SK_TMAX - SK.t); $('skClk').textContent = Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
  { const own = sd => SK.pts3.filter(q => q.owner === sd).length, p = own('P'), e = own('E'); $('skRidge').textContent = 'Victory points · points held: you ' + p + ', enemy ' + e + (p > e ? ' · enemy losing ' + (p - e) + '/s' : e > p ? ' · you are losing ' + (e - p) + '/s' : ''); }
  for (const k of ['barracks', 'factory', 'depot']) { const c = SKR.bld[k]; $('skb-' + k).disabled = !!s.building || s.b[k] >= c.max || !skAfford(s, c); $('skn-' + k).textContent = s.b[k] + '/' + c.max; }
  $('skBld').textContent = s.building ? L[{ barracks: 4, factory: 5, depot: 6 }[s.building.type]] + ' ' + Math.round((1 - s.building.left / SKR.bld[s.building.type].time) * 100) + '%' : ''; $('skBp').style.width = s.building ? (1 - s.building.left / SKR.bld[s.building.type].time) * 100 + '%' : '0';
  for (const t of SK.units) { const c = skPrice(t); $('skt-' + t).disabled = !s.b[c.from] || s.q[c.from].length >= SKR.queueMax || !skAfford(s, c) || skPop(b, 'P') + c.pop > skCap('P'); }
  $('skNote').textContent = skPop(b, 'P') >= skCap('P') ? 'army at its limit: build a ' + L[6].toLowerCase() : '';
  $('skQ').innerHTML = ['barracks', 'factory'].filter(k => s.b[k]).map(k => { const q = s.q[k], p = q.length ? (1 - q[0].left / skPrice(q[0].type).time) * 100 : 0; return `<div>${L[k === 'barracks' ? 4 : 5]}: ${q.length ? q.map(x => skName(x.type)).join(', ') : 'idle'}<div class="bar"><i style="width:${p}%"></i></div></div>`; }).join('');
}
function skEndScreen() {
  const r = SK.b.result || { win: false }, P = SK.S.P, E = SK.S.E, row = (k, a, b) => `<span style="color:#9fb1ba">${k}</span><b>${a}</b><b>${b}</b>`;
  $('skT').textContent = r.win ? 'Victory' : 'Defeat'; $('skT').style.color = r.win ? '#e9c46a' : '#ef8a74';
  $('skW').textContent = SK.why + ' · ' + Math.floor(SK.t / 60) + ':' + String(Math.round(SK.t % 60)).padStart(2, '0');
  $('skS').innerHTML = row('', 'You', 'Enemy') + row('Troops trained', P.built, E.built) + row('Troops lost', P.lost, E.lost) + row('Victory points left', Math.max(0, P.vp), Math.max(0, E.vp)) + row('Seconds ahead on points', P.pts, E.pts) + row('Buildings', P.b.barracks + P.b.factory + P.b.depot, E.b.barracks + E.b.factory + E.b.depot);
  $('skEnd').hidden = false;
}
setInterval(() => { const live = SK.on && battle === SK.b && screen === 'game'; if ($('skPanel')) $('skPanel').hidden = !live; document.body.classList.toggle('skm', live); if (live) { skFog(SK.b); skHud(); } }, 250);
// placing a building: the next click on the ground, before the game's own click handling sees it
cv.addEventListener('pointerdown', e => { if (!(SK.on && SK.placing && battle === SK.b)) return; e.stopImmediatePropagation(); e.preventDefault();
  const p = pick(e.clientX, e.clientY), k = SK.placing; SK.placing = null; if (p && skBuild('P', k, p.x, p.z)) toast((SK_LBL[ERA] || SK_LBL.ww)[{ barracks: 4, factory: 5, depot: 6 }[k]] + ' under construction'); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && SK.placing) { SK.placing = null; toast('Placement cancelled'); } });
// read-only: where a ground point is on screen (for scripted input-only playthroughs; changes nothing)
window.HG_SK_SCREEN = (x, z) => { const v = new THREE.Vector3(x, SK.b.h(x, z), z).project(camera), r = cv.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; };
// test mode only (?test=1): knock down the first building of a kind, to test destruction. Not available in normal play.
if (SK_TEST) window.HG_SK_TEST = { spawn: (perSide, types, sides) => { const b = SK.b, ks = types || SK.units.filter(k => SK.cfg.units[k].speed && !SK.cfg.units[k].vehicle); let n = 0;
    for (const sd of sides || ['P', 'E']) { const g = sd === 'P' ? 1 : -1; for (let i = 0; i < perSide; i++) { const x = -FX + 8 + (i % 12) * ((2 * FX - 16) / 11), z = g * (4 + Math.floor(i / 12) * 4); skSpawn(b, sd, ks[i % ks.length], x, z); n++; } } return n; },
  counts: () => { let men = 0, squads = 0; for (const e of SK.eng.units) if (e.alive && !e.gone && e.type !== 'hq' && !SK.cfg.units[e.type].bld) { const tp = SK.cfg.units[e.type]; squads++; men += Math.ceil(e.hp / tp.hp * tp.men - 1e-9); }
    let inst = 0, meshes = 0; scene.traverse(o => { if (o.isInstancedMesh && o.visible) { meshes++; inst += o.count; } }); return { squads, men, instancedMeshes: meshes, instances: inst }; },
  freeze: () => { SK.b.phase = 'frozen'; }, parts: () => ({ rings: [SK.ringMesh], blds: Object.values(SK.mesh) }), era: e => { setEra(e); return ERA; }, fast: (sec) => { const b = SK.b, end = SK.t + sec, t0 = performance.now(); while (b.phase === 'battle' && SK.t < end) { b.step(1 / 30); b.ev.length = 0; } return { t: SK.t, phase: b.phase, why: SK.why || null, win: b.result ? b.result.win : null, vp: { P: SK.S.P.vp, E: SK.S.E.vp }, owners: SK.pts3.map(q => q.owner), lost: { P: SK.S.P.lost, E: SK.S.E.lost }, built: { P: SK.S.P.built, E: SK.S.E.built }, ms: performance.now() - t0 }; }, place: (sd, k, x, z) => { const ok = skCanPlace(sd, k, x, z); if (ok !== true) return ok; skFinishBuilding(sd, k, x, z); return true; }, destroy: (sd, k) => { const B = SK.blds.find(x => x.sd === sd && x.k === k && x.e.alive); if (!B) return false; B.e.hp = 0; B.e.alive = false; return true; },
  buildings: () => SK.blds.filter(B => B.e.alive).map(B => ({ side: B.sd, type: B.k, x: B.e.x, z: B.e.z, hp: B.e.hp })), drawn: () => Object.fromEntries(Object.entries(SK.mesh).map(([k, m]) => [k, m.count])), screen: (x, z) => { const v = new THREE.Vector3(x, SK.b.h(x, z) + 1, z).project(camera); const r = cv.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; } };
{ const bar = document.querySelector('#map .mapbar'), btn = document.createElement('button'); btn.className = 'ib'; btn.id = 'mSkirm'; btn.textContent = 'Skirmish'; btn.title = 'Base, production and an enemy general on one field';
  bar.insertBefore(btn, $('mSet')); btn.onclick = () => skStart();
  const r0 = $('btnRestart').onclick; $('btnRestart').onclick = () => SK.on && battle === SK.b ? confirmTap($('btnRestart'), 'Restart', skStart) : r0(); }
// Read-only state for automated play-testing. It changes nothing.
window.HG_SK = () => SK.on ? { t: SK.t, phase: SK.b.phase, ended: SK.ended, why: SK.why || null, win: SK.b.result ? SK.b.result.win : null, res: { ...SK.S.P.res }, b: { ...SK.S.P.b }, building: SK.S.P.building && { ...SK.S.P.building },
  pop: skPop(SK.b, 'P'), cap: skCap('P'), pts: { P: SK.S.P.pts, E: SK.S.E.pts }, post: SK.post, units: SK.units, army: { P: SK.b.units.filter(u => u.side === 'P' && skLive(u) && !u.skHQ).length, E: SK.b.units.filter(u => u.side === 'E' && skLive(u) && !u.skHQ).length },
  ebld: { ...SK.S.E.b }, placing: SK.placing, hq: SK.S.P.hq && { x: SK.S.P.hq.x, z: SK.S.P.hq.z }, simMs: SK.simMs || 0, fog: SK.fog || null, points: SK.pts3.map(q => q.owner), outP: SK.outP || 0, reinf: { P: SK.S.P.reinf || 0, E: SK.S.E.reinf || 0 }, men: SK.b.units.filter(u => skLive(u)).length } : null;
// Read-only: draw calls and triangles for one frame of the current view.
// Read-only: the 10 proof battles of Task 2, run by the copy of tactics.js inside this page.
window.HG_PROOFS = () => HSC.cases.map(c => { const r = HT.simulate(c.scn()); return [c.id, r.winner, r.t, r.P.men, r.E.men]; });
window.HG_SK_PERF = () => { renderer.info.autoReset = false; renderer.info.reset(); drawScene(); const r = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; renderer.info.autoReset = true; return r; };
