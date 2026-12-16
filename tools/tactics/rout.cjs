// Rout and rally measurements. node tools/tactics/rout.cjs [eras] [seeds]   HTML=file to test another build
const{load}=require('../balance/camp.cjs');
const E=load(),{SIM,plan}=E,eras=(process.argv[2]||'ww,rome,med,nap').split(','),S=+(process.argv[3]||1);
function run(era,lv,pl,seed){SIM.setEra(era);const L=SIM.LEVELS[lv],b=new SIM.Battle(L,seed);plan(SIM,b,era,L.fz||44,L.hqz||35,pl);b.start();
 const st={};let g=0;const r={routs:0,rallies:0,repeat:0,dur:[],ralFwd:0,ralN:0,away:0,deadRout:0,runDist:[],through:0,flip:0,stand:0};
 while(b.phase==='battle'&&g++<40000){const was=new Map(b.units.map(u=>[u.id,u.rout]));b.step(1/15);
  for(const u of b.units){const s=st[u.id]||(st[u.id]={n:0});const w=was.get(u.id);
   if(!w&&u.rout&&u.alive){r.routs++;s.n++;s.t0=b.t;s.x0=u.x;s.z0=u.z;if(s.n>=3)r.repeat++;if(s.rt!==undefined&&b.t-s.rt<8)r.flip++;}
   if(w&&!u.rout&&u.alive){r.rallies++;r.dur.push(b.t-s.t0);r.runDist.push(Math.hypot(u.x-s.x0,u.z-s.z0));s.rt=b.t;const hz=(u.side==='P'?1:-1)*((L.hqz||35)-5);r.ralFwd+=Math.abs(u.z-hz);r.ralN++;}
   if(w&&!u.alive&&!s.dead){s.dead=1;r.deadRout++;}
   if(u.alive&&u.rout&&s.px!==undefined){const vx=u.x-s.px,vz=u.z-s.pz,v=Math.hypot(vx,vz);if(v>.01)for(const e of b.units)if(e.alive&&e.side!==u.side&&e.type!=='mine'){const ex=e.x-u.x,ez=e.z-u.z,de=Math.hypot(ex,ez);if(de<6&&(ex*vx+ez*vz)/(de*v)>.5){r.through++;break;}}}
   s.px=u.x;s.pz=u.z;
   if(w&&!u.rout&&u.alive){let ne=null,nd=1e9;for(const e of b.units)if(e.alive&&e.side!==u.side&&e.type!=='mine'){const d=Math.hypot(e.x-u.x,e.z-u.z);if(d<nd){nd=d;ne=e;}}if(ne&&nd<30){const fx=Math.sin(u.face),fz=Math.cos(u.face);if((fx*(ne.x-u.x)+fz*(ne.z-u.z))/nd<0)r.away++;}}
  }b.ev.length=0;}
 return{win:b.result&&b.result.win?1:0,...r};}
const med=a=>{if(!a.length)return 0;a=[...a].sort((x,y)=>x-y);return a[a.length>>1];};
for(const era of eras){const A=[];for(let lv=0;lv<15;lv++)for(let pl=0;pl<4;pl++)for(let s=0;s<S;s++)A.push(run(era,lv,pl,101+s*37+lv));
 const sum=k=>A.reduce((t,r)=>t+r[k],0),all=k=>A.flatMap(r=>r[k]);
 console.log(era.padEnd(5),'battles',A.length,'win',Math.round(100*sum('win')/A.length)+'%','| routs',sum('routs'),'rallies',sum('rallies'),'| routed 3+ times',sum('repeat'),'| broke again <8s after rally',sum('flip'),'| median rout s',med(all('dur')).toFixed(1),'| median run',med(all('runDist')).toFixed(1),'| rally dist from own line',(sum('ralFwd')/Math.max(1,sum('ralN'))).toFixed(1),'| died while routing',sum('deadRout'),'| seconds running at an enemy',(sum('through')/15).toFixed(0),'| rallied with back to the enemy',sum('away'));}
