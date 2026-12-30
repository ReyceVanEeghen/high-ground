// node bake.cjs : the raw moves become the game's: planted, loaded, lowered; written to visuals/art-motion.js
process.env.HG=process.env.HG||'/home/claude/mod';const fs=require('fs'),vm=require('vm');let K=null;
const src=fs.readFileSync('/tmp/soldiers/off/clips.cjs','utf8').replace("ctx.performance={now:()=>0};vm.runInContext(t,ctx);","w.HG_WOUNDCLIPS=o=>{global.KIT=o;};").replace(/^const HG=.*$/m,'');
const m={exports:{}};new Function('require','module','exports','process',src)(require,m,m.exports,process);K=global.KIT;const{H,U,ctx}=m.exports;
vm.runInContext(fs.readFileSync(process.env.HG+'/visuals/md-grip.js','utf8'),ctx);const A=H.sfK;
const{reach,plant,feet,jt,ap,turn,move,copy,add,sub,ss,stride,PV,rotM,mulAt,LEG,above}=K;const J=JSON.parse(fs.readFileSync(__dirname+'/raw.json'));
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const C=U.anim.clips,W0=K.get('walk')[0][22];
const pose=f=>{const P=[];for(let b=0;b<22;b++)P.push(Float64Array.from(f.slice(b*12,b*12+12)));P.push(W0.slice());return P;};
const RC=JSON.parse(fs.readFileSync(__dirname+'/rec.json')),F=k=>(RC[k]&&k!=='kneel'?RC[k].F:J[k]).map(pose),Ls={};
/* any moment of a move */const samp=(F,x,loop)=>{const n=F.length,i=Math.floor(x),f=x-i,g=j=>loop?F[((j%n)+n)%n]:F[cl(j,0,n-1)];return f<1e-4?copy(g(i)):K.blend(g(i),g(i+1),f);};
const res=(F,n,loop)=>Array.from({length:n},(_,i)=>samp(F,loop?i*F.length/n:i*(F.length-1)/(n-1),loop));
const hipTo=(P,y)=>{const E=feet(P);move(P,[0,y,0]);plant(P,E);};
const out={};
const walkish=(src,n,L,o)=>{let G=res(F(src),n,1);G.forEach((P,i)=>{const a=i/n*TAU;/* where his weight is: over the foot that carries him; the hip of the free leg sinks a little */const E=feet(P),w=cos(a*1-(o.ph||0));move(P,[w*o.sway,o.low||0,0]);turn(P,0,Z,w*(o.roll||0),1);plant(P,E);
  /* a loaded man leans into it from the hips, and carries his head level */turn(P,1,X,o.lean*.5,1);turn(P,2,X,o.lean*.3,1);turn(P,3,X,o.lean*.2,1);turn(P,2,Z,-w*(o.roll||0)*1.2,1);turn(P,4,X,-(o.lean*.75+(o.up||0)),0);if(o.yaw){turn(P,2,Y,o.yaw*.5*sin(a-(o.ph||0)),1);turn(P,3,Y,o.yaw*.5*sin(a-(o.ph||0)),1);turn(P,4,Y,-o.yaw*sin(a-(o.ph||0)),0);}});return above(stride(G,L,{tol:o.tol||.035}));};
