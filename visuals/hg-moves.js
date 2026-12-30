/* High Ground, how men move. The packed clips are worked over once, as they are unpacked, before anything is drawn:
   feet that are on the ground stay where they were put, men at rest breathe and shift their weight, a cut or a thrust is
   made with the hips and a step and not only the arms, a blow drives a man back, riders go with the horse.
   No download: everything here is worked out from the poses the game already has. Looks only. */
(root=>{'use strict';
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);};
/* ---------- the skeleton ----------
   0 hips 1-3 spine 4 neck 5 head, 6-9 left arm, 10-13 right arm, 14-17 left leg, 18-21 right leg, 22 weapon, 23 string, 24 arrow.
   Every bone is a 3x4 matrix that carries the body as it was modelled, arms straight out; PV is where each joint sits in that pose. */
const PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20];
const PV=[[0,1.02,0],[0,1.0742,-.012],[0,1.1778,.0038],[0,1.3109,.0069],[0,1.5204,-.0415],[0,1.5999,-.0175],[.0314,1.4953,.0334],[.1919,1.4555,-.0654],[.4429,1.4554,-.073],[.6845,1.4555,-.0657],[-.0314,1.4953,.0334],[-.1919,1.4555,-.0654],[-.4429,1.4555,-.0729],[-.6845,1.4555,-.0657],[.0906,.9712,-.036],[.1077,.5425,-.0361],[.0906,.0865,-.0875],[.0905,.0152,.0547],[-.0906,.9712,-.036],[-.0932,.5425,-.0361],[-.0905,.0865,-.0875],[-.0905,.0151,.0547]];
const SUB=PAR.map((_,b)=>{const o=[];for(let i=b;i<22;i++){let q=i;while(q>b)q=PAR[q];if(q===b)o.push(i);}return o;});
const hf=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return s*(e?Math.pow(2,e-15)*(1+f/1024):f/16777216);};
const fb=new Float32Array(1),ib=new Uint32Array(fb.buffer),th=v=>{fb[0]=v;const x=ib[0],s=x>>>16&0x8000,e=(x>>>23&255)-112;let m=x&0x7fffff;if(e<=0){if(e<-10)return s;m|=0x800000;const k=14-e;return s|(m+(1<<(k-1))>>k);}if(e>30)return s|0x7bff;const r=(e<<10)+(m+0x1000>>13);return s|Math.min(r,0x7bff);};
const ap=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rotM=(x,y,z,a)=>{const c=cos(a),s=sin(a),t=1-c;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c];};
/* the least turn that takes direction a to b */
const arc=(a,b)=>{a=nrm(a);b=nrm(b);const c=crs(a,b),l=len(c);if(l<1e-6)return[1,0,0,0,1,0,0,0,1];return rotM(c[0]/l,c[1]/l,c[2]/l,Math.atan2(l,dot(a,b)));};
const mulAt=(R,m,p,q)=>{/* turn by R about p, then set p down at q */const o=new Float64Array(12);for(let i=0;i<3;i++){for(let j=0;j<4;j++)o[i*4+j]=R[i*3]*m[j]+R[i*3+1]*m[4+j]+R[i*3+2]*m[8+j];o[i*4+3]+=q[i]-(R[i*3]*p[0]+R[i*3+1]*p[1]+R[i*3+2]*p[2]);}return o;};
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const ortho=m=>{let x=nrm([m[0],m[4],m[8]]),y=[m[1],m[5],m[9]];y=nrm(add(y,x,-dot(x,y)));const z=crs(x,y);m[0]=x[0];m[4]=x[1];m[8]=x[2];m[1]=y[0];m[5]=y[1];m[9]=y[2];m[2]=z[0];m[6]=z[1];m[10]=z[2];return m;};
const jt=(P,b)=>ap(P[b],PV[b]);
/** gun: which bones past the 22nd go along */
const turn=(P,b,ax,a,gun,at)=>{if(!a)return;const p=at||jt(P,b),R=rotM(ax[0],ax[1],ax[2],a);for(const i of SUB[b])P[i]=mulAt(R,P[i],p,p);if(gun)for(let i=22;i<P.length;i++)P[i]=mulAt(R,P[i],p,p);};
const move=(P,d)=>{for(const m of P){m[3]+=d[0];m[7]+=d[1];m[11]+=d[2];}};
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
/** the end of a limb goes to a place, elbow or knee keeping to its own side. u,l,e: upper, lower and end bone. E: how the end is turned, or nothing to leave it */
const reach=(P,u,l,e,to,E,pole)=>{const S=jt(P,u),K=jt(P,l),A=jt(P,e),a=len(sub(K,S)),b=len(sub(A,K));let d=sub(to,S),D=len(d);const mx=(a+b)*.9985;if(D>mx){to=add(S,d,mx/D);d=sub(to,S);D=mx;}const mn=Math.abs(a-b)*1.02+.01;if(D<mn)D=mn;d=nrm(d);
 let k=sub(K,S);if(pole)k=add(k,pole);k=nrm(add(k,d,-dot(k,d)));const x=(a*a-b*b+D*D)/(2*D),h=Math.sqrt(Math.max(0,a*a-x*x)),K2=add(add(S,d,x),k,h),R1=arc(sub(K,S),sub(K2,S)),R2=arc(sub(A,K),sub(to,K2));
 P[u]=mulAt(R1,P[u],S,S);P[l]=mulAt(R2,P[l],K,K2);for(const i of SUB[e])P[i]=E?E[i].slice():mulAt(R2,P[i],A,to);if(E){const n=ap(P[e],PV[e]),q=sub(to,n);for(const i of SUB[e]){P[i][3]+=q[0];P[i][7]+=q[1];P[i][11]+=q[2];}}};
const LEG=[[14,15,16],[18,19,20]];
const feet=P=>{const o=[];for(const i of[16,17,20,21])o[i]=P[i].slice();return o;};
/** after the hips have moved: the feet go back to where they were (or where off says), the knees find their own way */
const plant=(P,F,off)=>{for(let s=0;s<2;s++){const[u,l,e]=LEG[s],o=off&&off[s],to=ap(F[e],PV[e]);reach(P,u,l,e,o?add(to,o):to,F);}};
/** joints put back together after bones were mixed one by one */
const knit=P=>{for(let b=1;b<22;b++){const j=ap(P[PAR[b]],PV[b]),m=P[b],q=[m[0]*PV[b][0]+m[1]*PV[b][1]+m[2]*PV[b][2],m[4]*PV[b][0]+m[5]*PV[b][1]+m[6]*PV[b][2],m[8]*PV[b][0]+m[9]*PV[b][1]+m[10]*PV[b][2]];m[3]=j[0]-q[0];m[7]=j[1]-q[1];m[11]=j[2]-q[2];}return P;};
const nil=m=>Math.abs(m[0])+Math.abs(m[4])+Math.abs(m[8])<.2;
const blend=(A,B,k)=>knit(A.map((m,b)=>{const n=B[b];if(b>21&&(nil(m)||nil(n)))return(k<.5?m:n).slice();const o=new Float64Array(12);for(let i=0;i<12;i++)o[i]=m[i]+(n[i]-m[i])*k;return ortho(o);}));
/** a clip at any moment between its frames, on a smooth curve through them */
const at=(F,x,loop)=>{const n=F.length,i=Math.floor(x),f=x-i,g=j=>F[loop?((j%n)+n)%n:cl(j,0,n-1)];if(f<1e-4)return g(i).map(m=>m.slice());const p=g(i-1),q=g(i),r=g(i+1),s=g(i+2),f2=f*f,f3=f2*f,a=-.5*f3+f2-.5*f,b=1.5*f3-2.5*f2+1,c=-1.5*f3+2*f2+.5*f,d=.5*f3-.5*f2;
 return knit(q.map((m,k)=>{if(k>21&&(nil(m)||nil(r[k])||nil(p[k])||nil(s[k])))return(f<.5?m:r[k]).slice();const o=new Float64Array(12);for(let j=0;j<12;j++)o[j]=p[k][j]*a+m[j]*b+r[k][j]*c+s[k][j]*d;return ortho(o);}));};
const copy=P=>P.map(m=>m.slice());
/* ---------- standing ----------
   Eight seconds that never quite repeat between two men: two or three breaths, the weight going from one leg to the other, the head turning late */
const alive=(P0,n,o)=>{const F=[],k=o.k===undefined?1:o.k,S=o.seed||0;for(let i=0;i<n;i++){const a=i/n*TAU,P=copy(P0),E=feet(P),w=sin(a+S)+.28*sin(2*a+1.1+S),br=sin(2*a+.4)+.22*sin(4*a+1.3),yw=sin(a*3+S*2)*.35+sin(a+2.2+S);
  move(P,[w*.021*k,-.004*k*(1-cos(2*a))-.003*k,.007*k*sin(a+1.7)+.003*sin(3*a)*k]);turn(P,0,Z,-w*.022*k,1);turn(P,1,Z,w*.030*k,1);turn(P,2,Y,yw*.026*k,1);turn(P,3,X,-br*.014*(o.b||1),1);
  const up=br*.0042*(o.b||1);for(const b of[...SUB[6],...SUB[10]])P[b][7]+=up;for(let b=22;b<P.length;b++)P[b][7]+=up;turn(P,4,X,br*.012+.012*sin(a*3+.6)*k,0);turn(P,4,Y,(sin(a+2.9+S)*.050-yw*.018)*k,0);plant(P,E);F.push(P);}return F;};
/* ---------- walking and running ----------
   while a foot carries him it goes back under him exactly as fast as he goes forward: heel first, then the ball, then it lifts */
const HEEL=[[.0906,.012,-.125],[-.0905,.012,-.125]],BALL=[[.0905,.004,.075],[-.0905,.004,.075]];
const stride=(F,L,o={})=>{const n=F.length,dz=L/n,out=F.map(copy),H=[17,21];let best=[];
 for(let s=0;s<2;s++){const e=LEG[s][2],hl=F.map(P=>ap(P[e],HEEL[s])),bl=F.map(P=>ap(P[H[s]],BALL[s])),g=Math.min(...hl.map(p=>p[1]),...bl.map(p=>p[1])),lo=i=>Math.min(hl[i][1],bl[i][1])-g,tol=o.tol||.028;
  const on=F.map((_,i)=>lo(i)<tol),pt=i=>hl[i][1]<=bl[i][1]-.004?hl:bl;/* the longest run of contact is the step */let a=-1,m=0;for(let i=0;i<n;i++)if(on[i]&&!on[(i-1+n)%n]){let q=0;while(q<n&&on[(i+q)%n])q++;if(q>m){m=q;a=i;}}if(a<0){best.push(0);continue;}
  const off=Array(n).fill(null),st=[[0,0]];let raw=0;for(let q=1;q<m;q++){const i=(a+q-1)%n,j=(a+q)%n,p=pt(j),vx=p[j][0]-p[i][0],vz=p[j][2]-p[i][2];raw+=vz;st.push([st[q-1][0]-vx,st[q-1][1]-vz-dz]);}best.push(m>1?-raw/(m-1)*n:0);
  const mx=st.reduce((t,v)=>t+v[0],0)/m,mz=st.reduce((t,v)=>t+v[1],0)/m;for(let q=0;q<m;q++)off[(a+q)%n]=[st[q][0]-mx,-lo((a+q)%n)*.85,st[q][1]-mz];
  const z0=off[(a+m-1)%n],z1=off[a],g0=n-m+1;for(let q=1;q<g0;q++){const i=(a+m-1+q)%n,k=ss(0,1,q/g0);off[i]=[z0[0]+(z1[0]-z0[0])*k,(z0[1]*(1-k)+z1[1]*k)*Math.pow(Math.abs(1-2*k),2),z0[2]+(z1[2]-z0[2])*k];}
  for(let i=0;i<n;i++)(out[i].of||(out[i].of=[]))[s]=off[i];}
 for(let i=0;i<n;i++)if(out[i].of){const P=out[i],E=feet(P);if(o.lift)move(P,[0,o.lift,0]);plant(P,E,P.of);}out.L=best;return out;};
/** a loop whose ends do not meet: its last frames lean over to the first */
const close=(F,k)=>{const n=F.length;return F.map((P,i)=>{const w=ss(n-k,n,i+.5);return w>0?blend(P,F[0],w*(i>=n-1?.86:1)):P;});};
/** a single frame in which the whole man is turned about, between two that agree: left over from the library, and seen as a flicker */
const turnOf=(p,q)=>{let t=0;for(let i=0;i<3;i++)for(let j=0;j<3;j++)t+=p[i*4+j]*q[i*4+j];return Math.acos(cl((t-1)/2,-1,1));};
const mend=F=>F.map((P,i)=>i&&i<F.length-1&&turnOf(F[i-1][0],P[0])>1&&turnOf(P[0],F[i+1][0])>1&&turnOf(F[i-1][0],F[i+1][0])<.4?blend(F[i-1],F[i+1],.5):P);
/** bent double and running: the run itself, lower, folded at the hips, looking up */
const stoop=F=>F.map(P0=>{const P=copy(P0),E=feet(P);move(P,[0,-.125,-.02]);turn(P,0,X,.20,1);turn(P,1,X,.20,1);turn(P,3,X,.10,1);turn(P,4,X,-.36,0);plant(P,E);return P;});
/** nobody's foot goes through the ground */
const above=F=>F.map(P=>{let q=0;const f=[0,0];for(let s=0;s<2;s++){const e=LEG[s][2],y=Math.min(ap(P[e],HEEL[s])[1],ap(P[e+1],BALL[s])[1]);if(y<-.004){f[s]=-y;q=1;}}if(!q)return P;P=copy(P);const E=feet(P);plant(P,E,[[0,f[0],0],[0,f[1],0]]);return P;});
/** more frames for something very fast, so the blade travels in a curve */
const fine=(F,m)=>{const n=F.length,o=[];for(let i=0;i<=(n-1)*m;i++)o.push(at(F,i/m));return o;};
/* ---------- the whole body behind the blow ----------
   t0 wind up, t1 the blow lands, t2 back on guard (fractions of the clip). back, go: how far the hips are drawn back and thrown in; dip: how deep; tw: how far the hips turn, and the way;
   step: how far the leading foot goes with it */
const bell=(x,a,b,c)=>x<=a||x>=c?0:x<b?ss(a,b,x):1-ss(b,c,x);
const drive=(F,o)=>{const n=F.length;return F.map((P0,i)=>{const x=i/(n-1),P=copy(P0),E=feet(P),b=bell(x,0,o.t0,(o.t0+o.t1)/2+.02),g=bell(x,o.t0*.8,o.t1,1),w=x<o.t1?g:Math.pow(g,1.35),st=x<o.t0?0:x<o.t1?ss(o.t0,o.t1,x):1-ss(o.t1+(1-o.t1)*.38,.97,x),up=(x>o.t0&&x<o.t1?sin(PI*ss(o.t0,o.t1,x)):0)+(x>o.t1+(1-o.t1)*.38&&x<.97?.7*sin(PI*ss(o.t1+(1-o.t1)*.38,.97,x)):0);
  const fo=[[0,up*.075*(o.step?1:0),st*(o.step||0)],[0,0,0]];if(o.ld)fo.reverse();move(P,[0,-(o.dip||0)*(w+.35*b),-(o.back||0)*b+(o.go||0)*w]);
  turn(P,0,Y,(o.tw||0)*(w-.75*b),1);turn(P,1,X,(o.ln||0)*w-.35*(o.ln||0)*b,1);turn(P,2,Y,(o.tw||0)*.9*(w-.8*b),1);if(o.sd)turn(P,1,Z,o.sd*(w-.5*b),1);turn(P,4,Y,-(o.tw||0)*1.5*(w-.78*b),0);turn(P,4,X,-(o.ln||0)*.7*w,0);
  /* the back heel comes up as the weight goes over the front foot */const bk=o.ld?0:1,e=LEG[bk][2],hl=w*(o.heel===undefined?.42:o.heel);if(hl>.01){const q=ap(E[e+1],PV[e+1]);const R=rotM(1,0,0,hl);E[e]=mulAt(R,E[e],q,q);}plant(P,E,fo);return P;});};
