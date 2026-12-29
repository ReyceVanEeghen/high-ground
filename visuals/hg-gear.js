/* High Ground, running gear: tracks run round their wheels link by link, road wheels, sprockets and tyres turn, and each side goes at its own speed when the hull turns.
   Every point of the running gear knows which wheel it belongs to, or which link of the track; the graphics card does the rest. Looks only.
   The paths are those the tracks were built on (tools/visuals/vehicles.py). */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;const PI=Math.PI,TAU=PI*2;
const row=(n,z0,s,f)=>Array.from({length:n},(_,i)=>f(z0+i*s,i));
/* x: how far out, w: half the width of it all. tr: the wheels the belt runs round [z,y,r], n its links, sag, return rollers, thickness. wh: everything that turns [z,y,r,x offset] */
const M=row(6,-1.12,.46,z=>[z,.335,.27]),J=row(8,-2.22,.62,z=>[z,.50,.46]),X=row(9,-2.92,.74,z=>[z,.56,.50]),HT=row(6,-2.05,.42,z=>[z,.40,.34]);
const med={x:1.22,w:.275,arm:1.015,tr:[[1.72,.60,.35],[-1.74,.58,.29],...M],n:54,sag:.03,ro:3,th:.055,wh:[[1.72,.60,.345],[-1.74,.58,.30],...M,[-.95,.805,.09],[-.05,.805,.09],[.85,.805,.09]]};
const SPEC={tank:med,stug:med,
 jagd:{x:1.75,w:.42,tr:[[2.86,.80,.47],[-2.92,.74,.41],...J],n:64,sag:.045,ro:4,th:.07,wh:[[2.86,.80,.47],[-2.92,.74,.41],...J.map((q,i)=>[...q,i%2?.15:-.15])]},
 mammoth:{x:2.60,w:.60,tr:[[3.62,.84,.53],[-3.62,.80,.47],...X],n:66,sag:.05,ro:5,th:.085,wh:[[3.62,.84,.53],[-3.62,.80,.47],...X.map((q,i)=>[...q,i%2?.22:-.22])]},
 htrack:{x:1.04,w:.25,tr:[[.42,.56,.32],[-2.42,.48,.28],...HT],n:46,sag:.03,ro:3,th:.055,wh:[[.42,.56,.325],[-2.42,.48,.28],...HT.map((q,i)=>[...q,i%2?.09:-.09]),[1.75,.50,.56]]},
 acar:{x:.98,w:.24,wh:[[1.28,.56,.61],[-1.22,.56,.61]]}};H.gearOf=k=>SPEC[k];
const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
/** the loop of a belt round its wheels */
const belt=S=>{const P=[];for(const[z,y,r]of S.tr)for(let i=0;i<48;i++){const a=i/48*TAU;P.push([z+Math.cos(a)*(r+S.th/2),y+Math.sin(a)*(r+S.th/2)]);}
 P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const lo=[],up=[];for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
 lo.pop();up.pop();const hull=[...lo,...up];hull.push(hull[0]);const s=[0];for(let i=1;i<hull.length;i++)s.push(s[i-1]+Math.hypot(hull[i][0]-hull[i-1][0],hull[i][1]-hull[i-1][1]));const L=s[s.length-1],zs=hull.map(p=>p[0]);
 return{L,pit:L/S.n,hull,s,ym:Math.max(...hull.map(p=>p[1])),Z0:Math.min(...zs)+.4,Z1:Math.max(...zs)-.4};};
