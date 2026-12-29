/* High Ground, the trenches at night (the two battles in LEVELS.tr1 and tr2). Concrete rooms a man can walk into, the dead who were here before him, blood that pools and runs,
   what a shell leaves of a man, rain, rats, gas, and flares that light all of it for a few seconds at a time.
   Looks only: who is hurt is decided elsewhere. The Blood switch in Settings takes the blood, the wounds and the pieces away; the dark stays. Original work, no outside source. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
const R=Math.random,PI=Math.PI,HY=Math.hypot,cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);},mix=(a,b,k)=>a+(b-a)*k;
const HO=H.hor={on:0,rooms:[],gas:[],lit:0,room:null,gore:()=>(HO.on||HO.wet)&&H.blood};let G=null,hf=null,LV=null,t=0;const O=new T.Object3D(),v=new T.Vector3(),q=new T.Quaternion(),UP=new T.Vector3(0,1,0),FW=new T.Vector3(0,0,1),c0=new T.Color();O.rotation.order='YXZ';
const add=o=>{o.userData.hor=1;H.x.scene.add(o);return o;};

/* ---------- a concrete room ----------
   Half sunk, a slab a yard thick over it, slits at the height of a man's eyes looking out along the ground, and a gap at either end where the trench comes in */
const CON=[0x8d8a80,0x7f7c72,0x96928a,0x74716a];
H.roomDress=(s,X)=>{const{height,h0,r,BO,bag,bk,board,PL,w}=X,nz=s.nz,L=s.len/2,cx=(s.x1+s.x2)/2,cz=s.z1;let g=-99;for(let i=-4;i<=4;i++)for(const k of[-1,1])g=Math.max(g,h0(cx+i/4*(L+w+.4),cz+k*(w+.4)));
 const fl=s.fl,under=g+.80,W=w+.26,TH=.42,rm={x:cx,z:cz,L,w,fl,g,under,nz,side:s.side,lamps:[]};HO.rooms.push(rm);
 const pt=(x,z,yaw)=>[cx+x,cz+z*nz,yaw];
 /* one stretch of wall from a to b (room coordinates, z towards the enemy); a slit in it if asked */
 const wall=(ax,az,bx,bz,slit)=>{const x1=cx+ax,z1=cz+az*nz,x2=cx+bx,z2=cz+bz*nz,l=HY(x2-x1,z2-z1),ry=Math.atan2(x2-x1,z2-z1),mx=(x1+x2)/2,mz=(z1+z2)/2,B=BO(mx),y0=fl-.12,C=CON[Math.floor(r()*4)],ao=p=>.42+.58*ss(-1.2,1.1,p[1]);
  const pc=(y1,y2,u1,u2,k=1)=>{const u=(u1+u2)/2,h=y2-y1;B.box('plaster',c0.set(C).multiplyScalar(k).getHex(),TH,h,u2-u1+.02,mx+Math.sin(ry)*u,(y1+y2)/2,mz+Math.cos(ry)*u,0,ry,0,.42);};
  if(slit){const a=g+.17,b=g+.47,m=l*.5-.24;pc(y0,a,-l/2,l/2);pc(b,under+.05,-l/2,l/2);pc(a,b,-l/2,-m);pc(a,b,m,l/2);/* a steel lip, chewed by bullets */B.box('rust',0x4a4038,TH+.10,.035,m*2,mx,a+.01,mz,0,ry,0);}else pc(y0,under+.05,-l/2,l/2);
  /* the marks of the planks the concrete was poured between */for(let y=fl+.3;y<g;y+=.34)B.box('plaster',c0.set(C).multiplyScalar(.55).getHex(),TH+.012,.018,l,mx,y,mz,0,ry,0,.4);
  /* shell scars and rust runs outside */for(let i=0;i<2;i++){const u=(r()-.5)*l*.8,sx=Math.cos(ry),sz=-Math.sin(ry),k=(sx*(mx-cx)+sz*(mz-cz)>0?1:-1)*(TH/2-.03);B.box('plaster',0x4c4840,.08,.10+r()*.16,.12+r()*.22,mx+Math.sin(ry)*u+sx*k,g+.55+r()*.18,mz+Math.cos(ry)*u+sz*k,r()*.6,ry,0,.5);}
  H.solid(mx,mz,ry,-TH/2,TH/2,-l/2,l/2);};
 const n=Math.max(2,Math.round(L*2/2.2)),st=L*2/n;for(let i=0;i<n;i++){const a=-L+i*st;wall(a,W,a+st,W,1);wall(a+st,-W,a,-W,0);}
 for(const e of[-1,1])for(const k of[1,-1])for(let i=0;i<3;i++){const A=a=>[e*(L+Math.sin(a)*W),k*Math.cos(a)*W],p=A(i*.349),o=A((i+1)*.349);wall(p[0],p[1],o[0],o[1],0);}
 const b=BO(cx),RL=(L+W)*2+.7,RW=W*2+.9;
 /* the slab, its stained underside, and the rails it was poured on */b.box('plaster',0x7d7a71,RL,.46,RW,cx,under+.27,cz,0,0,0,.30);b.box('plaster',0x3c3a36,RL-.1,.05,RW-.1,cx,under+.03,cz,0,0,0,.34);
 for(let i=-3;i<=3;i++)b.box('rust',0x3a322c,.13,.12,RW-.5,cx+i/3*(L+.9),under-.03,cz);
 for(const e of[-1,1]){const x=cx+e*(L+W*.90);for(const k of[-1,1])BO(x).box('planks',0x4a3b2b,.18,under-fl+.1,.18,x,(under+fl)/2,cz+k*1.02,0,0,0);BO(x).box('planks',0x54432f,.20,.18,2.3,x,under-.10,cz,0,0,0);
  /* a gas curtain, tied half back */BO(x).box('hessian',0x5b5340,.05,under-fl-.55,.52,x+e*.05,(under+fl)/2+.24,cz-.72*nz,.06,e*.18,.03);}
 /* earth and bags on the roof */const top=under+.50;for(let i=0;i<Math.round(RL*8);i++){const e=r(),x=cx+(r()-.5)*(RL-.4),z=cz+(e<.5?-1:1)*(RW/2-.25-r()*r()*1.6);bag(x,z,top+.06+(r()<.25?.17:0),r()*.7+(r()<.7?0:PI/2));}
 b.box('burnt'in H.kitL?'burnt':'hessian',0x3a3128,RL-1.4,.16,RW-1.5,cx,top+.03,cz,.01,0,.01,.5);
 /* inside: boards on the floor, bunks at the back, a table with a map nobody will need again */
 for(let x=-L-.9;x<L+.9;x+=.21){if(r()<.09)continue;board(bk(cx+x),c0.set(PL[Math.floor(r()*5)]).multiplyScalar(.42+r()*.16).getHex(),.17,.03,W*1.25,cx+x,fl+.05+(r()-.5)*.012,cz-.15*nz,(r()-.5)*.03,(r()-.5)*.04,0,2,r()<.5);}
 const bunk=(x,z,k)=>{const[X0,Z0]=pt(x,z);const B=BO(X0);for(const y of[.42,1.12]){B.box('planks',0x4b3c2a,1.86,.06,.66,X0,fl+y,Z0);B.box('hessian',y>1?0x4a4636:0x4d2a22,1.76,.10,.58,X0+(r()-.5)*.06,fl+y+.07,Z0,0,(r()-.5)*.06,0);}for(const e of[-.93,.93])for(const u of[-.30,.30])B.box('planks',0x3c3022,.07,1.5,.07,X0+e,fl+.75,Z0+u);};
 bunk(-L*.62,-W+.62,1);if(L>3.6)bunk(L*.62,-W+.62,1);
 {const[X0,Z0]=pt(.25,-W+.62),B=BO(X0);B.box('planks',0x54442f,1.2,.05,.62,X0,fl+.76,Z0);for(const e of[-.52,.52])for(const u of[-.25,.25])B.box('planks',0x3e3223,.06,.74,.06,X0+e,fl+.38,Z0+u);B.box('hessian',0xa89c78,.62,.008,.44,X0-.1,fl+.79,Z0,0,.2,0);B.box('leather',0x241c16,.24,.20,.14,X0+.42,fl+.88,Z0-.08*nz,0,.3,0);B.cyl('paint',0x8d8468,.03,.03,.10,8,X0+.12,fl+.84,Z0+.14);}
 /* boxes of cartridges under the slits, tins, a stove */for(let i=0;i<4;i++){const[X0,Z0]=pt(-L+.8+i*L*.52,W-.52);const B=BO(X0);B.box('planks',0x565a3c,.62,.26,.32,X0,fl+.20,Z0,0,(r()-.5)*.4,0);if(r()<.6)B.box('planks',0x62643f,.60,.24,.31,X0+.04,fl+.45,Z0,0,(r()-.5)*.5,0);if(r()<.7)B.cyl('rust',0x5c5248,.05,.05,.12,8,X0+.45,fl+.12,Z0-.1,r()<.5?1.5:0,r()*3,0);}
 {const[X0,Z0]=pt(-.95,-W+.55),B=BO(X0);B.cyl('rust',0x2f2a27,.17,.17,.44,10,X0,fl+.30,Z0);B.cyl('rust',0x2a2623,.05,.05,under-fl-.5,7,X0,(under+fl)/2+.25,Z0);}
 /* two lanterns on hooks: one nearly out */for(const[x,z,k]of[[-L*.30,-.35,1],[L*.72,.30,.62]]){const[X0,Z0]=pt(x,z),y=under-.42,B=BO(X0);B.box('none',0xffb860,.07,.11,.07,X0,y,Z0);B.box('none',0x1e1c19,.10,.03,.10,X0,y+.075,Z0);B.box('none',0x1e1c19,.10,.03,.10,X0,y-.075,Z0);B.cyl('none',0x1e1c19,.006,.006,.30,4,X0,y+.23,Z0);rm.lamps.push([X0,y,Z0,k]);}
};
const inRoom=(x,z,m=0)=>{for(const r of HO.rooms){const dx=Math.max(0,Math.abs(x-r.x)-r.L),dz=z-r.z;if(HY(dx,dz)<r.w+.35+m)return r;}return null;};H.roomAt=inRoom;

