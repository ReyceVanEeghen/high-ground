// node bake.cjs : the raw moves become the game's: planted, loaded, lowered; written to visuals/art-motion.js
process.env.HG=process.env.HG||'/home/claude/ag-moves';if(/\/mod\/?$/.test(process.env.HG)){console.log('set HG to your own worktree');process.exit(1);}const fs=require('fs'),vm=require('vm');let K=null;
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
const out={},meta0={};
const walkish=(src,n,L,o)=>{let G=res(F(src),n,1);G.forEach((P,i)=>{const a=i/n*TAU;/* where his weight is: over the foot that carries him; the hip of the free leg sinks a little */const E=feet(P),w=cos(a*1-(o.ph||0));move(P,[w*o.sway,o.low||0,0]);turn(P,0,Z,w*(o.roll||0),1);plant(P,E);
  /* a loaded man leans into it from the hips, and carries his head level */turn(P,1,X,o.lean*.5,1);turn(P,2,X,o.lean*.3,1);turn(P,3,X,o.lean*.2,1);turn(P,2,Z,-w*(o.roll||0)*1.2,1);turn(P,4,X,-(o.lean*.75+(o.up||0)),0);if(o.yaw){turn(P,2,Y,o.yaw*.5*sin(a-(o.ph||0)),1);turn(P,3,Y,o.yaw*.5*sin(a-(o.ph||0)),1);turn(P,4,Y,-o.yaw*sin(a-(o.ph||0)),0);}});return above(stride(G,L,{tol:o.tol||.035}));};
/* 0 = the left heel strikes; while the left foot carries, his weight is on the left */
const rec=(src,n,o)=>{let G=res(F(src),n,1);const L=Ls[o.as]=+(RC[src].L*(o.k||1)).toFixed(3);G.forEach((P,i)=>{const E=feet(P);if(o.k)for(const b of[16,17,20,21])E[b][11]+=0;move(P,[0,o.low||0,o.back||0]);plant(P,E);const l=o.lean||0;turn(P,0,X,l*.25,1);turn(P,1,X,l*.30,1);turn(P,2,X,l*.25,1);turn(P,3,X,l*.20,1);turn(P,4,X,-(l*.8+(o.up||0)),0);if(l)plant(P,E);});return above(stride(G,L,{tol:o.tol||.035}));};
/* a man with twenty kilos on him leans into his walk */out.walk=rec('walk',31,{as:'walk',lean:.12,low:-.012,up:.0});out.mpt=out.walk;
out.run=rec('run',19,{as:'run',lean:.10,low:-.015,up:.04,tol:.045});
/* bent double, legs under him, head up */out.crun=rec('run',19,{as:'crun',lean:.42,low:-.150,back:-.05,up:.02,tol:.045});
out.stalk=rec('stalk',31,{as:'stalk',lean:-.34,low:.0,up:.22});
/* hit in the leg and still going: he falls off the bad leg on to the good one, as it was recorded */out.limp=rec('limp',34,{as:'limp',lean:.10,low:-.02,up:.0,tol:.045});meta0.limp=[24];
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

