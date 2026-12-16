'use strict';
// The terrain of the game's levels. levels.json is a copy of each level's terrain data, taken read-only from the game
// by extract-levels.js; height() below is the game's own height formula.
const fs = require('fs'), path = require('path');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The game's heightFn(L): gentle rolling ground plus the hills, ridges and slopes the level lists. */
function heightOf(L) {
  const F = L.terrain, R = L.rough === undefined ? 1 : L.rough;
  return (x, z) => {
    let y = R * (.4 * Math.sin(x * .21 + 1.3) * Math.cos(z * .17) + .25 * Math.sin(x * .07 - z * .11) + .16 * Math.sin(x * .53 + z * .41) + .1 * Math.cos(x * .9 - z * .77));
    for (const f of F) {
      if (f.t === 'hill') { const dx = (x - f.x) / f.rx, dz = (z - f.z) / f.rz; y += f.h * Math.exp(-(dx * dx + dz * dz)); }
      else if (f.t === 'ridge') { const dz = (z - f.z) / f.w; y += f.h * Math.exp(-dz * dz); }
      else if (f.t === 'ridgeX') { const dx = (x - f.x) / f.w; y += f.h * Math.exp(-dx * dx); }
      else if (f.t === 'slope') { const s = clamp((z - f.z0) / (f.z1 - f.z0), 0, 1); y += f.h * s * s * (3 - 2 * s); }
    }
    return y;
  };
}

const ERAS = ['ww', 'rome', 'nap', 'med']; // WWII, Roman, Napoleonic, Knights (the game's 'med' era). No sci-fi.
function load(era = 'ww', file = path.join(__dirname, 'levels.json')) {
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!all[era]) throw new Error('no such era: ' + era);
  return all[era].map(L => ({ id: L.id, name: L.name, mode: L.mode, height: heightOf(L), bounds: { x: L.fx, z: L.fz }, water: L.water,
    hq: { player: { x: 0, z: L.hqz }, enemy: { x: 0, z: -L.hqz } }, features: L.terrain, raw: L }));
}

/** Is (x,z) on a piece of raised ground the level designer placed? Returns the tallest such feature or null. */
function onFeature(level, x, z) {
  let best = null;
  for (const f of level.features) {
    if (!(f.h > 0)) continue; let on = false;
    if (f.t === 'hill') on = ((x - f.x) / f.rx) ** 2 + ((z - f.z) / f.rz) ** 2 <= 1;
    else if (f.t === 'ridge') on = Math.abs(z - f.z) <= f.w;
    else if (f.t === 'ridgeX') on = Math.abs(x - f.x) <= f.w;
    else if (f.t === 'slope') on = (z - f.z0) / (f.z1 - f.z0) >= 0.5; // the upper half of the slope, or the plateau above it
    if (on && (!best || f.h > best.h)) best = f;
  }
  return best;
}

module.exports = { ERAS, load, heightOf, onFeature };
