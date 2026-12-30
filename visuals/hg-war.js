/* High Ground: what a modern battlefield does around the men you command. Guns that never quite stop, bursts walked along a parapet, rounds going long and whining off,
   the odd shell that lands on nobody, gun flashes behind the hills and the thump that follows, wrecks that go on burning, embers on the wind, men shouting.
   It swells when the lines meet and it falls away again, so there are lulls to dread. Looks and sound only: nothing in here changes who wins. */
(()=>{'use strict';window.HG_WAR=K=>{const{THREE:T,HGV:H,cs,vis}=K,R=Math.random,hy=(a,b,c)=>c===undefined?Math.sqrt(a*a+b*b):Math.sqrt(a*a+b*b+c*c)/* Math.hypot makes a throwaway number at every call */,cl=(v,a,b)=>v<a?a:v>b?b:v,ON=()=>K.battle&&K.screen==='game'&&K.ERA==='ww'&&K.battle.phase==='battle'&&!K.battle.L.base;
let heat=0,mood=0,tS=6,tC=3,tF=2,tW=0,gun=new Map(),fires=[],emb=null,lvl=null,glow=[],t=0,near=0;const v3=new T.Vector3();
const FOOT={rifle:1,assault:1,para:1,sniper:1,gunner:1,flame:1,rocket:1};
const eye=()=>K.camera.position;
/* ---------- embers: one drawing, wrapped round the camera ---------- */
const NE=K.coarse?90:240,BX=34,BY=16;
function embers(){if(emb)return;const g=new T.BufferGeometry(),p=new Float32Array(NE*3),s=new Float32Array(NE*4);for(let i=0;i<NE;i++){p[i*3]=R()*BX*2;p[i*3+1]=R()*BY;p[i*3+2]=R()*BX*2;s[i*4]=R()*6.28;s[i*4+1]=.35+R()*.9;s[i*4+2]=R();s[i*4+3]=R();}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('s',new T.BufferAttribute(s,4));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},o:{value:new T.Vector3()},k:{value:0},h:{value:600},hot:{value:1}},vertexShader:`attribute vec4 s;uniform float t,h,k;uniform vec3 o;varying float a;varying float c;void main(){vec3 b=vec3(${(BX*2).toFixed(1)},${BY.toFixed(1)},${(BX*2).toFixed(1)}),q=position;q.x+=t*(1.1+s.y*1.3)+sin(t*.9+s.x)*.7;q.y+=t*(.25+s.y*.55)+sin(t*1.7+s.x*2.)*.25;q.z+=t*.5*(s.z-.3)+cos(t*.8+s.x*3.)*.6;q=mod(q-o,b);vec3 w=o+q-vec3(b.x*.5,0.,b.z*.5);w.y-=3.;vec4 e=viewMatrix*vec4(w,1.);float d=-e.z;gl_Position=projectionMatrix*e;gl_PointSize=clamp(h*(.010+.016*s.w)/max(d,.4),1.2,7.);float ed=min(min(q.x,b.x-q.x),min(q.z,b.z-q.z));c=s.w;a=k*smoothstep(0.,6.,ed)*smoothstep(.6,2.2,d)*smoothstep(0.,2.,q.y)*(1.-smoothstep(b.y*.55,b.y,q.y))*(.35+.65*abs(sin(t*(3.+s.z*5.)+s.x)))*step(s.z,.35+.65*k);}`,
  fragmentShader:`uniform float hot;varying float a,c;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.||a<.01)discard;vec3 e=mix(vec3(3.6,1.05,.18),vec3(5.2,2.1,.5),c);gl_FragColor=vec4(mix(vec3(.05),e,hot)*(1.-r),a*(1.-r));}`});
 emb=new T.Points(g,m);emb.frustumCulled=false;emb.renderOrder=60;emb.visible=false;K.scene.add(emb);}
/* ---------- things on fire ---------- */
const flick=(f,dt)=>{if(f.d0){f.d-=dt;const k=f.d/f.d0;f.k=k>.8?1.25:k>.25?1:Math.max(0,k/.25);}else f.k=1;f.a-=dt;f.b-=dt;const d=hy(f.x-eye().x,f.z-eye().z),own=H.BL&&H.BL.flame&&d<110&&H.BL.flame(f,dt,d);if(own){if(f.a<=0){f.a=.5+R();if(R()<.5)K.sparks(f.x+(R()-.5)*f.r,f.y+1.1*f.r,f.z+(R()-.5)*f.r,2,2.4,0xffa040);}f.b=1;}else if(f.a<=0){f.a=(.07+R()*.07)*(d>60?2.2:1);if(f.k>.15)for(let i=0;i<(d<45?2:1);i++)K.fire(f.x+(R()-.5)*1.5*f.r,f.y+R()*.7*f.r,f.z+(R()-.5)*1.5*f.r,(.45+R()*.6)*f.r*(.4+.6*f.k),.38+R()*.4);if(R()<.10)K.sparks(f.x+(R()-.5)*f.r,f.y+1.1*f.r,f.z+(R()-.5)*f.r,3,2.4,0xffa040);}
 if(f.b<=0){f.b=.17+R()*.12;const o=R();K.smoke(f.x+(R()-.5)*f.r,f.y+1.6*f.r,f.z+(R()-.5)*f.r,(1.15+R()*.6)*f.r,6+R()*3.5,o<.6?0x1b1816:0x2d2824,.7+R()*.3,1.9+R()*.4,(R()-.5)*.3,.86,3.2);}
 f.l-=dt;if(f.l<=0&&d<90){f.l=.12+R()*.10;K.light(f.x,f.y+1.4*f.r,f.z,0xff7a2a,(.75+R()*.55)*f.r*f.k,.24);}};
