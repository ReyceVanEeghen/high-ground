/* High Ground visual engine, part 2: GPU-skinned soldiers, riders and horses.
   Every man is his own agent: he steers to his place in the formation with limited acceleration, his stride matches the ground he covers,
   and clips cross-fade. The simulation still decides where each squad is and what it does. */
(()=>{const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
const SC0=1.14,HS0=1.16;let SC=SC0,HS=HS0,far=0;const TAU=Math.PI*2,hex=h=>new T.Color(h);
/* uniform colours per side and role */
const TINT={P:{d:0x7f8a58,crew:0x7a8553,sniper:0x848855,flame:0x757b62},E:{d:0xd2b27c,crew:0xc8a976,sniper:0xb0a06c,flame:0xa89c80}},COAT=[0x7a4c2a,0x4e3220,0x9a7a56,0x33261e,0x8a5a34];
const A4=n=>new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
const SK=(q,nb)=>`attribute vec4 iA,iB,iC,iD,sI,sW;uniform highp sampler2D bT;
mat4 hgB(int b,int f){vec4 a=texelFetch(bT,ivec2(b*3,f),0),c=texelFetch(bT,ivec2(b*3+1,f),0),d=texelFetch(bT,ivec2(b*3+2,f),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
mat4 hgF(int b){mat4 m=hgB(b,int(iB.x));${q<2?'m=m*(1.-iB.z)+hgB(b,int(iB.y))*iB.z;if(iD.w>.01){mat4 k=hgB(b,int(iD.x));k=k*(1.-iD.z)+hgB(b,int(iD.y))*iD.z;m=m*(1.-iD.w)+k*iD.w;}':''}return m;}
mat4 hgSkin(){${q===2?'return hgF(int(sI.x));':q===1?'float t=sW.x+sW.y;return hgF(int(sI.x))*(sW.x/t)+hgF(int(sI.y))*(sW.y/t);':'float t=sW.x+sW.y+sW.z;mat4 m=hgF(int(sI.x))*(sW.x/t);if(sW.y>.01)m+=hgF(int(sI.y))*(sW.y/t);if(sW.z>.01)m+=hgF(int(sI.z))*(sW.z/t);return m;'}}
vec3 hgPl(vec3 p){float c=cos(iC.w),s=sin(iC.w);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(iA.w);s=sin(iA.w);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
`;
let glow=1;
/* soft contact shade under every man and horse: grounds them up close, and cuts them out from the grass at command height */
const SHN=2600;let shM=null,shN=0;const shA=new Float32Array(SHN*4);function shade(x,y,z,r){if(shN>=SHN)return;const o=shN++*4;shA[o]=x;shA[o+1]=y;shA[o+2]=z;shA[o+3]=r;}
function shadeDraw(){if(!shM){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));g.setIndex([0,2,1,0,3,2]);g.setAttribute('iS',new T.InstancedBufferAttribute(shA,4).setUsage(T.DynamicDrawUsage));
  const m=H.hook(new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),s=>{s.uniforms.sA=shU;s.vertexShader='attribute vec4 iS;varying vec2 q;'+H.HGL+'\n'+s.vertexShader.replace('#include <begin_vertex>','q=position.xz;vec3 transformed=vec3(iS.x+position.x*iS.w,0.,iS.z+position.z*iS.w);transformed.y=max(hgHt(transformed.xz),iS.y-.5)+.05;');s.fragmentShader='varying vec2 q;uniform float sA;\n'+s.fragmentShader.replace('#include <fog_fragment>','{float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(0.02,0.022,0.015,(1.-r)*(1.-r)*sA);}');});
  shM=new T.Mesh(g,m);shM.frustumCulled=false;shM.renderOrder=2;shM.userData.lay=1;H.x.scene.add(shM);}const g=shM.geometry,a=g.attributes.iS;g.instanceCount=shN;a.updateRange.count=shN*4;a.needsUpdate=true;shM.visible=shN>0;}
