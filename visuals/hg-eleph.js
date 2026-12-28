/* War elephants that live: a trunk that bends in three places, ears, tail, a head that nods and tosses, legs with knees and a true four-beat walk,
   three attacks, flinches, and a fall that shakes the ground. The bending happens on the graphics card; this file only decides the angles. Own work. */
(()=>{const HY=(a,b,c)=>c===undefined?Math.sqrt(a*a+b*b):Math.sqrt(a*a+b*b+c*c);const H=window.HGV;if(!H||!H.on)return;const T=window.THREE,cl=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),R=Math.random;
const ROT='void eR(inout vec3 p,inout vec3 n,vec3 c,vec3 k,float a){float s=sin(a),o=cos(a);p-=c;p=p*o+cross(k,p)*s+k*dot(k,p)*(1.-o)+c;n=n*o+cross(k,n)*s+k*dot(k,n)*(1.-o);}\n';
/* eA head: pitch, yaw, roll, breath. eB trunk: root, middle, tip, sway. eC ears left and right, tail, sway of the lower trunk */
const BODY=()=>'uniform vec4 eA,eB,eC;\n'+ROT+`void eBend(inout vec3 p,inout vec3 n){vec3 q=position;float lay=floor(aL+.5),sk=step(abs(lay-${H.kitL.leather}.),.5),X=vec3(1.,0.,0.).x;vec3 ax=vec3(1.,0.,0.),ay=vec3(0.,1.,0.),az=vec3(0.,0.,1.);
 float tk=sk*smoothstep(2.0,2.24,q.z)*step(abs(q.x),.42)*smoothstep(2.86,2.6,q.y);
 if(tk>.001){float t=2.74-q.y+max(0.,q.z-2.86)*1.3,w1=smoothstep(0.,.75,t)*tk,w2=smoothstep(.6,1.35,t)*tk,w3=smoothstep(1.2,2.1,t)*tk;
  eR(p,n,vec3(0.,1.15,2.75),ax,eB.z*w3);eR(p,n,vec3(0.,1.9,2.72),az,eC.w*w2);eR(p,n,vec3(0.,1.9,2.72),ax,eB.y*w2);eR(p,n,vec3(0.,2.66,2.5),az,eB.w*w1);eR(p,n,vec3(0.,2.66,2.5),ax,eB.x*w1);}
 float ew=sk*smoothstep(.62,.98,abs(q.x))*smoothstep(.95,1.2,q.z)*smoothstep(1.85,2.15,q.y);if(ew>.001)eR(p,n,vec3(sign(q.x)*.58,2.8,1.3),ay,(q.x>0.?-eC.x:eC.y)*ew*(1.+.35*abs(q.y-2.9)));
 float tw=smoothstep(-1.56,-1.70,q.z)*step(abs(q.x),.3)*smoothstep(2.8,1.5,q.y);if(tw>.001){eR(p,n,vec3(0.,2.85,-1.72),az,eC.z*tw);}
 float hw=smoothstep(1.02,1.78,q.z)*smoothstep(1.95,2.45,q.y+max(0.,q.z-1.45)*3.);if(hw>.001){vec3 c=vec3(0.,2.86,1.25);eR(p,n,c,az,eA.z*hw);eR(p,n,c,ax,eA.x*hw);eR(p,n,c,ay,eA.y*hw);}
 float b=1.+eA.w*smoothstep(1.6,2.3,q.y)*smoothstep(3.75,3.3,q.y)*smoothstep(1.5,.6,abs(q.z));p.x*=b;}
`;
const LEG=()=>'uniform vec4 eA;\n'+ROT+`void eBend(inout vec3 p,inout vec3 n){vec3 ax=vec3(1.,0.,0.);float w=smoothstep(-.62,-1.2,position.y),f=smoothstep(-1.55,-1.82,position.y);eR(p,n,vec3(0.,-1.72,.02),ax,eA.y*f);eR(p,n,vec3(0.,-.92,.05),ax,eA.x*w);}
`;
const mats=(leg,u)=>{const D=leg?LEG():BODY(),k=leg?'eleg':'ebody',m=H.hook(new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}),s=>{H.kitF(s);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('void main() {',D+'void main() {').replace('#include <beginnormal_vertex>','vec3 objectNormal=normal,eP=position;eBend(eP,objectNormal);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=eP;');},k),
  d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute float aL;\n'+s.vertexShader.replace('void main() {',D+'void main() {').replace('#include <begin_vertex>','vec3 transformed=position,eN=vec3(0.,1.,0.);eBend(transformed,eN);');};d.customProgramCacheKey=()=>k+'d';return[m,d];};
const HIP=[[-.55,2,1],[.55,2,1],[-.55,2,-.95],[.55,2,-.95]],PH=[.25,.75,0,.5];
/* one speck of hide and one of leg, for the loading screen to compile: the first elephant used to stop the battle while its shaders were made */
H.eleWarm=()=>{const g=new T.PlaneGeometry(1,1),n=4;g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(1),3));g.setAttribute('aL',new T.BufferAttribute(new Float32Array(n),1));const u={eA:{value:new T.Vector4()},eB:{value:new T.Vector4()},eC:{value:new T.Vector4()}};return[0,1].map(l=>{const[m,d]=mats(l,u),o=new T.Mesh(g,m);o.customDepthMaterial=d;o.castShadow=o.receiveShadow=true;o.scale.setScalar(.001);return o;});};
/** give a freshly built elephant its joints */
H.eleRig=(v,body,legs)=>{const E=v.ele={A:new T.Vector4(),B:new T.Vector4(),C:new T.Vector4(),L:legs.map(()=>new T.Vector4()),ph:R(),sp:0,id:R()*50,wait:R()*.5,ears:0,up:0,hd:0,yw:0,pit:0,rol:0,mir:R()<.5?-1:1,men:[],idl:2+R()*5};
 const [m,d]=mats(0,{eA:{value:E.A},eB:{value:E.B},eC:{value:E.C}});body.material=m;body.customDepthMaterial=d;body.receiveShadow=true;E.dis=[m,d];legs.forEach((l,i)=>{const[a,b]=mats(1,{eA:{value:E.L[i]}});l.material=a;l.customDepthMaterial=b;l.receiveShadow=true;E.dis.push(a,b);});};
