// Build the Lab build with Skirmish mode on the tactics.js engine.   node build.mjs path/to/main/index.html [out.html]
// Injects engine/ (tactics.js, eras.js, scenarios.js, bundled) and skirmish-mode.js at the end of the interface script.
// Refuses to build if the campaign's battle simulation would change by one byte.
import fs from 'node:fs';
const here = new URL('.', import.meta.url), read = f => fs.readFileSync(new URL(f, here), 'utf8');
const src = fs.readFileSync(process.argv[2], 'utf8');
let bundle = '/* ---------- tactics.js engine for Skirmish (bundled by build.mjs) ---------- */\nconst HGM = (() => { const defs = {}, cache = {}; function require(n) { if (cache[n]) return cache[n].exports; const m = cache[n] = { exports: {} }; defs[n](m, m.exports, require); return m.exports; }\n';
for (const f of ['tactics.js', 'eras.js', 'scenarios.js', 'general3.js', 'eras-matrix.js']) bundle += `defs['./${f}'] = function (module, exports, require) {\n${read('engine/' + f)}\n};\n`;
bundle += "return { T: require('./tactics.js'), ER: require('./eras.js'), SC: require('./scenarios.js'), G3: require('./general3.js'), MX: require('./eras-matrix.js') }; })();\nconst HT = HGM.T, HER = HGM.ER, HSC = HGM.SC, HG3 = HGM.G3, HMX = HGM.MX;\n";
const i = src.lastIndexOf('})();'); if (i < 0) throw new Error('interface script end not found');
const out = src.slice(0, i) + '\n' + bundle + read('skirmish-mode.js') + '\n' + src.slice(i);
const simOf = h => { const a = h.indexOf('const SIM=(()=>{'); return h.slice(a, h.indexOf('if(typeof module', a)); };
if (simOf(out) !== simOf(src)) throw new Error('the battle simulation changed: refusing to build');
fs.writeFileSync(process.argv[3] || 'index.html', out); console.log('built', process.argv[3] || 'index.html', out.length, 'bytes; campaign simulation byte-identical');
