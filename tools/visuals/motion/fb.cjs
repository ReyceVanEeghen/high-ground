// whole men: node fb.cjs out.jpg clip:frame,... kind [yaws]   (yaw 0 = he looks at us)
if(!process.env.HG)process.exit(1);const D='/home/claude/t/clipview/',[,,out,cl,kd,ys='0,-.9,-1.57,2.4']=process.argv;const L=console.log;console.log=()=>{};const g=require(D+'grip.cjs'),R=g.R,HM=g.HM;HM.sfHold=require(D+'clips.cjs').H.sfHold;console.log=L;const files=[],id=+(process.env.ID||6),W=+(process.env.W||380),Hh=+(process.env.H||620);const vis=v=>{if(!v)return true;const G=v>>4&7;if(!G)return true;return((v&15)>>(G===7?0:HM.sfOpt(id,G)))&1;};const Y=ys.split(',').map(Number);const geo={};
for(const k of kd.split(','))for(const c of cl.split(',')){const[nm,f]=c.split(':'),[s]=g.C[nm],r=s+ +f,m=g.M(k==='rocket'&&g.map.has(r)?g.map.get(r):r);geo[k]=geo[k]||HM.sfMan(process.env.F||'P',k,null,+(process.env.Q||0));const cx=(m[0][3]+0),b=m[0],p=[b[1]*1.02+b[3],0,b[9]*1.02+b[11]];for(const y of Y){const o='/tmp/fb'+process.pid+'_'+files.length+'.jpg',cy=+(process.env.CY||.93);R.draw([{geo:geo[k],mat:m,pos:[-(p[0]*Math.cos(y)+p[2]*Math.sin(y)),0,-(-p[0]*Math.sin(y)+p[2]*Math.cos(y))],yaw:y,vis}],{p:[0,cy+.25,5.2],l:[0,cy,0],f:+(process.env.FV||23)},W,Hh,o,{ex:1});files.push(o);}}
require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys,os
F=sys.argv[2:];W=${W};H=${Hh};C=${Y.length};g=Image.new('RGB',(W*C,H*(len(F)//C)))
for i,f in enumerate(F):g.paste(Image.open(f),(W*(i%C),H*(i//C)));os.unlink(f)
g.save(sys.argv[1],quality=88)`,out,...files]);