/** locked together, weapon against weapon: feet wide, weight thrown forward, giving and taking an inch at a time */
const strain=(P0,n,o={})=>{const F=[];for(let i=0;i<n;i++){const a=i/n*TAU,P=copy(P0),E=feet(P),h=sin(a),q=sin(3*a+.7);move(P,[.012*q,-.085-.012*h,.045+.040*h]);turn(P,0,X,.10+.03*h,1);turn(P,1,X,.13+.05*h,1);turn(P,2,Y,.07*q,1);turn(P,1,Z,.035*sin(2*a+1),1);turn(P,4,X,-.13-.04*h,0);turn(P,4,Y,.10*sin(a+1.2),0);
  const fo=[[.03,0,.17],[-.03,0,-.15]];if(o.ld)fo.reverse();plant(P,E,fo);F.push(P);}return F;};
/** the point driven down into a man on the ground */
const pin=F=>{const n=F.length;return F.map((P0,i)=>{const x=i/(n-1),k=ss(.04,.36,x)*(1-ss(.70,1,x)),P=copy(P0),E=feet(P);move(P,[0,-.10*k,.03*k]);turn(P,0,X,.22*k,1);turn(P,1,X,.36*k,1);turn(P,3,X,.16*k,1);turn(P,4,X,-.10*k,0);plant(P,E);return P;});};
/** a blow taken: thrown the way it was going, a step to catch himself, and he comes back up on a spring. fw,sd: which way. */
const reel=(P0,n,fps,o)=>{const F=[];for(let i=0;i<n;i++){const t=i/fps,T=(n-1)/fps,P=copy(P0),E=feet(P),e=ss(0,.095,t),out=1-ss(T*.55,T,t),k=e*Math.exp(-t*5.0)*(cos(t*8.5)*.55+.45)*2.25*out,l=e*ss(0,.16,t)*Math.exp(-Math.max(0,t-.16)*3.1)*1.50*out,j=ss(.05,.20,t)*(1-ss(T*.62,T*.97,t)),up=sin(PI*ss(.05,.20,t))+.7*sin(PI*ss(T*.62,T*.97,t));
  const fo=[[0,0,0],[0,0,0]],s=o.fw>0?0:1;fo[s]=[o.sd*.10*j,.055*up,o.fw*(o.st===undefined?.20:o.st)*j];move(P,[o.sd*.07*l,-(o.dip||.05)*l-.02*k,o.fw*.13*l]);
  turn(P,0,Y,(o.tw||0)*.4*l,1);turn(P,1,X,o.fw*.16*k+(o.fold||0)*l,1);turn(P,1,Z,-o.sd*.13*k,1);turn(P,2,Y,(o.tw||0)*(k*.8+l*.3),1);turn(P,3,X,o.fw*.12*k+(o.fold||0)*.5*l,1);turn(P,4,X,(o.nod||0)*k-(o.fold||0)*.55*l,0);turn(P,4,Y,-(o.tw||0)*.6*l,0);
  /* the free arm flies out */if(!o.two&&o.arm)turn(P,7,Z,o.arm*(k*.6+l*.5),0);plant(P,E,fo);F.push(P);}return F;};
/** shouting and shaking what they hold over their heads */
const hail=(F0,n,o)=>{const F=[],m=F0.length;for(let i=0;i<n;i++){const x=i/n,P=at(F0,x*m,true),E=feet(P),q=(x*o.beats)%1,u=q<.34?ss(0,.34,q):1-ss(.34,.96,q),c=1-u,lg=ss(.04,.42,q)*(1-ss(.42,1,q));
  move(P,[sin(x*TAU)*.018,-.050*c+.012*u,.012*c]);turn(P,1,X,.10*c-.09*u,1);turn(P,2,Y,(sin(x*TAU)*.10+.10*(u-.5))*(o.tw||1),1);
  if(!o.two){turn(P,11,X,.62*c*(o.arm||1),0);const E2=[...SUB[11]],p=jt(P,11),R=rotM(1,0,0,.62*c*(o.arm||1));for(let b=22;b<P.length;b++)P[b]=mulAt(R,P[b],p,p);const p2=jt(P,12),R2=rotM(1,0,0,-.40*c*(o.arm||1));for(const b of SUB[12])P[b]=mulAt(R2,P[b],p2,p2);for(let b=22;b<P.length;b++)P[b]=mulAt(R2,P[b],p2,p2);void E2;turn(P,7,X,-.25*lg,0);turn(P,7,Z,.10*lg,0);}
  else{const d=-.13*c;for(const b of[...SUB[6],...SUB[10]]){P[b][7]+=0;}const gr=[jt(P,9),jt(P,13)],K=[];for(const b of[9,13])K[b]=P[b].slice();reach(P,7,8,9,add(gr[0],[0,d,.05*c]),K);reach(P,11,12,13,add(gr[1],[0,d,.05*c]),K);for(let b=22;b<P.length;b++){P[b][7]+=d;P[b][11]+=.05*c;}}
  turn(P,4,X,-.13*u+.03*c,0);turn(P,4,Y,sin(x*TAU+.8)*.16,0);/* up on his toes at the top */const hl=.20*u;if(hl>.02)for(const e of[16,20]){const p=ap(E[e+1],PV[e+1]);E[e]=mulAt(rotM(1,0,0,hl),E[e],p,p);}plant(P,E);F.push(P);}return F;};
/* ---------- in the saddle ----------
   One turn of the clip is one stride of the horse; the game sets the moment from the horse itself. The feet stay in the stirrups and everything above them gives */
const ride=(P0,n,g,o={})=>{const F=[],E0=feet(P0),G=o.gun,all=o.tilt?1:0;for(let i=0;i<n;i++){const a=i/n*TAU,P=copy(P0);let y=0,z=0,ln=0,rk=0,ny=0,hd=0,rl=0;
  if(g===0){y=.002*sin(2*a);rk=.012*sin(2*a+.4);ln=.02;rl=.010*sin(a);hd=.05*sin(a+1);}
  else if(g===1){/* walk: the hips are carried forward and back twice, and side to side once */y=.008*sin(2*a+.5);z=.020*sin(2*a);rl=.040*sin(a);rk=.030*sin(2*a+2.4);ln=.03;ny=.030*sin(2*a+2.6);}
  else if(g===2){/* trot: out of the saddle on one beat, down on the next */const r=.5-.5*cos(a);y=.062*Math.pow(r,.85)+.004*sin(2*a);z=.030*r;ln=.11+.05*r;rk=.018*sin(2*a+1);ny=.014*sin(2*a);rl=.012*sin(a);}
  else{/* gallop: up off the horse's back, folding and opening with every stride */y=.050+.022*sin(a+.6);z=.045+.030*sin(a+2.2);ln=.27+.09*sin(a+.2);rk=0;ny=.065*sin(a+1.1);rl=.014*sin(a);}
  if(o.sit)y*=.45,ln*=.55;move(P,[0,y,z]);turn(P,0,Z,rl,1);turn(P,1,Z,-rl*1.5,1);turn(P,0,X,ln*.45,1);turn(P,1,X,ln*.40+rk,1);turn(P,3,X,ln*.15+rk*.5,1);turn(P,4,X,-ln*.80-rk*1.2+.014*sin(2*a+1.5),0);turn(P,4,Y,hd,0);
  /* the rein hand goes with the horse's mouth */{const h=jt(P,9),K=[];K[9]=P[9].slice();reach(P,7,8,9,add(h,[0,-.02*(g>1?1:0)+ny*.25,ny+(g===3?.06:0)]),K);}
  if(G)G(P,a,g);plant(P,E0);F.push(P);}void all;return F;};
/** a lance carried upright with its butt by the stirrup, or level along the horse's neck */
const upright=k=>(P,a,g)=>{const h=jt(P,13),K=[];K[13]=P[13].slice();const t=-(1.40-.03*sin(2*a+.6)*(g||.4))*k,R=rotM(1,0,0,t),to=add(h,[-.10*k,-.06*k+.006*sin(2*a),.06*k]);for(let b=22;b<P.length;b++)P[b]=mulAt(R,P[b],h,to);K[13]=mulAt(rotM(1,0,0,t*.62),K[13],h,h);reach(P,11,12,13,to,K);};
const level=(P,a,g)=>{const h=jt(P,13),K=[];K[13]=P[13].slice();const w=g===3?.022*sin(a+1.4):.008*sin(2*a),to=add(h,[0,w,0]);/* the point stays level however far he leans */const R=arc([P[22][2],P[22][6],P[22][10]],[.03,-.035+.012*sin(a+2)*(g===3?1:.4),1]);for(let b=22;b<P.length;b++)P[b]=mulAt(R,P[b],h,to);reach(P,11,12,13,to,K);};
/** the charge: sabre out over the horse's ears, point at the enemy, the arm giving with the gallop */
const sabre=(P,a)=>{const h=jt(P,13),S=jt(P,11),K=[];K[13]=P[13].slice();const to=add(S,[.07,.17+.030*sin(a+1.4),.47+.020*sin(a+.4)]),R=arc([P[22][2],P[22][6],P[22][10]],[.05,.16+.05*sin(a+2.2),1]);for(let b=22;b<P.length;b++)P[b]=mulAt(R,P[b],h,to);K[13]=mulAt(R,K[13],h,h);reach(P,11,12,13,to,K,[-.25,-.10,0]);};
/** the lance is drawn back, driven home with the whole body, jars, and is pulled out */
const thrust=(P0,n)=>{const F=[];for(let i=0;i<n;i++){const x=i/(n-1),b=bell(x,0,.26,.42),g=x<.44?ss(.27,.44,x):1-ss(.56,.95,x),jr=x>.44?Math.exp(-(x-.44)*16)*sin((x-.44)*70):0,P=copy(P0),E=feet(P),dn=(1-Math.max(b,g))*0;
  move(P,[0,.030*g,-.035*b+.075*g]);turn(P,0,X,.16*g-.05*b,1);turn(P,1,X,.20*g-.10*b-.05*jr,1);turn(P,2,Y,.34*g-.30*b,1);turn(P,3,Y,.16*g-.14*b,1);turn(P,4,Y,-.42*g+.36*b,0);turn(P,4,X,-.24*g+.08*b,0);
  const h=jt(P,13),K=[];K[13]=P[13].slice();const to=add(h,[.05*g,.10*g+.04*b+.012*jr+dn,.30*g-.20*b-.03*jr]);/* the point stays on the man */const R=arc([P[22][2],P[22][6],P[22][10]],[.02+.02*jr,-.10*g-.03,1]);for(let q=22;q<P.length;q++)P[q]=mulAt(R,P[q],h,to);reach(P,11,12,13,to,K);plant(P,E);F.push(P);}return F;};
/* ---------- loading, drawing, aiming: the legs and back take part ---------- */
const settleIn=(F,o)=>{const n=F.length;return F.map((P0,i)=>{const x=i/(n-1),P=copy(P0),E=feet(P),w=sin(PI*x),q=sin(TAU*x*2+.5)*w;move(P,[o.x*w+.010*q,-o.y*w-.004*Math.abs(q),o.z*w]);turn(P,0,Y,o.tw*w,1);turn(P,1,X,o.ln*w+.018*q,1);turn(P,1,Z,o.rl*w,1);turn(P,3,X,o.ln*.5*w,1);turn(P,4,X,(o.nod||0)*w,0);turn(P,4,Y,-(o.tw||0)*.4*w+.05*q,0);plant(P,E);return P;});};
/** the left hand under the fore end of the gun, fingers round it, both elbows down. z: how far along the barrel */
const hold=(P,z,o={})=>{const W=P[22],G=v=>[W[0]*v[0]+W[1]*v[1]+W[2]*v[2],W[4]*v[0]+W[5]*v[1]+W[6]*v[2],W[8]*v[0]+W[9]*v[1]+W[10]*v[2]],at=ap(W,[.004,o.y===undefined?-.034:o.y,z]),
 fx=nrm(G([-.66,.16,.73])),up=G([0,1,0]),uy=nrm(add(up,fx,-dot(up,fx))),yy=[-uy[0],-uy[1],-uy[2]],zz=crs(fx,yy),M=new Float64Array([fx[0],yy[0],zz[0],0,fx[1],yy[1],zz[1],0,fx[2],yy[2],zz[2],0]),palm=[.762,1.436,-.056],q=ap(M,palm);M[3]=at[0]-q[0];M[7]=at[1]-q[1];M[11]=at[2]-q[2];
 const K=[];K[9]=M;reach(P,7,8,9,ap(M,PV[9]),K,[.10,-.42,-.02]);if(o.elbow!==0){const Q=[];Q[13]=P[13].slice();reach(P,11,12,13,jt(P,13),Q,[-.10,-(o.elbow||.34),-.04]);}return P;};
/** the right elbow comes down to his side, most of all as the clip begins and ends, where it has to meet the way he aims */
const tuck=F=>F.map((P0,i)=>{const P=copy(P0),x=i/(F.length-1),e=v=>{v=cl(v,0,1);return v*v*(3-2*v);},w=.45+.55*Math.max(1-e(x/.26),e((x-.74)/.26)),S=jt(P,11),E=jt(P,12),A=jt(P,13),d=nrm(sub(A,S)),q=sub(E,S),o=nrm(add(q,d,-dot(q,d))),T=nrm([-.10,-.34,-.04]),Q=[];Q[13]=P[13].slice();reach(P,11,12,13,A,Q,[o[0]*(1-w)+T[0]*w,o[1]*(1-w)+T[1]*w,o[2]*(1-w)+T[2]*w]);return P;});
/* ---------- lying still ----------
   once he is down nothing of him stands in the air: a raised forearm or shin sinks to the ground, and the gun he had tips over until its muzzle rests there too. land: seconds until he hits the ground */
