/* High Ground: the controller. One file for every place a pad is used: the menus and the map, commanding from above,
   on foot, mounted, in a tank, at a gun, flying a drone or an aeroplane. Buttons go in as the same keys, clicks and
   calls the keyboard and mouse use, so no rule of the game lives here.
   Standard layout: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View, 9 Menu, 10 L3, 11 R3, 12 up, 13 down, 14 left, 15 right. */
window.HG_PAD=K=>{'use strict';
const H=K.HGV,cv=K.cv,$=K.$,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v,DEAD=.16,HOLD=.38;
const FR=()=>K.front,AIR=()=>H.air;
const HELP=[
 ['On foot',[['Left stick','Move. Press it in to sprint'],['Right stick','Look. Press it in to strike'],['RT','Fire or strike'],['LT','Aim or block'],['A','Climb out of a trench, else dodge. Jump on horseback'],['B','Crouch. Slide while sprinting'],['X','Reload. Hold: bandage, or take over a machine gun'],['Y','Change view. Hold: lamp or visor'],['RB','Grenade'],['LB, held','Orders. Right stick picks, let go to give it. Left and right on the D-pad pick who hears it'],['LB with X, Y or B','Artillery orders in the Modern War'],['D-pad up','Follow me'],['D-pad down','Large map. Hold: lead as the general'],['D-pad left, right','Previous or next unit'],['View','Back to the battlefield from above'],['Menu','Pause']]],
 ['Commanding',[['Left stick','Move the pointer. At the edge of the screen the map moves'],['LT and left stick','Move the map'],['Right stick','Turn and zoom'],['A','Pick, order, or press a button. Hold it to drag'],['RT with A','Add to the pick, or drag a frame round squads'],['B','Let go of the pick'],['X','Attack'],['Y','Lead the picked squad yourself. Hold: fly a drone'],['LB','Hold'],['RB','Whole army'],['D-pad','Jump from button to button'],['L3, R3','Change the camera, follow the squad'],['View','Plan'],['Menu','Pause']]],
 ['Flying',[['Left stick','Drone: fly. Aeroplane: turn and throttle'],['Right stick','Steer'],['RT','Drone: set it off. Aeroplane: guns'],['A, B','Drone: up and down'],['A or RB','Aeroplane: bomb'],['D-pad','Aeroplane: what it should do'],['Y, LB','Aeroplane: view, next aeroplane'],['View','Leave']]],
 ['Menus',[['Left stick or D-pad','Choose'],['A','Press'],['B','Back'],['LB, RB','Previous or next campaign'],['D-pad left, right','Move a slider'],['Right stick','Scroll']]]];
const css=document.createElement('style');css.textContent=`#padC{position:fixed;left:0;top:0;width:0;height:0;z-index:9999;pointer-events:none}#padC[hidden]{display:none}#padC i{position:absolute;left:-13px;top:-13px;width:26px;height:26px;border:2.5px solid #fff;border-radius:50%;box-shadow:0 0 0 1.5px #000a,inset 0 0 0 1.5px #000a}#padC i:after{content:"";position:absolute;left:8.5px;top:8.5px;width:4px;height:4px;border-radius:50%;background:#f4c64a}#padC.hot i{border-color:#f4c64a}#padC.dn i{transform:scale(.8)}body.pad .frK kbd,body.pad .ord kbd,body.pad #mdQ,body.pad #mdL kbd{display:none}#padM{z-index:90}#padM .sheet{width:min(960px,94vw);max-width:none}#padM .pg{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:6px 34px;text-align:left}#padM h3{margin:12px 0 6px}#padM dl{display:grid;grid-template-columns:118px 1fr;gap:5px 12px;margin:0;font-size:13.5px;line-height:1.35}#padM dt{font-weight:700;color:#f4c64a}#padM dd{margin:0}`;document.head.appendChild(css);
const cur=document.createElement('div');cur.id='padC';cur.hidden=true;cur.innerHTML='<i></i>';document.body.appendChild(cur);
/* ---------- the page that lists the buttons ---------- */
let sheet=null;function help(on){if(!sheet){if(!on)return;sheet=document.createElement('div');sheet.id='padM';sheet.className='modal';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Controller buttons');sheet.innerHTML='<div class="sheet"><h2>Controller</h2><div class="pg">'+HELP.map(s=>'<section><h3>'+s[0]+'</h3><dl>'+s[1].map(r=>'<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>').join('')+'</dl></section>').join('')+'</div><div class="go"><button class="btn" id="padX">Close</button></div></div>';document.body.appendChild(sheet);$('padX').onclick=()=>help(false);
  addEventListener('keydown',e=>{if(sheet.hidden||e.pad)return;e.stopImmediatePropagation();if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();help(false);}},true);}
 if(on&&sheet.hidden&&K.screen==='game'&&K.battle&&K.battle.phase==='battle'&&!K.paused)pause();sheet.hidden=!on;}
{const at=$('btnIntro')&&$('btnIntro').closest('.srow');if(at){const r=document.createElement('div');r.className='srow';r.innerHTML='<span>Controller</span><button class="btn ghost sm" id="sPad">Show the buttons</button>';at.parentNode.insertBefore(r,at);$('sPad').onclick=()=>help(true);}}
/* ---------- keys and clicks, as if by hand ---------- */
const heldK=new Set();
function ev(type,key){const e=new KeyboardEvent(type,{key,bubbles:true,cancelable:true});e.pad=1;document.body.dispatchEvent(e);}
function tap(key){ev('keydown',key);ev('keyup',key);}
function hold(key,on){if(on===heldK.has(key))return;if(on)heldK.add(key);else heldK.delete(key);ev(on?'keydown':'keyup',key);}
function letGo(){for(const k of[...heldK])hold(k,false);}
const pause=()=>$('btnPause').click();
/* ---------- the pointer ---------- */
let px=innerWidth/2,py=innerHeight/2,press=null,layer='',rep=0;
const HIT='button,a[href],input,select,summary,[role="button"],[role="switch"],[tabindex="0"]';
const shown=e=>e&&!e.hidden&&e.getClientRects().length>0;
const at=()=>document.elementFromPoint(px,py);
const pick=()=>{const e=at();return e?e.closest(HIT)||e:null;};
function ptr(el,type,o={}){const m={pointermove:'mousemove'}[type],I={bubbles:true,cancelable:true,composed:true,clientX:px,clientY:py,pointerId:77,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:press?1:0,shiftKey:!!o.shift};el.dispatchEvent(new PointerEvent(type,I));if(m&&el!==cv)el.dispatchEvent(new MouseEvent(m,{...I,button:0}));}
/* the top sheet that is open has the pad to itself */
function topSheet(){let b=null,z=-1;for(const m of document.querySelectorAll('.modal,#dOrd')){if(!shown(m))continue;const q=+getComputedStyle(m).zIndex||0;if(q>=z){z=q;b=m;}}return b;}
function toEl(e){const r=e.getBoundingClientRect();px=r.left+r.width/2;py=r.top+r.height/2;}
function targets(root){const L=[];for(const e of root.querySelectorAll(HIT)){if(e.disabled||!shown(e))continue;const r=e.getBoundingClientRect();if(r.width<4||r.height<4||r.right<0||r.left>innerWidth)continue;if(getComputedStyle(e).visibility==='hidden')continue;const x=r.left+r.width/2,y=r.top+r.height/2;if(y>=0&&y<=innerHeight&&x>=0&&x<=innerWidth){const t=document.elementFromPoint(x,y);if(!t||!(e.contains(t)||t.contains(e)))continue;}else if(!e.closest('.sheet,.modal'))continue;L.push({e,x,y});}return L;}
function jump(dx,dy){const root=topSheet()||document,L=targets(root);let b=null,s=1e9;for(const q of L){const x=q.x-px,y=q.y-py,f=x*dx+y*dy,o=Math.abs(x*dy)+Math.abs(y*dx);if(f<6)continue;const v=f+o*2.2;if(v<s){s=v;b=q;}}if(!b)return;b.e.scrollIntoView({block:'nearest',inline:'nearest'});toEl(b.e);}
function slider(d){const e=at();if(!e||e.type!=='range')return false;const st=+e.step||1;e.value=+e.value+d*st;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;}
function down(shift){const e=pick();if(!e)return;const c=at()===cv;if(c&&(FR()&&FR().busy||AIR()&&AIR().on))return;press={e:c?cv:e,cv:c,shift};ptr(press.e,'pointerdown',{shift});}
function up(){if(!press)return;const p=press,same=p.cv||pick()===p.e;ptr(p.e,'pointerup',{shift:p.shift});press=null;if(!p.cv&&same&&p.e.isConnected&&p.e.type!=='range')p.e.click();}
function drop(){if(!press)return;const p=press;press=null;ptr(p.e,'pointercancel');}
/* ---------- one look at the pad ---------- */
let b=[],pb=[],hd=[],used=[],lt=0,on=false,odd=false,mode='';
const hit=i=>b[i]&&!pb[i],rel=i=>!b[i]&&pb[i];
/** held past the mark, once; and let go before it */
const long=i=>{if(b[i]&&!used[i]&&hd[i]>=HOLD){used[i]=1;return true;}return false;},short=i=>rel(i)&&!used[i];
/** a round dead zone, so slanting is as fast as straight, and finer near the middle */
function stick(x,y,c){const m=Math.hypot(x,y);if(!(m>DEAD))return[0,0];const v=Math.pow(Math.min(1,(m-DEAD)/(1-DEAD)),c)/m;return[x*v,y*v];}
function find(){const L=navigator.getGamepads?navigator.getGamepads():[];let g=null,o=false;for(const q of L){if(!q||!q.connected)continue;if(q.mapping==='standard'){if(!g||q.timestamp>g.timestamp)g=q;}else if(q.buttons.length>9)o=true;}if(!g&&o&&!odd){odd=true;K.toast('This controller has a layout the browser does not know',1);}return g;}
function clear(){letGo();drop();const f=FR(),a=AIR();if(f){f.tch.mx=f.tch.my=0;f.tch.run=false;f.but.fire=f.but.aim=false;}if(a){a.but.fire=a.but.bomb=false;if(a.drone)a.drone.but.go=a.drone.but.fire=false;}}
function wake(v){if(on===v)return;on=v;H.padOn=v;document.body.classList.toggle('pad',v);if(!v)cur.hidden=true;}
/* a hand back on the mouse puts the pad's pointer away */addEventListener('pointermove',e=>{if(e.isTrusted&&e.pointerType==='mouse'&&Math.abs(e.movementX)+Math.abs(e.movementY)>3)wake(false);},true);addEventListener('keydown',e=>{if(e.isTrusted)wake(false);},true);
addEventListener('blur',()=>{heldK.clear();press=null;});
function read(now){const dt=cl((now-lt)/1000,.001,.1);lt=now;const g=find();if(!g){if(pb.length){clear();pb=[];wake(false);if(K.screen==='game'&&K.battle&&K.battle.phase==='battle'&&!K.paused){pause();K.toast('Controller lost',1);}}return;}
 b=g.buttons.map(q=>q.pressed||q.value>.35);/* a button already down when the pad is first seen is not a press */if(!pb.length){pb=b.slice();used=b.map(v=>v?1:0);hd=b.map(()=>0);K.toast('Controller ready. Hold View to see the buttons');}
 const L=stick(g.axes[0],g.axes[1],1),R=stick(g.axes[2],g.axes[3],1.8);if(b.some((v,i)=>v&&!pb[i])||L[0]||L[1]||R[0]||R[1])wake(true);
 for(let i=0;i<b.length;i++){if(b[i]&&pb[i])hd[i]+=dt;else if(b[i]){hd[i]=0;used[i]=0;}}
 const f=FR(),a=AIR(),sh=topSheet(),pz=!$('pzBar').hidden,game=K.screen==='game'&&!sh&&!pz,m=game&&a&&a.on?(a.drone&&(a.drone.d||a.drone.end)?'drone':'plane'):game&&f&&f.busy&&!K.paused?'foot':'point';
 if(m!==mode){clear();/* what was held in the old place does nothing in the new one until it is let go */if(mode)for(let i=0;i<b.length;i++)if(b[i]){pb[i]=true;used[i]=1;}mode=m;}
 if(m==='foot')foot(f,L,R,dt);else if(m==='drone')drone(a.drone,L,R,dt);else if(m==='plane')plane(a,L,R,dt);else point(L,R,dt,sh,pz);
 cur.hidden=!(on&&m==='point');if(!cur.hidden){cur.style.transform='translate('+px+'px,'+py+'px)';cur.classList.toggle('dn',!!press);const t=at();cur.classList.toggle('hot',!!(t&&t.closest(HIT)));}
 for(let i=0;i<b.length;i++)if(!b[i])used[i]=0;pb=b;}
