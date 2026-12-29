/* High Ground: the general's side of the battle. The army is split into wings (left, center, right, cavalry, guns), each one button that says how it is doing.
   Press a wing and every order goes to it. Two orders live here: Draw line (slide a line on the field and the troops form up along it) and Flank (swing round the
   enemy's side, then strike together). Ghosts show where each squad will stand before you let go, and one flag marks where an order sends them until they arrive.
   Nothing here changes the rules of the fight: every order goes through battle.command and battle.attack, like a tap on the field. */
(()=>{'use strict';window.HG_COMMAND=K=>{const{THREE:X,T,$,selU}=K,hy=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,FX=()=>K.SIM.FX,FZ=()=>K.FZ;
const on=()=>{const b=K.battle;return!!b&&K.screen==='game'&&b.phase==='battle'&&!b.L.base&&K.ERA!=='sea';};
const mobile=u=>T[u.type].speed>0,own=()=>K.battle.units.filter(u=>u.side==='P'&&u.alive&&u.type!=='mine'&&!u.gen);
const seen=e=>e.alive&&e.side==='E'&&e.type!=='mine'&&!e.inc&&!(e.hid&&!e.spot);

/* ---------- wings ---------- */
const VEH={tank:1,stug:1,acar:1,htrack:1,mammoth:1,jagd:1},GUN={arty:1,mortar:1,aa:1},ORDER=['left','center','right','foot','horse','heavy','guns'];/* forts take no orders, so they get no button; tap one on the field to see it */
const NAME={left:'Left',center:'Center',right:'Right',foot:'Foot',horse:'Cavalry',guns:'Guns',posts:'Forts'},LONG={left:'Left wing',center:'Center',right:'Right wing',foot:'Foot',horse:'Cavalry',guns:'Guns',posts:'Forts'};
const nm=k=>k==='heavy'?(K.ERA==='ww'?'Armor':'Heavy'):NAME[k],full=k=>k==='heavy'?nm(k):LONG[k];
let runs=[],wing=new Map(),tot={},st={},forB=null,saidT={},sayT=-99;
const kind=u=>!mobile(u)?'posts':u.type==='cav'?'horse':VEH[u.type]?'heavy':GUN[u.type]?'guns':'foot',px=u=>u.dest?u.dest.x:u.inc?u.inc.x:u.x;
/** foot soldiers are cut into wings by where they stand, left to right as you look at the enemy */
function split(){wing=new Map();tot={};const us=own(),ft=us.filter(u=>kind(u)==='foot').sort((a,b)=>px(a)-px(b)),n=ft.length;
 const W=n<3?['foot']:n<5?['left','right']:['left','center','right'];ft.forEach((u,i)=>put(u,W[Math.min(W.length-1,Math.floor(i*W.length/n))]));for(const u of us)if(!wing.has(u.id))put(u,kind(u));}
function put(u,k){wing.set(u.id,k);tot[k]=(tot[k]||0)+u.max;}
/** men who arrive later join the wing nearest to them */
function join(u){let k=kind(u);if(k==='foot'){let bd=1e9;for(const q of own()){const w=wing.get(q.id);if(!w||q===u||kind(q)!=='foot')continue;const d=Math.abs(px(q)-px(u));if(d<bd){bd=d;k=w;}}}put(u,k);}
const men=k=>own().filter(u=>wing.get(u.id)===k);
const worth=u=>(T[u.type].cost||20)*(.25+.75*cl(u.hp/u.max,0,1));
const flk=id=>runs.some(m=>m.us.has(id));
/** one word for how a body of troops is doing, and whether it needs you */
function state(L){let f=0,mv=0,bk=0,sh=0,adv=0,hold=0,fl=0;for(const u of L){if(u.rout||u.ret)bk++;if(u.wav)sh++;if(u.firing||u.ch)f++;else if(u.dest||u.inc||u.moving)mv++;if(u.order==='advance')adv++;if(u.hf)hold++;if(flk(u.id))fl++;}
 const n=L.length;if(f){let a=0,b=0;for(const u of L)a+=worth(u);for(const u of own())if(!L.includes(u)&&L.some(q=>hy(q.x-u.x,q.z-u.z)<12))a+=worth(u)*.6;for(const e of K.battle.units)if(seen(e)&&L.some(q=>hy(q.x-e.x,q.z-e.z)<(T[q.type].range>18?18:15)))b+=worth(e);
   const r=b?a/b:0;if(sh*2>=n&&sh)return['Wavering',2];if(b&&r<.62)return['Losing',2];if(b)return r>1.45?['Winning',1]:['Even fight',0];if(f*2>=n)return['Firing',0];}
 if(bk*2>=n)return['Falling back',0];if(fl*2>=n&&fl)return['Flanking',0];if(sh*2>=n&&sh)return['Shaken',2];if(mv*2>=n)return[adv*2>=n?'Advancing':'Moving',0];return[hold*2>=n?'Holding':'Ready',0];}
let sig='',t0=0;
function bar(force){const el=$('divs');if(!el)return;if(!on()){if(!el.hidden){el.hidden=true;sig='';}return;}const b=K.battle;if(b!==forB){reset();forB=b;split();}
 const now=performance.now();if(!force&&now-t0<220)return;t0=now;const us=own();for(const u of us)if(!wing.has(u.id))join(u);
 const G=ORDER.filter(k=>us.some(u=>wing.get(u.id)===k)),s=G.join();el.hidden=!us.length;
 if(s!==sig){sig=s;const n=us.length;el.innerHTML='<button class="dv" data-g="all" title="The whole army (Tab)"><b>Army</b><small></small><i><u></u></i></button>'+G.map((k,i)=>'<button class="dv" data-d="'+k+'" title="'+full(k)+': press to command it, press again to go there (Shift+'+(i+1)+')"><b>'+nm(k)+'</b><small></small><i><u></u></i></button>').join('');
  el.querySelectorAll('.dv').forEach(q=>q.onclick=e=>q.dataset.g?all():pick(q.dataset.d,e.shiftKey||e.metaKey||e.ctrlKey));}
 let sum=0;for(const k in tot)sum+=tot[k];
 for(const q of el.children){const k=q.dataset.d,L=k?us.filter(u=>wing.get(u.id)===k):us,mob=L.filter(mobile);let w,bad;if(k){[w,bad]=st[k]=state(L);}else[w,bad]=state(mob.length?mob:L);
  let hp=0,picked=0;for(const u of L){hp+=Math.max(0,u.hp);if(selU.has(u.id))picked++;}const need=k&&k!=='posts'?mob.length:us.filter(mobile).length,f=Math.round(100*cl(hp/Math.max(1,k?tot[k]:sum),0,1));
  const isAll=!k&&(!selU.size||picked>=need&&selU.size>=need),c='dv'+(isAll?selU.size?' sel':' cur':k&&picked&&picked>=(k==='posts'?L.length:need)?' sel':k&&picked?' part':'')+(bad===2?' bad':bad===1?' good':'')+(f<30?' vlo':f<60?' lo':'')+(q.classList.contains('pulse')?' pulse':'');if(q.className!==c)q.className=c;
  const n=q.querySelector('b'),sm=q.querySelector('small'),lab=(k?nm(k):'Army')+' '+L.length;if(n.textContent!==lab)n.textContent=lab;if(sm.textContent!==w)sm.textContent=w;const wd=f+'%';if(q._w!==wd){q._w=wd;q.querySelector('u').style.width=wd;}q.setAttribute('aria-pressed',/ sel/.test(c)?'true':'false');
  /* a wing that is in trouble says so once, not every second */
  if(k&&bad===2&&w==='Losing'&&b.t-(saidT[k]||-99)>40&&b.t-sayT>12){saidT[k]=sayT=b.t;K.log(full(k)+(k==='guns'||k==='posts'?' are':' is')+' losing the fight. Send help, or pull back.',1);}}}
let bySet=null;const byBar=()=>{bySet=new Set(selU);};
/** true when a button picked these troops, not your own taps: then a drag on one squad moves that squad alone */
function whole(){if(!bySet||selU.size<2)return false;for(const i of selU)if(!bySet.has(i))return false;for(const i of bySet){const u=K.battle.by.get(i);if(u&&u.alive&&!selU.has(i))return false;}return true;}
function all(){if(!on())return;const mob=own().filter(mobile),was=selU.size&&mob.every(u=>selU.has(u.id));K.unpick();if(!was)for(const u of mob)selU.add(u.id);byBar();K.refresh();}
function pick(k,add){if(!on())return;const L=men(k),go=k==='posts'?L:L.filter(mobile);if(!go.length)return;const again=!add&&selU.size===go.length&&go.every(u=>selU.has(u.id));if(again){K.look(go);return;}if(!add)K.unpick();for(const u of go)selU.add(u.id);byBar();K.refresh();}
/** the squad buttons: only the wing you are commanding, so there are never fifteen of them */
function shown(us){if(!selU.size)return[];const W=new Set();for(const id of selU)if(wing.has(id))W.add(wing.get(id));return W.size===1?us.filter(u=>W.has(wing.get(u.id))):[];}
/** the name of what is picked, when it is exactly one wing */
function title(s){if(!s.length)return'';const k=wing.get(s[0].id);if(!k||s.some(u=>wing.get(u.id)!==k))return'';return men(k).filter(u=>k==='posts'||mobile(u)).length===s.length&&s.length>1?full(k):'';}

/* ---------- drag a wing, or one squad's button, off the bar and on to the field ---------- */
let noClick=0;
function pull(el,find){el.addEventListener('pointerdown',e=>{if(e.button||!on())return;const b=e.target.closest('button');if(!b)return;const x0=e.clientX,y0=e.clientY;let go=null;
  const over=q=>{const r=document.querySelector('.cmdrow').getBoundingClientRect();return q.clientY<r.top-6;},
   mv=q=>{if(q.pointerId!==e.pointerId)return;if(!go){if(!over(q)||hy(q.clientX-x0,q.clientY-y0)<12)return;const L=find(b).filter(u=>u.alive&&mobile(u));if(!L.length){end(q);K.toast('Those are fixed in place',1);return;}go=L;noClick=performance.now()+500;document.body.classList.add('pulling');}if(over(q))K.drag(go,q.clientX,q.clientY);else K.dragOff();},
   end=q=>{if(q.pointerId!==e.pointerId)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);document.body.classList.remove('pulling');if(!go)return;noClick=performance.now()+120;const L=go.filter(u=>u.alive);
    if(q.type==='pointerup'&&over(q)&&on()&&L.length){K.unpick();for(const u of L)selU.add(u.id);if(L.length>1)byBar();K.drop(L,q.clientX,q.clientY);K.refresh();}else K.dragOff();};
  addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end);});
 el.addEventListener('click',e=>{if(performance.now()<noClick){e.stopPropagation();e.preventDefault();}},true);el.addEventListener('dragstart',e=>e.preventDefault());}
pull($('divs'),b=>b.dataset.g?own():men(b.dataset.d));pull($('roster'),b=>{const u=K.battle.by.get(+b.dataset.u);return u?[u]:[];});

/* ---------- under the mouse: who it is, and what a click would do ---------- */
let tip=null,hovT=0,hovR=null;const unhov=()=>{if(tip)tip.hidden=true;if(hovR)hovR.visible=false;K.cv.style.cursor='';};
function hover(x,y){if(!on()||armed||K.busy()){unhov();return;}const n=performance.now();if(n-hovT<45&&n>=hovT)return;hovT=n;const s=K.selList(),o=K.hit(x,y,'P'),e=o?null:K.hit(x,y,'E'),u=o||(e&&seen(e)?e:null);
 if(!tip){tip=document.createElement('div');tip.id='hvTip';document.body.appendChild(tip);hovR=new X.Mesh(new X.RingGeometry(2.38,2.62,48),new X.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false,side:X.DoubleSide}));hovR.rotation.x=-Math.PI/2;hovR.renderOrder=15;K.scene.add(hovR);}
 const mv=s.some(mobile);K.cv.style.cursor=o?mobile(o)?'grab':'pointer':u&&mv?'crosshair':mv?'pointer':'';if(!u){tip.hidden=true;hovR.visible=false;return;}
 const t=o?o.name+': '+K.doing(o):(mv?'Attack ':'')+u.name;if(tip.textContent!==t)tip.textContent=t;tip.className=o?'':mv?'atk':'foe';tip.hidden=false;tip.style.transform='translate('+Math.round(cl(x+16,4,innerWidth-tip.offsetWidth-6))+'px,'+Math.round(cl(y-32,4,innerHeight-34))+'px)';
 hovR.visible=true;hovR.material.color.setHex(o?0xffffff:0xff6b4f);hovR.scale.setScalar((K.SIM.RAD[u.type]||2.2)/2.1);hovR.position.set(u.x,K.curH(u.x,u.z)+.45,u.z);}

