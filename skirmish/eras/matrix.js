'use strict';
// node matrix.js [era ...]   prints the equal-cost duel table for each era
const { ORDER, ERAS, eraConfig } = require('../engine/eras.js'), B = require('./balance.js');
for (const id of (process.argv.length > 2 ? process.argv.slice(2) : ORDER)) { const m = B.matrix(eraConfig(id), ERAS[id].field); console.log(B.print(ERAS[id].name, m, k => ERAS[id].units[k].name)); }
