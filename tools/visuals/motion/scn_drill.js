// two lines trade volleys as they do in a real battle (no destination given); the camera looks along the front rank. TS=times, TY=types
const b=globalThis.__T.battle,ty=(process.env.TY||'rifle,rifle').split(',');for(const u of b.units.slice()){u.alive=false;u.hp=0;}const mk=[];for(const x of [-3.4,3.4])mk.push(b.add('P',ty[0],x,6.5),b.add('E',ty[1]||ty[0],x,-6.5));for(const u of mk){u.order='advance';u.hp=u.max=u.max*6;}if(b.phase==='deploy')b.start();b.finish=()=>{};
let t=0;const gh=globalThis.__T.curH,cam=(p,l)=>{const c=globalThis.HGV.x.camera;c.position.set(...p);c.lookAt(...l);c.updateMatrixWorld();};cam([6,gh(6,0)+3,0],[0,gh(0,0)+1,0]);
step(3,33.3);t+=.1;const V=globalThis.__T.vis.get(mk[0].id);
for(const q of (process.env.TS||'6,6.5,7,7.5,8,8.5,9,9.5').split(',').map(Number)){while(t<q){step(1,33.3);t+=.0333;}const m=V.men[0],n=V.men[1]||m;REC.only=V.men.slice(0,+(process.env.NM||4));const cx=m.x,cz=m.z;snap([cx-4.6,gh(cx,cz)+1.9,cz-4.2],[cx+.6,gh(cx,cz)+1.2,cz],34,t.toFixed(2)+' '+V.men.slice(0,3).map(o=>o.an.c).join(' '));}
sheet(process.argv[3],process.env.COL||4);
