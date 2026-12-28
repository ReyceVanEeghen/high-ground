/* High Ground, what an explosion really looks like. High explosive is a white tear of light gone in two frames; what you see after it is earth:
   jets of it thrown out ahead of the rest, a dome behind them, a skirt of dust racing over the grass, a column that hangs and leans with the wind,
   and clods that rain down again after the noise has passed. Fuel and bombs burn as well. Looks only: who is hurt, and how badly, is decided by the battle. */
(()=>{'use strict';const H=window.HGV;if(!H||!H.on)return;const R=Math.random,TAU=Math.PI*2,rv=k=>(R()-.5)*k,cl=(v,a,b)=>v<a?a:v>b?b:v;
/** K: the drawing tools of index.html. o: x,z, r how big, t when, kind 'he' shell or tank round, 'bomb' bombs, mines, satchels, 'gren' a grenade. arm: it struck steel or stone. ux,uz: which way the round was flying */
H.blastOn=K=>{const{hp,smokeS,flash,flashLight,sparks,curH,nc,mkClod,addFx}=K,col=(a,b)=>nc(R()<.5?a:b);
/* a jet of earth: thrown, slowed by the air, pulled down. It is long while it is fast and leaves a little of itself hanging behind it */
const jet=(x,y,z,a,el,sp,w,t0,dur,c,tail)=>{const ca=Math.cos(el),vx=Math.cos(a)*ca*sp,vz=Math.sin(a)*ca*sp,vy=Math.sin(el)*sp,D=1.15,at=t=>{const e=(1-Math.exp(-D*t))/D;return[vx*e,(vy+9.8/D)*e-9.8*t/D,vz*e,Math.exp(-D*t)];};
 hp(4,x,y,z,c,dur,t0,{dir:[vx,vy,vz],len:.3},(p,o,m)=>{/* drawn from where its last grains are to where its first are: joined to the hole at the start, torn loose and falling later */const t=p*dur,q=at(t),b=at(Math.max(0,t-.16-t*.42)),dx=q[0]-b[0],dz=q[2]-b[2];let dy=q[1]-b[1];const L=Math.hypot(dx,dy,dz)||.01;o.position.set(x+(q[0]+b[0])/2,y+(q[1]+b[1])/2,z+(q[2]+b[2])/2);m.dir=[dx/L,dy/L,dz/L];m.len=L*.62+w;o.scale.setScalar(w*(1+3.4*Math.sqrt(p)));m.opacity=.96*Math.pow(1-p,1.25);});
 for(let i=1;i<=tail;i++){const t=dur*(.10+.16*i),q=at(t);smokeS(x+q[0]*.9,y+q[1]*.9,z+q[2]*.9,w*(2.2-.2*i),1.3+R()*1.1,c,vx*.06,-.7-R()*1.2,vz*.06,.66,t0+t*.9,1.7,true);}};
/* a lump with weight: it goes up, comes down, bounces once and lies there. where it lands the dust jumps */
const lump=(x,y,z,a,sp,vy,w,c,t0,lie)=>{const g=17,y1=curH(x+Math.cos(a)*sp*vy*2/g,z+Math.sin(a)*sp*vy*2/g),h=y-y1,T=(vy+Math.sqrt(Math.max(.01,vy*vy+2*g*Math.max(0,h))))/g,v2=(g*T-vy)*.22,T2=2*v2/g,d=mkClod(c,w,w*(.5+R()*.4),w*(.8+R()*.6),x,y,z),sx=rv(22),sz=rv(22),du=T+T2+lie;
 addFx(d,t0,du,(p,o)=>{const t=p*du,k=t<T?t:Math.min(T+(t-T)*.35,T+T2*.35),X=x+Math.cos(a)*sp*k,Z=z+Math.sin(a)*sp*k,u=t-T;o.position.set(X,t<T?y+vy*t-g*t*t/2:Math.max(curH(X,Z)+w*.2,y1+v2*u-g*u*u/2),Z);const q=Math.min(t,T+T2);o.rotation.set(sx*q,0,sz*q);if(p>.93)o.scale.setScalar(Math.max(.001,(1-p)/.07*w));});
 return[T,x+Math.cos(a)*sp*T,z+Math.sin(a)*sp*T];};
H.blast=(x,z,r,t0,o)=>{o=o||{};const y=curH(x,z),kind=o.kind||'he',lo=K.busy()>.55,hv=K.coarse?.5:lo?.45:1,N=n=>Math.max(1,Math.round(n*hv)),ux=o.ux||0,uz=o.uz||0,gren=kind==='gren',bomb=kind==='bomb',s=gren?cl(r*.30,.7,1.1):cl(r*.40,.9,2.6),d0=0x4b3a28,d2=0x6b5a40,d3=0xa3906b;
 /* the flash: a torn star, not a ball. Two frames of white, then orange at the edges */
 hp(5,x,y+.35*s,z,0xfff1d0,.075,t0,{gain:gren?3.2:4.4},(p,q,m)=>{q.scale.setScalar(s*(gren?3.2:4.6)*(.65+.5*p));m.opacity=1-p*p;});hp(5,x,y+.45*s,z,0xff8f34,bomb?.22:.13,t0,{gain:bomb?5:3.6},(p,q,m)=>{q.scale.setScalar(s*(gren?2.0:3.1)*(.6+.8*p));m.opacity=(1-p)*(1-p);});
 flashLight(x,y+1.8*s,z,0xffa850,(gren?1.6:bomb?7:4.6)*s*.6,gren?.12:bomb?.55:.26);
 /* fire: a shell shows a lick of it inside the dirt, a bomb rolls up in it */
 for(let i=0,n=gren?1:bomb?N(7):o.arm?N(4):2;i<n;i++){const a=R()*TAU,q=s*(bomb?.75:.3)*Math.sqrt(R());K.fire(x+Math.cos(a)*q,y+.2+R()*s*(bomb?.9:.4),z+Math.sin(a)*q,s*(bomb?.75+R()*.45:.42+R()*.2),bomb?.24+R()*.30:.07+R()*.05,t0+i*.012);}
 if(bomb){for(let i=0,n=N(5);i<n;i++)K.fire(x+rv(s*.8),y+s*(.9+i*.42),z+rv(s*.8),s*(.62-i*.07),.30+R()*.2,t0+.10+i*.055);/* and is swallowed by its own soot */for(let i=0,n=N(12);i<n;i++){const a=R()*TAU,q=s*(.3+R()*.8);smokeS(x+Math.cos(a)*q,y+s*(.3+R()*1.7),z+Math.sin(a)*q,s*(.55+R()*.3),2.6+R()*1.6,nc(i%3?0x1d1a18:0x35302b),Math.cos(a)*s*.5,s*(.9+R()*1.1),Math.sin(a)*s*.5,.95,t0+.07+R()*.16,1.9,true);}}
 sparks(x,y+.3,z,N(gren?9:o.arm?34:bomb?26:15),(gren?9:13)*Math.sqrt(s),0xffc070,gren?.45:.8,ux*(o.arm?-.4:.2),uz*(o.arm?-.4:.2),1.9,t0,1.5);
 if(!o.arm||bomb){
  /* fingers of earth, first and fastest. The tall ones stand almost straight up */
  for(let i=0,n=N(gren?7:bomb?17:13);i<n;i++){const tall=i<n*.35,a=i*2.399+rv(.8),el=tall?1.18+R()*.32:.50+R()*.62,sp=(tall?8.5+R()*5.5:6+R()*6)*Math.sqrt(s)*(gren?.72:bomb?1.25:1);jet(x+Math.cos(a)*.15*s,y+.05,z+Math.sin(a)*.15*s,a,el,sp,(tall?.30:.23)*s*(gren?.8:1),t0+.012+R()*.02,(gren?.8:1.2)+R()*.55,col(0x54422e,0x6f583c),!lo&&!gren?i%2?1:2:0);}
  /* the dome behind them, dark and dense, opening like a cauliflower */
  for(let i=0,n=N(gren?6:bomb?17:12);i<n;i++){const a=i*2.399+rv(.5),k=Math.sqrt((i+.5)/n),h=s*(gren?.9:1.75)*(1.25-k*.75)*(.8+R()*.5);smokeS(x+Math.cos(a)*k*s*.25,y+.1,z+Math.sin(a)*k*s*.25,s*(.74+R()*.32)*(gren?.72:1),(gren?2.0:2.6)+R()*1.4,col(d0,0x6a5439),Math.cos(a)*k*s*1.15+ux*.6,h,Math.sin(a)*k*s*1.15+uz*.6,1,t0+.015,1.75,true);}}
 /* the column: every part of it has its own height, so it reaches from the hole to the top instead of floating off as a ball */
 if(!gren)for(let i=0,n=N(bomb?13:9);i<n;i++){const e=i/(n-1||1),top=s*(bomb?5.2:3.1);smokeS(x+rv(s*.35)+ux*e,y+.25+e*s*.3,z+rv(s*.35)+uz*e,s*(1.0-.12*e+R()*.25),4.6+R()*2+(1-e)*2.4,nc(o.arm||bomb?(i%2?0x2b2724:0x453e37):(i%2?0x6a573f:0x82704f)),rv(.5)+e*.5,top*e*(.9+R()*.2)+.25,rv(.5)+e*.2,.92,t0+.03+e*.05,2.0,true);}
 /* a skirt of dust that runs out low over the ground and slows */
 for(let i=0,n=N(gren?9:bomb?26:18);i<n;i++){const a=i/n*TAU+rv(.3),q=s*(gren?1.5:2.7)*(.75+R()*.5),X=x+Math.cos(a)*s*.3,Z=z+Math.sin(a)*s*.3;smokeS(X,curH(X,Z)+.12,Z,s*(.55+R()*.28),(gren?2.2:3.2)+R()*1.8,nc(i%2?d3:0x857353),Math.cos(a)*q,.12+R()*.4,Math.sin(a)*q,.85,t0+.02,2.3,true);}
 /* what is left in the air and drifts away over the next few seconds */
 if(!lo)for(let i=0,n=gren?3:bomb?7:5;i<n;i++)smokeS(x+rv(s*1.8),y+.5+R()*s*(gren?.5:1.2),z+rv(s*1.8),s*(gren?.7:1.25+R()*.5),(gren?2.4:6)+R()*(gren?1.2:3.5),nc(i%2?0x8f7f62:0x6c5f4a),rv(.5)+.35,.12+R()*.25,rv(.5)+.12,gren?.5:.55,t0+.35+i*.12,1.9);
 /* clods, and the patter of them coming down */
 const n=N(gren?7:bomb?24:16);for(let i=0;i<n;i++){const big=!gren&&i<n*.22,w=big?.16+R()*.16:.035+R()*.085,a=R()*TAU,L=lump(x,y+.15,z,a,(1.4+R()*5.2)*Math.sqrt(s)*(big?.7:1),(5+R()*7.5)*Math.sqrt(s)*(gren?.72:1),w,o.arm&&i%2?0x2a2c2e:i%3?0x33291e:0x54462f,t0+.01,1.6+R()*3);if(!lo&&(big||i%3===0))smokeS(L[1],curH(L[1],L[2])+.05,L[2],big?.26:.12,.7+R()*.4,nc(d3),0,.35,0,.5,t0+.01+L[0],2.2,true);}
 if(H.shockAt)H.shockAt(x,y+.4*s,z,s*(gren?.55:1));};};
/* ---------- the wave in the air ----------
   seen from close by, the pressure front bends the light for a tenth of a second. The last picture pass reads H.wave: centre on the screen, radius, strength */
const W=[];H.wave=[0,0,0,0];H.shockAt=(x,y,z,s)=>{W.push({x,y,z,s,t:0});if(W.length>3)W.shift();};
H.waveTick=(dt,cam)=>{const w=H.wave;w[3]=0;let v=null;for(let i=W.length-1;i>=0;i--){const q=W[i];q.t+=dt;if(q.t>.34){W.splice(i,1);continue;}const T=window.THREE;v=v||new T.Vector3();v.set(q.x,q.y,q.z);const d=v.distanceTo(cam.position);if(d>70)continue;v.project(cam);if(v.z>1||Math.abs(v.x)>1.6||Math.abs(v.y)>1.6)continue;const k=q.t/.34,a=q.s*Math.pow(1-k,1.6)*cl(1.35-d/52,0,1)*.013;if(a>w[3]){w[0]=v.x*.5+.5;w[1]=v.y*.5+.5;w[2]=(1+q.t*46)*Math.sqrt(q.s)*.5/(d*Math.tan(cam.fov*Math.PI/360));w[3]=a;}}};
})();
