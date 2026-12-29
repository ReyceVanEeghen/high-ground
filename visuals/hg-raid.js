/* High Ground, trench war: every man for himself. In a battle fought from trench to trench a squad is not a block of men that slides about.
   Crossing the open they spread out and go by rushes, some down and firing while the others run. Each man goes over the edge where he comes to it and drops in. Down there the squad
   splits, half to the left and half to the right, and works along the trench bay by bay: stop at the corner, look, a bomb round it if need be, and on. When nobody is left to fight,
   each finds himself a place on the fire step, tops up his rifle and watches his own bit of front, one here and there looking back the way they came, until you tell them to do something else.
   Looks only: who wins is still settled by the squads (twGo and twStep in index.html). The men are moved through m.own, the same way as the ones who follow you in person. */
(()=>{'use strict';window.HG_RAID=K=>{const H=K.HGV;if(!H||!H.on||!H.squad)return null;
const R=Math.random,HY=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,GUN={rifle:1,assault:1,para:1,flame:1,sapper:1,rocket:1,sniper:1},KN={rifle:'rifle',para:'assault',assault:'assault',sniper:'sniper'};
let B=null,GEO=null,hotT=0,bombT=0,thT=0,late=[];const stat={leaps:0,clears:0,posts:0,bombs:0,downs:0};
/* ---------- the way a trench runs ----------
   a line is two stretches with the road between them; along a stretch a place is one number, the paces from its western end */
const build=b=>b.tw.L.map(l=>{const H2=[],S=l.net.segs;let c=null;for(const s of S){const on=c&&HY(c.pts[c.pts.length-1][0]-s.x1,c.pts[c.pts.length-1][1]-s.z1)<.06;if(s.step&&!on){c={pts:[[s.x1,s.z1]],S:[0],bay:[]};H2.push(c);}else if(!on||!c||s.k!=='t'&&!s.step){if(!s.step)c=on?c:null;if(!c||s.k!=='t')continue;}
   if(Math.abs((s.z1+s.z2)/2-l.z)>3.2)continue;if(s.step)c.bay.push([c.S[c.S.length-1],c.S[c.S.length-1]+s.len,s.x1,s.x2]);c.pts.push([s.x2,s.z2]);c.S.push(c.S[c.S.length-1]+s.len);}
  /* the bent ends are not part of the round */for(const h of H2){while(h.bay.length&&h.S[h.S.length-1]>h.bay[h.bay.length-1][1]+.01){h.S.pop();h.pts.pop();}h.len=h.S[h.S.length-1]||0;}
  const posts=[];H2.forEach((h,k)=>{for(const[s0,,x0,x1]of h.bay)for(let x=x0+.75;x<=x1-.7;x+=.92)posts.push({h:k,x,s:s0+x-x0,o:null,n:-99});});return{z:l.z,H:H2.filter(h=>h.len>4),posts,P:[],E:[]};});
const at=(h,s,o)=>{s=cl(s,0,h.len);let i=0;while(i<h.S.length-2&&s>h.S[i+1])i++;const a=h.pts[i],b=h.pts[i+1],l=h.S[i+1]-h.S[i]||1,k=(s-h.S[i])/l;o[0]=a[0]+(b[0]-a[0])*k;o[1]=a[1]+(b[1]-a[1])*k;o[2]=(b[0]-a[0])/l;o[3]=(b[1]-a[1])/l;o[4]=i;return o;};
const proj=(h,x,z)=>{let bs=0,bd=1e9;for(let i=0;i<h.pts.length-1;i++){const a=h.pts[i],b=h.pts[i+1],l=h.S[i+1]-h.S[i]||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,k=cl((x-a[0])*ux+(z-a[1])*uz,0,l),d=HY(a[0]+ux*k-x,a[1]+uz*k-z);if(d<bd){bd=d;bs=h.S[i]+k;}}return bs;};
/* the bay straight ahead of a man who is still up on the grass */const bayX=(g,x)=>{let b=x,bd=1e9;for(const h of g.H)for(const[,,x0,x1]of h.bay){const c=cl(x,x0+.6,x1-.6),d=Math.abs(c-x);if(d<bd){bd=d;b=c;}}return b;};
const half=(g,x)=>{let k=0,bd=1e9;g.H.forEach((h,i)=>{const a=h.pts[0][0],b=h.pts[h.pts.length-1][0],d=x<Math.min(a,b)?Math.min(a,b)-x:x>Math.max(a,b)?x-Math.max(a,b):0;if(d<bd){bd=d;k=i;}});return k;};
const p0=[0,0,0,0,0],p1=[0,0,0,0,0];
const own=(m,x,z,face,v,still)=>{const o=m.ow||(m.ow={n:0,x:0,z:0,face:null,still:0,v:3});o.n=H.frameN;o.x=x;o.z=z;o.face=face;o.v=v;o.still=still;m.own=o;};
const men0=m=>m.rd||(m.rd={st:0,t:R()*1.2,dn:0,ox:0,oz:0,dp:-1,up:0,p:null,L:-1,x:0,z:0,g:R(),lk:0,fr:0});
const sound=(k,x,z,g)=>{if(thT>0)return;thT=.09;K.cue(k,x,z,g);};
/** over the edge: this is the moment he leaves the ground */
const edge=(m,r,k)=>{const d=H.netAt(m.x,m.z);if(d>.9&&r.dp>=0&&r.dp<.75&&!m.cl&&!(m.kd>0)&&m.sp>.9&&m.an.set.leap){const l=HY(m.vx,m.vz)||1;m.an.play('leap',.07,.05,true);m.fin=.98;m.fy=Math.atan2(m.vx/l,m.vz/l);m.vx*=.45;m.vz*=.45;stat.leaps++;const x=m.x,z=m.z;late.push([.50,()=>{const y=K.curH(x,z);K.smoke(x,y+.12,z,.34,.8,(R()-.5)*.8,.35,(R()-.5)*.8,0x5a4c3a);sound('thud',x,z);}]);}r.dp=d;return d;};
/* who is down in which trench, looked at four times a second */
const census=b=>{for(const g of GEO)g.P.length=g.E.length=0;for(const u of b.units){if(!u.alive||u.inc||!GUN[u.type]&&u.type!=='mortar')continue;for(const g of GEO)if(Math.abs(u.z-g.z)<3.1&&Math.abs(u.x)<56){g[u.side].push(u);break;}}};
/* ---------- crossing the open ---------- */
const rush=(b,u,v,dt,g)=>{const n=v.shown,men=v.men,dz=Math.abs(u.z-g.z),s=Math.sign(g.z-u.z)||1,hot=u.firing||b.t-(u.hurtT||-9)<2.5;for(let i=0;i<n;i++){const m=men[i];if(!m||isNaN(m.x)||m.kd>0)continue;const r=men0(m);if(r.st!==1){r.st=1;r.ox=(((i*7)%n+.5)/n-.5)*11.5;r.oz=(m.lag-.5)*5.5;r.dn=0;r.t=.6+m.lag*1.6;r.p=null;}r.up=0;const d=edge(m,r);
  if(d>.6&&Math.abs(m.z-g.z)<2.6){/* he is in before the others: he makes room and waits for them with his gun up */const h=g.H[half(g,m.x)],q=at(h,proj(h,m.x,m.z)+(m.idl<.5?-.8:.8),p0);own(m,q[0],q[1],m.idl<.5?-1.57:1.57,2.6,0);r.up=1;continue;}
  let x=cl(u.x+r.ox*cl((dz-2)/9,.35,1),-55,55),z=u.z+r.oz;if((z-g.z)*s>0||Math.abs(m.z-g.z)<6.5&&dz<9){z=g.z;x=bayX(g,Math.abs(m.z-g.z)<6.5?m.x:x);}
  if((r.t-=dt)<=0){r.dn=!r.dn&&hot&&Math.abs(m.z-g.z)>7&&R()<.72?1:0;r.t=r.dn?.55+R()*.85:.9+R()*1.3;if(r.dn){r.x=m.x+m.vx*.12;r.z=m.z+m.vz*.12;stat.downs++;}}
  if(r.dn&&HY(x-m.x,z-m.z)>6.5)r.dn=0;if(r.dn)own(m,r.x,r.z,null,4,1);else own(m,x,z,null,6.5,0);}};
/* ---------- working along it ---------- */
const clear=(b,u,v,dt,g,L,A)=>{const n=v.shown,men=v.men,foes=g[u.side==='P'?'E':'P'],mine=b.tw.L[L].side===u.side;let q=v.rq;const hk=half(g,u.x),h=g.H[hk];if(!h)return;if(!q||q.L!==L||q.h!==hk||b.t-q.t>1.2){const s=proj(h,u.x,u.z);q=v.rq={L,h:hk,s,f:[s,s],w:[.2,.2],t:b.t};stat.clears++;}q.t=b.t;
 let near=null,nd=1e9;for(let k=0;k<2;k++){const dir=k?1:-1;let lim=dir>0?h.len:0,some=0;for(const e of foes){if(half(g,e.x)!==hk||e.rout)continue;const es=proj(h,e.x,e.z);if((es-q.s)*dir>-1){some=1;const t=es-dir*2.0;if(dir>0?t<lim:t>lim)lim=t;}const d=Math.abs(es-q.f[k]);if(d<nd){nd=d;near=e;}}
  /* the ones who live here only go where there is somebody to throw out; the raiders sweep it to be sure */const mx=some?16:mine?0:9;lim=dir>0?Math.min(lim,q.s+mx):Math.max(lim,q.s-mx);
  if(q.w[k]>0)q.w[k]-=dt;else{const o=q.f[k];let f=o+dir*2.9*dt;f=dir>0?Math.max(o-3*dt,Math.min(f,lim)):Math.min(o+3*dt,Math.max(f,lim));f=cl(f,0,h.len);const a=at(h,o,p0)[4],c=at(h,f,p1)[4];if(a!==c&&(f-o)*dir>0){/* a corner: stop, listen, go */q.w[k]=.30+R()*.55;if(some&&bombT<=0&&R()<.45){bombT=4+R()*4;const m=men[k];if(m&&!isNaN(m.x)){m.thr=.9;at(h,f+dir*3.6,p1);const x=p1[0],z=p1[1];late.push([.95,()=>{stat.bombs++;K.boom(x,z,1.7);}]);}}}q.f[k]=f;}}
 /* with a dead end or the enemy close on one side everybody goes the other way, two abreast */const one=q.f[0]<2.2&&q.f[1]-q.f[0]<2.5?1:h.len-q.f[1]<2.2&&q.f[1]-q.f[0]<2.5?0:-1;
 for(let i=0;i<n;i++){const m=men[i];if(!m||isNaN(m.x)||m.kd>0)continue;const r=men0(m);r.st=2;r.p=null;const d=edge(m,r);if(d<.5){if(Math.abs(m.z-g.z)<9)own(m,bayX(g,m.x),g.z,null,6.2,0);r.up=0;continue;}
  const k=one<0?i&1:one,dir=k?1:-1,rk=i>>1;let s=q.f[k]-dir*rk*1.18,lt=one<0?(rk&1?-.26:.26):(i&1?-.36:.36);if(s<0){s=-s;lt=-lt;}if(s>h.len){s=2*h.len-s;lt=-lt;}const o=at(h,s,p0),x=o[0]-o[3]*lt,z=o[1]+o[2]*lt,cur=proj(h,m.x,m.z),ds=s-cur;let tx=x,tz=z;if(Math.abs(ds)>1.4){/* round the bends, not through the earth */at(h,cur+Math.sign(ds)*1.25,p1);tx=p1[0];tz=p1[1];}
  let face=Math.atan2(o[2]*dir,o[3]*dir);if(near&&rk===0&&nd<7&&!m.foe){const e=near,vv=K.vis&&K.vis.get(e.id);let mm=null,md=81;if(vv&&vv.men)for(let j=0;j<Math.min(vv.shown||0,12);j++){const w=vv.men[j];if(w&&!isNaN(w.x)){const a=(w.x-m.x)**2+(w.z-m.z)**2;if(a<md){md=a;mm=w;}}}if(mm){face=Math.atan2(mm.x-m.x,mm.z-m.z);
    /* from the hip, at arm's length, in the dark */if((r.g-=dt)<=0&&KN[u.type]&&!(m.fin>0)){r.g=.45+R()*.8;m.f=1;const kk=KN[u.type],y=K.curH(m.x,m.z)+1.45;if(A.muz)A.muz(m.x+Math.sin(face)*1.15,y,m.z+Math.cos(face)*1.15,face,kk);sound(kk==='assault'?'shotgun':'rifle',m.x,m.z);if(R()<.5)K.sparks(mm.x,K.curH(mm.x,mm.z)+1.1,mm.z,2,3,0xffd8a0);}}}
  own(m,tx,tz,face,3.7,0);r.up=1;r.fr=b.t;}};
/* ---------- and keeping it ---------- */
const hold=(b,u,v,dt,g,L)=>{const n=v.shown,men=v.men,F=H.frameN,nz=b.tw.L[L].B[0].nz,side=u.side,home=u.dest?u.dest.x:u.x;let all=0;for(const q of g[side])all+=q===u?n:q.type==='mortar'?0:Math.max(1,Math.round(q.hp/q.max*10));const gap=cl(g.posts.length*.92/Math.max(1,all),.92,2.1);
 for(let i=0;i<n;i++){const m=men[i];if(!m||isNaN(m.x)||m.kd>0)continue;const r=men0(m),was=r.st;r.st=3;const d=edge(m,r);if(d<.5){if(Math.abs(m.z-g.z)<10)own(m,bayX(g,m.x),g.z,null,5.5,0);r.up=0;continue;}
  const want=home+(i-(n-1)/2)*gap;let p=r.p;if(!p||p.o!==m||r.L!==L||Math.abs(r.hx-home)>2.5){p=null;let bs=1e9;const hk=half(g,home);for(const q of g.posts){if(q.h!==hk||q.o&&q.o!==m&&q.n>=F-6)continue;const c=Math.abs(q.x-want)+Math.abs(q.x-m.x)*.15;if(c<bs){bs=c;p=q;}}r.p=p;r.L=L;r.hx=home;if(p){stat.posts++;r.lk=0;}}
  if(!p){r.up=0;continue;}p.o=m;p.n=F;const h=g.H[p.h],back=(i%6===5&&n>5&&!u.firing)?-1:1,cur=proj(h,m.x,m.z),ds=p.s-cur;
  if(Math.abs(ds)>1.0){at(h,cur+Math.sign(ds)*Math.min(1.25,Math.abs(ds)),p1);r.up=b.t-(r.fr||-99)<14?1:0;own(m,p1[0],p1[1],null,r.up?3.1:2.7,0);continue;}
  r.up=0;own(m,p.x,g.z+nz*back*.64,u.firing?null:(nz*back>0?0:Math.PI)+(m.idl-.5)*.62,2.4,1);
  /* the first thing he does when he has got his place is fill his gun */if(!r.lk&&m.sp<.3&&!(m.fin>0)){r.lk=1;if(b.t-(r.fr||-99)<20&&!u.firing&&R()<.7&&KN[u.type]){const c=KN[u.type]==='assault'?'feed':'load';if(m.an.set[c])m.an.play(c,.22,0,true);}}}};
const brain=(b,u,v,dt,A)=>{let L=-1;for(let i=0;i<GEO.length;i++)if(Math.abs(u.z-GEO[i].z)<2.7&&Math.abs(u.x)<56){L=i;break;}const ass=u.order==='advance'&&u.tl!==undefined&&GEO[u.tl],g=GEO[L];
 if(ass&&L!==u.tl){if(L>=0&&b.tw.L[L].side===u.side&&Math.abs(u.z-GEO[u.tl].z)>14)for(const m of v.men)if(m.rd)m.rd.dp=-1;return rush(b,u,v,dt,GEO[u.tl]);}
 if(g&&!u.ret&&!u.rout&&!u.follow){const fo=g[u.side==='P'?'E':'P'].length;if(fo||ass&&b.tw.L[L].side!==u.side)return clear(b,u,v,dt,g,L,A);if(b.tw.L[L].side===u.side&&(!u.dest||Math.abs(u.dest.z-g.z)<1.5))return hold(b,u,v,dt,g,L);}
 for(const m of v.men)if(m.rd){m.rd.up=0;m.rd.p=null;m.rd.st=0;m.rd.dp=-1;}};
let warned=0;const sq0=H.squad;H.squad=(u,v,dt,A)=>{const b=K.battle;if(GEO&&b&&b===B&&dt>0&&b.phase!=='deploy'&&v.men&&v.men.length&&v.shown&&!u.pc&&!u.ride&&!u.hop&&!u.inc&&GUN[u.type])try{brain(b,u,v,dt,A);}catch(e){if(!warned++)console.warn('raid',e);}return sq0(u,v,dt,A);};
return{stat,get geo(){return GEO;},tick(dt){const b=K.battle;if(b!==B){B=b;GEO=b&&b.tw?build(b):null;late.length=0;hotT=0;}if(!GEO)return;thT-=dt;bombT-=dt;if((hotT-=dt)<=0){hotT=.25;census(b);}for(let i=late.length-1;i>=0;i--)if((late[i][0]-=dt)<=0)late.splice(i,1)[0][1]();}};};})();