/* ---------- everything a man does who is not walking (seg.py cut these out of the recordings) ---------- */
const SG=JSON.parse(fs.readFileSync(__dirname+'/seg.json')),sg=k=>SG[k].map(pose),bl=(A,B,k)=>A.map((P,i)=>K.blend(P,B[i%B.length],k));
/** a flat foot at x,z turned out by yaw; lift: heel off the ground, turned about the ball */
const sole=(E,s,x,z,yaw,lift=0,y=0)=>{const e=LEG[s][2],h=e+1,Ry=rotM(0,1,0,yaw),I=new Float64Array([1,0,0,0,0,1,0,0,0,0,1,0]);const a=[x,PV[e][1]+y,z];E[e]=mulAt(Ry,I,PV[e],a);const b=ap(E[e],PV[h]);E[h]=mulAt(Ry,I,PV[h],b);if(lift){const q=ap(E[h],[PV[h][0],.01,PV[h][2]+.03]),ax=[Ry[0],Ry[3],Ry[6]];E[e]=mulAt(rotM(ax[0],ax[1],ax[2],lift),E[e],q,q);const n=ap(E[e],PV[h]),m=ap(E[h],PV[h]);for(let i=0;i<3;i++)E[h][i*4+3]+=n[i]-m[i];}};
/** he stands on two given spots: the legs are never longer than they are, the hips sink for it. L, R: x, z, yaw, heel */
/* the knee goes the way the toes point */const setFeet=(P,E,ps)=>{for(const s of[0,1]){const[u,l,e]=LEG[s],t=ap(E[e+1],[PV[e+1][0],0,PV[e+1][2]+.07]),a=ap(E[e],PV[e]),d=[t[0]-a[0],0,t[2]-a[2]],q=Math.hypot(d[0],d[2])||1;reach(P,u,l,e,a,E,ps&&ps[s]||[d[0]/q*.5,0,d[2]/q*.5]);}return P;};const LL=.888,setOn=(P,L,R,o={})=>{const E=feet(P);sole(E,0,...L);sole(E,1,...R);let dn=9;for(const s of[0,1]){const h=jt(P,LEG[s][0]),a=ap(E[LEG[s][2]],PV[LEG[s][2]]),d=Math.hypot(h[0]-a[0],h[2]-a[2]),ld=s?o.r===undefined?1:o.r:o.l===undefined?1:o.l;dn=Math.min(dn,a[1]+Math.sqrt(Math.max(.1,(LL*(o.st||.993))**2-d*d))-h[1]+(1-ld)*.16);}if(dn<0||o.tall)move(P,[0,dn,0]);return setFeet(P,E);};
/** his face looks as far down as d says, whatever the back does under it; keep: how much of the recorded nodding stays; tl: his head stands upright over leaning shoulders */
const gaze=(P,d,keep=.3,tl=.8)=>{const f=[P[5][2],P[5][6],P[5][10]],p=Math.asin(cl(-f[1],-1,1)),a=(d-p)*(1-keep),y=Math.atan2(f[0],f[2]),ax=[cos(y),0,-sin(y)];turn(P,4,ax,a*.55,0);turn(P,5,ax,a*.45,0);const u=[P[5][1],P[5][5],P[5][9]],sd=u[0]*ax[0]+u[2]*ax[2];turn(P,5,[sin(y),0,cos(y)],Math.asin(cl(sd,-1,1))*tl,0);};
/* standing about: the recorded weight going from one hip to the other, the head taking its time; k: how much of the recording's own sway is used */
const about=(F,L,R,o={})=>{const n=F.length,mx=F.reduce((t,P)=>t+jt(P,0)[0],0)/n,mz=F.reduce((t,P)=>t+jt(P,0)[2],0)/n,cx=(L[0]+R[0])/2,cz=(L[1]+R[1])/2;return F.map((P,i)=>{P=copy(P);const h=jt(P,0),a=i/n*TAU,k=o.k||1.5;/* over which foot: x runs from the right heel to the left */const w=(h[0]-mx)*k+(o.on||0)+(o.sw||0)*sin(a+(o.ph||0));move(P,[cx+w-h[0],0,cz+(h[2]-mz)+(o.z||0)-h[2]]);
  if(o.hy){turn(P,0,Y,o.hy,1);turn(P,1,Y,-o.hy*(o.hk===undefined?.5:o.hk),1);}/* the hip of the leg that rests drops, the back bends the other way and the shoulders stay level */const t=cl(w/.10,-1,1)*(o.tip===undefined?.05:o.tip);turn(P,0,Z,t,1);turn(P,1,Z,-t*.6,1);turn(P,2,Z,-t*.7,1);if(o.ln){turn(P,1,X,o.ln*.5,1);turn(P,2,X,o.ln*.5,1);}gaze(P,o.hd||0,o.hk2);turn(P,4,Y,(o.lk||0)*(sin(a+(o.ph||0)*2)*.6+sin(2*a+1.3)*.4),0);
  setOn(P,L,R,{tall:o.tall,st:o.st,l:w>0?1:.55,r:w<0?1:.55});return P;});};