/* ---------- on foot, mounted, in the tank, at the gun ---------- */
const trench=()=>!!(H.netOn&&H.netOn());
function foot(f,L,R,dt){const s=f.state,B=f.unit;
 if(f.down){f.tch.mx=f.tch.my=0;f.but.fire=f.but.aim=false;if(hit(0))tap('e');else if(hit(1)||hit(8))tap('escape');else if(hit(9))pause();return;}if(!s)return;
 const gen=B&&B.gen,w=f.wheel,lead=f.mdLead&&f.mdLead.on();
 f.tch.mx=L[0];f.tch.my=L[1];if(b[10])f.tch.run=true;if(!L[0]&&!L[1])f.tch.run=false;f.but.fire=!!b[7];f.but.aim=!!b[6];
 if(w){/* the wheel of orders is open while LB is down */const d=Math.hypot(R[0],R[1]);if(d>.12)f.pickWheel((Math.round((Math.atan2(R[1],R[0])+PI/2)/(2*PI)*8)+8)%8);if(hit(14))f.scope=(f.scope+2)%3;if(hit(15))f.scope=(f.scope+1)%3;
  if(lead){const i=hit(2)?'5':hit(3)?'6':hit(1)?'7':'';if(i){for(const n of[1,2,3])used[n]=1;f.closeWheel(true);tap(i);return;}}
  if(!b[4])f.closeWheel();return;}
 f.look(R[0]*1320*dt,R[1]*900*dt);
 if(hit(4)){f.openWheel();return;}
 if(hit(0)){if(gen)f.rally();else if(f.role==='horse')tap('x');else{if(f.role==='foot'&&trench()&&!s.clb){hold('w',L[1]<-.3);hold('s',L[1]>.3);hold('a',L[0]<-.3);hold('d',L[0]>.3);tap(' ');for(const k of['w','a','s','d'])hold(k,false);}if(FR().state===s&&!s.clb)f.dodge(Math.abs(L[0])>.3?Math.sign(L[0]):0,Math.abs(L[0])>.3?0:-1);}}
 if(hit(1))f.crouch();if(hit(2))f.reload();if(long(2))tap('b');if(short(3))f.nextView();if(long(3))tap(gen?'h':'l');if(hit(5))f.grenade();if(hit(11))gen?tap('z'):f.jab();
 if(hit(12))lead?tap('1'):f.callBand();if(short(13))tap('m');if(long(13))tap('n');if(hit(15))f.nextUnit(1);if(hit(14))f.nextUnit(-1);
 if(short(8))f.leave();if(long(8))help(true);if(hit(9))pause();}