const FALLS=/^(s?d(back|bell|spin|knee|head|face|side|run[abc]|kn[abc]|mt[abc])|die\d|rg\d)$/;
const limp=(F,fps,land,sh)=>{/* the last moment is put right, and everything after he lands eases toward it */const n=F.length,Z=drained(F[n-1],sh),T=(n-1)/fps,a=Math.min(land-.12,T-.45),b=Math.max(a+.45,Math.min(T,land+.55));return F.map((P0,i)=>{const w=ss(a,b,i/fps);return w<.001?P0:w>.999?copy(Z):blend(P0,Z,w);});};
const drained=(P0,sh)=>{const w=1,P=copy(P0),held=()=>len(sub([P[22][3],P[22][7],P[22][11]],jt(P,13)))<.20;
 const sink=(j,e,from,lim,arm)=>{const K=jt(P,j),A=jt(P,e),d=sub(A,K),L=len(d),up=d[1];if(up<=lim)return;const S=jt(P,from);let h=[d[0],0,d[2]];const u=sub(K,S);if(Math.hypot(h[0],h[2])<L*.45)h=add(h,nrm([u[0],0,u[2]]),L*.5);const y=Math.max(.05-K[1],up+(lim-up)*w),q=cl(y,-L*.98,L*.98),r=Math.sqrt(L*L-q*q);h=nrm(h);const R=arc(d,[h[0]*r,q,h[2]*r]),gun=arm&&held();for(const b of SUB[j])P[b]=mulAt(R,P[b],K,K);if(gun)for(let b=22;b<P.length;b++)if(!nil(P[b]))P[b]=mulAt(R,P[b],K,K);};
 for(const[u,l,e,sd]of[[7,8,9,1],[11,12,13,0]]){sink(u,l,3,.05,!sd);sink(l,e,u,.05,!sd);}/* nobody lies with his shins folded flat on his own back: such a knee falls open */for(const[u,l,e]of LEG){const S=jt(P,u),K=jt(P,l),A=jt(P,e),t=nrm(sub(K,S)),d=nrm(sub(A,K)),c=dot(t,d);if(c>-.20||Math.abs(t[1])>.5)continue;const ax=nrm(crs(d,t)),R=rotM(ax[0],ax[1],ax[2],Math.acos(cl(c,-1,1))-(e===16?.42:.66));for(const b of SUB[l])P[b]=mulAt(R,P[b],K,K);}for(const[u,l,e]of LEG)sink(l,e,u,.06);
 /* a shield does not stand on its edge: it comes down flat, over him if it can */if(sh){const K=jt(P,8),A=jt(P,9),a=nrm(sub(A,K)),m=P[8],n0=[m[1],m[5],m[9]],n=nrm(add(n0,a,-dot(n0,a))),g=n0[1]<-.55?-1:1,t=nrm(add([0,g,0],a,-a[1]*g)),R=arc(n,t);for(const b of SUB[8])P[b]=mulAt(R,P[b],K,K);if(jt(P,8)[1]<.14&&g>0){const y=.14-jt(P,8)[1];for(const b of SUB[8])P[b][7]+=y*.5;}}
 const W=P[22];if(W&&!nil(W)){const o=[W[3],W[7],W[11]],d=nrm([W[2],W[6],W[10]]),tg=cl(-(o[1]-.035)/.80,-.92,.2);if(d[1]>tg+.01){const y=d[1]+(tg-d[1])*w,c=jt(P,0);let h=[d[0],0,d[2]];if(Math.hypot(h[0],h[2])<.35)h=add(h,nrm([o[0]-c[0],0,o[2]-c[2]]),.5);h=nrm(h);const r=Math.sqrt(1-y*y),R=arc(d,[h[0]*r,y,h[2]*r]);for(let b=22;b<P.length;b++)if(!nil(P[b]))P[b]=mulAt(R,P[b],o,o);}}
 return P;};
/* ---------- dying slowly, and dying under automatic fire ----------
   Made out of the falls there already are. seq: poses in a row, eased into each other */
const noise=(i,s)=>sin(i*1.7+s)*.6+sin(i*2.9+s*2.3)*.4;
/** round after round goes into him and he is not allowed to fall yet: shoulders thrown back one after the other, the gun leaving his hands, a step back at each. n: how many */
const riddle=(P0,fall,fps,n,s)=>{const F=[],per=Math.round(fps*.105),N=n*per,A=at(fall,Math.min(fall.length-1,fps*.10));for(let i=0;i<N;i++){const h=i/per|0,q=(i%per)/per,u=i/N,k=Math.exp(-q*2.6)*(q<.18?q/.18:1),sd=(h+s)%2?1:-1,P=copy(P0),E=feet(P);
  move(P,[sd*.018*k,-.05*u-.030*k,-.05*u-.045*k]);turn(P,0,Y,sd*.16*k,1);turn(P,1,X,-.20*k-.10*u,1);turn(P,2,Y,sd*.46*k,1);turn(P,3,X,-.16*k,1);turn(P,2,Z,sd*.13*k,1);turn(P,4,X,.34*k-.30*u*q,0);turn(P,4,Y,-sd*.42*k,0);
  /* the arms come away from the gun */turn(P,7,Z,(.35+.5*u)*k+.35*u,0);turn(P,11,Z,-(.30+.4*u)*k-.25*u,0);turn(P,7,Y,.4*u*k,0);
  const st=ss(.1,.8,u);plant(P,E,[[0,.02*k,-.10*st-(sd>0?.03*k:0)],[0,.02*k,.05*st]]);F.push(blend(P,A,ss(.55,1,u)));}
 return F.concat(fall.slice(Math.min(fall.length-2,Math.round(fps*.10))));};
/** down on his knees, hands at his belly, looking at what is there; and then over. at: the moment in the fall where he kneels */
const kneel=(fall,fps,x,hold)=>{const k0=Math.round((fall.length-1)*x),K=fall[k0],N=Math.round(hold*fps),F=fall.slice(0,k0);for(let i=0;i<N;i++){const t=i/fps,u=i/N,P=copy(K),E=feet(P),br=sin(t*7.5)*(1-u*.5),w=ss(0,.35,u)*(1-ss(.86,1,u));turn(P,1,X,.10*w+.045*br*w,1);turn(P,2,Z,.10*sin(t*2.3)*w,1);turn(P,3,X,.10*w,1);turn(P,4,X,(.42*ss(.05,.4,u)-.75*ss(.5,.8,u))*(1-ss(.9,1,u)),0);turn(P,4,Y,.20*sin(t*1.4)*w,0);
  const c=add(jt(P,1),[.05,-.02,.17]),g=add(jt(P,1),[-.05,.02,.16]);if(w>.01){const a=jt(P,9),b=jt(P,13);reach(P,7,8,9,add(a,sub(c,a),w),null,[.25,-.1,-.05]);reach(P,11,12,13,add(b,sub(g,b),w),null,[-.25,-.1,-.05]);}plant(P,E);F.push(P);}return F.concat(fall.slice(k0));};
/** he is down but not gone: heels dig, the back arches, an arm goes up for somebody, and it all runs out of him. face: he lies on his front, and tries to drag himself */
const linger=(fall,fps,sec,s,face)=>{const Z=fall[fall.length-1],N=Math.round(sec*fps),F=fall.slice();for(let i=1;i<=N;i++){const t=i/fps,u=i/N,k=ss(0,.12,u)*Math.pow(1-u,.75),b=sin(t*8.5+s),P=copy(Z),q=noise(t*2.2,s);
  turn(P,1,X,(face?-.16:-.13)*k*(.6+.4*b),0);turn(P,3,X,(face?-.22:-.10)*k*(.5+.5*sin(t*2.1+s)),0);turn(P,4,Y,.55*k*sin(t*2.7+s*2),0);turn(P,4,X,(face?-.45:-.20)*k*(.6+.4*sin(t*1.9)),0);
  const lg=(U,L,ph)=>{const a=k*(.5+.5*sin(t*3.6+ph));turn(P,U,X,-(face?.10:.55)*a,0);turn(P,L,X,(face?.25:.95)*a,0);};lg(14,15,s);lg(18,19,s+2.6);
  /* the near arm searches; the other lies where it fell */const S=jt(P,face?11:7),H0=jt(P,face?13:9),up=k*ss(.05,.25,u)*(1-ss(.55,.80,u)),to=face?add(S,[(.10+.08*q),-.02+.10*up,.52]):add(S,[.10+.10*q,.50*up+.02,.18+.10*sin(t*2.4)]);if(up>.01)reach(P,face?11:7,face?12:8,face?13:9,add(H0,sub(to,H0),up),null,face?[-.3,.05,0]:[.3,.05,0]);
  if(P[22]&&!nil(P[22]))for(let j=22;j<P.length;j++)P[j]=Z[j].slice();F.push(P);}return F;};
/* ---------- which clip gets what ---------- */
const STEP={walk:1.5,mpt:1.5,run:2.24,msh:1.32,swalk:1.32,jwalk:1.32,bwalk:1.32,kwalk:1.32,pwalk:1.32,srun:2.24,jrun:2.24,brun:2.24,krun:2.24,prun:2.24,crun:2.2};
const DROP=new Set(['slash','skick','ish']);
const IDLE={idle:[1,0],gidle:[1,1.3],idle2:null,sidle:[1,.5],jidle:[1,2.1],bidle:[1,2.9],kidle:[.8,.9],kidle2:[1,3.6],pidle:[1,1.9],pgrd:[.7,2.4],ipt:[1.1,.3],iord:[.45,1],iordw:[1.1,1.7],aim:[.32,.2],kaim:[0,1.1]};
const BLOW={kc1:{t0:.24,t1:.44,back:.05,go:.20,dip:.075,tw:.10,ln:.20,step:.26},kc2:{t0:.22,t1:.42,back:.05,go:.17,dip:.055,tw:-.24,ln:.12,step:.22},kc3:{t0:.22,t1:.42,back:.04,go:.17,dip:.055,tw:.24,ln:.10,step:.22},kc4:{t0:.20,t1:.42,back:.06,go:.24,dip:.060,tw:.14,ln:.16,step:.30},kblk:{t0:.02,t1:.22,back:0,go:-.07,dip:.045,tw:-.10,ln:-.07,step:0,heel:0},
 pst1:{t0:.24,t1:.44,back:.09,go:.27,dip:.070,tw:.16,ln:.19,step:.32},pst2:{t0:.24,t1:.44,back:.08,go:.24,dip:.045,tw:.18,ln:.13,step:.28},pst3:{t0:.26,t1:.47,back:.05,go:.18,dip:.075,tw:.05,ln:.24,step:.22},
 sslash:{t0:.25,t1:.42,back:.02,go:.10,dip:.04,tw:.08,ln:.07,step:.12},scut:{t0:.30,t1:.72,back:.02,go:.09,dip:.035,tw:.08,ln:.06,step:.10},sbash:{t0:.05,t1:.20,back:.04,go:.24,dip:.05,tw:-.08,ln:.14,step:.26},sblock:{t0:.02,t1:.12,back:0,go:-.06,dip:.02,tw:.05,ln:-.05,step:0,heel:0}};
const HURT={shit:{fw:-1,sd:.25,tw:.42,nod:-.30,two:1,dip:.06},shit2:{fw:-.7,sd:-.5,tw:-.40,nod:.10,fold:.24,two:1,dip:.09},ghit:{fw:-1,sd:.35,tw:.50,nod:-.34,two:1},ghit2:{fw:-.55,sd:-.45,tw:-.38,nod:.16,fold:.36,two:1,dip:.10},bhit:{fw:-1,sd:-.35,tw:-.48,nod:-.32},jhit:{fw:-.9,sd:.4,tw:.46,nod:-.28,arm:.4},khit:{fw:-1,sd:-.3,tw:-.44,nod:-.30,two:1},phit:{fw:-.9,sd:.35,tw:.40,nod:-.26,two:1},sknock:{fw:-1.5,sd:.2,tw:.55,nod:-.40,two:1,dip:.13,st:.24},hit:{fw:-1,sd:.3,tw:.45,nod:-.30,two:1}};
/* ---------- the bow ----------
   The whole shot, made from where the hands have to be. Over the shoulder for an arrow, down to the string, up with the bow, back to the corner of the mouth with the elbow high, a breath while it is held;
   then the string goes, the hand flies back past the ear, the bow jumps and tips forward, and he reaches for the next. Bones: 22 the bow, 23 the middle of the string, 24 the arrow (nothing at all while there is none).
   D: the packed draw, whose last frame knows how a bow lies in the hand. S: how he stands */
const bowman=(D,S)=>{const B=D[D.length-1],o=m=>[m[3],m[7],m[11]],g0=o(B[22]),n0=o(B[23]),d0=nrm(sub(g0,n0)),FT=feet(B),lerp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),dirs=(a,b,k)=>nrm(lerp(a,b,k)),NIL=new Float64Array(12);
 /* sh: how far the right shoulder is lifted level with the left again */const body=w=>{/* side on to the enemy the whole time; between two shots the back straightens and the chest comes round a little */const P=copy(B);turn(P,1,[0,1,0],-.42*(1-w),0);{const p=jt(P,1),q=jt(P,4),u=nrm(sub(q,p)),R=arc(u,nrm([u[0]*(1-.75*(1-w)),1,u[2]*(1-.75*(1-w))]));for(const i of SUB[1])P[i]=mulAt(R,P[i],p,p);}turn(P,5,[0,1,0],.36*(1-w),0);const a=jt(P,7),b=jt(P,11),l=nrm([a[0]-b[0],0,a[2]-b[2]]),ax=nrm(crs([0,1,0],l)),k=.30*w,h0=jt(P,11)[1];turn(P,2,ax,k,0);if(jt(P,11)[1]<h0)turn(P,2,ax,-2*k,0);const nk=jt(P,4);turn(P,5,ax,jt(P,11)[1]>h0?-.10*w:.10*w,0);void nk;plant(P,FT);return P;};
 const full=body(1),an=ap(full[5],[-.050,1.652,.050]),da=nrm([.07,.23,.97]),dl=nrm([-.50,-.42,.76]),Gl=[.17,1.10,.31],rest=.17,off9=sub(jt(B,9),g0),off13=sub(jt(B,13),n0),rot=(R,v)=>[R[0]*v[0]+R[1]*v[1]+R[2]*v[2],R[3]*v[0]+R[4]*v[1]+R[5]*v[2],R[6]*v[0]+R[7]*v[1]+R[8]*v[2]];
 let sf=.62;const L7=jt(full,7),arm=len(sub(jt(full,8),L7))+len(sub(jt(full,9),jt(full,8)));for(;sf>.36;sf-=.01)if(len(sub(add(add(an,da,sf),rot(arc(d0,da),off9)),L7))<arm*.985)break;const Ga=add(an,da,sf);
 /** one frame. w: how far into the archer's stance; G, d: the grip and where the bow looks; s: how far back the string is; rh: where the right hand is, or nothing when it is on the string; ad: which way the arrow points, or 0 for none */
 const frame=(w,G,d,s,rh,ad,el)=>{const P=body(w),R=arc(d0,d),N=add(G,d,-s);P[22]=mulAt(R,B[22],g0,G);P[23]=mulAt(R,B[23],n0,N);const EL=[],ER=[];for(const i of SUB[9])EL[i]=mulAt(R,B[i],[0,0,0],[0,0,0]);reach(P,7,8,9,add(G,rot(R,off9)),EL,[.10,-.10,0]);
  const h=rh||add(N,rot(R,off13)),Rh=ad&&rh?arc(d0,ad):R;for(const i of SUB[13])ER[i]=mulAt(Rh,B[i],[0,0,0],[0,0,0]);reach(P,11,12,13,h,ER,lerp([-.16,-.26,-.06],[-.30,.20,-.16],el));P[24]=ad?(()=>{const q=rh?arc(d0,ad):R;return mulAt(q,B[24],o(B[24]),rh?sub(jt(P,13),rot(q,off13)):N);})():NIL.slice();return P;};
 const hr=[-.24,1.16,.10],key=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1];return lerp(a[1],b[1],ss(a[0],b[0],t));},wl=.34,NL=add(add(Gl,dl,-rest),rot(arc(d0,dl),off13)),F=[];
 /* where the arrows are: behind the shoulder of his drawing arm, whichever way he stands */const lo=body(wl),sh=jt(lo,11),M4=lo[4],bk4=nrm([-M4[2],-M4[6]*.3,-M4[10]]),Qv=add(add(sh,bk4,.17),[0,.20,0]),Qu=add(add(sh,bk4,.06),[0,.43,0]),Qs=add(add(sh,bk4,-.10),[-.10,.22,0]);const nock=[];for(let i=0;i<20;i++){const t=i/19,G=add(Gl,[0,.012*sin(t*PI),0]),h=key([[0,hr],[.17,Qs],[.32,add(Qv,[0,.03,0])],[.42,Qv],[.56,Qu],[.70,add(Qs,[.02,.02,.10])],[.90,add(NL,[-.03,.05,-.05])],[1,NL]],t),ad=t<.40?0:dirs([bk4[0]*.25,-.96,bk4[2]*.25],dl,ss(.54,.88,t));nock.push(frame(wl,G,dl,rest,t>.985?null:h,ad,ss(.05,.3,t)*(1-ss(.5,.8,t))*.7));}
 const draw=[];for(let i=0;i<32;i++){const t=i/20,u=ss(0,.62,t),p=ss(.34,1.02,t),q=t>1.02?1:0,tr=q*.0028,G=add(lerp(Gl,Ga,u),[sin(t*37)*tr,-.05*sin(u*PI)*.4+sin(t*29+1)*tr,.05*sin(u*PI)]),d=dirs(dl,da,ss(.05,.60,t));draw.push(frame(wl+(1-wl)*ss(0,.8,t),G,d,rest+(sf-rest)*p+(q?.006*ss(1.02,1.5,t):0),null,d,ss(.2,.9,t)));}
 const loose=[];for(let i=0;i<20;i++){const t=i/20,k=ss(.03,.32,t),dn=ss(.34,.95,t),tip=add(da,[0,-1,0],.55*k),d=dirs(nrm(tip),dl,dn),G=add(lerp(add(Ga,[0,-.05*k,.02*k]),Gl,dn),da,.035*Math.exp(-t*13)*sin(t*44+.6)),bk=add(add(an,da,-.17),[-.07,.035,0]),h=key([[0,add(an,rot(arc(d0,da),off13))],[.10,bk],[.36,add(bk,[-.02,-.03,.01])],[.95,hr]],t);loose.push(frame(1+(wl-1)*ss(.30,.95,t),G,d,rest+.055*Math.exp(-t*12)*Math.cos(t*80),h,0,1-ss(.35,.8,t)));}
 return{nock,draw,loose};};
