/* Does the picture-size controller settle quickly, hold still, climb back, and remember? A made-up machine: a frame costs a fixed part plus a part per pixel, shown on a 60 Hz screen. node tools/reliability/pace.cjs */
const {start}=require('../visuals/harness.cjs');(async()=>{const H=await start({dir:require('path').join(__dirname,'../..'),w:1324,h:900});const{page}=H;let bad=0;const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+'  '+JSON.stringify(d));if(!c)bad++;};
await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>HGV.ready,null,{polling:200,timeout:120000});
const run=(fix,px,secs,o={})=>page.evaluate(([fix,px,secs,o])=>{const D=Object.getOwnPropertyDescriptor(window,'devicePixelRatio');Object.defineProperty(window,'devicePixelRatio',{configurable:true,value:2});if(o.wipe)localStorage.removeItem('hg.auto');HGV.lockQ=0;HGV.fourK=0;
 if(!o.go&&!o.keep)HGV.setQ(0);if(!o.go||o.battle)HGV.qReset();let t=0,slow=0,ch=0,l=HGV.scale,last=0,seed=7;const s0=HGV.scale;while(t<secs*1e3){const raw=fix+px*HGV.scale*HGV.scale,rnd=(seed=seed*16807%2147483647)/2147483647,ms=Math.max(16.67,Math.ceil((raw+rnd*.6)/(o.vrr?1:16.67))*(o.vrr?1:16.67));HGV.tune(ms);t+=ms;if(ms>20)slow+=ms;if(HGV.scale!==l){l=HGV.scale;ch++;last=t;}}
 return{from:+s0.toFixed(2),to:+HGV.scale.toFixed(2),changes:ch,settled:+(last/1e3).toFixed(1),slowSecs:+(slow/1e3).toFixed(1),kept:localStorage.getItem('hg.auto')};},[fix,px,secs,o]);
let r=await run(3,9,20,{wipe:1});ok('a fast machine keeps its full picture',r.to>=.87&&r.changes<=1,r);
r=await run(4,40,60,{wipe:1});ok('a slow one settles on a size it can hold, soon',r.settled<30&&r.slowSecs<11,r);const first=r.slowSecs;
r=await page.evaluate(()=>1)&&await run(4,40,40,{});ok('it does not start below what it last held by more than a step (same visit)',r.to<.8,r);
await page.reload();await page.evaluate(()=>{window.__noDraw=true;});await page.waitForFunction(()=>HGV.ready,null,{polling:200,timeout:120000});r=await run(4,40,40,{keep:1});ok('the next visit starts near there',r.from<.88&&r.slowSecs<first,r);
r=await run(3,9,90,{go:1,battle:1});ok('and climbs back in the next battle when the machine is free again',r.to>=.87,r);
r=await run(45,1,60,{wipe:1});ok('when the picture is not what is slow, it stops trying and gives detail back',r.changes<=8&&r.to>=.6,r);
await H.close();console.log(bad?bad+' FAILED':'all pass');process.exit(bad?1:0);})();
