// the live Skirmish map, built with the page's own simulation (main.html) so heights match the game exactly
const fs = require('fs'), os = require('os'), path = require('path');
const h = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8'), a = h.indexOf('const SIM=(()=>{'), tmp = path.join(os.tmpdir(), 'skmap-sim-' + process.pid + '.js');
fs.writeFileSync(tmp, h.slice(a, h.indexOf('if(typeof module', a)) + '\nmodule.exports=SIM;'); const S = require(tmp);
const cache = {};
// Task 21: point-symmetric low mounds so the ground is not flat once the (asymmetric) base roughness is off
const SYM_BUMPS = [[-20, -30], [20, 30], [24, -12], [-24, 12], [-50, 30], [50, -30]].map(([x, z]) => ({ t: 'hill', x, z, rx: 7, rz: 6, h: 1.2 }));
function skirmishLevel(era, sym) { const key = era + (sym ? 's' : ''); if (cache[key]) return cache[key]; S.setEra(era); const L = JSON.parse(JSON.stringify(S.LEVELS[0]));
  Object.assign(L, { mode: 'defense', supply: 0, waves: [[]], time: 1e7, enemy: [], fz: 44, hqz: 35, reserves: [] });
  L.terrain = [{ t: 'ridge', z: 0, w: 9, h: 6 }, { t: 'hill', x: -38, z: -20, rx: 10, rz: 9, h: 3 }, { t: 'hill', x: 38, z: 20, rx: 10, rz: 9, h: 3 }];
  L.woods = [{ x: -42, z: 8, r: 7 }, { x: 42, z: -8, r: 7 }]; L.roads = [[[0, -44], [0, 44]]]; delete L.water; delete L.etrench; delete L.ewire; delete L.epits;
  if (sym) { L.rough = 0; L.terrain.push(...SYM_BUMPS); }
  const b = new S.Battle(L, 1); return cache[key] = { name: 'skirmish-' + era, hq: { player: { x: 0, z: 35 }, enemy: { x: 0, z: -35 } }, bounds: { x: 58, z: 44 }, height: (x, z) => b.h(x, z) }; }
const POINTS = [[-36, 0], [0, 0], [36, 0]];
module.exports = { skirmishLevel, POINTS, SYM_BUMPS };