/* ---------- blood: pools that grow, and what is thrown on walls ---------- */
const blot=(seed,sp)=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');let s=seed;const r=()=>(s=s*16807%2147483647)/2147483647;x.fillStyle='#fff';
 const blob=(X,Y,rad,w)=>{x.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.2832,k=rad*(1+w*(Math.sin(a*3+seed)*.5+Math.sin(a*7+seed*2)*.3+Math.sin(a*11)*.2));x[i?'lineTo':'moveTo'](X+Math.cos(a)*k,Y+Math.sin(a)*k);}x.fill();};
 if(sp){/* thrown: drops in a fan, long ones that ran */for(let i=0;i<70;i++){const a=(r()-.5)*2.4-PI/2,d=r()*r()*N*.44+6;blob(N/2+Math.cos(a)*d,N*.56+Math.sin(a)*d*.9,2+r()*r()*15*(1-d/N),.25);}for(let i=0;i<9;i++){const X=N/2+(r()-.5)*N*.5,Y=N*.45+r()*30;x.fillRect(X,Y,1.5+r()*3,20+r()*85);}blob(N/2,N*.52,20,.4);}
 else{blob(N/2,N/2,N*.31,.22);for(let i=0;i<26;i++){const a=r()*6.28,d=N*(.30+r()*.17);blob(N/2+Math.cos(a)*d,N/2+Math.sin(a)*d,2+r()*r()*11,.3);}}
 const im=x.getImageData(0,0,N,N),D=im.data;for(let i=0;i<D.length;i+=4){D[i]=D[i+1]=D[i+2]=255;}x.putImageData(im,0,0);const tx=new T.CanvasTexture(c);tx.encoding=T.LinearEncoding;tx.anisotropy=4;return tx;};