const SPARE0=96;const FAST={sca:2,scb:2,scc:2,rcut2:2,rcut3:2,kc1:2,kc2:2,kc3:2,kc4:2,pst1:2,pst2:2,pst3:2};
/** anim: {bones, frames, d, clips}. un turns its text into bytes. era: '', 'eras' or 'jp'. room: how many rows the finished table may have */
const rework=(an,un,room,ns,top)=>{const TOP=top||4096;/* ns: rows kept for poses caught between two moves. The Japanese pack shares the ones the other armies have */const SPARE=ns===undefined?SPARE0:ns,nb=an.bones,u=new Uint16Array(un(an.d)),C=an.clips,RW=nb*12,rows=[],clips={};let n=0;
 const get=c=>{const[s,k]=C[c],F=[];for(let i=0;i<k;i++){const P=[];for(let b=0;b<nb;b++){const m=new Float64Array(12),o=(s+i)*RW+b*12;for(let j=0;j<12;j++)m[j]=hf(u[o+j]);P.push(m);}F.push(P);}return F;};
 const put=(c,F,fps,more)=>{clips[c]=[n,F.length,fps,...(more||[])];const o=new Uint16Array(F.length*RW);let q=0;for(const P of F)for(let b=0;b<nb;b++)for(let j=0;j<12;j++)o[q++]=th(P[b][j]);rows.push(o);n+=F.length;};
 const made={};const keep=c=>{const[s,k,...r]=C[c];clips[c]=[n,k,...r];rows.push(u.subarray(s*RW,(s+k)*RW));n+=k;};
 const spare=()=>(room||4096)-an.frames-120-SPARE;let extra=0;const can=k=>{if(extra+k>spare())return false;extra+=k;return true;};
 for(const c in C){if(DROP.has(c)){extra-=C[c][1];continue;}const[,k,fps]=C[c];let F=null,f=fps,m=null;
  if(IDLE[c]){const[q,s]=IDLE[c];F=alive(get(c)[0],40,{k:q,seed:s,b:c==='aim'||c==='kaim'?.55:1});if(c==='aim'||c==='kaim')F.forEach(P=>hold(P,.30));f=c==='aim'||c==='kaim'?8:5;}
  else if(STEP[c]){F=get(c==='crun'?'run':c);if(c!=='walk'&&c!=='mpt')F=close(F,4);if(c==='crun'){F=stoop(F);f=24;}F=stride(F,STEP[c]);}
  else if(HURT[c]){const G=get(c==='sknock'?'shit':c);F=reel(G[G.length-1],c==='hit'?14:c==='sknock'?22:17,24,HURT[c]);f=24;}
  else if(BLOW[c])F=drive(get(c),BLOW[c]);
  else if(c==='cheer')F=hail(get(c),36,{beats:2}),f=16;else if(c==='cheer2')F=hail(get(c),30,{beats:2,two:1}),f=15;else if(c==='cheer3')F=close(get(c),12);
  else if(c==='reload')F=tuck(settleIn(get(c),{x:-.022,y:.030,z:-.015,tw:-.10,ln:.05,rl:.025,nod:.16}));
  else if(c==='bdraw'&&C.bidle&&C.bloose&&!C.bnock&&can(20)){const W=bowman(get(c),get('bidle')[0]);put('bnock',W.nock,20);put('bloose',W.loose,20);F=W.draw;}
  else if(c==='bloose'&&clips.bnock)continue;
  else if(c==='bdraw'){F=get(c).map((P0,i,a)=>{const x=i/(a.length-1),P=copy(P0),E=feet(P),w=ss(.12,.62,x);move(P,[0,-.012*w,-.030*w]);turn(P,1,X,-.055*w,1);turn(P,2,X,-.030*w,1);plant(P,E);return P;});}
  else if(c==='bloose'){F=get(c).map((P0,i,a)=>{const t=i/fps,P=copy(P0),E=feet(P),w=1-ss(.05,.75,t),k=Math.exp(-t*9)*sin(t*26);move(P,[0,-.012*w,-.030*w+.018*k]);turn(P,1,X,-.085*w+.05*k,1);plant(P,E);return P;});}
  else if(c==='sca'||c==='scb'||c==='scc'||c==='getup'||c==='getupf'||c==='throw'||c==='jthrow'||c==='stab'||c==='stab2'){F=mend(get(c));if(c==='scb')F.pop();F=above(F);}
  else if(FALLS.test(c)){m=C[c].slice(3);F=limp(get(c),fps,m[0]||k/fps*.55,!!C.sdback);}
  else if(c==='mount'){const P=get(c)[0];put('mount',ride(P,32,0),8);put('mwalk',ride(P,20,1),20);put('mtrot',ride(P,20,2),20);put('mgal',ride(P,20,3),20);put('mchg',ride(P,20,3,{gun:sabre}),20);extra+=60;continue;}
  else if(c==='lance'){const P=get(c)[0],U=upright(1);put('lance',ride(P,32,0,{gun:U}),8);put('lwalk',ride(P,20,1,{gun:U}),20);put('ltrot',ride(P,20,2,{gun:U,sit:1}),20);put('lgal',ride(P,20,3,{gun:level,sit:1}),20);put('lcouch',ride(P,24,0,{gun:level}),8);extra+=90;continue;}
  else if(c==='lstab'){F=thrust(get(c)[0],32);f=24;}
  if(!F){keep(c);continue;}
  if(FALLS.test(c)&&F)made[c]=[F,fps,m];
  if(FAST[c]&&can(F.length)){F=above(fine(F,2));f*=2;}extra+=F.length-k;put(c,F,f,m);}
 /* on guard with the bayonet: low behind the point, left foot leading, weight shifting from one leg to the other */
 if(C.stab&&can(32)){const G0=copy(get('stab')[0]),E0=feet(G0);move(G0,[0,-.045,.01]);turn(G0,1,X,.07,1);turn(G0,4,X,-.05,0);plant(G0,E0);const F=alive(G0,32,{k:2.1,seed:4.1,b:1.7});F.forEach((P,i)=>{const a=i/32*TAU,E=feet(P);move(P,[0,-.010*(1-cos(4*a)),.022*sin(2*a+.6)]);turn(P,2,Y,.045*sin(3*a+1),1);plant(P,E);});put('engd',F,9);}
 {const mid=(c,x)=>{const F=get(c);return F[Math.round((F.length-1)*x)];},hold1=(nm,c,x,o)=>{if(C[c]&&!C[nm]&&n+12<(room||4096)-SPARE)put(nm,strain(mid(c,x),12,o),5.25);};hold1('bindg','parry',.45);hold1('binds','sguard',.9);hold1('bindk','kblk',.5,{ld:1});}
 /* the same blow from the other side, and from behind */for(const[nm,c,o]of[['khit2','khit',{fw:-.8,sd:.45,tw:.42,nod:.12,fold:.18,two:1,dip:.09}],['phit2','phit',{fw:-.7,sd:-.45,tw:-.40,nod:.12,fold:.22,two:1,dip:.09}],['ghitf','ghit',{fw:.95,sd:.2,tw:.22,nod:-.34,two:1,dip:.07}],['shitf','shit',{fw:.95,sd:-.2,tw:-.22,nod:-.34,two:1,dip:.07}],['khitf','khit',{fw:.95,sd:.2,tw:.22,nod:-.34,two:1,dip:.07}],['phitf','phit',{fw:.9,sd:-.2,tw:-.20,nod:-.32,two:1,dip:.07}]])if(C[c]&&!C[nm]&&n+17<(room||4096)-SPARE-60){const G=get(c);put(nm,reel(G[G.length-1],17,24,o),24);}
 if(C.stab&&C.parry&&n+32<(room||4096)-SPARE)put('stabd',pin(above(mend(get('stab')))).filter((_,i)=>i%2===0),C.stab[2]/2);
 if(C.crun&&C.idle&&!C.sidle&&can(26))put('climb',scale(get('idle')[0],26,1.42/1.14*26/26),26);
 /* what a modern rifleman does with his hands, and his feet in a trench */if(C.mpt&&C.kaim&&C.aim&&C.crun&&!C.sidle&&n+250<(room||4096)-SPARE)try{const A=hold(copy(get('aim')[0]),.30),K=hold(copy(get('kaim')[0]),.30);put('bolt',boltF(A,20),24);put('kbolt',boltF(K,20),24);put('load',fillF(A,48,{right:1,low:.13,keys:CLIPK}),16);put('kload',fillF(K,40,{right:1,low:.04,keys:CLIPK}),14);put('feed',fillF(A,52,{low:.13,up:.30,roll:-.35,keys:SHELLK}),18);put('pump',pumpF(A,14),24);put('leap',leapF(A,28),24);put('stalk',stalkF(stride(get('walk'),STEP.walk),A),C.walk[2]);}catch(e){if(typeof console!=='undefined')console.warn('drill',e);}
 /* the slow ones and the riddled ones: only for the men who carry guns, and only while there is room */if(room===4096&&C.dback&&C.kaim&&C.aim){const J=(nm,src,f)=>{const q=made[src];if(!q)return;let[F,fps,m]=q;const G=f(F,fps);if(!G||n+G[0].length>(room||4096)-SPARE)return;put(nm,above(G[0]),fps,[G[1]+(m[0]||.6),m[1]||0,m[2]||0,...m.slice(3)]);};const A=()=>get('aim')[0];
  J('drida','dback',(F,f)=>[riddle(A(),F,f,5,0),5*.105]);J('dridb','dspin',(F,f)=>[riddle(A(),F,f,4,1),4*.105]);J('dridc','dknee',(F,f)=>[riddle(A(),F,f,6,0),6*.105]);J('dslow','dknee',(F,f)=>[kneel(F,f,.42,1.5),1.5]);J('dlna','dback',(F,f)=>[linger(F,f,5,.4,0),0]);J('dlnb','dbell',(F,f)=>[linger(F,f,4.2,2.1,0),0]);J('dlnc','dface',(F,f)=>[linger(F,f,5,1.3,1),0]);}
 /* the wounded and the frightened of the modern war (md-wounded.js) */if(root.HG_WOUNDCLIPS&&room===4096&&C.dback&&C.kaim&&C.aim&&n+1000<4096-SPARE+40)try{root.HG_WOUNDCLIPS({get,put,made,copy,turn,move,reach,plant,feet,jt,ap,add,sub,blend,rotM,mulAt,reel,ss,drained,PV,LEG,stride,above});}catch(e){if(typeof console!=='undefined')console.warn('wounded',e);}
 /* empty rows at the end, where a man caught between two moves has his exact pose written down */const free=[n,SPARE];rows.push(new Uint16Array(SPARE*RW));n+=SPARE;const base=n;
 /* moves only some armies have, after everything that is shared */if(C.sidle&&C.srun&&C.sguard&&C.jthrow){let hg0=null;if(n+300<TOP){const G=hoplite(get,c=>stride(close(get(c),4),STEP[c]));for(const c in G)put(c,above(G[c][0]),G[c][1]);
   /* and what a blow does to him, the spear still in his fist */const g=hg0=G.hgrd[0][0];if(n+63+185<TOP)for(const[nm,k,o]of[['hhit',17,{fw:-1,sd:.30,tw:.40,nod:-.28,two:1,dip:.07}],['hhit2',17,{fw:-.7,sd:-.45,tw:-.38,nod:.10,fold:.22,two:1,dip:.09}],['hhitf',17,{fw:.95,sd:.2,tw:.22,nod:-.30,two:1,dip:.07}],['hblk',12,{fw:-.55,sd:.05,tw:.12,nod:.05,two:1,dip:.07,st:.10}]])put(nm,above(reel(g,k,24,o)),24);}if(n+185<TOP)wards(get,put);if(n+250<TOP)try{const D=fencer(get);for(const c in D.o)put(c,above(D.o[c][0]),D.o[c][1]);/* the same guards with the spear held high */if(hg0){const hr={to:[-.235,.36,-.02],dir:[.10,-.10,.99]},q=D.guards(hg0,hr,[-.5,-.05,-.15]);put('hbh',above(q.dbh[0]),24);put('hbs',above(q.dbs[0]),24);
   /* the spear swung down like an axe when they are too close to stab */put('hcut',above(acted(hg0,26,[{x:0,...hr},{x:.32,to:[-.30,.50,-.12],dir:[-.05,.80,.60],tw:-.34,ln:-.10,hz:-.05,sh:[.04,0,0,0,.06]},{x:.44,to:[-.20,.44,.20],dir:[.02,.45,.89],tw:.04,ln:.10,hz:.06,st:.14,sh:[.08,-.05,-.04,0,.14]},{x:.52,to:[-.12,.14,.40],dir:[.10,-.16,.98],tw:.26,ln:.22,hz:.12,hy:-.05,st:.18,sh:[.10,-.08,-.06,0,.18]},{x:.66,to:[-.12,.02,.36],dir:[.14,-.36,.92],tw:.28,ln:.22,hz:.11,hy:-.06,st:.18,sh:[.08,-.06,-.05,0,.14]},{x:.84,to:[-.22,.22,.10],dir:[.10,-.05,.99],tw:.04,ln:.06,hz:.03,st:.05,sh:[.02,-.02,0,0,.04]},{x:1,...hr}],[-.5,-.05,-.15])),24);}}catch(e){if(typeof console!=='undefined')console.warn('fencer '+(e&&e.stack||e));}}
 if(top&&C.sidle&&C.sguard&&n+1300<TOP&&nb>24)try{lines(get,c=>stride(close(get(c),4),STEP[c]),put);}catch(e){if(typeof console!=='undefined')console.warn('lines '+(e&&e.stack||e));}
 const d=new Uint16Array(n*RW);let q=0;for(const r of rows){d.set(r,q);q+=r.length;}
 /* what he does not carry waits in his hand, folded to nothing, and not at the middle of the world */if(top&&nb>24)for(let f=0;f<n;f++){const w=f*RW+22*12,a=w+24;if((d[a]&0x7fff)<0x2600&&(d[a+4]&0x7fff)<0x2600&&(d[a+8]&0x7fff)<0x2600){d[a+3]=d[w+3];d[a+7]=d[w+7];d[a+11]=d[w+11];}}
 return{bones:nb,frames:n,base,clips,free,d:{ready:d.buffer}};};
