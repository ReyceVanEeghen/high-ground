/* High Ground visual engine, part 2: GPU-skinned soldiers, riders and horses.
   Every man is his own agent: he steers to his place in the formation with limited acceleration, his stride matches the ground he covers,
   and clips cross-fade. The simulation still decides where each squad is and what it does. */
(()=>{const HY=(a,b,c)=>c===undefined?Math.sqrt(a*a+b*b):Math.sqrt(a*a+b*b+c*c);const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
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
let pair=false;/* horse and rider are hidden together, never one without the other */
class Pool{constructor(lods,boneT,max){this.l=lods.map((g0,q)=>{const g=new T.InstancedBufferGeometry();for(const k in g0.attributes)g.setAttribute(k==='color'?'aC':k,g0.attributes[k]);g.setIndex(g0.index);const a=['iA','iB','iC','iD'].map(k=>{const b=A4(max);g.setAttribute(k,b);return b;});g.instanceCount=0;const u={bT:{value:boneT}};
  const m=H.hook(new T.MeshStandardMaterial({roughness:1,metalness:0}),s=>{H.kitF(s);Object.assign(s.uniforms,u);s.vertexShader=SK(q)+'attribute vec4 aC;varying vec4 vT;varying vec3 vTi;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','mat4 sm=hgSkin();vec3 objectNormal=hgPl(mat3(sm)*normal);').replace('#include <begin_vertex>','vec3 transformed=hgPl((sm*vec4(position,1.)).xyz*iB.w)+iA.xyz;vT=vec4(aC.rgb*aC.rgb*2.,aC.a);vTi=iC.rgb;vL=aL;vK=uv;');
   s.fragmentShader='varying vec4 vT;varying vec3 vTi;\n'+s.fragmentShader.replace('float lay=floor(vL+.5);','float lay=floor(vL+.5);diffuseColor.rgb=vT.rgb*mix(vec3(1.),vTi,vT.a);').replace('#include <metalnessmap_fragment>','float metalnessFactor=0.;if(abs(lay-'+H.kitL.paint+'.)<.5||abs(lay-'+H.kitL.plate+'.)<.5){float hi=max(vT.r,max(vT.g,vT.b)),lo=min(vT.r,min(vT.g,vT.b)),st=(1.-smoothstep(.16,.34,(hi-lo)/max(hi,.001)))*(1.-vT.a*.999);float br=smoothstep(1.25,1.5,vT.r/max(vT.g,.001))*(1.-smoothstep(1.9,2.3,vT.r/max(vT.g,.001)))*smoothstep(3.,5.,vT.r/max(vT.b,.001))*smoothstep(.10,.2,vT.r)*(1.-vT.a);metalnessFactor=max(st,br)*.88;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.80,metalnessFactor);roughnessFactor=mix(roughnessFactor,.30+.22*kn.b,metalnessFactor);}').replace('#include <aomap_fragment>','{vec3 v=normalize(vViewPosition);float f=pow(1.-clamp(dot(v,normal),0.,1.),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*hgFogC*f*.5;}');},'unit'+q);
  const d=H.hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),s=>{Object.assign(s.uniforms,u);s.vertexShader=SK(q)+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=hgPl((hgSkin()*vec4(position,1.)).xyz*iB.w)+iA.xyz;');},'unitd'+q);
  const me=new T.Mesh(g,m);me.customDepthMaterial=d;me.frustumCulled=false;me.castShadow=me.receiveShadow=true;me.userData.lay=1;H.x.scene.add(me);return{g,a,me,n:0,max};});
  // the shadow of a man close by is cast by the next lighter copy of him, posed by the same numbers
  this.l.forEach((l,q)=>{const n=this.l[q+1]&&lods[q+1];if(!n||q>1||!n.attributes.sI||q===0&&n.attributes.sW===undefined)return;if(q===1&&n.attributes.sW===undefined)return;const g=new T.InstancedBufferGeometry();for(const k in n.attributes)if(k!=='color')g.setAttribute(k,n.attributes[k]);g.setIndex(n.index);['iA','iB','iC','iD'].forEach((k,i)=>g.setAttribute(k,l.a[i]));l.me.userData.sg=g;});}
 reset(){for(const l of this.l)l.n=0;if((this.w=(this.w||0)+1)<4)for(let q=0;q<3;q++)this.put(q,cam.x,-400,cam.z,0,ZP,1,WH);}
 put(q,x,y,z,yaw,p,s,tint,pitch){const l=this.l[q];if(l.n>=l.max)return;{/* nobody stands with his back against the lens */const X=x-cam.x,Y=y+1-cam.y,Z=z-cam.z;if(X*X+Y*Y+Z*Z<49&&y>-300&&!pair)return;}const o=l.n++*4,[a,b,c,d]=l.a,A=a.array,B=b.array,C=c.array,D=d.array;A[o]=x;A[o+1]=y;A[o+2]=z;A[o+3]=yaw;B[o]=p[0];B[o+1]=p[1];B[o+2]=p[2];B[o+3]=s;C[o]=tint.r*glow;C[o+1]=tint.g*glow;C[o+2]=tint.b*glow;C[o+3]=pitch||0;D[o]=p[3];D[o+1]=p[4];D[o+2]=p[5];D[o+3]=p[6];}
 flush(){for(const l of this.l){l.g.instanceCount=l.n;l.me.visible=l.n>0;if(l.n)for(const a of l.a){a.updateRange.offset=0;a.updateRange.count=l.n*4;a.needsUpdate=true;}}}}
let clips,hclips,saddle,sadY,U=null;const pools={},mesh={};let horseP=null;
/* the other eras arrive as a second pack, fetched once the first is running */
/** one piece of the sculpted elephant, dyed in the given colour, ready for the model baker */
H.elePart=(k,col)=>{const g0=H.ele[k],g=new T.BufferGeometry();for(const a of['position','normal','uv','aL'])g.setAttribute(a,g0.attributes[a]);const c=g0.attributes.color,n=c.count,K=new Float32Array(n*3),t=new T.Color(col);for(let i=0;i<n;i++){K[i*3]=c.getX(i)/255*t.r;K[i*3+1]=c.getY(i)/255*t.g;K[i*3+2]=c.getZ(i)/255*t.b;}g.setAttribute('color',new T.BufferAttribute(K,3));g.userData.raw=1;return new T.Mesh(g);};
/* a knight's lance flies a tapering pennon and his helm carries a fan crest */
const lanceKit=g=>{const p=g.attributes.position,c=g.attributes.color;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(z>2.05&&z<2.4&&y<.02&&Math.abs(x)<.012){const f=Math.max(0,Math.min(1,(z-2.08)/.3));p.setZ(i,1.62+f*.74);if(y<-.07)p.setY(i,-.045-.215*f);}
  else if(y>1.815&&y<2&&Math.abs(x)<.02&&z>-.14&&z<.12){const t=(y-1.82)/.14;p.setZ(i,-.01+(z+.01)*(.5+1.05*t));p.setY(i,1.80+t*.17);}}
 p.needsUpdate=true;return g;};
/* the cut edges of a horse cloth, eased into clean hems */
const hem=g=>{const p=g.attributes.position,ix=g.index.array,w=new Map(),id=[],P=[];for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join();if(!w.has(k)){w.set(k,P.length);P.push([p.getX(i),p.getY(i),p.getZ(i)]);}id.push(w.get(k));}
 const E=new Map(),N={};for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const a=id[ix[i+j]],b=id[ix[i+(j+1)%3]],k=a<b?a+'_'+b:b+'_'+a;E.set(k,(E.get(k)||0)+1);}for(const[k,n]of E)if(n===1){const[a,b]=k.split('_').map(Number);(N[a]=N[a]||[]).push(b);(N[b]=N[b]||[]).push(a);}
 for(let r=0;r<9;r++){const Q={};for(const a in N){const v=P[a],m=[0,0,0];for(const b of N[a])for(let k=0;k<3;k++)m[k]+=P[b][k]/N[a].length;Q[a]=v.map((q,k)=>q+(m[k]-q)*.6);}for(const a in Q)P[a]=Q[a];}
 for(let i=0;i<p.count;i++)if(N[id[i]]){const v=P[id[i]];p.setXYZ(i,v[0]*1.03,v[1],v[2]);}p.needsUpdate=true;return g;};
