/* High Ground, no man's land. What months of shelling leave of the country in the Second World War campaign and in The Trenches: mud where the fields were, holes full of water,
   woods that are only trunks, the shells of houses, wire, wreckage, old smoke standing over all of it, and the men nobody could bring in.
   Looks only: the ground the rules know, the woods that give cover and the roads are where they always were. Original work, no outside source. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
const PI=Math.PI,HY=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},mix=(a,b,k)=>a+(b-a)*k,R=Math.random;
const WA=H.waste={on:0,sites:[]};let LV=null,X0=null,G=null,t=0,k0=0;
/** which battles are fought over ground like this: every land battle of the modern war, not the base */
WA.is=L=>H.era0==='ww'&&!L.base&&!(L.front&&L.pal==='hell');/* the long night battle has light and mud of its own */

/* ---------- the light and the ground ---------- */
const hx=(a,b,k)=>{let o=0;for(const s of[16,8,0])o|=Math.round(mix(a>>s&255,b>>s&255,k))<<s;return o;},gry=(c,k)=>{const l=(c>>16)*.3+(c>>8&255)*.59+(c&255)*.11|0;return hx(c,l<<16|l<<8|l,k);};
const MUD=[0x5b5440,0x463d32,0x43372b,0x55483a,0x514c36,0x56524c,0x625a50,0x3b322b];
/** a country's own colours, after the guns have been over it. Each keeps something of its own: snow stays snow, sand stays sand, a red evening stays red */
H.blight=(L,b)=>{if(!WA.is(L)||L.trn)return b;const o=Object.assign({},b,{tree:null,tree2:null,td:0,crops:0,hedge:0,gd:Math.min(b.gd,.14),gt:hx(b.gt,0x7d7352,.75),far:hx(b.far,0x3f3a33,.7),grade:[1.0,.988,.945]});
 if(b.snow)return Object.assign(o,{lay:['snow','mud','mud','dirt','withered','darkrock','pebbles','burnt'],tint:b.tint.map((c,i)=>i===0?0xa9acae:hx(gry(c,.5),MUD[i],.7)),sun:[0xe4e4e2,1.75],sky:[0x474e55,0x7b8187,0x9b9c9b],fogC:0x8d9194,fog:[.0062,.05,.0022],cl:.92,amb:.80,ex:.80,sat:.62,hill:b.hill*.8});
 if(b.dry)return Object.assign(o,{scrub:0,lay:[b.lay[0],b.lay[1],b.lay[2],'dirt','withered',b.lay[5],'pebbles','burnt'],tint:b.tint.map((c,i)=>hx(gry(c,.38),MUD[i],i===7?.9:.42)),sun:[0xffd6a4,2.25],sky:[0x57504a,0x8f8372,0xb39a76],fogC:0x978772,fog:[.0050,.05,.0020],cl:.72,amb:.86,ex:.92,sat:.68});
 const red=L.pal==='dusk',c=o.grassy;return Object.assign(o,{lay:[c?'sand':'withered',c?'withered':'burnt','mud','mud','drygrass','darkrock','pebbles','burnt'],tint:MUD.map((m,i)=>hx(m,gry(b.tint[i],.45),i===0&&c?.75:.24)),sun:[red?0xffb07c:hx(b.sun[0],0xe6ddc8,.6),red?2.5:1.75],sky:red?[0x2c2a30,0x6d5850,0xc47a4c]:[0x43484a,0x777a76,0x9d9784],skyV:red?[0x241f26,0x6a4a42,0xd07a44]:null,
  fogC:red?0x7e6558:0x85847b,fog:[.0066,.055,.0022],cl:red?.62:.90,amb:red?.92:.98,ex:red?1.32:1.18,sat:red?.74:.62,ro:.72,hill:b.hill*.8});};

/* ---------- what stood here ---------- */
if(H.plan){const p0=H.plan;H.plan=function(Lv){const P=p0.apply(this,arguments);WA.sites=[];if(!WA.is(Lv)||Lv.trn)return P;
 for(const s of P.sites){const q=s.role;if(q==='wood'||q==='quarry'||q==='ruin'){if(q==='wood')s.role='burnt';continue;}WA.sites.push({x:s.x,z:s.z,ring:s.ring,n:q==='hamlet'||q==='market'||q==='oasis'?4:q==='burnt'?1:2,church:q==='church'});s.role=q==='orchard'||q==='burnt'?'burnt':'none';}
 if(Lv.pal==='meadow')WA.sites.push({x:70,z:-34,ring:2,n:4,church:false});
 for(const k of['fields','paths','pools'])if(P[k])P[k].length=0;return P;};}