/** the right fist, with the spear in it, goes to a place and the spear points along dir; the arm follows. to: from the middle of the chest */
const spearTo=(P,to,dir,pole)=>{const c=jt(P,3),g=[P[22][3],P[22][7],P[22][11]],R=arc([P[22][2],P[22][6],P[22][10]],dir),A=jt(P,13),d=sub(g,A),off=[0,1,2].map(i=>R[i*3]*d[0]+R[i*3+1]*d[1]+R[i*3+2]*d[2]),E=[];E[13]=mulAt(R,P[13],A,A);reach(P,11,12,13,sub(add(c,to),off),E,pole||[-.35,-.45,-.10]);const G=add(jt(P,13),off);P[22]=mulAt(R,P[22],g,G);return P;};
/** the round shield covers him from chin to knee: the elbow comes down by d and the shield goes with it, still upright */
const lowShield=(P,d)=>{const S=jt(P,7),A=jt(P,8),v=sub(A,S),L=Math.hypot(...v),w=nrm([v[0],v[1]-d,v[2]]),B=add(S,w,L),m=sub(B,A);P[7]=mulAt(arc(v,w),P[7],S,S);for(const b of[8,9,10])for(let k=0;k<3;k++)P[b][3+k*4]+=m[k];return P;};
/** standing with the spear upright, marching, running with it level, on guard with it held overhand above the shield rim, and two thrusts from there: at the face, and down over the other man's shield */
const hoplite=(get,step)=>{const o={},UP=nrm([-.05,.985,.16]),bob=(a,k)=>sin(a)*k;
 {const F=alive(get('sidle')[0],36,{k:.9,seed:1.3,b:1.1});F.forEach((P,i)=>{const a=i/36*TAU;lowShield(P,.17);spearTo(P,[-.285,-.20,.17],nrm([-.05+bob(a,.018),.985,.13+bob(a+1,.02)]));});o.hidle=[F,7];}
 {const F=step('swalk');F.forEach((P,i)=>{const a=i/F.length*TAU*2;lowShield(P,.20);spearTo(P,[-.275,-.19+bob(a,.010),.16],nrm([-.04,.97,.22+bob(a+.8,.025)]));});o.hwalk=[F,24];}
 /* the phalanx on the march, spears down: the front rank carries them level over the rim of the shield, the second passes them over the shoulders in front, the third holds them at a slant over everybody's heads */
 for(const[nm,to,d,pole]of[['hadv1',[-.265,.185,.10],[.035,-.035,.99],[-.45,-.55,-.10]],['hadv2',[-.285,.265,.06],[.020,.055,.99],[-.50,-.45,-.10]],['hadv3',[-.300,.02,.20],[.0,.62,.78],[-.45,-.50,-.10]]]){const F=step('swalk');F.forEach((P,i)=>{const a=i/F.length*TAU*2;lowShield(P,.19);turn(P,1,X,.05,1);turn(P,4,X,-.04,0);spearTo(P,[to[0],to[1]+bob(a,.011),to[2]+bob(a+1.2,.012)],nrm([d[0]+bob(a*.5,.010),d[1]+bob(a+.7,.013),d[2]]),pole);});o[nm]=[F,24];}
 {const F=step('srun');F.forEach((P,i)=>{const a=i/F.length*TAU*2;lowShield(P,.11);spearTo(P,[-.255,-.27+bob(a,.018),.03],nrm([.05,.10+bob(a+.6,.03),.99]),[-.4,-.1,-.5]);});o.hrun=[F,24];}
 const G0=get('sguard'),g0=lowShield(blend(get('sidle')[0],G0[Math.round((G0.length-1)*.9)],.34),.24),HI=[-.235,.36,-.02],hd=nrm([.10,-.10,.99]);
 {const F=alive(g0,28,{k:1.3,seed:2.7,b:1.6});F.forEach((P,i)=>{const a=i/28*TAU;spearTo(P,[HI[0],HI[1]+bob(a*2,.012),HI[2]+bob(a*2+1,.022)],nrm([hd[0],hd[1]+bob(a,.02),hd[2]]),[-.5,-.05,-.15]);});o.hgrd=[F,9];}
 const thrust2=(n,low)=>{const F=[];for(let i=0;i<n;i++){const x=i/(n-1),b=x<.26?ss(0,.26,x):x<.42?1-ss(.26,.42,x):0,g=x<.26?0:x<.42?ss(.26,.42,x):1-ss(.50,1,x),P=copy(g0),E=feet(P);/* the hips and the shoulder go with it */move(P,[0,-.020*b-.035*g,-.05*b+.17*g]);turn(P,1,Y,-.18*b+.34*g,1);turn(P,2,Y,-.10*b+.16*g,1);turn(P,1,X,-.05*b+(low?.20:.12)*g,1);turn(P,4,X,-.10*g,0);plant(P,E,[[0,sin(PI*cl((x-.2)/.24,0,1))*.05,.16*g],null]);
   spearTo(P,[HI[0]+.10*g,HI[1]+.03*b-(low?.10:.05)*g,HI[2]-.13*b+.50*g],nrm([hd[0]+.02*g,hd[1]+(low?-.30:.02)*g,hd[2]]),[-.5,-.05,-.15]);F.push(P);}return F;};
 o.hst1=[thrust2(24,0),24];o.hst2=[thrust2(26,1),24];return o;};
/* ---------- sword and shield, man to man ----------
   Blows big enough to be read from above, and the guards that answer them. Each is a few key poses with a smooth path through them. to: where the fist is, from the middle of the chest (x: his left, y: up, z: ahead);
   dir: where the blade points; tw, ln: chest turned to the left, leaning ahead; hz, hy: hips; st: a step with the left foot; sh: the shield, moved left, up, ahead, tipped back, turned out */
const shieldTo=(P,o)=>{const S=jt(P,7),A=jt(P,8),v=sub(A,S),L=len(v),B=add(S,nrm(add(v,[o[0],o[1],o[2]])),L),m=sub(B,A);P[7]=mulAt(arc(v,sub(B,S)),P[7],S,S);for(const b of[8,9,10])for(let k=0;k<3;k++)P[b][3+k*4]+=m[k];const E=jt(P,8);if(o[3]){const R=rotM(1,0,0,-o[3]);for(const b of[8,9,10])P[b]=mulAt(R,P[b],E,E);}if(o[4]){const R=rotM(0,1,0,o[4]);for(const b of[8,9,10])P[b]=mulAt(R,P[b],E,E);}return P;};
const KEYV=k=>[...k.to,...k.dir,k.tw||0,k.ln||0,k.hz||0,k.hy||0,k.st||0,...(k.sh||[0,0,0,0,0]),k.nod||0],along=(K,x)=>{let i=0;while(i<K.length-2&&x>K[i+1].x)i++;const a=K[i],b=K[i+1],h=b.x-a.x,u=cl((x-a.x)/h,0,1),p=K[i-1],q=K[i+2],A=a.v,B=b.v;return A.map((y,j)=>{const m0=p?(B[j]-p.v[j])/(b.x-p.x)*h:0,m1=q?(q.v[j]-y)/(q.x-a.x)*h:0,u2=u*u,u3=u2*u;return y*(2*u3-3*u2+1)+m0*(u3-2*u2+u)+B[j]*(-2*u3+3*u2)+m1*(u3-u2);});};
const acted=(G0,n,keys,pole)=>{const K=keys.map(k=>({x:k.x,v:KEYV(k)})),F=[];for(let i=0;i<n;i++){const v=along(K,i/(n-1)),P=copy(G0),E=feet(P);move(P,[0,v[9],v[8]]);turn(P,1,Y,v[6]*.45,1);turn(P,2,Y,v[6]*.35,1);turn(P,3,Y,v[6]*.20,1);turn(P,1,X,v[7]*.6,1);turn(P,3,X,v[7]*.4,1);turn(P,4,Y,-v[6]*.80,0);turn(P,4,X,v[16]-v[7]*.5,0);plant(P,E,[[0,sin(PI*cl(v[10]/.2,0,1))*.03,v[10]],null]);shieldTo(P,v.slice(11,16));spearTo(P,[v[0],v[1],v[2]],nrm([v[3],v[4],v[5]]),pole);F.push(P);}return F;};
const fencer=get=>{const o={},G=get('sguard'),R={to:[-.33,-.12,.10],dir:[.12,.50,.86]},B=blend(get('sidle')[0],G[Math.round((G.length-1)*.10)],.42);
 {const F=alive(spearTo(copy(B),R.to,nrm(R.dir)),28,{k:1.5,seed:1.9,b:1.6});F.forEach((P,i)=>{const a=i/28*TAU;spearTo(P,[R.to[0]+.012*sin(a),R.to[1]+.020*sin(a*2),R.to[2]+.018*sin(a*2+1)],nrm([R.dir[0]+.03*sin(a+1),R.dir[1]+.04*sin(a*2),R.dir[2]]));shieldTo(P,[0,.012*sin(a*2+2),.015*sin(a*2),0,0]);});o.dgrd=[F,10];}
 const k0={x:0,...R},k1={x:1,...R};
 /* down from above */o.dvh=[acted(B,26,[k0,{x:.20,to:[-.34,.34,-.06],dir:[-.05,.95,-.25],tw:-.30,ln:-.08,hz:-.05,hy:-.01,sh:[.06,-.02,-.02,0,.10]},{x:.34,to:[-.24,.50,-.14],dir:[.12,.62,-.78],tw:-.42,ln:-.12,hz:-.06,hy:.01,st:.02,sh:[.10,-.05,-.04,0,.16]},{x:.45,to:[-.14,.46,.26],dir:[.06,.86,.50],tw:.02,ln:.08,hz:.06,hy:-.02,st:.16,sh:[.14,-.10,-.06,0,.24]},{x:.52,to:[-.04,.18,.54],dir:[.10,.02,1],tw:.26,ln:.20,hz:.13,hy:-.05,st:.18,sh:[.14,-.12,-.08,0,.26]},{x:.64,to:[.10,-.16,.42],dir:[.42,-.62,.66],tw:.40,ln:.26,hz:.12,hy:-.07,st:.18,sh:[.12,-.10,-.06,0,.22]},{x:.82,to:[-.12,-.18,.24],dir:[.30,.05,.95],tw:.14,ln:.10,hz:.04,hy:-.03,st:.06,sh:[.04,-.03,0,0,.08]},k1]),24];
 /* wide, from his right to his left, at the head */o.dvs=[acted(B,26,[k0,{x:.18,to:[-.48,.08,-.02],dir:[-.60,.62,-.50],tw:-.38,ln:-.02,hz:-.03,sh:[.08,-.03,-.02,0,.12]},{x:.32,to:[-.52,.22,-.06],dir:[-.72,.30,-.62],tw:-.62,ln:0,hz:-.04,hy:-.02,sh:[.14,-.08,-.06,0,.24]},{x:.44,to:[-.42,.24,.32],dir:[-.80,.14,.58],tw:-.10,ln:.08,hz:.06,hy:-.03,st:.14,sh:[.20,-.13,-.10,0,.36]},{x:.51,to:[-.10,.22,.52],dir:[-.02,.08,1],tw:.30,ln:.13,hz:.11,hy:-.04,st:.16,sh:[.22,-.15,-.12,0,.40]},{x:.62,to:[.20,.14,.36],dir:[.92,.02,.38],tw:.62,ln:.13,hz:.10,hy:-.04,st:.16,sh:[.18,-.14,-.10,0,.32]},{x:.82,to:[-.08,-.04,.28],dir:[.55,.40,.72],tw:.22,ln:.06,hz:.03,hy:-.02,st:.05,sh:[.05,-.04,-.02,0,.10]},k1]),24];
 /* and back again, left to right, rising */o.dvb=[acted(B,26,[k0,{x:.18,to:[.02,.04,.30],dir:[.72,.45,.50],tw:.26,ln:.04,sh:[.06,-.08,-.04,0,.12]},{x:.32,to:[.20,.20,.24],dir:[.86,.36,-.30],tw:.58,ln:.05,hz:-.03,hy:-.03,sh:[.14,-.14,-.08,0,.26]},{x:.44,to:[.10,.28,.44],dir:[.78,.28,.56],tw:.16,ln:.09,hz:.06,hy:-.03,st:.12,sh:[.14,-.15,-.10,0,.28]},{x:.51,to:[-.12,.28,.52],dir:[.02,.14,1],tw:-.14,ln:.10,hz:.10,hy:-.03,st:.14,sh:[.12,-.12,-.08,0,.24]},{x:.62,to:[-.46,.26,.28],dir:[-.88,.24,.40],tw:-.46,ln:.05,hz:.08,hy:-.02,st:.14,sh:[.08,-.08,-.05,0,.16]},{x:.82,to:[-.42,.02,.16],dir:[-.30,.55,.78],tw:-.18,ln:.02,hz:.02,st:.04,sh:[.03,-.02,-.01,0,.05]},k1]),24];
 /* the short sword's own blow: past the edge of the shield */o.dvt=[acted(B,24,[k0,{x:.28,to:[-.36,-.06,-.20],dir:[.06,.06,1],tw:-.46,ln:.02,hz:-.05,hy:-.03,sh:[.02,.04,.06,0,0]},{x:.45,to:[-.12,.10,.58],dir:[.08,-.02,1],tw:.40,ln:.18,hz:.17,hy:-.05,st:.20,sh:[.14,-.02,-.04,0,.22]},{x:.56,to:[-.12,.09,.56],dir:[.09,-.05,1],tw:.38,ln:.18,hz:.16,hy:-.05,st:.20,sh:[.14,-.02,-.04,0,.22]},{x:.80,to:[-.32,-.08,.06],dir:[.10,.30,.94],tw:-.06,ln:.04,hz:.03,hy:-.02,st:.05,sh:[.03,0,0,0,.05]},k1]),24];
 const guards=(g,rest,pole,ps)=>({/* the shield goes up over his face, takes it, and gives */dbh:[acted(g,18,[{x:0,...rest},{x:.20,...rest,to:add(rest.to,[-.05,-.06,-.06]),ln:-.05,hy:-.05,hz:.03,tw:-.12,sh:[-.10,.34,.14,.22,-.10],nod:.10},{x:.34,...rest,to:add(rest.to,[-.06,-.08,-.08]),ln:.06,hy:-.07,hz:.05,tw:-.14,sh:[-.12,.38,.18,.26,-.12],nod:.14},{x:.44,...rest,to:add(rest.to,[-.06,-.10,-.10]),ln:-.16,hy:-.12,hz:-.07,tw:-.20,sh:[-.10,.26,-.02,.40,-.10],nod:.20},{x:.62,...rest,to:add(rest.to,[-.04,-.05,-.06]),ln:-.06,hy:-.07,hz:-.04,tw:-.10,sh:[-.08,.24,.08,.22,-.08],nod:.08},{x:1,...rest}],pole),24],
  /* the shield swings out to meet it on his left */dbs:[acted(g,18,[{x:0,...rest},{x:.20,...rest,ln:.02,hy:-.04,tw:.26,sh:[.18,.14,.14,.04,.34]},{x:.34,...rest,ln:.05,hy:-.06,tw:.34,sh:[.22,.16,.18,.04,.44]},{x:.44,...rest,ln:-.08,hy:-.09,hz:-.07,tw:.06,sh:[.02,.12,-.04,.10,.16]},{x:.62,...rest,ln:-.03,hy:-.05,hz:-.04,tw:.10,sh:[.08,.08,.04,.05,.16]},{x:1,...rest}],pole),24]});
 Object.assign(o,guards(B,R));
 /* blade against blade: caught on his right, thrown off */o.dpr=[acted(B,20,[k0,{x:.20,to:[-.30,.22,.34],dir:[-.10,.98,.16],tw:-.22,hy:-.03,sh:[.02,0,0,0,.04]},{x:.34,to:[-.34,.26,.42],dir:[-.16,.96,.20],tw:-.30,ln:.05,hy:-.04,hz:.04,sh:[.02,0,0,0,.04]},{x:.42,to:[-.24,.20,.28],dir:[.20,.96,.10],tw:-.10,ln:-.06,hy:-.06,hz:-.04,sh:[.04,.02,0,0,.05]},{x:.62,to:[-.48,.10,.30],dir:[-.66,.60,.46],tw:-.34,ln:.03,hy:-.03,sh:[.02,0,0,0,.04]},k1]),24];
 return{o,guards};};