/* ---------- ghosts and the flag ---------- */
const gm=new X.MeshBasicMaterial({color:0x9fdcff,transparent:true,opacity:.78,depthTest:false,side:X.DoubleSide}),gg=new X.BufferGeometry(),ghosts=[];
gg.setAttribute('position',new X.Float32BufferAttribute([-2.3,0,-1.1, 2.3,0,-1.1, 2.3,0,1.0, -2.3,0,-1.1, 2.3,0,1.0, -2.3,0,1.0, -.75,0,1.35, .75,0,1.35, 0,0,2.3],3));
let keep=0;function ghost(list){keep=0;for(let i=0;i<Math.max(ghosts.length,list.length);i++){let g=ghosts[i];if(i>=list.length){g.visible=false;continue;}if(!g){g=ghosts[i]=new X.Mesh(gg,gm);g.renderOrder=19;g.frustumCulled=false;K.scene.add(g);}const[x,z,f]=list[i];g.position.set(x,K.curH(x,z)+.5,z);g.rotation.y=f;g.visible=true;}}
const NR=40,rg=new X.BufferGeometry(),rib=new X.Mesh(rg,new X.MeshBasicMaterial({color:0xf4c64a,transparent:true,opacity:.95,depthTest:false,side:X.DoubleSide}));rg.setAttribute('position',new X.Float32BufferAttribute(new Float32Array((NR+1)*6),3));{const ix=[];for(let i=0;i<NR;i++){const k=i*2;ix.push(k,k+1,k+2,k+2,k+1,k+3);}rg.setIndex(ix);}rib.renderOrder=20;rib.frustumCulled=false;rib.visible=false;K.scene.add(rib);
/** the line under your finger, lying on the ground */
function ribbon(a,b){const dx=b.x-a.x,dz=b.z-a.z,L=hy(dx,dz);rib.visible=L>=4;if(L<4)return;const p=rg.attributes.position,w=cl(K.dist/60,.6,1.6)*.24,nx=-dz/L*w,nz=dx/L*w;for(let i=0;i<=NR;i++){const x=a.x+dx*i/NR,z=a.z+dz*i/NR,y=K.curH(x,z)+.55;p.setXYZ(i*2,x+nx,y,z+nz);p.setXYZ(i*2+1,x-nx,y,z-nz);}p.needsUpdate=true;}
const clear=()=>{rib.visible=false;if(performance.now()<keep)return;for(const g of ghosts)g.visible=false;};
/** after a tap: the places they are heading for, for a moment */
function flash(f){if(!on())return;ghost([...f.out.values()].map(q=>[q[0],q[1],f.face]));keep=performance.now()+1100;}
/** while you drag troops: where every squad will stand */
function preview(us,p){const m=us.filter(mobile);if(!on()||!m.length){clear();return;}const f=K.formDests(m,p);ghost([...f.out.values()].map(q=>[q[0],q[1],f.face]));}
const flags=[],pole=new X.CylinderGeometry(.07,.07,4.6,6),cloth=new X.PlaneGeometry(1.9,1.15,6,1),pm=new X.MeshBasicMaterial({color:0x4a3522}),cms={};pole.translate(0,2.3,0);cloth.translate(.98,3.95,0);
function plant(us,x,z){if(!on()||K.planning)return;const m=us.filter(mobile);if(!m.length)return;for(const f of flags)for(const u of m)f.us.delete(u.id);let f=flags.find(q=>!q.g.visible);if(!f){if(flags.length>=5)f=flags.reduce((a,b)=>a.t<b.t?a:b);else{const g=new X.Group(),c=new X.Mesh(cloth.clone(),pm);g.add(new X.Mesh(pole,pm),c);K.scene.add(g);f={g,c};flags.push(f);}}
 const col=K.team();f.c.material=cms[col]=cms[col]||new X.MeshBasicMaterial({color:col,side:X.DoubleSide});f.us=new Map(m.map(u=>[u.id,u.hd]));f.t=K.battle.t;f.g.position.set(x,K.curH(x,z),z);f.g.visible=true;}