const n8=(F,n)=>res(F,n,1);
{const A=sg('stA'),B=sg('stB'),C8=sg('stC'),D=sg('rdA'),D2=sg('rdB');
 out.idle=about(bl(A,D,.30),[.125,.10,.22],[-.125,-.07,-.32],{k:1.7,on:-.018,ln:.02,hd:.10,lk:.16,tall:1,st:.988});
 out.gidle=about(bl(C8,D,.42),[.135,.13,.18],[-.145,-.10,-.40],{k:1.8,on:.012,sw:.016,ln:.05,hd:.04,lk:.26,ph:1.1});
 out.iordw=about(B,[.105,-.02,.26],[-.135,.05,-.24],{k:1.4,on:.040,ln:.03,hd:.10,lk:.22,tall:1,st:.992,tip:.075,ph:2.0});
 out.ipt=about(bl(A.map((_,i)=>A[(i+17)%40]),C8,.4),[.140,.05,.30],[-.110,-.03,-.20],{k:1.5,on:-.040,ln:.03,hd:.02,lk:.24,tall:1,st:.992,tip:.075,ph:.6});
 out.idle2=n8(about(bl(C8,A.map((_,i)=>A[(i+9)%40]),.5),[.120,-.05,.28],[-.120,.08,-.18],{k:1.6,on:.034,ln:.06,hd:.30,lk:.14,tall:1,st:.99,tip:.07,ph:3.1}),31);
 /* behind the gun: weight forward over the bent front knee, back leg pushing */
 out.aim=about(bl(A,D,.62),[.115,.215,.10],[-.150,-.205,-.62],{k:.5,z:.045,hy:-.30,hk:.2,ln:-.10,hd:-.02,hk2:.1,tip:.01,st:.985});}
const m2q=m=>{const t=m[0]+m[5]+m[10];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(m[9]-m[6])/s,(m[2]-m[8])/s,(m[4]-m[1])/s,s/4];}else if(m[0]>m[5]&&m[0]>m[10]){const s=Math.sqrt(1+m[0]-m[5]-m[10])*2;q=[s/4,(m[1]+m[4])/s,(m[2]+m[8])/s,(m[9]-m[6])/s];}else if(m[5]>m[10]){const s=Math.sqrt(1+m[5]-m[0]-m[10])*2;q=[(m[1]+m[4])/s,s/4,(m[6]+m[9])/s,(m[2]-m[8])/s];}else{const s=Math.sqrt(1+m[10]-m[0]-m[5])*2;q=[(m[2]+m[8])/s,(m[6]+m[9])/s,s/4,(m[4]-m[1])/s];}const l=Math.hypot(...q);return q.map(v=>v/l);};
const slerp=(a,b,t)=>{let d=a.reduce((s,v,i)=>s+v*b[i],0);if(d<0)b=b.map(v=>-v);const o=a.map((v,i)=>v+(b[i]-v)*t),l=Math.hypot(...o);return o.map(v=>v/l);},q2m=q=>{const[x,y,z,w]=q;return new Float64Array([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),0,2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),0,2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),0]);};
/** between two poses joint by joint, the short way round each: a man who rolls over rolls, his feet do not flip */
const PAR0=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20],r9=m=>[m[0],m[1],m[2],0,m[4],m[5],m[6],0,m[8],m[9],m[10],0],T9=m=>[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0],M9=(a,b)=>{const o=new Float64Array(12);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*4+j]=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j];return o;};
const blendL=(A,B,k)=>{const o=[],ha=jt(A,0),hb=jt(B,0);for(let b=0;b<22;b++){const p=PAR0[b],la=p<0?r9(A[b]):M9(T9(A[p]),r9(A[b])),lb=p<0?r9(B[b]):M9(T9(B[p]),r9(B[b])),l=q2m(slerp(m2q(la),m2q(lb),k)),m=p<0?l:M9(o[p],l),v=PV[b],j=b?ap(o[p],v):[0,1,2].map(i=>ha[i]+(hb[i]-ha[i])*k);for(let i=0;i<3;i++)m[i*4+3]=j[i]-(m[i*4]*v[0]+m[i*4+1]*v[1]+m[i*4+2]*v[2]);o.push(m);}
 for(let b=22;b<A.length;b++)o.push((k<.5?A[b]:B[b]||A[b]).slice());return o;};
