// Finds LEVELK for an era. node tools/balance/tune.cjs <era> [seeds]   prints the array
const{fork}=require('child_process'),path=require('path'),era=process.argv[2],S=+(process.argv[3]||3),W=[0,1].map(()=>fork(path.join(__dirname,'camp.cjs')));
const free=[...W],q=[];const pump=()=>{while(free.length&&q.length){const w=free.pop(),j=q.shift();w.once('message',m=>{free.push(w);j.ok(m);pump();});w.send(j.j);}};const run=j=>new Promise(ok=>{q.push({j,ok});pump();});
const rate=async(lv,k)=>{const r=await Promise.all(Array.from({length:4*S},(_,i)=>run({era,lv,pl:i%4,seed:211+(i>>2)*41+lv,k})));return r.reduce((a,m)=>a+m.win,0)/r.length;};
(async()=>{const res=await Promise.all(Array.from({length:15},async(_,lv)=>{const want=.74-.028*lv;let lo=Math.log(.3),hi=Math.log(4.5),best=null;for(let n=0;n<6;n++){const m=n?(lo+hi)/2:0,r=await rate(lv,Math.exp(m));const d=Math.abs(r-want);if(!best||d<best.d-1e-9)best={d,k:Math.exp(m),r};if(d<.05)break;if(r>want)hi=m;else lo=m;}return best;}));
 console.log(era+':['+res.map(b=>+b.k.toFixed(2)).join(',')+']','| win',res.map(b=>Math.round(b.r*100)).join(' '),'| mean',Math.round(100*res.reduce((a,b)=>a+b.r,0)/15)+'%');process.exit(0);})();