/* ---------- the shield line ----------
   How the two armies really fought. The legionary keeps his sword low behind the big shield, drives the boss into the man in front of him, swings the shield open for as long as one stab or one cut takes, and is behind it again.
   The phalanx holds a spear three times as long as a man, butt behind the hip; the first rank level, the second over its shoulders, the rest standing up behind them at every slant, and the whole hedge quivers with the weight of so much ash.
   Bone 24 carries whatever else he owns: the Greek's sword, the Roman's javelin. It is folded away to nothing in every move that has no use for it.
   to, dir: the right fist and where the weapon points; C: the middle of the shield (x from his middle, y and z from the shoulder), N: which way it faces, turned out and tipped back; tw, ln: chest turned left, leaning ahead; hz, hy: hips; st: a step with the left foot */
const none=m=>{const o=new Float64Array(12);o[3]=m[3];o[7]=m[7];o[11]=m[11];return o;},second=P=>{P[24]=P[22].slice();P[22]=none(P[24]);return P;};
const SK2=k=>[...k.to,...k.dir,...k.C,...k.N,k.tw||0,k.ln||0,k.hz||0,k.hy||0,k.st||0,k.nod||0];
const stand=(S0,v,pole)=>{const P=copy(S0),E=feet(P);move(P,[0,v[14],v[13]]);turn(P,1,Y,v[11]*.45,1);turn(P,2,Y,v[11]*.35,1);turn(P,3,Y,v[11]*.20,1);turn(P,1,X,v[12]*.6,1);turn(P,3,X,v[12]*.4,1);turn(P,4,Y,-v[11]*.85,0);turn(P,4,X,v[16]-v[12]*.6,0);plant(P,E,[[0,sin(PI*cl(Math.abs(v[15])/.22,0,1))*.035,v[15]],null]);
 const a=v[9],b=v[10];board(P,{N:[sin(a)*cos(b),sin(b),cos(a)*cos(b)],d:[-cos(a),0,sin(a)],C:[v[6],v[7],v[8]],st:1.62,cl:.06});spearTo(P,[v[0],v[1],v[2]],nrm([v[3],v[4],v[5]]),pole);return P;};
const play=(S0,n,keys,pole,two)=>{const K=keys.map(k=>({x:k.x,v:SK2(k)})),F=[];for(let i=0;i<n;i++){const P=stand(S0,along(K,i/(n-1)),pole);F.push(two?second(P):P);}return F;};
/** a fine shake that never looks like a wave: two beats that do not divide each other. i of n frames, so many a loop */
const quake=(a,p,q,s)=>{p=Math.max(1,Math.round(p*.3));q=Math.max(2,Math.round(q*.3));return[.62*sin(a*p+s)+.38*sin(a*q+1.7*s+1),.62*sin(a*p+s+2.1)+.38*sin(a*q+.6*s+4)];};
/** sword and shield. R: how he stands on guard; two: the sword is his second weapon; hi: he cuts from high over a round shield */
const swords=(S0,R,two,hi)=>{const o={},g=(x,p)=>({...R,...p,x}),pole=[-.38,-.30,-.22],C=(x,y,z)=>[R.C[0]+x,R.C[1]+y,R.C[2]+z],pl=(n,K)=>play(S0,n,K,pole,two);
 {const F=[];for(let i=0;i<30;i++){const a=i/30*TAU,v=SK2({...R,to:[R.to[0]+.010*sin(a),R.to[1]+.014*sin(2*a),R.to[2]+.020*sin(2*a+1)],C:C(0,.010*sin(2*a+2),.012*sin(2*a)),tw:R.tw+.03*sin(a+.6),hz:R.hz+.018*sin(2*a+.5),hy:R.hy-.010*(1-cos(2*a))}),P=stand(S0,v,pole);F.push(two?second(P):P);}o.grd=[F,11];}
 /* the punch: he gathers, drives off the back foot, and the boss goes in with his whole weight behind it */
 const coil=g(.11,{C:C(.02,-.01,-.07),hz:R.hz-.06,hy:R.hy-.03,tw:R.tw+.16,to:add(R.to,[-.02,.02,-.06])}),hit={C:C(-.03,.10,.27),N:[-.04,.16],hz:.21,hy:R.hy-.04,st:.27,tw:R.tw-.34,ln:.20,to:add(R.to,[-.06,.02,-.16]),nod:.10},punch=g(.27,hit),press=g(.36,{...hit,C:C(-.02,.08,.22),hz:.23});
 const open=(x,k,p)=>g(x,{hz:.21,hy:R.hy-.03,st:.26,ln:.16,C:C(.10+.17*k,.05+.03*k,-.01-.09*k),N:[.30+.75*k,.04],...p});
 /* and out of the open shield, straight in under the ribs */
 o.bs=[pl(34,[g(0),coil,punch,press,open(.50,.8,{to:[-.36,-.10,-.20],dir:[.08,.05,1],tw:-.46}),open(.64,1,{to:[-.10,-.01,.56],dir:[.08,.03,1],tw:.36,hz:.27,ln:.22}),open(.73,1,{to:[-.11,-.02,.53],dir:[.10,.01,1],tw:.34,hz:.26,ln:.21}),open(.86,.25,{to:[-.29,-.14,.10],dir:[.07,.12,.99],tw:-.02,hz:.10,st:.12,ln:.09}),g(1)]),24];
 /* or a cut: up behind his ear, down across the neck, and through */
 o.bl=[pl(38,[g(0),coil,punch,press,open(.50,.75,{to:[-.36,.36,-.10],dir:[-.12,.88,-.46],tw:-.44,ln:.06}),open(.615,1,{to:[-.12,.32,.44],dir:[.04,.42,.90],tw:.16,hz:.26,ln:.20}),open(.68,1,{to:[.04,.02,.50],dir:[.34,-.26,.90],tw:.42,hz:.27,ln:.26,hy:R.hy-.06}),open(.77,.9,{to:[.17,-.24,.28],dir:[.72,-.52,.46],tw:.46,hz:.22,ln:.24,hy:R.hy-.06}),open(.90,.2,{to:[-.18,-.18,.16],dir:[.30,.10,.95],tw:.02,hz:.08,st:.08,ln:.08}),g(1)]),24];
 /* the quick one: the shield hardly moves, the sword goes past its edge and is back */
 o.st=[pl(23,[g(0),g(.24,{to:add(R.to,[-.05,.03,-.17]),tw:R.tw-.22,hz:R.hz-.04,C:C(.02,.01,.04)}),g(.44,{to:[-.17,-.04,.55],dir:[.10,.02,1],tw:.30,hz:.18,ln:.16,st:.18,hy:R.hy-.03,C:C(.07,.03,.02),N:[.26,.05]}),g(.55,{to:[-.17,-.05,.52],dir:[.11,0,1],tw:.28,hz:.18,ln:.16,st:.18,hy:R.hy-.03,C:C(.07,.03,.02),N:[.26,.05]}),g(.80,{to:add(R.to,[0,.02,.02]),tw:R.tw+.04,hz:.05,st:.05,ln:R.ln+.02}),g(1)]),24];
 /* back across: the cut that follows, from his left, over the rim */
 o.sv=[pl(30,[g(0),g(.22,{to:[.06,.10,.26],dir:[.80,.42,.20],tw:.44,C:C(.04,-.03,-.04),N:[.15,.05]}),open(.38,.7,{to:[.14,.24,.24],dir:[.84,.36,-.36],tw:.56,hz:.08,st:.10,ln:.10}),open(.50,.9,{to:[-.06,.24,.52],dir:[.24,.14,.96],tw:.06,hz:.20,ln:.16,st:.20}),open(.60,.9,{to:[-.38,.14,.34],dir:[-.80,.06,.60],tw:-.36,hz:.20,ln:.14,st:.20}),open(.80,.3,{to:[-.38,-.06,.12],dir:[-.20,.36,.90],tw:-.22,hz:.08,st:.08,ln:.08}),g(1)]),24];
 /* the rim: the bottom edge swings up under his chin, and the sword goes in low while he looks at the sky */
 o.hk=[pl(34,[g(0),g(.12,{C:C(0,-.07,-.05),hy:R.hy-.08,hz:R.hz-.03,ln:.12}),g(.27,{C:C(-.02,.20,.24),N:[0,.74],hz:.18,hy:R.hy+.02,st:.24,ln:.02,tw:R.tw-.24,to:add(R.to,[-.04,.02,-.12])}),g(.36,{C:C(-.01,.17,.20),N:[.05,.62],hz:.20,st:.24,ln:.05,tw:R.tw-.20,to:add(R.to,[-.06,.01,-.18])}),open(.50,.55,{to:[-.34,-.22,-.16],dir:[.07,-.05,1],tw:-.42}),open(.63,.85,{to:[-.11,-.17,.54],dir:[.08,-.08,1],tw:.34,hz:.26,ln:.26,hy:R.hy-.07}),open(.72,.8,{to:[-.12,-.18,.51],dir:[.09,-.09,1],tw:.32,hz:.25,ln:.25,hy:R.hy-.07}),open(.86,.2,{to:[-.28,-.18,.10],dir:[.07,.10,.99],tw:0,hz:.09,st:.10}),g(1)]),24];
 /* weight against weight: shoulder in the hollow of the shield, head down, two heaves */
 o.ps=[pl(34,[g(0),g(.14,{C:C(-.02,.03,-.05),hz:.10,hy:R.hy-.07,ln:.24,st:.16,tw:R.tw-.18,nod:.22}),g(.32,{C:C(-.03,.06,.10),N:[0,.10],hz:.28,hy:R.hy-.09,ln:.36,st:.26,tw:R.tw-.30,nod:.26}),g(.48,{C:C(-.02,.04,.0),hz:.20,hy:R.hy-.08,ln:.30,st:.26,tw:R.tw-.22,nod:.24}),g(.66,{C:C(-.03,.06,.12),N:[0,.12],hz:.30,hy:R.hy-.09,ln:.38,st:.26,tw:R.tw-.32,nod:.24}),g(.84,{C:C(-.01,.02,.0),hz:.10,ln:.16,st:.12,hy:R.hy-.03}),g(1)]),24];
 /* what he does about it: the shield goes up over his face, or out to meet it on his left; he gives with the knees */
 o.gh=[pl(17,[g(0),g(.24,{C:C(-.05,.26,.04),N:[0,.34],hy:R.hy-.07,ln:.10,nod:.16}),g(.38,{C:C(-.05,.28,.07),N:[0,.40],hy:R.hy-.08,hz:.03,ln:.13,nod:.20}),g(.48,{C:C(-.05,.18,-.08),N:[0,.56],hy:R.hy-.14,hz:-.08,ln:-.04,nod:.24}),g(.68,{C:C(-.03,.16,0),N:[0,.32],hy:R.hy-.08,hz:-.04,nod:.12}),g(1)]),24];
 o.gs=[pl(17,[g(0),g(.24,{C:C(.12,.07,.06),N:[.40,.06],hy:R.hy-.04,tw:R.tw+.22}),g(.38,{C:C(.15,.08,.09),N:[.48,.06],hy:R.hy-.06,tw:R.tw+.28,ln:.10}),g(.48,{C:C(.04,.04,-.08),N:[.20,.14],hy:R.hy-.10,hz:-.08,tw:R.tw-.02,ln:-.03}),g(.68,{C:C(.05,.03,0),N:[.18,.08],hy:R.hy-.06,hz:-.04}),g(1)]),24];
 return o;};
/** and on the move with the sword out, when the spear is his first weapon and that arm is in no other walk */
const swordGo=(step,R,get)=>{const o={};/* waiting: the sword low at his side, the shield resting against his shoulder */{const F=alive(get('sidle')[0],40,{k:.9,seed:2.2,b:1.2});F.forEach((P,i)=>{const a=i/40*TAU;lowShield(P,.13);spearTo(P,[-.31,-.46+.006*sin(a*2),.13],nrm([.04+.02*sin(a),-.42,.90]),[-.45,-.50,-.05]);second(P);});o.idle=[F,8];}for(const[nm,c,k]of[['adv','swalk',1],['run','srun',1.6]])o[nm]=[step(c).map((P,i,F)=>{const a=i/F.length*TAU*2;board(P,{N:[.10,.06,1],d:[-1,0,.10],C:[R.C[0]+.02,R.C[1]+.010*k*sin(a),R.C[2]-.02],st:1.62,cl:.06});spearTo(P,[R.to[0]+.01,R.to[1]-.04*(k-1)+.012*k*sin(a+.5),R.to[2]],nrm(R.dir),[-.38,-.30,-.22]);return second(P);}),24];return o;};
/** the long spear runs along his right side, close under the arm, and the shield covers him to the left of it, so that wood and shield never cross */
const cover=(P,z,y)=>board(P,{N:[.10,.09,1],d:[-1,0,.10],C:[.185,-.21+(y||0),.35+(z||0)],st:1.6,cl:.05});
const phalanx=(get,step)=>{const o={},G0=get('sguard'),S0=blend(get('sidle')[0],G0[Math.round((G0.length-1)*.9)],.40),Q=47;
 /* each rank: where the fist is, where the shaft points, how the elbow lies */
 const RK=[{to:[-.345,-.165,-.06],d:[.030,.035,1],p:[-.40,-.10,-.55]},{to:[-.275,.270,.02],d:[.030,.045,1],p:[-.50,-.45,-.10]},{to:[-.285,.06,.13],d:[.004,.955,.297],p:[-.45,-.50,-.10]}];
 const hold=(P,r,a,p,q,k,go)=>{const K=RK[r],[u,v]=quake(a,p,q,r*1.3+.4),z=go||0;turn(P,1,Y,r?-.10:-.40,1);turn(P,1,X,r?.05:.10,1);turn(P,4,Y,r?.08:.34,0);turn(P,4,X,r?-.03:-.05,0);if(r)lowShield(P,.18);spearTo(P,[K.to[0]+.004*k*u,K.to[1]+.003*k*v,K.to[2]+z],nrm([K.d[0]+.0018*k*u,K.d[1]+.0030*k*v,K.d[2]]),K.p);if(!r)cover(P,0,.005*k*v);return P;};
 for(let r=0;r<3;r++){{const F=alive(S0,Q,{k:.9,seed:1.1+r,b:1.3});F.forEach((P,i)=>{const E=feet(P);if(!r)move(P,[0,-.045,.03]);hold(P,r,i/Q*TAU,8,13,1);plant(P,E);});o['xgrd'+(r+1)]=[F,24];}
  {const F=step('swalk');F.forEach((P,i)=>hold(P,r,i/F.length*TAU,7,11,1.35));o['xadv'+(r+1)]=[F,24];}}
 {const F=alive(get('sidle')[0],40,{k:.9,seed:1.3,b:1.1});F.forEach((P,i)=>{const a=i/40*TAU,[u,v]=quake(a,9,14,.5);lowShield(P,.17);spearTo(P,[-.285,.04,.15],nrm([-.012+.002*u+sin(a)*.003,.99,.060+.002*v]),[-.45,-.50,-.05]);});o.xidle=[F,10];}
 {const F=step('swalk');F.forEach((P,i)=>{const a=i/F.length*TAU,[u,v]=quake(a,6,9,.9);lowShield(P,.20);spearTo(P,[-.275,.04+sin(a*2)*.010,.15],nrm([-.012+.002*u,.985,.085+.003*v+sin(a*2+.8)*.004]),[-.45,-.50,-.05]);});o.xwalk=[F,24];}
 {const F=step('srun');F.forEach((P,i)=>{const a=i/F.length*TAU*2;lowShield(P,.11);spearTo(P,[-.255,-.20+sin(a)*.018,-.02],nrm([.012,.10+sin(a+.6)*.006,.99]),[-.4,-.1,-.5]);});o.xrun=[F,24];}
 /* the push of the spear, both arms and the hips: at the belly, and up under the helmet. And the men behind, stabbing over the front rank */
 for(const[nm,r,up,n]of[['xth1',0,-.02,26],['xth2',0,.075,28],['xth3',1,-.05,27]]){const F=[];for(let i=0;i<n;i++){const x=i/(n-1),b=x<.26?ss(0,.26,x):1-ss(.26,.42,x),g=x<.26?0:x<.42?ss(.26,.42,x):1-ss(.52,1,x),K=RK[r],P=copy(S0),E=feet(P);move(P,[0,(r?0:-.045)-.03*g,(r?0:.03)-.06*b+(r?.10:.20)*g]);turn(P,1,Y,(r?-.10:-.40)-.10*b+(r?.30:.34)*g,1);turn(P,1,X,(r?.05:.10)-.03*b+.12*g,1);turn(P,4,Y,(r?.08:.34)-.26*g,0);turn(P,4,X,-.09*g,0);if(r)lowShield(P,.18);plant(P,E,[[0,sin(PI*cl((x-.2)/.24,0,1))*.04,.20*g],null]);
  spearTo(P,[K.to[0]+.05*g,K.to[1]+.02*b+.03*g,K.to[2]-.11*b+(r?.44:.33)*g],nrm([K.d[0],K.d[1]+up*g,K.d[2]]),K.p);if(!r)cover(P,.10*g-.03*b);F.push(P);}o[nm]=[F,24];}
 /* horses: the butt goes into the ground under his foot and the point comes up to the height of a horse's chest */
 {const F=[],n=40;for(let i=0;i<n;i++){const a=i/n*TAU,[u,v]=quake(a,7,12,.2),P=copy(S0),E=feet(P);move(P,[0,-.20+.006*sin(a*2),-.02]);turn(P,1,X,.20,1);turn(P,1,Y,-.36,1);turn(P,4,Y,.30,0);turn(P,4,X,-.12,0);plant(P,E,[[0,0,.20],[0,0,-.12]]);spearTo(P,[-.335,-.20,.04],nrm([.03+.007*u,.345+.011*v,.93]),[-.40,-.20,-.50]);cover(P,.02,.03);F.push(P);}o.xbr=[F,22];}
 return o;};