let EU=null,eT=null,eclips=null;const eInit=d=>{EU=d;eclips=d.anim.clips;/* unpacked a piece at a time, so the menu behind it never stops */const J=[()=>{eT=boneTex(d.anim);}],ele={};
 for(const k in d.mesh){const a=mesh['e_'+k]=[];d.mesh[k].forEach((m,i)=>J.push(()=>{a[i]=k==='knight'?lanceKit(H.geo(m)):H.geo(m);}));}{const a=mesh.bard=[];d.bard.forEach((m,i)=>J.push(()=>{a[i]=hem(H.geo(m));}));}if(d.ele)for(const k in d.ele)J.push(()=>{ele[k]=H.geo(d.ele[k]).toNonIndexed();});
 const step=()=>{const t=Date.now(),lim=H.eraWait?400:5;while(J.length){J.shift()();if(Date.now()-t>=lim)break;}if(J.length)return void setTimeout(step,H.eraWait?0:12);if(d.ele)H.ele=ele;H.eras=true;const w=H.eraWait;H.eraWait=null;if(w)w.forEach(f=>f());};step();};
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
 play(c,fade,at,once){if(this.c===c){if(!once)this.once=false;return;}this.p=this.c;this.pt=this.t;this.b=1;this.bd=fade||.2;this.c=c;this.t=at===undefined?0:at;this.once=!!once;}
 tick(dt,rate){this.t+=dt*(rate===undefined?1:rate);if(this.b>0)this.b=Math.max(0,this.b-dt/this.bd);}
 done(){const c=this.set[this.c];return this.t*c[2]>=c[1]-1;}
 fr(c,t,once,o){const k=this.set[c],x=t*k[2];let a,b,f;if(once){const y=Math.min(x,k[1]-1);a=Math.floor(y);b=Math.min(a+1,k[1]-1);f=y-a;}else{const y=((x%k[1])+k[1])%k[1];a=Math.floor(y);b=(a+1)%k[1];f=y-a;}P7[o]=k[0]+a;P7[o+1]=k[0]+b;P7[o+2]=f;}
 pose(){this.fr(this.c,this.t,this.once,0);if(this.b>0&&this.p){this.fr(this.p,this.pt,this.pOnce,3);const s=this.b;P7[6]=s*s*(3-2*s);}else{P7[3]=P7[0];P7[4]=P7[1];P7[5]=0;P7[6]=0;}return P7;}}
const WS=1.69*SC0,RS=2.30*SC0,cam=new T.Vector3();
const lod=(x,y,z)=>{const d=HY(x-cam.x,y-cam.y,z-cam.z);const q=H.q||0;return d<(H.coarse?10:[18,15,12,10][q])?0:d<(H.coarse?50:[84,76,66,58][q])?1:2;};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(v,a,b)=>v<a?a:v>b?b:v;
/* ---------- walking round things ----------
   tents, houses, carts and tree trunks are solid to a man: he is eased out to the nearest side instead of standing in the canvas. Looks only, the squads themselves go where they always went */
let SG=new Map();H.solidClear=()=>{SG=new Map();};
H.solid=(x,z,ry,x0,x1,z0,z1)=>{const c=Math.cos(ry),s=Math.sin(ry),q=[x,z,c,s,x0,x1,z0,z1],R=HY(Math.max(-x0,x1),Math.max(-z0,z1))+1;for(let i=Math.floor((x-R)/4);i<=(x+R)/4;i++)for(let j=Math.floor((z-R)/4);j<=(z+R)/4;j++){const k=i*4096+j,l=SG.get(k);if(l)l.push(q);else SG.set(k,[q]);}};
H.inside=(x,z,w)=>{const l=SG.get(Math.floor(x/4)*4096+Math.floor(z/4));if(l)for(const q of l){if(q[5]-q[4]<1.2)continue;const dx=x-q[0],dz=z-q[1],u=dx*q[2]-dz*q[3],v=dx*q[3]+dz*q[2];if(u>q[4]-w&&u<q[5]+w&&v>q[6]-w&&v<q[7]+w)return true;}return false;};
const avoid=(m,w,dt)=>{const l=SG.get(Math.floor(m.x/4)*4096+Math.floor(m.z/4));if(!l)return;for(const q of l){const dx=m.x-q[0],dz=m.z-q[1],c=q[2],s=q[3],u=dx*c-dz*s,v=dx*s+dz*c,a=u-q[4]+w,b=q[5]+w-u,e=v-q[6]+w,f=q[7]+w-v,n=Math.min(a,b,e,f);if(n<=0)continue;
  const nu=n===a?-1:n===b?1:0,nv=nu?0:n===e?-1:1,nx=nu*c+nv*s,nz=-nu*s+nv*c,k=n<.5?n:Math.min(n,Math.max(.5,dt*5));m.x+=nx*k;m.z+=nz*k;const vn=m.vx*nx+m.vz*nz;if(vn<0){m.vx-=vn*nx;m.vz-=vn*nz;}}};
/* ---------- men ---------- */
const ST0={w:3.2,a:15,mt:.9,tr:4.6,tm:3.6},ST1={w:4.6,a:13,mt:.7,tr:7,tm:6.5};
const corpses=[];H.clearUnits=()=>{corpses.length=0;if(H.eleClear)H.eleClear();H.riders.length=H.ridOld.length=0;H.tramp={};};
function man(i,horse){return{x:NaN,z:0,vx:0,vz:0,yaw:0,sp:0,an:new Anim(horse?hclips:clips),jx:(Math.random()-.5)*.26,jz:(Math.random()-.5)*.26,lag:Math.random(),s:.95+Math.random()*.095,tn:.86+Math.random()*.28,f:0,idl:Math.random(),lean:0,hit:0};}
/** critically damped chase of the slot, with limited acceleration and turning */
function steer(m,tx,tz,tvx,tvz,face,dt,o){const D0=HY(tx-m.x,tz-m.z);if(m.far&&D0<1.5)m.far=0;if(!(D0<(m.far?18:7))){m.far=0;m.x=tx;m.z=tz;m.vx=m.vz=0;m.yaw=face;return;}
 const w=o.w*(.85+.3*m.lag),ex=tx-m.x,ez=tz-m.z;let ax=w*w*ex+2*w*(tvx-m.vx),az=w*w*ez+2*w*(tvz-m.vz);const a=HY(ax,az),am=o.a;if(a>am){ax*=am/a;az*=am/a;}m.vx+=ax*dt;m.vz+=az*dt;
 if(HY(ex,ez)<.05&&HY(tvx,tvz)<.05&&HY(m.vx,m.vz)<.16){m.vx*=.5;m.vz*=.5;}m.x+=m.vx*dt;m.z+=m.vz*dt;const sp=HY(m.vx,m.vz);m.sp+=(sp-m.sp)*Math.min(1,dt*9);
 let want=face;if(m.sp>o.mt)want=face+wrap(Math.atan2(m.vx,m.vz)-face)*cl((m.sp-o.mt)/(o.mt*1.5),0,1);const d=wrap(want-m.yaw),r=cl(d*o.tr,-o.tm,o.tm);m.yaw+=cl(r*dt,-Math.abs(d),Math.abs(d));m.tr=r;}
