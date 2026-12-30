// squads as the game moves them, drawn without a browser: node film.cjs out.jpg <open|trench|meet|leap> t0,t1,... [camera x,y,z look x,y,z fov] (HG)
const L=require('./hl.cjs');L.units();const{H,C,D,T}=L;H._x.setClips(C,L.P,L.D);H.auto=true;const[,,out,sc,ts,cam]=process.argv,times=ts.split(',').map(Number);const R=require('/home/claude/t/clipview/ras.cjs'),{H:HM}=R.load();
const hf=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return s*(e?Math.pow(2,e-15)*(1+f/1024):f/16777216);},row=r=>Array.from({length:23},(_,b)=>Array.from({length:12},(_,i)=>hf(D[(r*23+b)*12+i])));
const mat=(p,s)=>{const A=row(p[0]),B=row(p[1]),k=p[2],o=A.map((m,b)=>m.map((v,i)=>v+(B[b][i]-v)*k));if(p[6]>.01){const E=row(p[3]),F=row(p[4]);for(let b=0;b<23;b++)for(let i=0;i<12;i++){const w=E[b][i]+(F[b][i]-E[b][i])*p[5];o[b][i]+=(w-o[b][i])*p[6];}}return o.map(m=>m.map(v=>v*s));};
const kinds=['rifle','rifle','flame','rifle','assault','rifle','sniper','rifle'],geo={};const G=(sd,k)=>geo[sd+k]||(geo[sd+k]=HM.sfMan(sd,k,null,+(process.env.Q||1)));
const grid=(gy,x0,x1,z0,z1,n,m)=>{const P=[],K=[],N=[],I=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*j/m,h=gy(x,z),e=.05;P.push(x,h,z);const nx=gy(x-e,z)-gy(x+e,z),nz=gy(x,z-e)-gy(x,z+e),l=Math.hypot(nx,.1,nz);N.push(nx/l,.1/l,nz/l);const c=h<-.4?.40:.50,q=.04*(((i*7+j*13)%5)/5);K.push(c+q,c*.88+q,c*.70+q);}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}const f=new T.BufferGeometry();f.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));f.setAttribute('normal',new T.BufferAttribute(new Float32Array(N),3));f.setAttribute('color',new T.BufferAttribute(new Float32Array(K),3));f.setAttribute('aL',new T.BufferAttribute(new Float32Array(P.length/3).fill(20),1));f.setIndex(I);return f;};
const net=sc==='trench'||sc==='leap',A=L.field({net}),S=[];
if(sc==='trench'){const s=L.squad(2,'P',0,0,7);s.u.tr={nx:0,nz:-1,x1:-6,x2:6,z1:0,z2:0,len:12,net:1};S.push(s);}
else if(sc==='leap'){const s=L.squad(3,'P',0,7,6);S.push(s);}
else if(sc==='hand'){const a=L.squad(1,'P',0,2.6,5),b=L.squad(4,'E',0,-2.6,5);a.u.tgt=4;b.u.tgt=1;S.push(a,b);}
else{S.push(L.squad(1,'P',0,18,8));if(sc==='meet')S.push(L.squad(4,'E',0,-10,6));}
for(const s of S)A.by.set(s.u.id,s.u);const ground=grid(H.gyA,-14,14,-16,22,net?56:28,net?190:38),c0=(cam||(net?'4.6,1.05,1.0,0,0.1,-1.0,52':sc==='hand'?'6.2,1.65,1.2,0,0.9,0,42':'9,1.7,-3,-1,0.8,8,50')).split(',').map(Number);
const vis=id=>v=>{if(!v)return true;const g=v>>4&7;if(!g)return true;return((v&15)>>(g===7?0:HM.sfOpt(id,g)))&1;};
let i=0,k=0;const files=[],tmp=require('os').tmpdir();while(k<times.length&&i<30*90){const t=i/30;i++;for(const s of S){const u=s.u;if(sc==='trench'){u.firing=t>8&&t<30;u.hurtT=t>14&&t<24?L.now()/1000-1:-9;}else if(sc==='leap'){const g=u.z>.05;u.moving=g;u.dest=g?{x:0,z:0}:null;if(g)u.z-=2.2/30;}else if(sc==='hand'){u.hp=100;if(t<2.2){u.moving=true;u.z-=Math.sign(u.z)*.8/30;}else{u.moving=false;u.firing=true;}}else {const g=t<16;u.moving=g;u.dest=g?{x:0,z:-40}:null;if(g)u.z-=1.9/30*(u.side==='P'?1:0);if(!g)u.firing=true;}}
 L.tick(33.3);H._x.frame();H._rec=[];for(const s of S){const n0=H._rec.length;H.squad(s.u,s.v,.0333,A);for(let q=n0;q<H._rec.length;q++)H._rec[q][7]=s.u.side;}
 if(t>=times[k]-1e-6){const M=[{geo:ground,pos:[0,0,0]}];H._rec.forEach((r,j)=>{const id=(j*61+7)%509,kd=sc==='hand'?'rifle':kinds[j%8],m=mat(r[4],r[5]);M.push({geo:G(r[7]||'P',kd),mat:m,pos:[r[0],r[1],r[2]],yaw:r[3],vis:vis(id)});});let l=c0.slice(3,6),p=c0.slice(0,3);if(!net&&sc!=='hand'){const u=S[0].u;p=[p[0]+u.x,p[1],p[2]+u.z-4];l=[l[0]+u.x,l[1],l[2]+u.z-8];}const f=tmp+'/film_'+process.pid+'_'+k+'.jpg';R.draw(M,{p,l,f:c0[6]},640,400,f,{ex:1});files.push([f,sc+' '+t.toFixed(1)+' s  '+[...new Set(S.flatMap(q=>q.v.men.map(m=>m.an.c)))].join(' ')]);k++;}}
require('child_process').execFileSync('python3',['-c',`
from PIL import Image,ImageDraw
import json,sys,os
R=json.loads(sys.argv[1]);C=int(sys.argv[3]);g=Image.new('RGB',(640*C,400*-(-len(R)//C)));d=ImageDraw.Draw(g)
for i,(f,t) in enumerate(R):
    x,y=640*(i%C),400*(i//C);g.paste(Image.open(f),(x,y));d.text((x+6,y+4),t,fill='black');os.unlink(f)
g.save(sys.argv[2],quality=86)`,JSON.stringify(files),out,process.env.COL||'3']);console.log('wrote',out);
