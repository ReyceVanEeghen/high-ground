from med import *; from lib import _lx, _ax
N=dict(grp='n'); BLK=0x17181a; PIPE=0xe2dccb; GOLD=0xc9a24a
def coat(m,col=(.50,.50,.50),team=1.,face=0xa3261f,trim=0xe6dfcb,fringe=0xa3261f,epaul=True,lapel=True,turn=None):
    part(m,'coat','cloth',col,team,4200,**N); part(m,'tail','cloth',col,team,500,**N); part(m,'face','cloth',face,0,1600,cut=None if lapel else (lambda c:(np.abs(c[:,0])<.12)&(c[:,1]<1.44)&(c[:,1]>1.02)&(c[:,2]>0)),**N); part(m,'trim','cloth',trim,0,900,**N)
    if epaul: part(m,'fringe','cloth',fringe,0,900,**N)
    if m.q<2: part(m,'metal','paint',0xd0a040,0,900,cut=lambda c:(np.abs(c[:,0])<.045)&(c[:,1]>1.15)&(c[:,1]<1.32)&(c[:,2]>.05),**N)
def breeches(m,col=0xd8d2c2,gait=BLK,but=BRASS,high=True):
    part(m,'trou','cloth',col,0,1700,cut=lambda c:c[:,1]<(.525 if high else .20),fn=lambda P:tight2(P)); y1=.560 if high else .30
    a=np.linspace(0,TAU,m.n(18,7),endpoint=False); G=[]
    ys=np.concatenate([[.035,.060,.085,.12],np.linspace(.16,y1,m.n(9,3))]) if m.q<2 else np.linspace(.05,y1,4)
    for y in ys: k=ss(.12,.05,y); q=leg(1,a,y,.0095+.003*np.sin(y*70)*(m.q==0)+.006*k); q[:,2]+=np.maximum(0,np.cos(a))*.050*k; G.append(q)
    P,F=grid(np.array(G),cu=True); W=lambda Q:calf(np.c_[Q[:,0],Q[:,1],Q[:,2]]); m.add(plate(P,outward(P,F,(.098,.3,-.05)),.003,.010),'cloth',gait,W,0,ang=70,mirror=True,grime=.35)
    if m.q==0:
        for y in np.linspace(.075,y1-.03,13 if high else 6): c=leg(1,PI/2-.15,y,.0125+.006*float(ss(.12,.05,y))); m.add(dome(c,(1,0,.1),.0062,.0040,6,2),'paint',but,W,mirror=True)
        if high: L=leg(1,a,.500,.0135); m.add(strap(L,nz2((L-[.099,.5,-.04])*[1,0,1]),.014,.0026,closed=True),'leather',BLK,W,0,mirror=True)
    part(m,'boot','leather',BLK,0,1000,cut=lambda c:c[:,1]>.12); part(m,'sole','leather',0x120e0b,0,300)
def tight2(P):
    P=P.copy(); x=np.abs(P[:,0]); u=ss(.012,.070,x); lo=(P[:,1]<.868)&(P[:,1]>.60); P[lo,1]=.868-(.868-P[lo,1])*(.12+.88*u[lo])   # no cloth hangs between his legs
    s=np.sign(P[:,0]); x0,z0=_lx(P[:,1]); dx=P[:,0]*s-x0; dz=P[:,2]-z0; r=np.hypot(dx,dz); k=ss(.885,.80,P[:,1]); g=np.minimum(r,LEG(np.arctan2(dx,dz),P[:,1])+.011); f=1-k*(1-g/np.maximum(r,1e-6)); return np.c_[s*(x0+dx*f),P[:,1],z0+dz*f]
def crossbelts(m,col=PIPE,both=True,plate_=True,w=.050):
    loop_strap(m,(-.028,1.235,-.045),(.112,.27,0),w,.026,t=.0032,col=lin(col),lay='leather',wear=0)
    if both: loop_strap(m,(.028,1.235,-.045),(-.112,.27,0),w,.0305,t=.0032,col=lin(col),lay='leather',wear=0)
    if plate_ and m.q<2: c=np.array([0.,1.235,torso(0,1.235,.038)[2]]); a=np.arange(m.n(18,7))/m.n(18,7)*TAU; m.add((lambda P,F:(P,outward(P,F,c-[0,0,.02])))(*(lambda G:(np.vstack([G.reshape(-1,3),c+[0,0,.0065]]),np.vstack([grid(G,cu=True)[1],[[len(a)*2+j,len(a)*2+(j+1)%len(a),len(a)*3,len(a)*3] for j in range(len(a))]])))(np.array([np.stack([c[0]+np.sin(a)*.0225*k,c[1]+np.cos(a)*.0300*k,c[2]+0*a+h],1) for k,h in((1.,0),(.97,.0040),(.80,.0055))]))),'paint',BRASS,{'spine_02':.7,'spine_03':.3},0,ang=45)
def chin_scales(m,y=1.70,strap_=False):
    if m.q>1: return
    b=np.linspace(-1,1,m.n(27,9)); L=np.array([skull(1.36*x*(.25+.75*abs(x))**.5 if 0 else 1.40*np.sign(x)*abs(x)**.8,np.interp(abs(x),[0,.25,.55,1],[-1.22,-1.02,-.52,.26]),.006) for x in b]); L=gf(L,1.,axis=0,mode='nearest'); N_=nz2(L-HC); m.add(strap(L,N_,np.interp(np.abs(b),[0,1],[.010,.019]),.0024),'leather' if strap_ else 'paint',BLK if strap_ else 0xc79a42,HEADW,0,ang=50,wear=.2)
    if m.q==0 and not strap_:
        for i in range(1,len(b)-1): T_=nz(L[i+1]-L[i-1]); S=np.cross(N_[i],T_); r=np.interp(abs(b[i]),[0,1],[.005,.0095]); m.add(tube(np.array([L[i]+S*x*r+N_[i]*(.0034-.002*abs(x)**3)+T_*.003*(1-x*x) for x in np.linspace(-1,1,5)]),.0014,n=4),'paint',0xd8ac50,HEADW,ao=.5)
        for s in(1,-1): c=skull(s*1.40,.26,.012); m.add(dome(c,c-HC,.015,.006,12,3),'paint',0xc79a42,HEADW,ang=60)