const pose=(E,v,o)=>{/* o: hips h[4], knees k[4], body pitch, roll, lift */const b=v.body,cp=Math.cos(o.pit),s=Math.sin(o.pit),pz=o.pz,py=2;/* the body tips about the hips that stay on the ground */
 b.rotation.set(o.pit,0,o.rol);b.position.set(0,py-(py*cp-(-pz)*s)+o.y,pz-(py*s+(-pz)*cp)+(o.z||0));
 for(let i=0;i<4;i++){const l=v.legs[i],h=HIP[i],y=h[1]-py,z=h[2]-pz;l.position.set(h[0],py+y*cp-z*s+o.y+h[0]*o.rol,pz+y*s+z*cp+(o.z||0));l.rotation.x=o.h[i];l.scale.y=o.st[i];E.L[i].set(o.k[i],o.f[i],0,0);}};
const ATK={gore:{T:1.25,hit:.56},lash:{T:1.15,hit:.52},stomp:{T:1.9,hit:1.06}},O={h:[0,0,0,0],k:[0,0,0,0],f:[0,0,0,0],st:[1,1,1,1],pit:0,rol:0,y:0,z:0,pz:0};
const key=(t,...K)=>{/* eased keyframes: t0,v0,t1,v1 ... */for(let i=0;i<K.length-2;i+=2)if(t<K[i+2])return K[i+1]+(K[i+3]-K[i+1])*sm((t-K[i])/(K[i+2]-K[i]));return K[K.length-1];};
/** what the elephant does this frame. A: height, clock and the game's hooks */
H.eleStep=(u,v,dt,A)=>{const E=v.ele,g=v.g,US=g.scale.x,px=g.position.x,pz=g.position.z,time=(E.tm=(E.tm||E.id)+dt),fx=Math.sin(v.rot),fz=Math.cos(v.rot);if(dt<=0){crew(u,v,0,A,0,0,null);return;}
 if(E.px===undefined||HY(px-E.px,pz-E.pz)>5){E.px=px;E.pz=pz;E.pr=v.rot;}
 const fw=u.ride?0:((px-E.px)*fx+(pz-E.pz)*fz)/dt,tr=wrap(v.rot-E.pr)/dt;E.px=px;E.pz=pz;E.pr=v.rot;E.sp+=(fw-E.sp)*Math.min(1,dt*6);E.tr=(E.tr||0)+(tr-(E.tr||0))*Math.min(1,dt*6);
 const sp=Math.abs(E.sp),turn=Math.min(1,Math.abs(E.tr)*1.4),go=cl(sp/1.2,0,1),fast=cl((sp-2.6)/2.2,0,1),am=Math.max(go*(.30+.15*fast),turn*.13),D=.66-.12*fast,stride=2*2*Math.sin(Math.max(.12,am))*US/D;E.ph=(E.ph+dt*Math.max(sp/stride,turn*.55)*(E.sp<-.2?-1:1))%1;if(E.ph<0)E.ph+=1;E.am=(E.am||0)+(am-(E.am||0))*Math.min(1,dt*7);
 const a=E.am;let y=0,n=0;for(let i=0;i<4;i++){const f=(E.ph+PH[i])%1;let h,k=0,ft=0,st=1;if(f<D){h=-a+2*a*f/D;st=1/Math.cos(h);n++;}else{const s=(f-D)/(1-D),e=sm(s);h=a-2*a*e-Math.sin(s*3.14)*a*.45;k=Math.sin(Math.min(1,s*1.12)*3.14)*a*(i<2?2.5:1.9);ft=Math.sin(s*3.14)*a*.9;
   if(E.sf===undefined)E.sf=[0,0,0,0];}
  if(E.dn===undefined)E.dn=[1,1,1,1];const dn=f<D?1:0;if(dn&&!E.dn[i]&&a>.12&&H.onEle){const p=HIP[i];H.onEle('step',px+(fz*p[0]+fx*p[2])*US,pz+(-fx*p[0]+fz*p[2])*US,a);}E.dn[i]=dn;O.h[i]=h;O.k[i]=k;O.f[i]=ft;O.st[i]=st;}
 const w=E.ph*6.283,mv=cl(a/.3,0,1);let pit=Math.sin(w*2+.6)*.018*mv*(1+fast),rol=Math.sin(w+.4)*.030*mv+Math.sin(time*.55)*.012*(1-mv);y=(Math.cos(w*2)*.028-.02)*mv*(1+fast);let bz=0,bp=0;
 /* temper: hurt, fighting, charging, at rest */
 const fight=u.firing&&sp<1.6,e=fight&&u.tgt?A.by.get(u.tgt):null;if(E.hp===undefined)E.hp=u.hp;if(E.hp-u.hp>u.max*.035){E.hp=u.hp;if(!E.at&&!(E.fl>0)&&R()<.6){E.fl=.9;E.mir=-E.mir;}}else if(u.hp>E.hp)E.hp=u.hp;
 let hp=.03*Math.sin(w*2+1.4)*mv*(1+fast)+.03*Math.sin(time*.8),hy=.05*Math.sin(time*.43)*(1-mv)+.03*Math.sin(w)*mv,hr=0,t1=-.06+.10*Math.sin(w*2)*mv,t2=.05*Math.sin(time*.9),t3=.10*Math.sin(time*.7+1),tw=.10*Math.sin(time*.95)*(1-.5*mv)+.13*Math.sin(w)*mv,tl=.14*Math.sin(time*.95-.8)+.12*Math.sin(w-.7)*mv,ears=.10+.10*Math.sin(time*.6);
 const flap=Math.max(0,Math.sin(time*.31+E.id));ears+=flap*flap*.42*(.5+.5*Math.sin(time*5.2));
 if(e){const yaw=wrap(Math.atan2(e.x-px,e.z-pz)-v.rot);hy+=cl(yaw,-.45,.45)*.7;}
 if(fast>0){hp-=.16*fast;t1-=.55*fast;t2-=.9*fast;t3-=.8*fast;ears=ears*(1-fast)+(.55+.1*Math.sin(w*2))*fast;}
 /* attacks */
 if(!E.at&&fight&&(E.wait-=dt)<=0){const near=e?HY(e.x-px,e.z-pz):9;let k=R();k=k<.42?'gore':k<.72?'lash':'stomp';if(k===E.last)k=k==='gore'?'lash':'gore';if(near>7)k='lash';E.last=k;E.at=k;E.t=0;E.done=0;E.mir=R()<.5?-1:1;}
 if(E.at){const q=ATK[E.at],M=E.mir;E.t+=dt;const t=E.t;
  if(E.at==='gore'){const d=key(t,0,0,.34,.52,.56,-.56,.8,-.35,1.25,0);hp+=d;hy+=M*key(t,0,0,.34,-.16,.6,.34,1.25,0);hr+=M*key(t,0,0,.34,.10,.6,-.24,1.25,0);t1+=key(t,0,0,.3,-.75,.6,-1.2,1.25,0);t2+=key(t,0,0,.3,-1.1,.7,-.9,1.25,0);t3+=key(t,0,0,.3,-1.2,1.25,0);bz=key(t,0,0,.3,-.18,.52,.62,.8,.35,1.25,0);pit+=key(t,0,0,.34,.08,.6,-.10,1.25,0);ears+=key(t,0,0,.3,.4,.9,.4,1.25,0);}
  else if(E.at==='lash'){tw+=M*key(t,0,0,.30,-1.15,.62,1.25,1.15,0);tl+=M*key(t,0,0,.36,-.55,.70,.75,1.15,0);t1+=key(t,0,0,.30,-.62,.62,-.5,1.15,0);t2+=key(t,0,0,.30,-.15,1.15,0);hy+=M*key(t,0,0,.30,-.40,.62,.46,1.15,0);hr+=M*key(t,0,0,.30,.12,.62,-.14,1.15,0);bz=key(t,0,0,.5,.22,1.15,0);}
  else{const r=key(t,0,0,.52,-.34,.84,-.37,1.06,.05,1.3,0,1.9,0);bp=-.95;pit+=r;const up=cl(-r/.34,0,1);O.h[0]=-.95*up*(M>0?1:.8);O.h[1]=-.95*up*(M>0?.8:1);O.k[0]=1.5*up*(M>0?1:.75);O.k[1]=1.5*up*(M>0?.75:1);O.f[0]=O.f[1]=.4*up;O.st[0]=O.st[1]=1;for(const i of[2,3])O.h[i]=.05*up;hp+=key(t,0,0,.5,-.18,1.06,.36,1.4,.1,1.9,0);t1+=key(t,0,0,.45,-1.5,.84,-1.5,1.15,-.1,1.9,0);t2+=key(t,0,0,.45,-1.0,.84,-1.1,1.15,.1,1.9,0);t3+=key(t,0,0,.45,-.8,.84,-.9,1.15,0,1.9,0);ears+=key(t,0,0,.4,.5,1.0,.5,1.9,0);if(H.onEle&&!E.hn&&t>.3){E.hn=1;H.onEle('roar',px,pz,.6);}}
  if(!E.done&&t>=q.hit){E.done=1;const F=2.9*US,s=u.side;if(E.at==='stomp')for(const d of[-.55,.55])H.riders.push([px+fx*1.7*US+fz*d*US*1.6,pz+fz*1.7*US-fx*d*US*1.6,fx*5,fz*5,s,1.7]);else if(E.at==='lash')for(const d of[-1.1,0,1.1])H.riders.push([px+fx*F+fz*d,pz+fz*F-fx*d,fz*7*M,-fx*7*M,s,1.25]);else H.riders.push([px+fx*F,pz+fz*F,fx*9,fz*9,s,1.5]);if(H.onEle)H.onEle(E.at,px+fx*(E.at==='stomp'?1.5:2.9)*US,pz+fz*(E.at==='stomp'?1.5:2.9)*US,1);}
  if(t>=q.T){E.at=0;E.hn=0;E.wait=.25+R()*.9;}}
 else if(E.fl>0){E.fl-=dt;const s=Math.sin((.9-E.fl)/.9*3.14),M=E.mir;hp-=.30*s;hy+=M*.35*s;hr+=M*.16*s*Math.sin(E.fl*14);t1-=1.1*s;t2-=1.0*s;t3-=.7*s;ears+=.5*s;bz=-.22*s;pit-=.05*s;}
 else if(!fight&&sp<.3){/* waiting: feels the ground, puts something in its mouth, looks about, scents the wind */
  if(E.do){E.t+=dt;const q=E.t/E.dl,s=sm(Math.min(1,q*4))*sm(Math.min(1,(1-q)*4));if(E.do===1){t1+=.32*s;t2+=.25*s*Math.sin(E.t*1.9);t3-=.5*s;tw+=.3*s*Math.sin(E.t*1.3);hp+=.14*s;}else if(E.do===2){const c=sm(Math.min(1,q*2.2))*sm(Math.min(1,(1-q)*3));t1+=.10*c;t2-=-.95*c;t3-=-1.25*c;hp-=.05*c;}else if(E.do===3){hy+=E.mir*.42*s;tw+=E.mir*.2*s;ears+=.2*s;}else{t1-=.95*s;t2-=.75*s;t3+=.75*s;tw+=.18*s*Math.sin(E.t*2);hp-=.12*s;ears+=.3*s;}if(q>=1){E.do=0;E.idl=1.5+R()*5;}}
  else if((E.idl-=dt)<=0){E.do=1+(R()*(A.alert?4:3)|0);E.t=0;E.dl=E.do===3?2.6+R():3+R()*1.6;E.mir=-E.mir;}
  /* shifts its weight and lifts a foot */const q=(time*.11+E.id)%1;if(q<.16){const s=Math.sin(q/.16*3.14),i=((time*.11+E.id)|0)%4;O.k[i]=.62*s;O.h[i]=(i<2?-.22:-.05)*s;O.f[i]=.3*s;}}else{E.do=0;}
 /* everything eases, nothing snaps */
 const k=1-Math.exp(-dt*(E.at?26:9)),L=(c,q)=>{c='_'+c;E[c]=(E[c]||0)+(q-(E[c]||0))*k;return E[c];};O.pit=L('pit',pit);O.rol=L('rol',rol);O.y=y;O.z=L('bz',bz);O.pz=bp;pose(E,v,O);
 E.A.set(L('hp',cl(hp,-.75,.6)),L('hy',cl(hy,-.75,.75)),L('hr',hr),.011*Math.sin(time*(1.5+fast*2.5)));E.B.set(L('t1',cl(t1,-1.75,.5)),L('t2',cl(t2,-1.5,1.2)),L('t3',cl(t3,-1.4,1.4)),L('tw',cl(tw,-1.3,1.3)));E.C.set(L('el',ears),L('er',ears*.94+.03*Math.sin(time*1.3)),.16*Math.sin(time*1.25)+.10*Math.sin(w)*mv+.12*Math.sin(time*3.1)*flap,L('tl',cl(tl,-.9,.9)));
 /* anyone in front of a moving elephant is bowled over */
 if(sp>2.2&&u.moving)H.riders.push([px+fx*2.2*US,pz+fz*2.2*US,fx*Math.max(4,sp*1.6),fz*Math.max(4,sp*1.6),u.side,1.75]);
 H.shade(px,A.gy(px,pz),pz,2.0*US);for(let i=0;i<4;i++){const l=v.legs[i],r=Math.sin(l.rotation.x)*-2,x=px+(fz*HIP[i][0]+fx*(HIP[i][2]+r))*US,z=pz+(-fx*HIP[i][0]+fz*(HIP[i][2]+r))*US;H.shade(x,A.gy(x,z),z,.62*US);}
 if(H.eleMark)H.eleMark(u,px,pz,fx,fz,US);crew(u,v,dt,A,fight,sp,e);};
