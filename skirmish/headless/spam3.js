// node spam3.js era unit[,unit] [hold|spam] [rulesJSON] -> one-unit spam vs the hard general on the era's 15 maps, both sides
const { runMatch3 } = require('./match3.js'), LV = require('./levels.js');
const era = process.argv[2], types = process.argv[3].split(','), mode = process.argv[4] || 'hold', rules = JSON.parse(process.argv[5] || '{}'), L = LV.load(era);
for (const t of types) { let w = 0, n = 0, mins = 0; const why = {};
  for (const [i, lv] of L.entries()) for (const swap of [false, true]) { const spam = (mode === 'hold' ? 'spamhold:' : 'spam:') + t, r = runMatch3({ era, level: lv, P: swap ? 'hard' : spam, E: swap ? spam : 'hard', seed: i + 1, rules }); n++; mins += r.t / 60;
    if (r.winner === (swap ? 'E' : 'P')) { w++; why[r.reason] = (why[r.reason] || 0) + 1; } }
  console.log(JSON.stringify({ era, spam: t, mode, spamWins: w + '/' + n, pct: Math.round(w / n * 100), avgMin: +(mins / n).toFixed(1), spamWinsBy: why })); }
