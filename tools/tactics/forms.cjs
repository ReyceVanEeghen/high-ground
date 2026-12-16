// How often each formation is used and what squares do against horse. node tools/tactics/forms.cjs [era] [seeds]
const{load}=require('../balance/camp.cjs');const{SIM,plan}=load(),era=process.argv[2]||'nap',S=+(process.argv[3]||1);
const C={P:{},E:{}},sec={P:{},E:{}};let cavHits={square:0,other:0},trample=0,tSq=0;
for(let lv=0;lv<15;lv++)for(let pl=0;pl<4;pl++)for(let s=0;s<S;s++){SIM.setEra(era);const L=SIM.LEVELS[lv],b=new SIM.Battle(L,101+s*37+lv);plan(SIM,b,era,L.fz||44,L.hqz||35,pl);b.start();let g=0;
 while(b.phase==='battle'&&g++<40000){b.step(1/15);for(const e of b.ev){if(e.k==='form'){const u=b.by.get(e.id);if(u)C[u.side][e.f]=(C[u.side][e.f]||0)+1;}if(e.k==='trample')trample++;}b.ev.length=0;
  for(const u of b.units)if(u.alive&&u.form&&SIM.T[u.type]&&u.type!=='cav'&&(u.type==='rifle'||u.type==='assault'))sec[u.side][u.form]=(sec[u.side][u.form]||0)+1/15;}}
const r=o=>Object.entries(o).map(([k,v])=>k+' '+Math.round(v)).join(', ');
console.log(era,'formation changes  you:',r(C.P),' | enemy:',r(C.E));console.log(era,'infantry seconds in each  you:',r(sec.P),' | enemy:',r(sec.E));console.log(era,'trample events',trample);