const shU={value:.5};
class Pool{constructor(lods,boneT,max){this.l=lods.map((g0,q)=>{const g=new T.InstancedBufferGeometry();for(const k in g0.attributes)g.setAttribute(k==='color'?'aC':k,g0.attributes[k]);g.setIndex(g0.index);const a=['iA','iB','iC','iD'].map(k=>{const b=A4(max);g.setAttribute(k,b);return b;});g.instanceCount=0;const u={bT:{value:boneT}};
  const m=H.hook(new T.MeshStandardMaterial({roughness:1,metalness:0}),s=>{H.kitF(s);Object.assign(s.uniforms,u);s.vertexShader=SK(q)+'attribute vec4 aC;varying vec4 vT;varying vec3 vTi;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','mat4 sm=hgSkin();vec3 objectNormal=hgPl(mat3(sm)*normal);').replace('#include <begin_vertex>','vec3 transformed=hgPl((sm*vec4(position,1.)).xyz*iB.w)+iA.xyz;vT=vec4(aC.rgb*aC.rgb*2.,aC.a);vTi=iC.rgb;vL=aL;vK=uv;');
   s.fragmentShader='varying vec4 vT;varying vec3 vTi;\n'+s.fragmentShader.replace('float lay=floor(vL+.5);','float lay=floor(vL+.5);diffuseColor.rgb=vT.rgb*mix(vec3(1.),vTi,vT.a);').replace('#include <metalnessmap_fragment>','float metalnessFactor=0.;if(abs(lay-'+H.kitL.paint+'.)<.5||abs(lay-'+H.kitL.plate+'.)<.5){float hi=max(vT.r,max(vT.g,vT.b)),lo=min(vT.r,min(vT.g,vT.b)),st=(1.-smoothstep(.16,.34,(hi-lo)/max(hi,.001)))*(1.-vT.a*.999);float br=smoothstep(1.25,1.5,vT.r/max(vT.g,.001))*(1.-smoothstep(1.9,2.3,vT.r/max(vT.g,.001)))*smoothstep(3.,5.,vT.r/max(vT.b,.001))*smoothstep(.10,.2,vT.r)*(1.-vT.a);metalnessFactor=max(st,br)*.88;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.80,metalnessFactor);roughnessFactor=mix(roughnessFactor,.30+.22*kn.b,metalnessFactor);}').replace('#include <aomap_fragment>','{vec3 v=normalize(vViewPosition);float f=pow(1.-clamp(dot(v,normal),0.,1.),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*hgFogC*f*.5;}');},'unit'+q);
  const d=H.hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),s=>{Object.assign(s.uniforms,u);s.vertexShader=SK(q)+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=hgPl((hgSkin()*vec4(position,1.)).xyz*iB.w)+iA.xyz;');},'unitd'+q);
  const me=new T.Mesh(g,m);me.customDepthMaterial=d;me.frustumCulled=false;me.castShadow=me.receiveShadow=true;me.userData.lay=1;H.x.scene.add(me);return{g,a,me,n:0,max};});}
 reset(){for(const l of this.l)l.n=0;if((this.w=(this.w||0)+1)<4)for(let q=0;q<3;q++)this.put(q,cam.x,-400,cam.z,0,ZP,1,WH);}
 put(q,x,y,z,yaw,p,s,tint,pitch){const l=this.l[q];if(l.n>=l.max)return;const o=l.n++*4,[a,b,c,d]=l.a,A=a.array,B=b.array,C=c.array,D=d.array;A[o]=x;A[o+1]=y;A[o+2]=z;A[o+3]=yaw;B[o]=p[0];B[o+1]=p[1];B[o+2]=p[2];B[o+3]=s;C[o]=tint.r*glow;C[o+1]=tint.g*glow;C[o+2]=tint.b*glow;C[o+3]=pitch||0;D[o]=p[3];D[o+1]=p[4];D[o+2]=p[5];D[o+3]=p[6];}
 flush(){for(const l of this.l){l.g.instanceCount=l.n;l.me.visible=l.n>0;if(l.n)for(const a of l.a){a.updateRange.offset=0;a.updateRange.count=l.n*4;a.needsUpdate=true;}}}}
