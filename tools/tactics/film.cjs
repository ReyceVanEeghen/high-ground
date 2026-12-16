// Films a battle in the real page by stepping its clock. node tools/tactics/film.cjs <outdir> <era> <level> <seconds> [startSec]   W,HH size; FPS (default 12)
const{start}=require('../visuals/harness.cjs'),path=require('path'),fs=require('fs');
(async()=>{const[,,out,era,lv,secs,s0]=process.argv,E=process.env,fps=+(E.FPS||12);fs.mkdirSync(out,{recursive:true});const H=await start({dir:path.join(__dirname,'..','..'),w:+(E.W||960),h:+(E.HH||540)}),{page}=H;
try{page.setDefaultTimeout(240000);await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>!window.HGV||!HGV.on||HGV.ready,null,{timeout:180000,polling:300});
 await page.evaluate(e=>__T.setEra(e),era);await page.evaluate(()=>window.HGV&&HGV.on&&HGV.needEras&&HGV.needEras());await page.waitForFunction(()=>!window.HGV||!HGV.on||HGV.eras,null,{timeout:180000,polling:300});
 await page.evaluate(i=>{const t=document.getElementById('title');if(t)t.hidden=true;__step(2);__T.startLevel(i);__step(2);__T.applyPlan(0);__step(3);document.getElementById('btnStart').click();__T.endIntro();
  const c=document.createElement('div');c.id='cap';c.style.cssText='position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:99;background:rgba(10,18,26,.82);color:#f3ead2;font:600 14px/1.35 Inter,sans-serif;padding:6px 12px;border-radius:8px;border:1px solid #c9a24a;text-align:center;white-space:nowrap';document.body.appendChild(c);
  window.__fc={x:0,z:0,y:0};window.__film=()=>{const b=__T.battle;if(!b)return'';const u=b.units.filter(q=>q.alive&&q.type!=='mine'&&q.type!=='hq'&&q.hp);let best=null,bs=-1;
   for(const a of u){let sc=0;for(const q of u)if(Math.hypot(q.x-a.x,q.z-a.z)<14)sc+=(q.side!==a.side?2:1)+(q.form==='square'?4:0)+(q.rout?3:0)+(q.type==='cav'&&q.moving?3:0)+(q.firing?1:0);if(sc>bs){bs=sc;best=a;}}
   const f=__fc;if(best){f.x+=(best.x-f.x)*.05;f.z+=(best.z-f.z)*.05;}f.y+=.0025;const C=__T.cam,S=__T.cs;Object.assign(C,{tx:f.x,tz:f.z+3,dist:38,pitch:.6,yaw:Math.sin(f.y)*.35});Object.assign(S,{tx:C.tx,tz:C.tz,dist:38,pitch:.6,yaw:C.yaw});
   const n=k=>u.filter(k).length,sq=n(q=>q.form==='square'),co=n(q=>q.form==='column'),rt=n(q=>q.rout);
   c.textContent='French (blue) against British (red)  ·  '+sq+' in square, '+co+' in column  ·  '+rt+' broken and falling back  ·  t '+b.t.toFixed(0)+'s';return c.textContent;};},+lv);
 const pre=Math.round(+(s0||0)*30);for(let k=0;k<pre;k+=300)await page.evaluate(m=>__step(m),Math.min(300,pre-k));
 const N=Math.round(+secs*fps),per=+(E.PER||Math.round(30/fps));let last='';
 for(let i=0;i<N;i++){last=await page.evaluate(p=>{for(let j=0;j<p;j++){__step(1);__film();}window.__noDraw=false;__step(1);window.__noDraw=true;return __film();},per);
  await page.screenshot({path:path.join(out,'f'+String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:82});if(i%24===0)console.log(i,'/',N,last);}
 const er=H.errors.filter(e=>!/GL Driver Message/.test(e));console.log('page errors:',er.length,er.slice(0,3).join('\n'));}
catch(e){console.log('FAIL',e.message);}await H.close();})();
