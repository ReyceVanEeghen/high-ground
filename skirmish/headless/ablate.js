// node ablate.js '<overrides for hard>' [eras] -> hard(with overrides) vs normal on every map of each era, both sides
const { runMatch3 } = require('./match3.js'), LV = require('./levels.js');
const over = JSON.parse(process.argv[2] || '{}'), eras = (process.argv[3] || 'ww,rome,nap,med').split(','), opp = process.argv[4] || 'normal'; let W = 0, N = 0; const per = {};
for (const era of eras) { let w = 0, n = 0; for (const [i, lv] of LV.load(era).entries()) for (const swap of [0, 1]) { const H = Object.assign({ level: 'hard' }, over), r = runMatch3({ era, level: lv, P: swap ? opp : H, E: swap ? H : opp, seed: i + 1 }); n++; if (r.winner === (swap ? 'E' : 'P')) w++; } per[era] = w + '/' + n; W += w; N += n; }
console.log(JSON.stringify(over).padEnd(60), JSON.stringify(per), 'total', W + '/' + N, Math.round(W / N * 100) + '%');