/** a machine that has just been hit and is burning: fierce at first, then a long sulky smoke */
function burn(x,y,z,r,dur){fires.push({x,y,z,r,a:0,b:0,l:0,d:dur,d0:dur});}
function clear(){fires=[];gun.clear();heat=0;mood=0;tS=7;lvl=null;if(emb)emb.visible=false;}
/** a new battlefield: light what this one has burning */
function open(L){clear();lvl=L;if(K.ERA!=='ww'||L.base)return;for(const f of(H.waste?H.waste.lit(L):L.fires)||[]){if(f[4])K.hulk(f[4],f[0],f[1],f[5]||0);fires.push({w:!f[4],/* no machine in it: timber and straw, pale smoke */x:f[0],z:f[1],r:f[2]||1,y:K.curH(f[0],f[1])+(f[3]||.2),a:R(),b:R(),l:R()});}}
/* ---------- one gun's burst ---------- */
function burst(u,e,q){const v=vis.get(u.id),dx=e.x-u.x,dz=e.z-u.z,L=hy(dx,dz)||1,ux=dx/L,uz=dz/L,hi=u.type==='bunker'?1.9:u.type==='tank'||u.type==='mammoth'?2.0:1.25,X=u.x+ux*1.5,Z=u.z+uz*1.5,Y=K.gy(X,Z)+hi,n=q.n,ye=K.curH(e.x,e.z),far=eye(),P=K.front&&K.front.state,pl=P&&e.id===(K.front.unit||{}).id;
 /* it walks across them: from one side of the target to the other */const w0=(R()-.5)*6,w1=w0+(R()<.5?-1:1)*(2+R()*3.5);if(v)v.kick=1;
 for(let i=0;i<n;i++){const t0=K.clock+i*.082+R()*.012,f=i/n,w=w0+(w1-w0)*f,long=R()<.42,rg=long?1.35+R()*1.1:.90+R()*.16,x=u.x+ux*L*rg-uz*w,z=u.z+uz*L*rg+ux*w,gy=K.curH(x,z);if(i%(K.coarse?3:2)===0)K.tracer(X,Y,Z,x,long?gy+.9+R()*2.6:gy+.15+R()*.9,z,.085,t0);
  if(!long&&R()<.62)K.hit(x+(R()-.5)*.8,z+(R()-.5)*.8,t0+L/95);else if(long&&R()<.16)K.tracer(x,gy+.5,z,x+ux*22+(R()-.5)*18,gy+9+R()*12,z+uz*22+(R()-.5)*18,.05,t0+L*rg/95);
  if(i%2===0)K.flash(X,Y,Z,1.15+R()*.7,.045,0xffc070,t0);}
 if(hy(X-far.x,Z-far.z)<46)K.light(X,Y+.2,Z,0xffb060,.9,.12);K.guns(u.x,u.z,n,.082,u.type==='bunker'||u.type==='tank');if(R()<.45)K.cue('mg',u.x,u.z);
 if(P){/* rounds that pass close to his head are heard, and felt */const s=cl(((P.x-u.x)*ux+(P.z-u.z)*uz)/L,0,2.2),d=hy(u.x+dx*s-P.x,u.z+dz*s-P.z);if(u.side==='E'&&(d<3.4||pl)){K.front.whiz();near=Math.min(1,near+.30);if(K.front.supp)K.front.supp(.22+.2*(d<1.5?1:0));}}}
