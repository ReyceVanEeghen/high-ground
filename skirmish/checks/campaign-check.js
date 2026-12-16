// Every campaign level, both builds: the same deployment, 60 seconds of battle, compare the full unit state.   node campaign-check.js a.html b.html
const fs = require('fs'), path = require('path'), os = require('os');
function sim(file) { const h = fs.readFileSync(file, 'utf8'), a = h.indexOf('const SIM=(()=>{'), s = h.slice(a, h.indexOf('if(typeof module', a)) + '\nmodule.exports=SIM;';
  const tmp = path.join(os.tmpdir(), 'cc-' + path.basename(file) + '-' + process.pid + '.js'); fs.writeFileSync(tmp, s); return require(tmp); }
function play(S) { const out = {};
  for (const era of ['ww', 'rome', 'nap', 'med']) { S.setEra(era);
    S.LEVELS.forEach((L, i) => { const b = new S.Battle(L, 7), types = L.units.filter(t => S.T[t] && !['mine', 'pit', 'para'].includes(t)); let k = 0;
      for (let z = S.HQZ - 24; z < S.FZ - 6; z += 6) for (let x = -40; x <= 40; x += 8) { const t = types[k++ % types.length]; if (b.supply >= S.T[t].cost) b.place(t, x, z); }
      b.start(); for (let n = 0; n < 60 * 30 && b.phase === 'battle'; n++) b.step(1 / 30);
      out[era + ' ' + (i + 1) + ' ' + L.name] = JSON.stringify([b.phase, b.result, +b.t.toFixed(3), b.units.map(u => [u.id, u.type, u.side, +u.x.toFixed(4), +u.z.toFixed(4), +u.hp.toFixed(4), u.alive])]); }); }
  return out; }
const A = play(sim(process.argv[2])), B = play(sim(process.argv[3])), keys = Object.keys(A);
const same = keys.filter(k => A[k] === B[k]).length, ended = keys.filter(k => JSON.parse(A[k])[0] === 'over').length;
console.log(`campaign levels played: ${keys.length} (WWII, Rome, Napoleonic, Knights); identical in both builds: ${same}; finished inside 60 s: ${ended}`);
if (same !== keys.length) console.log('DIFFERENT:', keys.filter(k => A[k] !== B[k]).join(', '));
