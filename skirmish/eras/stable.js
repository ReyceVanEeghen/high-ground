const { ORDER, ERAS, eraConfig } = require('../engine/eras.js'), B = require('./balance.js');
const budgets = (process.argv[3] || '220,330,550').split(',').map(Number);
for (const id of (process.argv[2] ? process.argv[2].split(',') : ORDER)) {
  const E = ERAS[id], ms = budgets.map(b => B.matrix(eraConfig(id), E.field, b)), k = E.field, nm = x => E.units[x].name;
  console.log(`== ${E.name}`);
  for (const [i, m] of ms.entries()) console.log(`  budget ${budgets[i]}: no counter [${m.noCounter.map(nm)}] dominant [${m.dominant.map(nm)}] beats nothing [${m.beatsNothing.map(nm)}] wins ${k.map(x => m.beats[x].length).join(' ')}`);
  let flips = [];
  for (let a = 0; a < k.length; a++) for (let b = a + 1; b < k.length; b++) { const r = ms.map(m => m.beats[k[a]].includes(k[b]) ? 'W' : m.beats[k[b]].includes(k[a]) ? 'L' : '='); if (new Set(r).size > 1) flips.push(`${nm(k[a])} v ${nm(k[b])}: ${r.join('')}`); }
  console.log('  changes with budget: ' + (flips.join(' | ') || 'none'));
}
