/* High Ground: what a man hears of his own weapon. Every sound here is made from filtered noise and low waves as it is needed, so there are no files and no licences.
   A shot is a crack, a body, a push in the chest and the echo coming back off the trees; then the bolt is worked. */
window.HG_CLOSE=(get)=>{'use strict';
const R=Math.random;let live=0;
const ok=()=>{const c=get.actx;return c&&!get.muted&&get.noise&&live<46?c:null;};
/** a slice of noise through one filter: from hz f0 to f1, up in `a` seconds, gone in `d` */
let OUT=null;const dst=()=>OUT||get.bus;
/* his own weapon goes through a channel of its own that is driven hard, the way a gun close by overloads the ear: denser and heavier, not merely louder */
let GC=null,GB=null;function gun(){const c=get.actx;if(GC===c&&GB)return GB;GC=c;const i=c.createGain(),w=c.createWaveShaper(),lo=c.createBiquadFilter(),pk=c.createBiquadFilter(),o=c.createGain(),n=1024,k=new Float32Array(n);for(let q=0;q<n;q++){const x=q/(n-1)*2-1;k[q]=Math.tanh(x*2.6)/Math.tanh(2.6);}w.curve=k;w.oversample='2x';lo.type='lowshelf';lo.frequency.value=110;lo.gain.value=1.5;pk.type='peaking';pk.frequency.value=2600;pk.Q.value=.7;pk.gain.value=-2;i.gain.value=.85;o.gain.value=.74;i.connect(w);w.connect(lo);lo.connect(pk);pk.connect(o);o.connect(get.bus);return GB=i;}
function hiss(t,type,f0,f1,q,g,a,d){const c=get.actx,n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();n.buffer=get.noise;n.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+a+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0002,t+a+d);n.connect(f);f.connect(v);v.connect(dst());n.start(t,R()*.9);n.stop(t+a+d+.02);live++;n.onended=()=>{live--;v.disconnect();};}
/** a low wave that falls in pitch: the part that is felt */
function push(t,f0,f1,g,d){const c=get.actx,o=c.createOscillator(),v=c.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0002,t+d);o.connect(v);v.connect(dst());o.start(t);o.stop(t+d+.02);live++;o.onended=()=>{live--;v.disconnect();};}
/** a dull working noise: a bolt, a magazine, a strap. Never a ring */
const tick=(t,f,g,d)=>hiss(t,'bandpass',f*(.93+R()*.14),f*.7,1.6,g,.002,d||.035);
const W={rifle:{c:.50,b:.42,p:.55,e:.10,bolt:1},smg:{c:.24,b:.24,p:.26,e:.035},mg:{c:.30,b:.30,p:.40,e:.045},shotgun:{c:.46,b:.74,p:.92,e:.17,bolt:.95},scope:{c:.60,b:.46,p:.66,e:.15,bolt:1.35},musket:{c:.34,b:.62,p:.80,e:.14,lock:1},tube:{c:.20,b:.66,p:.7,e:.12},bolt:{c:.05,b:.16,p:.22,e:0},/* the modern ones: a hard flat crack, the carrier clattering back and forth, and the field throwing it back */ak:{c:.40,b:.40,p:.50,e:.050,ac:1},pk:{c:.44,b:.48,p:.62,e:.060,ac:1.2},sga:{c:.50,b:.80,p:.95,e:.15,ac:.9},dmr:{c:.70,b:.50,p:.72,e:.17,bolt:1.5}};
return{
 shot(k){const c=ok();if(!c)return;const w=W[k]||W.rifle,t=c.currentTime+.002,v=.92+R()*.16;
  const au=k==='smg'||k==='mg'||k==='ak'||k==='pk',big=k==='shotgun'||k==='sga'||k==='musket'||k==='tube'||k==='scope'||k==='dmr';OUT=gun();try{
  /* the crack, and the hard slap right behind it */hiss(t,'highpass',2600*v,1500,.7,w.c*1.25,.0008,.038);hiss(t+.004,'bandpass',1250*v,560,.5,w.c*1.7,.001,.060);
  /* the body of it, and the push in the chest */hiss(t,'lowpass',2300*v,280,.8,w.b*1.6,.002,big?.24:au?.085:.16);push(t,170*v,44,w.p*1.05,au?.085:.17);if(!au&&w.e)push(t+.012,74*v,31,w.p*.40,big?.34:.26);
  }finally{OUT=null;}
  /* what comes back: the ground first, then this wall and that bank of trees, then the whole field rolling away */if(w.e){const e=w.e;for(const[d,g,f]of au?[[.055,.6,900]]:[[.048,1.25,1250],[.093,.95,900],[.151,.70,700],[.232,.50,560]])hiss(t+d*(.9+R()*.2),'bandpass',f*v,f*.5,.7,e*g,.004,.075);hiss(t+.09,'bandpass',760*v,300,.6,e*1.7,.05,au?.45:.80);if(e>.09)hiss(t+.26,'lowpass',520*v,130,.6,e*1.5,.16,big?1.9:1.45);}
  if(w.ac){tick(t+.026,2100,.13*w.ac,.020);tick(t+.058,1500,.15*w.ac,.022);}
  if(w.lock)tick(t-.0015,1500,.16);
  if(w.bolt){const s=w.bolt;tick(t+.30*s,1500,.30);tick(t+.38*s,1050,.36,.05);tick(t+.55*s,1250,.33,.045);tick(t+.63*s,1700,.27);}},
 /** the air a blade or a spear moves */
 swing(k){const c=ok();if(!c)return;const t=c.currentTime+.03,h=k==='heavy';hiss(t,'bandpass',h?260:420,h?760:1500,1.3,h?.85:.52,.10,.13);hiss(t+.03,'highpass',2600,4200,.6,h?.05:.09,.07,.09);},
 /** it lands: weight first, then what it goes through. Turned aside is short and dry */
 land(k){const c=ok();if(!c)return;const t=c.currentTime;if(k==='turned'){hiss(t,'bandpass',1500,700,1.1,.30,.001,.06);push(t,190,80,.30,.08);return;}push(t,120,46,.62,.13);hiss(t,'lowpass',900,220,.9,.40,.002,.10);hiss(t+.018,'bandpass',1700,600,.8,.16,.006,.09);},
 /** hands on the weapon, spread over the whole reload */
 load(k,s,n0){const c=ok();if(!c)return;const t=c.currentTime;
  /* the modern drills: every noise falls on the moment the hands do it (md-arms.js). cloth, catch, metal on metal, never a ring */
  const cl_=(a,g=.10,d=.16)=>hiss(t+a*s,'bandpass',900+R()*500,600,.7,g,.05,d),ck=(a,f=1500,g=.34,d=.030)=>tick(t+a*s,f,g,d),clk=(a,g=.55)=>{tick(t+a*s,1250,g,.040);tick(t+a*s+.004,620,g*.9,.060);push(t+a*s,210,90,g*.28,.05);};
  if(k==='arx'){cl_(.02);ck(.13,1900,.26);cl_(.19,.14,.20);cl_(.40,.12,.18);ck(.585,1100,.30);clk(.645);ck(.74,900,.24);cl_(.80);return;}
  if(k==='arxE'){cl_(.03);cl_(.15,.12);ck(.30,1000,.40);ck(.318,1900,.30);push(t+.56*s,130,60,.20,.09);ck(.56,700,.20,.06);ck(.44,1100,.28);clk(.492);cl_(.62,.10);ck(.735,1350,.34,.05);clk(.808,.72);cl_(.88);return;}
  if(k==='pkx'||k==='pkxE'){cl_(.02);ck(.085,1500,.36);ck(.145,900,.36,.05);cl_(.22,.16,.25);cl_(.34,.12,.2);clk(.470,.42);for(let i=0;i<6;i++)ck(.54+i*.014,1700+R()*500,.13,.018);clk(.722,.80);ck(.80,1000,.22);ck(.875,1250,.42,.06);clk(.908,.62);return;}
  if(k==='sgx'||k==='sgxE'){const n=Math.max(1,n0||5);for(let i=0;i<n;i++){const q=a=>(i+a)/n;if(i===0&&k==='sgxE'){ck(q(.56),900,.34,.05);clk(q(.74),.62);continue;}cl_(q(.12),.05,.10);ck(q(.52),1500,.22);ck(q(.62),760,.34,.055);ck(q(.72),1900,.20,.02);}return;}
  if(k==='dmx'||k==='dmxE'){ck(.09,1200,.32);ck(.155,900,.34,.05);ck(.285,1700,.24);cl_(.36,.12,.2);clk(.645,.46);ck(.835,1000,.36,.05);ck(.905,1450,.34);return;}
  if(k==='rpx'){cl_(.05,.16,.25);cl_(.26,.14,.2);hiss(t+.46*s,'bandpass',700,1000,1.2,.16,.10,.14*s);clk(.645,.42);ck(.71,1300,.34);ck(.725,900,.30);cl_(.84);return;}
  if(k==='bolt'){ck(.22,1500,.34);ck(.42,1000,.38,.05);ck(.62,1250,.36,.045);ck(.78,1700,.30);return;}
  const P=k==='musket'?[[.06,700],[.20,520],[.34,900],[.42,600],[.52,900],[.60,600],[.80,1100],[.94,1600]]:k==='shells'?Array.from({length:Math.max(1,Math.round((s-.35)/.52))},(_,i,n=Math.max(1,Math.round((s-.35)/.52)))=>[(i+.52)/n,i%2?560:640]):k==='bow'?[[.15,600],[.45,420],[.70,380],[.92,1200]]:[[.05,1500],[.13,1000],[.34,520],[.58,760],[.64,1300],[.84,1500],[.91,1100]];for(const[a,f]of P)tick(t+a*s,f,(f<800?.62:.40)+R()*.08,f<800?.075:.045);},
 draw(){const c=ok();if(!c)return;const t=c.currentTime;for(let i=0;i<6;i++)hiss(t+i*.11,'bandpass',380+i*45,430+i*50,5,.32+i*.05,.03,.07);},
 /** a round going past his ear */
 near(){const c=ok();if(!c)return;const t=c.currentTime;hiss(t,'highpass',3600,1900,.8,.17+R()*.07,.001,.028);hiss(t+.012,'bandpass',2600,900,3,.07,.01,.14);},
 /** an arrow: a hiss that falls as it goes by, and the feathers fluttering */
 whiz(){const c=ok();if(!c)return;const t=c.currentTime,v=.85+R()*.3;hiss(t,'bandpass',2900*v,1050*v,2.6,.42,.05,.16);hiss(t+.02,'bandpass',5200*v,2100*v,3.5,.16,.03,.12);},
 hoof(g,k){const c=ok();if(!c)return;const t=c.currentTime,f=.85+R()*.3;push(t,95*f,40,.62*g,.085);hiss(t,'lowpass',k?1500:620*f,180,.9,.34*g,.003,.075);hiss(t+.012,'bandpass',1300*f,700,1.1,.10*g,.004,.05);},
 /** the air at a gallop */
 rush(k){const c=ok();if(!c||k<=0)return;const t=c.currentTime;hiss(t,'bandpass',420+260*k,560+420*k,.7,.20*k,.16,.34);hiss(t+.05,'highpass',2600,3600,.6,.035*k,.14,.28);},
 snort(){const c=ok();if(!c)return;const t=c.currentTime;hiss(t,'bandpass',900,420,1.3,.30,.03,.26);for(let i=0;i<7;i++)hiss(t+.05+i*.028,'bandpass',520,380,3,.20-i*.02,.006,.02);},
 breath(k){const c=ok();if(!c)return;const t=c.currentTime;hiss(t,'bandpass',700,1050,1.4,.16*k,.28,.22);hiss(t+.68,'bandpass',900,480,1.2,.21*k,.14,.42);},
 heart(k){const c=ok();if(!c)return;const t=c.currentTime;push(t,62,40,.55*k,.12);push(t+.19,54,36,.38*k,.13);},
 /** one boot: the ground, then the kit he carries */
 boot(k,g){const c=ok();if(!c)return;const t=c.currentTime,f=k==='wood'?[210,.42,1100,.06]:k==='wet'?[300,.30,1500,.16]:k==='stone'?[190,.30,2300,.09]:[120,.34,760,.12];push(t,f[0],f[0]*.45,f[1]*g,.07);hiss(t,k==='wet'?'bandpass':'lowpass',f[2]*(.85+R()*.3),f[2]*.5,.8,(k==='wet'?.30:.20)*g,.004,f[3]);if(R()<.55)hiss(t+.05,'bandpass',2100+R()*600,1500,1.2,.035*g,.012,.05);}
};};
