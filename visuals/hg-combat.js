/* High Ground, hand to hand. The arc a blade leaves in the air, sparks and splinters where it lands, the crash when two lines run into each other, and the shove of the ranks behind.
   One draw call for every blade on the field. Looks only. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;const PI=Math.PI,R=Math.random,N=96,S=14;
let me=null,A=null,B=null,at=0,hot=0;const clk={value:0};
const build=()=>{const g=new T.InstancedBufferGeometry(),p=[],ix=[];for(let i=0;i<=S;i++)for(const r of[0,1])p.push(i/S,r,0);for(let i=0;i<S;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
 A=new T.InstancedBufferAttribute(new Float32Array(N*4),4);B=new T.InstancedBufferAttribute(new Float32Array(N*4),4);for(let i=0;i<N;i++)B.array[i*4]=-99;A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',A);g.setAttribute('iB',B);g.instanceCount=N;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{ct:clk,nt:{value:0}},vertexShader:`attribute vec4 iA,iB;uniform float ct;varying float k,r;void main(){float g=(ct-iB.x)/.26;if(g<0.||g>1.){gl_Position=vec4(2.,2.,2.,1.);k=0.;r=0.;return;}float d=sign(iB.y),h=smoothstep(0.,.55,g)*1.12,a=position.x;r=position.y;k=smoothstep(h-.62,h,a)*step(a,h)*(1.-smoothstep(.45,1.,g));float th=(a-.5)*2.0*d,q=iB.z*mix(.87+.05*g,1.,r);vec3 p=vec3(sin(th)*q,0.,cos(th)*q);float f=abs(iB.y)-1.;p=vec3(p.x*cos(f),p.x*sin(f),p.z);float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);gl_Position=projectionMatrix*viewMatrix*vec4(iA.xyz+p,1.);}`,
  fragmentShader:'varying float k,r;uniform float nt;void main(){float e=smoothstep(0.,.75,r)*smoothstep(1.,.93,r);gl_FragColor=vec4(vec3(.92,.96,1.)*k*e*mix(.045,.004,nt),1.);}'});
 me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=5;me.userData.keep=1;};
/* how each cut travels: tilt of the arc in radians, and which way round */
const ARC={kc1:1.25,kc2:-.35,kc3:.45,kc4:-1.05,sslash:.55,scut:-.30,sca:.35,scb:-.55,scc:1.20,dvh:1.30,dvs:.18,dvb:-.18,hcut:1.30,rcut1:.75,rcut2:-.60,rcut3:1.10};H.ARC=ARC;
/** a blade is swung: x,y,z of the shoulder, which way he faces, how far he reaches */
H.swingArc=(clip,x,y,z,yaw,reach)=>{const a=ARC[clip];if(a===undefined)return;const c=H.camP;if(c&&(x-c.x)**2+(y-c.y)**2+(z-c.z)**2>4200)return;if(!me)build();const i=at++%N;A.array.set([x,y,z,yaw],i*4);B.array.set([clk.value,(a<0?-1:1)*(1+Math.abs(a)),reach,0],i*4);A.needsUpdate=B.needsUpdate=true;hot=clk.value+.4;};
/* drawn once behind the loading screen, or the first sword stroke of a battle stops the picture while the card builds it */
H.combatWarm=()=>{if(!me)build();me.visible=true;return me;};
H.combatTick=(clock,cam)=>{clk.value=clock;H.camP=cam;if(!me)return;const on=clock<hot;me.visible=on;if(on&&me.parent!==H.G&&H.G)H.G.add(me);me.material.uniforms.nt.value=H.night?1:0;};
/* two lines meet: for a moment after a squad that was running first crosses blades, its front men drive the others back, and some go over */
H.shock=(v,men,show,fx,fz,sp)=>{const n=Math.min(show,8);let hit=0,cx=0,cz=0;for(let i=0;i<show&&hit<n;i++){const m=men[i],e=m.foe;if(!e||m.kd>0||e.kd>0||isNaN(e.x)||(e.x-m.x)**2+(e.z-m.z)**2>7)continue;hit++;cx+=e.x;cz+=e.z;const f=Math.min(3.4,1.1+sp*.42)*(.7+R()*.6);e.vx=(e.vx||0)+fx*f;e.vz=(e.vz||0)+fz*f;e.hit=1;e.hs=performance.now();if(R()<.20&&e.an&&e.an.set&&e.an.set.kdb&&e.fm!=='horse')H.floor(e,fx,fz,f);}if(hit&&H.onClash)H.onClash(cx/hit,cz/hit,hit,sp,fx,fz);return hit;};
/** knocked off his feet by a blow; he is up again in a moment unless he was killed */
H.floor=(e,dx,dz,f)=>{e.vx=dx*(1.4+f*.5);e.vz=dz*(1.4+f*.5);e.kv=1.5+R()*1.3;e.ky=.02;e.kl=0;H.over(e,dx,dz,2.1+R()*.7);};
})();
