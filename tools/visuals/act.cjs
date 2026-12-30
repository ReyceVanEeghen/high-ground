// film real units doing real things. node act.cjs out era scene frames stepMs dist w h ; scene is a js body run in the page: gets b, must return {at:()=>[x,z,yaw]}
const D=process.env.DIR||require('path').join(__dirname,'../..');const{start}=require('./harness.cjs');const fs=require('fs');
(async()=>{const[,,out,era,scf,nf,ms,dist='6',w='900',h='520']=process.argv;fs.mkdirSync(out,{recursive:true});const H=await start({dir:D,w:+w,h:+h});const{page,errors}=H;page.setDefaultTimeout(500000);
await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>HGV.ready,null,{polling:300});
await page.evaluate(e=>{document.getElementById('btnPlay').click();document.getElementById('title').hidden=true;HGV.lockQ=1;if(e!=='ww'){__T.setEra(e);HGV.needEras();}},era);if(era!=='ww')await page.waitForFunction(()=>HGV.eras,null,{polling:300});
await page.addStyleTag({content:'body>*:not(canvas){visibility:hidden!important}button,.pill{visibility:hidden!important}canvas{visibility:visible!important}'});
await page.evaluate(([sc,D,lv])=>{__T.startLevel(lv);HGV.setQ(1);__step(3,33);document.getElementById('dOrdX')?.click();__T.applyPlan(0);document.getElementById('btnStart').click();__T.endIntro();const b=__T.battle;b.units.splice(0);b.waves=[];
 let s0=[0,0],bs=9;for(let x=-30;x<=30;x+=3)for(let z=-24;z<=24;z+=3){let lo=9e9,hi=-9e9;for(let i=-12;i<=12;i+=3)for(const q of[-6,0,6]){const y=__T.curH(x+i,z+q);lo=Math.min(lo,y);hi=Math.max(hi,y);}let bl=0;for(let i=-10;i<=10;i+=5)if(HGV.blocked(x+i,z,3))bl++;if(hi-lo+bl<bs){bs=hi-lo+bl;s0=[x,z];}}window.SPOT=s0;
 const S=new Function('b','S0','T',sc)(b,s0,__T);window.SC=S;window.CAMP=()=>{const q=S.at(),cm=__T.camera,yaw=(q[2]||0)+(q[3]===undefined?1.57:q[3]),d=q[4]||D,x=q[0]+Math.sin(yaw)*d,z=q[1]+Math.cos(yaw)*d,g=__T.curH(q[0],q[1]);cm.position.set(x,Math.max(g,__T.curH(x,z))+(q[5]||1.7),z);cm.lookAt(q[0],g+(q[6]||1.25),q[1]);cm.fov=40;cm.near=.1;cm.updateProjectionMatrix();cm.updateMatrixWorld();};
 const u=HGV.unitsBegin;HGV.unitsBegin=()=>{CAMP();HGV.camD=12;u();};const r=__T.renderer,rr=r.render.bind(r);r.render=(s,c)=>{if(c===__T.camera)CAMP();return rr(s,c);};},[fs.readFileSync(scf,'utf8'),+dist,+(process.env.LV||3)]);
const pre=+(process.env.PRE||0);if(pre)await page.evaluate(n=>__step(n,33),pre);
for(let i=0;i<+nf;i++){await page.evaluate(m=>{const k=Math.max(1,Math.round(m/33)-1);__step(k,m/(k+1));window.__noDraw=false;__step(1,m/(k+1));window.__noDraw=true;},+ms);await page.screenshot({path:`${out}/${String(i).padStart(3,'0')}.jpg`,type:'jpeg',quality:88});}
if(process.env.EVAL)console.log(await page.evaluate(process.env.EVAL));
console.log(errors.filter(e=>!/ReadPixels|GPU stall/.test(e)).slice(0,4).join('\n').slice(0,1500));await H.close();})().catch(e=>{console.error(e);process.exit(1)});