const DN=H.coarse?90:220;let dc=null;const DEC=[[],[]],HD=[0,0];
const decals=()=>{if(dc)return dc;dc=[0,1].map(k=>{const g=new T.PlaneGeometry(1,1);if(!k)g.rotateX(-PI/2);const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({map:blot(k?77:31,k),color:k?0x3a0503:0x380402,roughness:k?.6:.42,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-22,envMapIntensity:.45}),DN);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=26;m.count=0;return add(m);});return dc;};
const nrmAt=(x,z)=>{const e=.22;return v.set(hf(x-e,z)-hf(x+e,z),e*2,hf(x,z-e)-hf(x,z+e)).normalize();};
/** a pool on the ground: it spreads for as long as he has any left */
HO.pool=(x,z,s,grow)=>{if(!HO.on&&!HO.wet||!hf)return;const d={x,z,s,t:grow?0:1e3,T:grow||1,a:R()*6.28,k:0};DEC[0][HD[0]++%DN]=d;d.dirty=1;};
HO.splat=(x,y,z,nx,nz,s)=>{if(!HO.on&&!HO.wet)return;DEC[1][HD[1]++%DN]={x,y,z,nx,nz,s,a:(R()-.5)*.6,dirty:1};};
const decTick=dt=>{const show=HO.gore();for(const k of[0,1]){const m=dc[k];m.visible=!!show&&DEC[k].length>0;if(!m.visible)continue;let up=0;DEC[k].forEach((d,i)=>{const live=!k&&d.t<d.T;if(!d.dirty&&!live)return;d.t+=dt;d.dirty=0;up=1;if(k){O.position.set(d.x,d.y,d.z);O.quaternion.setFromUnitVectors(FW,v.set(d.nx,0,d.nz).normalize());O.rotateZ(d.a);O.scale.setScalar(d.s);}else{const g=1-Math.exp(-3*Math.min(1,d.t/d.T));O.position.set(d.x,hf(d.x,d.z)+(H.netAt&&H.netAt(d.x,d.z)>.6?.105:.022),d.z);O.quaternion.setFromUnitVectors(UP,nrmAt(d.x,d.z));O.rotateY(d.a);O.scale.setScalar(d.s*(.25+.75*g));}O.updateMatrix();m.setMatrixAt(i,O.matrix);});m.count=DEC[k].length;if(up)m.instanceMatrix.needsUpdate=true;}};

/* ---------- what a shell leaves ---------- */
const GN=H.coarse?50:130;let gm=null;const GI=[];let gh=0;
const gibGeo=()=>{const B=H.vmKit&&H.vmKit.B;if(!B)return[];const X=[1,0,0],mk=f=>{const b=new B();f((l,c,p,o)=>b.tube(l,c,p,{w:X,n:10,sub:2,...o}),b);H.relayer(b);return b.geo();},ME=0x5a0f0b,ME2=0x7a1c14,BO=0xcdbf9f;
 const stump=(t,z,r)=>{t('paint',ME,[[0,0,z,r,r],[0,.004,z+.03,r*.8,r*.72],[.006,0,z+.055,r*.4,r*.35]],{cap:.4});t('paint',BO,[[.004,.004,z,.013,.013],[.004,.004,z+.085,.010,.010]],{n:6,cap:.3});};
 return[/* an arm */mk(t=>{t('cloth',0x5a5540,[[0,0,-.02,.050,.052],[0,-.004,.13,.046,.047],[0,-.010,.26,.040,.040]]);t('skin',0xa87a62,[[0,-.010,-.09,.028,.022],[0,-.008,-.02,.026,.024]]);t('skin',0xa87a62,[[0,-.016,-.17,.030,.012],[0,-.013,-.13,.040,.018],[0,-.010,-.09,.030,.020]]);for(const x of[-.022,-.007,.008,.023])t('skin',0x9c6e58,[[x,-.030,-.225,.0075,.0075],[x,-.018,-.165,.009,.009]],{n:6});stump(t,.25,.040);}),
  /* a leg, the boot still on it */mk(t=>{t('leather',0x2b211a,[[0,-.055,-.30,.036,.020],[0,-.050,-.20,.044,.032],[0,-.012,-.10,.046,.055],[0,0,.05,.052,.055],[0,0,.14,.056,.058]]);t('cloth',0x4f4b38,[[0,0,.12,.062,.064],[0,.006,.24,.070,.074],[0,.010,.38,.074,.078]]);stump(t,.37,.066);}),
  /* a rag of coat with what was in it */mk(t=>{t('cloth',0x4a4634,[[-.14,0,0,.07,.05],[0,.03,.02,.13,.10],[.13,0,-.01,.08,.06]],{w:[0,1,0]});t('paint',ME,[[-.10,.05,.03,.05,.04],[.03,.085,.02,.09,.05],[.12,.04,0,.05,.04]],{w:[0,1,0]});for(let i=0;i<4;i++)t('paint',BO,[[-.07+i*.045,.055,-.07,.008,.008],[-.065+i*.045,.115,0,.008,.008],[-.07+i*.045,.075,.08,.007,.007]],{n:6});}),
  /* guts */mk(t=>{const p=[];for(let i=0;i<=26;i++){const u=i/26;p.push([Math.sin(u*19)*.07*(1-u*.3)+u*.16-.08,.02+.012*Math.sin(u*31),Math.cos(u*15)*.07+u*.10-.05,.017,.017]);}t('paint',ME2,p,{w:[0,1,0],n:8,sub:2});}),
  /* scraps */mk(t=>{t('paint',ME,[[-.04,0,0,.018,.014],[0,.012,.008,.034,.026],[.045,0,0,.014,.012]],{w:[0,1,0]});})];};
