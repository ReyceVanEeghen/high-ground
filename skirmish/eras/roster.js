'use strict';
// node roster.js   prints each era's roster as a table (markdown)
const { ORDER, ERAS } = require('../engine/eras.js'), B = require('./balance.js'), { eraConfig } = require('./eras.js');
for (const id of ORDER) {
  const E = ERAS[id], m = B.matrix(eraConfig(id), E.field, 330), L = E.labels;
  console.log(`### ${E.name}\n\nResources: ${L.manpower}, ${L.steel}, ${L.fuel}. Buildings: ${L.hq}, ${L.barracks}, ${L.factory}, ${L.depot}.\n`);
  console.log(`| Unit | Job | Target class | Weapon class | Cost | ${L.manpower} / ${L.steel} / ${L.fuel} | Beats at equal cost | Loses to |\n|---|---|---|---|---|---|---|---|`);
  for (const k of Object.keys(E.units)) { const u = E.units[k], f = E.field.includes(k);
    console.log(`| ${u.name} | ${u.role} | ${u.cls} | ${u.wpn} | ${u.cost} | ${u.price.manpower} / ${u.price.steel} / ${u.price.fuel} | ${f ? m.beats[k].map(x => E.units[x].name).join(', ') : 'structure'} | ${f ? m.losesTo[k].map(x => E.units[x].name).join(', ') : ''} |`); }
  console.log('');
}
