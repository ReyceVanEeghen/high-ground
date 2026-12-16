// Equal-money duels on open ground. node tools/tactics/duel.cjs [era] [budget] [attacker]   prints the share of fights the attacker wins and the money left
const{load}=require('../balance/camp.cjs');const{SIM}=load(),era=process.argv[2]||'ww',B=+(process.argv[3]||240),A=process.argv[4]||'cav';SIM.setEra(era);const T=SIM.T;
function duel(a,d,seed){const b=new SIM.Battle(SIM.LEVELS[0],seed);b.start();for(const u of b.units)if(u.type!=='hq')u.alive=false;b.units=b.units.filter(u=>u.alive);
 const na=Math.max(1,Math.round(B/T[a].cost)),nd=Math.max(1,Math.round(B/T[d].cost));const P=[],E=[];
 for(let i=0;i<na;i++){const u=b.add('P',a,(i-(na-1)/2)*5,22);u.order='advance';u.post={x:u.x,z:u.z};P.push(u);}
 for(let i=0;i<nd;i++){const u=b.add('E',d,(i-(nd-1)/2)*5,-4);u.order='hold';u.post={x:u.x,z:u.z};u.dest=null;E.push(u);}
 for(const u of P){u.focus=E[0].id;}
 for(let g=0;g<15*90;g++){b.step(1/15);b.ev.length=0;for(const u of P)if(u.alive&&(!u.focus||!b.by.get(u.focus)||!b.by.get(u.focus).alive)){const t=E.find(e=>e.alive);if(t)u.focus=t.id;}if(!P.some(u=>u.alive)||!E.some(u=>u.alive))break;}
 const v=s=>s.reduce((t,u)=>t+(u.alive?T[u.type].cost*u.hp/u.max:0),0);return{win:v(P)>v(E)?1:0,left:Math.round(v(P)-v(E))};}
for(const d of process.argv.slice(5).length?process.argv.slice(5):Object.keys(T).filter(k=>T[k].cost&&!T[k].boss&&k!=='mine'&&!['fort','radar','gustav','mammoth','pit'].includes(k))){if(!T[d])continue;let w=0,l=0;const n=6;for(let s=0;s<n;s++){const r=duel(A,d,11+s);w+=r.win;l+=r.left;}console.log(era,A,'vs',d.padEnd(7),'wins',w+'/'+n,'money left',Math.round(l/n));}
