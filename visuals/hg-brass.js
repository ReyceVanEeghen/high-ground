/* High Ground, spent brass: a case leaves the breech when the bolt is worked, turns in the light, bounces twice and lies in the grass for a while. Looks only. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on||H.coarse)return;const R=Math.random,N=220,o=new T.Object3D(),L=[];let M=null,nx=0,last=0;
const mesh=()=>{const b=H.builder();b.cyl('plate',0xffd070,.0068,.0068,.050,8,0,0,0,Math.PI/2,0,0);b.cyl('plate',0xffd070,.0068,.0046,.010,8,0,0,.030,Math.PI/2,0,0);b.cyl('plate',0xe8b050,.0076,.0076,.004,8,0,0,-.026,Math.PI/2,0,0);b.cyl('plate',0x3a2a18,.0036,.0036,.001,8,0,0,.0355,Math.PI/2,0,0);
 M=new T.InstancedMesh(b.geo(),H.kitMat(),N);M.count=0;M.frustumCulled=false;M.castShadow=false;M.receiveShadow=true;M.userData.keep=1;H.x.scene.add(M);};
/** x,y,z: the breech. yaw: the way he faces. late: how long until the bolt comes back. big: 1 for a rifle case */
H.brass=(x,y,z,yaw,late,big)=>{const c=H.x.camera.position;if((c.x-x)**2+(c.y-y)**2+(c.z-z)**2>26*26)return;const a=yaw-1.35-R()*.55,v=1.5+R()*1.1;/* to his right, a little back */
 L[nx]={x,y,z,vx:Math.sin(a)*v,vy:1.5+R()*.9,vz:Math.cos(a)*v,t:-(late||0),r:R()*6.3,p:R()*6.3,wr:(R()-.5)*30,wp:18+R()*22,n:0,s:big?1.25:.95,g:null};nx=(nx+1)%N;};
/** one that has just left his own gun: where it is, how fast it goes, how big */H.brassIn=(p,v,s)=>{L[nx]={x:p.x,y:p.y,z:p.z,vx:v.x*.42,vy:v.y,vz:v.z*.42,t:0,r:R()*6.3,p:R()*6.3,wr:(R()-.5)*26,wp:16+R()*20,n:0,s:s*.72,g:null};nx=(nx+1)%N;};
const e0=H.unitsEnd;H.unitsEnd=(dt,A)=>{const r=e0(dt,A);if(!L.length&&!M)return r;if(!M||!M.parent)mesh();let n=0;const f=Math.min(.05,dt||0);
 for(const q of L){if(!q||q.dead)continue;q.t+=f;if(q.t<0)continue;if(q.t>24){q.dead=1;continue;}
  if(q.n<3){q.vy-=9.8*f;q.x+=q.vx*f;q.y+=q.vy*f;q.z+=q.vz*f;q.r+=q.wr*f;q.p+=q.wp*f;let g=A.gy(q.x,q.z)+.008;/* the side of a trench is a wall, not a step up: it throws the case back */if(g>q.y+.22){q.x-=q.vx*f*1.6;q.z-=q.vz*f*1.6;q.vx*=-.35;q.vz*=-.35;g=A.gy(q.x,q.z)+.008;}if(q.y<g){q.y=g;q.n++;if(q.vy<-1.1&&q.n<3){q.vy*=-(.30+R()*.12);q.vx*=.5;q.vz*=.5;q.wp*=.5;}else{q.n=3;q.vy=0;}if(q.n===3)q.p=0;}}
  o.position.set(q.x,q.y,q.z);o.rotation.set(q.p,q.r,0,'YXZ');o.scale.setScalar(q.s*(q.t>23?24-q.t:1)*(H.brassK||1));o.updateMatrix();M.setMatrixAt(n++,o.matrix);}
 M.count=n;if(n||last)M.instanceMatrix.needsUpdate=true;last=n;return r;};
H.brassClear=()=>{L.length=0;nx=0;};
})();