/* nobody stands like a tin soldier: at rest each man faces a little his own way, and now and then looks round. Gone the moment he moves, fights or holds a shield line */
const look=(m,on,k,dt,t)=>{let L=0;if(on&&m.sp<.3&&!(m.kd>0)){const a=t*(.16+.10*m.lag)+m.idl*37,g=Math.sin(a)*Math.sin(a*.37+m.lag*9);L=((m.idl-.5)*.42+(Math.abs(g)>.62?Math.sign(g)*(Math.abs(g)-.62)*1.9:0))*k;}m.lk=(m.lk||0)+(L-(m.lk||0))*Math.min(1,dt*(on?1.8:8));return m.lk;};
const tint=new T.Color();const setT=(side,kind,k)=>{const t=TINT[side];tint.setHex(t[kind]||t.d);tint.r*=k;tint.g*=k;tint.b*=k*(.96+.08*k);return tint;};
const KM={rifle:'rifle',para:'assault',escort:'rifle',assault:'assault',mortar:'crew',sniper:'sniper',rocket:'rocket',sapper:'sapper',flame:'flame',crew:'crew',cav:'cav'};
const key=(k,s)=>k==='sniper'?k:k+s;
/* ---------- ridden down ----------
   Horses (and elephants) at speed bowl men over: thrown, stunned on the ground, then up and back to their place. The dead are thrown further. */
H.riders=[];H.ridOld=[];H.tramp={};H.onKnock=null;
H.rideHit=(id,hx,hz,p)=>{H.tramp[id]={t:performance.now(),hx,hz,p};};
const NR=[];const nearR=u=>{NR.length=0;for(const r of H.ridOld)if(r[4]!==u.side){const d=(r[0]-u.x)**2+(r[1]-u.z)**2;if(d<81)NR.push(r);}return NR.length;};
const knock=(m,nr,dt,brace)=>{m.kc=Math.max(0,(m.kc||0)-dt);if(m.kd>0){m.kd-=dt;m.ky+=m.kv*dt;m.kv-=13*dt;if(m.ky<=0){if(m.kv<-1.5&&!m.kl){m.kl=1;if(H.onKnock)H.onKnock(m.x,m.z,0);}m.ky=0;m.kv=m.kv<-3?-m.kv*.22:0;const f=Math.exp(-dt*6);m.vx*=f;m.vz*=f;}m.x+=m.vx*dt;m.z+=m.vz*dt;m.yaw+=m.ks*dt*(m.ky>0?1:.1);m.sp=0;if(m.kd<=0){m.kd=0;m.ky=0;m.kc=2.2;m.vx=m.vz=0;}return true;}
 if(!nr||m.kc>0||isNaN(m.x))return false;for(const r of NR){const dx=m.x-r[0],dz=m.z-r[1],d2=dx*dx+dz*dz,R0=r[5];if(d2>R0*R0)continue;const sp=HY(r[2],r[3])||1,hx=r[2]/sp,hz=r[3]/sp,sd=dx*hz-dz*hx>0?1:-1,q=Math.random();if(brace||q>.82){m.vx+=hz*sd*2.6+hx;m.vz+=-hx*sd*2.6+hz;m.kc=.7;m.hit=1;return false;}
  const f=(3.2+Math.random()*3)*Math.min(1.25,sp/8);m.vx=hx*f+hz*sd*(1.2+Math.random()*1.8);m.vz=hz*f-hx*sd*(1.2+Math.random()*1.8);m.kv=2.4+Math.random()*2.2*Math.min(1.3,sp/8);m.ky=.02;m.kl=0;m.kd=1.35+Math.random()*.8;m.ks=(Math.random()-.5)*5;m.an.play('die'+(Math.random()*5|0),.08,.08,true);if(H.onKnock)H.onKnock(m.x,m.z,1);return true;}return false;};
const downed=(m,idle)=>{if(m.kd>0){if(m.kd<.5&&m.an.c!==idle)m.an.play(idle,.42,0);return true;}return false;};
/* a squad that is losing men shows it: for every half a man's worth of health lost, somebody takes a blow */
const hurt=(u,v,men,show)=>{const per=u.max/v.slots.length*.5;if(v.hl===undefined||u.hp>v.hl||v.hl-u.hp>per*6)v.hl=u.hp;while(v.hl-u.hp>per){v.hl-=per;let m=null;for(let k=0;k<5;k++){m=men[Math.random()*show|0];if(m&&m.foe&&m.fd<2.4)break;}if(m&&!(m.hit>0)&&!(m.kd>0)){m.hit=1;m.hs=performance.now();}}};
/* ---------- man against man ----------
   Each man in a hand-to-hand fight picks an opponent, turns to him, keeps a sword's length away and strikes at him; the opponent blocks it or takes it.
   The man who was just struck is the one who falls, and somebody from behind steps up into his place. Looks only: who wins is still decided by the squads. */
let FG=new Map(),FN=[];H.onBlow=null;const DUEL=4;
const enlist=(m,side)=>{m.sd=side;FN.push(m);};
const muster=()=>{FG.clear();for(const m of FN){const k=Math.floor(m.x/DUEL)*4096+Math.floor(m.z/DUEL),l=FG.get(k);if(l)l.push(m);else FG.set(k,[m]);}FN=[];};
const foeOf=(m,side,dt,gap)=>{let e=m.foe;if(e&&(isNaN(e.x)||e.kd>0||e.sd===side||HY(e.x-m.x,e.z-m.z)>DUEL*1.15))e=m.foe=null;
 if((m.fs=(m.fs||0)-dt)<=0){m.fs=.22+m.lag*.2;const a=Math.floor(m.x/DUEL),b=Math.floor(m.z/DUEL);let bd=e?HY(e.x-m.x,e.z-m.z)-.55:DUEL;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=FG.get((a+i)*4096+b+j);if(l)for(const o of l)if(o.sd!==side&&!(o.kd>0)){const d=HY(o.x-m.x,o.z-m.z)+(o.foe&&o.foe!==m?.35:0);if(d<bd){bd=d;e=o;}}}m.foe=e||null;}
 if(!e){m.fd=99;return null;}const dx=e.x-m.x,dz=e.z-m.z,d=m.fd=HY(dx,dz)||.01;if(e.fm==='horse'||m.fm==='horse')gap+=.35;if(d<gap){const k=Math.min((gap-d)*.5,dt*1.6),nx=d>.02?dx/d:Math.sin(m.lag*6.28),nz=d>.02?dz/d:Math.cos(m.lag*6.28);m.x-=nx*k;m.z-=nz*k;const vn=m.vx*nx+m.vz*nz;if(vn>0){m.vx-=vn*nx;m.vz-=vn*nz;}}return e;};
/* when each attack lands, in seconds from its start (measured on the blade's path) */
const LAND={sslash:.42,scut:.60,sca:.22,scb:.25,scc:.62,sbash:.16,stab:.38,stab2:.38,rcut1:.40,rcut2:.21,rcut3:.62};
const strike=(m,an)=>{const t=LAND[an.c];if(t===undefined)return;if(an.t<t-.13){m.bl=0;return;}if(m.bl)return;m.bl=1;const e=m.foe;if(!e||m.fd>2.5||e.kd>0)return;const mid=LAND[e.an.c]!==undefined&&!e.bl,q=Math.random(),wall=e.fm==='shield';let took=0;
 if(!HITS.has(e.an.c)&&(!mid||q<.4)){took=Math.random()<(wall?.36:.7)?2:1;e.re=took===2?(wall?(an.c==='sbash'?'sknock':pick(['shit','shit2'])):e.fm==='shieldless'?'ghit':HIT[e.fm]?pick(HIT[e.fm]):0):(wall?(Math.random()<.7?'sblock':'sguard'):0);if(an.c==='sbash'&&e.re==='sknock'&&Math.random()<.6)e.re='shit2';if(took===2)e.hs=performance.now();}
 if(H.onBlow)H.onBlow((m.x+e.x)/2,(m.z+e.z)/2,took===1&&wall?0:took===2?1:2);};