/* ---------- going down (falls.py threw them about) ---------- */
const own=new Set(),meta=meta0;/* own: the gun in these is where it really is; the hands are not solved again */const NILM=()=>new Float64Array(12);
const FJ=JSON.parse(fs.readFileSync(__dirname+'/falls.json')),raw23=f=>Array.from({length:23},(_,b)=>Float64Array.from(f.slice(b*12,b*12+12)));const SWM=[0,1,2,3,4,5,10,11,12,13,6,7,8,9,18,19,20,21,14,15,16,17],SGM=[1,-1,-1,-1,-1,1,1,1,-1,1,1,1],mirr=P=>P.map((_,b)=>Float64Array.from(P[b<22?SWM[b]:b],(v,i)=>v*SGM[i]));
for(const k in FJ){if(/^h_/.test(k))continue;out[k]=FJ[k].F.map(raw23);own.add(k);meta[k]=[FJ[k].fps,FJ[k].land,...FJ[k].x];}
/* struck but not down (physics too): he ends exactly where he began, so that aiming goes on from there */
const ST0=JSON.parse(fs.readFileSync(__dirname+'/starts.json')),SR=c=>ST0[c].F.map(P=>P.map(m=>Float64Array.from(m)));const HJ=JSON.parse(fs.readFileSync(__dirname+'/hits.json'));
const m34=(a,b)=>{const o=new Float64Array(12);for(let i=0;i<3;i++)for(let j=0;j<4;j++)o[i*4+j]=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j]+(j===3?a[i*4+3]:0);return o;},inv34=a=>{const o=new Float64Array(12);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*4+j]=a[j*4+i];for(let i=0;i<3;i++)o[i*4+3]=-(o[i*4]*a[3]+o[i*4+1]*a[7]+o[i*4+2]*a[11]);return o;};
/* between two poses, the hips on the straight line from one to the other and the gun in his right hand (or on his chest) */const mixH=(A,B,e,on=13)=>{const P=blendL(A,B,e),h=jt(P,0),a=jt(A,0),b=jt(B,0);move(P,[0,1,2].map(i=>a[i]+(b[i]-a[i])*e-h[i]));const ga=m34(inv34(A[on]),A[22]),gb=m34(inv34(B[on]),B[22]),q=slerp(m2q(ga),m2q(gb),e),G=q2m(q);for(const i of[3,7,11])G[i]=ga[i]+(gb[i]-ga[i])*e;P[22]=m34(P[on],G);return P;};
for(const k in HJ){const c=k.slice(2),F=HJ[k].F.map(raw23),n=F.length,E=F[0];out[c]=F.map((P,i)=>{const w=ss(c==='hbk'||c==='hst'?.62:.42,1,i/(n-1));return w>0?mixH(P,E,w):P;});own.add(c);meta[c]=[24];}
/* ---------- down on one knee, and up again ----------
   the left foot steps out, the hips go down between the feet and a little back, the right knee finds the ground; the gun hardly leaves the shoulder */
const step2=(A,B,n,up)=>Array.from({length:n},(_,i)=>{const x=i/(n-1),u=up?1-x:x,e=up?1-ss(.04,.96,x):ss(.02,.92,x),P=mixH(A,B,e,3),E=feet(P),EA=feet(A),EB=feet(B);const f=(e1,a,b,h)=>{const w=ss(a,b,u),y=h*sin(Math.PI*cl((u-a)/(b-a),0,1));for(const q of[e1,e1+1]){const m=(()=>{const Q=slerp(m2q(EA[q]),m2q(EB[q]),w);return q2m(Q);})();const p0=ap(EA[q],PV[q]),p1=ap(EB[q],PV[q]),t=[0,1,2].map(j=>p0[j]+(p1[j]-p0[j])*w);t[1]+=y;const c=ap(m,PV[q]);for(let j=0;j<3;j++)m[j*4+3]+=t[j]-c[j];E[q]=m;}};
  f(16,.0,.52,.085);f(20,.34,.86,.035);const m=sin(Math.PI*u);move(P,[0,0,(up?.05:-.03)*m]);turn(P,1,X,(up?.16:.10)*m,1);turn(P,3,X,.05*m,1);turn(P,4,X,-.10*m,0);plant(P,E);return P;});
{const a=SR('aim')[0],k=SR('kaim')[0];out.kdn=step2(a,k,14,0);out.kup=step2(a,k,15,1);for(const c of['kdn','kup']){own.add(c);meta[c]=[24];}}
/* ---------- hands on the gun, by hand ----------
   GK: where the gun is, as keys: [moment, butt measured from the middle of the shoulders (left, up, forward, in the way he faces), which way the barrel looks]. The body is the recording's */
