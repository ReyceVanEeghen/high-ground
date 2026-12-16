// Prints the numbers quoted in the AI document.   node evidence.js
const { runMatch } = require('./skirmish.js'), { series } = require('./tournament.js'), { LEVELS } = require('./general.js');
const N = +(process.argv[2] || 12), pct = (a, n) => Math.round(100 * a / n) + '%';
console.log('TOURNAMENT (' + 2 * N + ' games per pairing, each pairing from both ends)');
for (const [a, b] of [['normal', 'easy'], ['hard', 'easy'], ['hard', 'normal']]) { const r = series({ level: a }, { level: b }, N); console.log(`  ${a} beats ${b} ${r.a} of ${r.games} (${pct(r.a, r.games)}), draws ${r.draw}, ${JSON.stringify(r.reasons)}`); }
console.log('HIGH GROUND (normal general with and without it, annihilation rule so ridge points cannot decide)');
{ const r = series({ level: 'normal' }, { level: 'normal', over: { useHighGround: false } }, N, { victory: 'annihilation' }); console.log(`  uses the ridge: wins ${r.a} of ${r.games} (${pct(r.a, r.games)}), draws ${r.draw}`);
  let a = 0, b = 0, fa = 0, n = 0; for (let s = 1; s <= N; s++) { const m = runMatch({ P: { level: 'normal' }, E: { level: 'normal', over: { useHighGround: false } }, seed: s * 7, victory: 'annihilation' }); a += m.stats.P.crestShare; b += m.stats.E.crestShare; if (m.stats.P.firstCrest !== null) { fa += m.stats.P.firstCrest; n++; } }
  console.log(`  share of field squads on ground 6+ high, 60-180s: with ${(a / N).toFixed(2)}, without ${(b / N).toFixed(2)}; first two squads on the crest at ${Math.round(fa / n)}s on average`); }
{ let fa = 0, fb = 0, sa = 0, sb = 0, pa = 0, pb = 0, first = 0, g = 0; for (let s = 1; s <= N; s++) for (const flip of [0, 1]) { const m = runMatch({ P: { level: flip ? 'easy' : 'normal' }, E: { level: flip ? 'normal' : 'easy' }, seed: s * 7 + flip }), a = flip ? 'E' : 'P', b = flip ? 'P' : 'E'; g++;
    const A = m.stats[a], B = m.stats[b]; fa += A.firstCrest === null ? 480 : A.firstCrest; fb += B.firstCrest === null ? 480 : B.firstCrest; sa += A.crestShare; sb += B.crestShare; pa += m.points[a]; pb += m.points[b]; if ((A.firstCrest ?? 999) < (B.firstCrest ?? 999)) first++; }
  console.log(`  against easy: normal is first onto the crest in ${first} of ${g} matches (mean ${Math.round(fa / g)}s against ${Math.round(fb / g)}s); share of field squads on high ground 60-180s ${(sa / g).toFixed(2)} against ${(sb / g).toFixed(2)}; ridge points ${Math.round(pa / g)} against ${Math.round(pb / g)} per match`); }
console.log('RETREAT (normal general with and without withdrawing shaken squads)');
{ const r = series({ level: 'normal' }, { level: 'normal', over: { retreatM: 0 } }, N); console.log(`  withdraws: wins ${r.a} of ${r.games} (${pct(r.a, r.games)}), draws ${r.draw}`);
  let w = 0, ret = 0, sa = 0, sb = 0, ba = 0, bb = 0, la = 0, lb = 0, mSum = 0; for (let s = 1; s <= N; s++) for (const flip of [0, 1]) { const A = { level: 'normal' }, B = { level: 'normal', over: { retreatM: 0 } }, m = runMatch({ P: flip ? B : A, E: flip ? A : B, seed: s * 7 + flip }), ka = flip ? 'E' : 'P', kb = flip ? 'P' : 'E';
    const W = m.log[ka].filter(e => e.k === 'withdraw'); w += W.length; ret += m.log[ka].filter(e => e.k === 'return').length; mSum += W.reduce((x, e) => x + e.M, 0);
    const built = st => Object.values(st.built).reduce((x, y) => x + y, 0) + 2; sa += m.stats[ka].shattered; sb += m.stats[kb].shattered; ba += built(m.stats[ka]); bb += built(m.stats[kb]); la += m.stats[ka].routs; lb += m.stats[kb].routs; }
  console.log(`  withdraw orders ${w}, mean morale at the order ${(mSum / w).toFixed(0)}, returned to the line ${ret} (${pct(ret, w)})`);
  console.log(`  squads shattered per 100 fielded: with ${(100 * sa / ba).toFixed(1)}, without ${(100 * sb / bb).toFixed(1)}; routs per 100 fielded: with ${(100 * la / ba).toFixed(1)}, without ${(100 * lb / bb).toFixed(1)}`); }
console.log('ADAPTATION (anti-tank guns the normal general trains)');
{ let a = 0, b = 0; for (let s = 1; s <= N; s++) { a += runMatch({ P: { level: 'normal' }, E: { level: 'easy', over: { buildOrder: ['barracks', 'depot', 'factory', 'depot'] } }, seed: s }).stats.P.built.at || 0; b += runMatch({ P: { level: 'normal' }, E: { level: 'easy', over: { factoryAt: 0 } }, seed: s }).stats.P.built.at || 0; }
  console.log(`  against an enemy with an early factory ${(a / N).toFixed(1)} per match, against one with no factory ${(b / N).toFixed(1)}`); }
console.log('PUSHES (army at the moment a hard general orders the push on the enemy base)');
{ let n = 0, sup = 0, sq = 0, min = 99; for (let s = 1; s <= N; s++) { const m = runMatch({ P: { level: 'hard' }, E: { level: 'normal' }, seed: s }); for (const e of m.log.P) if (e.k === 'posture' && e.to === 'push') { n++; const c = e.comp, k = Object.values(c).reduce((x, y) => x + y, 0); sq += k; min = Math.min(min, k); if ((c.mg || 0) + (c.mortar || 0) > 0) sup++; } }
  console.log(`  ${n} pushes, ${sup} with a machine gun or mortar, ${(sq / Math.max(1, n)).toFixed(1)} squads on average, smallest ${min}`); }
console.log('CADENCE', JSON.stringify(Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, { strategic: v.strategic, tactical: v.tactical, orders: v.orders }]))));