/* every tree a place would have had is one more black trunk */if(H.dressTrees){const d0=H.dressTrees;H.dressTrees=function(add,sz,Lv,X){WA.xt=[];if(!WA.on)return d0.apply(this,arguments);return d0.call(this,(k,x,z,s)=>{if(s>.42)WA.xt.push([x,z]);},sz,Lv,X);};}
const C=H.store({}),geo=(k,f)=>C[k]||(C[k]=(()=>{if(!H.kitL.rk)Object.defineProperty(H.kitL,'rk',{value:H.kitL.paint+.45});const b=H.builder();f(b,H.rng(k.length*131+k.charCodeAt(k.length-1)*7+3));const g=b.geo();g.userData.keep=1;return g;})());
const BR=[0x8a5844,0x7a4c3c,0x94644e,0x6a4438],CH=[0x2b241f,0x352b24,0x211b17],WD=[0x54463a,0x63523f,0x453a30],RU=[0x5a3d2c,0x47332a,0x6a4a34];
const heap=(b,r,n,w,h,cols=BR,l='stone')=>{for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r()),x=Math.sin(a)*d*w,z=Math.cos(a)*d*w,y=h*(1-d)*(1-d*.3),s=.14+r()*r()*.42;b.box(l,cols[r()*cols.length|0],s*1.5,s*.8,s,x,y*r()+.05,z,(r()-.5)*1.4,r()*6.3,(r()-.5)*1.4,.7);}b.cyl('mud'in H.kitL?'mud':'stone',0x4c4036,w*.95,w*.12,h*1.1,9,0,h*.40,0,0,r()*3,0,.4);};
/* the end of a house, with its chimney, and nothing behind it */
const shard=v=>geo('wsh'+v,(b,r)=>{const W=5.4+v,n=Math.round(W/.62),H0=5.2+v*.8;for(let i=0;i<n;i++){const u=(i+.5)/n,x=(u-.5)*W,g=H0*(1-Math.abs(u-.5)*.95),top=Math.max(.7,(u<.5+v*.1?g:g*(1.35-u*1.15))-r()*.7);let y=0;while(y<top){const h=Math.min(.62,top-y),win=(Math.abs(u-.28)<.09||Math.abs(u-.72)<.09)&&(y>1&&y<2.1||y>3.1&&y<4.2);if(!win){b.box('stone',BR[(i*3+(y*2|0))%4],.63,h+.01,.36,x,y+h/2,0,0,0,0,.8,p=>.62+.38*Math.min(1,(p[1]+y)/2));if(r()<.62)b.box('plaster',0xa89c86,.60,h*(.6+r()*.4),.03,x,y+h/2,.195,0,0,0,.4);}y+=.62;}}
 b.box('stone',BR[1],.95,H0+1.7,.7,-W*.04,(H0+1.7)/2,-.35,0,0,0,.8);b.box('stone',BR[2],1.1,.2,.85,-W*.04,H0+1.75,-.35,0,0,0,.8);for(let i=0;i<5;i++)b.box('planks',CH[i%3],.16,.18,2.2+r()*2.4,(r()-.5)*W*.9,1.2+r()*2.6,-1.1-r()*.4,.5+r()*.5,(r()-.5)*.5,0,.6);
 for(let i=0;i<46;i++){const s=.14+r()*r()*.45;b.box('stone',BR[r()*4|0],s*1.6,s*.8,s,(r()-.5)*W*1.25,.06+r()*.30,(r()-.35)*3.0,(r()-.5)*1.2,r()*6,(r()-.5)*1.2,.7);}});
