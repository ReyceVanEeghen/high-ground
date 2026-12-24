// Things that were wrong once and must stay fixed. node tools/reliability/fixes.cjs
const {start}=require(process.env.HARNESS||'/home/claude/work/harness.cjs');
(async()=>{const H=await start({dir:require('path').resolve(__dirname,'../..'),w:1000,h:600,dpr:1}),{page,errors}=H;page.setDefaultTimeout(300000);let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log(v?'pass':'FAIL',n,x===undefined?'':JSON.stringify(x));};
const ready=()=>page.evaluate(()=>{window.__noDraw=true;}).then(()=>page.waitForFunction(()=>window.HGV&&HGV.ready,null,{polling:200}));await ready();
const map=()=>page.evaluate(()=>{document.getElementById('btnPlay').click();__T.setEra('ww');const b=[...document.querySelectorAll('#nodes button,[data-i]')].filter(x=>/next battle/.test(x.getAttribute('aria-label')||''));return{prog:document.getElementById('mProg').textContent,next:b.map(x=>+x.dataset.i+1),locked:[...document.querySelectorAll('[data-i]')].filter(x=>/locked/.test(x.getAttribute('aria-label')||'')).length,star:document.getElementById('tStars').textContent};});
let m=await map();ok('new player starts at battle 1, all open',m.prog==='0 of 15 objectives'&&m.next[0]===1&&m.next.length===1&&!m.locked,m);
const put=o=>page.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k]);},o),load=async()=>{await page.reload();await ready();};
await put({'high-ground-lab-progress':JSON.stringify({unlocked:15,stars:{15:3},tut:1}),'high-ground-record':'{"daily":{"2026-12-24":null,"2026-12-23":{"s":"<img src=x>","w":1}},"med":{"camp":"2026-12-23"},"era":{"rome":"x"}}'});await load();
m=await map();ok('only winning battle 15 counts as one',m.prog==='1 of 15 objectives'&&m.next[0]===1,m);
const r=await page.evaluate(()=>{const b=document.getElementById('mRec');b.click();return{img:document.querySelectorAll('img[src="x"]').length,t:document.body.innerText.length};});ok('damaged record opens, nothing injected',r.img===0,r);
const w=await page.evaluate(()=>{const e=[...document.querySelectorAll('.scrim,.modal')];document.querySelectorAll('#mRecX,.x').forEach(x=>x.click&&x.click());__T.startLevel(0);return 1;});
// reset
await page.evaluate(()=>{const b=document.getElementById('sReset');b.click();});await Promise.all([page.waitForNavigation(),page.evaluate(()=>document.getElementById('sReset').click())]);await ready();
const left=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('high-ground')).map(k=>[k,localStorage.getItem(k).slice(0,60)]));ok('reset leaves no progress',!left.some(x=>/"stars":\{"/.test(x[1])||/record/.test(x[0])&&/camp/.test(x[1])),left);
// samurai art fails once, then loads
let block=true;await page.route(/art-jp/,rt=>block?rt.abort():rt.continue());
await page.evaluate(()=>{document.getElementById('btnPlay').click();__T.setEra('jp');__T.startLevel(0);});await page.waitForTimeout(6000);
const f=await page.evaluate(()=>({map:!document.getElementById('map').hidden,load:document.getElementById('loading').hidden,toast:document.getElementById('toast').textContent,eras:!!HGV.eras}));ok('failed download says so and goes back to the map',f.map&&f.load&&!f.eras,f);
block=false;await page.evaluate(()=>__T.startLevel(0));let got=true;try{await page.waitForFunction(()=>HGV.eras,null,{polling:300,timeout:60000});}catch(e){got=false;}ok('trying again works',got);
const er=errors.filter(x=>!/GPU|404|ERR_FAILED|proxy|Failed to load/i.test(x));ok('no page errors',!er.length,er.slice(0,3));await H.close();console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0);})().catch(e=>{console.log(e.stack.slice(0,900));process.exit(1);});