function wave(){const b=K.battle,s=performance.now()*.004;for(const f of flags){if(!f.g.visible)continue;for(const[id,hd]of f.us){const u=b&&b.by.get(id);if(!u||!u.alive||u.hd!==hd||!u.dest&&!u.inc||u.ret||u.focus&&!u.au)f.us.delete(id);}if(!on()||!f.us.size){f.g.visible=false;continue;}
  const k=cl(K.dist/60,.8,1.9);f.g.scale.setScalar(k);f.g.rotation.y=K.yaw;if(!K.reduced){const p=f.c.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(s+p.getX(i)*2.6)*.16*p.getX(i));p.needsUpdate=true;}}}

/* ---------- Draw line ---------- */
let armed=false,a0=null;
const force=()=>{const s=K.selList().filter(mobile);return s.length?s:own().filter(mobile);};
function facing(us,x,z,dx,dz){let ex=0,ez=0,n=0;for(const e of K.battle.units)if(seen(e)){const w=1/((e.x-x)**2+(e.z-z)**2+60);ex+=e.x*w;ez+=e.z*w;n+=w;}const tx=n?ex/n-x:0,tz=n?ez/n-z:-1;let nx=-dz,nz=dx;if(nx*tx+nz*tz<0){nx=-nx;nz=-nz;}return Math.atan2(nx,nz);}
const rank=u=>{const t=u.type,old=K.ERA!=='ww'&&K.ERA!=='nap';return t==='cav'?-1:GUN[t]?2:T[t].melee||VEH[t]||(!old&&(t==='rifle'||t==='assault'||t==='para'||t==='escort'))?0:1;};
/** squads along a line from a to b: a long line is one wide rank, a short one goes deep with fighters in front and shooters behind. Guns stay at the back, horse on the ends */
function along(us,a,b){let dx=b.x-a.x,dz=b.z-a.z,L=hy(dx,dz);const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,R=K.SIM.RAD,sp=u=>2*(R[u.type]||2.3)*.94+.9;if(L<4){dx=1;dz=0;L=0;}else{dx/=L;dz/=L;}
 const fa=facing(us,cx,cz,dx,dz),fs=Math.sin(fa),fc=Math.cos(fa),ac=u=>(u.x-cx)*dx+(u.z-cz)*dz,out=[],hs=us.filter(u=>rank(u)===-1);let ft=[0,1,2].map(r=>us.filter(u=>rank(u)===r)).filter(g=>g.length);
 const h2=ft.length?Math.ceil(hs.length/2):0,hw=h2?sp(hs[0]):0,wide=L||Math.min(FX()*1.5,6*Math.max(1,...ft.map(g=>g.length))+hw*2*h2),room=Math.max(6,wide-(h2&&wide>30?hw*2:0));let row=0,ext=0;
 /* long enough for every foot squad abreast: one wide rank, guns still behind */{const f=us.filter(u=>rank(u)===0||rank(u)===1);if(L&&f.length>1&&Math.max(...f.map(sp))*(f.length-1)<=room){ft=[f,us.filter(u=>rank(u)===2)].filter(g=>g.length);}}
 const lay=(g,w)=>{const s=Math.max(...g.map(sp)),cap=Math.max(1,Math.floor(w/s)+1),rows=Math.ceil(g.length/cap),per=Math.ceil(g.length/rows);for(let i=0;i<g.length;i+=per){const o=g.slice(i,i+per).sort((p,q)=>ac(p)-ac(q)),gap=o.length>1?Math.max(s,Math.min(L?w/(o.length-1):s,s*2.6)):0;o.forEach((u,j)=>out.push([u,(j-(o.length-1)/2)*gap,row*5.6]));if(!row)ext=(o.length-1)/2*gap+s/2;row++;}};
 if(ft.length)for(const g of ft)lay(g,room);else lay(hs,wide);
 if(h2){const o=hs.sort((p,q)=>ac(p)-ac(q));o.forEach((u,i)=>{const lf=i<h2,j=lf?h2-1-i:i-h2;out.push([u,(lf?-1:1)*(ext+1.4+hw*(j%2+.5)),(j>>1)*5.6]);});}
 return{face:fa,at:out.map(([u,l,d])=>[u,cl(cx+dx*l-fs*d,-FX()+2,FX()-2),cl(cz+dz*l-fc*d,-FZ()+2,FZ()-2)]),as:out.map(([u,l,d])=>[u,dx<0?-l:l,d])};}