/* what is left of a church: one corner of the tower, open to the sky */
const steeple=()=>geo('wsteeple',(b,r)=>{const S=2.3,K=[0x8f897c,0x7f796d,0x9b9486,0x6d685e];for(let s=0;s<4;s++){const a=s*PI/2,cx=Math.sin(a)*S,cz=Math.cos(a)*S,top=[12.5,9.6,4.2,7.4][s];for(let i=0;i<6;i++){let y=-.4;const u=(i-2.5)*.77,T0=top-(s===2?0:Math.abs(i-(s===1?0:5))*.9)-r()*.9;while(y<T0){const h=.78;if(!(Math.abs(i-2.5)<1&&(y>6&&y<8.6||s===0&&y<2.6)))b.box('stone',K[r()*4|0],.79,h+.01,.62,cx+Math.cos(a)*u,y+h/2,cz-Math.sin(a)*u,0,a,0,.5,p=>.7+.3*Math.min(1,(p[1]+y)/2));y+=h;}}}
 heap(b,r,70,4.6,1.5,K);for(let i=0;i<5;i++)b.box('planks',CH[i%3],.2,.22,3+r()*2,(r()-.5)*4,1.4+r()*3,(r()-.5)*4,.4+r()*.8,r()*6,0,.6);});

/* ---------- litter of the front: each one a small heap of things that belong together ---------- */
const stake=(b,r,x,z,h=1.15)=>b.cyl('rust',RU[r()*3|0],.022,.018,h,5,x,h/2-.1,z,(r()-.5)*.6,r()*6,(r()-.5)*.6,.6);
const loop=(b,r,x,y,z,rad,ry,len)=>{/* one run of loose wire, coiling along */const n=26,q=[];for(let i=0;i<=n;i++){const u=i/n,a=u*len*2.1/rad;q.push([x+(u-.5)*len*Math.cos(ry)+Math.sin(a)*rad*.35*Math.sin(ry),Math.max(.02,y+Math.sin(a)*rad),z-(u-.5)*len*Math.sin(ry)+Math.cos(a)*rad*Math.cos(ry)*.9]);}for(let i=0;i<n;i++){const p=q[i],e=q[i+1],d=[e[0]-p[0],e[1]-p[1],e[2]-p[2]],L=HY(...d)||.01;b.cyl('rust',RU[i%3],.0105,.0105,L*1.05,3,(p[0]+e[0])/2,(p[1]+e[1])/2,(p[2]+e[2])/2,Math.acos(cl(d[1]/L,-1,1)),Math.atan2(d[0],d[2]),0,.6);}};
const helmet=(b,r,x,z)=>{const c=[0x4b4c38,0x3d4038,0x50483a][r()*3|0],a=(r()-.5)*1.5,y=.09;b.cyl('paint',c,.155,.10,.10,10,x,y,z,a,r()*6,0,.5);b.cyl('paint',c,.10,.03,.05,10,x+Math.sin(0)*.1,y+.07*Math.cos(a),z+Math.sin(a)*.07,a,0,0,.5);b.cyl('paint',c,.185,.155,.025,10,x,y-.05*Math.cos(a),z-Math.sin(a)*.05,a,0,0,.5);};
const rifle=(b,r,x,z)=>{const a=r()*6.283,s=Math.sin(a),c=Math.cos(a),e=(r()-.5)*.2;b.box('planks',0x4a3322,.045,.05,.78,x,.05,z,e,a,r(),.8);b.cyl('rust',0x2f2b28,.012,.010,.62,5,x+s*.62,.06-e*.5,z+c*.62,PI/2+e,a,0,.6);};
const KIT=[
 /* wire that was cut, and never cleared */()=>geo('wk0',(b,r)=>{for(let i=0;i<5;i++)stake(b,r,-2.2+i*1.1+(r()-.5)*.5,(r()-.5)*.9);for(let i=0;i<4;i++)loop(b,r,(r()-.5)*1.2,.24+r()*.22,(r()-.5)*.7,.30+r()*.14,(r()-.5)*.5,2.6+r()*1.8);b.box('hessian',0x4c4636,.34,.42,.05,.5,.62,.1,.3,.4,.4,.5);}),
 /* boards */()=>geo('wk1',(b,r)=>{for(let i=0;i<15;i++)b.box('planks',WD[r()*3|0],.11+r()*.10,.03+r()*.02,.6+r()*1.5,(r()-.5)*2.6,.04+r()*.16,(r()-.5)*2.0,(r()-.5)*.5,r()*6.3,(r()-.5)*.4,.7);for(let i=0;i<3;i++)b.box('planks',CH[i],.13,.13,1.4+r(),(r()-.5)*1.8,.3+r()*.3,(r()-.5)*1.4,.5+r()*.7,r()*6,0,.7);}),
 /* what men drop */()=>geo('wk2',(b,r)=>{for(let i=0;i<3;i++)helmet(b,r,(r()-.5)*2.6,(r()-.5)*2.2);for(let i=0;i<3;i++)rifle(b,r,(r()-.5)*2.4,(r()-.5)*2.2);b.box('leather',0x2f251c,.32,.15,.26,.4,.08,-.5,.2,.8,.1,.7);b.box('hessian',0x585039,.44,.13,.32,-.7,.07,.5,.1,2,.1,.6);for(let i=0;i<4;i++)b.cyl('paint',0x8a6a34,.035,.035,.16,7,(r()-.5)*2,.04,(r()-.5)*2,PI/2,r()*6,0,.6);b.cyl('cloth',0x4f4a38,.10,.07,.34,7,-.1,.07,-.9,PI/2-.1,1.2,0,.6);}),
 /* brick */()=>geo('wk3',(b,r)=>{heap(b,r,58,1.7,.62);for(let i=0;i<3;i++)b.box('planks',CH[i],.14,.14,1.8+r(),(r()-.5)*1.6,.4+r()*.3,(r()-.5)*1.2,.35+r()*.4,r()*6,0,.7);}),
 /* a wall of bags, burst */()=>geo('wk4',(b,r)=>{for(let i=0;i<24;i++){const u=(i%8-3.5)*.46+(r()-.5)*.3,l=i/8|0;b.box('hessian',[0x6b6148,0x5a523d,0x776b50][r()*3|0],.46,.17,.27,u,.09+l*.15*(.5+r()*.5),(r()-.5)*(.5+(2-l)*.5),(r()-.5)*.5,(r()-.5)*1.3,(r()-.5)*.4,.7);}}),
 /* a gun that will not fire again */()=>geo('wk5',(b,r)=>{const wh=(x,y,z,a,c)=>{for(let i=0;i<14;i++){const w=i/14*6.283,L=[0,Math.sin(w)*.60,Math.cos(w)*.60];if(i===3)continue;b.box('planks',WD[i%3],.08,.29,.07,x+L[1]*Math.sin(c)*Math.sin(a),y+L[1]*Math.cos(a),z+L[2],w*-1,0,0,.7);if(i%2)b.box('planks',WD[1],.04,.52,.045,x,y+L[1]*.5*Math.cos(a),z+L[2]*.5,PI/2-w,0,0,.7);}b.cyl('rust',0x3c312a,.09,.09,.2,8,x,y,z,0,0,PI/2,.6);};wh(-.85,.50,0,0,0);wh(.95,.40,.15,0,0);b.cyl('rust',0x453a32,.10,.075,2.3,10,.05,.72,.55,1.28,.15,0,.6);b.box('rust',0x40362e,1.5,.75,.05,.02,.72,.05,-.35,.15,.08,.7);b.box('rust',0x3a302a,.14,.12,2.1,-.18,.22,-1.1,-.12,.12,0,.6);b.cyl('rust',0x4a3d33,.045,.045,1.7,7,.05,.50,0,0,0,PI/2,.6);}),
 /* cases: a day's firing */()=>geo('wk6',(b,r)=>{for(let i=0;i<34;i++)b.cyl('paint',[0x7d6230,0x6b5228,0x54442a][r()*3|0],.05,.052,.40,7,(r()-.5)*2.2,.05+r()*r()*.24,(r()-.5)*1.7,PI/2+(r()-.5)*.5,r()*6.3,0,.6);for(let i=0;i<3;i++)b.box('planks',0x565a3c,.66,.28,.34,(r()-.5)*2,.14,(r()-.5)*1.8,(r()-.5)*.3,r()*6,(r()-.5)*.4,.7);}),
 /* steel set to stop tanks */()=>geo('wk7',(b,r)=>{for(const[a,c]of[[.95,0],[.95,2.1],[.95,4.2]]){b.box('rust',RU[0],.16,.03,1.9,0,.62,0,a,c,0,.6);b.box('rust',RU[1],.03,.15,1.9,0,.62,0,a,c,0,.6);}})];
