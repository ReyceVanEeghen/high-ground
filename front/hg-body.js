/* High Ground, first person: the camera is strapped to a man, not floating in the air.
   Every footfall lands, every breath lifts it, it leans into a turn and lags behind it; a shell close by throws it sideways, dirties the glass and takes his hearing for a while.
   Nothing here moves the aim apart from what he sees: shots go where the picture points. */
window.HG_BODY=K=>{'use strict';const H=K.HGV,cl=(v,a,b)=>v<a?a:v>b?b:v,R=Math.random,PI=Math.PI;
const o={x:0,y:0,z:0,p:0,w:0,r:0,g:0};/* right, up, ahead, then pitch, yaw and roll. g: how much of it the weapon does not follow */
/* one knock: the first is felt in full, the tenth in as many seconds hardly at all */let ha=0;const knock=(k,to)=>{const m=1/(1+ha*1.6);ha=Math.min(3,ha+k);tr=Math.min(to,Math.max(tr,k*m)+k*m*.10);return m;};
let ph=0,step=0,t=0,yaw0=null,vf0=0,vs0=0,gy0=null,tr=0,dirt=.10,ev=1,evT=1,deaf=0,see=0,bt=0,hb=0,on=0,last=0;
const sp=()=>({x:0,v:0}),S={p:sp(),w:sp(),r:sp(),x:sp(),y:sp(),z:sp()},go=(s,to,k,c,dt)=>{s.v+=((to-s.x)*k-s.v*c)*dt;s.x+=s.v*dt;return s.x;};
const wob=(a,s)=>Math.sin(t*a+s)*.55+Math.sin(t*a*2.17+s*1.7)*.30+Math.sin(t*a*3.91+s*2.3)*.15;
const reset=()=>{for(const k in S){S[k].x=S[k].v=0;}yaw0=null;gy0=null;tr=ha=0;deaf=see=0;ev=evT=1;dirt=.10;};
/** dt, the leader F, his part: 'foot' or 'horse'. feel: 1 all of it, 0 almost still */
const tick=(dt,F,role,feel)=>{if(dt<=0)return o;if(dt>.05)dt=.05;t+=dt;if(performance.now()-last>600)reset();last=performance.now();on=1;
 const foot=role==='foot',v=Math.min(6,Math.abs(F.v)),tired=1-cl(F.st,0,100)/100,aim=1-.72*F.ads,k=feel*aim;
 /* strides: longer as he goes faster */const L=v<2.6?.80:v<4?1.10:1.42,u=cl((v-.3)/1.6,0,1),run=cl((v-3.4)/1.5,0,1),jog=cl((v-2.2)/1.1,0,1),A=(.008+.009*jog+.015*run)*u*(F.cr?.6:1),Ar=(.0025+.003*jog+.0055*run)*u,Ap=(.0014+.002*jog+.0035*run)*u;
 let bx=0,by=0,br=0,bp=0;if(foot&&v>.3){ph+=v*dt/L;const n=Math.floor(ph);if(n!==step){step=n;/* the heel strikes: a short jolt up through the body */S.y.v-=A*3.2;S.p.v+=Ap*3;S.r.v+=(n%2?1:-1)*Ar*1.6;}
  const a=ph*2*PI;by=-A*(.72*Math.cos(a)+.20*Math.cos(2*a+.7));br=Math.sin(ph*PI+.3)*Ar;bx=Math.sin(ph*PI)*A*.62;bp=Ap*Math.sin(a+.9);}
 /* breath: slow and shallow at rest, fast and deep when he is blown */bt+=dt*(.27+.62*tired)*2*PI;const br0=Math.sin(bt)+.25*Math.sin(2*bt+.6),ba=.0030+.0105*tired;by+=br0*ba;bp+=br0*(.0012+.0062*tired)*(F.ads>.5?1.3:1);
 /* nobody can hold a camera quite still */const h=.0020+.0022*u+.003*tired;bp+=wob(1.9,0)*h;const hw=wob(1.5,4)*h,hr=wob(1.1,9)*h*1.1;
 /* weight: he leans into the start, back at the stop, and over in a turn */const s=Math.sin(F.yaw),c=Math.cos(F.yaw),vf=(F.vx||0)*s+(F.vz||0)*c,vs=-(F.vx||0)*c+(F.vz||0)*s,af=cl((vf-vf0)/dt,-30,30),as=cl((vs-vs0)/dt,-30,30);vf0=vf;vs0=vs;let yr=0;if(yaw0!==null){let d=F.yaw-yaw0;d=Math.atan2(Math.sin(d),Math.cos(d));yr=cl(d/dt,-9,9);}yaw0=F.yaw;
 /* a drop: knees give, then he straightens */if(gy0!==null&&F.gyR!==undefined){const d=F.gyR-gy0;/* off the fire step is only a step down: the drop into the trench is what counts */if(d<-.95){S.y.v-=.7;S.p.v-=.4;S.r.v+=(R()-.5)*.25;}}gy0=F.gyR;
 const P=go(S.p,cl(-af*.0011,-.035,.035),95,13,dt),W=go(S.w,cl(-yr*.0072,-.032,.032),120,17,dt),Rl=go(S.r,cl(vs*.0075+yr*.0085+as*.0006,-.062,.062),80,12,dt),X=go(S.x,cl(-as*.0009,-.03,.03),90,14,dt),Y=go(S.y,0,170,15,dt),Z=go(S.z,cl(-af*.0012,-.04,.04),90,14,dt);
 /* what a blast leaves behind: a shudder that is over in half a second. Under steady fire he gets used to it, or he would see nothing at all */tr=Math.max(0,tr-dt*(1.1+1.6*tr));ha=Math.max(0,ha-dt*.45);const q=tr*tr*(.35+.65*tr),f=t*34;
 o.x=(bx+X)*k+q*.012*Math.sin(f*1.31)*feel;o.y=(by+Y)*k+q*.014*Math.sin(f*1.07+2)*feel;o.z=Z*k;
 o.p=(bp+P)*k+q*.011*(Math.sin(f*.93+1)+.35*Math.sin(f*1.7))*feel;o.w=(hw+W)*k+q*.009*(Math.sin(f*.81+5)+.35*Math.sin(f*1.6))*feel;o.r=(br+hr+Rl)*k+q*.014*Math.sin(f*.71+3)*feel;o.g=(1-F.ads)*.62;
 /* eyes, ears and glass */dirt+=(.10-dirt)*(1-Math.exp(-dt*(dirt>.5?.07:.045)));evT+=(1-evT)*(1-Math.exp(-dt*1.1));ev+=(evT-ev)*(1-Math.exp(-dt*9));see=Math.max(0,see-dt*.42);if(deaf>0)deaf=Math.max(0,deaf-dt*.22);if(K.deafen)K.deafen(deaf);
 if((hb-=dt)<=0&&tired>.35&&feel>0){hb=1.9-1.0*tired;if(K.breathe)K.breathe(cl(tired*1.1,0,1));}
 const l=H.lens||(H.lens={});l.k=.35+.65*feel;l.dirt=dirt;l.ev=ev;l.see=see;return o;};
/** a shell, a charge or a grenade goes off at x,z */
const blast=(x,z,r,F)=>{if(!F)return;const dx=x-F.x,dz=z-F.z,d=Math.hypot(dx,dz),p=cl(r*1.55/(d+1.6)-.10,0,1.25);if(p<=.02)return;const s=Math.sin(F.yaw),c=Math.cos(F.yaw),fw=(dx*s+dz*c)/(d||1),sd=(-dx*c+dz*s)/(d||1);
 /* in a trench the earth takes most of it */const m=knock(p*(F.low?.55:.9),1.1)*(F.low?.45:.8),k=p*m;S.p.v+=k*(.8*fw+.25);S.r.v+=-k*1.1*sd;S.w.v+=-k*.5*sd;S.x.v+=-k*.9*sd;S.z.v+=-k*fw;S.y.v-=k*.4;
 if(d<r*4.2)dirt=Math.min(1,dirt+p*.62);ev=Math.max(ev,1+p*1.1);evT=Math.min(evT,1-.38*p);if(p>.42){deaf=Math.min(1,Math.max(deaf,(p-.25)*1.15));see=Math.min(1,Math.max(see,(p-.3)*1.1));if(K.ring)K.ring(p);}};
/** his own weapon goes off */
const shot=k=>{tr=Math.min(1,Math.max(tr,.14+.16*k));S.z.v-=.22*k;S.p.v+=.16*k;S.r.v+=(R()-.5)*.30*k;ev=Math.max(ev,1+.10*k);};
/* rounds cracking past his head: he flinches, and the world narrows for a moment */const supp=k=>{const m=knock(k*.45,.6);see=Math.min(.7,see+k*.30*m);S.y.v-=k*.4*m;S.p.v-=k*.18*m;S.r.v+=(R()-.5)*k*.4*m;};
const hurt=f=>{f=Math.min(.5,f);const m=knock(.40+f,.9);S.r.v+=(R()<.5?-1:1)*(.35+f*2)*m;S.p.v+=(R()-.3)*(.25+f*1.4)*m;see=Math.min(1,see+f*1.5);};
/** the picture is somebody else's again */
const off=()=>{if(!on)return;on=0;if(K.deafen)K.deafen(0);if(H.lens)H.lens.k=0;reset();};
/* dirt for the glass: each speck has its own threshold, so more dirt means more of them */
H.lensTex=()=>{const W=1024,Hh=576,D=new Float32Array(W*Hh),M=new Float32Array(W*Hh);let s=77;const r=()=>(s=s*16807%2147483647)/2147483647;
 /* a grain or a splash: an uneven edge, thin in the middle where it dried */const spot=(A,X,Y,q,v,el,an)=>{const ca=Math.cos(an),sa=Math.sin(an),p1=r()*6,p2=r()*6,x0=Math.max(0,X-q*el-2|0),x1=Math.min(W-1,X+q*el+2|0),y0=Math.max(0,Y-q*el-2|0),y1=Math.min(Hh-1,Y+q*el+2|0);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-X,dy=y-Y,u=(dx*ca+dy*sa)/el,w=-dx*sa+dy*ca,a=Math.atan2(w,u),R0=q*(.74+.16*Math.sin(a*3+p1)+.12*Math.sin(a*7+p2)),d=Math.sqrt(u*u+w*w)/R0;if(d>=1)continue;const f=Math.min(1,(1-d)/(q<3?.7:.38)),z=v*f*(q<4?1:.62+.38*d);const o=x+y*W;if(z>A[o])A[o]=z;}};
 for(let i=0;i<900;i++)spot(D,r()*W,r()*Hh,.8+r()*r()*2.3,.28+r()*.72,1+r()*.6,r()*3);
 /* mud thrown up: a few splashes near the edges, each with a spray of drops leading away from it */for(let i=0;i<15;i++){const e=r()<.8,X=e?(r()<.5?r()*.22:1-r()*.22)*W:r()*W,Y=r()<.6?Hh*(.6+r()*.4):r()*Hh,v=.35+r()*.6,an=r()*6.28;spot(D,X,Y,4+r()*7,v,1.1+r()*.8,an);for(let k=0;k<16;k++){const l=8+r()*r()*85,a=an+(r()-.5)*.9;spot(D,X+Math.cos(a)*l,Y+Math.sin(a)*l,.8+(1-l/95)*r()*3.4,v*(.6+r()*.4),1+r()*1.6,a);}}
 /* where a sleeve wiped it: faint streaks */for(let i=0;i<9;i++){const X=r()*W,Y=r()*Hh,a=r()*.7-.35,l=90+r()*230;for(let k=0;k<26;k++)spot(M,X+Math.cos(a)*l*k/26,Y+Math.sin(a)*l*k/26+(r()-.5)*10,3+r()*9,.10+r()*.22,3.5,a);}
 const c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d'),I=x.createImageData(W,Hh);for(let i=0;i<W*Hh;i++){I.data[i*4]=D[i]*255;I.data[i*4+1]=M[i]*255;I.data[i*4+3]=255;}x.putImageData(I,0,0);const t=new K.THREE.CanvasTexture(c);t.minFilter=t.magFilter=K.THREE.LinearFilter;t.generateMipmaps=false;return t;};
return{o,tick,blast,shot,supp,hurt,off,get deaf(){return deaf;}};};