const midS=P=>{const a=jt(P,7),b=jt(P,11);return[0,1,2].map(i=>(a[i]+b[i])/2);},gunAt=(P,keys,x,up)=>{let j=1;while(j<keys.length-1&&x>keys[j][0])j++;const a=keys[j-1],b=keys[j],w=ss(a[0],b[0],x),at=mix(a[1],b[1],w),d0=mix(a[2],b[2],w),l=Math.hypot(...d0)||1,z=d0.map(v=>v/l),M=midS(P);
  const u0=up||[0,1,0],k=u0[0]*z[0]+u0[1]*z[1]+u0[2]*z[2],y0=u0.map((v,q)=>v-k*z[q]),yl=Math.hypot(...y0)||1,y=y0.map(v=>v/yl),xx=[y[1]*z[2]-y[2]*z[1],y[2]*z[0]-y[0]*z[2],y[0]*z[1]-y[1]*z[0]];P[22]=A.frame(xx,y,z,[0,.012,-.285],add(M,at));A.onGrip(P,[-.7,-.8,-.25]);A.onFore(P,[.7,-1,-.05]);return P;};
/** the recorded arms at first, the gripped ones later. k: how much */const armsTo=(P,fn,k)=>{const Q=copy(P);fn(Q);const R=K.blend(P,Q,k);for(let b=0;b<6;b++)R[b]=P[b].slice();for(let b=14;b<22;b++)R[b]=P[b].slice();return[R,Q];};
const feetDown=F=>above(F);
/* on guard, the barrel level at the other man's belly */const GD=[[-.17,-.24,-.04],[.10,.04,1]],TH=[[-.09,-.10,.26],[.02,.03,1]],PA=[[-.24,-.40,.20],[.66,.70,.18]],PUSH=[[-.27,-.12,.36],[.96,.24,.05]],PRY=[[-.16,-.24,.30],[.34,.92,.14]],BK=[[-.16,-.12,-.10],[.22,.40,.90]],BT=[[-.10,.06,.52],[.34,.62,-.70]],BM=[[-.24,-.22,.30],[.30,.95,.05]];
const kk=(...a)=>a.map(([t,g])=>[t,g[0],g[1]]),fight=(c,src,keys,o={})=>{let F=sg(src);if(o.body)F=F.map((P,i)=>o.body(copy(P),i/(F.length-1)));/* it begins and ends on guard */const n=F.length,E=o.free?null:EG;F=F.map((P,i)=>{const x=i/(n-1),w=Math.max(1-ss(0,.16,x),ss(.80,1,x));return E&&w>0?mixH(P,E,w,3):P;});F.forEach((P,i)=>gunAt(P,keys,i/(n-1),o.up));out[c]=feetDown(F);own.add(c);meta[c]=[C[c][2]];};
{const D=sg('rdA'),B=about(D,[.15,.22,.18],[-.17,-.24,-.62],{k:.9,z:.02,hy:-.28,hk:.1,ln:.12,hd:.02,hk2:.2,st:.965});out.engd=res(B,32,1).map((P,i)=>{const a=i/32*TAU;return gunAt(P,kk([0,GD],[1,GD]).map(k=>[k[0],[k[1][0],k[1][1]+.010*sin(2*a),k[1][2]+.014*sin(a+1)],k[2]]),0);});own.add('engd');meta.engd=[9];}
const EG=out.engd[0];
fight('stab','lungeL',kk([0,GD],[.17,BK],[.30,TH],[.40,TH],[.62,GD],[1,GD]));
fight('butt','lungeR',kk([0,GD],[.17,BM],[.36,BT],[.46,BT],[.74,BM],[1,GD]),{});
fight('shove','shove',kk([0,GD],[.18,PA],[.36,PUSH],[.54,PUSH],[.80,PA],[1,GD]));
fight('parry','block',kk([0,GD],[.24,PRY],[.52,PRY],[1,GD]));
fight('bkick','kick',kk([0,GD],[.20,PA],[.80,PA],[1,GD]));
{/* chest to chest, both guns between them: all his weight against it, an inch won and an inch lost */const P0=sg('shove')[8];out.bindg=Array.from({length:12},(_,i)=>{const a=i/12*TAU,P=copy(P0),E=feet(P);move(P,[.012*sin(3*a+.7),-.03-.012*sin(a),.03*sin(a)]);turn(P,1,X,.10+.05*sin(a),1);turn(P,2,Y,.06*sin(3*a+.7),1);turn(P,4,Y,.12*sin(a+1.2),0);turn(P,4,X,.08,0);plant(P,E);const q=PUSH;return gunAt(P,[[0,[q[0][0],q[0][1]+.02*sin(2*a),q[0][2]-.05+.03*sin(a)],[.93,.36,.05+.08*sin(3*a)]],[1,q[0],q[1]]],0);});own.add('bindg');meta.bindg=[5.25];}
{const F=res(sg('lungeL'),16).map((P,i)=>{const x=i/15,k=ss(.06,.34,x)*(1-ss(.66,1,x)),E=feet(P);P=copy(P);move(P,[0,-.13*k,.02*k]);turn(P,0,X,.25*k,1);turn(P,1,X,.30*k,1);turn(P,3,X,.14*k,1);turn(P,4,X,-.12*k,0);plant(P,E);return P;}),DW=[[-.12,-.20,.06],[.05,-.72,.70]],DH=[[-.10,-.30,.17],[.05,-.80,.60]];
 out.stabd=above(F.map((P,i)=>{const x=i/15,w=Math.max(1-ss(0,.2,x),ss(.78,1,x));if(w>0)P=mixH(P,EG,w,3);return gunAt(P,kk([0,GD],[.18,DW],[.34,DH],[.60,DH],[.76,DW],[1,GD]),x);}));own.add('stabd');meta.stabd=[12];}