const SIZE=[2.2,1.4,1.3,1.7,1.7,1.3,1.2,.7],LIE=[0,.6,.9,.5,.5,.3,.8,.2];

/* ---------- standing water in the holes ---------- */
let wmat=null;const water=()=>wmat||(wmat=new T.MeshStandardMaterial({color:0x17150f,roughness:.13,metalness:0,envMapIntensity:.9,transparent:true,opacity:.90,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));

/* ---------- smoke: columns that stand all day, and what creeps along the ground. All of it moves in the shader, one drawing ---------- */
let sm=null;const puffTex=()=>{const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),f=H.fbm;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=(i+.5)/N*2-1,v=(j+.5)/N*2-1,d=HY(u,v),n=f(i*.055+3,j*.055+9)*.65+f(i*.14+40,j*.14+2)*.35,a=cl((1-d)*1.9-(1-n)*.95,0,1)*ss(1,.72,d),o=(i+j*N)*4,l=cl(.62+.42*(f(i*.055+3.5,j*.055+7.6)-f(i*.055+3,j*.055+9))*2.6-v*.22,0,1);im.data[o]=im.data[o+1]=im.data[o+2]=l*255;im.data[o+3]=a*a*(3-2*a)*255;}x.putImageData(im,0,0);const tx=new T.CanvasTexture(c);tx.encoding=T.LinearEncoding;return tx;};
const smokeMat=()=>sm||(sm=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{map:{value:puffTex()},t:{value:0},fg:H.U.hgFogC,fp:H.U.hgFogP,mk:{value:0},lit:{value:1}},vertexShader:`attribute vec4 iA,iB,iC;uniform float t,mk;varying vec2 q;varying float a,f,l;uniform vec4 fp;void main(){float u=fract(t/iB.z+iA.w);vec3 p=iA.xyz;float ms=iC.w;
 p.y+=iB.y*(ms>.5?.25*sin(u*3.14):1.-pow(1.-u,1.55));p.xz+=vec2(.82,.40)*(ms>.5?(u-.5)*26.:iB.y*(.10*u+.62*u*u));p.xz+=vec2(sin(iA.w*51.+u*4.),cos(iA.w*37.+u*3.))*iB.x*.35;
 float s=iB.x*(ms>.5?1.:.55+2.7*u),r=iA.w*40.+(ms>.5?0.:u*1.3)*(iA.w>.5?1.:-1.),c=cos(r),n=sin(r);vec2 k=position.xy;q=k*.5+.5;q=mat2(c,-n,n,c)*(q-.5)+.5;vec4 m=viewMatrix*vec4(p,1.);m.xy+=k*s*vec2(1.,ms>.5?.36:.92);float d=-m.z;
 a=iB.w*(ms>.5?sin(u*3.1416)*mk*smoothstep(3.5,11.,d):smoothstep(0.,.07,u)*pow(1.-u,1.25)*smoothstep(2.,9.,d));f=1.-exp(-d*(fp.x*1.4+.0012));l=iC.x;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`uniform sampler2D map;uniform vec3 fg;uniform float lit;varying vec2 q;varying float a,f,l;void main(){vec4 m=texture2D(map,q);float o=m.a*a;if(o<.004)discard;vec3 c=mix(fg*l*lit*(.45+.85*m.r),fg,f);gl_FragColor=vec4(c,o);}`}));
const smoke=(col,mist)=>{const A=[],B=[],K=[],n=H.coarse?11:20;for(const[x,z,s,h,w,dk]of col){const y=H.height(x,z);for(let i=0;i<n;i++){A.push(x+(R()-.5)*s*.5,y+.2,z+(R()-.5)*s*.5,(i+R()*.8)/n);B.push(s,h,w,.86);K.push(dk,0,0,0);}}
 for(const[x,z,s,o]of mist){A.push(x,H.height(x,z)+s*.20,z,R());B.push(s,.6,26+R()*22,o);K.push(1.05,0,0,1);}if(!A.length)return;const g=new T.InstancedBufferGeometry(),p=new T.PlaneGeometry(2,2);g.setIndex(p.index);g.setAttribute('position',p.attributes.position);for(const[q,a]of[['iA',A],['iB',B],['iC',K]])g.setAttribute(q,new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=A.length/4;const m=new T.Mesh(g,smokeMat());m.frustumCulled=false;m.renderOrder=30;m.userData.own=[g];G.add(m);WA.puffs=A.length/4;};

/* ---------- setting it out ---------- */
const O=new T.Object3D();O.rotation.order='YXZ';const many=(g,L,cast,mat)=>{if(!L.length)return;const m=new T.InstancedMesh(g,mat||H.still(),L.length);L.forEach((p,i)=>{O.position.set(p[0],p[1],p[2]);O.rotation.set(p[5]||0,p[3],p[6]||0);O.scale.setScalar(p[4]*(H.mini&&!mat?.5:1));O.updateMatrix();m.setMatrixAt(i,O.matrix);});m.castShadow=!!cast;m.receiveShadow=true;m.frustumCulled=false;G.add(m);return m;};
const build=()=>{const Lv=LV,X=X0,r=H.rng(H.sid(Lv)*5531+77),hf=H.height,trn=!!Lv.trn,HQ=X.HQZ,FX=X.FX,FZ=X.FZ,w=Lv.water,co=H.coarse,D=H.D;
 const dry=(x,z)=>w===undefined||hf(x,z)>w+.35,camp=(x,z)=>HY(x,Math.abs(z)-HQ),ok=(x,z,m,n)=>dry(x,z)&&camp(x,z)>9.5&&H.roadD(x,z)>m&&!(H.netDist&&H.netDist(x,z)<n)&&!(H.seaZ!=null&&z>H.seaZ-6)&&!(H.siteClear&&H.siteClear(x,z));
 const tilt=(x,z,k)=>{const n=D.nrm(x,z,.8);return[Math.atan2(n[2],n[1])*k,-Math.atan2(n[0],n[1])*k];};
 /* trunks. A wood is still a wood to the rules, so it stands thick with them */
 if(!trn&&H.models&&H.models.burnt){const B=[[],[],[]],F=[[],[],[]],add=(x,z,s,far)=>{if(!far&&H.netDist&&H.netDist(x,z)<3.4)return;const i=r()*3|0,y=hf(x,z);(far?F:B)[i].push([x,y-.12,z,r()*6.283,s*(.8+r()*.5),(r()-.5)*.16,(r()-.5)*.16]);if(!far){H.solid(x,z,0,-.2,.2,-.2,.2);H.trunks.push([x,z]);}};
  for(const q of Lv.woods||[]){const n=q.r*q.r*(co?.16:.24),P=[];for(let i=0;i<n*8&&P.length<n;i++){const a=r()*6.283,d=Math.sqrt(r())*q.r,x=q.x+Math.cos(a)*d,z=q.z+Math.sin(a)*d;if(P.some(p=>HY(p[0]-x,p[1]-z)<1.25)||!ok(x,z,2.4,2))continue;P.push([x,z]);add(x,z,1.05+r()*.75);}}
  for(const[x,z]of WA.xt||[])if(ok(x,z,2.6,2))add(x,z,.9+r()*.8,Math.abs(x)>90||Math.abs(z)>84);
  for(let i=0,n=0;i<500&&n<(co?22:44);i++){const x=(r()-.5)*(FX*2+14),z=(r()-.5)*(FZ*2+12);if(!ok(x,z,3.4,2.6)||H.fbm(x*.05+7,z*.05+2)<.48)continue;add(x,z,.8+r()*.8);n++;}
  for(let i=0;i<(co?260:620);i++){const x=(r()-.5)*330,z=(r()-.5)*320,o=Math.max(Math.abs(x)-FX-6,Math.abs(z)-FZ-5);if(o<0||H.roadD(x,z)<4||!dry(x,z)||H.siteClear&&H.siteClear(x,z)||H.fbm(x*.022+70,z*.022+20)<.46)continue;add(x,z,1+r()*.9,o>34);}
  for(let i=0;i<3;i++){const g=H.models.burnt(i);many(g,B[i],1);many(g.userData.far||g,F[i],0);}}
 /* houses */const HS=[[],[],[],[]],cl0=[];WA.fires=[];
 const room=(x,z,R0)=>!(Math.abs(x)-R0*.7<44&&Math.abs(z)<HQ+5)&&H.roadD(x,z)>R0*.8+1.6&&dry(x,z)&&D.nrm(x,z,3)[1]>.88&&camp(x,z)>12&&!(H.siteClear&&H.siteClear(x,z,R0*.8))&&!cl0.some(q=>HY(q[0]-x,q[1]-z)<q[2]+R0)&&!(H.seaZ!=null&&z>H.seaZ-22);
 const house=(k,x,z,R0,ry)=>{for(let i=0;i<16;i++){const u=x+(r()-.5)*i*1.7,v=z+(r()-.5)*i*1.7;if(!room(u,v,R0))continue;let lo=1e9;for(let a=0;a<6;a++)lo=Math.min(lo,hf(u+Math.sin(a)*R0*.6,v+Math.cos(a)*R0*.6));HS[k].push([u,Math.min(hf(u,v),lo+.4)-.12,v,ry,.94+r()*.14]);cl0.push([u,v,R0]);if(HY(u,v)<90)H.solid(u,v,ry,-R0*.8,R0*.8,-(k?.8:2.3),k?.8:2.3);return[u,v];}return null;};
 for(const s of WA.sites){const ry=Math.round(Math.atan2(-s.x*.5,-s.z*.2)/(PI/2))*PI/2+(r()-.5)*.3;if(s.church)house(3,s.x,s.z,4.6,ry);for(let i=0;i<s.n;i++){const p=house(r()<.55?0:1+(r()*2|0),s.x+(i%2?6:-6),s.z+(i>1?6:-6),3.7,ry+(i>1?PI:0)+(r()-.5)*.2);if(p&&i===0)WA.fires.push([p[0],p[1]]);}}
 if(H.models&&H.models.wreck)many(H.models.wreck(),HS[0],1);many(shard(0),HS[1],1);many(shard(1),HS[2],1);many(steeple(),HS[3],1);
 /* the litter: thick in the middle, where it was fought over most */
 const N=(trn?[44,46,54,20,34,8,20,10]:[40,44,56,26,24,6,18,9]).map(n=>Math.round(n*(co?.45:1))),used=[];const Z=trn?26:Math.min(FZ-4,34);
 KIT.forEach((f,k)=>{const L=[];for(let i=0;i<N[k]*14&&L.length<N[k];i++){const x=(r()-.5)*2*(FX+6),z=(r()+r()-1)*Z*1.12-(trn?4:0),R0=SIZE[k];if(!ok(x,z,k===2?1:R0+.9,k===3||k===5||k===7?4.2:R0*.75+(k===2||k===1?0:.7))||used.some(q=>HY(q[0]-x,q[1]-z)<q[2]+R0*.8))continue;used.push([x,z,R0*.8]);const[a,b]=tilt(x,z,LIE[k]),ry=r()*6.283;/* the lean is the ground's, so it is turned with the piece */L.push([x,hf(x,z)-.03,z,ry,.9+r()*.35,a*Math.cos(ry)+b*Math.sin(ry)*-1,b*Math.cos(ry)+a*Math.sin(ry)]);if(k===5||k===7||k===3)H.solid(x,z,0,-R0*.45,R0*.45,-R0*.45,R0*.45);}const mm=many(f(),L,k!==2&&k!==0);if(mm)mm.name='litter'+k;});
 WA.count=used.length;
 /* water lies in the deep ones */const cr=H.craters?H.craters():[],W=[];for(const[x,z,q]of cr){if(q<(trn?1.05:1.35)||H.netDist&&H.netDist(x,z)<q+.5)continue;if(!trn&&(H.D.B().dry||r()<.35))continue;if(w!==undefined&&hf(x,z)<w+.5)continue;let rim=1e9;for(let a=0;a<8;a++)rim=Math.min(rim,hf(x+Math.sin(a*.785)*q*.62,z+Math.cos(a*.785)*q*.62));const y=hf(x,z);if(rim-y<.10)continue;W.push([x,y+Math.min((rim-y)*.72,.30),z,r()*6,q*.74]);}
 if(W.length){const g=C.wpool||(C.wpool=(()=>{const g=new T.CircleGeometry(1,18);g.rotateX(-PI/2);g.userData.keep=1;return g;})());const m=many(g,W,0,water());if(m){m.renderOrder=3;WA.pools=W.length;}}
 /* smoke. The columns stand at the edges, where they hide no man you command */
 const col=[],ring=trn?52:FX+4,nc=co?5:trn?7:11;for(let i=0;i<nc;i++){const a=(i+.2+r()*.6)/nc*6.283,d=mix(1.05,1.9,r());let x=Math.sin(a)*ring*d,z=Math.cos(a)*(FZ+8)*d;if(H.seaZ!=null&&z>H.seaZ-10)z=-z*.8;const big=r();col.push([x,z,3.0+big*3.6,22+big*30,15+big*10,.10+r()*.16]);}
 for(const f of WA.fires.slice(0,co?1:3))col.push([f[0],f[1],1.5,15+r()*8,10,.18]);
 /* and thin threads from the holes in the middle */for(let i=0,n=0;i<cr.length&&n<(co?3:9);i++){const q=cr[r()*cr.length|0];if(!ok(q[0],q[1],2,1.5)||Math.abs(q[1])>30)continue;col.push([q[0],q[1],.34,3.4+r()*2.4,5+r()*2,.75]);n++;}
 const mist=[],nm=co?20:trn?80:84;for(let i=0;i<nm*4&&mist.length<nm;i++){const x=(r()-.5)*(FX*2+34),z=(r()-.5)*(FZ*2+24);if(!dry(x,z))continue;mist.push([x,z,4.5+r()*4.5,(trn?.26:.34)*(.6+r()*.6)]);}
 smoke(col,mist);};
/* the fires the war looks after itself: a burnt-out tank or two off to the side, still going */
WA.lit=L=>{const F=L.fires?L.fires.slice():[];if(!WA.on||F.length)return F;const r=H.rng(H.sid(L)*313+5),ty=['tank','htrack','tank'];for(let i=0,n=0;i<60&&n<(H.coarse?1:2);i++){const s=n?-1:1,x=s*(30+r()*11),z=(r()-.55)*34;if(H.roadD(x,z)<4.5||H.netDist&&H.netDist(x,z)<4||L.water!==undefined&&H.height(x,z)<L.water+.6||H.D.nrm(x,z,2)[1]<.90||HY(x,Math.abs(z)-X0.HQZ)<14||(L.enemy||[]).some(e=>HY(e.x-x,e.z-z)<6)||(L.woods||[]).some(q=>HY(q.x-x,q.z-z)<q.r+2))continue;F.push([x,z,n?.75:1.1,.9,ty[r()*3|0],r()*6]);n++;}return F;};

/* ---------- those nobody could bring in ---------- */
const CLP=['dback','dface','dside','dbell','dhead','die1','die3'];const bury=()=>{const r=H.rng(H.sid(LV)*777+9),n=H.coarse?14:54,hf=H.height,w=LV.water;for(let i=0,m=0;i<900&&m<n;i++){const x=(r()-.5)*70,z=(r()+r()-1)*30;if(HY(x,Math.abs(z)-X0.HQZ)<10||H.netDist&&H.netDist(x,z)<1.3||w!==undefined&&hf(x,z)<w+.3)continue;const g=1+(r()<.35?1+(r()*2|0):0);for(let j=0;j<g;j++){const u=x+(j?(r()-.5)*2.4:0),v=z+(j?(r()-.5)*2.4:0);if(H.layDead(u,v,r()*6.283,['rifle','rifle','assault','rifle'][r()*4|0],r()<.5?'P':'E',CLP[r()*CLP.length|0],0)){m++;if(H.hor&&H.hor.pool)H.hor.pool(u+(r()-.5)*.5,v+(r()-.5)*.5,.8+r()*.9);}}}WA.dead=1;};

/* ---------- plugged in ---------- */
const w0=H.world;H.world=function(Lv,h0,X){H.era0=X.era;WA.on=WA.is(Lv)?1:0;WA.dead=0;WA.fires=[];LV=Lv;X0=X;if(H.hor)H.hor.wet=WA.on&&!Lv.trn?1:0;const o=w0.apply(this,arguments);G=H.G;if(WA.on)build();fog0=null;return o;};
let fog0=null,ex0=1,near=0;
/** called every frame of a battle. fp: the player is down among them, so the murk may close in; from above it thins, because orders have to be given through it */
WA.tick=(dt,fp)=>{if(!WA.on)return;t+=dt;if(!WA.dead)bury();near+=((fp?1:0)-near)*Math.min(1,(dt||.016)*2.5);if(sm){const u=sm.uniforms;u.t.value=t%6000;u.mk.value=mix(.22,1,near);u.lit.value=1;}
 const P=H.U.hgFogP.value;if(fog0===null){fog0=P.x;ex0=H.expo();}if(LV.trn)H.expo(ex0*mix(2.1,1,near));else{P.x=fog0*mix(.55,2.1,near);/* lighter from above: men in drab on mud have to be found at a glance */H.expo(ex0*mix(1.34,1,near));if(H.hor&&H.hor.wetTick)H.hor.wetTick(dt);}};
})();
