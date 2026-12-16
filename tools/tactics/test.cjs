// Tactics lane tests. node --test tools/tactics/test.cjs
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(process.env.HTML||path.join(__dirname,'..','..','index.html'),'utf8');
const fn=n=>{const i=html.indexOf('function '+n+'(');assert.ok(i>0,n+' missing');return html.slice(i,html.indexOf('\nfunction ',i+10));};
test('move orders are silent; attack, follow and re-form still sound',()=>{
  assert.doesNotMatch(fn('orderMove'),/snd\(/);
  assert.match(fn('orderAttack'),/snd\('place'\)/);
  assert.match(fn('orderFollow'),/snd\('place'\)/);
  assert.match(fn('reformArmy'),/snd\('place'\)/);
});
module.exports={html,fn};