/** the javelin: carried upright, thrown, or, against horses, butt in the ground behind the shield with the iron at the height of a horse's chest */
const pila=(get,step,S0,R)=>{const o={};
 {const F=alive(get('sidle')[0],38,{k:.9,seed:3.3,b:1.1});F.forEach((P,i)=>{const a=i/38*TAU;spearTo(P,[-.305,-.12,.14],nrm([-.05+.012*sin(a),.985,.10+.014*sin(a+1)]),[-.45,-.50,-.05]);second(P);});o.lidle=[F,7];}
 {const F=step('swalk');F.forEach((P,i)=>{const a=i/F.length*TAU*2;spearTo(P,[-.295,-.10+.010*sin(a),.13],nrm([-.04,.975,.18+.022*sin(a+.8)]),[-.45,-.50,-.05]);second(P);});o.lmarch=[F,24];}
 {const F=step('srun');F.forEach((P,i)=>{const a=i/F.length*TAU*2;spearTo(P,[-.31,-.10+.020*sin(a),.02],nrm([.02,.20+.03*sin(a+.6),.98]),[-.45,-.20,-.45]);second(P);});o.lrun=[F,24];}
 /* two steps, the arm goes back, and it leaves his hand at the top of the swing: from there on the fist is empty and finds the sword */
 {const g=(x,p)=>({...R,...p,x}),K=[g(0,{to:[-.30,.02,.10],dir:[0,.92,.36]}),g(.20,{to:[-.34,.24,-.10],dir:[.02,.40,.92],tw:-.40,hz:-.06,ln:-.08,C:[.10,-.10,.40]}),g(.40,{to:[-.36,.30,-.30],dir:[.03,.24,.97],tw:-.78,hz:-.10,hy:-.03,ln:-.20,C:[.02,-.02,.52],N:[-.10,.16],st:.10,nod:-.10}),g(.54,{to:[-.22,.44,.20],dir:[.02,.14,.99],tw:.16,hz:.14,ln:.12,st:.30,C:[.18,-.12,.34],N:[.30,.06]}),g(.64,{to:[-.08,.18,.52],dir:[.02,-.10,.99],tw:.50,hz:.24,ln:.30,st:.34,hy:-.07,C:[.24,-.16,.26],N:[.50,.04]}),g(.82,{to:[-.20,-.14,.16],dir:[.05,.05,1],tw:.10,hz:.10,ln:.14,st:.14,hy:-.05,C:[.08,-.22,.34],N:[.14,.05]}),g(1)],V=K.map(k=>({x:k.x,v:SK2(k)})),n=34,F=[];for(let i=0;i<n;i++){const x=i/(n-1),P=stand(S0,along(V,x),[-.45,-.20,-.25]);if(x<.565)second(P);else if(x<.80)P[22]=none(P[22]);F.push(P);}o.lthr=[F,24];}
 /* Arrian's order against horsemen: the first rank leans its javelins at the horses, the second levels them over its shoulders */
 {const F=[],n=40;for(let i=0;i<n;i++){const a=i/n*TAU,[u,v]=quake(a,6,11,.7),k=SK2({to:[-.40,-.02,.26],dir:[.10+.008*u,.30+.014*v,.95],C:[.10,-.16+.004*v,.40],N:[.05,.12],tw:-.16,ln:.20,hy:-.23+.005*sin(a*2),hz:.02,st:.22,nod:.02}),P=stand(S0,k,[-.40,-.20,-.35]);F.push(second(P));}o.lbr1=[F,20];}
 {const F=[],n=40;for(let i=0;i<n;i++){const a=i/n*TAU,[u,v]=quake(a,7,12,1.9),k=SK2({to:[-.29,.33+.004*v,.10],dir:[.05+.008*u,.07+.014*v,1],C:[.04,-.14,.36],N:[0,.12],tw:-.22,ln:.06,hy:-.05+.004*sin(a*2),hz:.02,st:.08}),P=stand(S0,k,[-.50,-.40,-.15]);F.push(second(P));}o.lbr2=[F,20];}
 return o;};
/** everything above, for one table. Names: x the phalanx, r the legionary's sword, z the Greek's, l the javelin */
const lines=(get,step,put)=>{const G0=get('sguard'),S0=blend(get('sidle')[0],G0[Math.round((G0.length-1)*.9)],.40),RR={to:[-.27,-.20,.05],dir:[.05,.10,1],C:[.03,-.20,.36],N:[.03,.05],tw:-.18,ln:.07,hz:.02,hy:-.06},RG={to:[-.30,.02,.04],dir:[.06,.55,.83],C:[.03,-.20,.37],N:[.02,.08],tw:-.16,ln:.06,hz:.02,hy:-.06};
 const X1=phalanx(get,step),X2=swords(S0,RR,0),X3=Object.assign(swords(S0,RG,1,1),swordGo(step,RG,get)),X4=pila(get,step,S0,RR);
 for(const c in X1)put(c,above(X1[c][0]),X1[c][1]);for(const c in X2)put('r'+c,above(X2[c][0]),X2[c][1]);for(const c in X3)put('z'+c,above(X3[c][0]),X3[c][1]);for(const c in X4)put(c,above(X4[c][0]),X4[c][1]);
 /* struck: with the long spear still in both hands, and with the sword out */const g1=X1.xgrd1[0][0],g3=X3.grd[0][0],g2=X2.grd[0][0];
 for(const[nm,g,k,o]of[['xhit',g1,17,{fw:-1,sd:.30,tw:.34,nod:-.28,two:1,dip:.07}],['xhit2',g1,17,{fw:-.7,sd:-.45,tw:-.34,nod:.10,fold:.20,two:1,dip:.09}],['xblk',g1,12,{fw:-.55,sd:.05,tw:.12,nod:.05,two:1,dip:.07,st:.10}],['zhit',g3,17,{fw:-1,sd:.30,tw:.40,nod:-.28,two:1,dip:.07}],['zhit2',g3,17,{fw:-.7,sd:-.45,tw:-.38,nod:.10,fold:.22,two:1,dip:.09}],['rhit',g2,17,{fw:-1,sd:.30,tw:.40,nod:-.28,two:1,dip:.07}],['rhit2',g2,17,{fw:-.7,sd:-.45,tw:-.38,nod:.10,fold:.22,two:1,dip:.09}]])put(nm,above(reel(g,k,24,o)),24);};
/** up a wall or a ladder: opposite hand and foot hold while the body passes them, the other two reach on. V: how fast he rises, in his own metres a second, so nothing that holds slides */
const scale=(P0,n,V)=>{const F=[],E0=feet(P0),duty=.56,lim=(a,hi)=>{a=((a%1)+1)%1;const run=V*duty;if(a<duty)return[hi-run*a/duty,0];const q=(a-duty)/(1-duty);return[hi-run+run*q*q*(3-2*q),sin(PI*q)];};
 for(let i=0;i<n;i++){const a=i/n,P=copy(P0),s=sin(a*TAU);move(P,[s*.025,0,0]);turn(P,0,Z,s*.05,1);turn(P,1,X,.10,1);turn(P,2,Z,-s*.07,1);turn(P,4,X,-.34,0);turn(P,4,Y,-s*.08,0);
  const f=nrm([.38,.92,-.04]),b=[0,.04,-1],y=nrm(add(b,f,-dot(b,f))),x=crs(y,f),c=jt(P,3),o=add(add(c,[.02,-.10,-.27]),f,-.18);P[22]=new Float64Array([x[0],y[0],f[0],o[0],x[1],y[1],f[1],o[1],x[2],y[2],f[2],o[2]]);
  for(let k=0;k<2;k++){const sd=k?-1:1,[y1,l1]=lim(a+(k?.5:0),1.86);reach(P,k?11:7,k?12:8,k?13:9,[sd*.19,y1,.36-.10*l1],null,[sd*.35,-.30,-.10]);const[y2,l2]=lim(a+(k?0:.5),.62),A=ap(E0[k?20:16],PV[k?20:16]);reach(P,k?18:14,k?19:15,k?20:16,[sd*.13,y2+.09,.20-.13*l2],E0,[sd*.10,0,.45]);}
  F.push(P);}return F;};
/* ---------- shields up ----------
   The shield is bolted to the forearm, so it is the forearm that is placed: N is the way the board faces, d the way the arm runs from elbow to wrist, C its middle, measured from the shoulders */
const board=(P,o)=>{if(o.cl)turn(P,6,Z,o.cl,0);const S=jt(P,7),K=jt(P,8),d=nrm(o.d||[-1,0,0]),n=nrm(add(o.N,d,-dot(o.N,d))),z=crs(d,n),M=[d[0],n[0],z[0],d[1],n[1],z[1],d[2],n[2],z[2]],c=[.56-PV[8][0],1.565-PV[8][1],-.02-PV[8][2]],G=i=>M[i*3]*c[0]+M[i*3+1]*c[1]+M[i*3+2]*c[2],a=len(sub(K,S));
 const e=sub([o.C[0]-G(0),S[1]+o.C[1]-G(1),S[2]+o.C[2]-G(2)],S),l=len(e),E2=add(S,e,cl(l,a*.72,a*(o.st||1.04))/l),B=P[8],R=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)R.push(M[i*3]*B[j*4]+M[i*3+1]*B[j*4+1]+M[i*3+2]*B[j*4+2]);
 P[7]=mulAt(arc(sub(K,S),sub(E2,S)),P[7],S,S);for(const b of SUB[8])P[b]=mulAt(R,P[b],K,E2);return P;};
/** the body under it: dn how far he sinks, ln how far he leans, nk how far he tucks his head in, sw: the sword arm drawn in */
const under=(P0,o,w=1,off)=>{const P=copy(P0),E=feet(P);move(P,[0,-(o.dn||0)*w,(o.fw||0)*w]);turn(P,0,X,(o.ln||0)*.5*w,1);turn(P,1,X,(o.ln||0)*.5*w,1);turn(P,4,X,(o.nk||0)*w,0);if(o.tw){turn(P,2,Y,o.tw*w,1);turn(P,4,Y,-o.tw*w,0);}
 if(o.sw){const h=jt(P,13),K=[];K[13]=P[13].slice();const to=add(jt(P,11),o.sw),R=rotM(1,0,0,o.sr||0);for(let b=22;b<P.length;b++)if(!nil(P[b]))P[b]=mulAt(R,P[b],h,to);K[13]=mulAt(R,K[13],h,h);reach(P,11,12,13,to,K,[-.20,-.20,-.10]);}
 plant(P,E,off);board(P,o);return P;};
/* up: caught in the open, he hunches behind it with the top tilted back over his head. wall: the front of the turtle, shield planted before him. side: its flanks. roof: held flat overhead, front edge a little low so each board tucks under the one ahead */
const WARD={up:{N:[0,.36,.93],C:[.02,.10,.40],dn:.085,ln:.16,nk:.22,cl:.10,st:1.12,sw:[-.10,-.44,.02],sr:.35},wall:{N:[0,.20,.98],C:[0,-.07,.38],dn:.21,ln:.10,nk:.20,st:1.10,sw:[-.06,-.42,.06],sr:.30},side:{N:[0,.46,.888],C:[0,.05,.34],dn:.20,ln:.06,nk:.34,cl:.18,st:1.22,sw:[-.06,-.42,.04],sr:.30},roof:{N:[0,.985,.16],C:[0,.45,.20],dn:.09,ln:.05,nk:.46,cl:.34,st:1.34,sw:[-.06,-.44,.04],sr:.30}};
const wards=(get,put)=>{const S0=get('sidle')[0],hold=(o,n,seed,k)=>alive(S0,n,{k,seed,b:.8}).map(P=>under(P,o)),
 /* an arrow lands on it: the board is driven back at him, his knees give, and he has it up again in a third of a second */hit=o=>{const F=[];for(let i=0;i<8;i++){const t=i/20,q=t<.05?t/.05:Math.exp(-(t-.05)*9)*cos((t-.05)*13),v=o===WARD.roof;F.push(under(S0,{...o,dn:o.dn+.035*q,ln:o.ln-(v?0:.05*q),nk:o.nk+.10*q,N:v?[.05*q,o.N[1],o.N[2]-.10*q]:[.05*q,o.N[1]+.13*q,o.N[2]],C:v?[o.C[0],o.C[1]-.055*q,o.C[2]]:[o.C[0],o.C[1]+.01*q,o.C[2]-.075*q]}));}return F;};
 const go=(c,o,s)=>{const F=stride(close(get(c),4),STEP[c]);return F.filter((_,i)=>i%s===0).map(P=>under(P,o));};
 put('shup',hold(WARD.up,12,.7,.7),3.8);put('shhit',hit(WARD.up),20);put('shrun',go('srun',{...WARD.up,dn:.03,ln:0,C:[.02,.10,.50],st:1.34},2),24/19*10);
 {const n=39;put('shwalk',go('swalk',{...WARD.up,dn:.05,C:[.02,.10,.50],st:1.34,ln:-.02,sw:[-.08,-.46,-.10],sr:.15},2),24/n*20);put('twalkf',go('swalk',{...WARD.wall,dn:.09,C:[0,-.04,.53],st:1.42,ln:-.14,nk:-.02,sw:[-.07,-.46,-.12],sr:.15},3),24/n*13);put('twalkr',go('swalk',{...WARD.roof,dn:.06},2),24/n*20);}
 put('tfront',hold(WARD.wall,10,1.9,.45),3.2);put('troof',hold(WARD.roof,10,3.1,.45),3.2);put('tside',hold(WARD.side,10,2.2,.45),3.2);put('tfhit',hit(WARD.wall),20);put('trhit',hit(WARD.roof),20);
 /* the same behind a round shield with a spear in the other hand, held upright out of the way */{const o={...WARD.up,sw:null},sp=F=>F.map(P=>spearTo(P,[-.285,.06,.12],nrm([-.05,.985,.10])));put('hsup',sp(hold(o,12,1.4,.7)),3.8);put('hshit',sp(hit(o)),20);put('hsrun',sp(go('srun',{...o,dn:.03,ln:0,C:[.02,.10,.50],st:1.34},2)),24/19*10);put('hswalk',sp(go('swalk',{...o,dn:.05,C:[.02,.10,.50],st:1.34,ln:-.02},2)),24/39*20);}};
