// lists every shader program and when it was first compiled. node progs.cjs era level seconds
const {start}=require('./harness.cjs');const era=process.argv[2]||'ww',lv=+(process.argv[3]||14),sec=+(process.argv[4]||60);
(async()=>{const H=await start({dir:require('path').join(__dirname,'..','..'),w:360,h:220}),{page}=H;page.setDefaultTimeout(400000);
try{await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>HGV.ready,null,{polling:300});
await page.evaluate(e=>{__step(2);document.getElementById('btnPlay').click();__T.setEra(e);__step(5);HGV.needEras();
 window.__seen=new Set();window.__own=()=>{const R=__T.renderer,o={};const vis=m=>{const p=R.properties.get(m),ps=p.programs?[...p.programs.values()]:p.program?[p.program]:[];for(const q of ps)(o[q.id]=o[q.id]||new Set()).add((m.name||'')+m.type+(m.map?' map':'')+(m.transparent?' tr':'')+(m.vertexColors?' vc':'')+(m.userData&&m.userData.k?' '+m.userData.k:'')+(m.customProgramCacheKey?' '+String(m.customProgramCacheKey()).slice(0,60).replace(/\s+/g,' '):''));};
  __T.scene.traverse(x=>{if(x.material)[].concat(x.material).forEach(vis);if(x.customDepthMaterial)vis(x.customDepthMaterial);});
  const r=[];for(const p of R.info.programs)if(!__seen.has(p.id)){__seen.add(p.id);r.push(p.id+' '+p.name+' | '+(o[p.id]?[...o[p.id]].join(' & ').slice(0,200):'?')+' | '+p.cacheKey.slice(-150).replace(/\s+/g,' '));}return r;};},era);
if(era!=='ww')await page.waitForFunction(()=>HGV.eras,null,{polling:300});
const draw=async t=>{const r=await page.evaluate(()=>{window.__noDraw=false;__step(1,1);window.__noDraw=true;return HGV.warmStat.late.splice(0).concat(__own());});if(r.length){console.log('== '+t+': '+r.length);for(const x of r)console.log('   '+x);}};
await page.evaluate(i=>{__T.startLevel(i);__T.endIntro();},lv);await page.evaluate(()=>{for(let i=0;i<60;i++)__step(1);});const T0=Date.now();for(let i=0;i<400;i++){const m=await page.evaluate(()=>{window.__noDraw=false;__step(1,1);window.__noDraw=true;return[HGV.warmStat.ms,HGV.warmStat.programs];});if(m[0]){console.log('warm done',m,Date.now()-T0);break;}await new Promise(r=>setTimeout(r,60));}await page.evaluate(()=>{__own();HGV.warmStat.late.length=0;});await draw('load');
await page.evaluate(()=>{__T.applyPlan(0);__step(20);});await draw('plan');await page.evaluate(()=>{document.getElementById('btnStart').click();__T.endIntro();});
for(let s=0;s<sec;s+=1){await page.evaluate(()=>{for(let i=0;i<10;i++)__step(1,50);});await draw('t '+(s*.5).toFixed(1));}
console.log('stat',await page.evaluate(()=>[HGV.warmStat.programs,HGV.warmStat.reused]));console.log('total',await page.evaluate(()=>[__T.renderer.info.programs.length,__T.battle.phase,__T.battle.t]),H.errors.slice(0,2));}catch(e){console.log(e.message.slice(0,500));}await H.close();})();