/* who falls: the man last struck if there is one, else anyone but the standard bearer. He changes places with the last man, who then walks up to fill the gap */
const unlucky=(men,show,n,keep)=>{const now=performance.now();for(let i=show;i<n;i++){let b=-1,t=now-1600;for(let j=keep;j<show;j++){const h=men[j].hs||0;if(h>t&&!isNaN(men[j].x)){t=h;b=j;}}if(b<0&&show-keep>1&&Math.random()<.6)b=keep+(Math.random()*(show-keep)|0);if(b>=0){const q=men[b];men[b]=men[i];men[i]=q;}}};
/* one blow after another, never the same twice running, with a breath between them */
const pick=(L,not)=>{let k=L[Math.random()*L.length|0];if(k===not)k=L[(L.indexOf(k)+1)%L.length];return k;};
const swing=(m,an,L,rest,dt,again)=>{const far=m.foe&&m.fd>2.35;strike(m,an);if(L.includes(an.c)){if(an.done()){m.last=an.c;m.w=.15+Math.random()*.8;an.play(!far&&Math.random()<again?pick(L,an.c):rest[Math.random()*rest.length|0],.18,0,true);}}
 else if(!rest.includes(an.c)){an.play(rest[0],.2,m.lag);m.w=m.lag*.6;}else if((m.w=(m.w===undefined?m.lag*.8:m.w)-dt)<=0&&!far)an.play(pick(L,m.last),.13,0,true);else if(an.done()&&an.once)an.play(rest[0]===an.c?rest[1]||rest[0]:rest[0],.2,0,true);return 1.05+m.lag*.25;};
const RCUT=['rcut1','rcut2','rcut3'];const CUT=['sslash','scut','sca','scb','scc','sbash'],GUARD=['sidle','sguard','sidle'],STAB=['stab','stab2'],STAB1=['stab'],AIM=['aim'];
const HIT={shield:['shit','shit2','sblock','sguard','shit2','sblock','shit','sknock'],jav:['jhit'],bow:['bhit'],gun:['ghit','ghit2'],xbow:['ghit','ghit2']},HITW=['ghit','ghit2'],HITS=new Set(['shit','shit2','sblock','sknock','sguard','jhit','bhit','ghit','ghit2','hit']);
const CHEER=m=>m.lag<.3?'cheer':m.lag<.62?'cheer2':'cheer3';
H.flags=[];
/** draw one infantry squad. A gives the game's own slot, height and clock functions. */
H.squad=(u,v,dt,A)=>{const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),k=KM[u.type]||'rifle',tr=u.tr&&!u.moving?u.tr:null,rot=tr?Math.atan2(tr.nx,tr.nz):v.rot,face=u.firing?u.face:rot,men=v.men||(v.men=[]);while(men.length<n)men.push(man(men.length));
 if(v.px===undefined||HY(u.x-v.px,u.z-v.pz)>5){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*10);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown){unlucky(men,show,v.shown,1);for(let i=show;i<v.shown;i++)H.fell(men[i],u,k,A,v);}v.shown=show;
 const mel=u.firing&&u.tgt&&(k==='rifle')&&(()=>{const e=A.by.get(u.tgt);return e&&HY(e.x-u.x,e.z-u.z)<4.4;})(),T0=A.clock,low=tr?.42:0;let vr=-1,vol=false;if(u.firing&&!u.moving&&!mel&&(k==='rifle'||k==='assault')){vr=Math.floor(T0*(k==='rifle'?.85:1.5)+u.id*.37)%2;if(v.vr!==vr){v.vr=vr;vol=true;}}else v.vr=-1;
 hurt(u,v,men,show);const svx=HY(v.svx,v.svz)<.06?0:v.svx,svz=svx===0&&HY(v.svx,v.svz)<.06?0:v.svz,P=pool(key(k,u.side)),c=Math.cos(rot),s=Math.sin(rot);
 const nr=nearR(u);for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,tr),jx=tr?0:m.jx,jz=tr?0:m.jz,tx=p[0]+jx*c+jz*s,tz=p[1]-jx*s+jz*c;const foe=mel?foeOf(m,u.side,dt,1.25*SC):m.foe=null;m.fm='gun';if(k==='rifle'&&!(m.kd>0)&&!isNaN(m.x)&&u.firing)enlist(m,u.side);const go=foe?cl(m.fd-1.55*SC,0,1.2)/m.fd:0;if(!knock(m,nr,dt,tr||u.form==='square'))steer(m,tx+(foe?(foe.x-m.x)*go:0),tz+(foe?(foe.z-m.z)*go:0),svx,svz,foe?Math.atan2(foe.x-m.x,foe.z-m.z):face,dt,ST1);if(!tr)avoid(m,.34,dt);
  const front=i<v.cols,an=m.an,chq=H.cheerK?H.cheerK(u):0;let rate=1;m.hit=Math.max(0,m.hit-dt);
  if(downed(m,'idle')){}else if(m.sp>(an.c==='run'?2.5:3.0)){an.play('run',.22,an.c==='walk'?an.t*.6:m.lag);rate=m.sp/RS*clips.run[1]/clips.run[2];}
  else if(m.sp>(an.c==='walk'?.20:.42)){an.play('walk',.2,an.c==='run'?an.t*1.6:m.lag*1.2);rate=Math.max(.35,m.sp/WS*clips.walk[1]/clips.walk[2]);}
  else if(chq>.12&&!u.firing&&m.lag<.93){an.play(CHEER(m),.22,m.lag*1.7);rate=.85+m.lag*.4;}
  else if(m.re){if(an.set[m.re])an.play(m.re,.07,0,true);m.re=0;}
  else if(HITS.has(an.c)&&!an.done()){}
  else if(m.hit>.6&&!tr&&k!=='crew'){m.hit=.6;an.play(pick(HITW,an.c),.08,0,true);}
  else if(mel)rate=swing(m,an,STAB1,AIM,dt,0)+.1;
  else if(k==='crew'){an.play(i===0||u.firing?'work':'idle2',.35,m.lag*6);}
  else if(m.thr>0){m.thr-=dt;if(an.c!=='throw')an.play('throw',.12,0,true);rate=1.25;}
  else if(k==='sapper'&&u.firing)an.play('throw',.2,m.lag);
  else if(u.firing||(k==='sniper'&&u.still>3)||(u.dug&&A.alert)||u.brc>A.now&&k!=='sapper'){const kn=(front&&!tr&&k!=='flame'&&k!=='rocket'&&v.cols>1)||k==='sniper',act=kn?'kaim':'aim';if(vol&&front===(vr===0))m.shot=.02+m.lag*.24;
   if(m.shot>0&&(m.shot-=dt)<=0){m.shot=0;m.f=1;m.rl=k==='rifle'?.5+m.lag*.25:0;if(A.muz&&Math.random()<.8)A.muz(m.x+Math.sin(face)*1.05*SC+Math.cos(face)*.1,A.gy(m.x,m.z)-low+(kn?1.02:1.42)*SC,m.z+Math.cos(face)*1.05*SC-Math.sin(face)*.1,face,k);}
   if(m.rl>0&&(m.rl-=dt)<=0&&!kn&&k==='rifle')an.play('reload',.18,.15,true);if(!(an.c==='reload'&&!an.done()))an.play(act,.22,m.lag);}
  else if((an.c!=='idle'&&an.c!=='idle2'&&an.c!=='gidle')||an.t>7+m.lag*6){const q=Math.random(),go=q<.16&&k!=='flame'?'idle2':q>.55?'gidle':'idle';if(go===an.c)an.t%=clips[go][1]/clips[go][2];else an.play(go,.4,m.lag*5);}
  an.tick(dt,rate);m.f=Math.max(0,m.f-dt*7);const y=A.gy(m.x,m.z)-low+(m.kd>0?m.ky:0)+(chq>0&&m.sp<.8?Math.abs(Math.sin(performance.now()*.006+m.lag*6))*.10*chq:0),gain=m.sp>.3?cl(m.sp*.025,0,.10):0,lq=lod(m.x,y,m.z);shade(m.x,y,m.z,.62*SC);P.put(lq,m.x,y,m.z,m.yaw+look(m,!u.firing&&!u.moving&&!(chq>.1)&&k!=='crew'&&!(k==='sniper'&&u.still>3)&&!(u.dug&&A.alert),tr?.6:1,dt,T0),an.pose(),SC*m.s,setT(u.side,k,m.tn),gain-m.f*.07+(m.hit>0?-.18*m.hit:0));
  if(i===0&&v.flag&&!u.rout&&!tr)H.flags.push([m.x,y,m.z,m.yaw,u.side]);}};
