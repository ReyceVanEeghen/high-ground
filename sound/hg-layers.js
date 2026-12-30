/* High Ground: a battle heard from inside it. A shell that lands beside you is a slap, a body, a push in the chest and then earth pattering down; the same shell a field away is a flat
   thump with its echo; from over the hill it is only a roll of air that comes late. Every blast and burst is put together from those layers by how far off it was.
   Made from filtered noise and low waves as it is needed: no files, no licences. Nothing here rings. */
window.HG_LAYERS=K=>{'use strict';const R=Math.random,max=Math.max,min=Math.min,cl=(v,a,b)=>v<a?a:v>b?b:v;let live=0,bed=null;
/* a man struck as he drops out of the fight is nowhere for a moment. A sound asked for there used to throw, and every squad after him missed that frame */const at=(x,z)=>x-x===0&&z-z===0;
const ok=()=>{const c=K.actx;return c&&!K.muted&&K.noise&&live<(K.coarse?26:64)?c:null;};
const end=(n,v)=>{live++;n.onended=()=>{live--;v.disconnect();};};
/** a slice of noise through one filter: hz f0 to f1, up in `a` seconds, gone in `d` */
const hiss=(o,t,type,f0,f1,q,g,a,d)=>{const c=K.actx,n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();n.buffer=K.noise;n.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+a+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0002,t+a+d);n.connect(f);f.connect(v);v.connect(o);n.start(t,R()*.9);n.stop(t+a+d+.02);end(n,v);};
const push=(o,t,f0,f1,g,d)=>{const c=K.actx,w=c.createOscillator(),v=c.createGain();w.type='sine';w.frequency.setValueAtTime(f0,t);w.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(.0002,t+d);w.connect(v);v.connect(o);w.start(t);w.stop(t+d+.02);end(w,v);};
/** how far the ear is: the camera down among them, or high above looking on */
const far=(x,z)=>{const p=K.camera.position;return Math.hypot(x-p.x,p.y-K.curH(x,z),z-p.z);};
let lastB=-9;
/** a blast of reach r at x,z */
function boom(x,z,r,arm){const c=ok();if(!c||!at(x,z))return;if(!(r>0))r=3;{const F=K.field&&K.field();if(F&&F.boom(x,z,r,arm))return;if(arm==='g')arm=0;}const d=far(x,z),t=c.currentTime+min(.5,max(0,d-12)/340)+.004;if(t-lastB<.05)return;lastB=t;const s=cl(r/3.6,.6,1.7),n=cl(1-d/46,0,1),m=cl(1-Math.abs(d-55)/90,0,1),f=cl((d-45)/110,0,1),o=K.bus(.10+.12*m,x,z);
 if(n>0){/* beside you */hiss(o,t,'highpass',2600,900,.6,.85*n*n,.001,.05);hiss(o,t,'lowpass',1700,110,.7,1.05*n*s,.004,.34*s);push(o,t,92,26,1.15*n*s,.62*s);hiss(o,t+.05,'lowpass',420,60,.6,.52*n*s,.03,2.6*s);
  /* and what went up comes down */if(d<26){const k=K.coarse?7:15;for(let i=0;i<k;i++){const q=t+.55+R()*R()*2.3;hiss(o,q,'lowpass',arm?1500:700+R()*500,260,.8,(.10+R()*.20)*n,.001,.03+R()*.06);}hiss(o,t+.5,'bandpass',2600,1500,.6,.05*n,.35,1.4);}
  if(arm)hiss(o,t+.01,'bandpass',1500,620,1.2,.4*n,.002,.16);}
 if(m>0){/* across the field: no crack left, a thump and the ground giving it back */hiss(o,t,'lowpass',620,90,.7,.55*m*s,.008,.5);push(o,t,70,28,.62*m*s,.55);hiss(o,t+.16+R()*.08,'bandpass',360,180,.7,.16*m,.05,.6);hiss(o,t+.42+R()*.15,'bandpass',260,130,.7,.10*m,.09,.9);}
 if(f>0){/* over the hill */hiss(o,t+f*.12,'lowpass',170,55,.6,.55*f*s,.10,1.9);push(o,t+f*.1,44,24,.30*f*s,1.2);}}
/** rounds going off: n of them, gap seconds apart. big: a heavier gun */
let lastG=-9;function burst(x,z,n,gap,big){const c=ok();if(!c||!at(x,z))return;const d=far(x,z);if(d>150)return;{const F=K.field&&K.field();if(F&&F.report(big?'mg':'rifle',x,z,n,gap))return;}const t0=c.currentTime+min(.4,max(0,d-12)/340)+.004;if(t0-lastG<.03)return;lastG=t0;const nr=cl(1-d/42,0,1),m=cl(1-d/130,0,1),o=K.bus(.12,x,z),st=nr>.25?1:2;for(let i=0;i<n;i+=st){const t=t0+i*gap,a=.85+R()*.3;if(nr>0)hiss(o,t,'highpass',2300*a,1300,.7,.38*nr,.001,.03);hiss(o,t,'lowpass',(big?760:1050)*a,190,.8,.42*m,.002,.08);push(o,t,(big?105:130)*a,48,.42*m,.08);}
 /* the last of it rolls away */hiss(o,t0+n*gap+.05,'bandpass',620,240,.7,.09*m,.04,.7);}
/** man against man: 1 it lands, 2 it is turned aside. Wood and cloth, never a ring */
let lastH=-9;function blow(k,x,z){const c=ok();if(!c||!at(x,z))return;const d=far(x,z),g=cl(1-d/30,0,1);if(g<=0)return;const t=c.currentTime+.002;if(t-lastH<.05)return;lastH=t;const o=K.bus(.05,x,z);if(k===1){push(o,t,125,48,.55*g,.11);hiss(o,t,'lowpass',950,220,.9,.42*g,.002,.08);hiss(o,t+.02,'bandpass',1500,520,.8,.13*g,.008,.10);}else{hiss(o,t,'bandpass',980+R()*300,560,2.2,.55*g,.001,.045);hiss(o,t+.012,'bandpass',420,300,1.6,.40*g,.001,.06);push(o,t,210,95,.26*g,.05);}}
/** the ground never quite stops shaking: a low roll that grows with the fighting */
let want=0;function tick(dt,heat){const c=K.actx;if(!c||!K.noise)return;const on=!K.muted&&heat>0;if(!bed){if(!on)return;const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=K.noise;n.loop=true;n.playbackRate.value=.35;f.type='lowpass';f.frequency.value=82;f.Q.value=.5;g.gain.value=0;n.connect(f);f.connect(g);g.connect(K.comp);n.start();bed={n,g,t:0};}
 if((bed.t-=dt)<=0){bed.t=.35+R()*.9;want=on?heat*(.35+R()*.65)*.55:0;bed.g.gain.setTargetAtTime(isFinite(want)?want:0,c.currentTime,.45);}}
return{boom,burst,blow,tick,get live(){return live;}};};
