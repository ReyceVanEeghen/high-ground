/* High Ground: inside your own tank. The gun goes off over your head, the breech drops open, the spent case comes out and rings on the deck, the loader finds the next round, drives it home,
   and the block slams shut the moment you can fire again. Under it all the engine, the tracks and the turret gear, each following what the tank is really doing.
   Clips are built by tools/sound/tank.py. They are fetched the first time you take a vehicle, so a battle without one costs nothing. Presentation only. */
window.HG_TANK=K=>{'use strict';const R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v,B={},LOOPS=['bed_tkidle','bed_tkrun','bed_tktrack','bed_tktrav'],LEAD=.12;
/* clip: takes, loudness, pitch spread */
const C={slap:[2,1.0,.03],open:[2,.46,.04],case:[4,.66,.05],rack:[2,.34,.05],ram:[2,.40,.05],shut:[2,.56,.03],hit:[3,.85,.06],ping:[3,.34,.10],brass:[3,.24,.08],dry:[1,.30,.04],stop:[1,.16,.05]};
const PACE=.62;/* battle seconds to a real one, as in index.html */
let rev=0,n=null,on='',live=0,shot=null,trT=0,last={},took={};
const get=k=>{if(B[k]||!K.actx)return;B[k]=1;fetch('sound/'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>new Promise((y,q)=>K.actx.decodeAudioData(a,y,q))).then(b=>{B[k]=b;}).catch(()=>{B[k]=null;setTimeout(()=>{if(B[k]===null)delete B[k];},8000);});};
const load=gun=>{for(const k of LOOPS)get(k);for(const k in C)if(gun||k==='hit'||k==='ping')for(let i=0;i<C[k][0];i++)get('tk_'+k+(C[k][0]>1?i:''));};
const buf=k=>{const b=B[k];return b&&b!==1?b:null;};
/** the wires: loops and single sounds each go through their own armour, because the engine is behind you and the breech is at your elbow */
function build(){const c=K.actx,o=n={v:{},hull:c.createBiquadFilter(),in:c.createBiquadFilter(),g:c.createGain(),gi:c.createGain()};for(const f of[o.hull,o.in]){f.type='lowpass';f.Q.value=.4;f.frequency.value=2000;}o.g.gain.value=0;o.gi.gain.value=1;o.hull.connect(o.g);o.g.connect(K.bus);o.in.connect(o.gi);o.gi.connect(K.bus);}
function spin(k){const b=buf(k);if(!b||n.v[k])return n.v[k];const c=K.actx,s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;/* the clip is wrapped round, so any stretch of this length closes on itself */s.loopStart=LEAD;s.loopEnd=LEAD+LEN[k];g.gain.value=0;s.connect(g);g.connect(n.hull);s.start(0,LEAD+R()*LEN[k]*.9);return n.v[k]={s,g};}
const LEN={bed_tkidle:5.625,bed_tkrun:5.211429,bed_tktrack:5.7,bed_tktrav:3.2};
/** one sound. Never the same take twice running, never quite the same pitch */
function one(k,g=1,wait=0){if(!n||K.muted||live>9)return;/* in the modern war nothing rings: a round on the plate is a flat blow, the case lands dull on the matting, the empties go into a bag */const H=K.HGV,md=H&&H.sf&&H.field;if(md&&k==='brass')return;if(md&&k==='ping'){const p=K.camera.position;md.strike('steel',p.x+.5,p.z+.5,1.1*g);return;}const q=C[k];let i=R()*q[0]|0;if(q[0]>1&&i===last[k])i=(i+1)%q[0];const b=buf('tk_'+k+(q[0]>1?i:''));if(!b)return;last[k]=i;const c=K.actx,s=c.createBufferSource(),v=c.createGain();s.buffer=b;s.playbackRate.value=1+(R()-.5)*2*q[2];v.gain.value=q[1]*g*(.9+R()*.2);s.connect(v);if(md&&k==='case'){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=620;f.Q.value=.3;v.gain.value*=.8;v.connect(f);f.connect(n.in);}else v.connect(n.in);live++;s.onended=()=>{live--;v.disconnect();};s.start(c.currentTime+wait);took[k]=(took[k]||0)+1;}
function stop(){const o=n;n=null;on='';shot=null;if(!o)return;const t=K.actx.currentTime;for(const p of[o.g,o.gi])p.gain.setTargetAtTime(0,t,.10);setTimeout(()=>{for(const k in o.v)try{o.v[k].s.stop();}catch(_){}try{o.g.disconnect();o.gi.disconnect();}catch(_){}},700);}
const VOICE={tank:[1,1],stug:[.94,1.05],htrack:[1.22,.55],acar:[1.38,0]};/* how high the engine sits, how much track there is */
return{
 /** you climb in */
 start(t){stop();on=t;rev=0;},stop,
 /** the battle has stopped: so does the noise */
 hush(){if(n){const t=K.actx.currentTime;n.g.gain.setTargetAtTime(0,t,.08);n.gi.gain.setTargetAtTime(0,t,.05);}},
 /** the gun has fired. left: seconds of battle until it may fire again */
 fire(left){shot={dur:left,t:0,k:0};one('slap');},
 /** you pull the trigger on an empty breech */
 dry(){const t=K.actx?K.actx.currentTime:0;if(t-(last.dryT||-9)<.35)return;last.dryT=t;one('dry');},
 /** something strikes the armour. f: how much of the hull it cost */
 hit(f){const t=K.actx?K.actx.currentTime:0,big=f>.035;if(t-(last.hitT||-9)<(big?.30:.45))return;last.hitT=t;if(big)one('hit',cl(.55+f*3,.6,1.15));else one('ping',cl(.5+f*22,.5,1));},
 /** the machine gun's empties */
 brass(){one('brass');},
 /** each frame. v: speed, m: top speed, w: how fast the hull turns, tr: how fast the turret turns (0 to 1), left: battle seconds until loaded, view: 1 outside, 0 inside, seat 2: at the sight */
 tick(dt,q){const c=K.actx;if(!on||!c)return;if(!n){build();load(on==='tank'||on==='stug');}const t=c.currentTime,quiet=K.muted||K.paused,out=q.view!==0,sight=q.seat===2,V=VOICE[on]||VOICE.tank,l=cl(Math.abs(q.v)/q.m,0,1),w=Math.min(1,Math.abs(q.w)*1.4),work=cl(l*.85+w*.45+(q.push&&l<.9?.18:0),0,1);
  n.hull.frequency.setTargetAtTime(out?5200:sight?1150:3000,t,.12);n.in.frequency.setTargetAtTime(out?1500:sight?12000:8500,t,.08);/* a gun going off beside you takes the engine out of your ears for a second */const dull=shot?1-.6*Math.exp(-shot.t*1.5):1;n.g.gain.setTargetAtTime((quiet?0:out?.75:sight?1.1:.95)*dull,t,shot&&shot.t<.1?.02:.12);n.gi.gain.setTargetAtTime(quiet?0:out?.42:sight?1:.85,t,.06);
  const set=(k,g,r)=>{const s=spin(k);if(!s)return;s.g.gain.setTargetAtTime(g,t,.14);s.s.playbackRate.setTargetAtTime(cl(r,.4,2.4),t,.20);};
  /* revs rise before the hull moves and fall after it stops */rev+=(work-rev)*Math.min(1,dt*(work>rev?2.6:1.5));set('bed_tkidle',.27*Math.pow(1-cl(rev*1.5,0,1),.6),V[0]*(1+rev*.9));set('bed_tkrun',.42*Math.pow(cl(rev*1.7,0,1),.7),V[0]*(.62+rev*.52));
  const tk=Math.max(l,w*.45);set('bed_tktrack',V[1]*.36*Math.pow(tk,.8),.38+tk*.80);
  const tr=cl(q.tr||0,0,1);set('bed_tktrav',tr>.04?.22*(.45+.55*tr):0,.74+tr*.30);if(tr>.25)trT+=dt;else if(tr<.05){if(trT>.35&&!out&&!quiet)one('stop',.8);trT=0;}
  /* the drill. The first half runs on the clock in your ears, the second is counted back from the moment the gun is ready, so the breech shutting always means what it says */
  if(shot&&!K.paused){const s=shot;s.t+=dt;const rem=q.left/PACE,E=[[s.t>=.20,'open'],/* outside you see it fall in the grass; inside it is on the deck at once */[s.t>=(out?1.40:.42),'case'],[s.t>1.1&&rem<=2.35,'rack'],[rem<=1.05,'ram'],[rem<=.13,'shut']];while(shot&&s.k<5&&E[s.k][0]){one(E[s.k][1]);if(++s.k>4)shot=null;}}},
 get debug(){return{on,live,loaded:Object.keys(B).filter(k=>buf(k)).length,bad:Object.keys(B).filter(k=>B[k]===null),took,loops:n?Object.keys(n.v):[],stage:shot?shot.k:-1};}};};