/* ---------- Roman, medieval and Napoleonic foot ----------
   E: {k: mesh, fam: how he fights, hue: team colour, flag, vol: seconds between volleys on the battle clock, q: where this company is in its volley} */
const FAM={shield:['sidle','swalk','srun'],jav:['jidle','jwalk','jrun'],bow:['bidle','bwalk','brun'],gun:['idle','walk','run'],xbow:['idle','walk','run'],crew:['idle2','swalk','srun']};
H.foot=(u,v,dt,A,E)=>{const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),rot=v.rot,men=v.men||(v.men=[]);while(men.length<n){const m=man(men.length);m.an=new Anim(eclips);m.an.c=FAM[E.fam][0];men.push(m);}
 if(v.px===undefined||HY(u.x-v.px,u.z-v.pz)>5){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*10);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown){unlucky(men,show,v.shown,E.flag?1:0);for(let i=show;i<v.shown;i++)H.fell(men[i],u,'foot',A,v,E);}v.shown=show;const fir=u.firing&&!u.moving,brace=!fir&&!u.moving&&u.brc>A.now,quiet=HY(v.svx,v.svz)<.06,svx=quiet?0:v.svx,svz=quiet?0:v.svz,P=pool(E.k),c=Math.cos(rot),s=Math.sin(rot),F=FAM[E.fam],base=tint0.copy(eHue(E.hue)),loose=E.fam==='jav'||E.k.includes('skirm');if(v.fz===undefined||v.fzn!==n){v.fzn=n;v.fz=-1e9;for(const p of v.slots)v.fz=Math.max(v.fz,p[1]);}
 hurt(u,v,men,show);const wall=u.tr&&!u.moving?{w:u.tr}:null;const T0=A.clock,ch=H.cheerK?H.cheerK(u):0,nr=nearR(u),duel=fir&&(E.fam==='shield'||E.mel);for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,wall),k=wall?.18:loose?1.6:.55,jx=m.jx*k,jz=m.jz*k;const foe=duel&&!(m.kd>0)?foeOf(m,u.side,dt,1.15*SC):m.foe=null;m.fm=E.fam;if(!(m.kd>0)&&!isNaN(m.x))enlist(m,u.side);const go=foe&&!(E.flag&&i===0)?cl(m.fd-1.5*SC,0,wall?.5:Math.abs(v.slots[i][1]-v.fz)<.2?2.0:.9)/m.fd:0;if(!knock(m,nr,dt,u.form==='square'))steer(m,p[0]+jx*c+jz*s+(foe?(foe.x-m.x)*go:0),p[1]-jx*s+jz*c+(foe?(foe.z-m.z)*go:0),svx,svz,foe?Math.atan2(foe.x-m.x,foe.z-m.z):fir&&!wall&&u.form!=='square'?rot+cl(wrap(u.face-rot),-1.1,1.1):rot,dt,ST1);if(!wall)avoid(m,.34,dt);
  const an=m.an,front=Math.abs(v.slots[i][1]-v.fz)<.2,bearer=E.flag&&i===0;let rate=1;m.hit=Math.max(0,m.hit-dt);
  if(downed(m,F[0])){}else if(m.sp>(an.c===F[2]?2.5:3.0)){an.play(F[2],.22,m.lag);const K=eclips[F[2]],st=F[2]==='run'?RS:2.75*SC;rate=m.sp/st*K[1]/K[2];}
  else if(m.sp>(an.c===F[1]?.20:.42)){an.play(F[1],.2,m.lag*1.2);const K=eclips[F[1]],st=F[1]==='walk'?WS:1.38*SC;rate=Math.max(.35,m.sp/st*K[1]/K[2]);}
  else if(ch>.12&&!bearer&&!fir&&m.lag<.94){an.play(CHEER(m),.22,m.lag*1.7);rate=.85+m.lag*.4;}
  else if(m.re){if(an.set[m.re]&&!bearer)an.play(m.re,.07,0,true);m.re=0;}
  else if(HITS.has(an.c)&&!an.done())rate=an.c==='sknock'?.6:1;
  else if(m.hit>.6&&!bearer&&HIT[E.fam]&&an.c!=='bdraw'&&an.c!=='jthrow'){m.hit=.6;an.play(pick(HIT[E.fam],an.c),.08,0,true);}
  else if(brace&&!bearer&&(E.fam==='shield'||E.fam==='gun'||E.fam==='xbow')){an.play(E.fam==='shield'?(m.lag<.75?'sguard':'sidle'):front?'kaim':'aim',.16,m.lag*.6);}
  else if(bearer||!fir){const id=F[0]==='idle'&&m.idl>.55?'gidle':F[0];if(E.fam==='crew')an.play(i%2?'work':'idle2',.35,m.lag*6);else{an.play(id,.35,m.lag*5);}}
  else if(E.fam==='shield'){const act=m.foe?m.fd<2.9:front&&(i<7||m.lag>.6);if(!act)an.play('sidle',.25,m.lag*2);else rate=swing(m,an,CUT,GUARD,dt,.4);}
  else if(E.fam==='jav'){if(an.c==='jthrow'){if(an.done())an.play('jidle',.25,m.lag);}else{if(an.c!=='jidle')an.play('jidle',.25,m.lag);if((m.w=(m.w===undefined?m.lag*2.4:m.w)-dt)<=0){m.w=3.4+Math.random()*1.6;an.play('jthrow',.2,0,true);}}}
  else if(E.fam==='bow'){const q=E.q===undefined?.5:(E.q+(m.lag-.5)*.03+1)%1,left=(1-q)*E.vol;if(q<.12){if(an.c==='bdraw'||an.c!=='bloose')an.play('bloose',.05,0,true);}else if(left<2.05){if(an.c!=='bdraw')an.play('bdraw',.25,Math.max(0,1.95-left),true);}else if(an.c!=='bloose'||an.done())an.play('bidle',.3,m.lag*3);}
  else if(E.fam==='xbow'){const q=((E.q||0)+(m.lag-.5)*.06+1)%1;an.play(q<.12||q>.62?'aim':'reload',.28,q<.12||q>.62?m.lag:0);}
  else if(E.fam==='gun'){if(E.mel)rate=swing(m,an,STAB,AIM,dt,.3)+.05;else{const q=loose?((T0+m.lag*3.6)%3.6)/3.6:((E.q||0)+(m.lag-.5)*.05+1)%1,up=q<.10||q>.74;if(up&&q<.1&&m.lq>.5)m.f=1;m.lq=q;an.play(up?(front&&!loose?'kaim':'aim'):'reload',.26,up?m.lag:.1);}}
  else if(E.fam==='crew')an.play(i===0||m.lag>.3?'work':'idle2',.35,m.lag*6);
  an.tick(dt,rate);m.f=Math.max(0,m.f-dt*6);const y=A.gy(m.x,m.z)+(m.kd>0?m.ky:0)+(ch>0&&m.sp<.8&&!(m.kd>0)?Math.abs(Math.sin(performance.now()*.006+m.lag*6))*.10*ch:0),lq=lod(m.x,y,m.z);shade(m.x,y,m.z,.62*SC);P.put(lq,m.x,y,m.z,m.yaw+look(m,!fir&&!u.moving&&!(ch>.1),bearer?.4:E.fam==='shield'?.55:E.fam==='crew'?0:1,dt,T0),an.pose(),SC*m.s,tint.copy(base).multiplyScalar(m.tn),(m.sp>.3?cl(m.sp*.025,0,.10):0)-m.f*.07+(m.hit>0?-.18*m.hit:0));
  if(bearer&&!u.rout)H.flags.push([m.x,y,m.z,m.yaw,u.side]);if(A.torch&&i===(E.flag?1:0)&&E.fam!=='crew')A.torch(m.x-Math.cos(m.yaw)*.34,y,m.z+Math.sin(m.yaw)*.34);}};