const gibs=()=>{if(gm)return gm;gm=gibGeo().map((g,k)=>{const m=new T.InstancedMesh(g,H.kitMat(k>2?{roughness:.5}:{}),GN);m.frustumCulled=false;m.castShadow=!H.coarse;m.receiveShadow=true;m.count=0;return add(m);});return gm;};
const gib=(k,x,y,z,vx,vy,vz)=>{if(!gm||!gm[k])return;GI[gh++%GN]={k,x,y,z,vx,vy,vz,rx:R()*6,ry:R()*6,rz:R()*6,wx:(R()-.5)*16,wz:(R()-.5)*16,g:0,tr:0};};HO.gib=gib;
const LIFT=[.045,.055,.03,.02,.02];
const gibTick=dt=>{const n=gm.map(()=>0),show=HO.gore();for(const p of GI){if(!p.g){p.vy-=11*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rx+=p.wx*dt;p.rz+=p.wz*dt;if((p.tr-=dt)<=0&&H.spray&&show){p.tr=.07;H.spray(p.x,p.y,p.z,-p.vx*.1,-p.vz*.1,.22,0);}const g=hf(p.x,p.z)+LIFT[p.k];if(p.y<g){p.y=g;if(p.vy<-3&&!p.b){p.b=1;p.vy*=-.22;p.vx*=.4;p.vz*=.4;p.wx*=.4;p.wz*=.4;}else{p.g=1;p.rx=p.k<2?PI*.0+(R()-.5)*.2:(R()-.5)*.4;p.rz=(R()-.5)*.5;if(p.k<4||R()<.3)HO.pool(p.x,p.z,.35+R()*.5,3);}}}
  if(!show)continue;O.position.set(p.x,p.y,p.z);O.rotation.set(p.rx,p.ry,p.rz);O.scale.setScalar(1.14);O.updateMatrix();gm[p.k].setMatrixAt(n[p.k]++,O.matrix);}gm.forEach((m,k)=>{m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true;});};
/** a man where a shell went off */
const burst=(c,ex,ez,p)=>{const y=hf(c.x,c.z)+.9,l=HY(c.x-ex,c.z-ez)||1,ux=(c.x-ex)/l,uz=(c.z-ez)/l,go=(k,s)=>gib(k,c.x+(R()-.5)*.4,y+(R()-.4)*.6,c.z+(R()-.5)*.4,ux*(2+R()*4)*p+(R()-.5)*s,3+R()*5*p,uz*(2+R()*4)*p+(R()-.5)*s);
 go(1,3);if(R()<.7)go(1,3);go(0,4);if(R()<.6)go(0,4);go(2,2);go(3,2);for(let i=0;i<5;i++)go(4,6);for(let i=0;i<3;i++)H.spray(c.x,y,c.z,ux+(R()-.5),uz+(R()-.5),1.6,0);HO.pool(c.x,c.z,1.3+R()*.8,2);if(H.puffFx)for(let i=0;i<3;i++)H.puffFx(c.x+(R()-.5)*.6,y+(R()-.3)*.8,c.z+(R()-.5)*.6,.5,ux,uz,0x5a0f0b);if(HO.near)HO.near(c.x,c.z,1);};