let clips,hclips,saddle,sadY,U=null;const pools={},mesh={};let horseP=null;
/* the other eras arrive as a second pack, fetched once the first is running */
/** one piece of the sculpted elephant, dyed in the given colour, ready for the model baker */
H.elePart=(k,col)=>{const g0=H.ele[k],g=new T.BufferGeometry();for(const a of['position','normal','uv','aL'])g.setAttribute(a,g0.attributes[a]);const c=g0.attributes.color,n=c.count,K=new Float32Array(n*3),t=new T.Color(col);for(let i=0;i<n;i++){K[i*3]=c.getX(i)/255*t.r;K[i*3+1]=c.getY(i)/255*t.g;K[i*3+2]=c.getZ(i)/255*t.b;}g.setAttribute('color',new T.BufferAttribute(K,3));g.userData.raw=1;return new T.Mesh(g);};
let EU=null,eT=null,eclips=null;const eInit=d=>{EU=d;eclips=d.anim.clips;eT=boneTex(d.anim);for(const k in d.mesh)mesh['e_'+k]=d.mesh[k].map(H.geo);mesh.bard=d.bard.map(H.geo);if(d.ele){H.ele={};for(const k in d.ele)H.ele[k]=H.geo(d.ele[k]).toNonIndexed();}H.eras=true;const w=H.eraWait;H.eraWait=null;if(w)w.forEach(f=>f());};
H.needEras=cb=>{if(H.eras)return cb&&cb();if(cb)(H.eraWait=H.eraWait||[]).push(cb);if(H._ere)return;H._ere=1;const s=document.createElement('script');s.src=H.base+'art-eras.js';s.async=true;s.onerror=()=>{H._ere=0;const w=H.eraWait;H.eraWait=null;if(w)w.forEach(f=>f());};document.head.appendChild(s);};
const load0=H.load;H.load=(k,d)=>{if(k==='eras'){const go=()=>H.ready?eInit(d):setTimeout(go,60);go();}else load0(k,d);};
const ZP=[0,0,0,0,0,0,0],WH=new T.Color(1,1,1);
/** build every troop type of this campaign while the level loads */
H.warm=era=>{const ks=era==='ww'?Object.keys(mesh).filter(k=>!k.startsWith('e_')&&k!=='horse'&&k!=='bard'):{rome:['leg_P','leg_E','archer_P','archer_E','velite_P','velite_E','eques_P','eques_E','rcrew_P','rcrew_E'],med:['maa','longbow','xbow','knight','mcrew'],nap:['line_P','line_E','gren_P','gren_E','skirm_P','skirm_E','hussar','ncrew']}[era];if(!ks||era!=='ww'&&!H.eras)return;for(const k of ks)pool(era==='ww'?k:'e_'+k).w=0;horseP=horseP||new Pool(mesh.horse,hT,260);horseP.w=0;if(era==='med')pool('bard').w=0;};
const boneTex=a=>{const d=new Uint16Array(H.un(a.d)),t=new T.DataTexture(d,a.bones*3,a.frames,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;};
let bT,hT;H.initUnits=()=>{U=H.art.units;clips=U.anim.clips;hclips=U.hanim.clips;saddle=U.hanim.saddle;sadY=U.hanim.sy;bT=boneTex(U.anim);hT=boneTex(U.hanim);for(const k in U.mesh)mesh[k]=U.mesh[k].map(H.geo);mesh.horse=U.horse.map(H.geo);};
const pool=k=>pools[k]||(pools[k]=new Pool(mesh[k],k.startsWith('e_')?eT:k==='bard'?hT:bT,k==='bard'?260:H.coarse?500:900));
const f16=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return e?s*Math.pow(2,e-15)*(1+f/1024):s*Math.pow(2,-14)*f/1024;};
/** one man frozen in a pose, as plain geometry that the model baker can merge into a gun crew */
const eHue=h=>{const c=hex(h),l=c.r*.3+c.g*.59+c.b*.11,k=.34;c.r=(c.r+(l-c.r)*k)*1.16;c.g=(c.g+(l-c.g)*k)*1.16;c.b=(c.b+(l-c.b)*k)*1.16;return c;};
const posed={};H.poseGeo=(side,clip,fr,kind,hue)=>{const key=side+clip+fr+kind+hue;if(posed[key])return posed[key];if(kind&&clip==='kaim')clip='idle2';const an=kind?EU.anim:U.anim,cs=an.clips,g0=mesh[kind||'crew'+side][1],raw=new Uint16Array(H.un(an.d)),nb=an.bones,f=cs[clip][0]+fr,M=[];for(let b=0;b<nb;b++){const m=[];for(let i=0;i<12;i++)m.push(f16(raw[(f*nb*3+b*3)*4+i]));M.push(m);}
 const a=g0.attributes,ix=g0.index.array,n=ix.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),L=new Float32Array(n),Uv=new Float32Array(n*2),t=hue!==undefined?eHue(hue):hex(TINT[side].crew);for(let q=0;q<n;q++){const i=ix[q],x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i),u=a.normal.array[i*3]/127,v=a.normal.array[i*3+1]/127,w=a.normal.array[i*3+2]/127;for(let k=0;k<3;k++){const W=a.sW.array[i*4+k]/255;if(!W)continue;const m=M[a.sI.array[i*4+k]];for(let r=0;r<3;r++){P[q*3+r]+=W*(m[r*4]*x+m[r*4+1]*y+m[r*4+2]*z+m[r*4+3]);N[q*3+r]+=W*(m[r*4]*u+m[r*4+1]*v+m[r*4+2]*w);}}
  for(let r=0;r<3;r++){P[q*3+r]*=SC0/1.12;const c=a.color.array[i*4+r]/255,ms=a.color.array[i*4+3]/255;C[q*3+r]=c*c*2*(1-ms+ms*[t.r,t.g,t.b][r]);}L[q]=a.aL.array[i];Uv[q*2]=a.uv.array[i*2];Uv[q*2+1]=a.uv.array[i*2+1];}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('uv',new T.BufferAttribute(Uv,2));g.setAttribute('aL',new T.BufferAttribute(L,1));g.userData.raw=1;return posed[key]=g;};

/* ---------- clip player with cross-fade ---------- */
const P7=[0,0,0,0,0,0,0];
class Anim{constructor(set){this.set=set;this.c='idle';this.t=Math.random()*9;this.p=null;this.pt=0;this.b=0;this.bd=.2;this.once=false;}
 play(c,fade,at,once){if(this.c===c)return;this.p=this.c;this.pt=this.t;this.b=1;this.bd=fade||.2;this.c=c;this.t=at===undefined?0:at;this.once=!!once;}
 tick(dt,rate){this.t+=dt*(rate===undefined?1:rate);if(this.b>0)this.b=Math.max(0,this.b-dt/this.bd);}
 done(){const c=this.set[this.c];return this.t*c[2]>=c[1]-1;}
 fr(c,t,once,o){const k=this.set[c],x=t*k[2];let a,b,f;if(once){const y=Math.min(x,k[1]-1);a=Math.floor(y);b=Math.min(a+1,k[1]-1);f=y-a;}else{const y=((x%k[1])+k[1])%k[1];a=Math.floor(y);b=(a+1)%k[1];f=y-a;}P7[o]=k[0]+a;P7[o+1]=k[0]+b;P7[o+2]=f;}
 pose(){this.fr(this.c,this.t,this.once,0);if(this.b>0&&this.p){this.fr(this.p,this.pt,this.pOnce,3);const s=this.b;P7[6]=s*s*(3-2*s);}else{P7[3]=P7[0];P7[4]=P7[1];P7[5]=0;P7[6]=0;}return P7;}}
