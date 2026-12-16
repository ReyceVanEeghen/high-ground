// node hvn.js n [eras] -> hard vs normal on the fixed live Skirmish map (symmetric, fair order), hard alternating sides
const { runMatch3 } = require('./match3.js'), { skirmishLevel, POINTS } = require('./skmap.js');
const n = +(process.argv[2] || 10), eras = (process.argv[3] || 'ww,rome,nap,med').split(','), over = JSON.parse(process.argv[4] || '{}'); let W = 0, N = 0; const out = {};
for (const era of eras) { const lv = skirmishLevel(era, true); let w = 0; for (let s = 1; s <= n; s++) { const hp = s % 2 === 1, H = Object.assign({ level: 'hard' }, over);
  const r = runMatch3({ era, level: lv, P: hp ? H : 'normal', E: hp ? 'normal' : H, seed: s, rules: { points: POINTS, fairOrder: true, alternate: true } }); if (r.winner === (hp ? 'P' : 'E')) w++; } out[era] = w + '/' + n; W += w; N += n; }
console.log(JSON.stringify(over), 'hard beats normal on the fixed Skirmish map', JSON.stringify(out), 'total', W + '/' + N, Math.round(W / N * 100) + '%');