/** its links: where each sits, which way it lies, and the turn or slide that brings it to the place of the next */
const linksOf=(S,B,off)=>{const at=t=>{t=((t%B.L)+B.L)%B.L;let i=1;while(i<B.s.length-1&&B.s[i]<t)i++;const f=(t-B.s[i-1])/((B.s[i]-B.s[i-1])||1),a=B.hull[i-1],b=B.hull[i],z=a[0]+(b[0]-a[0])*f;let y=a[1]+(b[1]-a[1])*f;if(y>B.ym-.25&&z>B.Z0&&z<B.Z1)y-=S.sag*Math.abs(Math.sin((z-B.Z0)/(B.Z1-B.Z0)*PI*(S.ro+1)));return[z,y];};
 const Q=[];for(let i=0;i<S.n;i++){const a=at(off+i*B.pit),b=at(off+(i+1)*B.pit);Q.push({z:(a[0]+b[0])/2,y:(a[1]+b[1])/2,a:Math.atan2(b[1]-a[1],b[0]-a[0])});}
 Q.forEach((q,i)=>{const r=Q[(i+1)%S.n];let d=r.a-q.a;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<.012){q.m=2;q.g=[(r.z-q.z)/B.pit,(r.y-q.y)/B.pit,0];}
  else{/* the one point that stays still when this link becomes the next */const c=Math.cos(d),s=Math.sin(d),tx=r.z-(c*q.z-s*q.y),ty=r.y-(s*q.z+c*q.y),k=2*(1-c);q.m=1;q.g=[(tx*(1-c)-ty*s)/k,(tx*s+ty*(1-c))/k,d/B.pit];}});return Q;};
/** every point of the hull model is told what carries it */
const mark=function*(geo,S){const p=geo.attributes.position.array,n=geo.attributes.position.count,o=new Float32Array(n*4),at=new T.BufferAttribute(o,4);/* until it is known what carries each point they all stand still: the card has to be given something */geo.setAttribute('gr',at);yield;let Q=null,pit=0;
 if(S.tr){/* the first link may sit anywhere on the loop: take the start that fits the links that are there */const B=belt(S),V=[];pit=B.pit;for(let t=0;t<n&&V.length<1500;t+=3){const x=Math.abs(p[t*3]);if(x<S.x-S.w||x>S.x+S.w)continue;const y=(p[t*3+1]+p[t*3+4]+p[t*3+7])/3;if(y<.03&&y>-.06)V.push((p[t*3+2]+p[t*3+5]+p[t*3+8])/3);}
  let best=1e9;for(let k=0;k<24;k++){const q=linksOf(S,B,k/24*pit),low=q.filter(l=>Math.abs(l.a)<.05).map(l=>l.z);let e=0;for(const z of V){let d=9;for(const c of low)d=Math.min(d,Math.abs(z-c));e+=d*d;}if(e<best){best=e;Q=q;}if(k&1)yield;}}
 /* only the links within reach of the spot are asked: a third of a metre along the hull at a time. Asking all sixty for every face stopped the picture for a twentieth of a second when a tank first moved */const cell=new Map(),near=z=>{const c=Math.floor(z/.3);let l=cell.get(c);if(!l)cell.set(c,l=Q.filter(q=>q.z>(c-1)*.3-.001&&q.z<(c+2)*.3+.001));return l;};
 for(let t=0;t<n;t+=3){if(t%4500===0)yield;const a=t*3,x=(p[a]+p[a+3]+p[a+6])/3,y=(p[a+1]+p[a+4]+p[a+7])/3,z=(p[a+2]+p[a+5]+p[a+8])/3,ax=Math.abs(x);if(ax<S.x-S.w-.02||ax>S.x+S.w+.02||y>1.45)continue;let g=null,md=0;
  if(Q){let b=null,bd=9,bo=0,bt=0;for(const q of near(z)){const dz=z-q.z,dy=y-q.y;if(dz*dz+dy*dy>.09)continue;const c=Math.cos(q.a),s=Math.sin(q.a),u=dz*c+dy*s,v=-dz*s+dy*c,d=Math.abs(u)+Math.abs(v)*.2;if(d<bd){bd=d;b=q;bo=v;bt=u;}}
   if(b&&Math.abs(bt)<pit*.75&&(bo>-S.th*1.3&&bo<S.th*.40||bo<.125&&bo>0&&Math.abs(ax-S.x)<.03)){g=b.g;md=b.m+pit;}}
  if(!g&&!(S.arm&&ax<S.arm)){let bd=9;for(const w of S.wh){const q=Math.hypot(z-w[0],y-w[1]);if(q>w[2]+.025)continue;const d=q/w[2]+(w[3]!==undefined?Math.abs(ax-S.x-w[3])*4:0);if(d<bd){bd=d;g=[w[0],w[1],1/w[2]];md=3;}}}
  if(g)for(let k=0;k<3;k++){const q=(t+k)*4;o[q]=g[0];o[q+1]=g[1];o[q+2]=g[2];o[q+3]=md;}}
 at.needsUpdate=true;};