H.onBoom=(x,z,r,src)=>{if(!HO.on)return;const C=H.corpses;for(const l of HO.lights)l.dip=.5+R()*.4;/* the blast shakes every lamp */if(!HO.gore()||src==='arrow')return;let n=0;for(let i=C.length-1;i>=0&&n<4;i--){const c=C[i];if(c.horse)continue;const d=HY(c.x-x,c.z-z);/* the men it has just killed, and the old dead it digs up again */if(d<r*(c.old?.45:.8)&&(c.old?R()<.7:c.t<.45&&R()<.62)){C.splice(i,1);burst(c,x,z,cl(1.3-d/r*.6,.6,1.3));n++;}}};
/* every man who falls bleeds where he lies */
const f0=H.fell;H.fell=function(m,u,k,A,V,E){const x=m&&m.x,z=m&&m.z,C=H.corpses,n=C.length,mine=m&&m.must,hit=m&&m.im&&{dx:m.im.dx,dz:m.im.dz,h:m.im.h};f0.apply(this,arguments);if(!HO.on&&!HO.wet||isNaN(x))return;const c=C[C.length-1];if(!c||c.t>0||C.length===n&&c.x!==x)return;c.life=Math.max(c.life,HO.on?400:H.coarse?45:150);const px=x+(c.ox||0)*.7,pz=z+(c.oz||0)*.7;late.push([1.1+R()*.8,()=>HO.pool(px,pz,.75+R()*.75,9+R()*8)]);
 /* the man you shot: it comes out of the back of him, and keeps coming */if(mine&&hit&&k!=='cav'&&H.blood){const y=hf(x,z)+(hit.h>0?1.72:1.25);for(let i=0;i<(hit.h>0?4:3);i++)late.push([i*.055,()=>H.spray(x+hit.dx*.15,y-.04*i,z+hit.dz*.15,hit.dx+(R()-.5)*.5,hit.dz+(R()-.5)*.5,1.5-i*.2,0)]);for(let i=0;i<4;i++)late.push([.9+i*.55,()=>H.spray(c.x+(c.ox||0)*.6,hf(c.x,c.z)+.28,c.z+(c.oz||0)*.6,(R()-.5),(R()-.5),.55-i*.1,0)]);if(H.puffFx)for(let i=0;i<2;i++)H.puffFx(x+hit.dx*.3,y,z+hit.dz*.3,.34,hit.dx,hit.dz,0x5a0f0b);}
 if(HO.dying&&/^d(ln|slow)/.test(c.an.c))HO.dying(x,z);
 /* a wall close behind him takes some of it */if(HO.gore())for(let i=0;i<8;i++){const a=i*.785,dx=Math.sin(a),dz=Math.cos(a),g=hf(x,z);if(hf(x+dx*1.0,z+dz*1.0)-g>1){let d=.3;while(d<1.1&&hf(x+dx*d,z+dz*d)-g<.9)d+=.06;if(R()<.6)HO.splat(x+dx*(d-.20),g+.75+R()*.6,z+dz*(d-.20),-dx,-dz,.6+R()*.6);if(R()<.6)break;}}
 if(HO.near)HO.near(x,z,0);};
const late=[];

/* ---------- lamps ---------- */
HO.lights=[];const NL=H.coarse?2:4;const lamps=()=>{if(!HO.lights.length)for(let i=0;i<NL;i++){const p=new T.PointLight(0xff9a45,0,8.5,1.7);p.visible=false;HO.lights.push({p,l:null,k:0,dip:0});add(p);}};
let LA=[],laT=0;const lampTick=(dt,cam)=>{if((laT-=dt)<=0){laT=.3;const near=LA.map(l=>[HY(l[0]-cam.x,l[2]-cam.z),l]).sort((a,b)=>a[0]-b[0]).slice(0,NL).map(e=>e[1]);for(const L of HO.lights)if(L.l&&!near.includes(L.l))L.out=1;for(const l of near)if(!HO.lights.some(L=>L.l===l)){const f=HO.lights.find(L=>!L.l);if(f){f.l=l;f.k=0;f.out=0;f.p.position.set(l[0],l[1]-.02,l[2]);}}}
 for(const L of HO.lights){if(!L.l){L.p.intensity=0;continue;}L.k=cl(L.k+dt*(L.out?-4:2),0,1);if(L.out&&L.k<=0){L.l=null;L.out=0;}L.dip=Math.max(0,L.dip-dt*1.4);const s=L.p.position.x*3.1,w=(L.l||[0,0,0,1])[3]||1,bad=w<.8?ss(.2,.5,Math.sin(t*1.7+s)+Math.sin(t*5.3+s*2)*.6+.55):1;L.p.intensity=1.75*w*L.k*bad*(.82+.12*Math.sin(t*9+s)+.08*Math.sin(t*23+s*2))*(1-L.dip*(.6+.4*Math.sin(t*50)));}};

/* ---------- the lamp in his left hand ----------
   It lags a little behind where he looks, it is never quite steady, and it fails when it likes */
let tor=null;const TP=new T.Vector3(),TD=new T.Vector3(0,0,-1),td=new T.Vector3();HO.lamp=1;HO.dead=0;HO.shy=0;const torMk=()=>{tor=new T.SpotLight(0xffe0b0,0,H.coarse?22:32,.50,.62,1.25);tor.castShadow=false;tor.visible=false;add(tor);add(tor.target);HO.tor=tor;};
const torTick=(dt,cam)=>{if(!tor)return;const C=H.x.camera;C.getWorldDirection(td);TD.lerp(td,Math.min(1,dt*9)).normalize();const rx=-td.z,rz=td.x,l=HY(rx,rz)||1;TP.set(cam.x-rx/l*.22,cam.y-.24,cam.z-rz/l*.22);tor.position.copy(TP);tor.target.position.set(TP.x+TD.x*8+Math.sin(t*1.7)*.10,TP.y+TD.y*8+Math.sin(t*2.3)*.08,TP.z+TD.z*8);tor.target.updateMatrixWorld();
 HO.dead=Math.max(0,HO.dead-dt);const want=HO.fp&&HO.lamp&&HO.dead<=0?1:0,sh=HO.shy>0&&!HO.calm?(Math.sin(t*37)+Math.sin(t*61.3)>.2?1:.12):1;HO.shy=Math.max(0,HO.shy-dt);HO.tk=(HO.tk||0)+(want-(HO.tk||0))*Math.min(1,dt*(want?14:30));tor.intensity=2.2*HO.tk*sh*(.93+.05*Math.sin(t*13)+.02*Math.sin(t*47))*(1-.45*(HO.lit||0));};
