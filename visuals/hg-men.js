/* High Ground, the men of the older armies made whole: each figure comes with its own armour, clothes, shield and weapon at four distances (visuals/art-men-*.js, built by tools/visuals/men/).
   Only the skin of head, hands and forearms is still taken from the figure he replaces, so faces, shouts and wounds work as before. An army that has no file, or whose file does not arrive, keeps the men it had. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
const FILES={rome:1,gk:1,med:1,nap:1},D={},st={},wait={};
const army=()=>{const e=H.eraNow?H.eraNow():'';return e==='rome'&&H.campNow&&H.campNow()==='gk'?'gk':e;};
H.menIn=(era,d)=>{D[era]=d;st[era]=2;};
const done=a=>{const w=wait[a]||[];delete wait[a];w.forEach(f=>f());};
/** are this army's men here, or known not to come? */
H.menOK=()=>{const a=army();return !FILES[a]||st[a]>1;};
H.needMen=cb=>{const a=army();if(!FILES[a]||st[a]>1)return cb&&cb();if(cb)(wait[a]=wait[a]||[]).push(cb);if(st[a]===1)return;st[a]=1;const s=document.createElement('script');s.src=H.base+'art-men-'+a+'.js';s.async=true;s.onload=()=>{if(st[a]<2)st[a]=3;done(a);};s.onerror=()=>{st[a]=3;done(a);};document.head.appendChild(s);};
const find=k=>{for(const a in D){const m=D[a].men[k.replace(/^e_/,'')];if(m)return[D[a],m];}return null;};
H.isMan=k=>!!(k&&k.startsWith('e_')&&find(k));
/* from the figure he had: only what is skin */
const skin=g0=>{const A=g0.attributes,I=A.sI,W=A.sW,L=A.aL,z=I.itemSize,n=A.position.count,K=H.kitL,F=new Uint8Array(n),C=A.color,c=C.array instanceof Float32Array?1:1/255;for(let i=0;i<n;i++){let b=0,w=-1;for(let k=0;k<z;k++)if(W.array[i*z+k]>w){w=W.array[i*z+k];b=I.array[i*z+k];}const l=Math.round(L.getX(i));if(l===K.skin&&(b>1&&b<7||b===10))F[i]=1;else if(l===-1&&b===5)F[i]=1;else if(l===-1&&b>6&&b<14&&b!==10){const r=C.getX(i)*c,q=C.getY(i)*c,u=C.getZ(i)*c;if(r>q*1.1&&q>u)F[i]=1;}}
 const ix=g0.index?g0.index.array:null,m=ix?ix.length:n,o=[];for(let t=0;t<m;t+=3){const a=ix?ix[t]:t,b=ix?ix[t+1]:t+1,d=ix?ix[t+2]:t+2;if(F[a]&&F[b]&&F[d])o.push(a,b,d);}
 const map=new Map(),src=[];for(const i of o)if(!map.has(i)){map.set(i,src.length);src.push(i);}const g=new T.BufferGeometry();for(const k in A){const a=A[k],s=a.itemSize,B=new a.array.constructor(src.length*s);for(let j=0;j<src.length;j++)for(let q=0;q<s;q++)B[j*s+q]=a.array[src[j]*s+q];g.setAttribute(k,new T.BufferAttribute(B,s,a.normalized));}g.setIndex(new T.BufferAttribute(Uint32Array.from(o,i=>map.get(i)),1));g.boundingSphere=g0.boundingSphere;return g;};
/* his own things, sewn on to it */
const sew=(g0,m,lay)=>{const A=g0.attributes,N=A.position.count,n=m.n,p=new Int16Array(H.un(m.p)),nn=new Int8Array(H.un(m.nn)),u=new Int16Array(H.un(m.u)),c=new Uint8Array(H.un(m.c)),l=new Uint8Array(H.un(m.l)),b=new Uint8Array(H.un(m.b)),w=new Uint8Array(H.un(m.w)),x=new Uint16Array(H.un(m.i)),K=H.kitL,LV=lay.map(k=>k==='none'||k==='skin'?-1:k==='mail'?K.hessian-.3:k==='cloth'?K.cloth+.02:K[k]),g=new T.BufferGeometry();
 const val={position:(i,q)=>p[i*3+q]/12000+(q===1&&b[i*3]!==22?1:0),normal:(i,q)=>nn[i*3+q]/127,uv:(i,q)=>u[i*2+q]/4096,color:(i,q)=>q<4?c[i*4+q]/255:0,aL:i=>LV[l[i]],sI:(i,q)=>q<3?b[i*3+q]:0,sW:(i,q)=>q<3?w[i*3+q]/255:0};
 for(const k in A){const a=A[k],s=a.itemSize,B=new a.array.constructor((N+n)*s),f=val[k],q=!a.normalized||a.array instanceof Float32Array?1:a.array instanceof Int8Array?127:a.array instanceof Int16Array?32767:a.array instanceof Uint16Array?65535:255;B.set(a.array.length===N*s?a.array:a.array.subarray(0,N*s));if(f)for(let i=0;i<n;i++)for(let j=0;j<s;j++)B[(N+i)*s+j]=q===1?f(i,j):Math.round(f(i,j)*q);g.setAttribute(k,new T.BufferAttribute(B,s,a.normalized));}
 const X=g0.index?Array.from(g0.index.array):Array.from({length:N},(_,i)=>i),I=new Uint32Array(X.length+x.length);I.set(X);for(let i=0;i<x.length;i++)I[X.length+i]=x[i]+N;g.setIndex(new T.BufferAttribute(I,1));g.boundingSphere=g0.boundingSphere;g.men=1;return g;};
const floats=g=>{/* a face needs coordinates past one */const a=g.attributes.uv;if(a&&!(a.array instanceof Float32Array)){const o=new Float32Array(a.count*2);for(let i=0;i<a.count;i++){o[i*2]=a.getX(i)*(a.array instanceof Uint16Array&&a.normalized?1/65535:1);o[i*2+1]=a.getY(i)*(a.array instanceof Uint16Array&&a.normalized?1/65535:1);}g.setAttribute('uv',new T.BufferAttribute(o,2));}return g;};
/** L: the figure at three distances. Gives the new one: middle, far, farthest; .near the finest */
H.manUp=(k,L)=>{const f=find(k);if(!f)return null;const[d,m]=f,s=floats(skin(L[0])),fl=t=>H.flesh?H.flesh(s,k,t):s;const o=[sew(fl(1),m[1],d.lay),sew(H.mid?H.mid(fl(1),.036):s,m[2],d.lay),sew(floats(skin(L[2]||L[1]||L[0])),m[3],d.lay)];o.men=1;o.near=()=>sew(fl(2),m[0],d.lay);return o;};
})();