/* a tank has up to a hundred and forty thousand points. All of them in one go stopped the picture for six frames just as it began to roll; now it is a slice a frame, and its wheels start turning half a second later */const jobs=[];let jobF=-1;const work=()=>{if(H.frameN===jobF||!jobs.length)return;jobF=H.frameN;if(jobs[0].next().done)jobs.shift();},give=(g,S)=>{if(done.has(g)&&g.attributes.gr)return;done.add(g);const j=mark(g,S);j.next();jobs.push(j);};
const done=new WeakSet();const GL=`attribute vec4 gr;uniform vec2 gD;vec3 hgGr(vec3 p,float t){if(gr.w<1.01)return p;float D=position.x>0.?gD.x:gD.y,m=floor(gr.w),d=-D;if(m<2.5)d=mod(d,fract(gr.w));if(m>1.5&&m<2.5)return p+t*d*vec3(0.,gr.y,gr.x);float a=gr.z*d,c=cos(a),s=sin(a);vec2 o=vec2(p.z,p.y)-t*gr.xy;o=vec2(c*o.x-s*o.y,s*o.x+c*o.y)+t*gr.xy;return vec3(p.x,o.y,o.x);}
`;
/** the usual paint, with wheels that turn */
H.gearMat=()=>{const m=H.kitMat(),f=m.onBeforeCompile,D=new T.Vector2();m.userData.gD=D;m.onBeforeCompile=s=>{f(s);s.uniforms.gD={value:D};s.vertexShader=GL+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=hgGr(objectNormal,0.);').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=hgGr(transformed,1.);');};m.customProgramCacheKey=()=>'kitgear';return m;};

/** v: the machine on screen, k: which, us: its scale. Takes the ground covered since last time, each side for itself */
H.gearRoll=(v,k,x,z,rot,us)=>{const S=SPEC[k];if(!S)return;let G=v.gear;
 if(!G){let hull=null;for(const o of v.g.children)if(o.isMesh&&o.geometry.attributes.aL&&o.geometry.attributes.position.count>6000&&(!hull||o.geometry.attributes.position.count>hull.geometry.attributes.position.count))hull=o;if(!hull)return;
  /* one machine a frame, so a new column never makes the picture stop */if(!done.has(hull.geometry)){if(H.frameN===H.gearF)return;H.gearF=H.frameN;give(hull.geometry,S);}hull.material=H.gearMat();G=v.gear={m:hull,D:hull.material.userData.gD,x,z,r:rot,v:0,w:0};}
 /* the weathered finish arrives seconds after the plain model and has more points: every one must know its wheel again, or a Mac's graphics card refuses to draw the hull at all */{const q=G.m.geometry,a=q.attributes;if(a.gr&&a.gr.count!==a.position.count||!a.gr){done.delete(q);give(q,S);}}work();
 const ds=((x-G.x)*Math.sin(rot)+(z-G.z)*Math.cos(rot))/us;let dr=rot-G.r;dr=Math.atan2(Math.sin(dr),Math.cos(dr));G.x=x;G.z=z;G.r=rot;if(Math.abs(ds)>2)return;const t=S.tr?S.x*.92:0;G.D.x+=ds-dr*t;G.D.y+=ds+dr*t;G.v=ds;G.w=dr;};
})();