const WS=1.69*SC0,RS=2.30*SC0,cam=new T.Vector3();
const lod=(x,y,z)=>{const d=Math.hypot(x-cam.x,y-cam.y,z-cam.z);return d<(H.coarse?20:36)?0:d<(H.coarse?55:88)?1:2;};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(v,a,b)=>v<a?a:v>b?b:v;
/* ---------- men ---------- */
const corpses=[];H.clearUnits=()=>{corpses.length=0;};
function man(i,horse){return{x:NaN,z:0,vx:0,vz:0,yaw:0,sp:0,an:new Anim(horse?hclips:clips),jx:(Math.random()-.5)*.26,jz:(Math.random()-.5)*.26,lag:Math.random(),s:.965+Math.random()*.07,tn:.86+Math.random()*.28,f:0,idl:Math.random(),lean:0,hit:0};}
/** critically damped chase of the slot, with limited acceleration and turning */
function steer(m,tx,tz,tvx,tvz,face,dt,o){if(!(Math.hypot(tx-m.x,tz-m.z)<7)){m.x=tx;m.z=tz;m.vx=m.vz=0;m.yaw=face;return;}
 const w=o.w*(.85+.3*m.lag),ex=tx-m.x,ez=tz-m.z;let ax=w*w*ex+2*w*(tvx-m.vx),az=w*w*ez+2*w*(tvz-m.vz);const a=Math.hypot(ax,az),am=o.a;if(a>am){ax*=am/a;az*=am/a;}m.vx+=ax*dt;m.vz+=az*dt;
 if(Math.hypot(ex,ez)<.05&&Math.hypot(tvx,tvz)<.05&&Math.hypot(m.vx,m.vz)<.16){m.vx*=.5;m.vz*=.5;}m.x+=m.vx*dt;m.z+=m.vz*dt;const sp=Math.hypot(m.vx,m.vz);m.sp+=(sp-m.sp)*Math.min(1,dt*9);
 let want=face;if(m.sp>o.mt)want=face+wrap(Math.atan2(m.vx,m.vz)-face)*cl((m.sp-o.mt)/(o.mt*1.5),0,1);const d=wrap(want-m.yaw),r=cl(d*o.tr,-o.tm,o.tm);m.yaw+=cl(r*dt,-Math.abs(d),Math.abs(d));m.tr=r;}
const tint=new T.Color();const setT=(side,kind,k)=>{const t=TINT[side];tint.setHex(t[kind]||t.d);tint.r*=k;tint.g*=k;tint.b*=k*(.96+.08*k);return tint;};
const KM={rifle:'rifle',para:'assault',escort:'rifle',assault:'assault',mortar:'crew',sniper:'sniper',rocket:'rocket',sapper:'sapper',flame:'flame',crew:'crew',cav:'cav'};
const key=(k,s)=>k==='sniper'?k:k+s;
H.flags=[];
/** draw one infantry squad. A gives the game's own slot, height and clock functions. */
H.squad=(u,v,dt,A)=>{const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),k=KM[u.type]||'rifle',tr=u.tr&&!u.moving?u.tr:null,rot=tr?Math.atan2(tr.nx,tr.nz):v.rot,face=u.firing?u.face:rot,men=v.men||(v.men=[]);while(men.length<n)men.push(man(men.length));
 if(v.px===undefined||Math.hypot(u.x-v.px,u.z-v.pz)>5){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*10);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown)for(let i=show;i<v.shown;i++)H.fell(men[i],u,k,A,v);v.shown=show;
 const mel=u.firing&&u.tgt&&(k==='rifle')&&(()=>{const e=A.by.get(u.tgt);return e&&Math.hypot(e.x-u.x,e.z-u.z)<4.4;})(),T0=A.clock,low=tr?.42:0;let vr=-1,vol=false;if(u.firing&&!u.moving&&!mel&&(k==='rifle'||k==='assault')){vr=Math.floor(T0*(k==='rifle'?.85:1.5)+u.id*.37)%2;if(v.vr!==vr){v.vr=vr;vol=true;}}else v.vr=-1;
 const svx=Math.hypot(v.svx,v.svz)<.06?0:v.svx,svz=svx===0&&Math.hypot(v.svx,v.svz)<.06?0:v.svz,P=pool(key(k,u.side)),c=Math.cos(rot),s=Math.sin(rot);
 for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,tr),jx=tr?0:m.jx,jz=tr?0:m.jz,tx=p[0]+jx*c+jz*s,tz=p[1]-jx*s+jz*c;steer(m,tx,tz,svx,svz,face,dt,{w:4.6,a:13,mt:.7,tr:7,tm:6.5});
  const front=i<v.cols,an=m.an;let rate=1;m.hit=Math.max(0,m.hit-dt);
  if(m.sp>(an.c==='run'?2.5:3.0)){an.play('run',.22,an.c==='walk'?an.t*.6:m.lag);rate=m.sp/RS*clips.run[1]/clips.run[2];}
  else if(m.sp>(an.c==='walk'?.20:.42)){an.play('walk',.2,an.c==='run'?an.t*1.6:m.lag*1.2);rate=Math.max(.35,m.sp/WS*clips.walk[1]/clips.walk[2]);}
  else if(mel){an.play('stab',.16,m.lag);rate=1.15+m.lag*.3;}
  else if(k==='crew'){an.play(i===0||u.firing?'work':'idle2',.35,m.lag*6);}
  else if(k==='sapper'&&u.firing)an.play('throw',.2,m.lag);
  else if(u.firing||(k==='sniper'&&u.still>3)||(u.dug&&A.alert)){const kn=(front&&!tr&&k!=='flame'&&k!=='rocket'&&v.cols>1)||k==='sniper',act=kn?'kaim':'aim';if(vol&&front===(vr===0))m.shot=.02+m.lag*.24;
   if(m.shot>0&&(m.shot-=dt)<=0){m.shot=0;m.f=1;m.rl=k==='rifle'?.5+m.lag*.25:0;if(A.muz&&Math.random()<.8)A.muz(m.x+Math.sin(face)*1.05*SC+Math.cos(face)*.1,A.gy(m.x,m.z)-low+(kn?1.02:1.42)*SC,m.z+Math.cos(face)*1.05*SC-Math.sin(face)*.1,face,k);}
   if(m.rl>0&&(m.rl-=dt)<=0&&!kn&&k==='rifle')an.play('reload',.18,.15,true);if(!(an.c==='reload'&&!an.done()))an.play(act,.22,m.lag);}
  else if(an.c!=='idle2'||an.t>6+m.lag*6){const go=m.idl<.16&&k!=='flame'?'idle2':'idle';if(an.c!==go&&(an.c!=='idle'||an.t>8)){an.play(go,.35,m.lag*5);m.idl=Math.random();}else if(an.c==='idle'&&an.t>9){m.idl=Math.random();an.t=0;}}
  an.tick(dt,rate);m.f=Math.max(0,m.f-dt*7);const y=A.gy(m.x,m.z)-low,gain=m.sp>.3?cl(m.sp*.025,0,.10):0,lq=lod(m.x,y,m.z);shade(m.x,y,m.z,.62*SC);P.put(lq,m.x,y,m.z,m.yaw,an.pose(),SC*m.s,setT(u.side,k,m.tn),gain-m.f*.07+(m.hit>0?-.18*m.hit:0));
  if(i===0&&v.flag&&!u.rout&&!tr)H.flags.push([m.x,y,m.z,m.yaw,u.side]);}};
