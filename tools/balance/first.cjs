// How a battle's win rate moves with its LEVELK number, with enough battles to trust. node tools/balance/first.cjs era:level:k,k,k ... [N=10 seeds x 4 plans]
const{fork}=require('child_process'),path=require('path'),N=+(process.env.N||10),W=[0,1].map(()=>fork(path.join(__dirname,'camp.cjs'))),jobs=[];
for(const a of process.argv.slice(2)){const[era,lv,ks]=a.split(':');for(const k of ks.split(','))for(let s=0;s<N;s++)for(let pl=0;pl<4;pl++)jobs.push({key:era+' '+lv+' k='+k,era,lv:lv-1,pl,seed:5003+s*97,k:+k,o:1});}
const R={};let i=0,left=2;const nx=w=>{if(i<jobs.length)w.send(jobs[i++]);else{w.kill();if(!--left)for(const k in R)console.log(k.padEnd(18),Math.round(100*R[k][0]/R[k][1])+'% of',R[k][1]);}};
for(const w of W){w.on('message',m=>{const r=R[m.key]=R[m.key]||[0,0];r[0]+=m.win;r[1]++;nx(w);});nx(w);}