/* ---------- up off the ground, as it was recorded: the gun hangs on its sling until he has his feet under him ---------- */
for(const[c,src]of[['getup','upB'],['getupf','upF']]){const F=sg(src),n=F.length,I0=out.gidle[0];out[c]=above(F.map((P,i)=>{const x=i/(n-1),e=ss(.86,1,x);P=e>0?mixH(P,(P[22]=I0[22],I0),e*.75,3):copy(P);const S=copy(P);A.SLUNG(S);const k=ss(.60,.90,x),[R,Q]=armsTo(P,Z=>A.carry(Z,A.READY),k);const a=m34(inv34(P[3]),S[22]),b=m34(inv34(P[3]),Q[22]),G=q2m(slerp(m2q(a),m2q(b),k));for(const j of[3,7,11])G[j]=a[j]+(b[j]-a[j])*k;R[22]=m34(P[3],G);return R;}));own.add(c);meta[c]=[24];}
/* ---------- the grenade: weight back on the right leg, the left hand steadies the gun, and the whole body goes after it ---------- */
out.throw=above(sg('throw').map(copy));meta.throw=[20];
/* ---------- a fresh magazine: he hardly takes his eyes off the front, his weight goes back, and he slaps it home ---------- */
const mag=(c,n,src,low)=>{const B=res(out[src],n,1),P0=B[0];out[c]=B.map((P,i)=>{const x=i/(n-1),w=ss(0,.12,x)*(1-ss(.84,1,x)),dig=ss(.18,.42,x)*(1-ss(.52,.68,x)),slap=Math.exp(-Math.pow((x-.72)/.030,2));P=copy(mixH(P0,P,w,3));const E=feet(P);move(P,[-.020*w-.02*dig,-(low||.05)*w-.012*slap,-.035*w]);turn(P,0,Z,.02*w+.03*dig,1);turn(P,1,X,.08*w+.05*dig-.03*slap,1);turn(P,2,Z,.06*dig,1);turn(P,3,X,.05*w,1);turn(P,4,X,.10*dig+.06*slap,0);turn(P,4,Y,.10*Math.sin(x*9)*w*(1-dig),0);plant(P,E);return P;});meta[c]=[C[c][2]];};
mag('reload',44,'aim');mag('load',48,'aim',.12);mag('kload',40,'kaim',.02);
/* ---------- turning on the spot ----------
   one foot stands and he goes round over it, the other is picked up and put down the new way round. .9 of a radian to a turn of the clip, so that the boots never slide */