function arm(v){v=v===undefined?!armed:!!v;if(v&&(!on()||!force().length))v=false;armed=v;a0=null;clear();document.body.classList.toggle('lining',v);K.refresh(1);if(v)K.hint(K.coarse?'Slide your finger across the field. Your troops form a line where you draw it.':'Drag across the field. Your troops form a line where you draw it. Escape cancels.');else if(on())K.rehint();}
function down(p){if(!armed||!on()||!p)return false;a0=p;move(p);return true;}
function move(p){if(!a0||!p)return;ribbon(a0,p);const f=along(force(),a0,p);ghost(f.at.map(q=>[q[1],q[2],f.face]));}
function up(p){const a=a0;a0=null;clear();if(!a)return;const us=force();arm(false);if(!on()||!us.length)return;const f=along(us,a,p||a),b=K.battle,gid=K.gid();b.stay=1;
 for(const[u,x,z]of f.at){b.command(u,x,z,f.face,true,false,K.ERA!=='ww');u.gid=gid;u.grd=1;u.lnf=f.face;}if(b.drawn&&!b.L.base&&K.ERA!=='sea')b.drawn(f.as);const p1=p||a;plant(us,(a.x+p1.x)/2,(a.z+p1.z)/2);K.armyOrder('');K.voice('go');K.log((K.selList().length?title(K.selList())||us.length+(us.length===1?' squad':' squads'):'The army')+': forming your line.');}
