from med import *; from nap import fur
FUR=0x6a5a44
def hair(m,col,long=True,wild=1.,top=True,seed=2):
    """a head of hair in locks, over the ears and down the neck"""
    n=m.n(46,12); a=np.linspace(0,TAU,n,endpoint=False); b=np.abs((a+PI)%TAU-PI); lo=np.interp(b,[0,.55,.95,1.3,1.9,PI],[.62,.52,.10,-.18,-.62 if long else -.30,-.70 if long else -.36]); G=[]
    for t in np.linspace(0,1,m.n(12,4)):
        e=lo+(1.5-lo)*t; off=.014+.010*np.sin(np.clip(t*1.1,0,1)*PI)+.0035*np.sin(a*13+e*5)*(m.q==0)+.0022*np.sin(a*29+e*9)*(m.q==0); q=skull(a,e,off); q[:,1]-=(.050 if long else .012)*(1-t)**2*ss(1.2,2.0,b); G.append(q)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); F=outward(P,F,HC); wn=lambda Q:(lambda t:np.einsum('n,b->nb',t,np.eye(NB)[5])+np.einsum('n,b->nb',1-t,np.eye(NB)[4]))(ss(1.50,1.60,Q[:,1])); uv=np.c_[np.arctan2(P[:,0],P[:,2])*.12,P[:,1]]; m.add(plate(P,F,.006,.012) if 0 else (P,F),'thatch',col,wn,0,ang=85,uv=uv,grime=.1)
    if m.q==0:   # loose locks
        r=np.random.default_rng(seed); Nn=vnorm(P,F); V=[];K=[]
        for i in range(210):
            j=r.integers(0,len(P)-1); c=P[j]; d=nz([Nn[j][0]*.35+r.normal(0,.16),-1.,Nn[j][2]*.35+r.normal(0,.16)-.1]); s_=nz(np.cross(d,Nn[j]+[.01,.0,.01]))*r.uniform(.003,.006); l=r.uniform(.030,.065)*wild; b0=len(V); u=Nn[j]*.004; V+=[c-s_-u,c+s_-u,c+d*l*.5+u*1.4-s_*.8,c+d*l*.5+u*1.4+s_*.8,c+d*l+u*.6]; K+=[[b0,b0+1,b0+3,b0+2],[b0+2,b0+3,b0+4,b0+4],[b0+1,b0,b0+2,b0+3],[b0+3,b0+2,b0+4,b0+4]]
        m.add((np.array(V),np.array(K)),'thatch',lin(col)*np.repeat(r.uniform(.7,1.35,len(V)//5),5)[:,None],wn,0,ang=85,grime=0,ao=.5)
    m.beard=1
def torc(m,col=BRASS): b=np.linspace(-2.55,2.55,m.n(26,8)); L=np.stack([np.sin(b)*.083,1.492+.012*-np.cos(b)*0-.010*np.cos(b),-.040+np.cos(b)*.083],1)[:, :]; L=np.stack([np.sin(b+PI)*.083,1.500+.014*np.cos(b),-.040+np.cos(b+PI)*.083],1); m.add(tube(L,.0062+(.0010*np.cos(np.arange(len(b))*PI) if m.q==0 else 0),n=m.n(7,4)),'paint',col,{'spine_03':.7,'neck_01':.3},0,ang=70); [m.add(dome(L[i],(0,0,1),.0095,.0085,8,3),'paint',col,{'spine_03':.7,'neck_01':.3},ang=60,min_q=0) for i in(0,-1)]
def oval(m,face=(.5,.5,.5),team=1.,W=.24,H=.46,art=0xe0d4b4,c=(.56,1.556,-.05),round_=False,k=.35):
    """a flat board with a wooden spine and an iron boss"""
    c=np.array(c); n=m.n(44,12); a=np.arange(n)/n*TAU; e=1. if round_ else .86; E=lambda q,o:np.stack([c[0]+np.sign(np.sin(a))*np.abs(np.sin(a))**e*W*q,c[1]+.030*(1-q*q)+o+0*a,c[2]+np.sign(np.cos(a))*np.abs(np.cos(a))**e*H*q],1); fx=lambda P,F,s=1:F if fnorm(P,F)[0][:,1].sum()*s>0 else F[:,::-1]
    for o,l,col,t,s in((.010,'planks',face,team,1),(-.004,'planks',0x8a6844,0,-1)):
        P,F=grid(np.array([E(q,o) for q in((.05,.4,.75,1.) if m.q<2 else (.05,1.))]),cu=True); P=np.vstack([P,c+[0,.030+o,0]]); F=np.vstack([F,[[j,(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add((P,fx(P,F,s)),l if o<0 else 'paint',col,SHIELD,t,ang=60,uv=np.c_[P[:,0],P[:,2]],grime=.45)
    m.add(tube(E(1.,.003),.0085,.0095,m.n(8,4),closed=True,up=(0,1,0)),'leather',0x3e2718,SHIELD,0,ang=70,wear=.35)
    if not round_ and m.q<2: z=np.linspace(-H*.86,H*.86,m.n(9,4)); m.add(tube(np.c_[0*z+c[0],c[1]+.042-.030*(z/H)**2,z+c[2]],np.interp(np.abs(z),[0,H*.86],[.020,.006]),np.interp(np.abs(z),[0,H*.86],[.014,.005]),m.n(8,4),up=(0,1,0)),'planks',0x7a5230,SHIELD,0,ang=60,wear=.3)
    m.add(lathe([(.090,0),(.088,.005),(.068,.008),(.062,.024),(.046,.042),(.022,.052),(.0005,.054)],c+[0,.038,0],(0,1,0),m.n(22,7),up=(0,0,1)),'paint',0x8b9196,SHIELD,0,ang=45,wear=.4)
    if m.q==0:
        for i in range(6): q=i/6*TAU; m.add(dome(c+[np.sin(q)*.079,.0445,np.cos(q)*.079],(0,1,0),.0058,.004,6,2),'paint',0x8b9196,SHIELD)
    if m.q<3:   # painted whorls
        to=lambda x,z:np.stack([c[0]+x,c[1]+.0415+0*x-.030*((x/W)**2+(z/H)**2),c[2]+z],-1)
        for s in(1,-1):
            for sx in((1,-1) if not round_ else (1,)):
                q=np.linspace(0,1,9); r0=.105 if not round_ else .13; A=q*2.3; cx,cz=0,0; R=np.interp(q,[0,1],[.075,.17 if round_ else .30]); L=np.c_[np.sin(A)*R*(W/.30)*sx*(1 if round_ else .95),np.cos(A)*R*1.0]*[1,1]; L[:,1]+=.02; Nn=np.gradient(L,axis=0); Nn=np.c_[-Nn[:,1],Nn[:,0]]; Nn/=np.linalg.norm(Nn,axis=1,keepdims=True); w=.017*np.sin(np.clip(q*.95+.05,0,1)*PI)[:,None]+.002; o=np.vstack([L+Nn*w,(L-Nn*w)[::-1]])*s; P,F=flat(o,to,step=.07); m.add((P,fx(P,F)),'paint',art,SHIELD,0,ang=85,grime=.45,ao=.5)
def check(P,c1,c2,s=.032):
    g=np.arctan2(P[:,0]-np.sign(P[:,0])*.095,P[:,2]+.045)*.075; k=((np.floor(g/s)+np.floor(P[:,1]/s))%2)[:,None]; return lin(c1)*k+lin(c2)*(1-k)
def braccae(m,c1,c2):
    part(m,'trou','cloth',c1,0,2400 if m.q==0 else 1500,cut=lambda c:c[:,1]>.70); p=m.parts[-1]; 
    if m.q<2: p['C']=check(p['P'],c1,c2)
    boots(m,0x4a3220)
    if m.q==0:
        a=np.linspace(0,TAU,16,endpoint=False)
        for y,t in((.16,.02),(.20,-.02),(.24,.02),(.28,-.02)): L=leg(1,a,y+t*np.cos(a),.022); m.add(strap(gf(L,.8,axis=0,mode='wrap'),nz2((L-[.099,y,-.06])*[1,0,1]),.010,.0026,closed=True),'leather',0x2e1c12,calf,0,mirror=True)
def barbarian(q=0,kind='leg'):
    m=Man(q); K=dict(leg=((.42,.42,.42),.85,'long',0x5e4024),archer=((.40,.40,.40),.8,'long',0x3e2a1a),velite=((.42,.42,.42),.8,'short',0x7a5430),eques=((.42,.42,.42),.8,'long',0x6e4c2a),crew=((.42,.42,.42),.8,'long',0x3e2a1a))[kind]
    under(m,K[2],flat=(lambda P:np.maximum(np.exp(-((P[:,1]-1.012)/.030)**4)*.9,(ss(.97,1.02,P[:,1])*ss(1.47,1.43,P[:,1]) if kind=='leg' else 0))),col=K[0],team=K[1]); braccae(m,0x6b5a42,0x3e3a30) if kind!='velite' else braccae(m,0x5a5238,0x7a6a4c)
    if kind=='leg':   # a shirt of rings, for the ones who could take one
        n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); 
        cuirass(m,MAILC,None,.016,1.005,1.470,'mail',MAILC); skirt(m,1.02,.80,.018,.055,MAILC,0,lay='mail',folds=8,amp=.006,rows=6)
    rope_belt(m,LEATH,w=.042,off=.024 if kind=='leg' else .019); torc(m); hair(m,K[3],seed=ord(kind[0]))
    if kind=='leg':   # a riveted helmet of four plates, over the hair
        n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); G=[]
        for t in np.linspace(0,1,m.n(10,4)): e=.24+1.26*t; w=skull(a,e,.027+.004*np.sin(t*PI)); w[:,1]+=.050*t**1.8; G.append(w)
        P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.006,0]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add(plate(P,outward(P,F,HC),.0025,.012),'paint',0x90969a,HEADW,0,ang=50,wear=.4,grime=.25)
        L=skull(a,np.full(n,.26),.0290); m.add(strap(L,nz2(np.c_[np.sin(a),a*0,np.cos(a)]),.026,.003,closed=True),'paint',BRASS,HEADW,0,ang=50,wear=.3)
        if m.q<2:
            for q_ in(0,PI/2,PI,3*PI/2): t=np.linspace(0,1,m.n(9,4)); L=np.array([skull(q_,.26+1.24*x,.0300+.004*np.sin(x*PI))+[0,.050*x**1.8,0] for x in t]); m.add(strap(L,nz2(L-HC),np.interp(t,[0,1],[.024,.012]),.003),'paint',BRASS,HEADW,0,ang=50,wear=.3)
            m.add(strap(np.array([[0,1.752,.128],[0,1.720,.1325],[0,1.690,.1330]]),np.tile([0,0,1.],(3,1)),np.array([.024,.020,.026]),.0032),'paint',BRASS,HEADW,0,ang=50)
        cloak(m,(.36,.36,.36),.7,y1=.66,off=.040); oval(m); longsword(m,.68,.027,.055,.105,0xa8adaf,.022); scabbard(m,x=-.232,L=.62,col=0x4a2c1a,y=.985,z=-.03,w=.029)
    elif kind=='archer': quiver(m,0x5a3d24); bow(m,.60,0x7a5a3a,False); dagger(m)
    elif kind=='velite': oval(m,W=.20,H=.20,round_=True); spear(m,.90,.55,head=.20,butt=False); furs(m)
    elif kind=='eques': cloak(m,(.36,.36,.36),.7,y1=.80,off=.034); oval(m,W=.24,H=.24,round_=True); spear(m,1.50,.80,butt=False)
    return m
def furs(m,col=FUR,y1=1.02):
    """a hide across the shoulders"""
    nu,nv=m.n(26,8),m.n(12,4); U,V=np.meshgrid(np.linspace(-1,1,nu),np.linspace(0,1,nv)); yb=y1+.045*np.sin(U*5)+.03*np.sin(U*11); y=1.500+(yb-1.500)*V; A=PI+U*np.interp(V,[0,.3,1],[1.55,1.35,1.05]); G=torso(A,np.clip(y,.95,1.42),.034); G[...,1]=y; d=np.stack([np.sin(A),A*0,np.cos(A)],-1); G+=d*(.006*np.sin(U*9+V*4)*V+.015*V)[...,None]; P,F=grid(G); F=outward(P,F,(0,1.25,-.03)); W=w_spine; m.add((P,F[:,::-1]),'leather',0x7a5a3c,W,0,ang=80); 
    Nn=vnorm(P,F); m.add((P+Nn*.006,F),'thatch',col,W,0,ang=85,grime=.2,uv=np.c_[A.ravel()*.16,y.ravel()])
    if m.q==0:
        r=np.random.default_rng(8); V_=[];K=[]
        for i in range(420): j=r.integers(0,len(P)); c=P[j]+Nn[j]*.006; dd=nz(Nn[j]*.45+[0,-1,0]+r.normal(0,.25,3)); s_=nz(np.cross(dd,Nn[j]))*.0048; b=len(V_); l=r.uniform(.018,.034); V_+=[c-s_,c+s_,c+dd*l+Nn[j]*.004]; K+=[[b,b+1,b+2,b+2],[b+1,b,b+2,b+2]]
        m.add((np.array(V_),np.array(K)),'thatch',lin(col)*np.repeat(r.uniform(.6,1.4,len(V_)//3),3)[:,None],W,0,ang=85,grime=0,ao=.4)
def wolf_hood(m,col=FUR):
    """the wolf's own head over his helmet, jaws at the brow"""
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); b=np.abs((a+PI)%TAU-PI); lo=np.interp(b,[0,.7,1.1,1.7,PI],[.40,.34,-.10,-.50,-.70]); G=[]
    for t in np.linspace(0,1,m.n(10,4)): e=lo+(1.5-lo)*t; q=skull(a,e,.026+.006*np.sin(a*7+e*5)*(m.q==0)); q[:,1]-=.035*(1-t)**2*ss(1.4,2.2,b); G.append(q)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); fur(m,P,outward(P,F,HC),HEADW,col,420,.016)
    L=np.array([[0,1.825,.040],[0,1.815,.095],[0,1.785,.142],[0,1.770,.158]]); P,F=tube(L,[.052,.042,.027,.016],[.032,.028,.020,.013],m.n(12,5),up=(0,1,0)); fur(m,P,F,HEADW,col,80,.010)
    if m.q<2:
        m.add(dome((0,1.776,.164),(0,0,1),.012,.009,8,2),'leather',0x14100e,HEADW,0)
        for s in(1,-1):
            m.add(dome((s*.031,1.835,.082),(s*.5,.6,.6),.0065,.004,8,2),'none',(.16,.10,.02),HEADW,0); P=np.array([[s*.022,1.822,.012],[s*.072,1.800,-.004],[s*.056,1.872,-.014],[s*.045,1.812,-.026]]); m.add((P,np.array([[0,1,2,2],[1,3,2,2],[3,0,2,2],[2,1,0,0],[2,3,1,1],[2,0,3,3]])),'thatch',col,HEADW,0,ang=30)
        if m.q==0:
            for s in(1,-1):
                for z in(.110,.128,.146): m.add(lathe([(.0035,0),(.0025,-.008),(.0002,-.015)],(s*np.interp(z,[.11,.15],[.030,.016]),np.interp(z,[.11,.15],[1.788,1.764]),z),(0,1,0),5),'none',(.55,.50,.38),HEADW,0)
def archer_P(q=0):
    m=Man(q); under(m,'short',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.115)&(c[:,1]<1.36),flat=lambda P:ss(.94,1.02,P[:,1])*ss(1.47,1.43,P[:,1])); bare_legs(m); caligae(m); cuirass(m,MAILC,None,.015,1.005,1.470,'mail',MAILC); skirt(m,1.02,.84,.017,.045,MAILC,0,lay='mail',folds=8,amp=.005,rows=5); cingulum(m,apron=False,off=.026,plates=False); quiver(m); pugio(m)
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); G=[]
    for t in np.linspace(0,1,m.n(11,4)): e=.27+1.23*t; w=skull(a,e,.0145+.006*np.sin(t*PI)); w[:,1]+=.085*t**1.9; G.append(w)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.012,0]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add(plate(P,outward(P,F,HC),.0025,.012,full=m.q<2),'paint',STEEL,HEADW,0,ang=50,wear=.35); L=skull(a,np.full(n,.29),.0165); m.add(strap(L,nz2(np.c_[np.sin(a),a*0,np.cos(a)]),.022,.0026,closed=True),'paint',BRASS,HEADW,0,ang=50,min_q=2); aventail(m,'mail',MAILC,0,y1=1.470,rx=.150,rz=.115); bow(m,.60); 
    if m.q<3: limb(m,.520,.640,AR,{'lowerarm_l':1},[(0,.010),(.5,.009),(1,.008)],12,PI,'leather',0x5a3420,mirror=False)
    return m
def velite_P(q=0): m=Man(q); under(m,'short'); bare_legs(m); caligae(m); cingulum(m,apron=False,plates=False); wolf_hood(m); furs(m); oval(m,W=.27,H=.27,round_=True); scabbard(m,L=.46); spear(m,.90,.55,head=.22,butt=False); return m
def eques_P(q=0):
    m=Man(q); under(m,'short',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.115)&(c[:,1]<1.36),flat=lambda P:ss(.94,1.02,P[:,1])*ss(1.47,1.43,P[:,1])); bare_legs(m); caligae(m); cuirass(m,MAILC,None,.015,1.005,1.470,'mail',MAILC); skirt(m,1.02,.84,.017,.045,MAILC,0,lay='mail',folds=8,amp=.005,rows=5); cingulum(m,off=.026,apron=False); focale(m); cloak(m,(.5,.5,.5),1.,y1=.78,off=.034,trim=0xc79a4c); galea(m,dict(col=0x9c2a22,h=.075)); oval(m,W=.25,H=.40); scabbard(m,L=.62); spear(m,1.50,.80); return m
def rcrew_P(q=0): m=Man(q); under(m,'short'); bare_legs(m); caligae(m); cingulum(m,apron=False); focale(m); galea(m); return m
def leg_E(q=0): return barbarian(q,'leg')
def archer_E(q=0): return barbarian(q,'archer')
def velite_E(q=0): return barbarian(q,'velite')
def eques_E(q=0): return barbarian(q,'eques')
def rcrew_E(q=0): return barbarian(q,'crew')
