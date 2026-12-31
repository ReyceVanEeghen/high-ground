// Starts a battle of the modern war for a check. level 0..3
const{start}=require('../visuals/harness.cjs'),path=require('path');
module.exports=async(level=0,o={})=>{const H=await start({dir:process.env.DIR||path.join(__dirname,'../..'),w:960,h:540,...o}),{page}=H;page.setDefaultTimeout(600000);await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>HGV.ready,null,{polling:300});
await page.evaluate(()=>{document.getElementById('btnPlay').click();document.getElementById('title').hidden=true;HGV.lockQ=1;__T.setEra('mod');});
const r=await page.evaluate(({l,q})=>{__T.setEra('mod');__T.startLevel(l);HGV.setQ(q);__step(3,33);document.getElementById('dOrdX')?.click();__T.applyPlan&&__T.applyPlan(0);document.getElementById('btnStart').click();__T.endIntro();__step(5,33);const b=__T.battle;return{name:b.L.name,phase:b.phase,units:b.units.length,lines:!!b.ln,nets:HGV.nets.length,q:HGV.q};},{l:level,q:o.q===undefined?1:o.q});return{...H,info:r};};
