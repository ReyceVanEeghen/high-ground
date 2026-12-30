/* High Ground: what a man hears of his own weapon. Every sound here is made from filtered noise and low waves as it is needed, so there are no files and no licences.
   A shot is a crack, a body, a push in the chest and the echo coming back off the trees; then the bolt is worked. */
window.HG_CLOSE=(get)=>{'use strict';
const R=Math.random,cl1=v=>v<.6?.6:v>1.5?1.5:v;let live=0;
const ok=()=>{const c=get.actx;return c&&!get.muted&&get.noise&&live<120?c:null;};
/** a slice of noise through one filter: from hz f0 to f1, up in `a` seconds, gone in `d` */
let OUT=null;const dst=()=>OUT||get.bus;
/* his own weapon goes through a channel of its own that is driven hard, the way a gun close by overloads the ear: denser and heavier, not merely louder */
let GC=null,GB=null;function gun(){const c=get.actx;if(GC===c&&GB)return GB;GC=c;const i=c.createGain(),w=c.createWaveShaper(),lo=c.createBiquadFilter(),pk=c.createBiquadFilter(),o=c.createGain(),n=1024,k=new Float32Array(n);for(let q=0;q<n;q++){const x=q/(n-1)*2-1;k[q]=Math.tanh(x*2.6)/Math.tanh(2.6);}w.curve=k;w.oversample='2x';lo.type='lowshelf';lo.frequency.value=110;lo.gain.value=1.5;pk.type='peaking';pk.frequency.value=2600;pk.Q.value=.7;pk.gain.value=-2;i.gain.value=.85;o.gain.value=.74;i.connect(w);w.connect(lo);lo.connect(pk);pk.connect(o);o.connect(get.bus);return GB=i;}
function hiss(t,type,f0,f1,q,g,a,d){const c=get.actx,n=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();n.buffer=get.noise;n.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+a+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0002,t+a+d);n.connect(f);f.connect(v);v.connect(dst());n.start(t,R()*.9);n.stop(t+a+d+.02);live++;n.onended=()=>{live--;v.disconnect();};}
/** a low wave that falls in pitch: the part that is felt */
function push(t,f0,f1,g,d){const c=get.actx,o=c.createOscillator(),v=c.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g,t+.004);v.gain.exponentialRampToValueAtTime(.0002,t+d);o.connect(v);v.connect(dst());o.start(t);o.stop(t+d+.02);live++;o.onended=()=>{live--;v.disconnect();};}
/** a dull working noise: a bolt, a magazine, a strap. Never a ring */
const tick=(t,f,g,d)=>hiss(t,'bandpass',f*(.93+R()*.14),f*.7,1.6,g,.002,d||.035);
/** iron meeting iron: a hard edge, a short hollow body, and a little weight behind it */
const clack=(t,f,g)=>{hiss(t,'bandpass',f*2.4*(.95+R()*.1),f*2,3,g*.55,.0008,.012);hiss(t+.001,'bandpass',f*(.95+R()*.1),f*.8,2.6,g,.001,.034);push(t,f*.22,f*.12,g*.34,.045);};
/** a part running in its groove */
const slide=(t,d,f,g)=>hiss(t,'bandpass',f,f*1.35,1.3,g,d*.45,d*.55);
/** wood, or a palm on it */
const knock=(t,f,g)=>{push(t,f,f*.55,g,.07);hiss(t,'lowpass',f*4,f*1.6,.9,g*.6,.001,.04);};
/** a spent case on the ground: two small dull taps, never a bell */
const drop=t=>{hiss(t,'bandpass',2700+R()*500,2200,5,.085,.0008,.018);hiss(t+.06+R()*.05,'bandpass',2200+R()*500,1800,5,.045,.0008,.014);};
/* c the crack, b the body, p the push in the chest, e what comes back off the ground and the trees, lo how deep it sits */
const W={rifle:{c:.56,b:.42,p:.56,e:.11,lo:1},smg:{c:.24,b:.22,p:.24,e:.030,lo:1.25,au:1},mg:{c:.30,b:.30,p:.40,e:.040,lo:1.05,au:1},shotgun:{c:.42,b:.72,p:.92,e:.16,lo:.78},scope:{c:.62,b:.46,p:.66,e:.15,lo:.92},musket:{c:.26,b:.62,p:.76,e:.17,lo:.62,pow:1},tube:{c:.20,b:.66,p:.7,e:.12,lo:.7},bolt:{c:.05,b:.16,p:.22,e:0,lo:1},/* the modern ones: a hard flat crack, the carrier clattering back and forth, and the field throwing it back */ak:{lo:1.1,au:1,c:.40,b:.40,p:.50,e:.050,ac:1},pk:{lo:.95,au:1,c:.44,b:.48,p:.62,e:.060,ac:1.2},sga:{lo:.78,c:.50,b:.80,p:.95,e:.15,ac:.9},dmr:{lo:.88,c:.70,b:.50,p:.72,e:.17,bolt:1.5}};
return{
 /** gap: how long until the next round can go. The hand on the bolt keeps the same time (visuals/hg-firearms.js), so what you hear is what you see */
 shot(k,gap){const c=ok();if(!c)return;/* the weapons of the modern war are whole waves of their own: sound/md-field.js */{const H=get.HGV,fd=H&&H.sf&&H.field;if(fd&&fd.own(k==='tube'?k:k==='mg'?'pk':k==='shotgun'?'sga':k==='rifle'||k==='smg'?'ak':k==='scope'?'dmr':k,gap||.2))return;}const w=W[k]||W.rifle,t=c.currentTime+.002,v=(.93+R()*.14)*w.lo;
  const au=w.au,big=k==='shotgun'||k==='sga'||k==='musket'||k==='tube'||k==='scope'||k==='dmr';OUT=gun();try{
  /* the crack, and the hard slap right behind it */hiss(t,'highpass',2600*v,1500,.7,w.c*1.25,.0008,.038);hiss(t+.004,'bandpass',1250*v,560,.5,w.c*1.7,.001,.060);
  /* the body of it, and the push in the chest */hiss(t,'lowpass',2300*v,280,.8,w.b*1.6,.002,big?.24:au?.085:.16);push(t,170*v,44,w.p*1.05,au?.085:.17);if(!au&&w.e)push(t+.012,74*v,31,w.p*.40,big?.34:.26);
  }finally{OUT=null;}
  /* what comes back: the ground first, then this wall and that bank of trees, then the whole field rolling away */if(w.e){const e=w.e;for(const[d,g,f]of au?[[.055,.6,900]]:[[.048,1.25,1250],[.093,.95,900],[.151,.70,700],[.232,.50,560]])hiss(t+d*(.9+R()*.2),'bandpass',f*v,f*.5,.7,e*g,.004,.075);hiss(t+.09,'bandpass',760*v,300,.6,e*1.7,.05,au?.45:.80);if(e>.09)hiss(t+.26,'lowpass',520*v,130,.6,e*1.5,.16,big?1.9:1.45);}
  if(w.ac){tick(t+.026,2100,.13*w.ac,.020);tick(t+.058,1500,.15*w.ac,.022);}
  if(w.pow)/* loose powder still burning as it leaves */hiss(t+.03,'bandpass',2600,1200,.8,.10,.02,.24);
  if(k==='rifle'||k==='scope'){const g=gap||.95;clack(t+.27*g,1500,.20);slide(t+.35*g,.14*g,1900,.085);clack(t+.505*g,1050,.30);slide(t+.58*g,.11*g,2100,.080);clack(t+.70*g,1250,.32);clack(t+.81*g,1750,.17);drop(t+.505*g+.44);}
  else if(k==='shotgun'){const g=gap||.92;slide(t+.26*g,.14*g,1300,.13);clack(t+.42*g,820,.42);slide(t+.54*g,.18*g,1450,.12);clack(t+.74*g,980,.46);drop(t+.42*g+.46);}
  else if(k==='smg'){/* the bolt runs back and slams home between rounds */tick(t+.030,2600,.13,.016);tick(t+.078,1900,.17,.022);if(R()<.3)drop(t+.40+R()*.1);}
  else if(k==='bolt'){/* the string lets go and the bow jumps */knock(t,210,.42);hiss(t+.012,'bandpass',300,210,7,.30,.003,.16);clack(t,1300,.18);}},
 /** the lock: flint down the steel, or a match dipped in the pan, and the powder catching */
 pan(k){const c=ok();if(!c)return;const t=c.currentTime+.001;if(k==='flint'){clack(t,1650,.46);hiss(t+.003,'highpass',4200,6000,.7,.22,.001,.022);}else knock(t,320,.22);hiss(t+.010,'highpass',3000,5200,.6,.30,.008,.085);hiss(t+.012,'bandpass',1500,2600,.9,.16,.010,.070);},
 /** the air a blade or a spear moves */
 swing(k){const c=ok();if(!c)return;const t=c.currentTime+.03,h=k==='heavy';hiss(t,'bandpass',h?260:420,h?760:1500,1.3,h?.85:.52,.10,.13);hiss(t+.03,'highpass',2600,4200,.6,h?.05:.09,.07,.09);},
 /** it lands: weight first, then what it goes through. Turned aside is short and dry */
 land(k){const c=ok();if(!c)return;const t=c.currentTime;if(k==='turned'){hiss(t,'bandpass',1500,700,1.1,.30,.001,.06);push(t,190,80,.30,.08);return;}push(t,120,46,.62,.13);hiss(t,'lowpass',900,220,.9,.40,.002,.10);hiss(t+.018,'bandpass',1700,600,.8,.16,.006,.09);},
 /** hands on the weapon. Each sound falls on the moment the hand does it (the same shares of the reload as in visuals/hg-firearms.js) */
 load(k,s,n0){const c=ok();if(!c)return;const t=c.currentTime,at=u=>t+u*s;
  /* the modern drills: every noise falls on the moment the hands do it (md-arms.js). cloth, catch, metal on metal, never a ring */
  const H=get.HGV,fd=H&&H.sf&&H.field,cl_=(a,g=.10,d=.16)=>fd&&fd.part?fd.part('gear',g*3.2,a*s,1.05-d*.9):hiss(t+a*s,'bandpass',900+R()*500,600,.7,g,.05,d),ck=(a,f=1500,g=.34,d=.030)=>fd&&fd.part?fd.part('click',g*1.7,a*s,cl1(f/1450)):tick(t+a*s,f,g,d),clk=(a,g=.55)=>{if(fd&&fd.part){fd.part('clunk',g*.95,a*s,1.06-g*.12);return;}tick(t+a*s,1250,g,.040);tick(t+a*s+.004,620,g*.9,.060);push(t+a*s,210,90,g*.28,.05);};
  if(k==='arx'){cl_(.02);ck(.13,1900,.26);cl_(.19,.14,.20);cl_(.40,.12,.18);ck(.585,1100,.30);clk(.645);ck(.74,900,.24);cl_(.80);return;}
  if(k==='arxE'){cl_(.03);cl_(.15,.12);if(!(fd&&fd.part&&fd.part('rack',.55,.30*s))){ck(.30,1000,.40);ck(.318,1900,.30);}push(t+.56*s,130,60,.20,.09);ck(.56,700,.20,.06);ck(.44,1100,.28);clk(.492);cl_(.62,.10);ck(.735,1350,.34,.05);clk(.808,.72);cl_(.88);return;}
  if(k==='pkx'||k==='pkxE'){cl_(.02);ck(.085,1500,.36);ck(.145,900,.36,.05);cl_(.22,.16,.25);cl_(.34,.12,.2);clk(.470,.42);for(let i=0;i<6;i++)ck(.54+i*.014,1700+R()*500,.13,.018);clk(.722,.80);ck(.80,1000,.22);ck(.875,1250,.42,.06);clk(.908,.62);return;}
  if(k==='sgx'||k==='sgxE'){const n=Math.max(1,n0||5);for(let i=0;i<n;i++){const q=a=>(i+a)/n;if(i===0&&k==='sgxE'){ck(q(.56),900,.34,.05);clk(q(.74),.62);continue;}cl_(q(.12),.05,.10);ck(q(.52),1500,.22);ck(q(.62),760,.34,.055);ck(q(.72),1900,.20,.02);}return;}
  if(k==='dmx'||k==='dmxE'){ck(.09,1200,.32);ck(.155,900,.34,.05);ck(.285,1700,.24);cl_(.36,.12,.2);clk(.645,.46);ck(.835,1000,.36,.05);ck(.905,1450,.34);return;}
  if(k==='rpx'){cl_(.05,.16,.25);cl_(.26,.14,.2);hiss(t+.46*s,'bandpass',700,1000,1.2,.16,.10,.14*s);clk(.645,.42);ck(.71,1300,.34);ck(.725,900,.30);cl_(.84);return;}
  if(k==='bolt'){ck(.22,1500,.34);ck(.42,1000,.38,.05);ck(.62,1250,.36,.045);ck(.78,1700,.30);return;}
  if(k==='clip'){clack(at(.10),1500,.20);slide(at(.14),.08*s,1900,.09);clack(at(.215),1050,.30);tick(at(.34),500,.30,.09);clack(at(.51),1350,.22);for(let i=0;i<5;i++)clack(at(.572+i*.015),900+i*70,.17+i*.02);knock(at(.65),190,.30);hiss(at(.708),'bandpass',3300,2900,6,.10,.001,.05);slide(at(.815),.07*s,2100,.09);clack(at(.888),1250,.34);clack(at(.945),1750,.18);}
  else if(k==='mag'){clack(at(.12),1700,.16);slide(at(.14),.12*s,1000,.13);tick(at(.31),430,.34,.10);slide(at(.42),.11*s,1100,.12);clack(at(.535),900,.30);knock(at(.553),170,.40);slide(at(.78),.07*s,1700,.12);clack(at(.852),1300,.22);clack(at(.895),1000,.42);}
  else if(k==='shells'){const n=Math.max(1,Math.round((s-.35)/.52));for(let i=0;i<n;i++){tick(at((i+.18)/n),430,.16,.06);slide(at((i+.46)/n),.11,1200,.09);clack(at((i+.68)/n),1050+R()*120,.24);}}
  else if(k==='musket'){/* paper torn, powder poured, rod out, three strokes, rod home, cock drawn back */tick(at(.13),520,.24,.08);hiss(at(.235),'highpass',3200,4200,.8,.12,.004,.07);for(let i=0;i<7;i++)hiss(at(.362+i*.006),'bandpass',3600+R()*900,3000,2,.035,.002,.022);slide(at(.48),.06*s,2500,.13);slide(at(.60),.035*s,1500,.10);knock(at(.637),240,.26);slide(at(.67),.04*s,1500,.10);knock(at(.712),215,.30);knock(at(.787),185,.42);slide(at(.80),.055*s,2300,.11);slide(at(.885),.04*s,2600,.11);clack(at(.925),1500,.16);clack(at(.958),1200,.20);clack(at(.984),950,.30);}
  else if(k==='bow'){/* the string comes back under load, catches on the nut, and a bolt is laid in the groove */for(let i=0;i<7;i++)hiss(at(.22+i*.034),'bandpass',300+i*32,340+i*36,6,.16+i*.03,.02,.06);clack(at(.462),1000,.40);tick(at(.60),560,.20,.06);slide(at(.65),.10*s,1700,.07);knock(at(.80),330,.16);}},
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
 /** it hit him. 1: and killed him, 2: through the head. A dead knock in his own ears, no bell */
 mark(k){const c=ok();if(!c)return;const H=get.HGV,fd=H&&H.sf&&H.field;if(fd&&fd.mark(k))return;const t=c.currentTime;hiss(t,'bandpass',k?1150:1500,700,1.2,k?.30:.20,.0006,k?.050:.030);push(t,k?200:330,k?95:210,k?.34:.14,k?.09:.035);if(k)push(t+.055,165,70,.32,.10);},
 /** one boot: the ground, then the kit he carries */
 boot(k,g){const c=ok();if(!c)return;{const H=get.HGV,fd=H&&H.sf&&H.field;if(fd&&k!=='wet'&&fd.boot(g,g>1))return;}const t=c.currentTime,f=k==='wood'?[210,.42,1100,.06]:k==='wet'?[300,.30,1500,.16]:k==='stone'?[190,.30,2300,.09]:[120,.34,760,.12];push(t,f[0],f[0]*.45,f[1]*g,.07);hiss(t,k==='wet'?'bandpass':'lowpass',f[2]*(.85+R()*.3),f[2]*.5,.8,(k==='wet'?.30:.20)*g,.004,f[3]);if(R()<.55)hiss(t+.05,'bandpass',2100+R()*600,1500,1.2,.035*g,.012,.05);}
};};
