# the coatee of the Napoleonic infantry: cut away in front, tails behind, facings, crossed belts
from tailor import *
def coatee(P,F,W_):
    """the same cloth, cut to the waist in front and at the sides"""
    keep=[f for f in F if not(P[f][:,1].mean()<.982 and abs(P[f][:,0].mean())<.3)]; ids=np.unique([i for f in keep for i in f]); mp=np.full(len(P),-1); mp[ids]=np.arange(len(ids)); P=P[ids].copy(); F=[[int(mp[i]) for i in f] for f in keep]; W_=W_[ids]; P,_=edge(P,F,it=16)
    # no belt: the waist is drawn in smoothly
    return P,F,W_
def sew_nap(P,F,W_):
    T=Tailor(P,F,W_); an=lambda n,a0=0,a1=2*np.pi:np.linspace(a0,a1,n); Z=np.array([0,0,1.])
    # the lapels, buttoned back: one broad panel, wider at the top
    R,C=15,13; top=np.zeros((R,C,3)); H=np.zeros((R,C)); O=np.zeros((R,C,3))
    for i,y in enumerate(np.linspace(1.462,1.030,R)):
        hw=np.interp(y,[1.03,1.20,1.36,1.462],[.040,.062,.084,.070])
        for j,u in enumerate(np.linspace(-1,1,C)): o=np.array([u*hw,y,0]); q=T.cast(o,[u*.25,0,1],.25); O[i,j]=o; H[i,j]=q[2] if q is not None else np.nan
    H=np.where(np.isnan(H),np.nanmedian(H),H); K=H.copy()
    for _ in range(8): K[1:-1,1:-1]=np.maximum(H[1:-1,1:-1],(K[:-2,1:-1]+K[2:,1:-1]+K[1:-1,:-2]+K[1:-1,2:])/4)
    for i in range(R):
        for j in range(C): top[i,j]=[O[i,j][0],O[i,j][1],K[i,j]+.0052+(.0016 if 0<j<C-1 and 0<i<R-1 else 0)-(.0022 if j==C//2 else 0)]
    T.slab('face',top,np.tile(Z,(R,C,1)),.003,drop=.010)
    for i in range(1,R-1,2):
        for j in(1,C-2): T.button('metal',top[i,j]+[0,0,.001],Z,.0088)
    for s in(1,-1):
        # epaulette: a board, a pad, and a fringe that hangs round the shoulder
        x=np.linspace(.098,.196,12); T.ribbon('trim',[[s*q,1.44,-.054] for q in x],[[s*.12,1,0]]*12,.052,.0050,wide=np.interp(x,[.098,.11,.196],[.022,.042,.062]),taut=4,off=.003)
        n=25; a=an(n,-1.75,1.75); T.ribbon('trim',np.c_[np.full(n,s*.206),1.452+np.cos(a)*.03,-.064+np.sin(a)*.03],np.c_[np.full(n,s*.22),np.cos(a),np.sin(a)],.026,.0095,taut=5,off=.004)
        n=49; a=an(n,-1.65,1.65); top=T.ribbon('fringe',np.c_[np.full(n,s*.236),1.452+np.cos(a)*.03,-.064+np.sin(a)*.03],np.c_[np.full(n,s*.12),np.cos(a),np.sin(a)],.056,.0060,taut=6,off=.0035,cols=5)
        # cuffs with three buttons
        n=26; a=an(n+1)[:-1]; T.ribbon('face',np.c_[np.full(n,s*.622),np.full(n,1.452),np.full(n,-.063)],np.c_[np.zeros(n),np.cos(a),np.sin(a)],.072,.0036,ring=True,taut=5)
        for k in range(3):
            p=T.cast([s*(.600+k*.022),1.452,-.063],[0,-.15,-1],.1); T.button('metal',p+np.array([0,-.15,-1])*.0062,[0,-.15,-1],.0062)
        # crossed belts, front and back
        L=[];D=[]
        for t in np.linspace(0,1,20): L.append([s*(-.150+.255*t),1.000+.455*t,-.01]); D.append([s*(-.75+.85*t),.10*t,1.])
        for q in np.linspace(.30,2.85,13): L.append([s*(.105-.006*q),1.425-.012*max(0,q-1.6),-.045]); D.append([s*.10,np.sin(q),np.cos(q)])
        for t in np.linspace(.04,1,20): L.append([s*(.090-.240*t),1.41-.41*t,-.06]); D.append([s*(.10-.85*t),.12*(1-t),-1.])
        T.ribbon('belt',L,D,.056,.0034,off=.0065 if s>0 else .0105,taut=6)
        # tails, with the corners turned back
        Rr,Cc=14,11; top=np.zeros((Rr,Cc,3)); nm=np.zeros_like(top); wt=np.zeros((Rr*Cc,23))
        for i,v in enumerate(np.linspace(0,1,Rr)):
            y=.990-.40*v
            for j,u in enumerate(np.linspace(0,1,Cc)):
                q=np.pi-s*(.03+(1.02-.40*v)*u); h=T.cast([0,1.0,-.045],[np.sin(q),0,np.cos(q)],.3); r=(np.hypot(h[0],h[2]+.045) if h is not None else .15)+.004+.055*v**.8+.010*np.sin(u*6.5+v*1.5)*v+.006*np.sin(u*13+1)*v; top[i,j]=[np.sin(q)*r,y,-.045+np.cos(q)*r]; nm[i,j]=[np.sin(q),0,np.cos(q)]; k=min(1,v*1.6)*min(1,abs(np.sin(q))*2.2)*.62; wt[i*Cc+j,0]=1-k; wt[i*Cc+j,BI['thigh_l' if s>0 else 'thigh_r']]=k
        T.slab('tail',top,nm,.004,W_=wt)
        for edge_ in(0,1):
            Rq=[]; Nq=[]; Wq=[]
            for i in range(1,Rr):
                v=i/(Rr-1); w=.7+v*3.6; row=[]; 
                for c in range(5):
                    jj=c/4*w; jj=jj if edge_==0 else Cc-1-jj; a0=int(np.floor(min(jj,Cc-2))); f=jj-a0; row.append(top[i,a0]*(1-f)+top[i,a0+1]*f+nm[i,a0]*.0038); Wq.append(wt[i*Cc+a0]); Nq.append(nm[i,a0])
                Rq.append(row)
            Rq=np.array(Rq); T.slab('face',Rq,np.array(Nq).reshape(Rq.shape),.0025,W_=np.array(Wq))
    p=T.cast([0,1.222,0],Z,.3); 
    n=20; a=an(n+1)[:-1]; ov=lambda k,h:np.c_[np.sin(a)*.021*k,1.222+np.cos(a)*.028*k,np.full(n,p[2]+h)]; Q=np.concatenate([ov(1,.012),ov(1,.0175),ov(.84,.0185),ov(.80,.0170),[[0,1.222,p[2]+.0180]]]); Fq=[[k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j] for k in range(3) for j in range(n)]+[[3*n+j,3*n+(j+1)%n,4*n] for j in range(n)]; N=nn(Q,Fq); Fq=[f[::-1] for f in Fq] if N[4*n][2]<0 else Fq; T.add('metal',Q,Fq,W_=np.tile(T.w(p[None]),(len(Q),1)))
    # standing collar, open in front, piped along the top
    n=41; a=an(n,.15,2*np.pi-.15); f=np.cos(a); prof=[(.000,1.478,.0),(.0005,1.500,.0),(-.0005,1.522,.0),(-.0015,1.543,.0)]; top=np.zeros((4,n,3)); nm=np.zeros_like(top)
    for i,(dr,y,_) in enumerate(prof):
        for j,q in enumerate(a): r=.0835+dr+.0045*np.cos(q)*(i/3); top[i,j]=[np.sin(q)*r,y-.016*(1+f[j])/2*(1 if i else 1.4),-.048+np.cos(q)*r]; nm[i,j]=[np.sin(q),.12,np.cos(q)]
    base=T.w(top.reshape(-1,3)); k=np.repeat([.45,.6,.7,.75],n)[:,None]; Wc=base*(1-k); Wc[:,BI['neck_01']]+=k[:,0]; T.slab('face',top,nm,.0042,W_=Wc); tp=top[2:].copy(); tp[0]=top[3]+[0,-.0065,0]; tp[1]=top[3]+[0,.0012,0]; T.slab('trim',tp+nm[2:]*.0016,nm[2:],.0062,W_=Wc[2*n:])
    return {k:(np.concatenate(o[0]),o[1],np.concatenate(o[2])) for k,o in T.out.items()}
