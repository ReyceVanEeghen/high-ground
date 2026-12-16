'use strict';
// node dump.js out.json   equal-cost duel results for every era at three army sizes, for the chart
const { ORDER, ERAS, eraConfig } = require('../engine/eras.js'), B = require('./balance.js'), fs = require('fs');
const out = ORDER.map(id => {
  const E = ERAS[id], k = E.field, ms = [220, 330, 550].map(b => B.matrix(eraConfig(id), k, b));
  const res = (m, a, b) => m.beats[a].includes(b) ? 1 : m.beats[b].includes(a) ? -1 : 0;
  return { id, name: E.name, units: k.map(x => ({ key: x, name: E.units[x].name, cost: E.units[x].cost, role: E.units[x].role })),
    cells: k.map(a => k.map(b => a === b ? null : ms.map(m => res(m, a, b)))), wins: k.map(a => ms[1].beats[a].length) };
});
fs.writeFileSync(process.argv[2] || 'matrix.json', JSON.stringify(out));