/* ---------- Roman, medieval and Napoleonic foot ----------
   E: {k: mesh, fam: how he fights, hue: team colour, flag, vol: seconds between volleys on the battle clock, q: where this company is in its volley} */
const FAM={shield:['sidle','swalk','srun'],jav:['jidle','jwalk','jrun'],bow:['bidle','bwalk','brun'],gun:['idle','walk','run'],xbow:['idle','walk','run'],crew:['idle2','swalk','srun']};
H.foot=(u,v,dt,A,E)=>{const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),rot=v.rot,men=v.men||(v.men=[]);while(men.length<n){const m=man(men.length);m.an=new Anim(eclips);m.an.c=FAM[E.fam][0];men.push(m);}
 if(v.px===undefined||Math.hypot(u.x-v.px,u.z-v.pz)>5){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*10);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown)for(let i=show;i<v.shown;i++)H.fell(men[i],u,'foot',A,v,E);v.shown=show;const fir=u.firing&&!u.moving,quiet=Math.hypot(v.svx,v.svz)<.06,svx=quiet?0:v.svx,svz=quiet?0:v.svz,P=pool(E.k),c=Math.cos(rot),s=Math.sin(rot),F=FAM[E.fam],base=tint0.copy(eHue(E.hue)),loose=E.fam==='jav'||E.k.includes('skirm');if(v.fz===undefined||v.fzn!==n){v.fzn=n;v.fz=-1e9;for(const p of v.slots)v.fz=Math.max(v.fz,p[1]);}
 const T0=A.clock;for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,null),k=loose?1.6:.55,jx=m.jx*k,jz=m.jz*k;steer(m,p[0]+jx*c+jz*s,p[1]-jx*s+jz*c,svx,svz,rot,dt,{w:4.6,a:13,mt:.7,tr:7,tm:6.5});
  const an=m.an,front=Math.abs(v.slots[i][1]-v.fz)<.2,bearer=E.flag&&i===0;let rate=1;m.hit=Math.max(0,m.hit-dt);
  if(m.sp>(an.c===F[2]?2.5:3.0)){an.play(F[2],.22,m.lag);const K=eclips[F[2]],st=F[2]==='run'?RS:2.75*SC;rate=m.sp/st*K[1]/K[2];}
  else if(m.sp>(an.c===F[1]?.20:.42)){an.play(F[1],.2,m.lag*1.2);const K=eclips[F[1]],st=F[1]==='walk'?WS:1.38*SC;rate=Math.max(.35,m.sp/st*K[1]/K[2]);}
  else if(bearer||!fir){const id=F[0];if(E.fam==='crew')an.play(i%2?'work':'idle2',.35,m.lag*6);else{an.play(id,.35,m.lag*5);}}
  else if(E.fam==='shield'){const act=front||i<7||m.lag>.7;if(!act)an.play('sidle',.25,m.lag*2);else if(an.c==='sslash'||an.c==='scut'){if(an.t*eclips[an.c][2]>=eclips[an.c][1]-1)an.play(Math.random()<.5?'sidle':an.c==='sslash'?'scut':'sslash',.18,0,true);}else if(an.c!=='sidle')an.play('sidle',.2,m.lag);else if((m.w=(m.w===undefined?m.lag*.8:m.w)-dt)<=0){m.w=.25+Math.random()*.9;an.play(Math.random()<.55?'sslash':'scut',.14,0,true);rate=1.1+m.lag*.3;}if(an.once)rate=1.1+m.lag*.25;}
  else if(E.fam==='jav'){if(an.c==='jthrow'){if(an.done())an.play('jidle',.25,m.lag);}else{if(an.c!=='jidle')an.play('jidle',.25,m.lag);if((m.w=(m.w===undefined?m.lag*2.4:m.w)-dt)<=0){m.w=3.4+Math.random()*1.6;an.play('jthrow',.2,0,true);}}}
  else if(E.fam==='bow'){const q=E.q===undefined?.5:(E.q+(m.lag-.5)*.03+1)%1,left=(1-q)*E.vol;if(q<.12){if(an.c==='bdraw'||an.c!=='bloose')an.play('bloose',.05,0,true);}else if(left<2.05){if(an.c!=='bdraw')an.play('bdraw',.25,Math.max(0,1.95-left),true);}else if(an.c!=='bloose'||an.done())an.play('bidle',.3,m.lag*3);}
  else if(E.fam==='xbow'){const q=((E.q||0)+(m.lag-.5)*.06+1)%1;an.play(q<.12||q>.62?'aim':'reload',.28,q<.12||q>.62?m.lag:0);}
  else if(E.fam==='gun'){if(E.mel)an.play('stab',.16,m.lag);else{const q=loose?((T0+m.lag*3.6)%3.6)/3.6:((E.q||0)+(m.lag-.5)*.05+1)%1,up=q<.10||q>.74;if(up&&q<.1&&m.lq>.5)m.f=1;m.lq=q;an.play(up?(front&&!loose?'kaim':'aim'):'reload',.26,up?m.lag:.1);}}
  else if(E.fam==='crew')an.play(i===0||m.lag>.3?'work':'idle2',.35,m.lag*6);
  an.tick(dt,rate);m.f=Math.max(0,m.f-dt*6);const y=A.gy(m.x,m.z),lq=lod(m.x,y,m.z);shade(m.x,y,m.z,.62*SC);P.put(lq,m.x,y,m.z,m.yaw,an.pose(),SC*m.s,tint.copy(base).multiplyScalar(m.tn),(m.sp>.3?cl(m.sp*.025,0,.10):0)-m.f*.07+(m.hit>0?-.18*m.hit:0));
  if(bearer&&!u.rout)H.flags.push([m.x,y,m.z,m.yaw,u.side]);if(A.torch&&i===(E.flag?1:0)&&E.fam!=='crew')A.torch(m.x-Math.cos(m.yaw)*.34,y,m.z+Math.sin(m.yaw)*.34);}};
