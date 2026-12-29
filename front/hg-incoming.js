/* High Ground, being shot at. While you lead a man in person the enemy's fire comes at YOU: rounds from men who are really there crack past your head and strike the earth beside you,
   a machine gun walks its burst across your front, shells come down in the ground ahead, and now and then a whole barrage goes over the field in front of your eyes. Bowmen drop arrows round you, muskets send balls, cannon send iron.
   The rounds that miss are for the eye and the ear. The few that find you are fired by an enemy who has you in range, and a trench, a crouch or a room keeps most of them out. */
(()=>{'use strict';window.HG_INCOMING=K=>{const{HGV:H,SIM}=K,R=Math.random,hy=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),FX=SIM.FX;
let Q=[],tR=1,tS=3,tB=16,B0=null,stat={rounds:0,shells:0,barrages:0,hits:0};const later=(t,f)=>Q.push([t,f]);
const GUN={ww:{rifle:1,assault:.4,para:.9,sniper:.5,gunner:3,bunker:3,tank:1.2,acar:1.6,htrack:1.4,escort:1,flame:0},nap:{rifle:1,assault:1,sniper:.8,bunker:1.5},rome:{rifle:1,sapper:.6,bunker:1.2},med:{rifle:1,sniper:.9,bunker:1.2},jp:{rifle:1,sniper:1,bunker:1.2}},REACH={ww:88,nap:52,rome:46,med:52,jp:50};
/** who could be firing at him, and how much of it there is */
const foes=(b,F)=>{const g=GUN[K.ERA]||{},m=REACH[K.ERA]||50,L=[];let n=0;for(const u of b.units){if(!u.alive||u.side!=='E'||u.inc||u.rout||u.hid&&!u.spot||!g[u.type])continue;const d=hy(u.x-F.x,u.z-F.z);if(d>m||d<3.5)continue;const w=g[u.type]*(u.firing?1.6:.8)*(1.15-d/m*.6);L.push([w,u,d]);n+=w;}return{L,n};};
const pick=o=>{let k=R()*o.n;for(const e of o.L)if((k-=e[0])<=0)return e;return o.L[0];};
/** how much of him there is to hit */
/* a light in the dark is something to shoot at */const open1=F=>(H.hor&&H.hor.on&&H.hor.lamp?1.3:.8)*(F.low?F.cr?0:H.netAt(F.x,F.z)>1.8?.06:.32:F.cr?.55:1)*(cl(1.15-Math.abs(F.v||0)*.09,.55,1));
const hurt=(F,u,d)=>{const l=hy(F.x-u.x,F.z-u.z)||1;stat.hits++;if(K.front.wing)K.front.wing(d,(F.x-u.x)/l,(F.z-u.z)/l);};
/** one round from him, past the player's head, and on into whatever is behind */
function round(F,u,d,o){const y0=K.curH(u.x,u.z)+(u.type==='tank'||u.type==='bunker'?2:1.35),ey=K.camera.position.y,dx=(F.x-u.x)/d,dz=(F.z-u.z)/d,side=o.side===undefined?(R()<.5?-1:1)*(.35+R()*R()*2.6):o.side,up=o.up===undefined?-.45+R()*1.1:o.up,px=F.x-dz*side,pz=F.z+dx*side,py=ey+up,on=9+R()*22,x1=px+dx*on,z1=pz+dz*on,y1=py+(py-y0)/d*on,g=K.curH(x1,z1);stat.rounds++;
 K.tracer(u.x+dx*1.4,y0,u.z+dz*1.4,x1,Math.max(g+.1,y1),z1,o.w||.055);later(d/95,()=>{if(K.front.whiz)K.front.whiz();if(K.front.supp&&Math.abs(side)<1.6)K.front.supp(.16+.12*(1.6-Math.abs(side)));});
 /* the earth it takes, close enough to see it jump */const near=R();if(near<.55){const a=F.yaw+(R()-.5)*1.7,q=1.6+R()*7;strike(F.x+Math.sin(a)*q,F.z+Math.cos(a)*q,d/95);}else if(y1<g+1.5)strike(x1,z1,(d+on)/95);}
const strike=(x,z,t)=>{K.hit(x,z,K.clock+t);later(t,()=>{const y=K.curH(x,z);for(let i=0;i<2;i++)K.smoke(x+(R()-.5)*.2,y+.15,z+(R()-.5)*.2,.16+R()*.14,.55+R()*.4,(R()-.5)*1.1,2.2+R()*2.2,(R()-.5)*1.1,K.battle&&K.battle.L.trn?0x4a4034:0x7d6a50);if(R()<.18)K.sparks(x,y+.2,z,4,5,0xffd8a0);});};
/** a machine gun finds him: a row of strikes goes by from one side to the other */
function rake(F,u,d){const n=9+(R()*8|0),s=R()<.5?1:-1,q=2.4+R()*5,f=F.yaw+(R()-.5)*.5,sx=Math.sin(f),sz=Math.cos(f),y0=K.curH(u.x,u.z)+1.35;for(let i=0;i<n;i++){const o=s*(i-n*.5)*(.62+R()*.2),x=F.x+sx*(q+R()*.8)+sz*o,z=F.z+sz*(q+R()*.8)-sx*o,t=i*.075;later(t,()=>{K.tracer(u.x,y0,u.z,x,K.curH(x,z)+.1,z,.07);strike(x,z,d/95);if(i%3===0&&K.front.whiz)K.front.whiz();stat.rounds++;});}
 later(n*.03,()=>{if(K.front.supp)K.front.supp(.42);K.cue('mg',u.x,u.z);});}
/** is there room for a shell to land there without falling on somebody it does not hurt */
const clear=(b,x,z,m)=>{if(Math.abs(x)>FX-2||Math.abs(z)>K.FZ-2||b.L.water!==undefined&&K.curH(x,z)<b.L.water+.1)return false;if(H.netAt&&H.netAt(x,z)>.5||H.roomAt&&H.roomAt(x,z,2.4))return false;for(const u of b.units)if(u.alive&&u.type!=='mine'&&hy(u.x-x,u.z-z)<m)return false;return true;};
const spot=(b,F,d0,d1,w,m)=>{for(let i=0;i<16;i++){const a=F.yaw+(R()-.5)*w,d=d0+R()*(d1-d0),x=F.x+Math.sin(a)*d,z=F.z+Math.cos(a)*d;if(clear(b,x,z,m))return[x,z,d];}return null;};
function shell(F,p,big){const[x,z,d]=p;stat.shells++;K.whistle(x,z);later(.8,()=>{const f=K.front.state;K.boom(x,z,(big||3.1)+R()*1.5);K.cue('boom',x,z);const q=f?hy(f.x-x,f.z-z):d;K.shake(cl(1.05-q/34,.12,.95));
  /* clods come back down round him for a second or two */if(q<17)for(let i=0;i<(K.coarse?4:9);i++)later(.55+R()*1.3,()=>{const g=K.front.state;if(!g)return;const a=R()*6.28,l=.6+R()*4.5,X=g.x+Math.sin(a)*l,Z=g.z+Math.cos(a)*l,Y=K.curH(X,Z);K.smoke(X,Y+.06,Z,.10+R()*.1,.4,0,.7,0,0x5a4a38);if(R()<.3)K.play('place',.05+R()*.05,.5+R()*.3,X,Z);});if(q<14&&R()<.5)K.clip('fallen'+(R()*5|0),.35,.85+R()*.3,x,z);});}
/** a barrage walks across in front of him */
function barrage(b,F){const n=K.coarse?5:7+(R()*4|0),s=R()<.5?1:-1,q=13+R()*10,f=F.yaw,sx=Math.sin(f),sz=Math.cos(f),x0=F.x,z0=F.z;stat.barrages++;for(let i=0;i<n;i++){const o=s*(i-(n-1)/2)*(4.4+R()*1.6),l=q+(R()-.5)*7,x=x0+sx*l+sz*o,z=z0+sz*l-sx*o;later(i*(.34+R()*.16),()=>{const g=K.front.state;if(g&&K.battle===b&&hy(g.x-x,g.z-z)>7&&clear(b,x,z,5.2))shell(g,[x,z,l],3.4);});}}
/* ---------- the older wars ---------- */
function arrows(F,u,d){const n=3+(R()*6|0);for(let i=0;i<n;i++){const a=R()*6.28,q=.9+R()*5.5,x=F.x+Math.sin(a)*q+Math.sin(F.yaw)*1.4,z=F.z+Math.cos(a)*q+Math.cos(F.yaw)*1.4,fl=.55+d*.017,y=K.curH(x,z);later(R()*.5,()=>{K.arrow(u.x+(R()-.5)*3,K.curH(u.x,u.z)+1.6,u.z+(R()-.5)*3,x,y+.05,z,fl);stat.rounds++;later(fl,()=>{K.play('thunk'+(R()*2|0),.35,.85+R()*.3,x,z,1);if(q<2.2&&K.front.supp)K.front.supp(.18);});});}later(.45+d*.015,()=>{if(K.front.whiz)K.front.whiz();});}
function ball(b,F){const p=spot(b,F,6,19,1.5,4);if(!p)return;const[x,z]=p,h=K.battle.hqE,l=hy(x-h.x,z-h.z)||1,ux=(x-h.x)/l,uz=(z-h.z)/l;stat.shells++;K.whistle(x,z);later(.62,()=>{/* it strikes, throws up the turf, skips and goes on */for(let j=0;j<3;j++)later(j*.13,()=>{const X=x+ux*j*4.4,Z=z+uz*j*4.4,Y=K.curH(X,Z);for(let i=0;i<(j?4:9);i++)K.smoke(X+(R()-.5)*.5,Y+.15,Z+(R()-.5)*.5,.3+R()*.35,.9+R()*.6,ux*3+(R()-.5)*2,3.4-j+R()*2,uz*3+(R()-.5)*2,0x6e5c46);});K.play('cannon'+(R()*5|0),.35,.7,x,z,1);K.shake(.34);if(K.front.supp)K.front.supp(.35);});}
function tick(dt){const b=K.battle,fr=K.front,F=fr&&fr.on&&fr.state;if(b!==B0){B0=b;Q=[];tR=1;tS=3.5;tB=14;}if(!(dt>0)||!b||K.screen!=='game'||b.phase!=='battle'||b.L.base||K.ERA==='sea'){if(!b||b.phase!=='battle')Q.length=0;return;}
 for(let i=Q.length-1;i>=0;i--)if((Q[i][0]-=dt)<=0){const f=Q[i][1];Q.splice(i,1);f();}
 if(!F||!(fr.role==='foot'||fr.role==='horse'||fr.role==='gun'))return;const e=K.ERA,trn=b.L.trn,o=foes(b,F),ln=b.ln?1:0,I=cl(o.n/6,0,1.35)*(trn?1.25:ln?1.45:1),rm=H.roomAt&&H.roomAt(F.x,F.z);
 if(o.n>0&&(tR-=dt*(.25+I))<=0){const[,u,d]=pick(o);if(rm){/* in here it is only a hammering on the wall, and dust */tR=.5+R();K.play('thunk'+(R()*2|0),.2,.6,rm.x,rm.z+rm.nz*rm.w,1);if(R()<.4)K.smoke(F.x+(R()-.5)*3,rm.under-.1,F.z+(R()-.5)*2,.2,1.4,0,-.5,0,0x6a655c);}
  else if(e==='ww'){if((u.type==='gunner'||u.type==='bunker'||u.type==='acar'||u.type==='htrack')?R()<.6:R()<.10){tR=1.3+R()*1.2;rake(F,u,d);}else{tR=.16+R()*.52;const n=R()<.22?3:1;for(let i=0;i<n;i++)later(i*.09,()=>{if(K.front.state===F&&u.alive)round(F,u,d,{});});}
   if(R()<.045*open1(F)*cl(1.25-d/70,.3,1))later(d/95,()=>{if(K.front.state===F)hurt(F,u,(ln?8:6)+R()*(ln?9:7));});}
  else if(e==='nap'){tR=.4+R()*1.0;const n=2+(R()*5|0);for(let i=0;i<n;i++)later(R()*.35,()=>{if(K.front.state===F)round(F,u,d,{w:.03});});}
  else{tR=1.5+R()*2.2;if(e==='jp'&&u.type==='sniper')round(F,u,d,{w:.03});else arrows(F,u,d);}}
 if(e==='ww'){if((tS-=dt*(.35+I*.75))<=0){tS=(2.4+R()*3.2)*(ln?.62:1);if(!rm){const p=spot(b,F,R()<.35?8:12,trn?25:32,R()<.8?1.5:6.2,5.2);if(p)shell(F,p);}else{const p=spot(b,F,8,20,6.2,5);if(p)shell(F,p);}}
  if(I>.15&&(tB-=dt)<=0){tB=(trn?24:ln?21:36)+R()*(ln?13:20);barrage(b,F);}}
 else if(e==='nap'&&b.units.some(u=>u.alive&&u.side==='E'&&u.type==='arty')&&(tS-=dt)<=0){tS=3.4+R()*4.5;ball(b,F);}}
return{tick,stat,shell:(x,z,r)=>{const F=K.front.state;if(F)shell(F,[x,z,hy(F.x-x,F.z-z)],r);},barrage:()=>K.front.state&&barrage(K.battle,K.front.state)};};})();
