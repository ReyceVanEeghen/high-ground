// close pictures of one moment: node zoom.cjs out.jpg clip frame kind,kind (HG)   VIEW=yaw list
const D='/home/claude/t/clipview/',[,,out,clip,fr,kd]=process.argv;const L=console.log;console.log=()=>{};const g=require(D+'grip.cjs'),R=g.R,HM=g.HM;console.log=L;const files=[];const[s]=g.C[clip],m=g.M(s+ +fr),id=+(process.env.ID||6);const vis=v=>{if(!v)return true;const G=v>>4&7;if(!G)return true;return((v&15)>>(G===7?0:HM.sfOpt(id,G)))&1;};
for(const k of kd.split(','))for(const y of(process.env.VIEW||'0,.6,1.57,-1.0').split(',').map(Number)){const f='/tmp/zoom_'+files.length+'.jpg';const h=process.env.Y?+process.env.Y:1.38;R.draw([{geo:HM.sfMan('P',k,null,0),mat:m,pos:[0,0,0],yaw:y,vis}],{p:[0,h+.05,3.2],l:[0,h,0],f:+(process.env.F||19)},430,430,f,{ex:1});files.push(f);}
require('child_process').execFileSync('python3',['-c',`
from PIL import Image
import sys,os
F=sys.argv[2:];C=${(process.env.VIEW||'0,.6,1.57,-1.0').split(',').length};g=Image.new('RGB',(430*C,430*-(-len(F)//C)))
for i,f in enumerate(F):g.paste(Image.open(f),(430*(i%C),430*(i//C)));os.unlink(f)
g.save(sys.argv[1],quality=88)`,out,...files]);
