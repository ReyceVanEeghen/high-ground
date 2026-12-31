// Headless harness: serves the game, swaps CDN files for local copies, steps the clock by hand and takes stills.
const http=require('http'),fs=require('fs'),path=require('path');
/* where playwright-core lives: HG_DEPS, or the usual folder; HG_CHROME is the browser; HG_GPU=1 uses the machine's own graphics card, for frame times that mean something */
const DEPS=[process.env.HG_DEPS,'/home/claude/work/deps/node_modules',path.join(require('os').homedir(),'weighin-perf/node_modules')].find(d=>d&&fs.existsSync(d+'/playwright-core'));
const {chromium}=require(DEPS+'/playwright-core');
const CHROME=[process.env.HG_CHROME,'/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f=>f&&fs.existsSync(f));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.bin':'application/octet-stream','.glb':'model/gltf-binary','.woff2':'font/woff2','.json':'application/json'};
const HOOK=`;window.__orderMove=(u,p)=>orderMove(u,p);window.__T={get battle(){return battle},get cam(){return cam},get cs(){return cs},get vis(){return vis},LEVELS,startLevel,get scene(){return scene},get renderer(){return renderer},get camera(){return camera},get fx(){return fx},applyPlan:typeof applyPlan==='function'?applyPlan:null,goEra:typeof goEra==='function'?goEra:null,setEra:typeof setEra==='function'?setEra:null,get ERA(){return ERA},endIntro,frame,get sty(){return styleId},setSty(v){styleId=v;},get clock(){return clock},selU,get intro(){return intro},get curH(){return curH}};`;
async function start({dir,w=1600,h=900,port=0,inject=true,dpr=1,touch=false}){
  const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(dir,p);
    if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}
    let b=fs.readFileSync(f);
    if(inject&&p==='/index.html'){let s=b.toString('utf8');
      s=s.replace('/* ---------- Loop ---------- */',HOOK+'\n/* ---------- Loop ---------- */');
      if(!/function drawScene\((\w*)\)\{/.test(s))throw Error('drawScene hook missing');s=s.replace(/function drawScene\((\w*)\)\{/,(m)=>m+'if(window.__noDraw)return;');
      b=Buffer.from(s);}
    if(process.env.DBG&&p.endsWith('hg-visuals.js'))b=Buffer.from(b.toString('utf8').replace(' return col;}`;',process.env.DBG+' return col;}`;'));
    /* for a film: the men keep one copy of themselves right across the shot */if(process.env.FILM&&p.endsWith('hg-units.js')){const q=b.toString('utf8'),k='t=w<150?0:w<1600?1:w<4600?2:4';if(!q.includes(k))throw Error('film: distance check missing');b=Buffer.from(q.replace(k,'t=w<2200?0:w<9000?1:2'));}
    r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b);});
  await new Promise(r=>srv.listen(port,'127.0.0.1',r));const P=srv.address().port;
  const browser=await chromium.launch({executablePath:CHROME,headless:true,args:['--no-sandbox','--use-gl=angle',...(process.env.HG_GPU?['--use-angle='+(process.platform==='darwin'?'metal':'default')]:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--ignore-gpu-blocklist','--disable-dev-shm-usage',...(process.env.HG_FREE?['--disable-gpu-vsync','--disable-frame-rate-limit']:[]),'--js-flags=--expose-gc']});
  const ctx=await browser.newContext({...(touch?{hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'}:{}),viewport:{width:w,height:h},deviceScaleFactor:dpr});const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push('PAGEERROR '+e.message+'\n'+(e.stack||'').split('\n').slice(0,4).join('\n')));
  page.on('console',m=>{const t=m.text();if(m.type()==='error'||/THREE|WebGL|shader|program/i.test(t))errors.push(m.type()+': '+t.slice(0,1500));});
  await page.route('**/*',async rt=>{const u=rt.request().url();
    if(u.startsWith('http://127.0.0.1')||u.startsWith('data:')||u.startsWith('blob:'))return rt.continue();
    if(/three(\.min)?\.js/.test(u))return rt.fulfill({contentType:'text/javascript',body:fs.readFileSync(DEPS+'/three/build/three.min.js')});
    if(/fonts\.googleapis/.test(u)){const F=(fam,pkg,ws)=>ws.map(wt=>`@font-face{font-family:'${fam}';font-weight:${wt};src:url(data:font/woff2;base64,${fs.readFileSync(`${DEPS}/@fontsource/${pkg}/files/${pkg}-latin-${wt}-normal.woff2`).toString('base64')}) format('woff2');}`).join('');
      return rt.fulfill({contentType:'text/css',body:F('Saira Condensed','saira-condensed',[500,700])+F('Inter','inter',[500,600,700])});}
    return rt.abort();});
  await page.addInitScript(real=>{window.__glCheck=real?0:1;const q=[];window.__raf=q;window.__t=1000;window.__auto=false;const rafR=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>{if(window.__auto)return rafR(f);q.push(f);return q.length;};
    performance.now=()=>window.__t;
    window.__step=(n,ms)=>{for(let i=0;i<n;i++){window.__t+=ms||33.34;const a=q.splice(0);for(const f of a)f(window.__t);}};},!!process.env.HG_REAL);
  await page.goto('http://127.0.0.1:'+P+'/index.html',{waitUntil:'load',timeout:120000});
  if(!process.env.WARM&&!process.env.HG_REAL)await page.evaluate(()=>{if(window.HGV)HGV.noWarm=1;}); // tests draw at once and compile as they go; WARM=1 keeps the loading screen
  return{page,browser,srv,errors,port:P,async close(){await browser.close();srv.close();}};
}
module.exports={start};
