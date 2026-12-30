"""cloaks, coats of mail, surcoats: cloth that hangs"""
from lib import *
def cloak(m,col,team=0,y1=.60,top=1.500,w0=.150,w1=.275,trim=None,off=.040,lay='cloth',side=0.,folds=7,seed=3,fr=.62,min_q=9):
    """pinned at the shoulders, falling down the back in real folds"""
    nu,nv=m.n(34,9),m.n(20,5); u=np.linspace(-1,1,nu); v=np.linspace(0,1,nv); U,V=np.meshgrid(u,v); y=top+(y1-top)*V; a=PI+U*np.interp(V,[0,.25,1],[1.40,1.25,.98]); r=np.interp(V,[0,.06,.22,.5,1],[0,.006,.012,.045,.120]); yy=np.clip(y,.90,1.42); base=torso(a,yy,off)
    P=base.copy(); P[...,1]=y-.055*(np.abs(U)**2.2)*(1-V)*0; d=np.stack([np.sin(a),a*0,np.cos(a)],-1); P+=d*r[...,None]; f=np.sin(U*folds*PI*.5+seed+.8*np.sin(V*2+U*3)); f=np.sign(f)*np.abs(f)**.8; P+=d*(f*(.006+.030*V)*ss(.0,.35,V))[...,None]; P[...,0]*=np.interp(V,[0,.3,1],[1.,1.02,1.10]); P[...,0]+=side*V
    # over the shoulders the edge lies on top of him
    t=(1-ss(0,.10,V)); k=np.abs(U); q=arm(1,np.where(k>0,-.25,0)*1.,.115+0*k,off*.8); P[...,1]+=t*(.018*np.cos(U*PI/2)*0+.012*(1-k)); 
    A,F=grid(P); F=F if ((fnorm(A,F)[0])[:,2]).sum()<0 else F[:,::-1]
    def W(Q):
        t=ss(1.25,.92,Q[:,1]); lo=ss(.92,.60,Q[:,1])*.35; s_=ss(-.10,.10,Q[:,0]); W=np.zeros((len(Q),NB)); W[:,3]=1-t; W[:,2]=t*(1-ss(1.15,.95,Q[:,1])); W[:,0]=t-W[:,2]-0; W[:,0]*=1-lo; W[:,BI['thigh_l']]=(t-W[:,2])*lo*s_; W[:,BI['thigh_r']]=(t-W[:,2])*lo*(1-s_); return W
    uv=np.stack([U*.32,y],-1).reshape(-1,2); m.add(plate(A,F,.004,0,full=True) if m.q<2 else (A,F),lay,col,W,team,ang=80,uv=np.concatenate([uv]*2+[uv])[:0] if 0 else None,grime=.25,min_q=min_q)
    if trim is not None and m.q<2:
        for vv in(1.,): L=P[-2]*.35+P[-1]*.65; N=d[-1]; m.add(strap(L,N,.028,.0052),'cloth',trim,W,0,ang=80); m.add(strap(L,-N,.028,.0052),'cloth',trim,W,0,ang=80)
    return P
_sk=None
def SK(a,y):
    """how far out the tunic under it hangs"""
    global _sk
    if _sk is None:
        P,F,W,A=tunic('long',0); t=tree(P,F[np.abs(P[F][:,:,0]).max(1)<.34]); _sk=Tab(np.arange(64)/64*TAU,np.arange(.61,1.06,.0125),lambda a,y:cast(t,(0,y,-.035),(np.sin(a),0,np.cos(a)),.6),harm=9,sv=1.5)
    return _sk(a,y)
def skirt(m,y0,y1,off0,off1,col,team=0,lay='cloth',split_=0,folds=9,amp=.012,n=48,rows=9,wfn=None,ang=80,ez=1.,seed=1,uv=1.,grime=.18,thick=.003,slit=.0):
    """a skirt from the belt down; split_: opened that many times (1 front, 2 front and back)"""
    parts=[(0,TAU)] if not split_ else [(slit/2,TAU-slit/2)] if split_==1 else [(slit/2,PI-slit/2),(PI+slit/2,TAU-slit/2)]
    for a0,a1 in parts:
        k=m.n(n*(a1-a0)/TAU,6); a=np.linspace(a0,a1,k,endpoint=split_>0); v=np.linspace(0,1,m.n(rows,3)); A,V=np.meshgrid(a,v); y=y0+(y1-y0)*V; r=TORSO(A,np.full_like(A,max(.93,min(y0,1.05)))); r=r+off0; r=np.maximum(r+(off1-off0)*V**.85,(SK(A,np.maximum(y,.62))+.018+.012*V)*ss(.0,.22,V)); f=np.sin(A*folds+seed+.7*np.sin(A*3+V*2))+.35*np.sin(A*folds*2.3+seed*3); r=r+amp*f*ss(0,.8,V); P=np.stack([np.sin(A)*r,y,zc(.95)+np.cos(A)*r*ez],-1); Q,F=grid(P,cu=not split_); F=outward(Q,F,(0,(y0+y1)/2,-.035)); u=np.stack([A*.16*uv,y*uv],-1).reshape(-1,2)
        W=wfn or w_skirt; 
        if m.q<2 and thick: B,G=plate(Q,F,thick,0,full=True); m.add((B,G),lay,col,W,team,ang=ang,grime=grime)
        else: m.add((Q,F),lay,col,W,team,ang=ang,uv=u,grime=grime)