/* ---------- flares ---------- */
const FL=[];let base=null,spr=null,flT=3;const glow=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'rgba(235,255,225,.9)');g.addColorStop(.4,'rgba(190,240,180,.22)');g.addColorStop(1,'rgba(160,230,160,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);};
/** somebody fires one: up, a pop, and then a hard white light swinging down on its little parachute */
HO.flare=(x,z)=>{FL.push({x,z,y:hf(x,z)+2,t:0,T:7.5+R()*2.5,ph:R()*6});};
const flTick=dt=>{let k=0;for(let i=FL.length-1;i>=0;i--){const f=FL[i];f.t+=dt;if(f.t>f.T+1.2){FL.splice(i,1);continue;}const up=ss(0,1.2,f.t);f.y+=(f.t<1.2?34*(1-up)+4:-2.1)*dt;f.x+=dt*.8;const e=f.t<1.1?.05:ss(1.1,1.35,f.t)*(1-ss(f.T-2.5,f.T+1,f.t));f.e=e*(.88+.12*Math.sin(t*31+f.ph)*Math.sin(t*17));k=Math.max(k,f.e);}
 spr.forEach((s,i)=>{const f=FL[i];s.visible=!!f;if(f){s.position.set(f.x+Math.sin(t*1.3+f.ph)*.7,f.y,f.z);s.scale.setScalar(2+13*(f.e||0));s.material.opacity=Math.min(1,.25+(f.e||0));}});HO.lit=k;return k;};
const lightTick=(dt,k)=>{const U=H.U,sun=H.x.sun;/* inside there is only the lamp */const rm=HO.room;HO.in=(HO.in||0)+((rm?1:0)-(HO.in||0))*Math.min(1,dt*3.2);const a=mix(1,.30,HO.in),sw=Math.sin(t*1.5)*.12*k,g=HO.gasIn||0;
 const hi=HO.hi=dt?(HO.hi||0)+((HO.fp?0:1)-(HO.hi||0))*Math.min(1,dt*3):HO.fp?0:1;/* the general on his map needs to see the ground he is ordering men over */sun.intensity=base.si*(1+1.75*k)*(1+1.6*hi);sun.color.copy(base.sc).lerp(c0.setRGB(.78,1,.74),k*.8);U.hgSunC.value.set(sun.color.r*sun.intensity,sun.color.g*sun.intensity,sun.color.b*sun.intensity).multiplyScalar(.30);
 U.hgAC.value.forEach((c,i)=>{const b=base.ac[i],m=a*(1+.75*k*(1+sw))*(1+2.0*hi);c.set(b.x*m*(1-.1*k),b.y*m,b.z*m*(1-.12*k));});H.x.hemi.intensity=base.hi*a*(1+.6*k)*(1+1.5*hi);
 const f=base.fog;U.hgFogC.value.set(mix(f.x*(1+1.3*k),.16,g*.7),mix(f.y*(1+1.7*k),.18,g*.7),mix(f.z*(1+1.2*k),.05,g*.7));U.hgFogP.value.x=base.fp*(1+7*g)*(1-.25*k)*(1-.8*hi);};

/* ---------- rain ---------- */
let rain=null;const NR=H.coarse?500:1500,BX=22,BY=13;const rainMk=()=>{const g=new T.BufferGeometry(),p=new Float32Array(NR*6),e=new Float32Array(NR*4);for(let i=0;i<NR;i++){const x=R()*BX,y=R()*BY,z=R()*BX,s=R();for(let j=0;j<2;j++){p.set([x,y,z],(i*2+j)*3);e.set([j,s],(i*2+j)*2);}}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,2));
 rain=add(new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:new T.Vector3()},k:{value:1},c:{value:new T.Color(.16,.19,.21)}},vertexShader:`attribute vec2 e;uniform float t;uniform vec3 o;varying float a;void main(){vec3 b=vec3(${BX}.,${BY}.,${BX}.),q=position,d=vec3(1.6,-(13.+e.y*5.),.7);q=mod(q+d*t-o,b);vec3 w=o+q-vec3(b.x*.5,b.y*.42,b.z*.5)-d*e.x*.030;vec4 m=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*m;a=smoothstep(.5,1.6,-m.z)*(1.-smoothstep(b.x*.34,b.x*.5,-m.z))*(1.-e.x);}`,fragmentShader:'uniform vec3 c;uniform float k;varying float a;void main(){gl_FragColor=vec4(c,a*.55*k);}'})));rain.frustumCulled=false;rain.renderOrder=58;};

/* ---------- rats ---------- */
let rat=null;const RA=[],NRT=H.coarse?6:12;const ratMk=()=>{const B=H.vmKit&&H.vmKit.B;if(!B)return;const b=new B(),u=(l,c,p,o)=>b.tube(l,c,p,{w:[1,0,0],n:8,sub:2,...o});u('leather',0x2a231d,[[0,.030,-.09,.012,.012],[0,.040,-.05,.034,.032],[0,.044,.01,.038,.038],[0,.040,.07,.028,.028],[0,.032,.115,.014,.014],[0,.028,.135,.005,.005]],{cap:.4});u('leather',0x5a4238,[[0,.026,-.08,.006,.006],[.02,.012,-.17,.005,.005],[-.01,.010,-.27,.002,.002]],{n:5});for(const s of[-1,1])u('leather',0x4a372e,[[s*.018,.062,.082,.010,.004],[s*.021,.076,.080,.008,.003]],{n:6});H.relayer(b);
 rat=new T.InstancedMesh(b.geo(),H.kitMat(),NRT);rat.frustumCulled=false;rat.castShadow=true;rat.count=0;add(rat);};