H.fellAll=(u,v,A,E)=>{if(!v.men)return;if(u.type==='cav'){for(let i=0;i<v.shown;i++)H.fellHorse(u,v,i,A,E);return;}for(let i=0;i<v.shown;i++)H.fell(v.men[i],u,'foot',A,v,E);};
const tint0=new T.Color();
H.hitSquad=(v)=>{if(!v||!v.men)return;const n=v.shown||1;for(let k=0;k<2;k++){const m=v.men[Math.random()*n|0];if(m)m.hit=1;}};
/** a man goes down where he stood: a falling clip, then the body stays a while and sinks */
H.fell=(m,u,k,A,v,E)=>{if(!m||isNaN(m.x))return;const a=new Anim(E?eclips:clips);a.c='die'+(Math.random()*5|0);if(a.set[m.an.c]){a.p=m.an.c;a.pt=m.an.t;a.b=1;a.bd=.16;}a.t=.06;a.once=true;const q=H.tramp[u.id],th=q&&performance.now()-q.t<600?q:null,tf=th?3+Math.random()*4.5:0;corpses.push({kv:th?2.4+Math.random()*2.6:0,ky:0,x:m.x,z:m.z,vx:th?th.hx*tf+(Math.random()-.5)*3:m.vx*.6,vz:th?th.hz*tf+(Math.random()-.5)*3:m.vz*.6,yaw:m.yaw+(Math.random()-.5)*.5,an:a,k:E?E.k:key(k,u.side),hue:E&&E.hue,side:u.side,kind:k,s:m.s,tn:m.tn*.92,t:0,life:H.coarse?26+Math.random()*16:70+Math.random()*40});if(corpses.length>(H.coarse?60:230))corpses.shift();m.x=NaN;};
H.shade=(x,y,z,r)=>shade(x,y,z,r);
/** one man riding on something, placed by whoever carries him */
H.figure=(m,k,clip,once,dt,x,y,z,yaw,hue,pitch)=>{if(!mesh[k])return;const a=m.an||(m.an=new Anim(eclips));if(a.c!==clip)a.play(clip,clip==='bloose'?.05:.22,once?0:(m.lag||0)*3,once);a.tick(dt);P1=pool(k);P1.put(lod(x,y,z),x,y,z,yaw,a.pose(),SC0*.92,tint.copy(eHue(hue)).multiplyScalar(1.15+.2*(m.lag||.5)),pitch||0);};let P1=null;
H.throwMan=(m,k,hue,d,nx,nz)=>{const a=new Anim(eclips);a.c='die'+(Math.random()*5|0);a.p=m.an?m.an.c:null;a.pt=0;a.b=a.p?1:0;a.bd=.2;a.t=.05;a.once=true;const f=2.5+Math.random()*2;corpses.push({kv:.6,ky:Math.max(.1,m.y-H.gyA(m.x,m.z)),x:m.x,z:m.z,vx:nx*f,vz:nz*f,yaw:Math.random()*6,an:a,k,hue,side:d.side,kind:'foot',s:.95,tn:.9,t:0,life:80});};
/* an elephant is something to turn to and strike at, like any man */
const eleP={};H.eleMark=(u,x,z,fx,fz,US)=>{const L=eleP[u.id]||(eleP[u.id]=[[0,2.1],[-.5,.9],[.5,.9],[-.5,-.6],[.5,-.6]].map(o=>({o,x:0,z:0,sd:u.side,fm:'horse',lag:.5,an:{c:'',t:0},kd:0})));for(const m of L){m.sd=u.side;m.x=x+(fz*m.o[0]+fx*m.o[1])*US;m.z=z+(-fx*m.o[0]+fz*m.o[1])*US;FN.push(m);}};
/* ---------- cavalry ---------- */
H.fellHorse=(u,v,i,A,E)=>{const m=v.men[i];if(!m||isNaN(m.x))return;const a=new Anim(hclips);a.c='die';a.p=m.an.c;a.pt=m.an.t;a.b=1;a.bd=.2;a.once=true;corpses.push({horse:1,x:m.x,z:m.z,vx:m.vx*.7,vz:m.vz*.7,yaw:m.yaw,an:a,s:m.s,coat:COAT[(u.id+i)%5],tn:m.tn,t:0,life:H.coarse?30:95});H.fell({...m,an:new Anim(E?eclips:clips),x:m.x+Math.cos(m.yaw)*.8,z:m.z-Math.sin(m.yaw)*.8},u,'cav',A,v,E);m.x=NaN;};
H.horse=(u,v,dt,A,E)=>{horseP=horseP||new Pool(mesh.horse,hT,260);const n=v.slots.length,show=Math.max(1,Math.ceil(u.hp/u.max*n)),rot=v.rot,men=v.men||(v.men=[]);while(men.length<n)men.push(man(0,true));
 if(v.px===undefined||HY(u.x-v.px,u.z-v.pz)>6){v.svx=v.svz=0;}else if(dt>0){const a=Math.min(1,dt*8);v.svx+=((u.x-v.px)/dt-v.svx)*a;v.svz+=((u.z-v.pz)/dt-v.svz)*a;}v.px=u.x;v.pz=u.z;
 if(show<v.shown)for(let i=show;i<v.shown;i++)H.fellHorse(u,v,i,A,E);v.shown=show;
 const fight=u.firing&&!u.moving;for(let i=0;i<show;i++){const m=men[i],p=A.slot(u,v,i,show,rot,null);const foe0=u.firing?foeOf(m,u.side,dt,1.5*SC):m.foe=null,foe=fight?foe0:null;m.fm='horse';m.re=0;if(!isNaN(m.x))enlist(m,u.side);const go=foe?cl(m.fd-2.1*SC,0,1.6)/m.fd:0;steer(m,p[0]+m.jx*1.4+(foe?(foe.x-m.x)*go:0),p[1]+m.jz*1.4+(foe?(foe.z-m.z)*go:0),v.svx,v.svz,foe?Math.atan2(foe.x-m.x,foe.z-m.z):rot,dt,ST0);avoid(m,.6,dt);const an=m.an;let rate=1,g=an.c;
  g=m.sp>(g==='run'?5:5.8)?'run':m.sp>(g==='trot'||g==='run'?2.2:2.7)?'trot':m.sp>(g==='idle'?.5:.25)?'walk':'idle';const act=an.c==='rear'||an.c==='toss'||an.c==='kick'||an.c==='graze';if(g===an.c&&act)g='idle';if(g==='idle'){if(act&&!an.done())g=an.c;else if((m.w=(m.w===undefined||act?1+m.lag*(fight?3:9):m.w)-dt)<=0){m.w=undefined;g=fight?(m.lag>.5?pick(['rear','toss','kick','toss'],m.last):'toss'):u.firing?'toss':pick(['graze','graze','toss'],m.last);m.last=g;}}if(g==='graze'&&(u.firing||A.alert))g='idle';if(g!==an.c)an.play(g,g==='idle'||g==='graze'?.4:.2,g==='idle'||g==='walk'||g==='trot'||g==='run'?m.lag:0,g==='rear'||g==='toss'||g==='kick'||g==='graze');rate=g==='graze'?.55:g==='run'?cl(m.sp/7.4,.6,1.5):g==='trot'?cl(m.sp/3.9,.7,1.4):g==='walk'?cl(m.sp/1.9,.45,1.5):1;an.tick(dt,rate);
  if(m.sp>4&&!isNaN(m.x))H.riders.push([m.x+Math.sin(m.yaw)*.7,m.z+Math.cos(m.yaw)*.7,m.vx,m.vz,u.side,1.25]);const fx=Math.sin(m.yaw),fz=Math.cos(m.yaw),y=A.gy(m.x,m.z),yf=A.gy(m.x+fx*1.1,m.z+fz*1.1),yb=A.gy(m.x-fx*1.1,m.z-fz*1.1),pt=Math.atan2(yb-yf,2.2);m.pit=(m.pit||0)+(pt-(m.pit||0))*Math.min(1,dt*8);const pz=an.pose(),q=lod(m.x,y,m.z),hs=HS*m.s;shade(m.x+fx*.55,y,m.z+fz*.55,.95*HS);shade(m.x-fx*.55,y,m.z-fz*.55,.95*HS);tint.setHex(COAT[(u.id+i)%5]);tint.multiplyScalar(m.tn);if((m.x-cam.x)**2+(y+1.7-cam.y)**2+(m.z-cam.z)**2<52)continue;pair=true;horseP.put(q,m.x,y,m.z,m.yaw,pz,hs,tint,m.pit);
  // rider sits on the animated saddle
  const o=pz[0]*12,sdY=saddle[o+4]*0+saddle[o+5]*sadY+saddle[o+6]*-.1+saddle[o+7],sdZ=saddle[o+8]*0+saddle[o+9]*sadY+saddle[o+10]*-.1+saddle[o+11],sp=Math.atan2(saddle[o+9],saddle[o+5]);m.r=m.r||new Anim(E?eclips:clips);{const hit=fight||u.firing;m.r.lag=m.lag;m.r.foe=m.foe;m.r.fd=(m.fd||99)-.8;m.r.x=m.x;m.r.z=m.z;if(E&&E.lance)m.r.play(hit?'lstab':'lance',.25,m.lag*2);else if(hit)swing(m.r,m.r,RCUT,['mount'],dt,.25);else if(!RCUT.includes(m.r.c)||m.r.done())m.r.play('mount',.25,m.lag*2);}if(E&&E.bard)pool('bard').put(q,m.x,y,m.z,m.yaw,pz,hs,tint.copy(eHue(E.hue)).multiplyScalar(.94+.12*m.lag),m.pit);m.r.tick(dt);
  const seat=.80*SC*m.s;let ry=sdY*hs-seat,rz=sdZ*hs-.02;const cp=Math.cos(m.pit),s2=Math.sin(m.pit);const yy=ry*cp-rz*s2,zz=ry*s2+rz*cp;pool(E?E.k:'cav'+u.side).put(q,m.x+fx*zz,y+yy,m.z+fz*zz,m.yaw,m.r.pose(),SC*m.s,E?tint.copy(eHue(E.hue)).multiplyScalar(m.tn):setT(u.side,'cav',m.tn),m.pit+sp*.5+(g==='run'?.14:0));pair=false;}};
