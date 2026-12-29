# what is sewn on and buckled over the coat, each piece with a thickness of its own, laid on the cloth where the cloth really is
from finish import *
class Tailor:
    def __init__(s,P,F,W_):
        s.P,s.F,s.W=P,F,W_; s.T=BVHTree.FromPolygons([Vector(p) for p in P],F); s.t=cKDTree(P); s.N=nn(P,F); s.out={}
    def cast(s,o,d,far=.4):   # from outside, inwards along -d: the outermost skin of cloth
        d=np.asarray(d,float); d/=np.linalg.norm(d); h=s.T.ray_cast(Vector(np.asarray(o)+d*far),Vector(-d),far*1.6); return None if h[0] is None else np.array(h[0])
    def w(s,Q): d,i=s.t.query(Q,k=6); q=1/(d+.006)**2; q/=q.sum(1,keepdims=True); return (s.W[i]*q[:,:,None]).sum(1)
    def add(s,g,P,F,W_=None,ref=None):
        P=np.asarray(P); W_=s.w(P if ref is None else ref) if W_ is None else W_; o=s.out.setdefault(g,[[],[],[],0]); o[0].append(P); o[1]+=[[i+o[3] for i in f] for f in F]; o[2].append(W_); o[3]+=len(P)
    def slab(s,g,top,normal,thick,closed=(False,False),W_=None,drop=None):
        """top: rows x cols x 3 of an outer face. Gives it sides and an underside so it is a thing, not a sheet"""
        R,C=top.shape[:2]; n=normal; under=top-n*(thick if drop is None else drop); rim=top-n*thick*.30
        # rounded edge: pull the outer rim in a touch
        P=np.concatenate([top.reshape(-1,3),under.reshape(-1,3)]); F=[]; id=lambda k,r,c:k*R*C+(r%R)*C+(c%C)
        rr=R if closed[0] else R-1; cc=C if closed[1] else C-1
        for r in range(rr):
            for c in range(cc): F.append([id(0,r,c),id(0,r,c+1),id(0,r+1,c+1),id(0,r+1,c)]); F.append([id(1,r,c),id(1,r+1,c),id(1,r+1,c+1),id(1,r,c+1)])
        if not closed[1]:
            for r in range(rr): F.append([id(0,r,0),id(0,r+1,0),id(1,r+1,0),id(1,r,0)]); F.append([id(0,r+1,C-1),id(0,r,C-1),id(1,r,C-1),id(1,r+1,C-1)])
        if not closed[0]:
            for c in range(cc): F.append([id(0,0,c+1),id(0,0,c),id(1,0,c),id(1,0,c+1)]); F.append([id(0,R-1,c),id(0,R-1,c+1),id(1,R-1,c+1),id(1,R-1,c)])
        # orientation: outwards along n
        a=(np.cross(top[:-1,1:]-top[:-1,:-1],top[1:,:-1]-top[:-1,:-1])*n[:-1,:-1]).sum()
        if a>0: pass
        else: F=[f[::-1] for f in F]
        s.add(g,P,F,None if W_ is None else np.concatenate([W_,W_]),ref=np.concatenate([under.reshape(-1,3)]*2) if W_ is None else None)
    def ribbon(s,g,path,dirs,width,thick,off=.002,ring=False,taut=5,cols=5,wide=None,edge=.35):
        """a strap drawn along path (points near the cloth) with the outward directions dirs. It bridges the hollows between folds, as a tight strap does"""
        path=np.asarray(path,float); dirs=np.asarray(dirs,float); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True); m=len(path); tp=path+dirs*.05; t=(np.roll(tp,-1,0)-np.roll(tp,1,0)) if ring else np.gradient(tp,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); sd=np.cross(t,dirs); sd/=np.linalg.norm(sd,axis=1,keepdims=True)
        u=np.linspace(-1,1,cols); W2=(np.full(m,width) if wide is None else np.asarray(wide))/2; H=np.full((m,cols),np.nan)
        for i in range(m):
            for j in range(cols):
                o=path[i]+sd[i]*u[j]*W2[i]; q=s.cast(o,dirs[i],.20)
                if q is not None: H[i,j]=(q-o)@dirs[i]
        med=np.nanmedian(H); H=np.where(np.isnan(H),med,H); H=np.clip(H,np.nanmedian(H,axis=1,keepdims=True)-.012,np.nanmedian(H,axis=1,keepdims=True)+.012); h=H.max(1); 
        idx=lambda i:i%m if ring else min(m-1,max(0,i))
        e=np.array([max(h[idx(i+k)]-.0006*k*k for k in range(-taut,taut+1)) for i in range(m)])
        for _ in range(3): e=np.array([(e[idx(i-1)]+2*e[i]+e[idx(i+1)])/4 for i in range(m)])
        top=np.zeros((m,cols,3)); nm=np.zeros((m,cols,3))
        for i in range(m):
            for j in range(cols): top[i,j]=path[i]+sd[i]*u[j]*W2[i]+dirs[i]*(e[i]*.75+H[i,j]*.25 if True else 0); lift=max(0,(H[i,j]+.0012)-(e[i]*.75+H[i,j]*.25)); top[i,j]+=dirs[i]*(lift+off+thick-(edge*thick if abs(u[j])==1 else 0)); nm[i,j]=dirs[i]
        s.slab(g,top,nm,thick,(ring,False),drop=thick+off+.003); return top
    def patch(s,g,c,w,h,thick,bulge=0,off=.0015,d=(0,0,1),up=(0,1,0),nx=9,ny=9,tip=0,rnd=.12,gather=0):
        """a pocket or a flap on the front or back. tip: how far the lower edge comes to a point"""
        c=np.asarray(c,float); d=np.asarray(d,float); d/=np.linalg.norm(d); up=np.asarray(up,float); rt=np.cross(up,d); rt/=np.linalg.norm(rt); up=np.cross(d,rt); U=np.linspace(-1,1,nx); V_=np.linspace(1,-1,ny); top=np.zeros((ny,nx,3)); H=np.zeros((ny,nx)); O=np.zeros((ny,nx,3))
        for i,v in enumerate(V_):
            for j,u in enumerate(U):
                uu=u*(1-rnd*max(0,abs(v)-.8)/.2*.35); vv=v
                o=c+rt*uu*w/2+up*(vv*h/2-(tip*(1-abs(u))*(1-(v+1)/2))); O[i,j]=o; q=s.cast(o,d,.12); H[i,j]=(q-o)@d if q is not None else np.nan
        H=np.where(np.isnan(H),np.nanmedian(H),H); K=H.copy()
        for _ in range(4): K[1:-1,1:-1]=np.maximum(H[1:-1,1:-1],(K[:-2,1:-1]+K[2:,1:-1]+K[1:-1,:-2]+K[1:-1,2:])/4)
        for i,v in enumerate(V_):
            for j,u in enumerate(U):
                b=(1-u**4)*(1-v**4); top[i,j]=O[i,j]+d*(K[i,j]+off+thick+bulge*b*(1+.35*np.sin(u*4.1+v*2.3))-(thick*.45 if abs(u)==1 or abs(v)==1 else 0))
        s.slab(g,top,np.tile(d,(ny,nx,1)),thick,drop=thick+off+.003+0*bulge); return top
    def button(s,g,p,d,r=.0085,t=.0035,n=12):
        d=np.asarray(d,float); d/=np.linalg.norm(d); a=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); th=np.arange(n)/n*2*np.pi; ring=lambda R,h:np.array([p+(a*np.cos(x)+b*np.sin(x))*R+d*h for x in th]); P=np.concatenate([ring(r*.92,-.002),ring(r,t*.45),ring(r*.86,t),ring(r*.55,t*.72),[p+d*t*.72]]); F=[]
        for k in range(3):
            for j in range(n): F.append([k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j])
        F+=[[3*n+j,3*n+(j+1)%n,4*n] for j in range(n)]; N=nn(P,F); 
        if N[4*n]@d<0: F=[f[::-1] for f in F]
        s.add(g,P,F,W_=np.tile(s.w(np.array([p])),(len(P),1)))
    def box(s,g,c,rt,up,d,w,h,t,b=.0015):
        c,rt,up,d=[np.asarray(x,float) for x in(c,rt,up,d)]; P=[];F=[]
        for k,(z,m) in enumerate(((-.003,1.),(t*.6,1.),(t,1-b*2/min(w,h)*1.6))):
            for x,y in((-1,-1),(1,-1),(1,1),(-1,1)): P.append(c+rt*x*w/2*m+up*y*h/2*m+d*z)
        for k in range(2): F+=[[k*4+j,k*4+(j+1)%4,k*4+4+(j+1)%4,k*4+4+j] for j in range(4)]
        F.append([8,9,10,11]); P=np.array(P); N=nn(P,F); 
        if N[8]@d<0: F=[f[::-1] for f in F]
        s.add(g,P,F,W_=np.tile(s.w(np.array([c])),(len(P),1)))
