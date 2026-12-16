// One-troop army against the era's own general, both on Hard: node tools/base/spam.cjs <era> <troop> <matches>
const {run,MAPS}=require('./league.cjs'),R=require('../../base/hg-rules.js');
(async()=>{const [,,era,k,n]=process.argv,u=R.ERAS[era].units[k];const basic=Object.keys(R.ERAS[era].units)[0];const plan={build:u.from==='fac'?['fac','dep','dep','fac']:['dep','bar','dep','bar'],mix:{[k]:.9,[basic]:.08}};
const o=await run(Array.from({length:+n},(_,i)=>({era,map:MAPS[(i>>1)%3],seed:300+(i>>1),P:'hard',E:'hard',planP:i%2?undefined:plan,planE:i%2?plan:undefined,tag:i%2})));const a=o.filter(r=>(r.win==='P')===!r.tag);console.log(process.env.SET||'now',k,Math.round(100*a.length/n)+'%','made',JSON.stringify(o[0].made[o[0].tag?1:0]));})();
