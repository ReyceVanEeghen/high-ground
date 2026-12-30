// does everything fit in the table, and does leaving the war put every row back?
const L=require('/tmp/soldiers/off/clips.cjs'),fs=require('fs'),vm=require('vm'),{H,U,ctx,w}=L;const V=process.env.HG+'/visuals/';for(const f of['art-motion','md-grip'])vm.runInContext(fs.readFileSync(V+f+'.js','utf8'),ctx);
const C=U.anim.clips,d0=new Uint16Array(H.un(U.anim.d)),n=H.gripRows(C),D=new Uint16Array(d0.length+n*276);D.set(d0);const C0=JSON.stringify(C),S0=JSON.stringify(H.woundSet||0);let t=Date.now();const r=H.gripSolve(D,C,d0.length/276);console.log('solve ms',Date.now()-t,'rows',U.anim.frames,'+',n,'lost',H.moLost||'none');
const seen={};let bad=0;for(const c in C){const[s,k]=C[c];for(let i=s;i<s+k;i++){if(seen[i]&&H.moIdx[c]&&H.moIdx[seen[i]])console.log('share a row',c,seen[i],bad++);seen[i]=c;}}
let nan=0;for(let i=0;i<D.length;i++)if((D[i]>>10&31)===31)nan++;console.log('bad numbers',nan);H.gripUndo(D,r,C);let df=0;for(let i=0;i<d0.length;i++)if(D[i]!==d0[i])df++;console.log('rows not put back',df,'clips',JSON.stringify(C)===C0,'set',JSON.stringify(H.woundSet||0)===S0);
t=Date.now();H.gripSolve(D,C,d0.length/276);console.log('again',Date.now()-t);
