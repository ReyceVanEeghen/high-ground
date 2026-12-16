// node side.js sym(0|1) n -> normal v normal on the live Skirmish map, n seeds per era: how often does each side win
const { runMatch3 } = require('./match3.js'), { skirmishLevel, POINTS } = require('./skmap.js');
const sym = process.argv[2] === '1', n = +(process.argv[3] || 10), out = {}; let P = 0, N = 0;
for (const era of ['ww', 'rome', 'nap', 'med']) { const lv = skirmishLevel(era, sym); let p = 0; for (let s = 1; s <= n; s++) { const r = runMatch3({ era, level: lv, P: 'normal', E: 'normal', seed: s, rules: Object.assign({ points: POINTS }, process.env.EFIRST ? { eFirst: true } : process.env.ALT ? { alternate: true } : process.env.FAIR ? { fairOrder: true, alternate: true } : {}) }); if (r.winner === 'P') p++; } out[era] = p + '/' + n; P += p; N += n; }
let mx = 0; { const lv = skirmishLevel('ww', sym); for (let x = -56; x <= 56; x += 2) for (let z = -42; z <= 42; z += 2) mx = Math.max(mx, Math.abs(lv.height(x, z) - lv.height(-x, -z))); }
console.log(sym ? 'symmetric map ' : 'current map   ', 'max mirror height diff', mx.toFixed(2), 'm | player side wins', JSON.stringify(out), 'total', P + '/' + N, Math.round(P / N * 100) + '%');
