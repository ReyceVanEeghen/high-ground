// Stills from the real page. node tools/tactics/look.cjs <outdir> <era> <level> <sec,sec,...>   picks the camera onto squares or the fighting; SEL=1 selects all troops first
const{start}=require('../visuals/harness.cjs'),path=require('path'),fs=require('fs');
(async()=>{const[,,out,era,lv,secs]=process.argv,E=process.env;fs.mkdirSync(out,{recursive:true});const H=await start({dir:path.join(__dirname,'..','..'),w:+(E.W||1280),h:+(E.HH||720)}),{page}=H;let bad=0;
try{page.setDefaultTimeout(240000);await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>!window.HGV||!HGV.on||HGV.ready,null,{timeout:180000,polling:300});
 await page.evaluate(e=>__T.setEra(e),era);await page.evaluate(()=>window.HGV&&HGV.on&&HGV.needEras&&HGV.needEras());await page.waitForFunction(()=>!window.HGV||!HGV.on||HGV.eras,null,{timeout:180000,polling:300});
 await page.evaluate(i=>{const t=document.getElementById('title');if(t)t.hidden=true;__step(2);__T.startLevel(i);__step(2);__T.applyPlan(0);__step(3);document.getElementById('btnStart').click();__T.endIntro();},+lv);
 let t=0;for(const s of secs.split(',').map(Number)){const n=Math.round((s-t)*30);for(let k=0;k<n;k+=300)await page.evaluate(m=>__step(m),Math.min(300,n-k));t=s;
  const info=await page.evaluate(sel=>{const b=__T.battle;if(!b)return{};if(sel){const a=document.querySelector('[data-g="all"]');if(a)a.click();}
   const sq=b.units.filter(u=>u.alive&&u.form==='square'),fr=b.units.filter(u=>u.alive&&u.type!=='mine'&&u.type!=='hq');const f=sq[0]||fr.find(u=>u.firing)||fr[0];
   if(f){__T.cam.tx=f.x;__T.cam.tz=f.z+4;__T.cam.dist=34;__T.cam.pitch=.62;Object.assign(__T.cs,{tx:__T.cam.tx,tz:__T.cam.tz,dist:34,pitch:.62});}
   const by={};for(const u of fr){const k=u.side+':'+(u.form||'-');by[k]=(by[k]||0)+1;}return{t:b.t.toFixed(1),phase:b.phase,forms:by,rout:fr.filter(u=>u.rout).length};},E.SEL==='1');
  await page.evaluate(()=>{__step(1);window.__noDraw=false;__step(1);window.__noDraw=true;});const f=path.join(out,era+'-L'+lv+'-'+s+'s.png');await page.screenshot({path:f});console.log(f,JSON.stringify(info));}
 const er=H.errors.filter(e=>!/GL Driver Message/.test(e));if(er.length){bad=1;console.log('ERRORS',er.slice(0,5).join('\n'));}else console.log('page errors: 0');}
catch(e){bad=1;console.log('FAIL',e.message);}await H.close();process.exit(bad);})();