const ratTick=(dt,cam)=>{if(!rat||!H.nets.length)return;let n=0;for(let i=0;i<NRT;i++){let r=RA[i];if(!r||r.t<0||HY(r.x-cam.x,r.z-cam.z)>26){const S=[];for(const q of H.nets)for(const s of q.segs)if(s.dp>1&&s.len>2&&HY((s.x1+s.x2)/2-cam.x,(s.z1+s.z2)/2-cam.z)<17)S.push(s);if(!S.length)continue;const s=S[R()*S.length|0],f=R()<.5?1:-1;r=RA[i]={s,u:f>0?.2:s.len-.2,f,t:4+R()*9,w:R()*2,o:(R()-.5)*.8,x:0,z:0,y:0};r.x=s.x1+s.ux*r.u;r.z=s.z1+s.uz*r.u;if(HY(r.x-cam.x,r.z-cam.z)<3)continue;}
  r.t-=dt;if(r.w>0)r.w-=dt;else{r.u+=r.f*dt*3.1;if(R()<dt*.8)r.w=.3+R()*1.6;}if(HY(r.x-cam.x,r.z-cam.z)<2.2){r.w=0;r.u+=r.f*dt*1.5;}if(r.u<.1||r.u>r.s.len-.1){r.t=-1;continue;}const s=r.s;r.x=s.x1+s.ux*r.u-s.uz*r.o;r.z=s.z1+s.uz*r.u+s.ux*r.o;O.position.set(r.x,hf(r.x,r.z)+.095+Math.abs(Math.sin(t*22+i))*.012*(r.w>0?0:1),r.z);O.rotation.set(0,Math.atan2(s.ux*r.f,s.uz*r.f)+Math.sin(t*11+i)*.08,0);O.scale.setScalar(1.25);O.updateMatrix();rat.setMatrixAt(n++,O.matrix);}rat.count=n;rat.instanceMatrix.needsUpdate=true;};

/* ---------- blasted trees, posts, crosses ---------- */
const stumps=()=>{const b=H.builder(),r=H.rng(4177);const tree=(x,z)=>{const y=hf(x,z)-.2,h=2.2+r()*4.2,a=r()*6,l=(r()-.5)*.30,C=[0x2a241f,0x332b24,0x241f1b][r()*3|0];b.cyl('bark',C,.26,.13,h,8,x,y+h/2,z,l,a,l*.6,.7);/* where it snapped */for(let i=0;i<4;i++)b.cyl('bark',0x5a4a38,.05,.004,.5+r()*.6,4,x+Math.sin(a)*l*h*.5+(r()-.5)*.12,y+h+.12,z+Math.cos(a)*l*h*.5+(r()-.5)*.12,(r()-.5)*.6,r()*6,(r()-.5)*.6,.7);for(let i=0;i<3;i++){const q=.45+r()*.45,w=r()*6.28,k=.6+r()*1.1;b.cyl('bark',C,.06,.02,k,5,x+Math.sin(w)*k*.4,y+h*q+k*.2,z+Math.cos(w)*k*.4,1.0,w,0,.7);}H.solid(x,z,0,-.25,.25,-.25,.25);};
 for(let i=0,n=0;i<400&&n<44;i++){const x=(r()-.5)*150,z=(r()-.5)*140;if(H.netDist(x,z)<3||HY(x,Math.abs(z)-34)<9)continue;tree(x,z);n++;}
 for(let i=0;i<9;i++){const x=(r()-.5)*80,z=(r()-.5)*70;if(H.netDist(x,z)<2)continue;const y=hf(x,z),a=r()*6;b.box('planks',0x4a3d2e,.08,1.1,.05,x,y+.5,z,(r()-.5)*.3,a,(r()-.5)*.3);b.box('planks',0x4a3d2e,.55,.08,.05,x,y+.78,z,(r()-.5)*.3,a,(r()-.5)*.3);}
 const g=b.geo(),m=new T.Mesh(g,H.still());m.castShadow=m.receiveShadow=true;m.userData.own=[g];g.computeBoundingSphere();G.add(m);};