H.fellAll=(u,v,A,E)=>{if(!v.men)return;if(u.type==='cav'){for(let i=0;i<v.shown;i++)H.fellHorse(u,v,i,A,E);return;}for(let i=0;i<v.shown;i++)H.fell(v.men[i],u,'foot',A,v,E);};
const tint0=new T.Color();
H.hitSquad=(v)=>{if(!v||!v.men)return;const n=v.shown||1;for(let k=0;k<2;k++){const m=v.men[Math.random()*n|0];if(m)m.hit=1;}};
/** a man goes down where he stood: a falling clip, then the body stays a while and sinks */
H.fell=(m,u,k,A,v,E)=>{if(!m||isNaN(m.x))return;const a=new Anim(E?eclips:clips);a.c='die'+(Math.random()*4|0);if(a.set[m.an.c]){a.p=m.an.c;a.pt=m.an.t;a.b=1;a.bd=.16;}a.t=.06;a.once=true;corpses.push({x:m.x,z:m.z,vx:m.vx*.6,vz:m.vz*.6,yaw:m.yaw+(Math.random()-.5)*.5,an:a,k:E?E.k:key(k,u.side),hue:E&&E.hue,side:u.side,kind:k,s:m.s,tn:m.tn*.92,t:0,life:26+Math.random()*16});if(corpses.length>(H.coarse?60:170))corpses.shift();m.x=NaN;};
/* ---------- cavalry ---------- */
H.fellHorse=(u,v,i,A,E)=>{const m=v.men[i];if(!m||isNaN(m.x))return;const a=new Anim(hclips);a.c='die';a.p=m.an.c;a.pt=m.an.t;a.b=1;a.bd=.2;a.once=true;corpses.push({horse:1,x:m.x,z:m.z,vx:m.vx*.7,vz:m.vz*.7,yaw:m.yaw,an:a,s:m.s,coat:COAT[(u.id+i)%5],tn:m.tn,t:0,life:30});H.fell({...m,an:new Anim(E?eclips:clips),x:m.x+Math.cos(m.yaw)*.8,z:m.z-Math.sin(m.yaw)*.8},u,'cav',A,v,E);m.x=NaN;};
H.horse=(u,v,dt,A,E)=>{horseP=horseP||new Pool(mesh.horse,hT,260);const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),rot=v.rot,men=v.men||(v.men=[]);while(men.length<n)men.push(man(0,true));
 if(v.px===undefined||Math.hypot(u.x-v.px,u.z-v.pz)>6){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*8);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown)for(let i=show;i<v.shown;i++)H.fellHorse(u,v,i,A,E);v.shown=show;
 const fight=u.firing&&!u.moving;for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,null);steer(m,p[0]+m.jx*1.4,p[1]+m.jz*1.4,v.svx,v.svz,rot,dt,{w:3.2,a:15,mt:.9,tr:4.6,tm:3.6});const an=m.an;let rate=1,g=an.c;
  g=m.sp>(g==='run'?5:5.8)?'run':m.sp>(g==='trot'||g==='run'?2.2:2.7)?'trot':m.sp>(g==='idle'?.5:.25)?'walk':'idle';if(fight&&m.lag>.55&&g==='idle')g='rear';an.play(g,g==='idle'?.3:.2,m.lag);rate=g==='run'?cl(m.sp/7.4,.6,1.5):g==='trot'?cl(m.sp/3.9,.7,1.4):g==='walk'?cl(m.sp/1.9,.45,1.5):1;an.tick(dt,rate);
  const fx=Math.sin(m.yaw),fz=Math.cos(m.yaw),y=A.gy(m.x,m.z),yf=A.gy(m.x+fx*1.1,m.z+fz*1.1),yb=A.gy(m.x-fx*1.1,m.z-fz*1.1),pt=Math.atan2(yb-yf,2.2);m.pit=(m.pit||0)+(pt-(m.pit||0))*Math.min(1,dt*8);const pz=an.pose(),q=lod(m.x,y,m.z),hs=HS*m.s;shade(m.x+fx*.55,y,m.z+fz*.55,.95*HS);shade(m.x-fx*.55,y,m.z-fz*.55,.95*HS);tint.setHex(COAT[(u.id+i)%5]);tint.multiplyScalar(m.tn);horseP.put(q,m.x,y,m.z,m.yaw,pz,hs,tint,m.pit);
  // rider sits on the animated saddle
  const o=pz[0]*12,sdY=saddle[o+4]*0+saddle[o+5]*sadY+saddle[o+6]*-.1+saddle[o+7],sdZ=saddle[o+8]*0+saddle[o+9]*sadY+saddle[o+10]*-.1+saddle[o+11],sp=Math.atan2(saddle[o+9],saddle[o+5]);m.r=m.r||new Anim(E?eclips:clips);{const hit=fight||(u.firing&&m.sp<6&&m.lag>.4);m.r.play(E&&E.lance?(hit?'lstab':'lance'):hit?'slash':'mount',.25,m.lag*2);}if(E&&E.bard)pool('bard').put(q,m.x,y,m.z,m.yaw,pz,hs,tint.copy(eHue(E.hue)).multiplyScalar(.94+.12*m.lag),m.pit);m.r.tick(dt);
  const seat=.80*SC*m.s;let ry=sdY*hs-seat,rz=sdZ*hs-.02;const cp=Math.cos(m.pit),s2=Math.sin(m.pit);const yy=ry*cp-rz*s2,zz=ry*s2+rz*cp;pool(E?E.k:'cav'+u.side).put(q,m.x+fx*zz,y+yy,m.z+fz*zz,m.yaw,m.r.pose(),SC*m.s,E?tint.copy(eHue(E.hue)).multiplyScalar(m.tn):setT(u.side,'cav',m.tn),m.pit+sp*.5+(g==='run'?.14:0));}};