/* ---------- per frame ---------- */
let flagP=null,flagE='';
/* every side's own colours, painted at 512x320: woven cloth, stitched hem, fringe and an emblem */
const FL={};{const h=n=>'#'+n.toString(16).padStart(6,'0'),W=512,Q=320,disc=(x,X,Y,r,c)=>{x.fillStyle=h(c);x.beginPath();x.arc(X,Y,r,0,7);x.fill();},poly=(x,c,...p)=>{x.fillStyle=h(c);x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill();},bg=(x,c)=>{x.fillStyle=h(c);x.fillRect(0,0,W,Q);},
 wreath=(x,X,Y,r,c)=>{for(const s of[-1,1])for(let i=0;i<9;i++){const a=.35+i*.27,px=X+s*Math.sin(a)*r,py=Y+Math.cos(a)*r;for(const t of[-.55,.5]){x.save();x.translate(px,py);x.rotate(-s*(a-Math.PI/2)+s*t+Math.PI/2*(1-s));x.fillStyle=h(c);x.beginPath();x.ellipse(r*.17,0,r*.19,r*.075,0,0,7);x.fill();x.restore();}}},
 star=(x,X,Y,r,n,c,k=.45)=>{const p=[];for(let i=0;i<n*2;i++){const a=i/n*Math.PI-Math.PI/2,q=i%2?r*k:r;p.push([X+Math.cos(a)*q,Y+Math.sin(a)*q]);}poly(x,c,...p);};
 FL.ww=(x,P)=>{if(P){bg(x,0x46552c);x.fillStyle=h(0xd9cf9c);x.fillRect(0,128,W,10);x.fillRect(0,182,W,10);disc(x,200,160,92,0xd9cf9c);disc(x,200,160,82,0x35431f);poly(x,0xd9cf9c,[200,92],[262,206],[138,206]);poly(x,0x35431f,[200,92],[222,132],[208,126],[198,140],[186,124],[178,132]);wreath(x,200,160,66,0xc9a94e);}
  else{bg(x,0xb08a3e);for(const y of[52,146,240]){x.fillStyle=h(0x4a3420);x.fillRect(0,y,W,30);}poly(x,0xe6d6a8,[0,0],[262,160],[0,320]);poly(x,0x4a3420,[0,28],[216,160],[0,292]);poly(x,0xe6d6a8,[44,122],[84,122],[84,104],[104,104],[104,122],[128,122],[128,198],[44,198]);poly(x,0x4a3420,[74,166],[98,166],[98,198],[74,198]);}};
 FL.rome=(x,P)=>{if(P){bg(x,0x8c1a18);wreath(x,256,150,112,0xd2a23c);x.fillStyle=h(0xe2b94e);x.font='bold 84px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SPQR',256,156);x.fillRect(176,206,160,6);}
  else{bg(x,0x3c5a34);x.strokeStyle=h(0xd8b65a);x.lineWidth=17;x.lineCap='round';for(let i=0;i<3;i++){const a=i*2.094-1.57;x.beginPath();for(let t=0;t<=26;t++){const r=8+t*3.1,b=a+t*.155,X=256+Math.cos(b)*r,Y=160+Math.sin(b)*r;t?x.lineTo(X,Y):x.moveTo(X,Y);}x.stroke();}x.lineWidth=9;x.beginPath();x.arc(256,160,112,0,7);x.stroke();}};
 FL.med=(x,P)=>{if(P){bg(x,0x1e3f86);x.fillStyle=h(0xc9a24a);x.fillRect(170,0,72,Q);x.fillRect(0,124,W,72);x.fillStyle=h(0xe9e2cf);x.fillRect(180,0,52,Q);x.fillRect(0,134,W,52);for(const[X,Y]of[[88,62],[88,258],[372,62],[372,258]]){star(x,X,Y,34,4,0xd2aa4a,.32);disc(x,X,Y,9,0xd2aa4a);}}
  else{bg(x,0x8e1d1a);for(let i=0;i<3;i++)poly(x,0xd9ab45,[0,30+i*96],[256,96+i*96],[W,30+i*96],[W,66+i*96],[256,132+i*96],[0,66+i*96]);}};
 FL.nap=(x,P)=>{if(P){[0x1f3576,0xe8e2d2,0xa3231f].forEach((c,i)=>{x.fillStyle=h(c);x.fillRect(i*171,0,172,Q);});wreath(x,256,160,74,0xb98f36);x.fillStyle=h(0xb98f36);x.font='bold 92px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N',256,164);}
  else{bg(x,0x1c2f6b);const d=(w,c)=>{x.strokeStyle=h(c);x.lineWidth=w;x.beginPath();x.moveTo(0,0);x.lineTo(W,Q);x.moveTo(W,0);x.lineTo(0,Q);x.stroke();};d(62,0xe8e2d2);d(22,0xa3231f);x.fillStyle=h(0xe8e2d2);x.fillRect(206,0,100,Q);x.fillRect(0,110,W,100);x.fillStyle=h(0xa3231f);x.fillRect(226,0,60,Q);x.fillRect(0,130,W,60);}};}
function flagArt(side){const cv=document.createElement('canvas');cv.width=512;cv.height=320;const x=cv.getContext('2d');(FL[H.era]||FL.ww)(x,(side==='P')!==!!H.swap);
 // weave, wear and hem
 x.globalAlpha=.10;for(let i=0;i<320;i+=3){x.fillStyle=i%2?'#000':'#fff';x.fillRect(0,i,512,1);}x.globalAlpha=.07;for(let i=0;i<512;i+=3){x.fillStyle='#000';x.fillRect(i,0,1,320);}let s=side==='P'?5:9;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){x.globalAlpha=.05+.05*r();x.fillStyle=r()<.6?'#2a1c10':'#fff4d8';x.beginPath();x.ellipse(r()*512,r()*320,14+r()*60,8+r()*26,r()*3,0,7);x.fill();}
 x.globalAlpha=.30;x.strokeStyle='#1a120a';x.lineWidth=7;x.strokeRect(3,3,506,314);x.globalAlpha=1;x.fillStyle='#b59a5e';x.fillRect(0,0,13,320);if(H.era&&H.era!=='ww'){x.fillStyle='#b8913c';for(let i=0;i<320;i+=7)x.fillRect(496,i,16,5);for(let i=13;i<512;i+=7)x.fillRect(i,305,5,15);}return cv;}
