/* High Ground, men behind shields. When arrows are in the air the men they are meant for turn to face them and get their shields up, catch them on the board and lower them again once it is over.
   Roman swordsmen in the turtle lock shields: the front rank plants them before it, the files at the ends turn theirs outward, everybody else holds his flat overhead.
   Looks only: who is hurt is decided by the rules in index.html. The poses are made in hg-moves.js. */
(()=>{'use strict';const H=window.HGV;if(!H||!H.on)return;const R=Math.random,PI=Math.PI,HY=Math.hypot;
/** arrows are on their way to this company. x,z: where from. t0, t1: when they leave and when the last one lands, on the drawing clock */
H.incoming=(v,x,z,t0,t1)=>{if(!v||!v.form)return;const a=v.aw||(v.aw={x,z,t0,t1:-1,n:0,l:-99});if(t0>a.t1+1.2)a.t0=t0;/* one volley after another: they keep them up in between instead of bobbing up and down */a.n=t0-a.l<6?a.n+1:1;if(t0-a.l>.05||t1>a.t1){a.x=x;a.z=z;}a.l=t0;a.t1=Math.max(a.t1,t1);a.keep=a.n>1?2.3:.55;};
/** has this man seen them coming? Some are quicker than others, going up and coming down */
H.wary=(v,m,t)=>{const a=v.aw;if(!a)return false;const d=Math.max(.2,a.t1-a.t0);return t>a.t0+Math.min(.42,d*.45)*m.lag&&t<a.t1+a.keep*(.55+m.lag*.75);};
/** each man's place in the turtle: 1 the front, 2 left end, 3 right end, 4 under the roof */
H.places=(v,show)=>{const S=v.tgtS||v.slots,P=v.tp||(v.tp=[]);let f=-1e9,w=0;for(let i=0;i<show;i++){f=Math.max(f,S[i][1]);w=Math.max(w,Math.abs(S[i][0]));}for(let i=0;i<show;i++)P[i]=S[i][1]>f-.3?1:Math.abs(S[i][0])>w-.2&&w>.9?(S[i][0]<0?2:3):4;return P;};
const HITS={shup:'shhit',shhit:'shhit',tfront:'tfhit',tfhit:'tfhit',tside:'shhit',troof:'trhit',trhit:'trhit'},WALK={shwalk:1,twalkf:1,twalkr:1};
/** what he does with it. pl: his place in the turtle, or 0 in the open. go: how fast his feet are going. Gives how fast the move plays */
H.ward=(m,an,pl,go,run,walk,hop)=>{const C=an.set;if(hop&&C.hsup&&!pl){m.re=0;m.hit=Math.min(m.hit,.5);m.shU=1;const c=an.c;if(go>(c==='hsrun'?2.5:3.0)){an.play('hsrun',.18,m.lag);return go/run*C.hsrun[1]/C.hsrun[2];}if(go>(c==='hswalk'?.20:.42)){an.play('hswalk',.24,m.lag*1.2);return Math.max(.35,go/walk*C.hswalk[1]/C.hswalk[2]);}if(m.jl){m.jl=0;an.play('hshit',.05,0,true);if(an.c==='hshit')an.t=0;return 1;}if(c==='hshit'&&!an.done())return 1;an.play('hsup',c==='hshit'?.12:.20,m.lag*3);return 1;}m.re=0;m.hit=Math.min(m.hit,.5);if(go>(an.c==='shrun'?2.5:3.0)){m.shU=1;an.play('shrun',.18,m.lag);return go/run*C.shrun[1]/C.shrun[2];}
 if(go>(WALK[an.c]?.20:.42)){const c=pl===0?'shwalk':pl===1?'twalkf':'twalkr';m.shU=pl>1?2:1;an.play(c,WALK[an.c]?.35:.22,m.lag*1.2);return Math.max(.35,go/walk*C[c][1]/C[c][2]);}
 const c=pl===0?'shup':pl===1?'tfront':pl===4?'troof':'tside',h=HITS[c];m.shU=pl===4?2:1;if(m.jl){m.jl=0;an.play(h,.05,0,true);if(an.c===h)an.t=0;return 1;}if(an.c===h&&!an.done())return 1;an.play(c,an.c===h?.12:.20,m.lag*3);return 1;};
H.WARDS=new Set(['shup','shhit','shrun','shwalk','twalkf','twalkr','tfront','troof','tside','tfhit','trhit','hsup','hshit','hsrun','hswalk']);
})();