def shako(m,plume_=0xb02a22,h=.158,flare=1.13,badge='plate',front=False,cords=0xe6dfcb,band=0x2a2a2c,trim=None):
    H=HEADW; n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); y0=1.738; E=lambda k,y,tilt=0.: np.stack([np.sin(a)*.0985*k,y+tilt*np.cos(a),-.007+np.cos(a)*.1195*k],1)
    rows=[(1.0,-.012),(1.0,.0),(1.012,.030),(1.03,.070),(1.03+(flare-1.03)*.55,.115),(flare,h-.012),(flare,h),(flare*.97,h+.003),(flare*.93,h-.004),(.40,h-.007)] if m.q<2 else [(1.0,-.010),(1.02,.06),(flare,h),(.4,h-.002)]
    G=np.array([E(k,y0+y,-.004) for k,y in rows]); P,F=grid(G,cu=True); P=np.vstack([P,[0,y0+h-.007,-.007]]); o=(len(rows)-1)*n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); F=outward(P,F,(0,y0+.05,0)); m.add(plate(P,F,.004,.02),'leather',0x1d1e20,H,0,ang=45,grime=.2,uv=None)
    nr=lambda L:nz2(np.c_[L[:,0]/.0985**2,L[:,1]*0,(L[:,2]+.007)/.1195**2])
    if m.q<2:
        for y,k,w,c in((.006,1.004,.022,band),(h-.012,flare*1.002,.024,trim or band)): L=E(k,y0+y,-.004); m.add(strap(L,nr(L),w,.0022,closed=True),'leather',c,H,0,ang=50,wear=.35)
        if m.q==0:   # a chevron of leather on each side
            for s in(1,-1):
                q=np.linspace(0,1,7); b=PI/2*s
                for d in(-1,1): L=np.array([[np.sin(b+d*.62*(1-t))*.0985*np.interp(t,[0,1],[flare*.99,1.01]),y0+np.interp(t,[0,1],[h-.03,.022]),-.007+np.cos(b+d*.62*(1-t))*.1195*np.interp(t,[0,1],[flare*.99,1.01])] for t in q]); m.add(strap(L,nr(L),.013,.0020),'leather',band,H,0,ang=50,wear=.3)
    # the peak
    nb=m.n(20,7); b=np.linspace(-1.12,1.12,nb); G=[]
    for t in np.linspace(0,1,m.n(5,2)): r=.056*t*np.cos(b*1.36)**.60; G.append(np.stack([np.sin(b)*(.0990+r*.72),1.732-.0035-.030*t**1.2*np.cos(b)**.5,-.007+np.cos(b)*(.1205+r)],1))
    P,F=grid(np.array(G)); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add(plate(P,F,.0032,0,full=True),'leather',0x101113,H,0,ang=50,wear=.5); 
    if m.q==0: m.add(tube(G[-1],.0022,n=5),'paint',BRASS,H,ang=70)
    if front:   # the tall false front of the red army
        G=[]; b=np.linspace(-1.0,1.0,m.n(16,6))
        for t in np.linspace(0,1,m.n(6,3)): y=y0+.004+t*(.178+.028*np.cos(b*1.5)); G.append(np.stack([np.sin(b)*.103*np.interp(t,[0,1],[1.01,1.06]),y,-.007+np.cos(b)*.1240*np.interp(t,[0,1],[1.01,1.05])],1))
        P,F=grid(np.array(G)); m.add(plate(P,outward(P,F,(0,1.8,-.05)),.003,0,full=True),'leather',0x1b1c1e,H,0,ang=50); m.add(tube(G[-1],.0030,n=5),'cloth',PIPE,H,ang=70,min_q=1)
    z=.1195*np.interp(.075,[0,.07,.115,h],[1.,1.03,1.06,flare])-.007+(.010 if front else .003); yb=y0+.078+(.020 if front else 0)
    if m.q<2:   # the plate
        if badge=='plate': o=smooth_line([(0,.043,0),(.026,.036,0),(.034,.012,0),(.030,-.018,0),(.012,-.036,0),(0,-.043,0),(-.012,-.036,0),(-.030,-.018,0),(-.034,.012,0),(-.026,.036,0)],2,True)[:,:2]
        elif badge=='horn': q=np.linspace(-2.2,2.2,12); o=np.vstack([np.c_[np.sin(q)*.027,-np.cos(q)*.027],np.c_[np.sin(q[::-1])*.018,.002-np.cos(q[::-1])*.018]])
        else: o=np.array([(0,.040),(.034,0),(0,-.040),(-.034,0)])
        P,F=flat(o,lambda x,y:np.stack([x,yb+y,z-(x*x)*4.2+(y)*.12],-1),step=.02 if m.q==0 else .05); F=outward(P,F,(0,yb,-.1)); m.add(plate(P,F,.003,0),'paint',0xc79a42,H,0,ang=45,wear=.3,ao=.6)
        if m.q==0 and badge!='horn': m.add(dome((0,yb+.004,z+.0015),(0,0,1),.0145,.0060,12,3),'paint',0xd8ac50,H,ang=60); [m.add(tube(np.array([[s*.004,yb+.008,z+.003],[s*.014,yb+.018,z+.003],[s*.024,yb+.014,z]]),[.0040,.0036,.0012],[.0025,.0020,.0010],6),'paint',0xd8ac50,H,ang=70) for s in(1,-1)]
        yc=y0+h-.020; zc_=.1195*flare-.007+(.012 if front else .0025)
        if not front:
            for r,c,d in((.0195,0x9c2420,0),(.0135,PIPE,.0014),(.0075,0x24407c,.0026)): m.add(dome((0,yc,zc_+d),(0,0,1),r,.0022,14,1),'cloth',c,H,ang=80)
    if plume_ is not None:
        x0,zp=(0,.1195*flare-.006) if not front else (.0985*flare+.004,-.007); k=m.n(8,3); t=np.linspace(0,1,k); L=np.c_[np.full(k,x0),y0+h-.016+t*(.135 if not front else .120),np.full(k,zp)+.004*t]; r=np.interp(t,[0,.12,.45,.8,1],[.0070,.0160,.0215,.0190,.0040]); P,F=tube(L,r*(1),n=m.n(12,5),up=(1,0,0)); 
        if m.q==0: P=P+rng.normal(0,.0014,P.shape)
        m.add((P,F),'thatch',plume_,H,0,ang=80,grime=.05)
    if cords is not None and m.q<2:   # plaited cords looped across the front, a tassel at the side
        kk=(1.0,.72) if m.q==0 else (1.,)
        for j,d in enumerate(kk):
            b=np.linspace(-1.45,1.45,m.n(23,8)); q=1-(b/1.45)**2; y=y0+h-.026-.060*d*q; r=np.interp(y-y0,[0,.07,.115,h],[1.,1.03,1.06,flare]); L=np.stack([np.sin(b)*(.0985*r+.0055),y,-.007+np.cos(b)*(.1195*r+.0055+(.008 if front else 0))],1); m.add(tube(L,.0036+(.0007*np.cos(np.arange(len(b))*PI) if m.q==0 else 0),n=6),'cloth',cords,H,0,ang=80)
        s=-1; c=np.array([s*(.0985*flare+.006),y0+h-.030,.010]); m.add(tube(np.array([c,c-[s*-.004,.050,0],c-[s*-.006,.085,0]]),.0032,n=5),'cloth',cords,H,0,ang=80); m.add(lathe([(.004,.010),(.0085,.004),(.0080,-.010),(.0115,-.038),(.0005,-.038)],c-[s*-.006,.090,0],(0,1,0),m.n(9,4)),'cloth',cords,H,0,ang=70)
    chin_scales(m)