const TURN=.9,spin=dir=>{const G=out.gidle,n=20;return Array.from({length:n},(_,i)=>{const P=samp(G,i*2,1),u=i/n,E=feet(P),h=jt(P,0);const pl=s=>{const v=(u+(s?.5:0))%1,duty=.62;let a,y=0;if(v<duty)a=.5-v/duty;else{const w=ss(0,1,(v-duty)/(1-duty));a=-.5+w;y=.075*sin(Math.PI*(v-duty)/(1-duty));}return[a*TURN*duty*dir,y];};
  const sx=[.135,-.135],sz=[.05,-.09],W=[];for(const s of[0,1]){const[a,y]=pl(s),c=cos(a),q=sin(a);sole(E,s,sx[s]*c+sz[s]*q,-sx[s]*q+sz[s]*c,(s?-.22:.16)+a,y>.004?.18*y/.075:0,y);W.push(y);}
  /* over the foot that stands; the shoulders and the head lead */move(P,[-h[0]+.045*(W[0]>W[1]?-1:1)*Math.max(W[0],W[1])/.075,-.008,-h[2]-.02]);turn(P,1,Y,.10*dir,1);turn(P,2,Y,.08*dir,1);turn(P,4,Y,.24*dir,0);turn(P,1,X,.05,1);setFeet(P,E);return P;});};
out.tnl=spin(1);out.tnr=spin(-1);meta.tnl=meta.tnr=[24];Ls.turn=TURN;
for(const[a,b]of[['dsidr','dside'],['dknel','dknee']])if(out[b]){out[a]=out[b].map(mirr);own.add(a);const m=meta[b];meta[a]=[m[0],m[1],-m[2],m[3]];}
/* ---------- the wounded: from where the new falls leave them ---------- */
const MO={};{const ST=JSON.parse(fs.readFileSync(__dirname+'/starts.json')),t=fs.readFileSync(process.env.HG+'/visuals/md-wounded.js','utf8'),j=t.indexOf("(()=>{'use strict';const H=window.HGV,T=window.THREE");const w2={HGV:{woundSet:MO}};new Function('window',t.slice(0,j))(w2);
 const C0=U.anim.clips,mk=Object.assign({},K.made);for(const c of['dback','dbell','dspin','dface','dside','dknee','dhead','druna','drunb','drunc'])if(out[c])mk[c]=[out[c],meta[c][0],meta[c].slice(1)];
 const g2=c=>c==='aim'||c==='kaim'?ST[c].F.map(P=>P.map(m=>Float64Array.from(m))):out[c]||K.get(c);w2.HG_WOUNDCLIPS({...K,blend:blendL,made:mk,get:g2,put:(c,F,fps,more)=>{if(c==='dsidr'||c==='dknel'||HJ['h_'+c]||c==='fco')return;out[c]=F.map(P=>P.slice(0,23));own.add(c);meta[c]=[fps,...(more||[])];}});}
/* changing from one way of lying to another nobody sinks into the ground: he is lifted as much as he needs, and gently */
/* first: his weight stays down, on whatever carries him, and an arm or a leg that would swing through the ground bends instead */
for(const c in out)if(/^b[a-z]_/.test(c)){const F=out[c],n=F.length,y0=jt(F[0],0)[1],y1=jt(F[n-1],0)[1];F.forEach((P,i)=>{if(!i||i===n-1)return;const x=i/(n-1),g=P.slice(22),up=/_st/.test(c)?.05:.035,want=y0+(y1-y0)*ss(0,1,x)+up*sin(Math.PI*x);let d=want-jt(P,0)[1];let t=9;for(const b of[0,3,4,5,7,11])t=Math.min(t,jt(P,b)[1]+d-(b===5?.10:.085));if(t<0)d-=t;for(let b=0;b<22;b++)P[b][7]+=d;
  for(const[u,l,e,h]of[[14,15,16,17],[18,19,20,21],[7,8,9,0],[11,12,13,0]])for(let q=0;q<3;q++){const A=jt(P,e),T=h?jt(P,h):A,lo=Math.min(A[1]-.05,T[1]-.02),k=jt(P,l)[1]-.055;if(lo>=0&&k>=0)break;reach(P,u,l,e,[A[0],A[1]+Math.max(0,-lo)+.002,A[2]],null,[0,k<0?.35+.5*q:.05,0]);}});}
