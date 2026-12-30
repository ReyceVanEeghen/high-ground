/* High Ground, what a legionary carries besides his sword: the pilum. A shaft of ash as long as he can reach, a block of wood where the iron is riveted in, a thin shank as long as his arm and a small square point.
   It hangs on bone 24, which is folded away in every move that does not use it. Lengths in metres, z towards the point, the hand at 0. Original work. */
(()=>{'use strict';const H=window.HGV,T=window.THREE;if(!H||!H.on)return;
const SIDE=[{p:[0,0,0],w:{24:1}}],ASH=0x9c7a4e,IRON=0x5d6267,LEA=0x5a3420;
const pilum=(b,lv)=>{const n=lv>1?3:lv?4:8,X={w:[1,0,0],n};b.tube('planks',ASH,[[0,0,-.82,.0135,.0135],[0,0,-.20,.0155,.0155],[0,0,.40,.0150,.0150]],{...X,straight:1});
 b.tube('planks',0x86663e,[[0,0,.385,.0155,.0155],[0,0,.42,.0230,.0230],[0,0,.50,.0245,.0245],[0,0,.555,.0130,.0130]],{...X,sub:1});b.tube('paint',IRON,[[0,0,.54,.0085,.0085],[0,0,1.14,.0058,.0058]],{...X,straight:1});
 b.tube('paint',0x8a9096,[[0,0,1.13,.0060,.0060],[0,0,1.150,.0125,.0125],[0,0,1.225,.0010,.0010]],{w:[1,0,0],n:lv>1?3:4,straight:1});b.tube('paint',IRON,[[0,0,-.93,.0012,.0012],[0,0,-.84,.0150,.0150],[0,0,-.79,.0155,.0155]],{...X,straight:1});
 if(lv<1)b.tube('leather',LEA,[[0,0,-.09,.0175,.0175],[0,0,.09,.0175,.0175]],{...X,straight:1});};
H.legion={pilum,has:k=>k==='e_leg_P',arm:(k,L)=>L.map((g,i)=>{const F=H.fit(g,i?i:0);F.hang(b=>pilum(b,i),SIDE);const o=F.sew();o.boundingSphere=g.boundingSphere;for(const q of['nb','plain','bare'])if(g[q]!==undefined&&o[q]===undefined)o[q]=g[q];return o;})};
})();