def bearskin(m,pl=0xb02a22,plate_=True,cords=0xe6dfcb):
    H=HEADW; n=m.n(44,12); a=np.linspace(0,TAU,n,endpoint=False); G=[]; pr=[(.96,-.022),(1.05,.0),(1.12,.05),(1.17,.12),(1.16,.19),(1.06,.245),(.80,.285),(.42,.303)] 
    tt=np.linspace(0,1,m.n(17,6)); k=np.interp(tt,np.linspace(0,1,8),[p[0] for p in pr]); y=np.interp(tt,np.linspace(0,1,8),[p[1] for p in pr]); k=gf(k,.8*m.k,mode='nearest')
    for kk,yy in zip(k,y): G.append(np.stack([np.sin(a)*.0985*kk,1.735+yy+.006*np.cos(a),-.010+np.cos(a)*(.1195*kk+.006)],1))
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.004,0]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); F=outward(P,F,(0,1.85,-.01)); Nn=vnorm(P,F); 
    if m.q==0: P=P+Nn*(.0042*noise(P,130,2)+.003*noise(P*[1,.35,1],260,4))[:,None]
    m.add((P,F),'thatch',0x1c1613,H,0,ang=85,grime=0,uv=np.c_[np.arctan2(P[:,0],P[:,2])*.12,P[:,1]],ao=.7)
    if m.q==0:   # locks that break the outline
        V=[];K=[]; r=np.random.default_rng(3)
        for i in range(420):
            j=r.integers(n,len(P)-n-1); c=P[j]; d=nz(Nn[j]*[.55,.3,.55]+[r.normal(0,.25),-.95+r.normal(0,.2),r.normal(0,.25)]); s_=nz(np.cross(d,Nn[j]))*.0042; l=r.uniform(.010,.019); b=len(V); V+=[c-s_-Nn[j]*.001,c+s_-Nn[j]*.001,c+Nn[j]*.006+d*l*.6,c+Nn[j]*.004+d*l]; K+=[[b,b+1,b+2,b+2],[b+1,b,b+3,b+3]]
        m.add((np.array(V),np.array(K)),'thatch',0x241c17,H,0,ang=85,grime=0,ao=.3)
    if plate_ and m.q<3:
        z0=.1195*1.10-.004; o=smooth_line([(-.050,-.032,0),(.0,-.038,0),(.050,-.032,0),(.052,.006,0),(.036,.040,0),(0,.054,0),(-.036,.040,0),(-.052,.006,0)],2,True)[:,:2]; to=lambda x,y,h=0.:np.stack([x,1.808+y,z0+.013-x*x*5.0+y*.055+h],-1); P,F=flat(o,to,step=.03 if m.q==0 else .06); m.add(plate(P,outward(P,F,(0,1.8,-.1)),.003,0),'paint',0xc79a42,H,0,ang=45,wear=.3,ao=.5)
        if m.q==0:   # a bursting shell raised on it
            m.add(dome(to(np.array(0.),np.array(-.004),.001),(0,.05,1),.0135,.008,12,3),'paint',0xd8ac50,H,ang=60); [m.add(tube(np.array([to(np.array(x*.4),np.array(.008),.002),to(np.array(x*1.),np.array(.022),.002),to(np.array(x*.7),np.array(.036),.001)]),[.0042,.0034,.0008],[.002,.0018,.0006],5),'paint',0xd8ac50,H,ang=70) for x in(-.013,0,.013)]; m.add(tube(to(o[:,0],o[:,1],.0006),.0022,n=5,closed=True,up=(0,0,1)),'paint',0xd8ac50,H,ang=70)
    if pl is not None: k=m.n(9,3); t=np.linspace(0,1,k); L=np.c_[-.121-.010*np.sin(t*PI),1.815+t*.165,-.010+0*t]; P,F=tube(L,np.interp(t,[0,.12,.5,.85,1],[.006,.0150,.0205,.0170,.003]),n=m.n(12,5),up=(0,0,1)); m.add((P+(rng.normal(0,.0014,P.shape) if m.q==0 else 0),F),'thatch',pl,H,0,ang=80,grime=.05)
    if cords is not None and m.q<2:
        for sg in(0,): b=np.linspace(-1.5,1.5,m.n(23,8)); q=1-(b/1.5)**2; L=np.stack([np.sin(b)*.1235,1.905-.048*q+0*b,-.010+np.cos(b)*.152],1); m.add(tube(L,.0040+(.0007*np.cos(np.arange(len(b))*PI) if m.q==0 else 0),n=6),'cloth',cords,H,0,ang=80)
        c=np.array([.124,1.900,.0]); m.add(tube(np.array([c,c-[-.004,.06,0],c-[-.002,.105,0]]),.0034,n=5),'cloth',cords,H,0,ang=80); m.add(lathe([(.004,.010),(.009,.004),(.0085,-.012),(.0125,-.042),(.0005,-.042)],c-[-.002,.110,0],(0,1,0),m.n(9,4)),'cloth',cords,H,0)
    chin_scales(m)