const stop=()=>{if(armed)arm(false);a0=null;clear();};

/* ---------- Flank ---------- */
/* measured with tools/front/flank.cjs: swords and bows on foot lose more on the way round than they gain, so they are not offered it */
/** swing wide round the nearest enemies on the safer side, then hit them together. Horse that already stand on both wings go round both sides */
const swings=u=>mobile(u)&&!GUN[u.type]&&!u.inc&&(u.type==='cav'||VEH[u.type]||K.ERA==='ww'||K.ERA==='nap');
function flank(us){if(!on())return;us=us.filter(swings);if(!us.length)return K.toast('They are too slow to get round him. Send cavalry.',1);const mid=(L,k)=>L.reduce((s,u)=>s+u[k],0)/L.length,cx=mid(us,'x'),cz=mid(us,'z');
 const foes=K.battle.units.filter(e=>seen(e)&&!T[e.type].fly);let e0=null,bd=1e9;for(const e of foes){const d=hy(e.x-cx,e.z-cz);if(d<bd){bd=d;e0=e;}}if(!e0)return K.toast('No enemy in sight to flank',1);
 const C=foes.filter(e=>hy(e.x-e0.x,e.z-e0.z)<13),ex=mid(C,'x'),ez=mid(C,'z'),body=own().filter(u=>!us.includes(u)&&u.type!=='cav'&&!u.inc),ox=body.length?mid(body,'x'):cx,oz=body.length?mid(body,'z'):cz,L=hy(ex-ox,ez-oz)||1,ux=(ex-ox)/L,uz=(ez-oz)/L;/* his side is measured from the main body, which is who he is facing */let half=0;for(const e of C)half=Math.max(half,Math.abs((e.x-ex)*uz-(e.z-ez)*ux));
 /* s=1 is the right as you look at them, s=-1 the left */
 const hq=us.every(u=>u.type==='cav'||VEH[u.type]),reach=hq?17:8,back=hq?0:us.some(u=>!T[u.type].melee)?7:3,spot=(s,G)=>{const w=half+reach,x=ex-uz*s*w-ux*back,z=ez+ux*s*w-uz*back,X1=cl(x,-FX()+5,FX()-5),Z1=cl(z,-FZ()+5,FZ()-5);let c=hy(x-X1,z-Z1)*4+hy(X1-mid(G,'x'),Z1-mid(G,'z'))*.35;for(const e of foes)if(!C.includes(e)){const d=hy(e.x-X1,e.z-Z1);if(d<20)c+=(20-d)*2.2;}return{c,x:X1,z:Z1,s,ok:hy(X1-ex,Z1-ez)>=half+(hq?9:5)};};
 const off=u=>-(u.x-ex)*uz+(u.z-ez)*ux,A=us.filter(u=>off(u)<-half-6),Z=us.filter(u=>off(u)>half+6),both=A.length&&Z.length&&A.length+Z.length===us.length&&spot(-1,A).ok&&spot(1,Z).ok;
 const jobs=both?[[A,spot(-1,A)],[Z,spot(1,Z)]]:[[us,[spot(-1,us),spot(1,us)].filter(q=>q.ok).sort((p,q)=>p.c-q.c)[0]]];if(!jobs[0][1])return K.toast('There is no room to get round them here',1);
 const b=K.battle,foe=new Set(C.map(e=>e.id));b.stay=1;for(const[G,q]of jobs){const fa=Math.atan2(ex-q.x,ez-q.z),gid=G.length>1?K.gid():0,m={foe,us:new Map(),t:b.t,x:q.x,z:q.z},s=Math.max(...G.map(u=>2*(K.SIM.RAD[u.type]||2.3)*.94+.9)),per=Math.min(4,Math.ceil(Math.sqrt(G.length*1.6))),dx=Math.cos(fa),dz=-Math.sin(fa),ac=u=>(u.x-q.x)*dx+(u.z-q.z)*dz;
  /* a tight block that faces them when it gets there */const o=G.slice().sort((p,r)=>rank(p)-rank(r)||ac(p)-ac(r));for(let i=0;i<o.length;i+=per){const R=o.slice(i,i+per).sort((p,r)=>ac(p)-ac(r));R.forEach((u,j)=>{const l=(j-(R.length-1)/2)*s,d=i/per*5.6;b.command(u,q.x+dx*l-Math.sin(fa)*d,q.z+dz*l-Math.cos(fa)*d,fa,true,false,true);u.gid=gid;m.us.set(u.id,u.hd);});}
  if(G.length>1)b.group(G);runs.push(m);plant(G,q.x,q.z);}
 K.armyOrder('');K.voice('go');K.log((title(K.selList())||(us.length===1?us[0].name:us.length+' squads'))+(both?': swinging round both sides of them.':': swinging round them on the '+(jobs[0][1].s<0?'left.':'right.')));}
