// numeric audit of every clip, the packed ones and those the game makes itself when it loads (visuals/hg-moves.js): loop seams, jerks, feet that slide, feet below ground
// node tools/visuals/clipaudit.cjs [checkout] [only these clips: a pattern]     RAW=1: as packed, before hg-moves.js
const fs=require('fs');const R=process.argv[2]||process.env.DIR||require('path').join(__dirname,'../..');
const h=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return s*(e?2**(e-15)*(1+f/1024):2**-14*(f/1024));};
const J={hip:[0,[0,1.02,0]],head:[5,[0,1.7,0]],handL:[8,[.74,1.456,-.066]],handR:[12,[-.74,1.456,-.066]],footL:[16,[.091,.03,-.087]],toeL:[17,[.091,.02,.08]],footR:[20,[-.091,.03,-.087]],toeR:[21,[-.091,.02,.08]],gun:[22,[0,0,0]]};
const MV=require(require('path').resolve(R,'visuals/hg-moves.js'));const load=(f,k)=>{const s=fs.readFileSync(R+'/visuals/'+f+'.js','utf8'),d=JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf(')')));return d[k];};
const LOOP=/^(idle|walk|run|aim|kaim|gidle|mpt|msh|ipt|iord|iordw|ish|crun|[sjbkp](idle|walk|run)|kidle2|cheer[23]?$|work|mount|lance|idle2|pgrd|engd|bind|d?grd|hidle|hwalk|hrun|hgrd|hadv|x(idle|walk|run|grd|adv|br)|[rz]grd|z(adv|run)|l(idle|march|run|br\d)|tfront$|troof$|tside$|shup|hsup|shwalk|shrun|hswalk|hsrun|twalk|stalk)/;
const ST={walk:1.5,mpt:1.5,run:2.24,crun:2.2,msh:1.32,swalk:1.32,jwalk:1.32,bwalk:1.32,kwalk:1.32,pwalk:1.32,srun:2.24,jrun:2.24,brun:2.24,krun:2.24,prun:2.24,xwalk:1.32,xadv1:1.32,xadv2:1.32,xadv3:1.32,xrun:2.24,zadv:1.32,zrun:2.24,lmarch:1.32,lrun:2.24};let SPD={};
for(const[f,k]of[['art-units','anim'],['art-eras','anim'],['art-jp','anim']]){let a=load(f,k);const un=b=>Uint8Array.from(Buffer.from(b,'base64')).buffer;if(!process.env.RAW&&f!=='art-jp'){/* the same call the game makes: rows allowed, and for the ancient armies a taller table */const e=f==='art-eras',o=MV.rework(a,un,e?3560:4096,undefined,e?8192:undefined);a={...a,...o};}const D0=a.d&&a.d.ready?a.d.ready:a.d,u=new Uint16Array(typeof D0==='string'?un(D0):D0),nb=a.bones,ONLY=process.argv[3]&&new RegExp(process.argv[3]);
 const P=(fr,j)=>{const[b,p]=J[j],o=(fr*nb+b)*12,v=[];for(let r=0;r<3;r++)v.push(h(u[o+r*4])*p[0]+h(u[o+r*4+1])*p[1]+h(u[o+r*4+2])*p[2]+h(u[o+r*4+3]));return v;};
 console.log('\n=='+f,'bones',nb,'frames',a.frames);
 for(const c in a.clips){if(ONLY&&!ONLY.test(c))continue;const[s,n,fps]=a.clips[c];if(ST[c])SPD[c]=ST[c]*fps/n;const lp=LOOP.test(c),out=[];let wj='',wa=0,wf=0,seam=0,sj='',low=9,ms=0,mj='';
  const D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  for(const j in J){const T=[];for(let i=0;i<n;i++)T.push(P(s+i,j));const N=lp?n:n-1;
   for(let i=0;i<N;i++){const v=D(T[(i+1)%n],T[i])*fps;if(v>ms&&j!=='gun'){ms=v;mj=j;}
    if(i>0||lp){const p=T[(i-1+n)%n],q=T[i],r=T[(i+1)%n],ac=Math.hypot(...[0,1,2].map(x=>r[x]-2*q[x]+p[x]))*fps*fps;if(ac>wa&&j!=='gun'){wa=ac;wj=j;wf=i;}}}
   if(lp){const e=D(T[0],T[n-1]),t=[];for(let i=1;i<n;i++)t.push(D(T[i],T[i-1]));t.sort((x,y)=>x-y);const x=e-t[Math.floor(t.length*.95)];if(x>seam){seam=x;sj=j;}}
   if(/foot|toe/.test(j))for(const p of T)low=Math.min(low,p[1]);}
  let slip='';if(SPD[c]){/* on the ground: ball or heel within 3.5 cm of its lowest */let sum=0,m=0,mx=0;for(const j of['toeL','toeR']){const T=[];for(let i=0;i<n;i++)T.push(P(s+i,j));const y0=Math.min(...T.map(p=>p[1]));for(let i=0;i<n;i++){const q=T[(i+1)%n],p=T[i];if(p[1]<y0+.025&&q[1]<y0+.025){const vz=(q[2]-p[2])*fps+SPD[c],vx=(q[0]-p[0])*fps,e=Math.hypot(vx,vz);sum+=e;m++;mx=Math.max(mx,e);}}}slip=` SLIP avg ${(sum/m).toFixed(2)} max ${mx.toFixed(2)} m/s of ${SPD[c]} (${m}f)`;}
  console.log(c.padEnd(8),`${n}f@${fps}`.padEnd(8),`vmax ${ms.toFixed(1)} ${mj}`.padEnd(18),`amax ${wa.toFixed(0)} ${wj}@${wf}`.padEnd(22),lp?`seam ${(seam*100).toFixed(1)}cm ${sj}`.padEnd(20):' '.repeat(20),`low ${(low*100).toFixed(1)}cm`,slip);}}
