// How the cost of one simulation step grows with the number of squads.   node grid.bench.js [previous tactics.js]
const T = require('./tactics.js'), S = require('./scenarios.js'), { runMatch } = require('./skirmish.js');
const prev = process.argv[2] ? require(require('path').resolve(process.argv[2])) : null;
const army = n => { const per = n / 2, cols = Math.ceil(Math.sqrt(per * 2.5)), out = []; for (let i = 0; i < per; i++) { const x = ((i % cols) - (cols - 1) / 2) * 3, row = Math.floor(i / cols), type = i % 9 === 8 ? 'mortar' : i % 9 === 4 ? 'mg' : 'rifle'; out.push({ side: 'P', type, x, z: 5 + row * 3.5 }, { side: 'E', type, x, z: -5 - row * 3.5 }); } return out; };
const time = (lib, n, grid) => { const steps = 12, t0 = process.hrtime.bigint(); lib.simulate({ tMax: steps * 0.1 + 0.05, endless: true, grid, units: army(n) }); return Number(process.hrtime.bigint() - t0) / 1e6 / steps; };
console.log('squads   before (ms/step)   all-pairs   grid   speed-up over before');
for (const n of [200, 500, 1000, 2000, 4000]) { const a = prev ? time(prev, n) : NaN, b = time(T, n, false), g = time(T, n, true); console.log(String(n).padStart(6) + String(a.toFixed(1)).padStart(15) + String(b.toFixed(1)).padStart(13) + String(g.toFixed(1)).padStart(8) + String((a / g).toFixed(1) + 'x').padStart(12)); }
const sig = m => m.winner + m.t + JSON.stringify(m.points) + m.units.length + m.units.reduce((s, u) => s + u.hp + u.x, 0);
let same = 0; for (let s = 1; s <= 4; s++) if (sig(runMatch({ P: { level: 'hard' }, E: { level: 'normal' }, seed: s })) === sig(runMatch({ P: { level: 'hard' }, E: { level: 'normal' }, seed: s, grid: false }))) same++;
console.log('full AI matches identical with the grid on and off: ' + same + ' of 4');