/* ---------- per frame ---------- */
let flagP=null,flagE='';const EF={rome:(x,P,h,t)=>{x.fillStyle=h(t[side0].main);x.fillRect(0,0,128,80);x.fillStyle=h(0xd8ac44);x.fillRect(0,0,128,6);x.fillRect(0,74,128,6);if(P){x.beginPath();x.arc(64,40,20,0,7);x.lineWidth=5;x.strokeStyle=h(0xd8ac44);x.stroke();x.fillRect(60,22,8,36);x.fillRect(48,32,32,7);}else{x.beginPath();x.moveTo(40,62);x.quadraticCurveTo(44,18,84,26);x.lineTo(96,34);x.lineTo(78,38);x.quadraticCurveTo(64,44,66,62);x.fill();}},
 med:(x,P,h,t)=>{x.fillStyle=h(t[side0].main);x.fillRect(0,0,128,80);x.fillStyle=h(t[side0].light);if(P){x.fillRect(38,0,14,80);x.fillRect(0,33,128,14);}else{for(let i=0;i<3;i++){x.beginPath();x.moveTo(0,10+i*26);x.lineTo(64,22+i*26);x.lineTo(128,10+i*26);x.lineTo(128,18+i*26);x.lineTo(64,30+i*26);x.lineTo(0,18+i*26);x.fill();}}},
 nap:(x,P,h)=>{const c=P?[0x24429a,0xf2efe6,0xbb2f2a]:[0x24429a,0xbb2f2a,0x24429a];if(P)for(let i=0;i<3;i++){x.fillStyle=h(c[i]);x.fillRect(i*43,0,43,80);}else{x.fillStyle=h(0xf2efe6);x.fillRect(0,0,128,80);x.fillStyle=h(0xbb2f2a);x.fillRect(0,32,128,16);x.fillRect(38,0,16,80);x.fillStyle=h(0x24429a);x.fillRect(0,0,30,26);x.fillRect(62,0,66,26);x.fillRect(0,54,30,26);x.fillRect(62,54,66,26);}}};let side0='P';