/* ---------- in the air ---------- */
function drone(d,L,R,dt){if(!d.d)return;d.but.go=false;hold('w',L[1]<-.35);hold('s',L[1]>.35);hold('a',L[0]<-.35);hold('d',L[0]>.35);hold(' ',b[0]||b[5]);hold('c',b[1]||b[4]);d.look(R[0]*1150*dt,R[1]*850*dt);if(hit(7))d.but.fire=true;if(short(8))d.leave(1);else if(long(8))help(true);if(hit(9))pause();}
function plane(a,L,R,dt){if(!a.plane){if(hit(1)||hit(8))a.leave();return;}hold('w',L[1]<-.35);hold('s',L[1]>.35);hold('a',L[0]<-.35);hold('d',L[0]>.35);a.look(R[0]*1320*dt,R[1]*1000*dt);a.but.fire=!!b[7];a.but.bomb=!!(b[0]||b[5]);if(hit(3))tap('v');if(hit(4))tap('e');for(let i=0;i<4;i++)if(hit(12+i))tap(''+(i+1));if(short(8))a.leave();else if(long(8))help(true);if(hit(9))pause();}
/* ---------- the pointer: menus, the map, and commanding ---------- */
function first(sh){const s=sh||(K.screen==='game'?null:$(K.screen));if(!s)return;const e=[...s.querySelectorAll('.btn:not(.ghost)')].find(shown)||s.querySelector('.mn.next,.mn.cur');if(e&&shown(e)){toEl(e);}}
function back(sh,pz){if(sh){if(sh.id==='padM')help(false);else if(sh.id==='dOrd'){const x=$('dOrdX');if(x)x.click();}else tap('Escape');}else if(pz)pause();else if(K.screen==='map'){const c=$('mBack');if(c)c.click();}else if(K.screen==='game')tap('Escape');}
function point(L,R,dt,sh,pz){const field=K.screen==='game'&&!sh,busy=FR()&&FR().busy||AIR()&&AIR().on,bt=K.battle,fight=field&&!busy&&bt&&bt.phase==='battle',id=K.screen+(sh?sh.id:'')+(pz?'p':'');
 if(id!==layer){layer=id;drop();if(sh||pz||K.screen!=='game')first(pz&&!sh?$('pzBar'):sh);else{px=innerWidth/2;py=innerHeight/2;}}
 px=cl(px,0,innerWidth-1);py=cl(py,0,innerHeight-1);
 const pan=field&&!busy&&b[6];if(!pan&&(L[0]||L[1])){const c=Math.hypot(L[0],L[1]),v=(260+840*c)*dt;px=cl(px+L[0]*v,0,innerWidth-1);py=cl(py+L[1]*v,0,innerHeight-1);if(press)ptr(press.e,'pointermove',{shift:press.shift});else if(at()===cv)ptr(cv,'pointermove');}
 const E=5,go=field&&!busy;hold('a',!!go&&(pan?L[0]<-.3:px<E&&L[0]<-.3));hold('d',!!go&&(pan?L[0]>.3:px>innerWidth-1-E&&L[0]>.3));hold('w',!!go&&(pan?L[1]<-.3:py<E&&L[1]<-.3));hold('s',!!go&&(pan?L[1]>.3:py>innerHeight-1-E&&L[1]>.3));
 if(R[0]||R[1]){if(go){const turn=Math.abs(R[0])>Math.abs(R[1]);cv.dispatchEvent(new WheelEvent('wheel',{deltaY:turn?-R[0]*620*dt:R[1]*900*dt,shiftKey:turn,clientX:px,clientY:py,bubbles:true,cancelable:true}));}else{let e=at();while(e&&e!==document.body&&!(e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY)))e=e.parentElement;if(e)e.scrollTop+=R[1]*1100*dt;}}
 if(hit(0))down(b[7]);if(rel(0))up();
 for(const[i,x,y]of[[12,0,-1],[13,0,1],[14,-1,0],[15,1,0]]){if(hit(i))rep=HOLD;else if(b[i]&&(rep-=dt)<=0)rep=.11;else continue;if(!(x&&slider(x)))jump(x,y);break;}
 if(hit(1)){drop();back(sh,pz);return;}
 if(hit(9)){if(sh)back(sh,pz);else if(field&&(pz||bt&&bt.phase==='battle'))pause();return;}
 if(long(8)){help(!(sheet&&!sheet.hidden));return;}
 if(K.screen==='map'&&!sh){if(hit(4)&&$('wPrev'))$('wPrev').click();if(hit(5)&&$('wNext'))$('wNext').click();}
 if(!fight||pz)return;
 if(hit(2))tap('g');if(hit(4))tap('h');if(hit(5))tap('tab');if(short(3))tap('c');if(long(3))tap('x');if(short(8))tap('p');if(hit(10))tap('v');if(hit(11))tap('f');}
function loop(now){requestAnimationFrame(loop);try{read(now);}catch(e){if(!loop.e){loop.e=1;console.error(e);}}}requestAnimationFrame(loop);
H.pad={get mode(){return mode;},get at(){return[px,py];},to(x,y){px=x;py=y;},help,HELP};return H.pad;};