/* ---------- hooves ----------
   the same for a horse: a hoof that carries him stays where it was put down, and he passes over it. The joints were worked out from the way the bones move against each other.
   s, k, a: shoulder or hip, knee or hock, fetlock; U, M, E: the bones above the knee, below it, and of the foot; c: the middle of the sole */
const HL=[{U:[2,3,4],M:[5],E:[6,7],s:[.093,1.346,-.350],k:[.2,.527,-.729],a:[.2,.158,-.766],c:[.19,0,-.72]},{U:[8,9,10],M:[11],E:[12,13],s:[-.093,1.346,-.350],k:[-.2,.527,-.729],a:[-.2,.158,-.766],c:[-.19,0,-.72]},
 {U:[19,20,21],M:[22],E:[23,24],s:[.107,1.451,.478],k:[.15,.519,.603],a:[.15,.221,.557],c:[.14,0,.63]},{U:[25,26,27],M:[28],E:[29,30],s:[-.107,1.451,.478],k:[-.15,.519,.603],a:[-.15,.221,.557],c:[-.14,0,.63]}];
const hooves=(h,un)=>{const nb=h.bones,RW=nb*12,d=new Uint16Array(un(h.d)).slice();h.step={};
 for(const c of['walk','trot','run']){const[s0,n,fps]=h.clips[c],F=[];for(let i=0;i<n;i++){const P=[];for(let b=0;b<nb;b++){const m=new Float64Array(12),o=(s0+i)*RW+b*12;for(let j=0;j<12;j++)m[j]=hf(d[o+j]);P.push(m);}F.push(P);}
  const tol=c==='run'?.10:c==='trot'?.075:.055,W=HL.map(l=>{const e=l.E[1],T=F.map(P=>{const q=ap(P[e],[l.c[0],0,l.c[2]+.055]),r=ap(P[e],[l.c[0],0,l.c[2]-.055]);return[(q[0]+r[0])/2,Math.min(q[1],r[1]),(q[2]+r[2])/2];}),g=Math.min(...T.map(t=>t[1]));
   /* he stands on it while it is low and on its way back */const on=T.map((t,i)=>t[1]-g<tol&&T[(i+n-1)%n][2]-T[(i+1)%n][2]>0);let a=0,m=0;for(let i=0;i<n;i++)if(on[i]&&!on[(i-1+n)%n]){let q=0;while(q<n&&on[(i+q)%n])q++;if(q>m){m=q;a=i;}}return{l,T,g,a,m,v:m>1?(T[a][2]-T[(a+m-1)%n][2])/(m-1):0};});
  const vs=W.reduce((t,w)=>t+w.v*(w.m-1),0)/W.reduce((t,w)=>t+w.m-1,0),out=F.map(copy);h.step[c]=vs*n;
  for(const{l,T,g,a,m}of W){if(m<2)continue;const off=Array(n),z0=T.map((_,q)=>q<m?T[(a+q)%n][2]+q*vs:0),mz=z0.slice(0,m).reduce((t,v)=>t+v,0)/m,mx=Array.from({length:m},(_,q)=>T[(a+q)%n][0]).reduce((t,v)=>t+v,0)/m;
   for(let q=0;q<m;q++){const t=T[(a+q)%n];off[(a+q)%n]=[mx-t[0],g-t[1],mz-q*vs-t[2]];}const A0=off[(a+m-1)%n],A1=off[a],G=n-m+1;for(let q=1;q<G;q++){const k=ss(0,1,q/G),y=Math.abs(1-2*k);off[(a+m-1+q)%n]=[A0[0]+(A1[0]-A0[0])*k,(A0[1]*(1-k)+A1[1]*k)*y*y,A0[2]+(A1[2]-A0[2])*k];}
   for(let i=0;i<n;i++){const P=out[i],S=ap(P[l.U[0]],l.s),K=ap(P[l.M[0]],l.k),A=ap(P[l.E[0]],l.a),p=len(sub(K,S)),r=len(sub(A,K));let to=add(A,off[i]),v=sub(to,S),D=len(v);const mxl=(p+r)*.999;if(D>mxl){to=add(S,v,mxl/D);v=sub(to,S);D=mxl;}v=nrm(v);let k=sub(K,S);k=nrm(add(k,v,-dot(k,v)));const x=(p*p-r*r+D*D)/(2*D),e=Math.sqrt(Math.max(0,p*p-x*x)),K2=add(add(S,v,x),k,e),R1=arc(sub(K,S),sub(K2,S)),R2=arc(sub(A,K),sub(to,K2)),I=[1,0,0,0,1,0,0,0,1];
    for(const b of l.U)P[b]=mulAt(R1,P[b],S,S);for(const b of l.M)P[b]=mulAt(R2,P[b],K,K2);for(const b of l.E)P[b]=mulAt(I,P[b],A,to);}}
  for(let i=0;i<n;i++)for(let b=0;b<nb;b++){const o=(s0+i)*RW+b*12;for(let j=0;j<12;j++)d[o+j]=th(out[i][b][j]);}}
 h.d={ready:d.buffer};h.shod=1;};
/* ---------- the modern soldier's drill ----------
   Working the bolt, filling the rifle from a clip, feeding a shotgun shell by shell, racking its slide, coming down into a trench, and going along one with the gun up.
   The gun is moved first and the hands then find it, so no hand ever hangs in the air beside what it is doing. Places on the gun are in its own measure: z runs to the muzzle, -x is the bolt's side */
const key=(K,x)=>{let i=0;while(i<K.length-2&&x>=K[i+1][0])i++;const a=K[i],b=K[i+1];return[a,b,ss(a[0],b[0],x)];};
/** the gun, and the hand on its grip, turned by R and shifted by d */
const swingGun=(P,R,d)=>{const p=jt(P,13),q=add(p,d),K=[];K[13]=mulAt(R,P[13],p,q);for(let b=22;b<P.length;b++)if(!nil(P[b]))P[b]=mulAt(R,P[b],p,q);reach(P,11,12,13,q,K,[-.10,-.34,-.04]);return P;};
/** a hand goes where the keys say: ['g',v] is a place on the gun away from the grip, ['b',v] a place on his belt, 0 is back on the gun */
const handAt=(P,g0,k)=>{if(!k)return ap(P[22],g0);return k[0]==='g'?ap(P[22],add(g0,k[1])):add(jt(P,0),k[1]);};
const fetch=(P,right,g0,keys,x)=>{const[a,b,w]=key(keys,x),A=handAt(P,g0,a[1]),B=handAt(P,g0,b[1]),to=add(A,sub(B,A),w),e=right?13:9,K=[];K[e]=P[e].slice();reach(P,right?11:7,right?12:8,e,to,K,right?[-.18,-.34,-.06]:[.16,-.38,-.04]);return P;};
const inv=(W,p)=>{const d=[p[0]-W[3],p[1]-W[7],p[2]-W[11]];return[W[0]*d[0]+W[4]*d[1]+W[8]*d[2],W[1]*d[0]+W[5]*d[1]+W[9]*d[2],W[2]*d[0]+W[6]*d[1]+W[10]*d[2]];};
/** one shot's worth: hand off the grip, bolt up, back, home, down. The rifle stays in the shoulder and only rocks */
const boltF=(P0,n)=>{const F=[],g=inv(P0[22],jt(P0,13)),O=[-.02,.055,.045],B=[-.02,.060,-.050],D=[-.045,.015,.045];for(let i=0;i<n;i++){const x=i/(n-1),P=copy(P0),E=feet(P),w=ss(0,.18,x)*(1-ss(.80,1,x)),pull=bell(x,.30,.46,.60);
  turn(P,1,X,-.03*w-.03*pull,1);turn(P,2,Y,-.07*w,1);turn(P,4,X,.10*w,0);turn(P,4,Z,.05*w,0);swingGun(P,mulR(rotM(0,0,1,.16*w),rotM(1,0,0,.10*w+.05*pull)),[0,-.015*w,-.012*pull]);hold(P,.30,{elbow:0});
  fetch(P,1,g,[[0,0],[.16,['g',D]],[.28,['g',O]],[.46,['g',B]],[.60,['g',O]],[.70,['g',D]],[1,0]],x);plant(P,E);F.push(P);}return F;};
/** the gun comes down across his chest, he bends over it and fills it, and up it goes again. right: which hand does the feeding */
const fillF=(P0,n,o)=>{const F=[],g=inv(P0[22],jt(P0,13)),h0=inv(P0[22],jt(hold(copy(P0),.30),9));for(let i=0;i<n;i++){const x=i/(n-1),P=copy(P0),E=feet(P),w=ss(0,.13,x)*(1-ss(.86,1,x)),sh=sin(x*TAU*3)*w;
  move(P,[0,-(o.low||.10)*w,-.02*w]);turn(P,0,X,.05*w,1);turn(P,1,X,.14*w+.010*sh,1);turn(P,3,X,.08*w,1);turn(P,2,Y,-.10*w,1);turn(P,4,X,.22*w,0);turn(P,4,Y,.10*w+.05*sh,0);
  swingGun(P,mulR(rotM(1,0,0,-(o.up||.42)*w),rotM(0,0,1,(o.roll||.30)*w)),[.03*w,-.155*w+.006*sh,.015*w]);
  if(o.right){hold(P,.22,{elbow:0});fetch(P,1,g,o.keys,x);}else{const[a,b]=key(o.keys,x);if(a[1]||b[1])fetch(P,0,h0,o.keys,x);else hold(P,.30,{elbow:0});}
  plant(P,E);F.push(P);}return F;};
const mulR=(A,B)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return o;};
const BELTR=[-.17,.05,.15],BELTL=[.17,.05,.16];
const CLIPK=[[0,0],[.10,0],[.17,['g',[-.02,.055,.045]]],[.24,['g',[-.02,.060,-.050]]],[.36,['b',BELTR]],[.42,['b',BELTR]],[.53,['g',[.012,.135,.055]]],[.58,['g',[.012,.085,.050]]],[.62,['g',[.012,.105,.050]]],[.66,['g',[.012,.070,.050]]],[.72,['g',[-.02,.060,-.050]]],[.79,['g',[-.02,.055,.045]]],[.84,['g',[-.045,.015,.045]]],[.95,0],[1,0]];
/* four shells, one after another, up through the floor of the gun */const SHELLK=(()=>{const K=[[0,0],[.10,0]];for(let i=0;i<4;i++){const a=.13+i*.185;K.push([a+.03,['b',BELTL]],[a+.10,['g',[.01,-.035,-.13]]],[a+.145,['g',[.01,.012,-.10]]]);}K.push([.93,0],[1,0]);return K;})();
/** the slide racked back and home, the gun kicking in his shoulder */
const pumpF=(P0,n)=>{const F=[];for(let i=0;i<n;i++){const x=i/(n-1),P=copy(P0),E=feet(P),k=bell(x,.10,.42,.82);turn(P,2,Y,.05*k,1);swingGun(P,rotM(1,0,0,-.07*bell(x,0,.22,.75)),[0,.010*k,-.012*k]);hold(P,.32-.13*k,{elbow:0});plant(P,E);F.push(P);}return F;};
/** over the edge and down: he goes off the lip with his knees up, hits the boards, folds right down over the gun, and comes up looking along it. The game drops him; this is only how he takes it */
const leapF=(P0,n)=>{const F=[],T=1.15;for(let i=0;i<n;i++){const t=i/(n-1)*T,P=copy(P0),E=feet(P),air=ss(0,.12,t)*(1-ss(.36,.46,t)),hit=ss(.40,.54,t)*(1-ss(.66,1.10,t)),up=sin(PI*cl((t-.40)/.75,0,1));
  move(P,[0,-.10*air-.40*hit,.02*air-.03*hit]);turn(P,0,X,.10*air+.26*hit,1);turn(P,1,X,.10*air+.24*hit,1);turn(P,3,X,.08*hit,1);turn(P,1,Z,.06*air,1);turn(P,4,X,.20*air-.42*hit,0);turn(P,4,Y,.16*up*sin(t*9),0);
  swingGun(P,rotM(1,0,0,-.40*air-.52*hit),[.02*air,-.02*air-.03*hit,.02*air]);hold(P,.30,{elbow:0});
  plant(P,E,[[.05*hit,.24*air,.12*air+.10*hit],[-.05*hit,.15*air,-.02*air-.10*hit]]);F.push(P);}return F;};
/** along the trench with the gun at the shoulder: the legs walk, knees bent, and everything above the hips stays on the target */
const stalkF=(W,A0,o)=>W.map((P1,i)=>{const n=W.length,a=i/n*TAU,P=copy(P1),d=sub(jt(P1,0),jt(A0,0));for(let b=1;b<P.length;b++)if(b<14||b>21){P[b]=A0[b].slice();if(b<22||!nil(P[b])){P[b][3]+=d[0]*.5;P[b][7]+=d[1];P[b][11]+=d[2]*.6;}}knit(P);const E=feet(P1);move(P,[0,-(o||.085)+.008*sin(2*a),.02]);turn(P,0,X,.08,1);turn(P,1,X,.05,1);swingGun(P,rotM(1,0,0,-.24),[0,.012,0]);turn(P,2,Y,.03*sin(a),1);turn(P,4,X,-.12,0);turn(P,4,Y,.07*sin(a+1),0);hold(P,.30);plant(P,E);return P;});
const api={WARD,rework,hooves,PAR,PV,at,blend,jt,ap,stride,hf,th};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else if(root.HGV&&root.HGV.on){const H=root.HGV,un0=H.un;H.un=b=>b&&b.ready?b.ready:un0(b);
 /** called with each pack before its table of bones is made */
 H.moves=(d,room,ns,top)=>{if(!d||!d.anim||d.anim.done)return;if(d.hanim&&!d.hanim.shod)try{hooves(d.hanim,H.un);}catch(e){d.hanim.shod=1;d.hanim.step=null;}try{const t=Date.now(),o=rework(d.anim,un0,room,ns,top);Object.assign(d.anim,o,{done:1});H.movesMs=(H.movesMs||0)+Date.now()-t;}catch(e){d.anim.done=1;if(window.console)console.warn('moves: kept as packed',e);}};}
})(typeof window!=='undefined'?window:globalThis);