function flagMesh(side){const g=new T.PlaneGeometry(1.25,.78,10,3);g.translate(.625,0,0);const c={P:[0x6f8044,0xe6ddb0],E:[0xc98f3e,0x40281c]}[side],cv=document.createElement('canvas');cv.width=128;cv.height=80;const x=cv.getContext('2d'),h=n=>'#'+n.toString(16).padStart(6,'0');x.fillStyle=h(c[0]);x.fillRect(0,0,128,80);x.fillStyle=h(c[1]);x.fillRect(0,32,128,16);x.beginPath();x.arc(40,40,21,0,7);x.fill();x.fillStyle=h(c[0]);x.beginPath();if(side==='P'){x.moveTo(40,25);x.lineTo(55,52);x.lineTo(25,52);}else x.arc(40,40,12,0,7);x.fill();if(EF[H.era]){side0=side;EF[H.era](x,side==='P',h,H.team);}
 const t=new T.CanvasTexture(cv);t.anisotropy=8;H.flagT=H.flagT||{};H.flagT[side]=t;const wave=s=>{s.uniforms.hgT=H.U.hgT;s.vertexShader='uniform float hgT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
{float q=position.x;float ph=0.;
#ifdef USE_INSTANCING
ph=instanceMatrix[3].x+instanceMatrix[3].z;
#endif
transformed.z+=sin(q*5.2-hgT*6.5+ph)*.13*q+sin(q*9.-hgT*9.+ph)*.035*q;transformed.y-=q*q*.09+sin(q*4.-hgT*5.+ph)*.03*q;}`);};
 const m=new T.InstancedMesh(g,H.hook(new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide}),wave),60),pg=new T.CylinderGeometry(.022,.028,2.9,6);pg.translate(0,1.45,0);const pm=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:0x5b4630,roughness:.8}),60);for(const q of[m,pm]){q.frustumCulled=false;q.castShadow=q.receiveShadow=true;q.count=0;H.x.scene.add(q);}return[m,pm];}
const O=new T.Object3D();O.rotation.order='YXZ';
H.unitsBegin=()=>{far=H.ss(42,104,H.camD||60);SC=SC0*(1+.34*far);HS=HS0*(1+.26*far);glow=1+(H.night?.25:.62)*far;shU.value=(H.night?.5:.55)+.25*far;shN=0;cam.copy(H.x.camera.position);H.flags.length=0;for(const k in pools)pools[k].reset();if(horseP)horseP.reset();};
H.unitsEnd=(dt,A)=>{shadeDraw();for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;if(c.t>c.life+3){corpses.splice(i,1);continue;}c.an.tick(dt);const f=Math.exp(-dt*3.5);c.x+=c.vx*dt;c.z+=c.vz*dt;c.vx*=f;c.vz*=f;const y=A.gy(c.x,c.z)-(c.t>c.life?(c.t-c.life)*.18:0)+.02,q=Math.min(2,lod(c.x,y,c.z)+(c.t>3?1:0));if(c.horse){tint.setHex(c.coat);tint.multiplyScalar(c.tn);horseP.put(q,c.x,y,c.z,c.yaw,c.an.pose(),HS*c.s,tint,0);}else pool(c.k).put(q,c.x,y,c.z,c.yaw,c.an.pose(),SC*c.s,c.hue!==undefined?tint.copy(eHue(c.hue)).multiplyScalar(c.tn):setT(c.side,c.kind,c.tn),0);}
 for(const k in pools)pools[k].flush();if(horseP)horseP.flush();if(!flagP||flagE!==H.era){if(flagP)for(const k in flagP)for(const m of flagP[k]){H.x.scene.remove(m);m.geometry.dispose();m.material.dispose();}flagE=H.era;flagP={P:flagMesh('P'),E:flagMesh('E')};}for(const s of['P','E']){const[m,p]=flagP[s];let n=0;for(const f of H.flags)if(f[4]===s&&n<60){const bx=f[0]-Math.sin(f[3])*.28+Math.cos(f[3])*.12,bz=f[2]-Math.cos(f[3])*.28-Math.sin(f[3])*.12;const fk=1+1.05*far;O.position.set(bx,f[1]+.7,bz);O.rotation.set(0,0,0);O.scale.setScalar(fk);O.updateMatrix();p.setMatrixAt(n,O.matrix);O.position.y=f[1]+.7+2.45*fk;O.rotation.y=-.7;O.updateMatrix();m.setMatrixAt(n++,O.matrix);}if(H.hq&&H.hq[s]){const q=H.hq[s];O.position.set(q[0],q[1]+3,q[2]);O.rotation.y=-.5;O.scale.setScalar(2.1);O.updateMatrix();m.setMatrixAt(n,O.matrix);O.scale.setScalar(.001);O.updateMatrix();p.setMatrixAt(n++,O.matrix);}m.count=p.count=n;m.visible=p.visible=n>0;m.instanceMatrix.needsUpdate=p.instanceMatrix.needsUpdate=true;}};
})();