/* the men aboard: a driver on the neck and two archers in the tower, all alive */
const V=new T.Vector3(),SEAT=[[0,2.62,1.22,0],[-.3,3.74,.12,0],[.3,3.74,-.55,.4]];
let crew=(u,v,dt,A,fight,sp,e)=>{const E=v.ele;if(!H.figure||!v.crewK)return;v.g.updateMatrixWorld(true);for(let i=0;i<3;i++){const s=SEAT[i],m=E.men[i]||(E.men[i]={lag:R(),w:R()*3});V.set(s[0],s[1],s[2]);if(!i){/* he rides the neck, so he nods with it */V.y+=-E.A.x*.10;V.z+=E.A.x*.05;}V.applyMatrix4(v.body.matrixWorld);let clip='mount',once=false,yaw=v.rot+s[3],rate=1;
  if(i){const t=e||(u.near&&A.by.get(u.near));clip='bidle';if(t&&t.alive&&A.alert){const d=HY(t.x-V.x,t.z-V.z);yaw=Math.atan2(t.x-V.x,t.z-V.z);m.w-=dt;if(m.w<2.05&&m.w>0){clip='bdraw';once=true;}else if(m.w<=0){clip='bloose';once=true;if(!m.sh){m.sh=1;if(H.onEle&&d<34)H.onEle('arrow',V.x+Math.sin(yaw)*.5,V.z+Math.cos(yaw)*.5,V.y+1.45,t);}if(m.w<-.7){m.w=2.6+R()*2.2;m.sh=0;}}}else m.w=2.6+m.lag;}
  m.yaw=m.yaw===undefined?yaw:m.yaw+cl(wrap(yaw-m.yaw),-3*dt,3*dt);H.figure(m,v.crewK[i?1:0],clip,once,dt*rate,V.x,V.y,V.z,i?m.yaw:v.rot+E.A.y*.4,v.crewK[2],i?0:v.g.rotation.x+v.body.rotation.x);m.x=V.x;m.y=V.y;m.z=V.z;}};
