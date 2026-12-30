// many clips on one sheet, one load: HG=.. node mv.cjs out.jpg clips N views(side,front,34) cell W,H cols
const fs=require('fs'),{execFileSync}=require('child_process'),D='/home/claude/t/clipview/';const[,,out,arg,N0,V0,WH,CC,kind0]=process.argv;const N=+(N0||8),VW={side:Math.PI/2,front:0,34:.85,back:Math.PI,l34:-.85},V=(V0||'side').split(','),[W1,H1]=(WH||'190,250').split(',').map(Number),kind=kind0||'rifle';
const L=console.log;console.log=()=>{};const g=require(D+'grip.cjs'),R=g.R,H=g.HM,T=R.T;console.log=L;if(process.env.RAW){const J=JSON.parse(fs.readFileSync(process.env.RAW));let n=1e6;const M0=g.M,A=[];for(const k in J){g.C[k]=[n,J[k].F.length,J[k].fps,J[k].land||0,...(J[k].x||[])];J[k].F.forEach((f,i)=>A[n-1e6+i]=Array.from({length:23},(_,b)=>f.slice(b*12,b*12+12)));n+=J[k].F.length;}g.M=f=>f>=1e6?A[f-1e6]:M0(f);}const id=+(process.env.ID||6);const geo=H.sfMan('P',kind,null,+(process.env.Q||2)),vis=v=>{if(!v)return true;const G=v>>4&7;if(!G)return true;return((v&15)>>(G===7?0:H.sfOpt(id,G)))&1;};
const floor=(()=>{const f=new T.BufferGeometry(),P=[-9,-.004,-2.2,9,-.004,-2.2,-9,-.004,2.2,9,-.004,2.2];f.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));f.setAttribute('normal',new T.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),3));f.setAttribute('color',new T.BufferAttribute(new Float32Array(12).fill(.30),3));f.setAttribute('aL',new T.BufferAttribute(new Float32Array(4).fill(20),1));f.setIndex([0,2,1,1,2,3]);return f;})();
const rows=[],tmp=require('os').tmpdir();const from=+(process.env.FROM||0),to=+(process.env.TO||1);
for(const c of arg.split(',')){if(!g.C[c]){L('no clip',c);continue;}const[s,n,fps]=g.C[c],loop=/^(idle|idle2|gidle|ipt|iordw|walk|mpt|run|crun|stalk|aim|kaim|w(cr|bk|ch|cu|st|ar)|cheer|engd|bindg|f(co|fz|up|wk|kn)|work)/.test(c);
 for(const v of V){const M=[{geo:floor,pos:[0,0,0]}],fr=[],gap=+(process.env.GAP||1.35);for(let k=0;k<N;k++){const f=Math.round((loop?k/N*n:(from+(to-from)*k/(N-1))*(n-1)));fr.push(f);let q=s+Math.min(n-1,f);if(kind==='rocket'&&g.map.has(q))q=g.map.get(q);M.push({geo,mat:g.M(q),pos:[(k-(N-1)/2)*gap,0,0],yaw:VW[v],vis});}
  const o=tmp+'/mv_'+process.pid+'_'+rows.length+'.jpg',sp=N*gap*H1/W1/N;/* a cell is gap wide */const hgt=gap*H1/W1;R.draw(M,{p:[0,hgt*.5+1.2,22],l:[0,hgt*.5-.12,0],f:2*Math.atan(hgt*.5/22)*57.3},W1*N,H1,o,{ex:1});rows.push([o,c+' '+v+' '+fr.join(' ')+' of '+n+' @'+fps+' '+(g.C[c].slice(3).map(x=>(+x).toFixed(2)).join(' '))]);}}
execFileSync('python3',['-c',`
from PIL import Image,ImageDraw
import json,sys,os
R=json.loads(sys.argv[1]);C=int(sys.argv[3]);A=[Image.open(r[0]) for r in R];w,h=A[0].size;g=Image.new('RGB',(w*C,h*(-(-len(A)//C))));d=ImageDraw.Draw(g)
for i,a in enumerate(A):
    x,y=w*(i%C),h*(i//C);g.paste(a,(x,y));d.text((x+4,y+2),R[i][1],fill='black');os.unlink(R[i][0])
g.save(sys.argv[2],quality=86)`,JSON.stringify(rows),out,CC||'1']);L('wrote',out);