const flF={value:0},flagM=[];function flagMesh(side){const g=new T.PlaneGeometry(1.25,.78,14,4);g.translate(.625,0,0);const t=new T.CanvasTexture(flagArt(side));t.encoding=T.sRGBEncoding;t.anisotropy=8;H.flagT=H.flagT||{};H.flagT[side]=t;const wave=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec2 fuv=gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y);vec4 fT=mapTexelToLinear(texture2D(map,fuv));diffuseColor*=fT;');s.uniforms.hgT=H.U.hgT;s.vertexShader='uniform float hgT;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`vec3 objectNormal;{float q=position.x,ph=0.;
#ifdef USE_INSTANCING
ph=instanceMatrix[3].x+instanceMatrix[3].z;
#endif
float a=q*5.2-hgT*6.5+ph,b=q*9.-hgT*9.+ph;objectNormal=normalize(vec3(-(cos(a)*.676*q+sin(a)*.13+cos(b)*.315*q+sin(b)*.035)*1.25,.12*sin(a),1.));}`).replace('#include <begin_vertex>',`#include <begin_vertex>
{float q=position.x;float ph=0.;
#ifdef USE_INSTANCING
ph=instanceMatrix[3].x+instanceMatrix[3].z;
#endif
transformed.z+=sin(q*5.2-hgT*6.5+ph)*.13*q+sin(q*9.-hgT*9.+ph)*.035*q;transformed.y-=q*q*.09+sin(q*4.-hgT*5.+ph)*.03*q;}`);};
 const m=new T.InstancedMesh(g,H.hook(new T.MeshStandardMaterial({map:t,roughness:.85,side:T.DoubleSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0}),wave),60),pg=new T.CylinderGeometry(.022,.028,2.9,6);pg.translate(0,1.45,0);const pm=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:0x5b4630,roughness:.8}),150);
 /* seen from high up flags are drawn larger to stay readable; their shadows shrink away instead of turning into dark blocks */
 const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});dm.onBeforeCompile=s=>{const f=s.fragmentShader;wave(s);s.fragmentShader=f;s.uniforms.hgFl=flF;s.vertexShader='uniform float hgFl;\n'+s.vertexShader.replace('#include <project_vertex>','transformed*=1.-hgFl;\n#include <project_vertex>');};m.customDepthMaterial=dm;if(flagM.length>5)flagM.splice(0,flagM.length-5);flagM.push(m);for(const q of[m,pm]){q.frustumCulled=false;q.castShadow=q.receiveShadow=true;q.count=0;H.x.scene.add(q);}return[m,pm];}
const O=new T.Object3D();O.rotation.order='YXZ';
/* a flag right in front of the lens is taken down */
const lens=(x,y,z,r)=>Math.max(.001,H.ss(r*.72,r,HY(x-cam.x,y-cam.y,z-cam.z)));
H.unitsBegin=()=>{muster();{const t=H.ridOld;H.ridOld=H.riders;H.riders=t;t.length=0;}far=H.ss(42,104,H.camD||60);SC=SC0*(1+.34*far);HS=HS0*(1+.26*far);glow=1+(H.night?.25:.62)*far;shU.value=(H.night?.5:.55)+.25*far;shN=0;cam.copy(H.x.camera.position);flF.value=H.ss(14,36,H.camD||60);H.flags.length=0;for(const f of flagM)f.material.emissiveIntensity=H.night?.045:0;for(const k in pools)pools[k].reset();if(horseP)horseP.reset();};
/** one hidden man of every kind and detail level, so their shaders exist before the battle starts */
H.warmPut=()=>{H.era=H.era0||'ww';for(const k in pools)pools[k].w=0;if(horseP)horseP.w=0;H.unitsBegin();shade(0,-300,0,.01);H.unitsEnd(0,{gy:()=>-400});};
H.unitsEnd=(dt,A)=>{H.gyA=A.gy;if(H.eleDead)H.eleDead(dt,A);shadeDraw();for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;if(c.t>c.life+3){corpses.splice(i,1);continue;}c.an.tick(dt);if(c.kv||c.ky>0){c.ky+=c.kv*dt;c.kv-=13*dt;if(c.ky<=0){c.ky=0;c.kv=0;if(H.onKnock)H.onKnock(c.x,c.z,0);}}const f=Math.exp(-dt*(c.ky>0?.6:3.5));c.x+=c.vx*dt;c.z+=c.vz*dt;c.vx*=f;c.vz*=f;const y=A.gy(c.x,c.z)+(c.ky||0)-(c.t>c.life?(c.t-c.life)*.18:0)+.02,q=Math.min(2,lod(c.x,y,c.z)+(c.t>3?1:0));if(c.horse){tint.setHex(c.coat);tint.multiplyScalar(c.tn);horseP.put(q,c.x,y,c.z,c.yaw,c.an.pose(),HS*c.s,tint,0);}else pool(c.k).put(q,c.x,y,c.z,c.yaw,c.an.pose(),SC*c.s,c.hue!==undefined?tint.copy(eHue(c.hue)).multiplyScalar(c.tn):setT(c.side,c.kind,c.tn),0);}
 for(const k in pools)pools[k].flush();if(horseP)horseP.flush();if(!flagP||flagE!==H.era+(H.swap?'~':'')){if(flagP)for(const k in flagP)for(const m of flagP[k]){H.x.scene.remove(m);m.geometry.dispose();if(m.material.map)m.material.map.dispose();m.material.dispose();}flagM.length=0;flagE=H.era+(H.swap?'~':'');flagP={P:flagMesh('P'),E:flagMesh('E')};}for(const s of['P','E']){const[m,p]=flagP[s];let n=0;for(const f of H.flags)if(f[4]===s&&n<149){const bx=f[0]-Math.sin(f[3])*.28+Math.cos(f[3])*.12,bz=f[2]-Math.cos(f[3])*.28-Math.sin(f[3])*.12;const fk=(1+1.05*far)*lens(bx,f[1]+3,bz,5);O.position.set(bx,f[1]+.7,bz);O.rotation.set(0,0,0);O.scale.setScalar(fk);O.updateMatrix();p.setMatrixAt(n,O.matrix);O.position.y=f[1]+.7+2.45*fk;O.rotation.y=-.7;O.updateMatrix();m.setMatrixAt(n++,O.matrix);}if(H.hq&&H.hq[s]){const q=H.hq[s];O.position.set(q[0],q[1]+3,q[2]);O.rotation.y=-.5;O.scale.setScalar((q[3]||2.1)*lens(q[0],q[1]+3,q[2],17));O.updateMatrix();m.setMatrixAt(n,O.matrix);O.scale.setScalar(.001);O.updateMatrix();p.setMatrixAt(n++,O.matrix);}for(const f of H.poles||[])if(f[3]===s&&n<149){O.position.set(f[0],f[1],f[2]);O.rotation.y=-.5;O.scale.setScalar(f[4]);O.updateMatrix();m.setMatrixAt(n,O.matrix);O.scale.setScalar(.001);O.updateMatrix();p.setMatrixAt(n++,O.matrix);}for(const f of H.dressFlags||[])if(f[4]===s&&n<149){O.position.set(f[0],f[1]+.1,f[2]);O.rotation.y=0;O.scale.set(f[5],f[5],f[5]);O.updateMatrix();p.setMatrixAt(n,O.matrix);O.position.y=f[1]+2.45*f[5];O.rotation.y=-.6;O.updateMatrix();m.setMatrixAt(n++,O.matrix);}m.count=p.count=n;m.visible=p.visible=n>0;m.instanceMatrix.needsUpdate=p.instanceMatrix.needsUpdate=true;}};
})();
