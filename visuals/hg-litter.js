/* High Ground visual engine, part 5: the field remembers. Arrows stay where they fall, the dead leave shields, helmets, rifles and swords behind,
   boots and hooves wear the grass down, and roofs melt away when the camera drops in close. Looks only. */
(()=>{const H=window.HGV,T=window.THREE;if(!H||!H.on)return;const R=Math.random,low=H.coarse,o=new T.Object3D(),col=new T.Color();o.rotation.order='YXZ';
const G={};/* guns are laid on their side; everything rests on what it lies on */
const LIE={rifle:-1.50,musket:-1.50,arq:-1.50};
const geo=(k,f)=>G[k]||(G[k]=(()=>{const b=H.builder();f(b);const g=b.geo(),n=k.replace('+','');if(k!==n){/* the grain runs the length of a stock, never across it */const u=g.attributes.uv,L=g.attributes.aL,w=H.kitL.planks;for(let i=0;i<u.count;i++)if(Math.abs(L.getX(i)-w)<.05)u.setXY(i,.31+u.getY(i)*.35,u.getX(i)*.35);}if(LIE[n])g.rotateZ(LIE[n]);if(LIE[n]||k!==n){g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y,0);}return g;})());
const IRON=0x8e969c,DARK=0x4a5054,WOOD=0x9a7048,GOLD=0xd8a640;
const make={
 arrow:b=>{b.cyl('planks',0xb89666,.0085,.0100,.74,6,0,0,0,Math.PI/2,0,0,.6);for(let i=0;i<3;i++){const a=i*2.094+.5,x=Math.sin(a),y=Math.cos(a);b.box('cloth',i?0xd9d2c2:0xa8362a,.0035,.040,.085,x*.027,y*.027,-.29,0,0,-a);b.box('cloth',i?0xd9d2c2:0xa8362a,.0035,.028,.060,x*.021,y*.021,-.22,0,0,-a);}b.cyl('planks',0x4a3524,.0125,.0100,.022,6,0,0,-.374,Math.PI/2,0,0,.6);},
 kat:b=>{const n=6;for(let i=0;i<n;i++){const u=i/n,z=.18+u*.74;b.box('paint',0xd8dce0,.034,.012,.13,Math.sin(u*1.2)*.05,.05,z,0,.06+u*.07,0);}b.cyl('paint',0x2a2622,.05,.05,.014,10,0,.05,.14,Math.PI/2,0,0);b.box('hessian',0x23242a,.036,.03,.28,0,.05,-.01,0,0,0);},
 jin:b=>{b.cyl('paint',0xffffff,.30,.02,.13,18,0,.08,0,.16,0,.1);},
 yar:b=>{b.cyl('planks',0x2a1c16,.017,.017,3.1,6,0,.05,0,Math.PI/2,0,0);b.box('paint',0xd8dce0,.034,.014,.26,0,.05,1.66,0,0,0);b.cyl('hessian',0xe8e0cc,.021,.021,.18,6,0,.05,1.42,Math.PI/2,0,0);},
 arq:b=>{b.box('planks',0x5a3422,.05,.05,.95,0,.06,0);b.cyl('paint',0x3a3a3e,.017,.017,1.05,8,0,.095,.08,Math.PI/2,0,0);b.box('planks',0x5a3422,.055,.10,.20,0,.04,-.42,.3,0,0);b.box('paint',0xc9a24a,.02,.03,.10,.035,.09,-.18);},
 kab:b=>{b.cyl('paint',0x2a2b30,.15,.05,.13,14,0,.10,0,.5,0,.2);b.cyl('paint',0xffffff,.24,.15,.10,14,0,.05,-.05,.5,0,.2);for(const s of[-1,1])b.box('paint',0xe0b04a,.02,.012,.17,s*.07,.17,.13,-.6,s*.5,0);},
 scutum:b=>{for(let i=0;i<5;i++){const a=(i-2)*.24;b.box('paint',0xffffff,.17,.05,1.15,Math.sin(a)*.72,.05+(Math.cos(a)-.88)*.62,0,0,0,-a);}b.cyl('paint',GOLD,.13,.09,.09,10,0,.17,0);b.box('paint',GOLD,.05,.03,.9,0,.16,0);},
 round:b=>{b.cyl('paint',0xffffff,.44,.42,.06,14,0,.05,0);b.cyl('paint',IRON,.13,.06,.1,10,0,.12,0);b.cyl('paint',IRON,.46,.46,.03,14,0,.03,0,0,0,0,.3,false);},
 kite:b=>{const W=t=>t<.34?.30*Math.sqrt(1-Math.pow(1-t/.34,2)*.72):.30*Math.pow(1-(t-.34)/.66,.72),Y=(x)=>.12-x*x*.62,Z=t=>-.56+t*1.18,N=9;/* a curved shield lying face up: painted face, pale cross, raw wooden rim */
  for(let k=0;k<N;k++){const t0=k/N,t1=(k+1)/N,a=W(t0),c=W(t1),z0=Z(t0),z1=Z(t1);for(let i=0;i<4;i++){const u=i/2-1,v=(i+1)/2-1;b.quad([a*u,Y(a*u),z0],[c*u,Y(c*u),z1],[c*v,Y(c*v),z1],[a*v,Y(a*v),z0],'paint',0xffffff,.3);b.quad([a*v,Y(a*v)-.02,z0],[c*v,Y(c*v)-.02,z1],[c*u,Y(c*u)-.02,z1],[a*u,Y(a*u)-.02,z0],'planks',0x7a5a3a,.8);}
   for(const s of[-1,1]){const L=Math.hypot(c-a,z1-z0);b.box('leather',0x4a3222,.035,.05,L+.02,s*(a+c)/2,Y((a+c)/2)-.005,(z0+z1)/2,0,s*Math.atan2(c-a,z1-z0),0);}}
  b.box('paint',0xf4efe0,.075,.012,.98,0,.124,-.03);for(const s of[-1,1])b.box('paint',0xf4efe0,.24,.012,.085,s*.135,.112,-.2,0,0,-s*.17);},
 sword:b=>{b.box('paint',0xb9c0c6,.07,.02,.72,0,.03,.12);b.box('paint',GOLD,.24,.04,.05,0,.035,-.26);b.box('leather',0x5a3a26,.05,.05,.17,0,.035,-.37);},
 spear:b=>{b.cyl('planks',WOOD,.022,.022,2.1,6,0,.03,0,Math.PI/2,0,0);b.box('paint',IRON,.08,.02,.24,0,.03,1.14);},
 helm:b=>{b.cyl('paint',IRON,.2,.17,.12,12,0,.06,0);b.cyl('paint',IRON,.17,.06,.13,12,0,.18,0);b.box('paint',GOLD,.42,.02,.42,0,.02,0);},
 greathelm:b=>{b.cyl('paint',IRON,.19,.17,.3,12,0,.15,0);b.box('paint',DARK,.03,.05,.3,.18,.18,0);},
 shako:b=>{b.cyl('leather',0x2a2a30,.16,.2,.3,12,0,.15,0);b.box('paint',GOLD,.14,.12,.03,0,.15,.19);b.box('leather',0x202024,.26,.02,.14,0,.02,.22);},
 glad:b=>make.sword(b),packw:b=>make.pack(b),
 musket:b=>{b.box('planks',WOOD,.06,.07,.9,0,.04,-.22);b.box('paint',DARK,.035,.035,1.1,0,.06,.28);b.box('planks',WOOD,.06,.13,.26,0,.03,-.72);b.box('paint',IRON,.02,.02,.4,0,.06,1);},
 rifle:b=>{b.box('planks',WOOD,.06,.07,.72,0,.04,-.08);b.box('paint',DARK,.032,.032,.62,0,.06,.4);b.box('planks',WOOD,.06,.13,.24,0,.03,-.5);b.box('paint',DARK,.05,.05,.2,0,.09,-.08);},
 tin:b=>{b.cyl('paint',0xffffff,.27,.2,.06,12,0,.03,0);b.cyl('paint',0xffffff,.19,.09,.16,12,0,.13,0);},
 pack:b=>{b.box('leather',0x4a3a26,.4,.16,.32,0,.08,0);b.box('leather',0x5c4830,.36,.07,.28,0,.19,0);b.box('leather',0x2e2418,.05,.02,.34,-.1,.235,0);b.box('leather',0x2e2418,.05,.02,.34,.1,.235,0);b.cyl('cloth',0x5a5840,.08,.08,.44,8,0,.13,-.22,0,0,Math.PI/2);}};
/* what each army drops: [thing, colour for your side, colour for theirs] */
/* never a hat: he is still wearing his */const KIT={jp:[['kat'],['jin',0x7a1d18,0x6a4a34],['yar'],['arq']],rome:[['scutum',0x9a2624,0],['round',0,0x4d7a55],['glad'],['spear']],med:[['kite',0x2c4fa8,0x8f2a22],['sword'],['spear']],nap:[['musket'],['pack'],['musket'],['pack']],ww:[['rifle'],['rifle'],['packw']]};
const P={};let mat=null;const pool=(k,n)=>{if(P[k])return P[k];mat=mat||H.kitMat();const m=new T.InstancedMesh(geo(k,make[k]),mat,n);m.castShadow=k!=='arrow';m.receiveShadow=true;m.frustumCulled=false;m.userData.lay=1;m.setColorAt(0,col.set(0xffffff));o.position.set(0,-400,0);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();m.setMatrixAt(0,o.matrix);m.count=1;H.x.scene.add(m);return P[k]={m,n,i:1,c:1};};
/* within a few strides the plain thing on the ground gives way to one you can bend down and look at */
let dirty=0,tk=0;const F={},NF=low?0:22,gone=new T.Matrix4().makeScale(0,0,0);
const fine=k=>{if(F[k]||!NF||!H.dropMake||!H.dropMake[k])return F[k];const m=new T.InstancedMesh(geo(k+'+',H.dropMake[k]),mat,NF);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.visible=false;m.userData.lay=1;m.setColorAt(0,col.set(0xffffff));m.count=0;H.x.scene.add(m);P[k].M=[];return F[k]={m,on:new Set()};};
H.litterNear=c=>{if(++tk%9)return;for(const k in F){const q=P[k],f=F[k];if(!q)continue;const on=[];if(q.c>1)for(let i=1;i<q.c;i++){const M=q.M[i];if(!M)continue;const e=M.elements,d=(e[12]-c.x)**2+(e[13]-c.y)**2+(e[14]-c.z)**2;if(d<150)on.push([d,i]);}if(!on.length&&!f.on.size)continue;on.sort((a,b)=>a[0]-b[0]);on.length=Math.min(on.length,NF);const S=new Set(on.map(a=>a[1]));let same=!dirty&&S.size===f.on.size;if(same)for(const i of S)if(!f.on.has(i))same=false;if(same)continue;for(const i of f.on)if(!S.has(i)&&q.M[i])q.m.setMatrixAt(i,q.M[i]);let n=0;for(const i of S){q.m.setMatrixAt(i,gone);f.m.setMatrixAt(n,q.M[i]);q.m.getColorAt(i,col);f.m.setColorAt(n++,col);}f.on=S;f.m.count=n;f.m.visible=n>0;q.m.instanceMatrix.needsUpdate=f.m.instanceMatrix.needsUpdate=f.m.instanceColor.needsUpdate=true;}dirty=0;};
const put=(k,n,x,y,z,yaw,pitch,roll,s,tint)=>{const q=pool(k,n);o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll);o.scale.setScalar(s);o.updateMatrix();q.m.setMatrixAt(q.i,o.matrix);if(q.M)q.M[q.i]=o.matrix.clone();dirty=1;q.m.setColorAt(q.i,(tint&&tint!==0xffffff?col.set(tint).convertSRGBToLinear():col.set(0xffffff)).multiplyScalar(.82+R()*.3));q.c=Math.max(q.c,q.i+1);q.m.count=q.c;q.i=q.i+1>=q.n?1:q.i+1;q.m.instanceMatrix.needsUpdate=true;q.m.instanceColor.needsUpdate=true;};
/** every pool this era can use exists before the battle starts, so nothing is compiled or allocated in the middle of one */
H.litterReset=era=>{for(const k in P){P[k].i=P[k].c=1;P[k].m.count=1;}for(const k in F){F[k].on.clear();F[k].m.count=0;F[k].m.visible=false;P[k].M=[];}pool('arrow',low?160:520);for(const a of KIT[era]||[]){pool(a[0],low?30:90);fine(a[0]);}};
/** an arrow that has landed: buried a hand deep, at the angle it came down */
H.stick=(x,y,z,dx,dy,dz)=>{const h=Math.hypot(dx,dz)||1;put('arrow',low?160:520,x,y+.2,z,Math.atan2(dx,dz)+(R()-.5)*.2,-Math.atan2(dy,h)*.9+(R()-.5)*.3,0,.92+R()*.16,0);};
/* it lies along the ground, whichever way the ground runs */const rest=(x,z,w)=>{const s=Math.sin(w)*.4,c=Math.cos(w)*.4,y=H.height,cl=v=>Math.max(-.7,Math.min(.7,v));return[-cl(Math.atan2(y(x+s,z+c)-y(x-s,z-c),.8))+(R()-.5)*.05,cl(Math.atan2(y(x+c,z-s)-y(x-c,z+s),.8))+(R()-.5)*.08];};
const drop=(x,z,side)=>{const yaw=R()*6.283;const L=KIT[H.era0]||KIT.ww;let a=L[R()*L.length|0];if(a.length===3&&!a[side==='P'?1:2])a=L[L.length-1-(R()*2|0)];const c=a.length===3?a[side==='P'?1:2]:0;put(a[0],low?30:90,x,H.height(x,z)+.02,z,yaw,...rest(x,z,yaw),1.04,c||0xffffff);};
/** put one down by hand, to look at it */H.litterPut=(k,x,z,yaw)=>{pool(k,low?30:90);fine(k);put(k,low?30:90,x,H.height(x,z)+.02,z,yaw,...rest(x,z,yaw),1.04,0xffffff);};
const f0=H.fell;H.fell=function(m,u){if(m&&!isNaN(m.x)&&u){const n=R()<.62?1:R()<.4?2:0;for(let i=0;i<n;i++){const a=R()*6.283,d=.5+R()*.9;drop(m.x+Math.cos(a)*d,m.z+Math.sin(a)*d,u.side);}}return f0.apply(this,arguments);};
/* wear: marching feet and hooves tread the grass into a track; a line that stands and fights churns the ground under it */
H.wear=(u,v,dt)=>{if(v.wx===undefined){v.wx=u.x;v.wz=u.z;v.wt=0;}const d=Math.hypot(u.x-v.wx,u.z-v.wz),cav=u.type==='cav';if(d>(cav?3.2:2.6)){if(d<9)H.mark(u.x,u.z,Math.atan2(u.x-v.wx,u.z-v.wz),cav?1.9:2.7,cav?2:1.7,2,cav?.34:.24);v.wx=u.x;v.wz=u.z;}
 if(u.firing){v.wt+=dt;if(v.wt>2.6){v.wt=0;H.mark(u.x+(R()-.5)*2,u.z+(R()-.5)*1.4,R()*6.283,2.4,1.9,2,.3);}}};
const ue=H.unitsEnd,cv=new T.Vector3();H.unitsEnd=function(){const r=ue.apply(this,arguments),c=H.x&&H.x.camera;if(c)H.litterNear(c.getWorldPosition(cv));return r;};
})();