/* 0 = the left heel strikes; while the left foot carries, his weight is on the left */
const rec=(src,n,o)=>{let G=res(F(src),n,1);const L=Ls[o.as]=+(RC[src].L*(o.k||1)).toFixed(3);G.forEach((P,i)=>{const E=feet(P);if(o.k)for(const b of[16,17,20,21])E[b][11]+=0;move(P,[0,o.low||0,o.back||0]);plant(P,E);const l=o.lean||0;turn(P,0,X,l*.25,1);turn(P,1,X,l*.30,1);turn(P,2,X,l*.25,1);turn(P,3,X,l*.20,1);turn(P,4,X,-(l*.8+(o.up||0)),0);if(l)plant(P,E);});return above(stride(G,L,{tol:o.tol||.035}));};
/* a man with twenty kilos on him leans into his walk */out.walk=rec('walk',31,{as:'walk',lean:.12,low:-.012,up:.0});out.mpt=out.walk;
out.run=rec('run',19,{as:'run',lean:.10,low:-.015,up:.04,tol:.045});
/* bent double, legs under him, head up */out.crun=rec('run',19,{as:'crun',lean:.42,low:-.150,back:-.05,up:.02,tol:.045});
out.stalk=rec('stalk',31,{as:'stalk',lean:-.34,low:.0,up:.22});
/* ---------- on one knee ---------- */
const kneel=()=>{const P=samp(F('kneel'),88);const N=copy(P);/* he sits back on his heel, the front shin upright, the back knee out to the side: three points on the ground, and leans into the gun */
 {const h=jt(N,18);move(N,[-.030,.475-h[1],-.02-h[2]]);}const L=copy(N);
 const toe=(P,s,x,y,z,pitch,yaw,bend)=>{const[u,l,e]=LEG[s],h=e+1;const R=(a,b)=>{const m=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)m.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return m;};const Ry=rotM(0,1,0,yaw),Rf=R(Ry,rotM(1,0,0,pitch)),Rt=R(Ry,rotM(1,0,0,pitch-bend)),M=(r,p,q)=>Float64Array.from([r[0],r[1],r[2],q[0]-(r[0]*p[0]+r[1]*p[1]+r[2]*p[2]),r[3],r[4],r[5],q[1]-(r[3]*p[0]+r[4]*p[1]+r[5]*p[2]),r[6],r[7],r[8],q[2]-(r[6]*p[0]+r[7]*p[1]+r[8]*p[2])]);
  const E=P.map(m=>m.slice()),B=[x,y,z];/* put the ball of the foot down, then the ankle above and behind it */E[h]=M(Rt,PV[h],B);const d=sub(PV[e],PV[h]),a=[B[0]+Rf[0]*d[0]+Rf[1]*d[1]+Rf[2]*d[2],B[1]+Rf[3]*d[0]+Rf[4]*d[1]+Rf[5]*d[2],B[2]+Rf[6]*d[0]+Rf[7]*d[1]+Rf[8]*d[2]];E[e]=M(Rf,PV[e],a);return[a,E];};
 const[al,El]=toe(L,0,.150,.018,.515,0,.12,0);reach(L,14,15,16,al,El,[.10,0,2]);
 const[ar,Er]=toe(L,1,-.19,.020,-.285,1.05,-.25,1.05);reach(L,18,19,20,ar,Er,[-1.0,-6,5]);console.log('hip',jt(L,18),'knee',jt(L,19),'ankle',jt(L,20),'Lknee',jt(L,15));
 turn(L,1,X,.10,1);turn(L,2,X,.10,1);turn(L,3,X,.06,1);turn(L,4,X,-.30,0);return L;};
{const P0=kneel();out.kaim=Array.from({length:40},(_,i)=>{const a=i/40*TAU,P=copy(P0),E=feet(P);const br=sin(2*a+.4);move(P,[.004*sin(a),.002*br,.004*sin(a+1.3)]);turn(P,2,X,-br*.008,1);turn(P,1,Z,.006*sin(a+.8),1);plant(P,E);return P;});}
/* ---------- over the top ----------
   hang, pull, chest over the lip, a knee up, stand. Root: how far the ground under him has risen and gone forward; the frames hold him relative to it. The lip is at 2.22 */
{const G=F('climb'),n=26,LAST=78,LIP=2.22,rows=[],ry=[],rz=[],WALL=.27;for(let i=0;i<n;i++){const f=i*LAST/(n-1),P=samp(G,f);const hip=jt(P,0),on=1-ss(30,42,f),up=1-ss(3,30,f);
  /* the vest is thick: the wall is further away than in the recording. The hands reach over it, the boots kick for a hold on its face */
  const HL=ap(P[9],PV[9]),HR=ap(P[13],PV[13]);
  if(on>0){for(const s of[0,1]){const[u,l,e]=LEG[s],T=jt(P,e),ph=f*.26+s*Math.PI,k=on*(1-ss(22,34,f)*(s?1:.4));const to=[T[0]+(s?-.05:.05)*k,T[1]+(.10+.13*sin(ph))*k,T[2]+(.045-T[2]+.03*cos(ph))*k];const E=feet(P);const R=rotM(1,0,0,-.35*k);for(const b of[e,e+1])E[b]=mulAt(R,E[b],ap(E[b],PV[b]),ap(E[b],PV[b]));reach(P,u,l,e,to,E,[(s?-.35:.35),0,1.0]);}
   for(const s of[0,1]){const c=s?10:6,w=c+3,T=s?HR:HL,to=[T[0]*1.12,T[1]+.015,T[2]+(WALL-.12)*on];reach(P,c+1,c+2,w,to,P.map(m=>m.slice()),[(s?-.8:.8),-.9,-.2]);}
   /* he looks at the edge he is going for */turn(P,4,X,.10*on,0);}
  const h=cl(hip[1]-1.04,0,LIP),z=cl((hip[2])/.41,0,1);ry.push(h);rz.push(z);rows.push(P);}
 for(let i=1;i<n;i++){ry[i]=Math.max(ry[i],ry[i-1]);rz[i]=Math.max(rz[i],rz[i-1]);}ry[n-1]=LIP;
 rows.forEach((P,i)=>move(P,[0,-ry[i],-.41*rz[i]]));out.climb=rows;out._c={lip:LIP,wall:WALL,ry:ry.map(v=>+v.toFixed(3)),rz:rz.map(v=>+v.toFixed(3)),fw:.41};}
/* ---------- write ---------- */
const q=[];const idx={};let o=0;for(const k in out){if(k[0]==='_')continue;const G=out[k];idx[k]=[o,G.length];for(const P of G){for(let b=0;b<22;b++)for(let j=0;j<12;j++)q.push(j%4===3?P[b][j]/4:P[b][j]);o++;}}
const I=new Int16Array(q.map(v=>Math.round(cl(v,-1,1)*32767)));const b64=Buffer.from(I.buffer).toString('base64');
fs.writeFileSync(process.env.HG+'/visuals/art-motion.js','/* High Ground: how the soldiers of the modern war walk, kneel, run bent double and climb out of a trench. Worked over from recordings of real people (Carnegie Mellon University motion capture database, mocap.cs.cmu.edu, created with funding from NSF EIA-0196217) and CC0 moves (Mesh2Motion) by tools/visuals/motion/bake.cjs */\n(()=>{const H=window.HGV;if(!H||!H.on)return;H.moIdx='+JSON.stringify(idx)+';H.moL='+JSON.stringify(Ls)+';H.moClimb='+JSON.stringify(out._c)+';H.moD="'+b64+'";})();\n');
console.log(idx,b64.length);