def knapsack(m,hide=0x7a5434,strap_=PIPE,roll=0x6d6a66):
    z=torso(PI,1.28,.030)[2]; W={'spine_03':.85,'spine_02':.15}; c=np.array([0,1.262,z-.056]); hx_,hy_,hz_=.155,.142,.052
    k=m.n(9,3); u=np.linspace(-1,1,k); 
    def side(f): U,V=np.meshgrid(u,u); return f(U,V)
    R=lambda Q:(lambda b,l:b*(1-0*l))(Q,0)
    P=[];F=[];o=0
    for ax,s in((0,1),(0,-1),(1,1),(1,-1),(2,-1),(2,1)):
        U,V=np.meshgrid(u,u); Q=np.zeros((k,k,3)); q=[i for i in range(3) if i!=ax]; Q[...,ax]=s; Q[...,q[0]]=U; Q[...,q[1]]=V; r=.32; core=np.clip(Q,-1,1)*(1-np.array([r*.4,r*.4,r])); d=Q-core; d/=np.maximum(np.linalg.norm(d*[hx_,hy_,hz_],axis=-1,keepdims=True),1e-9); B=core*[hx_,hy_,hz_]+d*np.array([hx_,hy_,hz_])*.016; A,G=grid(B); A=A+[0,0,0]; G=outward(A,G,(0,0,0)); P.append(A);F.append(G)
    A,G=weld(list(zip(P,F)),1e-4); A[:,2]-=.010*np.cos(A[:,0]/hx_*1.4)*np.cos(A[:,1]/hy_*1.4)*(A[:,2]<0); m.add((A+c,G),'hessian',hide,W,0,ang=60,uv=np.c_[A[:,0]+A[:,2],A[:,1]],grime=.3)
    if m.q<2:
        # flap edge and three buckled straps
        for x in(-.095,0,.095):
            L=np.array([[x,c[1]+hy_+.003,z-.010],[x,c[1]+hy_+.004,c[2]-hz_*.6],[x,c[1]+hy_*.85,c[2]-hz_-.012],[x,c[1]+.02,c[2]-hz_-.013],[x,c[1]-.060,c[2]-hz_-.010]]); L=smooth_line(L,m.n(3,1)); Nn=gf(np.array([[0,1.,0]]*(len(L)//3)+[[0,.3,-1.]]*(len(L)-len(L)//3)),1.2*m.k,axis=0,mode='nearest'); m.add(strap(L,nz2(Nn),.020,.0026),'leather',lin(strap_),W,0,ang=50); m.add(tube(np.array([[x-.013,c[1]-.048,c[2]-hz_-.015],[x+.013,c[1]-.048,c[2]-hz_-.015],[x+.013,c[1]-.068,c[2]-hz_-.014],[x-.013,c[1]-.068,c[2]-hz_-.014]]),.0020,n=5,closed=True,up=(0,0,1)),'paint',BRASS,W,min_q=0)
        y=c[1]+.02; L=np.array([[x,y-.10-.03*np.cos(x/hx_*PI/2)**.5*0,c[2]-hz_-.0105*np.cos(x/hx_*1.2)] for x in np.linspace(-hx_*.96,hx_*.96,9)]); m.add(tube(L,.0030,n=5),'leather',0x3a2416,W,0,min_q=0)
        # over his shoulders and under his arms
        for s in(1,-1):
            pts=[]; tr=TB
            for q in np.linspace(-1.02,2.72,m.n(24,9)):
                d=np.array([s*.10*np.maximum(0,np.sin(q-1.2)),np.cos(q),np.sin(q)]); o_=np.array([s*.128,1.335,-.045]); h=cast(TA if q<-9 else TB,o_,d,.4) or .10; pts.append(o_+nz(d)*(h+.021))
            pts=np.array(pts); e=np.array([[s*.175,1.150,-.040],[s*.150,1.135,z+.004]]); L=np.vstack([[s*.110,1.385,z-.004],pts[2:-2] if len(pts)>8 else pts,e]); L=gf(L,1.2*m.k,axis=0,mode='nearest'); Nn=nz2(L-[s*.115,1.30,-.045]); m.add(strap(L,Nn,.030,.0030),'leather',lin(strap_),{'spine_03':.8,'spine_02':.2},0,ang=60)
    # the greatcoat, rolled, tied on top
    n=m.n(16,6); x=np.linspace(-1,1,m.n(13,4)); L=np.c_[x*.182,c[1]+hy_+.050+0*x,np.full(len(x),c[2]+.004)]; r=.053*(1-.10*np.abs(x)**8); P,F=tube(L,r,n=n,up=(0,1,0)); 
    if m.q==0: a=np.arctan2(P[:,1]-L[0,1],P[:,2]-L[0,2]); P=P+np.c_[0*a,np.sin(a),np.cos(a)]*(.0022*np.sin(a*3+P[:,0]*60)+.0025*np.sin(P[:,0]*95))[:,None]
    m.add((P,F),'cloth',roll,W,0,ang=60,grime=.25)
    if m.q<2:
        for x in(-.115,0,.115): b=np.linspace(0,TAU,m.n(14,6),endpoint=False); m.add(strap(np.c_[0*b+x,L[0,1]+np.sin(b)*.0545,L[0,2]+np.cos(b)*.0545],np.c_[0*b,np.sin(b),np.cos(b)],.016,.0026,closed=True),'leather',lin(strap_),W,0,ang=50)
def box(m,c,s,rot,lay,col,w,r=.25,flap_=None,min_q=9):
    """a leather box with soft corners. rot: turn about the upright"""
    k=m.n(6,2); u=np.linspace(-1,1,k); L=[]; s=np.asarray(s,float)
    for ax,sg in((0,1),(0,-1),(1,1),(1,-1),(2,-1),(2,1)):
        U,V=np.meshgrid(u,u); Q=np.zeros((k,k,3)); q=[i for i in range(3) if i!=ax]; Q[...,ax]=sg; Q[...,q[0]]=U; Q[...,q[1]]=V; core=Q*(1-r*min(s)/s); d=(Q-core)*s; d/=np.maximum(np.linalg.norm(d,axis=-1,keepdims=True),1e-9); A,G=grid(core*s+d*r*min(s)); L.append((A,outward(A,G,(0,0,0))))
    A,G=weld(L,1e-4); C_,S_=np.cos(rot),np.sin(rot); A=np.c_[A[:,0]*C_+A[:,2]*S_,A[:,1],-A[:,0]*S_+A[:,2]*C_]+np.asarray(c); m.add((A,G),lay,col,w,0,ang=50,wear=.3,min_q=min_q); return lambda p:np.c_[np.asarray(p)[:,0]*C_+np.asarray(p)[:,2]*S_,np.asarray(p)[:,1],-np.asarray(p)[:,0]*S_+np.asarray(p)[:,2]*C_]+np.asarray(c)
def kit(m,belt_=PIPE,bay=True,sabre=False,canteen=True):
    w={'pelvis':.75,'thigh_r':.25}; f=box(m,(-.150,.900,-.150),(.098,.062,.034),.65,'leather',BLK,w,.35)
    if m.q<2:
        q=f(np.array([[x,.060-.105*t,-.036-.004*np.sin(t*PI)] for t in np.linspace(0,1,4) for x in np.linspace(-.098,.098,5)]).reshape(-1,3)); P,F=grid(q.reshape(4,5,3)); m.add(plate(P,outward(P,F,f(np.array([[0,0,0]]))[0]),.003,.006),'leather',0x1f2022,w,0,ang=50,wear=.4)
        p=f(np.array([[0,.005,-.042]]))[0]; d=p-f(np.array([[0,.005,0]]))[0]; m.add(dome(p,d,.0185,.006,12,3),'paint',BRASS,w,ang=60)
    wl={'pelvis':.75,'thigh_l':.25}
    if bay: scabbard(m,x=.205,L=.42,col=0x17181a,y=.975,z=-.075,w=.013,tilt=(.02,-1,-.20),s=1)
    if sabre: scabbard(m,x=.222,L=.60,col=0x17181a,y=.975,z=-.045,w=.021,tilt=(.03,-1,-.24),s=1); hilt(m,.222,.975,-.045,(.03,-1,-.24),grip=0xc79a42,g=.034,pom=.013,l=.100,wt=wl)
    if canteen and m.q<3: a=np.arange(m.n(18,7))/m.n(18,7)*TAU; c=np.array([.205,.880,-.125]); m.add(lathe([(.0005,-.034),(.045,-.034),(.060,-.027),(.062,0),(.060,.027),(.045,.034),(.0005,.034)],c,(.86,.05,-.45),m.n(20,8)),'planks',0x6a86a0 if 0 else 0x7a5434,wl,0,ang=45,wear=.3); 
    if canteen and m.q==0: d=nz([.86,.05,-.45]); u=nz(np.cross([0,1,0],d)); v=np.cross(d,u); [m.add(tube(np.array([c+d*k+(u*np.cos(x)+v*np.sin(x))*.0625 for x in np.linspace(0,TAU,20,endpoint=False)]),.0030,n=5,closed=True),'paint',0x5a5f63,wl) for k in(-.022,.022)]; loop_strap(m,(-.020,1.235,-.045),(-.108,.27,0),.018,.022,col=0x5a3a22,wear=0)
def musket(m,L=1.08,bay=True,brown=False,stock=0x6e4022):
    """walnut from butt to muzzle, barrel, bands, ramrod, a lock with its cock and flint, guard, sling, bayonet"""
    T=HAND; X=(1,0,0); BR=0xb0b6ba if not brown else 0x6a5648; FU=0xc79a42 if brown else 0xaab0b4; k=lambda n,l=3:m.n(n,l)
    z=np.array([-.430,-.425,-.36,-.28,-.20,-.13,-.07,0,.08,.30,.60,L-.10]); y=np.array([-.072,-.072,-.064,-.050,-.034,-.018,-.006,.0,.004,.008,.011,.013]); w=np.array([.021,.0225,.0225,.0205,.0180,.0165,.0175,.0195,.0185,.0165,.0145,.0125]); h=np.array([.052,.055,.053,.045,.034,.024,.0225,.0245,.0225,.0185,.0160,.0135]); m.add(tube(np.c_[z*0,y,z],w,h,k(14,5),up=X,shape=2.5),'planks',stock,T,0,ang=60,wear=.25,uv=None)
    m.add(tube(np.c_[np.zeros(4),np.full(4,.032),[-.005,.10,.60,L]],[.0135,.0122,.0100,.0092],n=k(10,4),up=X),'paint',BR,T,0,ang=60,wear=.2)
    if bay:
        zb=np.array([L-.015,L+.045]); m.add(tube(np.c_[zb*0,[.032]*2,zb],.0125,n=k(10,4),up=X),'paint',BR,T,min_q=1); zz=np.array([L+.02,L+.05,L+.075,L+.20,L+.36,L+.44]); xx=np.array([.010,.020,.024,.024,.024,.024]); m.add(tube(np.c_[xx,np.full(6,.032),zz],[.0050,.0060,.0085,.0072,.0050,.0006],[.0040,.0050,.0062,.0052,.0036,.0005],n=k(6,3),up=(0,1,0),shape=1.4),'paint',0xc2c8cc,T,0,ang=35,wear=.0,grime=.05)
    if m.q>1: return
    for zz in(.30,.62,L-.16): yy=np.interp(zz,z,y); hh=np.interp(zz,z,h); a=np.arange(12)/12*TAU; m.add(tube(np.array([[0,(yy-hh+.043)/2+.0005,zz-.009],[0,(yy-hh+.043)/2+.0005,zz+.009]]),np.interp(zz,z,w)+.0012,(.0445-(yy-hh))/2+.001,n=12,up=X,shape=2.3),'paint',FU,T,ang=45,wear=.4)
    m.add(tube(np.array([[0,-.0085,.30],[0,-.0010,L-.035]]),.0036,n=5,up=X),'paint',BR,T,0); m.add(tube(np.array([[0,-.0730,-.4335],[0,-.0725,-.4285]]),.0215,.0535,n=12,up=X,shape=2.5),'paint',FU,T,ang=40,wear=.4)
    # lock plate, cock, pan and steel, on the right hand side
    s=-1 if 0 else 1
    pl=smooth_line([(-.060,.004,0),(-.040,.018,0),(.020,.020,0),(.075,.012,0),(.078,.000,0),(.030,-.004,0),(-.030,-.006,0),(-.058,-.002,0)],2,True)[:,:2]; P,F=flat(pl,lambda a,b:np.stack([np.full(len(a),s*.0200),b+.004,a],-1),step=.05); m.add(plate(P,outward(P,F,(0,.004,0)),.003,0),'paint',BR,T,0,ang=45,wear=.4)
    if m.q==0:
        m.add(tube(smooth_line([(s*.026,.012,-.008),(s*.027,.030,-.022),(s*.026,.050,-.018),(s*.022,.056,.002)],2),[.0062,.0058,.0050,.0048,.0050,.0056,.0060],[.0040]*7,6),'paint',BR,T,ang=50,wear=.3); box(m,(s*.021,.055,.011),(.0065,.0055,.0085),0,'none',(.12,.11,.10),T,.3); m.add(tube(np.array([[s*.022,.026,.022],[s*.023,.044,.030],[s*.022,.060,.026]]),[.0075,.0085,.0070],[.0022,.0024,.0020],6),'paint',BR,T,ang=50); m.add(tube(np.array([[s*.018,.022,.012],[s*.030,.022,.012]]),.0075,n=8,up=(0,0,1)),'paint',0xc79a42,T)
        m.add(tube(smooth_line([(0,-.020,.095),(0,-.043,.060),(0,-.046,.010),(0,-.032,-.045),(0,-.034,-.110)],3),.0068,.0022,6,up=X),'paint',FU,T,ang=50,wear=.4); m.add(tube(smooth_line([(0,-.018,.020),(0,-.034,.014),(0,-.038,.022)],2),.0028,n=5,up=X),'paint',BR,T)
        L2=smooth_line([(0,-.026,.62),(0,-.052,.40),(0,-.070,.10),(0,-.082,-.12),(0,-.098,-.22)],4); m.add(strap(L2,np.tile([0,-1.,0],(len(L2),1)),.026,.0024),'leather',0x7a4426 if not brown else 0xcfc7b4,T,0,ang=60); m.add(tube(np.array([[0,.0415,L-.045],[0,.0435,L-.036]]),.0022,n=5,up=X),'paint',BR,T)
def infantry(q=0,side='P',kind='line'):
    P=side=='P'; m=Man(q)
    if kind=='skirm':
        col=lin(0x3f5a3c if P else 0x4c5640); coat(m,col,0.,face=0x7a2a22 if P else 0x20261e,trim=PIPE if P else 0xb0a878,fringe=0x3f6a34,lapel=P); breeches(m,0x3f5a3c if P else 0x4c5640,high=False); crossbelts(m,0x232325,both=False,plate_=False); shako(m,0x3a7a3c,.150,badge='horn',cords=0xe6dfcb if P else 0x3a7a3c); kit(m,bay=True,canteen=True); knapsack(m,0x3a2c20 if not P else 0x7a5434,0x2a2a2c); musket(m,.92,bay=False,brown=True); return m
    gr=kind=='gren'; coat(m,face=(0xa3261f if P else (0x2a4a9a if gr else 0xd8b84e)),trim=(GOLD if gr and P else PIPE),fringe=(0xa3261f if P else PIPE)); breeches(m,0xd8d2c2 if P else 0xa9a79e); crossbelts(m); kit(m,sabre=gr); knapsack(m,0x7a5434 if P else 0x2a2a2c,PIPE,0x6d6a66 if P else 0x8a8a86)
    if gr: bearskin(m,0xb02a22 if P else 0xe6e0d0)
    elif P: shako(m,0xb02a22,.158,1.13)
    else: shako(m,0xe6e0d0,.150,1.0,'plate',True)
    musket(m,brown=not P); return m
def fur(m,P,F,w,col=0x2b211a,n=120,l=.012,seed=5):
    Nn=vnorm(P,F); m.add((P,F),'thatch',col,w,0,ang=85,grime=.05)
    if m.q: return
    V=[];K=[]; r=np.random.default_rng(seed)
    for i in range(n): j=r.integers(0,len(P)); c=P[j]; d=nz(Nn[j]*.55+[0,-.55,0]+r.normal(0,.35,3)); s_=nz(np.cross(d,Nn[j]+[.01,.02,.03]))*.0032; b=len(V); V+=[c-s_,c+s_,c+d*l*r.uniform(.7,1.4)]; K+=[[b,b+1,b+2,b+2],[b+1,b,b+2,b+2]]
    W=m.weigh(P,w); m.add((np.array(V),np.array(K)),'thatch',col,np.repeat(W[:1],len(V),0) if isinstance(w,dict) else w,0,ang=85,grime=0,ao=.2)
def hussar(q=0):
    m=Man(q); part(m,'coat','cloth',(.5,.5,.5),1.,4200,cut=lambda c:(c[:,1]<1.0),**N); part(m,'face','cloth',0x9c2420,0,1500,cut=lambda c:(np.abs(c[:,0])<.12)&(c[:,1]<1.44)&(c[:,2]>0)|(c[:,1]<1.0),**N); breeches_r(m)
    k=13 if m.q==0 else 7 if m.q==1 else 4
    for i in range(k):   # braid across the chest, loops at the ends
        y=1.050+i*(.365/k); xw=.42+.030*i*(13/k)*.6; b=np.linspace(-xw,xw,m.n(13,4)); L=torso(b,y+.006*np.cos(b/xw*PI/2),.0225); m.add(strap(L,nz2((L-[0,y,-.035])*[1,0,1]),.0085 if m.q<2 else .016,.0042,crown=.001),'cloth',GOLD,w_spine,0,ang=70)
        if m.q==0:
            for x in(-xw,-.0,xw): c=torso(x,y+(.006 if x==0 else 0),.027); m.add(dome(c,(np.sin(x),0,np.cos(x)),.0085,.006,8,2),'paint',BRASS,w_spine,ang=60)
    n=m.n(36,10); a=np.linspace(0,TAU,n,endpoint=False)   # barrelled sash
    for j,y in enumerate((.990,1.004,1.018,1.032)[:4 if m.q<2 else 1]): L=torso(a,y,.026); m.add(tube(L,.0078 if m.q<2 else .024,.0070 if m.q<2 else .012,m.n(6,3),closed=True),'cloth',(0x8c1f1a,GOLD)[j%2],{'pelvis':.5,'spine_01':.5},0,ang=80)
    # pelisse on the left shoulder
    nu,nv=m.n(20,6),m.n(14,4); U,V=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv)); A=PI-.10-U*1.42; y=1.505-.43*V; base=torso(A,np.clip(y,1.0,1.43),.040); G=base.copy(); G[...,1]=y-.030*U**2*(1-V); d=np.stack([np.sin(A),A*0,np.cos(A)],-1); G+=d*(.016+.046*V*np.sin(U*PI)+.007*np.sin(U*14+V*3)*V)[...,None]; P,F=grid(G); F=outward(P,F,(0,1.3,-.03)); m.add(plate(P,F,.006,.0,full=m.q<2),'cloth',(.5,.5,.5),{'spine_03':.9,'spine_02':.1},1.,ang=80,grime=.2)
    if m.q<2:
        for e in(G[0],G[-1],G[:,0],G[:,-1]): P,F=tube(e,.0135,n=m.n(8,4)); fur(m,P,F,{'spine_03':.9,'spine_02':.1},n=90)
        if m.q==0:
            for i in range(9): vv=.10+i*.088; j=int(vv*(nv-1)); L=G[j,3:-3]+d[j,3:-3]*.006; m.add(strap(L,d[j,3:-3],.008,.0025),'cloth',GOLD,{'spine_03':1},0,ang=70)
        cs=loop_strap(m,(0,1.36,-.05),(.09,.14,0),.007,.020,col=GOLD,lay='cloth',W={'spine_03':1})
    loop_strap(m,(-.028,1.235,-.045),(.112,.27,0),.040,.034,col=lin(PIPE),wear=0)
    # fur cap, red bag, plume
    H=HEADW; n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); G=np.array([np.stack([np.sin(a)*.0985*k_,1.735+y_+0*a,-.010+np.cos(a)*(.1195*k_+.003)],1) for k_,y_ in((.97,-.014),(1.06,.0),(1.10,.05),(1.12,.10),(1.10,.140),(.98,.152),(.45,.150))]); P,F=grid(G,cu=True); P=np.vstack([P,[0,1.885,-.01]]); o=6*n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); F=outward(P,F,(0,1.8,-.01)); fur(m,P,F,H,0x1c1613,420,.014)
    L=smooth_line([(-.02,1.890,-.01),(-.085,1.902,-.015),(-.128,1.870,-.020),(-.137,1.80,-.025),(-.137,1.745,-.03)],m.n(3,1)); t=np.linspace(0,1,len(L)); m.add(tube(L,np.interp(t,[0,.6,1],[.056,.046,.006]),np.interp(t,[0,.6,1],[.012,.012,.006]),m.n(12,5),up=(0,0,1)),'cloth',0x9c2420,H,0,ang=80,min_q=2); m.add(lathe([(.004,.010),(.009,.004),(.0085,-.010),(.012,-.036),(.0005,-.036)],(-.137,1.738,-.03),(0,1,0),m.n(9,4)),'cloth',GOLD,H,0,min_q=1)
    k=m.n(9,3); t=np.linspace(0,1,k); P,F=tube(np.c_[0*t,1.845+t*.200,.128+.008*t],np.interp(t,[0,.12,.5,.85,1],[.005,.0125,.0175,.0145,.003]),n=m.n(10,5),up=(1,0,0)); m.add((P+(rng.normal(0,.0013,P.shape) if m.q==0 else 0),F),'thatch',0xe6e0d0,H,0,ang=80); chin_scales(m)
    if m.q<2: b=np.linspace(-1.5,1.5,m.n(23,8)); m.add(tube(np.stack([np.sin(b)*.114,1.848-.045*(1-(b/1.5)**2),-.010+np.cos(b)*.139],1),.0036,n=6),'cloth',GOLD,H,0,ang=80)
    # sabre belt, sabretache
    w={'pelvis':.55,'thigh_l':.45}; scabbard(m,x=.232,L=.80,col=0x8a9094,y=.930,z=-.06,w=.019,tilt=(.03,-1,-.42),s=1); f=box(m,(.255,.640,-.110),(.075,.098,.007),PI/2-.25,'leather',0x8c1f1a,w,.6)
    if m.q<2:
        for r,c,h in((.92,GOLD,.0085),(.80,0x22345f,.0105)): q=f(np.array([[-.075*r,.098*r,-h],[.075*r,.098*r,-h],[.075*r,-.098*r,-h],[-.075*r,-.098*r,-h]])); [m.add((q2,np.array([[0,1,2,3],[3,2,1,0]])),'cloth',c,w,0,ang=20,ao=.5) for q2 in(q,)]
        c=f(np.array([[0,.01,-.0115]]))[0]; m.add(dome(c,c-f(np.array([[0,.01,0]]))[0],.030,.006,14,3),'paint',BRASS,w,ang=60)
        for z in(-.045,.045): m.add(strap(np.array([[.215,.965,-.08+z],[.250,.74,-.110+z]]),np.array([[1.,0,0]]*2),.014,.0022),'leather',lin(PIPE),w,0)
    sabre(m); return m
