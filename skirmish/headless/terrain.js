'use strict';
/**
 * High Ground: terrain reading.
 * Given only a height function, find the high ground on a map, say what it is worth in the game's own
 * combat numbers, and say which side gets there first. No randomness. Depends on tactics.js for the formulas.
 *
 *   const map = readTerrain({ height, bounds: { x: 58, z: 44 }, water });
 *   const r = findHighGround(map, { me: { x: 0, z: -35 }, enemy: { x: 0, z: 35 } });
 *   r.key        the best position on the map for this side, whoever is closer
 *   r.mine       the best worthwhile position this side reaches first with time to set up (null if none)
 *   r.lookout    the single highest spot on the map (best view; not always the best place to fight from)
 *   r.significant  false when no ground on the map is worth planning around
 *   r.positions  every candidate, best first
 */
(function (root, factory) {
  if (typeof module !== 'undefined') module.exports = factory(require('../engine/tactics.js'));
  else root.HG_TERRAIN = factory(root.HG_TACTICS);
})(this, function (T) {
  const OPTS = {
    cell: 2,            // grid spacing in world units
    footprint: 4,       // heights are averaged over this radius: a squad block, not a pebble
    approach: [8, 18],  // the ground an attacker shoots from: this far out, on the enemy's side
    sector: 45,         // degrees either side of the line to the enemy that count as "the enemy's side"
    plateau: 1.0,       // ground within this many metres of the position counts as part of it
    plateauRadius: 16,
    squadArea: 12,      // square units one squad needs
    need: 6,            // squads the position should hold
    overlook: 19,       // higher ground within this distance can shoot down onto the position
    setup: 6,           // seconds needed on the position before the enemy arrives for it to count as "mine"
    infantry: 4.5, vehicle: 4.4, waterSpeed: 0.6,
    minWorth: 0.25,     // below +25% in the firefight (about 1.7 m of height) the ground is not worth planning around
    separation: 14,     // two reported positions are at least this far apart
    edge: 4             // keep positions this far inside the map edge
  };

  /** Sample the map once. bounds = half-widths: the field runs from -x to +x and -z to +z. */
  function readTerrain({ height, bounds, water, cell = OPTS.cell, footprint = OPTS.footprint }) {
    const nx = Math.floor(2 * bounds.x / cell) + 1, nz = Math.floor(2 * bounds.z / cell) + 1, n = nx * nz;
    const h = new Float64Array(n), hs = new Float64Array(n);
    const X = i => -bounds.x + i * cell, Z = j => -bounds.z + j * cell, id = (i, j) => j * nx + i;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[id(i, j)] = height(X(i), Z(j));
    const k = Math.round(footprint / cell);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      let s = 0, c = 0;
      for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a++) { if (a * a + b * b > k * k) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; s += h[id(ii, jj)]; c++; }
      hs[id(i, j)] = s / c;
    }
    const sorted = Array.from(h).sort((a, b) => a - b);
    const pct = v => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= v) lo = m + 1; else hi = m; } return 100 * lo / n; };
    return { nx, nz, n, cell, bounds, water, h, hs, X, Z, id, pct, height,
      cellAt: (x, z) => id(T.clamp(Math.round((x + bounds.x) / cell), 0, nx - 1), T.clamp(Math.round((z + bounds.z) / cell), 0, nz - 1)) };
  }

  /** Seconds for a unit moving at `speed` to reach every cell from `from` ({x,z} or a list). Uphill is slower, water is slower. */
  function travelTime(map, from, speed, o = {}) {
    const { nx, nz, n, cell, h } = map, c = o.cfg || T.CFG, ws = o.waterSpeed === undefined ? OPTS.waterSpeed : o.waterSpeed;
    const time = new Float64Array(n).fill(Infinity), heap = [];
    const push = (t, v) => { heap.push([t, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (const p of [].concat(from)) { const v = map.cellAt(p.x, p.z); time[v] = 0; push(0, v); }
    while (heap.length) {
      const [t, v] = pop(); if (t > time[v]) continue; const i = v % nx, j = (v - i) / nx;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const w = jj * nx + ii, d = cell * Math.hypot(a, b);
        let sp = speed * T.slopeSpeed((h[w] - h[v]) / d, c); if (map.water !== undefined && h[w] < map.water) sp *= ws;
        if (o.maxDepth !== undefined && map.water !== undefined && map.water - h[w] > o.maxDepth) continue;
        const nt = t + d / sp; if (nt < time[w]) { time[w] = nt; push(nt, w); }
      }
    }
    return time;
  }

  /** Rank the high ground for the side that starts at `me` against an enemy that starts at `enemy`. */
  function findHighGround(map, { me, enemy, opts = {}, cfg = T.CFG }) {
    const o = Object.assign({}, OPTS, opts), { nx, nz, cell, hs, h, X, Z, id } = map;
    const tMe = travelTime(map, me, o.infantry, { cfg }), tEn = travelTime(map, enemy, o.infantry, { cfg });
    const tMeV = travelTime(map, me, o.vehicle, { cfg });
    const ex = [].concat(enemy).reduce((s, p) => s + p.x, 0) / [].concat(enemy).length, ez = [].concat(enemy).reduce((s, p) => s + p.z, 0) / [].concat(enemy).length;
    const cosS = Math.cos(o.sector * Math.PI / 180), R1 = Math.ceil(o.approach[1] / cell), RO = Math.ceil(o.overlook / cell), edge = Math.ceil(o.edge / cell);
    const adv = new Float64Array(map.n).fill(-Infinity);
    // height over the ground the enemy has to shoot from
    for (let j = edge; j < nz - edge; j++) for (let i = edge; i < nx - edge; i++) {
      const x = X(i), z = Z(j), dl = Math.hypot(ex - x, ez - z) || 1, ux = (ex - x) / dl, uz = (ez - z) / dl; let s = 0, c = 0;
      for (let b = -R1; b <= R1; b++) for (let a = -R1; a <= R1; a++) {
        const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const d = cell * Math.hypot(a, b); if (d < o.approach[0] || d > o.approach[1]) continue;
        if ((a * cell * ux + b * cell * uz) / d < cosS) continue; s += hs[id(ii, jj)]; c++;
      }
      if (c) adv[id(i, j)] = hs[id(i, j)] - s / c;
    }
    const out = [];
    for (let j = edge; j < nz - edge; j++) for (let i = edge; i < nx - edge; i++) {
      const v = id(i, j), a0 = adv[v]; if (!(a0 > 0)) continue; if (map.water !== undefined && h[v] < map.water) continue;
      let peak = true; const k = Math.ceil(o.separation / 2 / cell);
      for (let b = -k; b <= k && peak; b++) for (let a = -k; a <= k; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz || (!a && !b)) continue; const w = id(ii, jj); if (adv[w] > a0 || (adv[w] === a0 && w < v)) { peak = false; break; } }
      if (!peak) continue;
      // how many squads fit: connected ground within `plateau` metres of this spot
      const seen = new Set([v]), q = [v], pr = o.plateauRadius / cell; let cells = 0;
      while (q.length) { const w = q.pop(), wi = w % nx, wj = (w - wi) / nx; cells++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = wi + a, jj = wj + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const u = id(ii, jj); if (seen.has(u) || Math.hypot(ii - i, jj - j) > pr || hs[u] < hs[v] - o.plateau) continue; seen.add(u); q.push(u); } }
      const squads = Math.floor(cells * cell * cell / o.squadArea);
      let over = 0; for (let b = -RO; b <= RO; b++) for (let a = -RO; a <= RO; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz || cell * Math.hypot(a, b) > o.overlook) continue; over = Math.max(over, hs[id(ii, jj)] - hs[v]); }
      const fire = T.elevationDamage(a0, cfg), taken = T.elevationDamage(-a0, cfg), worth = fire / taken - 1;
      const run = (o.approach[0] + o.approach[1]) / 2, climb = 1 / T.slopeSpeed(a0 / run, cfg);
      const lead = tEn[v] - tMe[v];
      const score = worth * Math.min(1, squads / o.need) * (1 + 0.5 * (climb - 1)) * T.elevationDamage(-Math.max(0, over - o.plateau), cfg) * (1 + 0.002 * map.pct(h[v]));
      out.push({ x: X(i), z: Z(j), height: +h[v].toFixed(2), percentile: +map.pct(h[v]).toFixed(1), advantage: +a0.toFixed(2),
        fire: +fire.toFixed(3), taken: +taken.toFixed(3), worth: +worth.toFixed(3), range: +T.elevationRange(a0, cfg).toFixed(1), climb: +climb.toFixed(2),
        squads, overlookedBy: +over.toFixed(2), tMe: +tMe[v].toFixed(1), tEnemy: +tEn[v].toFixed(1), tVehicle: +tMeV[v].toFixed(1), lead: +lead.toFixed(1),
        first: lead >= o.setup ? 'me' : lead <= -o.setup ? 'enemy' : 'contested', facing: Math.atan2(ex - X(i), ez - Z(j)), score: +score.toFixed(4) });
    }
    out.sort((a, b) => b.score - a.score || a.z - b.z || a.x - b.x);
    const key = out[0] || null, mine = out.find(p => p.first === 'me' && p.worth >= o.minWorth) || null;
    // the single highest spot: the place for an observer, not necessarily for a firing line
    let top = -1; for (let j = edge; j < nz - edge; j++) for (let i = edge; i < nx - edge; i++) { const v = id(i, j); if (top < 0 || hs[v] > hs[top]) top = v; }
    const ti = top % nx, tj = (top - ti) / nx, lookout = { x: X(ti), z: Z(tj), height: +h[top].toFixed(2), percentile: +map.pct(h[top]).toFixed(1), tMe: +tMe[top].toFixed(1), tEnemy: +tEn[top].toFixed(1), facing: Math.atan2(ex - X(ti), ez - Z(tj)) };
    return { positions: out, key, mine, lookout, significant: !!key && key.worth >= o.minWorth, opts: o };
  }

  /** Where to stand n squads on a position: a line across the enemy's line of approach, ranks behind it. */
  function slots(pos, n, spacing = 3.2, depth = 3.5, perRank = 8) {
    const fx = Math.sin(pos.facing), fz = Math.cos(pos.facing), rx = fz, rz = -fx, cols = [0, 1, -1, 2, -2, 3, -3, 4];
    return Array.from({ length: n }, (_, i) => { const c = cols[i % perRank] * spacing, r = Math.floor(i / perRank) * depth; return { x: pos.x + rx * c - fx * r, z: pos.z + rz * c - fz * r, facing: pos.facing, face: pos.facing * 180 / Math.PI }; }); // face is in degrees, as tactics.js scenarios expect
  }

  /** Both sides at once: each side's reading plus the one position that dominates the map. */
  function readBoth(map, a, b, opts) {
    const A = findHighGround(map, { me: a, enemy: b, opts }), B = findHighGround(map, { me: b, enemy: a, opts });
    const dom = !B.key || (A.key && A.key.score >= B.key.score) ? { side: 'a', pos: A.key } : { side: 'b', pos: B.key };
    return { a: A, b: B, dominant: dom };
  }

  return { OPTS, readTerrain, travelTime, findHighGround, slots, readBoth };
});
