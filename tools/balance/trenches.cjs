// The two trench battles: how often a casual player wins, hands off and with him pressing a button now and then. node tools/balance/trenches.cjs [seeds]
const{load,fight}=require('./camp.cjs'),E=load(),n=+(process.argv[2]||6);
for(const o of[0,1])for(const lv of['tr1','tr2']){const r=[];for(let pl=0;pl<4;pl++)for(let s=0;s<n;s++)r.push({pl,...fight(E,'ww',lv,pl,301+s*37,null,o)});const w=r.filter(x=>x.win);
 console.log(lv,o?'casual   ':'hands off','wins',Math.round(100*w.length/r.length)+'%','by plan',[0,1,2,3].map(p=>r.filter(x=>x.pl===p&&x.win).length+'/'+n).join(' '),'length',Math.round(r.reduce((a,x)=>a+x.t,0)/r.length)+'s','army left',Math.round(100*w.reduce((a,x)=>a+x.frac,0)/Math.max(1,w.length))+'%');}
