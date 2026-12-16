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
const{load}=require('../balance/camp.cjs');
const sim=()=>{const{SIM}=load();SIM.setEra('nap');const b=new SIM.Battle(SIM.LEVELS[0],7);b.start();for(const u of [...b.units])if(u.type!=='hq'&&u.side&&SIM.T[u.type]&&SIM.T[u.type].speed>0)u.alive=false;return{SIM,b};};
test('a broken unit swerves round the enemy between it and its flag',()=>{const{b}=sim();
  const u=b.add('P','rifle',0,-10),e=b.add('E','rifle',0,-2);e.order='hold';e.post={x:0,z:-2};e.dest=null;
  u.mor=5;u.rout=true;let closest=1e9;for(let i=0;i<120;i++){b.step(1/15);b.ev.length=0;e.x=0;e.z=-2;closest=Math.min(closest,Math.hypot(u.x-e.x,u.z-e.z));}
  assert.ok(u.z>-2,'got past the enemy towards its flag ('+u.z.toFixed(1)+')');assert.ok(closest>3.5,'kept clear of the enemy (closest '+closest.toFixed(1)+')');});
test('a unit rallies facing the enemy, not the way it ran',()=>{const{b}=sim();
  const hz=(b.L.hqz||35)-5,u=b.add('P','rifle',0,hz-1);b.add('E','rifle',0,-30);u.rout=true;u.mor=60;u.face=0;b.step(1/15);
  assert.equal(u.rout,false);assert.ok(Math.cos(u.face)<-.5,'faces -z towards the enemy (face '+u.face.toFixed(2)+')');});
test('no rally while an enemy is within reach, away from the flag',()=>{const{b}=sim();
  const u=b.add('P','rifle',0,0);const e=b.add('E','cav',3,-3);u.rout=true;u.mor=70;b.step(1/15);assert.equal(u.rout,true);});
