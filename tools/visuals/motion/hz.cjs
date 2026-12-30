// one hand, very close: node hz.cjs out.jpg clip:frame kind,kind [L|R] [fov]
if(!process.env.HG)process.exit(1);const D='/home/claude/t/clipview/',[,,out,cl,kd,side='L',fv='11']=process.argv;const L=console.log;console.log=()=>{};const g=require(D+'grip.cjs'),R=g.R,HM=g.HM;HM.sfHold=require(D+'clips.cjs').H.sfHold;console.log=L;const files=[],id=+(process.env.ID||6),S=440;const vis=v=>{if(!v)return true;const G=v>>4&7;if(!G)return true;return((v&15)>>(G===7?0:HM.sfOpt(id,G)))&1;};const ap=(m,p)=>[0,4,8].map(k=>m[k]*p[0]+m[k+1]*p[1]+m[k+2]*p[2]+m[k+3]);
for(const k of kd.split(','))for(const c of cl.split(',')){const[nm,f]=c.split(':'),[s]=g.C[nm],r=s+ +f,m=g.M(k==='rocket'&&g.map.has(r)?g.map.get(r):r),W=m[22],t=ap(W,side==='L'?[0,.02,.18]:[0,-.03,0]),geo=HM.sfMan(process.env.F||'P',k,null,0);for(const d of[[1,.15,.5],[-1,.25,.45],[-.15,1,.15],[.2,-.2,1]]){const l=Math.hypot(...d),q=[0,4,8].map(e=>(W[e]*d[0]+W[e+1]*d[1]+W[e+2]*d[2])/l*1.1),o='/tmp/hz'+process.pid+'_'+files.length+'.jpg';R.draw([{geo,mat:m,pos:[0,0,0],yaw:0,vis}],{p:t.map((v,i)=>v+q[i]),l:t,f:+fv},S,S,o,{ex:1});files.push(o);}}
require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys,os
F=sys.argv[2:];S=${S};g=Image.new('RGB',(S*4,S*(len(F)//4)))
for i,f in enumerate(F):g.paste(Image.open(f),(S*(i%4),S*(i//4)));os.unlink(f)
g.save(sys.argv[1],quality=88)`,out,...files]);