/* ---------- those who were here before ---------- */
const CL=['dback','dface','dside','dbell','dhead','die1','die3'];const bury=()=>{const r=H.rng(9091),n=H.coarse?26:120,C=(x,z,ky,k)=>{const sd=r()<.55?'P':'E',ty=['rifle','rifle','assault','rifle','flame'][r()*5|0],c=H.layDead(x,z,r()*6.283,ty,sd,CL[r()*CL.length|0],ky);if(c&&k!==0)HO.pool(x+(r()-.5)*.6,z+(r()-.5)*.6,.9+r()*1.1);return c;};
 const cz=LV.net.cz;for(let i=0,m=0;i<900&&m<n*.55;i++){/* thickest where the wire and the guns stopped them */const ew=LV.ewire||[],w=ew.length&&r()<.5?ew[r()*ew.length|0]:null,x=w?mix(w[0],w[2],r())+(r()-.5)*5:(r()-.5)*76,z=w?w[1]+r()*r()*8-1:mix(cz[0]-1,cz[1]+1,r());if(H.netDist(x,z)<1.2)continue;C(x,z,0);if(r()<.40){C(x+(r()-.5)*1.6,z+(r()-.5)*1.6,.10);m++;}m++;}
 /* on the wire, where it caught them */for(const w of LV.ewire||[])for(let i=0;i<2;i++){const u=.15+r()*.7,x=mix(w[0],w[2],u),z=mix(w[1],w[3],u)+.4;C(x,z,.42+r()*.2);}
 for(const q of H.nets)for(const s of q.segs){if(!(s.dp>1)||s.k==='n'||s.len<1.5)continue;if(s.k==='b'){for(let i=0;i<3;i++){const x=mix(s.x1,s.x2,.1+r()*.8),z=s.z1+(r()-.5)*1.6;C(x,z,.04);}continue;}const old=q.side==='E'||LV.mode==='defense';if(r()<(old?.42:.14)){const u=.2+r()*.6;C(mix(s.x1,s.x2,u)-s.nx*.3,mix(s.z1,s.z2,u)-s.nz*.3,.06);}}
 /* and what was thrown on the walls of the rooms */for(const m of HO.rooms){for(let i=0;i<9;i++){const x=m.x+(r()-.5)*m.L*2,k=r()<.7?-1:1;HO.splat(x,m.fl+.7+r()*.8,m.z+k*m.nz*(m.w+.03),0,-k*m.nz,.7+r()*.9);}for(let i=0;i<3;i++)HO.pool(m.x+(r()-.5)*m.L*1.7,m.z+(r()-.5)*2,1.2+r());}
 /* old pieces, half in the mud */if(gm)for(let i=0;i<(H.coarse?10:34);i++){const x=(r()-.5)*80,z=mix(cz[0],cz[1],r());if(H.netDist(x,z)<.6&&r()<.5)continue;gib(r()*5|0,x,hf(x,z)+.05,z,0,-.1,0);}};

/* ---------- plugged in ---------- */
/* nobody lives here any more: no farms, orchards, roads, camps or washing lines */if(H.plan){const p0=H.plan;H.plan=function(Lv){const P=p0.apply(this,arguments);if(Lv.trn)for(const k of['sites','fields','pools','roads','paths'])if(P[k])P[k].length=0;return P;};}if(H.dress){const d0=H.dress;H.dress=function(Lv){if(LV&&LV.trn){H.dressFlags.length=0;H.dressInfo={sites:0,smoke:0,flags:0,pieces:0};return;}return d0.apply(this,arguments);};}
const w0=H.world;H.world=function(Lv,h0,X){HO.rooms.length=0;DEC[0].length=DEC[1].length=0;GI.length=0;gh=HD[0]=HD[1]=0;late.length=0;FL.length=0;RA.length=0;HO.on=Lv.trn?1:0;HO.room=null;HO.gasIn=0;H.masks=!!Lv.trn;HO.buried=0;LV=Lv;const r=w0.apply(this,arguments);G=H.G;hf=H.height;
 if(HO.wet)decals();if(HO.on){decals();gibs();lamps();if(!tor)torMk();if(!rain)rainMk();if(!rat)ratMk();if(!spr)spr=[0,1,2].map(()=>{const s=add(new T.Sprite(new T.SpriteMaterial({map:glow(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})));s.renderOrder=61;s.visible=false;return s;});stumps();
  LA=[];for(const m of HO.rooms)LA.push(...m.lamps);for(const l of H.netLamps)LA.push([l[0],l[1],l[2],.8]);const U=H.U;base={si:H.x.sun.intensity,sc:H.x.sun.color.clone(),ac:U.hgAC.value.map(c=>c.clone()),hi:H.x.hemi.intensity,fog:U.hgFogC.value.clone(),fp:U.hgFogP.value.x};flT=2.5;}
 if(HO.on)spr.forEach(s=>{s.visible=true;s.scale.setScalar(.001);});/* so its shader is made behind the loading screen */
 H.grim=!!HO.on||!!H.sf;if(tor){tor.visible=!!HO.on;tor.intensity=0;HO.dead=0;}for(const L of HO.lights){L.p.visible=!!HO.on;L.l=null;L.p.intensity=0;}for(const o of[rain,rat,...(gm||[]),...(dc||[])])if(o)o.visible=!!HO.on||!!HO.wet&&!!dc&&dc.includes(o);if(!HO.on&&spr)spr.forEach(s=>{s.visible=false;});return r;};
/** the ordinary battles of the modern war: only the blood on the ground */HO.wetTick=dt=>{if(!HO.wet||!dc)return;for(let i=late.length-1;i>=0;i--)if((late[i][0]-=dt)<=0)late.splice(i,1)[0][1]();decTick(dt);};
/** the dead are put out once the men's own models are ready */
HO.tick=(dt,cam)=>{if(!HO.on||!base)return;t+=dt;if(!HO.buried){HO.buried=1;bury();}for(let i=late.length-1;i>=0;i--)if((late[i][0]-=dt)<=0)late.splice(i,1)[0][1]();HO.room=inRoom(cam.x,cam.z);decTick(dt);gibTick(dt);lampTick(dt,cam);torTick(dt,cam);ratTick(dt,cam);
 if((flT-=dt)<=0){flT=17+R()*13;HO.flare((R()-.5)*60,(R()-.5)*44);if(R()<.3)late.push([1.5+R()*2,()=>HO.flare((R()-.5)*60,(R()-.5)*44)]);}lightTick(dt,flTick(dt));const u=rain.material.uniforms;u.t.value=t%4000;u.o.value.copy(cam);u.k.value+=((HO.room||LV.dry?0:1)-u.k.value)*Math.min(1,dt*6);const k=HO.lit;u.c.value.setRGB(.075+.22*k,.09+.28*k,.10+.23*k);};
})();
