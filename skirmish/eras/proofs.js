'use strict';
// The ten Task 2 proof battles, refought with each era's own units. A proof "holds" when switching the tactics
// system off changes who wins. Units are swapped by role: rifle -> line, mg -> support, cav -> fast, at -> breaker, tank -> heavy.
const T = require('../engine/tactics.js'), S = require('../engine/scenarios.js'), { ORDER, ERAS, eraConfig } = require('../engine/eras.js');
const ROLE = { rifle: 'line', mg: 'support', cav: 'fast', at: 'breaker', tank: 'heavy' };

function eraProofs(id) {
  const E = ERAS[id], swap = t => E.roles[ROLE[t]] && E.roles[ROLE[t]][0];
  return S.cases.map(c => {
    const scn = () => { const s = c.scn(); s.units = s.units.map(u => Object.assign({}, u, { type: swap(u.type) })); return s; };
    if (scn().units.some(u => !u.type)) return { id: c.id, system: c.system, holds: null };
    const on = T.simulate(scn(), eraConfig(id)), off = T.simulate(scn(), eraConfig(id, { on: { [c.system]: false } }));
    const w = r => (r.decided || r.winner === 'draw' ? r.winner : 'undecided'), men = r => r.P.men - r.E.men;
    return { id: c.id, system: c.system, on: w(on), off: w(off), holds: w(on) !== w(off), shift: men(on) - men(off), units: [...new Set(scn().units.map(u => E.units[u.type].name))] };
  });
}
module.exports = { eraProofs };
if (require.main === module) for (const id of ORDER) {
  const r = eraProofs(id); console.log(`${ERAS[id].name}: ${r.filter(x => x.holds).length} of ${r.filter(x => x.holds !== null).length} proofs change the winner`);
  for (const x of r) console.log('  ' + x.id.padEnd(28) + (x.holds === null ? 'no such unit in this era' : `${x.holds ? 'changes' : 'same   '}  on: ${String(x.on).padEnd(10)} off: ${String(x.off).padEnd(10)} men shift ${String(x.shift).padStart(4)}  (${x.units.join(' v ')})`));
}