function strike(){const b=K.battle;if(!on()){runs=[];return;}runs=runs.filter(m=>{const L=[];for(const[id,hd]of m.us){const u=b.by.get(id);/* any order you give afterwards ends it for that squad */if(!u||!u.alive||u.hd!==hd||u.ret||u.rout||u.hf||u.order==='advance'||u.focus&&!u.au||u.pc)m.us.delete(id);else L.push(u);}if(!L.length)return false;
  const foe=b.units.filter(e=>seen(e)&&m.foe.has(e.id)),near=foe.length?foe:b.units.filter(e=>seen(e)&&!T[e.type].fly&&hy(e.x-m.x,e.z-m.z)<34),in1=L.filter(u=>!u.dest||hy(u.dest.x-u.x,u.dest.z-u.z)<4).length,met=L.some(u=>near.some(e=>hy(e.x-u.x,e.z-u.z)<7));
  if(in1<L.length*.7&&!met&&b.t-m.t<40)return true;for(const u of L){let e=null,d=1e9;for(const q of near){const k=hy(q.x-u.x,q.z-u.z);if(k<d){d=k;e=q;}}if(e)b.attack(u,e.id);}if(near.length)K.log('In position. Striking them from the side.');return false;});}

function reset(){bySet=null;keep=0;unhov();wing=new Map();tot={};st={};saidT={};sayT=-99;sig='';runs=[];armed=false;a0=null;clear();for(const f of flags)f.g.visible=false;document.body.classList.remove('lining');forB=null;}
let tk=0;function tick(){if(armed&&!on())stop();wave();const n=performance.now();if(keep&&n>keep){keep=0;clear();}if(tip&&!tip.hidden&&!on())unhov();if(n-tk<150&&n>=tk)return;tk=n;if(runs.length)strike();}
function key(e){if(!on())return false;const m=e.shiftKey&&/^Digit([1-8])$/.exec(e.code||'');if(m){const q=document.querySelectorAll('#divs [data-d]')[+m[1]-1];if(q)pick(q.dataset.d);return true;}const k=e.key.toLowerCase();if(k==='t'){arm();return true;}if(k==='k'){const s=K.selList();if(s.length)flank(s);else K.toast('Pick a wing or a squad first, then Flank',1);return true;}return false;}
return{on,bar,shown,title,whole,flash,hover,unhov,preview,clear,plant,arm,down,move,up,stop,flank,swings,reset,tick,key,split,all,pick,get armed(){return armed;},get wings(){return wing;},get runs(){return runs;},along};};})();