def breeches_r(m,col=0xb8b2a2):
    part(m,'trou','cloth',col,0,1700,cut=lambda c:c[:,1]<.40,fn=tight2); part(m,'boot','leather',BLK,0,1500); part(m,'sole','leather',0x120e0b,0,300); G=[]
    a=np.linspace(0,TAU,m.n(20,7),endpoint=False); ys=[.20,.28,.36,.42,.455] if m.q<2 else [.2,.44]
    for y in ys: q=leg(1,a,y+(.030*np.cos(a) if y>.43 else 0),.0110+(.004 if y>.44 else 0)); G.append(q)
    P,F=grid(np.array(G),cu=True); m.add(plate(P,outward(P,F,(.098,.32,-.06)),.003,.012),'leather',BLK,calf,0,ang=70,mirror=True,wear=.3)
    if m.q==0: m.add(tube(G[-1],.0040,n=5,closed=True),'cloth',GOLD,calf,0,mirror=True); c=leg(1,0,.462,.022); m.add(lathe([(.0035,.008),(.0075,.002),(.010,-.026),(.0005,-.026)],c,(0,1,0),8),'cloth',GOLD,calf,0,mirror=True); spurs(m)
def sabre(m,L=.84):
    T=HAND; t=np.linspace(0,1,m.n(13,5)); z=.055+t*L; y=.060*np.sin(t*PI*.5)**2-.012*np.sin(t*PI); y=y*.9; wd=np.interp(t,[0,.75,.92,1],[.0165,.0150,.0110,.0006]); R=[]
    for zz,yy,w in zip(z,y,wd): R.append([(0,yy+w,zz),(.0034,yy+w*.75,zz),(.0014,yy+w*.1,zz),(.0010,yy-w*.6,zz),(0,yy-w,zz),(-.0010,yy-w*.6,zz),(-.0014,yy+w*.1,zz),(-.0034,yy+w*.75,zz)])
    P,F=grid(np.array(R),cu=True); m.add((P,outward(P,F,(0,.02,.4))),'paint',0xc2c8cc,T,0,ang=22,grime=.05,ao=.4); g=smooth_line([(0,-.036,.052),(0,-.046,.010),(0,-.040,-.050),(0,-.012,-.082)],m.n(3,1)); m.add(tube(g,.0045,.0060,m.n(6,3),up=(1,0,0)),'paint',0xc79a42,T,0,ang=60,wear=.3); m.add(tube(np.array([[0,-.040,.052],[0,.040,.052]]),.0060,.0055,m.n(6,4),up=(1,0,0)),'paint',0xc79a42,T,0,ang=60); zz=np.linspace(-.072,.048,m.n(15,4)); m.add(tube(np.c_[zz*0,zz*0-.004*np.cos(zz*20),zz],.0125+(.0010*np.cos(np.arange(len(zz))*PI) if m.q==0 else 0),.0150,m.n(9,4),up=(0,1,0)),'leather',0x1f1712,T,0,ang=70); m.add(dome((0,-.004,-.074),(0,0,-1),.0155,.012,m.n(10,5),2),'paint',0xc79a42,T,0,ang=60)
def gunner(q=0): m=Man(q); coat(m,face=0xa3261f,trim=GOLD,fringe=0xa3261f); breeches(m,0x2c3a5c); crossbelts(m,both=False,plate_=False); shako(m,0xb02a22,.150,1.10); kit(m,bay=False,sabre=True,canteen=False); return m
def line_P(q=0): return infantry(q,'P','line')
def line_E(q=0): return infantry(q,'E','line')
def gren_P(q=0): return infantry(q,'P','gren')
def gren_E(q=0): return infantry(q,'E','gren')
def skirm_P(q=0): return infantry(q,'P','skirm')
def skirm_E(q=0): return infantry(q,'E','skirm')
