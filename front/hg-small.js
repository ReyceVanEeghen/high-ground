/* High Ground, stepping down into a great battle.
   There the field is drawn for two hundred men to a group, each a third of the size (HGV.mini). Everything the player's own man does is measured in metres: how far he sees, reaches, jumps and strides. So none of it
   is changed. While front/hg-front.js is at work the field is taken as three times as wide (the same thing visuals/hg-units.js does for his men), and whatever it says to the rest of the game is brought back to the size of the field.
   In every other battle all of this stands aside. Original work, no outside source. */
(()=>{'use strict';window.HG_SMALL=K0=>{const H=K0.HGV,cam=K0.camera;let D=0,mine=0;
const N=()=>H.mini||1,on=()=>H.mini&&(D>0||H.nat);
const enter=()=>{if(D++||!H.mini||H.nat)return;const b=K0.battle;if(!b||!H.natAll(1,b.by)){return;}mine=1;const k=1/H.mini;cam.position.multiplyScalar(k);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const u=b.units.find(q=>q.pc);S=u?{u,ix:u.ix,iz:u.iz}:null;};
let S=null;const back=k=>{const M=H.mini,u=k.u;if(u.ix!==k.ix)u.ix*=M;if(u.iz!==k.iz)u.iz*=M;};
const exit=()=>{if(--D||!mine)return;mine=0;const M=H.mini;if(S)back(S);S=null;for(const p of FR){p.x*=M;p.z*=M;}FR.length=0;H.natAll(0);cam.position.multiplyScalar(M);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();};
const FR=[];
/** a place the battle is to remember: worked out in metres, kept in the measure of the field */const place=(x,z)=>{const p={x,z};if(mine)FR.push(p);return p;};
/** in: fn works in metres. out: for as long as fn runs, everything is as the rest of the game knows it */
const nat=fn=>function(){if(!H.mini)return fn.apply(this,arguments);enter();try{return fn.apply(this,arguments);}finally{exit();}};
const out=fn=>{if(!mine)return fn();const d=D;D=1;exit();try{return fn();}finally{D=0;enter();D=d;}};
const conv=(f,ix,self)=>function(){if(!on())return f.apply(self,arguments);const a=Array.from(arguments),M=H.mini;for(const i of ix)if(typeof a[i]==='number')a[i]*=M;return out(()=>f.apply(self,a));};
/* the rest of the game, as he hears it */
const K=Object.create(K0),IX={play:[3,4],voice:[1,2],blow:[0,1],ground:[0,1],arrow:[0,1,2,3,4,5],tracer:[0,1,2,3,4,5],muz:[0,1,2],smoke:[0,1,2,3,5,6,7],powder:[0,1,2,3,5,6,7],tag:[],sync:[],reform:[],retreat:[],refresh:[]};
for(const k in IX)if(typeof K0[k]==='function')Object.defineProperty(K,k,{value:conv(K0[k],IX[k],K0),writable:true});
Object.defineProperty(K,'curH',{value:(x,z)=>{if(!on())return K0.curH(x,z);const M=H.mini;return K0.curH(x*M,z*M)/M;}});
Object.defineProperty(K,'FZ',{get:()=>K0.FZ/N()});
/* the battle: orders and blows go to it on its own terms */
const BX={command:[1,2],shellAt:[1,2],cannonAt:[1,2],doCall:[2,3],add:[2,3],inWood:[0,1],move:[1,2]},faces=new WeakMap();
const face=b=>{let p=faces.get(b);if(p)return p;const fn=new Map(),hq=k=>{const h=b[k];return on()&&h?{...h,x:h.x/H.mini,z:h.z/H.mini}:h;};let wL=null,L1=null;p=new Proxy(b,{get(t,k){if(k==='hqP'||k==='hqE')return hq(k);const v=t[k];if(k==='L'&&v&&v.water!==undefined&&on()){if(wL!==v){wL=v;L1=Object.create(v,{water:{value:v.water/H.mini}});}return L1;}if(typeof v!=='function')return v;let f=fn.get(k);if(!f)fn.set(k,f=conv(v,BX[k]||[],t));return f;},set(t,k,v){t[k]=v;return true;}});faces.set(b,p);return p;};
Object.defineProperty(K,'battle',{get:()=>{const b=K0.battle;return b&&H.mini?face(b):b;}});
/* what stands in his way. The lists are the field's own; he is given them in metres, the same thing always as the same thing */
const one=new WeakMap(),many=new WeakMap(),big=q=>{let r=one.get(q);if(!r){const k=1/H.mini;one.set(q,r=[q[0]*k,q[1]*k,q[2],q[3],q[4]*k,q[5]*k,q[6]*k,q[7]*k,q[8]*k]);}return r;},PO=[0,0,null];
const Z={place,nat,out,get n(){return N();},
 blocked:(x,z,w)=>on()?H.blocked(x*H.mini,z*H.mini,w*H.mini):H.blocked(x,z,w),
 inside:(x,z,w)=>on()?H.inside(x*H.mini,z*H.mini,w*H.mini):H.inside(x,z,w),
 pushOut:(x,z,w,low)=>{if(!H.pushOut)return null;if(!on())return H.pushOut(x,z,w,low);const M=H.mini,p=H.pushOut(x*M,z*M,w*M,low&&low*M);if(!p)return null;PO[0]=p[0]/M;PO[1]=p[1]/M;PO[2]=p[2];return PO;},
 solidsAt:(x,z)=>{if(!on())return H.solidsAt(x,z);const M=H.mini,l=H.solidsAt(x*M,z*M);if(!l.length)return l;let r=many.get(l);if(!r||r.length!==l.length)many.set(l,r=l.map(big));return r;},
 fenceAhead:(x,z,s,c,r)=>on()||!H.fenceAhead?0:H.fenceAhead(x,z,s,c,r),
 wireAt:(b,x,z)=>H.wireAt?on()?H.wireAt(K0.battle,x*H.mini,z*H.mini):H.wireAt(b,x,z):0,
 /** his own arms and the horse under him, hung before the camera where it really is */
 vm:(dt,c,o)=>{if(!on())return H.vm(dt,c,o);const M=H.mini;if(o&&o.saddle){const s=o.saddle;s.x*=M;s.y*=M;s.z*=M;s.k*=M;}out(()=>H.vm(dt,c,o));},
 tip:t=>on()?[t.x/H.mini,t.y/H.mini,t.z/H.mini]:[t.x,t.y,t.z]};
K.Z=Z;return K;};})();
