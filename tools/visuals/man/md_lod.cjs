// Modern soldiers: lighter triangle lists for the shared head, hand and hung-cloth shapes. Corners stay where they are, only which of them are joined is written out, so visuals/art-mdman.js is small.
// node md_lod.cjs <game folder> <node_modules with meshoptimizer>
const fs=require('fs'),vm=require('vm'),path=require('path');(async()=>{const dir=process.argv[2],nm=process.argv[3];const{MeshoptSimplifier:S}=await import('file://'+nm+'/meshoptimizer/index.js');await S.ready;
const w={HGV:{load(){}}};const ctx=vm.createContext({window:w,HGV:w.HGV});for(const f of['art-man','art-coat'])vm.runInContext(fs.readFileSync(dir+'/visuals/'+f+'.js','utf8'),ctx);
const M=w.HGV.artMan,C=w.HGV.artCoat.g,un=(s,K)=>{const b=Buffer.from(s,'base64');return new K(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
const pos=(o,k,y)=>{const p=un(o.p,Int16Array);return Float32Array.from(p,(v,i)=>v*k+(i%3===1?y:0));},nor=o=>Float32Array.from(un(o.nn||o.n,Int8Array),v=>v/127);
const simp=(ix,P,N,ex,target,o={})=>{ix=Uint32Array.from(ix);if(!ix.length||ix.length/3<=target)return ix;const n=P.length/3,A=new Float32Array(n*4);for(let i=0;i<n;i++){A[i*4]=N[i*3];A[i*4+1]=N[i*3+1];A[i*4+2]=N[i*3+2];A[i*4+3]=ex?ex[i]:0;}const wt=o.wt||.35;let[r]=S.simplifyWithAttributes(ix,P,3,A,4,[wt,wt,wt,o.we||0],null,target*3,1,o.lock?['LockBorder']:[]);
 if(r.length/3>target*1.15&&!o.lock){[r]=S.simplify(ix,P,3,target*3,1,[]);}if(r.length/3>target*1.2&&!o.lock){[r]=S.simplifySloppy(ix,P,3,null,target*3,1);}return r;};
const pick=(ix,f)=>{const o=[];for(let t=0;t<ix.length;t+=3)if(f(ix[t],ix[t+1],ix[t+2]))o.push(ix[t],ix[t+1],ix[t+2]);return Uint32Array.from(o);};
const out={},b64=a=>{if(Math.max(0,...a)>65535)throw Error('big');return Buffer.from(Uint16Array.from(a).buffer).toString('base64');};const put=(k,L)=>{out[k]=L.map(b64);console.log(k,L.map(a=>a.length/3).join(' / '));};
{// the head: the face keeps its detail, the back of the neck and the skull under the helmet do not
 const h={p:M.heads.a.p,nn:M.heads.a.n},P=pos(h,1/M.s,M.oy),N=nor(h),c=un(M.heads.a.c,Uint8Array),m=un(M.heads.a.m,Uint8Array),ex=Float32Array.from({length:M.n},(_,i)=>c[i*3]/255+m[i*2]/255*.4+m[i*2+1]/255),I=un(M.i,Uint16Array),y=i=>P[i*3+1],z=i=>P[i*3+2];
 const ok=pick(I,(a,b,d)=>Math.min(y(a),y(b),y(d))<1.765&&Math.max(y(a),y(b),y(d))>1.475);const front=(a,b,d)=>Math.min(z(a),z(b),z(d))>.022&&Math.max(y(a),y(b),y(d))<1.735;const F=pick(ok,front),R=pick(ok,(a,b,d)=>!front(a,b,d));
 const near=[...simp(F,P,N,ex,3400,{lock:1,we:.5,wt:.5}),...simp(R,P,N,ex,850,{lock:1})];put('head',[near,simp(ok,P,N,ex,950,{we:.25}),simp(ok,P,N,ex,230),simp(ok,P,N,null,80)]);}
{const G=M.hand,P=pos(G,1/M.s,M.oy),N=nor(G),I=un(G.i,Uint16Array),ok=pick(I,(a,b,d)=>Math.max(P[a*3],P[b*3],P[d*3])>.655);put('hand',[simp(ok,P,N,null,1380,{wt:.2}),simp(ok,P,N,null,420,{wt:.1}),simp(ok,P,N,null,96),simp(ok,P,N,null,26)]);
 const fr=pick(I,(a,b,d)=>Math.min(P[a*3],P[b*3],P[d*3])<.668);put('wrist',[simp(fr,P,N,null,260),simp(fr,P,N,null,70)]);const U=M.arm,Q=pos(U,1/M.s,M.oy),J=un(U.i,Uint16Array),e=pick(J,(a,b,d)=>Math.max(Q[a*3],Q[b*3],Q[d*3])>.40);put('arm',[simp(e,Q,nor(U),null,260),simp(e,Q,nor(U),null,60)]);}
for(const[k,T,crop]of[['coat',[3300,1300,430,230],1],['smock',[4300,1400,460,170],0],['trou',[2400,860,290,170],0],['boot',[1300,400,130,56],0],['sole',[260,100,0,0],0],['lace',[330,0,0,0],0],['collar',[340,120,40,0],0]]){const o=C[k==='smock'?'coat':k][0],P=pos(o,1/w.HGV.artCoat.s,1),N=nor(o),ex=Float32Array.from(un(o.a,Uint8Array),v=>v/255);let I=un(o.i,Uint16Array);
 if(k==='coat')I=pick(I,(a,b,d)=>![a,b,d].every(i=>Math.abs(P[i*3])<.128&&P[i*3+1]>1.150&&P[i*3+1]<(P[i*3+2]>0?1.385:1.405)));/* what the plates cover is not there */
 put(k,T.map((t,q)=>t?simp(I,P,N,ex,t,{we:.35,wt:.45}):new Uint32Array(0)));}
fs.writeFileSync(dir+'/visuals/art-mdman.js','/* High Ground, the soldiers of the modern war: which corners of the shared head, hands and hung cloth (art-man.js, art-coat.js: MakeHuman, CC0) are joined at each distance. Written by tools/visuals/man/md_lod.cjs */\nif(window.HGV)HGV.artMd='+JSON.stringify(out)+';\n');console.log('bytes',fs.statSync(dir+'/visuals/art-mdman.js').size);
})();