for(const c in out)if(/^(b[a-z]_|x|wcr|wfa)/.test(c)){const F=out[c],n=F.length,need=F.map(P=>{let y=9;for(let b=0;b<22;b++)y=Math.min(y,jt(P,b)[1]);return Math.max(0,.012-y);});if(Math.max(...need)<=0)continue;const mxf=need.map((_,i)=>Math.max(...need.slice(Math.max(0,i-2),i+3))),sm=mxf.map((_,i)=>{const a=mxf.slice(Math.max(0,i-2),i+3);return a.reduce((t,v)=>t+v,0)/a.length;});F.forEach((P,i)=>{const y=Math.max(sm[i],need[i]);for(let b=0;b<22;b++)P[b][7]+=y;});}
/* flat out of sight: squatting as he was recorded when something flew at his head, both arms over the helmet, the gun left on the ground */
out.fco=sg('cower').map((P,i)=>{const a=i/26*TAU;P=copy(P);const h=ap(P[5],[0,1.74,-.01]),f=[P[5][2],P[5][6],P[5][10]],E=feet(P);turn(P,4,X,.10+.05*sin(a*3),0);for(const s of[0,1]){const q=s?-1:1,to=ap(P[5],[q*.085,1.735+.02*s,-.075+.05*s]);reach(P,s?11:7,s?12:8,s?13:9,to,null,[q*.5,.05,.35]);}plant(P,E);const m=NILM(),c=cos(.2),z=sin(.2);m[1]=c;m[2]=z;m[4]=-1;m[9]=-z;m[10]=c;m[3]=.42;m[7]=.05;m[11]=.10;P[22]=m;return P;});own.add('fco');meta.fco=[6.5];
/* ---------- write ---------- */
for(const k in out)if(k[0]!=='_'&&out[k].some(P=>P.slice(0,22).some(m=>m.some(v=>!isFinite(v)))))console.log('NaN in',k,out[k].findIndex(P=>P.some(m=>m.some(v=>!isFinite(v)))));
const only=process.env.ONLY?new Set(process.env.ONLY.split(',')):null;const q=[],idx={},PR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];let o=0,worst={},rowsOf=0;const nil=m=>!m||Math.abs(m[0])+Math.abs(m[4])+Math.abs(m[8])<.2;
for(const k in out){if(k[0]==='_'||only&&!only.has(k))continue;const G=out[k],mt=meta[k]||[];idx[k]=[o,G.length,mt[0]||0,...mt.slice(1)];const old=C[k];
 for(const P of G){const M=[];for(let b=0;b<22;b++){const a=m2q(P[b]);for(const v of a)q.push(Math.round(v*32767));const[x,y,z,w]=a,v=PV[b],m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),0,2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),0,2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),0],j=b?ap(M[PR[b]],v):jt(P,0);for(let i=0;i<3;i++)m[i*4+3]=j[i]-(m[i*4]*v[0]+m[i*4+1]*v[1]+m[i*4+2]*v[2]);M.push(m);const e=Math.hypot(...sub(jt(P,b),j));if(e>(worst[k]||[0])[0])worst[k]=[+e.toFixed(4),b];}
  for(const v of jt(P,0))q.push(Math.round(v*8192));const W=P[22];if(!own.has(k))q.push(0,0,0,-32768,0,0,0);else if(nil(W))q.push(0,0,0,0,0,0,0);else{for(const v of m2q(W))q.push(Math.round(v*32767));for(const i of[3,7,11])q.push(Math.round(cl(W[i],-3.9,3.9)*8192));}o++;}}
for(const v of q)if(!(v>=-32768&&v<=32767)){console.log('out of range',v);process.exit(1);}
const b64=Buffer.from(new Int16Array(q).buffer).toString('base64');console.log('joints moved by packing (m, bone):',Object.entries(worst).filter(e=>e[1][0]>.012).map(e=>e.join(' ')).join('  '));
fs.writeFileSync(process.env.HG+'/visuals/art-motion.js','/* High Ground: how the soldiers of the modern war move: walk, run, kneel, climb, fight, fall and crawl. Worked over from recordings of real people (Carnegie Mellon University motion capture database, mocap.cs.cmu.edu, created with funding from NSF EIA-0196217), CC0 moves (Mesh2Motion) and falls worked out by physics (MuJoCo) by tools/visuals/motion/bake.cjs. For every row: 22 turns, the place of the hips, the gun */\n(()=>{const H=window.HGV;if(!H||!H.on)return;H.moIdx='+JSON.stringify(idx)+';H.moL='+JSON.stringify(Ls)+';H.moSet='+JSON.stringify(MO,(k,v)=>typeof v==='number'?+v.toFixed(4):v)+';H.moClimb='+JSON.stringify(out._c)+';H.moD="'+b64+'";})();\n');
console.log(Object.keys(idx).length,'moves',o,'rows',(b64.length/1024|0)+' KB');
