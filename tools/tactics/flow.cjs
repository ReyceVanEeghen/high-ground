// Map to battle in one click, orders on screen at deployment. node tools/tactics/flow.cjs <outdir> [era]
const{start}=require('../visuals/harness.cjs'),path=require('path'),fs=require('fs');
(async()=>{const out=process.argv[2],era=process.argv[3]||'ww';fs.mkdirSync(out,{recursive:true});const H=await start({dir:path.join(__dirname,'..','..'),w:1280,h:720}),{page}=H;let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'PASS':'FAIL',n,x===undefined?'':JSON.stringify(x));};
 const shot=async n=>{await page.evaluate(()=>{window.__noDraw=false;__step(1);window.__noDraw=true;});await page.screenshot({path:path.join(out,era+'-'+n+'.png')});};
try{page.setDefaultTimeout(240000);await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>!window.HGV||!HGV.on||HGV.ready,null,{timeout:180000,polling:300});
 await page.evaluate(e=>{__step(2);document.getElementById('btnPlay').click();__T.setEra(e);__step(30);},era);
 if(era!=='ww'){await page.evaluate(()=>HGV.on&&HGV.needEras());await page.waitForFunction(()=>!HGV.on||HGV.eras,null,{timeout:180000,polling:300});}
 await page.evaluate(()=>{const t=document.getElementById('title');t.hidden=true;__step(5);});
 await page.evaluate(()=>{document.querySelector('#mNodes .mn').click();const g=document.getElementById('qkGo');if(g&&!document.getElementById('quick').hidden)g.click();});await page.waitForFunction(()=>{__step(1);return !!__T.battle;},null,{timeout:120000,polling:200});
 const n=await page.evaluate(()=>{for(let i=0;i<6;i++)__step(2);return{hud:!document.getElementById('hud').hidden,phase:__T.battle&&__T.battle.phase,orders:!document.getElementById('dOrd').hidden,text:document.getElementById('dOrd').innerText.slice(0,80),map:!document.getElementById('map').hidden};});
 ok('one click on the map opens the battle at deployment',n.hud&&n.phase==='deploy'&&!n.map,n);ok('a brand new player gets the introduction first',await page.evaluate(()=>!document.getElementById('tut').hidden&&/1 of/.test(document.getElementById('tutStep').textContent)&&document.getElementById('dOrd').hidden));
 await page.evaluate(()=>{document.getElementById('tutSkip').click();__step(2);__T.startLevel(0);for(let i=0;i<6;i++)__step(2);});Object.assign(n,await page.evaluate(()=>({orders:!document.getElementById('dOrd').hidden,text:document.getElementById('dOrd').innerText.slice(0,80),tut:!document.getElementById('tut').hidden})));ok('skipped once, it never comes back',!n.tut);
 ok('the orders are on screen at deployment',n.orders&&/Orders/i.test(n.text),n.text);await shot('1-deploy-orders');
 const r=await page.evaluate(()=>{__T.applyPlan(0);__step(3);document.getElementById('btnStart').click();__T.endIntro();for(let i=0;i<300;i++)__step(1);const b=__T.battle;return{phase:b.phase,orders:!document.getElementById('dOrd').hidden,rout:b.units.filter(u=>u.side==='P'&&u.rout).length};});
 ok('orders card goes away once the battle starts',r.phase==='battle'&&!r.orders,r);await shot('2-battle');
 const er=H.errors.filter(e=>!/GL Driver Message/.test(e));ok('no page errors',!er.length,er.slice(0,2));}
catch(e){bad++;console.log('FAIL',e.message);}await H.close();console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0);})();
