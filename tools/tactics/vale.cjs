// The Long Vale: why does the player's side win there? node tools/tactics/vale.cjs [n] [eras] [map]   needs the vale map in the rules (SET adds it)
// The vale is in the rules now; SET can still try a variant.
const{run}=require('../base/league.cjs'),n=+(process.argv[2]||40),eras=(process.argv[3]||'nap').split(','),map=process.argv[4]||'vale';
(async()=>{for(const era of eras){const nat=era==='nap'?['fr','br']:['x'];const o=await run(Array.from({length:n},(_,i)=>({era,map,seed:300+i,P:'hard',E:'hard',you:nat[i%nat.length]})));
 const pc=a=>Math.round(100*a.filter(r=>r.win==='P').length/Math.max(1,a.length));console.log(era,map,'P side wins',pc(o)+'%','of',o.length,nat.length>1?'| as French '+pc(o.filter(r=>r.you==='fr'))+'%, as British '+pc(o.filter(r=>r.you==='br'))+'%':'','| ends',['score','clock','hq'].map(h=>o.filter(r=>r.how===h).length).join('/'));}})();
