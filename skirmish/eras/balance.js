'use strict';
// Equal-cost duels: every unit of a roster against every other, same money on each side.
const T = require('../engine/tactics.js');

/** n units of `type` for `side` in ranks of 8, front rank at z. Mobile units get `order`; fixed ones hold. */
function block(cfg, side, type, n, z, order) {
  const tp = cfg.units[type], back = side === 'P' ? 1 : -1, cols = Math.max(Math.min(8, n), Math.ceil(n / 2)); // never more than two ranks deep
  return Array.from({ length: n }, (_, i) => ({ side, type, x: ((i % cols) - (cols - 1) / 2) * 3.5, z: z + back * Math.floor(i / cols) * 4, order: tp.speed > 0 ? order : 'hold' }));
}
/** How many of X and of Y to field so both sides spend the same (within 4% where the prices allow), close to `budget`. */
function counts(cfg, X, Y, budget) {
  const cx = cfg.units[X].cost, cy = cfg.units[Y].cost; let best = null;
  for (let nx = 1; nx <= Math.ceil(1.4 * budget / cx); nx++) {
    const ny = Math.max(1, Math.round(nx * cx / cy)), a = nx * cx, b = ny * cy, gap = Math.abs(a - b) / Math.max(a, b);
    const score = (gap > 0.04 ? 10 * gap : 0) + Math.abs((a + b) / 2 - budget) / budget;
    if (!best || score < best.score) best = { nx, ny, spendX: a, spendY: b, gap, score };
  }
  return best;
}

/** One fight. mode: 'meet' (both advance), 'xHolds', 'yHolds'. Returns 'X', 'Y' or 'draw' plus the men left. */
function fight(cfg, X, Y, budget, mode, gap = 40) {
  const { nx, ny, spendX, spendY } = counts(cfg, X, Y, budget);
  const r = T.simulate({ dt: 0.2, tMax: 150, units: [...block(cfg, 'P', X, nx, gap / 2, mode === 'xHolds' ? 'hold' : 'advance'), ...block(cfg, 'E', Y, ny, -gap / 2, mode === 'yHolds' ? 'hold' : 'advance')] }, cfg);
  return { winner: r.winner === 'P' ? 'X' : r.winner === 'E' ? 'Y' : 'draw', nx, ny, spendX, spendY, x: r.P, y: r.E, t: r.t };
}
/** Best of three (meeting, X defending, Y defending). */
function duel(cfg, X, Y, budget = 330) {
  let x = 0, y = 0; const runs = ['meet', 'xHolds', 'yHolds'].map(m => { const f = fight(cfg, X, Y, budget, m); if (f.winner === 'X') x++; else if (f.winner === 'Y') y++; return f.winner; });
  return { winner: x >= 2 ? X : y >= 2 ? Y : null, x, y, runs };
}
/** Everyone against everyone. */
function matrix(cfg, keys, budget = 330) {
  const beats = Object.fromEntries(keys.map(k => [k, []])), losesTo = Object.fromEntries(keys.map(k => [k, []])), cell = {};
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const d = duel(cfg, keys[i], keys[j], budget); cell[keys[i] + '>' + keys[j]] = d;
    if (d.winner) { const l = d.winner === keys[i] ? keys[j] : keys[i]; beats[d.winner].push(l); losesTo[l].push(d.winner); }
  }
  return { keys, beats, losesTo, cell, budget,
    noCounter: keys.filter(k => !losesTo[k].length), dominant: keys.filter(k => beats[k].length === keys.length - 1), beatsNothing: keys.filter(k => !beats[k].length) };
}
function print(name, m, label = k => k) {
  const w = Math.max(...m.keys.map(k => label(k).length)) + 2; let s = `${name}: equal-cost duels, ${m.budget} per side, best of three\n` + ''.padEnd(w) + m.keys.map(k => label(k).slice(0, 7).padStart(8)).join('') + '   wins\n';
  for (const a of m.keys) s += label(a).padEnd(w) + m.keys.map(b => a === b ? '       .' : (m.beats[a].includes(b) ? 'W' : m.beats[b].includes(a) ? 'L' : '=').padStart(8)).join('') + '   ' + m.beats[a].length + '\n';
  s += `no counter: ${m.noCounter.map(label).join(', ') || 'none'} | beats everything: ${m.dominant.map(label).join(', ') || 'none'} | beats nothing: ${m.beatsNothing.map(label).join(', ') || 'none'}\n`;
  return s;
}
module.exports = { block, counts, fight, duel, matrix, print };