def sew(P,F,W_):
    T=Tailor(P,F,W_); cz=-.045; an=lambda n,a0=0,a1=2*np.pi:np.linspace(a0,a1,n)
    # buttoned front
    ys=np.linspace(1.462,1.010,32); T.ribbon('cloth',[[.004,y,0] for y in ys],[[.03,0,1]]*32,.040,.0030,taut=3); ys=np.linspace(1.0,.850,12); T.ribbon('cloth',[[.004,y,0] for y in ys],[[.03,0,1]]*12,.036,.0026,taut=5)
    for y in(1.425,1.345,1.265,1.185,1.105,.925): p=T.cast([.004,y,0],[0,0,1],.3); T.button('metal',p+np.array([0,0,.0062]),[0,0,1])
    # breast pockets with pointed flaps, and wide ones on the skirt
    for s in(1,-1):
        T.patch('cloth',[s*.082,1.262,0],.112,.132,.0026,bulge=.0055,d=(s*.18,0,1)); t=T.patch('flap',[s*.082,1.318,0],.118,.040,.0032,off=.0085,d=(s*.18,0,1),tip=.016,ny=6); T.button('metal',t[4,4]+np.array([0,-.004,.001]),(s*.18,0,1),.0075)
        T.patch('cloth',[s*.118,.885,0],.120,.105,.0026,bulge=.007,d=(s*.62,0,1),ny=8); T.patch('flap',[s*.118,.928,0],.126,.040,.0032,off=.0095,d=(s*.62,0,1),tip=.006,ny=5)
        # shoulder straps
        x=np.linspace(.100,.186,12); top=T.ribbon('flap',[[s*q,1.44,-.052] for q in x],[[s*.12,1,0]]*12,.042,.0034,wide=np.interp(x,[.100,.112,.186],[.018,.036,.046]),taut=3); T.button('metal',top[2,2],[0,1,.1],.0065)
        # the cuff, doubled, with its button
        n=26; a=an(n+1)[:-1]; T.ribbon('cloth',np.c_[np.full(n,s*.634),np.full(n,1.452),np.full(n,-.063)],np.c_[np.zeros(n),np.cos(a),np.sin(a)],.046,.0032,ring=True,taut=4); p=T.cast([s*.634,1.452,-.063],[0,-.3,-1],.1); T.button('metal',p+np.array([0,-.3,-1])*.0058,[0,-.3,-1],.0062)
    # the collar: a band round the neck, turned over, long points in front
    n=41; a=an(n,.17,2*np.pi-.17); f=np.cos(a); front=np.clip(f,0,1); c=np.array([0,0,-.048]); r0=[]
    for q in a:
        rr=[]; 
        for y in(1.470,1.480,1.490):
            h=T.cast([0,y,-.048],[np.sin(q),0,np.cos(q)],.2)
            if h is not None: rr.append(np.hypot(h[0],h[2]+.048))
        r0.append(np.median(rr) if rr else np.nan)
    r0=np.array(r0); r0=np.where(np.isnan(r0),np.nanmedian(r0),r0); r0=np.clip(r0,.074,.100); 
    for _ in range(6): r0[1:-1]=(r0[:-2]+2*r0[1:-1]+r0[2:])/4
    yf=1.512+.018*(1-(f+1)/2)-.006*front**2; pt=np.exp(-((np.minimum(a,2*np.pi-a)-.24)/.17)**2)
    prof=[(-.004,-.028,0),(-.010,-.006,0),(-.0095,.004,0),(-.004,.0085,0),(.004,.006,0),(.012,-.010,.25),(.0195,-.026,.65),(.0245,-.040,1.)]; top=np.zeros((len(prof),n,3)); nm=np.zeros_like(top)
    for j,q in enumerate(a):
        R=min(r0[j],.090); sg=1 if q<np.pi else -1; q2=q+.10*pt[j]*sg; ye=yf[j]-.042-.026*pt[j]; d=np.array([np.sin(q2),0,np.cos(q2)]); h=T.cast([0,ye,-.048],d,.2); E=(h+d*.0062) if h is not None else np.array([d[0]*(R+.024),ye,-.048+d[2]*(R+.024)])
        for i,(dr,dy,k) in enumerate(prof):
            if i<4: top[i,j]=[np.sin(q)*(R+dr),yf[j]+dy,-.048+np.cos(q)*(R+dr)]
            else:
                u=(i-3)/(len(prof)-4); A0=top[3,j]; top[i,j]=A0*(1-u)+E*u+np.array([np.sin(q),.35,np.cos(q)])*.0085*np.sin(np.pi*min(1,u*1.05))
    for i in range(len(prof)):
        t=np.gradient(top,axis=0)[i]; u=np.gradient(top,axis=1)[i]; m=np.cross(u,t); m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9; out=np.c_[np.sin(a),np.zeros(n),np.cos(a)]; sg=np.sign((m*out).sum(1)); 
        if i>=4: m*=np.where(sg==0,1,sg)[:,None]
        else: m*=-np.where(sg==0,1,sg)[:,None]
        nm[i]=m
    nm[3]=[0,1,0]; Wc=np.zeros((len(prof)*n,23)); base=T.w(top.reshape(-1,3)); Wc[:]=base; k=np.tile(np.array([.55,.60,.60,.55,.5,.35,.2,.1])[:,None],(1,n)).ravel(); Wc=Wc*(1-k[:,None]); Wc[:,BI['neck_01']]+=k; T.slab('collar',top,nm,.0032,W_=Wc)
    # webbing: belt, and braces that meet behind
    n=64; a=an(n+1)[:-1]; T.ribbon('web',np.c_[np.sin(a)*.12,np.full(n,1.004),cz+np.cos(a)*.075],np.c_[np.sin(a),np.zeros(n),np.cos(a)],.052,.0038,ring=True,taut=6,off=.003)
    p=T.cast([0,1.004,0],[0,0,1],.3); T.box('metal',p+np.array([0,0,.013]),[1,0,0],[0,1,0],[0,0,1],.066,.056,.006); T.box('metal',p+np.array([0,0,.0175]),[1,0,0],[0,1,0],[0,0,1],.040,.034,.005)
    for s in(1,-1):
        L=[];Dv=[]
        for t in np.linspace(0,1,16): L.append([s*(.088+.010*t),1.020+t*.40,-.02]); Dv.append([s*.10,.10*t,1])
        for q in np.linspace(.25,2.9,13): L.append([s*(.098-.004*q),1.425-.012*max(0,q-1.6),-.045]); Dv.append([s*.10,np.sin(q),np.cos(q)])
        for t in np.linspace(.04,1,17): L.append([s*(.085-.040*t),1.41-t*.39,-.05]); Dv.append([s*.10,.12*(1-t),-1])
        top=T.ribbon('web',L,Dv,.034,.0030,off=.0025,taut=5); i=11; T.box('metal',top[i,2]-np.array(Dv[i])*.001,[1,0,0],[0,1,0],np.array(Dv[i])/np.linalg.norm(Dv[i]),.044,.024,.0035)
    return {k:(np.concatenate(o[0]),o[1],np.concatenate(o[2])) for k,o in T.out.items()}