function tick(dt){if(!(dt>0))return;t+=dt;const on=ON(),halt=K.halt,b=K.battle;if(emb&&emb.visible&&!on)emb.visible=false;if(b&&K.screen==='game'&&K.ERA==='ww'&&lvl!==b.L&&H.ready)open(b.L);if(!on){if(b&&K.screen==='game'&&!halt)for(const q of fires)flick(q,dt);return;}if(halt)return;const C=eye(),P=K.front&&K.front.state;
 let f=0,foot=[];for(const u of b.units){if(!u.alive||u.type==='mine')continue;if(u.firing)f++;if(FOOT[u.type]&&(u.firing||b.t-(u.hurtT||-9)<3))foot.push(u);}
 heat+=(cl(f/9,0,1)-heat)*Math.min(1,dt*(f/9>heat?.8:.22));near=Math.max(0,near-dt*.35);
 /* it comes in waves: a minute or so of fury, then a breath */mood=.5+.5*Math.sin(t*.105)+.22*Math.sin(t*.37+1.3);const I=heat*cl(.35+.75*mood,.25,1.15);
 /* the machine guns */
 for(const u of b.units){if(!u.alive||!u.firing||u.type!=='gunner'&&u.type!=='bunker'&&u.type!=='acar'&&u.type!=='htrack'&&u.type!=='tank')continue;let g=gun.get(u.id);if(!g)gun.set(u.id,g={w:R()*.8});g.w-=dt;if(g.w>0)continue;const e=b.by.get(u.tgt);if(!e||!e.alive||!FOOT[e.type]&&u.type==='tank'){g.w=.6;continue;}const n=u.type==='gunner'||u.type==='bunker'?7+(R()*8|0):4+(R()*5|0);burst(u,e,{n});g.w=n*.082+(u.type==='gunner'||u.type==='bunker'?.35+R()*.9:1.1+R()*1.6);}
 /* shells that were meant for somebody else */
 tS-=dt*(.30+I);if(tS<=0&&heat>.12){tS=3.2+R()*5.2;let bx=null;for(let i=0;i<14;i++){let x,z;if(P&&R()<.55){const a=R()*6.28,d=9+R()*17;x=P.x+Math.sin(a)*d;z=P.z+Math.cos(a)*d;}else{x=(R()-.5)*78;z=(R()-.5)*K.FZ*1.5;}if(Math.abs(x)>44||Math.abs(z)>K.FZ-6||b.L.water!==undefined&&K.curH(x,z)<b.L.water+.2)continue;let ok=1;for(const u of b.units)if(u.alive&&hy(u.x-x,u.z-z)<6.6){ok=0;break;}if(ok){bx=[x,z];break;}}
  if(bx){const d=hy(bx[0]-C.x,bx[1]-C.z);K.whistle(bx[0],bx[1]);const[x,z]=bx;later.push([.85,()=>{K.boom(x,z,3.1+R()*1.6);K.cue('boom',x,z);if(d<70)K.shake((.75-d/120)*(P?1:.45));if(P&&d<22&&R()<.5)K.say('fallen',x,z);}]);}}
 /* men */
 tC-=dt*(.4+I*1.4);if(tC<=0&&foot.length&&heat>.2){tC=1.1+R()*2.6;const u=foot[R()*foot.length|0],hurt=b.t-(u.hurtT||-9)<1.6;if(hy(u.x-C.x,u.z-C.z)<58)K.say(hurt?R()<.4?'fallen':'man':R()<.5?'man':'word',u.x,u.z);}
 /* the rest of the war, over the horizon */
 tF-=dt;if(tF<=0){tF=(R()<.3?.12+R()*.25:1.2+R()*3.4)/(.6+heat*.6);const q=b.L.pal==='dusk'||b.L.night||b.L.pal==='storm'?1:.45,a=(R()-.5)*2.4+Math.PI,d=430+R()*160,x=Math.sin(a)*d,z=Math.cos(a)*d,s=60+R()*90;K.flash(x,K.curH(x,z)+12+R()*18,z,s*q,.10+R()*.16,0xff9a50,K.clock);if(R()<.5){const vol=.16+.2*R();later.push([1.1+R()*.8,()=>K.play('far',vol,.6+R()*.4,x*.2,z*.2)]);}}
 for(let i=later.length-1;i>=0;i--){later[i][0]-=dt;if(later[i][0]<=0){const f=later[i][1];later.splice(i,1);f();}}
 for(let i=fires.length-1;i>=0;i--){const q=fires[i];flick(q,dt);if(q.d0&&q.d<=0)fires.splice(i,1);}
 embers();const want=(b.L.ember||0)+(fires.some(q=>hy(q.x-C.x,q.z-C.z)<26)?.5:0);emb.visible=want>0;if(want>0){const m=emb.material.uniforms;m.t.value=t;m.o.value.set(C.x,Math.max(K.curH(C.x,C.z),C.y-6),C.z);m.k.value=cl(want*(.55+.45*heat),0,1);m.h.value=K.camera.isPerspectiveCamera?innerHeight/Math.tan(K.camera.fov*Math.PI/360)*.5*(K.dpr||1):600;}}
const later=[];
/** they go in with the bayonet: a whole squad shouting */
function yell(x,z){for(let i=0;i<4;i++)later.push([.05+i*.16+R()*.12,()=>K.say('man',x+(R()-.5)*4,z+(R()-.5)*4)]);later.push([.1,()=>K.play('charge'+(R()*2|0),.20,1.05+R()*.1,x,z)]);}
return{tick,clear,open,burn,yell,get heat(){return heat;},get fires(){return fires;}};};})();
