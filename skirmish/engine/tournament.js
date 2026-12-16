// Round-robin between difficulty levels. Every pairing is played from both ends of the field.   node tournament.js [seeds]
const { runMatch } = require('./skirmish.js');
function series(a, b, seeds, extra) {
  const r = { a: 0, b: 0, draw: 0, games: 0, reasons: {} };
  for (let s = 1; s <= seeds; s++) for (const flip of [0, 1]) {
    const m = runMatch(Object.assign({ P: flip ? b : a, E: flip ? a : b, seed: s * 7 + flip }, extra || {}));
    const w = m.winner === 'draw' ? 'draw' : (m.winner === 'P') !== !!flip ? 'a' : 'b'; r[w]++; r.games++; r.reasons[m.reason] = (r.reasons[m.reason] || 0) + 1;
  }
  return r;
}
module.exports = { series };
if (require.main === module) {
  const n = +(process.argv[2] || 12), t0 = Date.now();
  for (const [a, b] of [['normal', 'easy'], ['hard', 'easy'], ['hard', 'normal']]) { const r = series({ level: a }, { level: b }, n);
    console.log(`${a} vs ${b}: ${a} ${r.a}, ${b} ${r.b}, draws ${r.draw} of ${r.games}  (${Math.round(100 * r.a / r.games)}%)  ${JSON.stringify(r.reasons)}`); }
  console.log(((Date.now() - t0) / 1000).toFixed(1) + 's');
}