/* ---------- the fall: front knees go, then it rolls on its side, and the tower with it ---------- */
const dead=[];H.eleFall=(u,v,par)=>{const E=v.ele;dead.push({v,E,par,t:0,x:v.g.position.x,z:v.g.position.z,sd:R()<.5?-1:1,p0:E._pit||0,ry:v.rot,side:u.side,id:u.id});if(H.onEle)H.onEle('roar',v.g.position.x,v.g.position.z,1);if(dead.length>8)drop(dead.shift());};
const drop=d=>{d.par.remove(d.v.g);d.E.dis.forEach(m=>m.dispose());};H.eleClear=()=>{while(dead.length)drop(dead.pop());};
H.eleDead=(dt,A)=>{for(let i=dead.length-1;i>=0;i--){const d=dead[i],{v,E}=d,g=v.g,US=g.scale.x;if(d.t>3.4){d.t+=dt;if(d.t>150){g.position.y-=dt*.12;if(d.t>172){drop(d);dead.splice(i,1);}}continue;}d.t+=dt;const t=d.t,kn=sm(t/.75),hi=sm((t-.55)/.8),ro=Math.pow(cl((t-.85)/.85,0,1),2)*(3-2*cl((t-.85)/.85,0,1)),q=1-ro*.55,s=d.sd,bnc=t>1.7&&t<2.3?Math.sin((t-1.7)/.6*3.14)*.03*Math.exp(-(t-1.7)*3):0;
  for(let j=0;j<4;j++){const f=j<2?kn:hi;/* lying on its side the legs go slack: bent at the knee, each a little differently */const up=(s>0)===(j%2===0);O.h[j]=(j<2?-.72:-.35)*f*q+(j<2?(up?-.30:-.12):(up?.04:.20))*ro;O.k[j]=(j<2?1.75:1.15)*f*q+(j<2?(up?.62:.34):(up?.55:.28))*ro;O.f[j]=.35*f*q+(j<2?.4:.3)*ro;O.st[j]=1;}O.pit=(.24*kn-.20*hi)*(1-ro)+d.p0*(1-kn);O.rol=0;O.y=-(.72*kn*.5+.72*hi*.5)*(1-ro);O.z=.35*kn;O.pz=-.95;pose(E,v,O);
  /* roll the whole beast about its own middle, so its flank ends on the ground */
  const a=s*1.52*ro+bnc*s*-1,cy=2.45+(1.0-2.45)*ro,sn=Math.sin(a),co=Math.cos(a),gy=A.gy(d.x,d.z);g.rotation.set(0,d.ry,0);const lx=2.45*sn,ly=cy-2.45*co;g.rotation.order='YXZ';g.rotation.z=a;g.position.set(d.x+Math.cos(d.ry)*lx*US*.35,gy+ly*US,d.z-Math.sin(d.ry)*lx*US*.35);
  const w=sm(t/1.6),lim=1-sm((t-2.2)/1.2);E.A.set(-.34*sm(t/.4)*(1-kn*.6)+.22*w,.3*s*(1-w),-.12*s*w,0);E.B.set(-1.1*sm(t/.35)*(1-w)-.30*w,-.9*sm(t/.35)*(1-w)-.15*w,-.5*w,s*.34*w+.08*Math.sin(t*5)*lim*w);E.C.set(.5*(1-w)+.02,.5*(1-w)+.02,.3*s*w,s*.25*w);
  if(!d.hit&&t>1.62){d.hit=1;const fx=Math.sin(d.ry),fz=Math.cos(d.ry);if(H.onEle)H.onEle('fall',d.x-fz*s*1.4*US,d.z+fx*s*1.4*US,1);H.riders.push([d.x-fz*s*2*US,d.z+fx*s*2*US,-fz*s*5,fx*s*5,d.side,2.4],[d.x-fz*s*2*US,d.z+fx*s*2*US,-fz*s*5,fx*s*5,d.side==='P'?'E':'P',2.4]);}
  if(!d.off&&t>.95&&H.throwMan&&v.crewK){d.off=1;for(let j=0;j<3;j++){const m=E.men[j];if(m&&m.x!==undefined)H.throwMan(m,v.crewK[j?1:0],v.crewK[2],d,-Math.cos(d.ry)*s,Math.sin(d.ry)*s,d.y0||0);}}}};
})();
