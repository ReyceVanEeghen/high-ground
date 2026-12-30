// the hands close up: node hv.cjs out.jpg clip:frame,clip:frame kind [L|R]   four views round the hand (front, his left, his right, below-left) and one of the whole man
if(!process.env.HG){console.log('set HG');process.exit(1);}
const D='/home/claude/t/clipview/',[,,out,cl,kd,side='L']=process.argv;const L=console.log;console.log=()=>{};const g=require(D+'grip.cjs'),R=g.R,HM=g.HM;HM.sfHold=require(D+'clips.cjs').H.sfHold;console.log=L;const files=[],id=+(process.env.ID||6),S=+(process.env.S||360);const vis=v=>{if(!v)return true;const G=v>>4&7;if(!G)return true;return((v&15)>>(G===7?0:HM.sfOpt(id,G)))&1;};
const ap=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
const geo={};const K=kd.split(',');let n=0;for(const k of K)for(const c of cl.split(',')){const[nm,f]=c.split(':'),[s]=g.C[nm],r0=s+ +(f||0),m=g.M(k==='rocket'&&g.map.has(r0)?g.map.get(r0):r0),t=ap(m[side==='L'?9:13],side==='L'?[.76,1.43,-.06]:[-.76,1.43,-.06]),r=.62;geo[k]=geo[k]||HM.sfMan('P',k,null,0);
 for(const[dx,dy,dz,F,T]of[[.12,.10,1,26,t],[1,.05,.25,26,t],[-1,.12,.35,26,t],[.55,-.62,.55,26,t],[.10,.05,1,0,0]]){const o='/tmp/hv_'+process.pid+'_'+(n++)+'.jpg',l=Math.hypot(dx,dy,dz);const a=T||[0,1.18,.1],q=T?1.25:3.1,f=F||20;R.draw([{geo:geo[k],mat:m,pos:[0,0,0],yaw:0,vis}],{p:a.map((v,i)=>v+[dx,dy,dz][i]/l*q),l:a,f:T?f:24},S,S,o,{ex:1});files.push(o);}}
require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys,os
F=sys.argv[2:];S=${S};g=Image.new('RGB',(S*5,S*(len(F)//5)))
for i,f in enumerate(F):g.paste(Image.open(f),(S*(i%5),S*(i//5)));os.unlink(f)
g.save(sys.argv[1],quality=86)`,out,...files]);
