// node tour3.js era [rulesJSON]  -> pacing and results over the era's 15 maps: hard-hard, normal-normal, hard-normal both ways
const { runMatch3 } = require('./match3.js'), LV = require('./levels.js');
const era = process.argv[2] || 'ww', rules = JSON.parse(process.argv[3] || '{}'), L = LV.load(era), out = { era, n: 0, mins: [], reasons: {}, hardVsNormal: [0, 0], errors: 0 };
for (const [i, lv] of L.entries()) for (const [P, E] of [['hard', 'hard'], ['normal', 'normal'], ['hard', 'normal'], ['normal', 'hard']]) {
  try { const r = runMatch3({ era, level: lv, P, E, seed: i + 1, rules }); out.n++; out.mins.push(r.t / 60); out.reasons[r.reason] = (out.reasons[r.reason] || 0) + 1;
    if (P !== E) { out.hardVsNormal[1]++; if (r.winner === (P === 'hard' ? 'P' : 'E')) out.hardVsNormal[0]++; } } catch (e) { out.errors++; if (out.errors < 3) console.error(e.stack.split('\n').slice(0, 3).join(' ')); } }
const m = out.mins, avg = m.reduce((a, b) => a + b, 0) / m.length, s = m.slice().sort((a, b) => a - b);
console.log(JSON.stringify({ era, matches: out.n, avgMin: +avg.toFixed(1), medianMin: +s[s.length >> 1].toFixed(1), under5: m.filter(x => x < 5).length, reasons: out.reasons, hardBeatsNormal: out.hardVsNormal.join('/'), errors: out.errors }));
