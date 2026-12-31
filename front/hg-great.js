/* High Ground, the great battles: how they sound. They stand on the campaign maps as gold markers (SIDE in index.html), the battles themselves are in index.html too (GREAT), the armies in visuals/hg-host.js. */
(()=>{'use strict';window.HG_GREAT=K=>{const H=K.HGV||window.HGV;if(!K.LEVELS)return null;
/* the noise of an army carries: shouting and drums, or guns, from wherever the lines are locked together */
let t=4;const HO=H&&H.host;if(HO&&HO.heat){const e0=H.unitsEnd;H.unitsEnd=(dt,A)=>{const r=e0(dt,A);if(dt>0&&(t-=dt)<=0){t=2.2+Math.random()*3.8;const W=HO.state();if(W&&W.live&&K.cue){const L=W.lanes.filter(l=>l.heat>.4),l=L[Math.random()*L.length|0];if(l){const e=W.era;try{K.cue(e==='ww'?Math.random()<.7?'boom':'cry':e==='nap'?Math.random()<.6?'boom':'cry':Math.random()<.75?'cry':'charge',l.x*.55,l.z*.55);}catch(_){}}}}return r;};}
return{};};})();
