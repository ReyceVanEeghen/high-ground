/* High Ground, first person: these are a man's own eyes, and a man's neck keeps them steady: he feels every footfall, but the world does not jump about.
   (Until Dec 29 it was a camera strapped to his chest. Reyce asked for plain first person: no lens, no dirt on it, and about half the sway.) A shell close by still throws him, dazes him and takes his hearing for a while.
   Nothing here moves the aim apart from what he sees: shots go where the picture points. */
window.HG_BODY=K=>{'use strict';const H=K.HGV,cl=(v,a,b)=>v<a?a:v>b?b:v,R=Math.random,PI=Math.PI;
const o={x:0,y:0,z:0,p:0,w:0,r:0,g:0,ph:0,n:0,vs:0};/* right, up, ahead, then pitch, yaw and roll. g: how much of it the weapon does not follow. ph, n: the stride he is in and the steps he has taken: the eye, the weapon and the sound of his boots all keep this one time. vs: how fast he goes sideways */
/* one knock: the first is felt in full, the tenth in as many seconds hardly at all */let ha=0;const knock=(k,to)=>{const m=1/(1+ha*1.6);ha=Math.min(3,ha+k);tr=Math.min(to,Math.max(tr,k*m)+k*m*.10);return m;};
let ph=0,step=0,t=0,yaw0=null,vf0=0,vs0=0,gy0=null,tr=0,ev=1,evT=1,deaf=0,see=0,bt=0,hb=0,on=0,last=0;
const sp=()=>({x:0,v:0}),S={p:sp(),w:sp(),r:sp(),x:sp(),y:sp(),z:sp()},go=(s,to,k,c,dt)=>{s.v+=((to-s.x)*k-s.v*c)*dt;s.x+=s.v*dt;return s.x;};
const wob=(a,s)=>Math.sin(t*a+s)*.55+Math.sin(t*a*2.17+s*1.7)*.30+Math.sin(t*a*3.91+s*2.3)*.15;
const reset=()=>{for(const k in S){S[k].x=S[k].v=0;}yaw0=null;gy0=null;tr=ha=0;deaf=see=0;ev=evT=1;};
/** dt, the leader F, his part: 'foot' or 'horse'. feel: 1 all of it, 0 almost still */
const tick=(dt,F,role,feel)=>{if(dt<=0)return o;if(dt>.05)dt=.05;t+=dt;if(performance.now()-last>600)reset();last=performance.now();on=1;
 const foot=role==='foot',v=Math.min(6,Math.abs(F.v)),tired=1-cl(F.st,0,100)/100,aim=1-.72*F.ads,k=feel*aim;
 /* strides: longer as he goes faster, and quicker too */const L=cl(.80+.22*(v-2.1),.70,1.50),u=cl((v-.3)/1.6,0,1),run=cl((v-3.4)/1.5,0,1),jog=cl((v-2.2)/1.1,0,1),A=(.008+.009*jog+.015*run)*u*(F.cr?.6:1),Ar=(.0025+.003*jog+.0055*run)*u,Ap=(.0014+.002*jog+.0035*run)*u;
 let bx=0,by=0,br=0,bp=0;if(foot&&v>.3){ph+=v*dt/L;const n=Math.floor(ph);if(n!==step){step=n;o.n++;/* the heel strikes: a short jolt up through the body */S.y.v-=A*3.2;S.p.v+=Ap*3;S.r.v+=(n%2?1:-1)*Ar*1.6;}
  const a=ph*2*PI;by=-A*(.72*Math.cos(a)+.20*Math.cos(2*a+.7));br=Math.sin(ph*PI+.3)*Ar;bx=Math.sin(ph*PI)*A*.62;bp=Ap*Math.sin(a+.9);}
 o.ph=ph;const sg=swung(F,role);
 /* breath: slow and shallow at rest, fast and deep when he is blown */bt+=dt*(.27+.62*tired)*2*PI;const br0=Math.sin(bt)+.25*Math.sin(2*bt+.6),ba=.0030+.0105*tired;by+=br0*ba;bp+=br0*(.0012+.0062*tired)*(F.ads>.5?1.3:1);
 /* nobody can hold a camera quite still */const h=.0020+.0022*u+.003*tired;bp+=wob(1.9,0)*h;const hw=wob(1.5,4)*h,hr=wob(1.1,9)*h*1.1;
 /* weight: he leans into the start, back at the stop, and over in a turn */const s=Math.sin(F.yaw),c=Math.cos(F.yaw),vf=(F.vx||0)*s+(F.vz||0)*c,vs=-(F.vx||0)*c+(F.vz||0)*s,af=cl((vf-vf0)/dt,-30,30),as=cl((vs-vs0)/dt,-30,30);vf0=vf;vs0=vs;let yr=0;if(yaw0!==null){let d=F.yaw-yaw0;d=Math.atan2(Math.sin(d),Math.cos(d));yr=cl(d/dt,-9,9);}yaw0=F.yaw;o.vs=vs;
 /* a drop: knees give, then he straightens */if(gy0!==null&&F.gyR!==undefined){const d=F.gyR-gy0;/* off the fire step is only a step down: the drop into the trench is what counts */if(d<-.95){S.y.v-=.7;S.p.v-=.4;S.r.v+=(R()-.5)*.25;}}gy0=F.gyR;
 const P=go(S.p,cl(-af*.0011,-.035,.035)+sg[1],95,13,dt),W=go(S.w,cl(-yr*.0030,-.014,.014)+sg[0],120,17,dt),Rl=go(S.r,cl(vs*.0032+yr*.0030+as*.0003,-.024,.024)+sg[2],80,12,dt),X=go(S.x,cl(-as*.0009,-.03,.03),90,14,dt),Y=go(S.y,0,170,15,dt),Z=go(S.z,cl(-af*.0012,-.04,.04)+sg[3],90,14,dt);
 /* what a blast leaves behind: a shudder that is over in half a second. Under steady fire he gets used to it, or he would see nothing at all */tr=Math.max(0,tr-dt*(1.1+1.6*tr));ha=Math.max(0,ha-dt*.45);const q=tr*tr*(.35+.65*tr),f=t*34;
 o.x=(bx*.55+X)*k+q*.012*Math.sin(f*1.31)*feel;o.y=(by*.55+Y)*k+q*.014*Math.sin(f*1.07+2)*feel;o.z=Z*k;
 o.p=(bp*.45+P)*k+q*.011*(Math.sin(f*.93+1)+.35*Math.sin(f*1.7))*feel;o.w=(hw*.45+W)*k+q*.009*(Math.sin(f*.81+5)+.35*Math.sin(f*1.6))*feel;o.r=((br+hr)*.40+Rl)*k+q*.014*Math.sin(f*.71+3)*feel;o.g=(1-F.ads)*.62;
 eyes(dt,feel,1);
 if((hb-=dt)<=0&&tired>.35&&feel>0){hb=1.9-1.0*tired;if(K.breathe)K.breathe(cl(tired*1.1,0,1));}return o;};
/* eyes and ears */const eyes=(dt,feel,gl)=>{evT+=(1-evT)*(1-Math.exp(-dt*1.1));ev+=(evT-ev)*(1-Math.exp(-dt*9));see=Math.max(0,see-dt*.42);if(deaf>0)deaf=Math.max(0,deaf-dt*.22);if(K.deafen)K.deafen(deaf);
 const l=H.lens||(H.lens={});l.k=gl;l.ev=ev;l.see=see;};
/* a blow is struck with the whole body: the shoulders wind up the other way, come round with the edge and settle. Yaw, pitch, roll, forward, for the four ways to cut; a thrust goes in behind the point */
const TH=[0,-.014,.010,.085],CUTS={point:[TH,TH,TH,[0,-.050,0,.05]],cut:[[.046,-.012,.040,.02],[-.046,-.006,-.040,.02],[.006,-.060,.010,.03],[0,-.014,.012,.085]],ride:[[-.030,-.052,-.055,.02],[.040,-.034,.045,.02],[0,-.012,0,.07],[-.044,.012,-.040,.01]],gun:[[0,-.012,.010,.080],[.034,-.010,.050,.05],[0,-.016,0,.090],[0,-.050,0,.04]]},SG=[0,0,0,0];
const swung=(F,role)=>{SG[0]=SG[1]=SG[2]=SG[3]=0;if(!(F.sw>0)||!F.swLen)return SG;const T0=F.swLen-F.sw,L=CUTS[F.swS||(role==='horse'?'ride':'cut')],c=L[(F.swN||0)%L.length],e=T0<.13?-.42*Math.sin(T0/.13*PI*.5):T0<.21?-.42+1.42*(T0-.13)/.08:Math.max(0,1-(T0-.21)/.30),k=(F.hvy?1.55:1)*e;for(let i=0;i<4;i++)SG[i]=c[i]*k;return SG;};
/* ---------- tonnes of steel. The commander stands in the hatch and the hull throws him about: it sits back when it pulls away, nods when it stops, leans out of a turn, rides up and down the ground, shudders with its engine, and rocks on its springs when the gun goes off ---------- */
const HU={a:sp(),b:sp(),y:sp(),z:sp()};let hv0=0,hT=0,hD=0;
const hull=(dt,F,role,feel)=>{if(dt<=0)return o;if(dt>.05)dt=.05;t+=dt;if(performance.now()-last>600){reset();for(const k in HU)HU[k].x=HU[k].v=0;hv0=F.v;}last=performance.now();on=1;const bs=role==='beast',s=Math.sin(F.hull),c=Math.cos(F.hull),h=K.curH,v=Math.abs(F.v),lx=bs?1.6:2.1,wx=bs?.8:1.25;
 const sa=Math.atan2(h(F.x+s*lx,F.z+c*lx)-h(F.x-s*lx,F.z-c*lx),2*lx),sb=Math.atan2(h(F.x+c*wx,F.z-s*wx)-h(F.x-c*wx,F.z+s*wx),2*wx),af=cl((F.v-hv0)/dt,-9,9);hv0=F.v;hD+=v*dt;
 if(bs){/* he rolls from one side to the other, a leg at a time */const w=hD/2.5*2*PI,u=cl(v/1.2,0,1);go(HU.a,cl(sa*.35,-.08,.08)+af*.008+Math.sin(w*2+.6)*.010*u,46,9,dt);go(HU.b,cl(sb*.35,-.07,.07)+Math.sin(w)*.028*u,46,9,dt);go(HU.y,Math.sin(w*2)*.055*u+Math.sin(t*1.1)*.012,60,11,dt);go(HU.z,0,60,10,dt);}
 else{/* a stone, a rut, the edge of a road: each goes through the whole machine */if(v>.4&&(hT-=v*dt)<=0){hT=.5+R()*.9;const q=.04+.030*Math.min(4,v);HU.a.v+=(R()-.5)*q*1.5;HU.b.v+=(R()-.5)*q*1.7;HU.y.v-=q*(.4+R()*.8);}go(HU.a,cl(sa*.32,-.075,.075)+cl(af*.015,-.045,.045),32,4.4,dt);go(HU.b,cl(sb*.32,-.065,.065)+cl(F.v*(F.hw||0)*.018,-.04,.04),36,5,dt);go(HU.y,0,120,11,dt);go(HU.z,cl(-af*.010,-.05,.05),60,9,dt);}
 tr=Math.max(0,tr-dt*(1.1+1.6*tr));ha=Math.max(0,ha-dt*.45);const q=tr*tr*(.35+.65*tr),f=t*34,gs=F.seat===2,k=feel*(gs?.22:1),e=bs?0:(.00055+.0011*Math.min(1,v/4))*(gs?.35:1)*feel,d=F.yaw-F.hull,cd=Math.cos(d),sd=Math.sin(d),a=HU.a.x,b=HU.b.x;
 /* what the hull does, seen by a man who may be looking over its side */o.p=(a*cd+b*sd)*k+e*(Math.sin(t*61)+.6*Math.sin(t*87+1))+q*.013*Math.sin(f*.93+1)*feel*(gs?.4:1);o.r=(-b*cd+a*sd)*k+e*1.3*Math.sin(t*73+2)+q*.015*Math.sin(f*.71+3)*feel*(gs?.4:1);o.w=e*.7*Math.sin(t*53+4)+q*.008*Math.sin(f*.81+5)*feel*(gs?.4:1);
 o.x=(b*.9*cd)*k;o.y=HU.y.x*k+e*2.2*Math.sin(t*67)+q*.012*Math.sin(f*1.07)*feel;o.z=HU.z.x*cd*k-a*.5*cd*k;o.g=0;o.vs=0;eyes(dt,feel,gs?0:1);return o;};
/** its own gun, fired: the force goes in at the turret, so it rocks away from wherever the gun points */const cannon=(F,k)=>{const d=(F.seat===undefined||F.tur===undefined?F.yaw:F.tur)-F.hull;HU.a.v+=.20*k*Math.cos(d);HU.b.v+=.20*k*Math.sin(d);HU.z.v-=.45*k;HU.y.v+=.10*k;tr=Math.min(1,Math.max(tr,.30+.22*k));ev=Math.max(ev,1+.22*k);evT=Math.min(evT,.90);};
/** the end of a drop. f: how fast he came down */const land=f=>{const k=cl(f*.16,0,1);S.y.v-=1.5*k;S.p.v-=1.0*k;S.r.v+=(R()-.5)*.5*k;if(H.vmKnock)H.vmKnock(0,-1.5*k,.3*k,-1.6*k,0,(R()-.5)*1.4*k);};
/** a shell, a charge or a grenade goes off at x,z */
const blast=(x,z,r,F)=>{if(!F)return;const dx=x-F.x,dz=z-F.z,d=Math.hypot(dx,dz),p=cl(r*1.55/(d+1.6)-.10,0,1.25);if(p<=.02)return;const s=Math.sin(F.yaw),c=Math.cos(F.yaw),fw=(dx*s+dz*c)/(d||1),sd=(-dx*c+dz*s)/(d||1);
 /* in a trench the earth takes most of it */const m=knock(p*(F.low?.55:.9),1.1)*(F.low?.45:.8),k=p*m;if(F.seat&&F.hull!==undefined&&F.tur!==undefined&&F.steel){const d=Math.atan2(dx,dz)-F.hull;HU.a.v+=.30*k*Math.cos(d);HU.b.v+=.30*k*Math.sin(d);HU.y.v+=.25*k;}else if(H.vmKnock)H.vmKnock(-.7*k*sd,-.4*k,.5*k*Math.max(0,fw),1.3*k*fw,-1.2*k*sd,-1.8*k*sd);S.p.v+=k*(.8*fw+.25);S.r.v+=-k*1.1*sd;S.w.v+=-k*.5*sd;S.x.v+=-k*.9*sd;S.z.v+=-k*fw;S.y.v-=k*.4;
 ev=Math.max(ev,1+p*1.1);evT=Math.min(evT,1-.38*p);if(p>.42){deaf=Math.min(1,Math.max(deaf,(p-.25)*1.15));see=Math.min(1,Math.max(see,(p-.3)*1.1));if(K.ring)K.ring(p);}};
/** his own weapon goes off */
const shot=k=>{tr=Math.min(1,Math.max(tr,.14+.16*k));S.z.v-=.22*k;S.p.v+=.16*k;S.r.v+=(R()-.5)*.30*k;ev=Math.max(ev,1+.10*k);};
/* rounds cracking past his head: he flinches, and the world narrows for a moment */const supp=k=>{const m=knock(k*.45,.6);see=Math.min(.7,see+k*.30*m);S.y.v-=k*.4*m;S.p.v-=k*.18*m;S.r.v+=(R()-.5)*k*.4*m;};
/* nx, nz: which way the man is who struck him. He is thrown back from there, and what he holds with him */
const hurt=(f,F,nx,nz)=>{f=Math.min(.5,f);/* what the squad loses drop by drop is felt drop by drop: twenty full knocks a second had numbed him to the one that mattered. A blow meant for him he always feels */const own=nx!==undefined,sc=own?1:cl(f/.05,0,1);if(sc<.03)return;const m=(own?Math.max(.72,knock(.40+f,.9)):knock((.40+f)*sc,.9))*sc;if(F&&F.steel){const d=nx===undefined?R()*6.28:Math.atan2(nx,nz)-F.hull;HU.a.v+=(.16+f)*sc*Math.cos(d);HU.b.v+=(.16+f)*sc*Math.sin(d);HU.y.v-=.2*sc;see=Math.min(.5,see+f);return;}
 if(F&&nx!==undefined){const s=Math.sin(F.yaw),c=Math.cos(F.yaw),fw=nx*s+nz*c,sd=-nx*c+nz*s,q=(.55+f*3.6)*m;S.p.v+=q*1.15*fw;S.z.v-=q*.55*fw;S.x.v-=q*.55*sd;S.w.v+=q*.95*sd;S.r.v+=q*1.35*(Math.abs(sd)>.25?sd:(R()<.5?-.4:.4));S.y.v-=q*.30;if(H.vmKnock)H.vmKnock(-q*1.1*sd,-q*.9,q*1.2*fw,q*1.6*fw,q*1.9*sd,q*2.6*sd+(R()-.5)*q*1.6);see=Math.min(1,see+f*1.5);return;}
 if(H.vmKnock){const q=(.45+f*2.4)*m;H.vmKnock((R()-.5)*q*1.4,-q*.9,q*.7,q*1.1,(R()-.5)*q*2,(R()-.5)*q*3);}
 S.r.v+=(R()<.5?-1:1)*(.35+f*2)*m;S.p.v+=(R()-.3)*(.25+f*1.4)*m;see=Math.min(1,see+f*1.5);};
/** the picture is somebody else's again */
const off=()=>{if(!on)return;on=0;if(K.deafen)K.deafen(0);if(H.lens)H.lens.k=0;reset();};
return{o,tick,hull,cannon,land,blast,shot,supp,hurt,off,get deaf(){return deaf;}};};
