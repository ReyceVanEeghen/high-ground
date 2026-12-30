from gk import *; from lib import _lx, _ax
STL=0xaab0b6; MAILC=0x8b9196; WHT=0xe6dfcb; OAK=0x7a5230
def mail(m,kind='long',cut=None,flat=None,n0=4200): under(m,kind,cut,flat,col=MAILC,team=0,lay='mail',n0=n0)
def aventail(m,lay='mail',col=MAILC,team=0,y1=1.440,rx=.195,rz=.128,face=True):
    """a curtain of rings from the edge of the helmet down over the shoulders"""
    n=m.n(48,14); a=np.linspace(-PI,PI,n,endpoint=False); b=np.abs(a); top=skull(a,np.interp(b,[0,.55,.85,1.2,PI],[-.96,-.84,-.42,-.45,-.52]),.010); bot=np.stack([np.sin(a)*rx,y1+.030*np.abs(np.sin(a))**2-.020*np.cos(a),-.046+np.cos(a)*rz],1); G=[]
    for t in np.linspace(0,1,m.n(9,3)): q=top+(bot-top)*np.stack([t**1.5,t*0+t,t**1.5],-1); q[:,[0,2]]*=1-.05*np.sin(t*PI); q+=np.stack([np.sin(a),a*0,np.cos(a)],1)*(.0045*np.sin(a*11+t*2)*t)[:,None]; G.append(q)
    P,F=grid(np.array(G),cu=True); w=lambda Q:(lambda t,u:np.einsum('n,b->nb',t,np.eye(NB)[5])+np.einsum('n,b->nb',(1-t)*(1-u),np.eye(NB)[4])+np.einsum('n,b->nb',(1-t)*u,np.eye(NB)[3]))(ss(1.55,1.62,Q[:,1]),ss(1.53,1.46,Q[:,1])); m.add(plate(P,outward(P,F,HC-[0,.1,.03]),.004,.010),lay,col,w,team,ang=80,uv=None,grime=.15)
def bascinet(m):
    n=m.n(46,14); a=np.concatenate([np.linspace(-.66,.66,m.n(12,4)),np.linspace(.80,TAU-.80,m.n(30,9))]); b=np.minimum(a%TAU,TAU-a%TAU); lo=np.interp(b,[0,.68,.80,1.05,1.7,PI],[.25,.22,-.42,-.50,-.52,-.56]); G=[]; ne=m.n(13,5)
    for t in np.linspace(0,1,ne): e=lo+(1.50-lo)*t; q=skull(a,e,.0135+.010*np.sin(np.clip((e+.1)/1.6,0,1)*PI)); k=ss(.35,1.50,e); q[:,1]+=.062*k**1.7; q[:,2]-=.026*k**1.5; G.append(q)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,skull(0,PI/2,.014)+[0,.070,-.027]]); o=(ne-1)*len(a); F=np.vstack([F,[[o+j,o+(j+1)%len(a),len(P)-1,len(P)-1] for j in range(len(a))]]); F=outward(P,F,HC); m.add(plate(P,F,.0025,.012,full=m.q<2),'paint',STL,HEADW,0,ang=55,wear=.35)
    if m.q<2:
        l=P[:len(a)]; N=vnorm(P,F)[:len(a)]; m.add(tube(l+N*.0005,.0034,.0030,6,closed=True),'paint',STL,HEADW,ang=70,wear=.3)
        for i in range(0,len(a),2):
            if b[i]>.78: c=skull(a[i],lo[i]+.075,.0145); m.add(dome(c,c-HC,.0046,.0035,6,2),'paint',BRASS,HEADW,min_q=0)
        for s in(1,-1): c=skull(s*1.08,.16,.0185); m.add(dome(c,c-HC,.0125,.006,10,3),'paint',BRASS,HEADW,ang=60)
def greathelm(m,crest=True):
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); R=lambda y:np.interp(y,[1.505,1.56,1.66,1.735,1.812,1.838],[1.03,1.03,1.02,1.0,.93,.74]); el=lambda a,y,o=0.: np.stack([np.sin(a)*((.112)*R(y)+o),y+0*a+.0*a,-.008+np.cos(a)*((.137)*R(y)+o+.012*np.maximum(0,np.cos(a))**3*np.interp(y,[1.5,1.7,1.8],[1,1,.3]))],-1)
    ys=[1.515,1.56,1.62,1.68,1.735,1.78,1.812,1.834,1.840] if m.q<2 else [1.515,1.68,1.80,1.840]; G=np.array([el(a,y)-np.stack([a*0,.030*np.abs(np.cos(a))**0*(y<1.52)*(1-np.maximum(0,np.cos(a))**2)*-1,a*0],-1) for y in ys]); P,F=grid(G,cu=True); P=np.vstack([P,[0,1.8445,-.008]]); o=(len(ys)-1)*n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); F=outward(P,F,(0,1.68,0)); m.add(plate(P,F,.003,.012,full=m.q<2),'paint',STL,HEADW,0,ang=40,wear=.45)
    if m.q<2:
        for y in(1.742,1.812): m.add(strap(el(a,y,.0005),nz2(np.c_[np.sin(a),a*0,np.cos(a)]),.016,.0028,closed=True),'paint',STL,HEADW,0,ang=45,wear=.5)
        for i in range(m.n(20,8)):
            q=i/m.n(20,8)*TAU; m.add(dome(el(np.array(q),1.812,.0032),(np.sin(q),0,np.cos(q)),.0045,.003,6,2),'paint',BRASS,HEADW,min_q=0)
        for s in(1,-1):   # the sights
            b=s*np.linspace(.10,.78,m.n(10,4)); L=el(b,1.7045,.0012); m.add(strap(L,nz2(np.c_[np.sin(b),b*0,np.cos(b)]),.0105,.0008),'none',(.006,.006,.007),HEADW,0,ao=0)
        y=np.linspace(1.520,1.832,m.n(12,5)); L=np.array([el(np.array(0.),v,.0012) for v in y]); m.add(strap(L,np.tile([0,0,1.],(len(y),1)),.026,.0032),'paint',BRASS,HEADW,0,ang=45,wear=.2); b=np.linspace(-.92,.92,m.n(18,6)); L=el(b,1.722,.0012); m.add(strap(L,nz2(np.c_[np.sin(b),b*0,np.cos(b)]),.020,.0030),'paint',BRASS,HEADW,0,ang=45,wear=.2)
        if m.q==0:
            for s in(1,-1):
                for i in range(4):
                    for j in range(3): q=s*(.24+.13*i); m.add(dome(el(np.array(q),1.655-.026*j,.0004),(np.sin(q),0,np.cos(q)),.0050,.0004,6,1),'none',(.006,.006,.007),HEADW,0,ao=0)
    if crest:   # a fan of painted parchment
        n=m.n(22,7); b=np.linspace(-.35,PI+.35,n); c=np.array([0,1.842,-.010]); d=np.stack([b*0,np.sin(b),np.cos(b)],1); r=.128*(1+.045*np.cos(b*11*1.0)*(m.q==0)); 
        for s in(1,-1): G=[np.array([c+d[i]*r[i]*t*[1,1 if d[i][1]>0 else .25,1]+[s*(.0075*(1-t)+.0025),0,0] for i in range(n)]) for t in(.0,.35,.7,1.)]; P,F=grid(np.array(G)); F=F if fnorm(P,F)[0][:,0].sum()*s>0 else F[:,::-1]; m.add((P,F),'paint',(.5,.5,.5),HEADW,1.,ang=60,grime=.15); m.add(strap(G[3]*[1,1,1]+[s*.0005,0,0],np.tile([s,0,0.],(n,1)),.018,.0010),'paint',WHT,HEADW,0,ang=70,min_q=1)
        m.add(lathe([(.030,-.004),(.028,.006),(.018,.012)],c,(0,1,0),m.n(12,5)),'paint',BRASS,HEADW,0,min_q=1)
def kettle(m):
    n=m.n(44,12); a=np.linspace(0,TAU,n,endpoint=False); G=[]
    for r,y in((.196,1.716),(.199,1.720),(.170,1.735),(.135,1.747)): G.append(np.stack([np.sin(a)*r*.92,y+a*0-.008*np.cos(a)*(r/.2),-.008+np.cos(a)*(r+.006)],1))
    for e in np.linspace(.40,1.50,m.n(8,3)): q=skull(a,e,.017+.004*np.sin((e-.4)/1.1*PI)); q[:,1]+=.018*ss(.5,1.5,e); G.append(q)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.003,0]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add(plate(P,outward(P,F,HC-[0,.08,0]),.0025,0,full=m.q<3),'paint',STL,HEADW,0,ang=48,wear=.4)
    if m.q<2:
        m.add(tube(G[1],.0034,n=6,closed=True),'paint',STL,HEADW,ang=70); 
        for i in range(m.n(14,6)): q=i/m.n(14,6)*TAU; c=skull(q,.50,.0195); m.add(dome(c,c-HC,.0050,.0035,6,2),'paint',BRASS,HEADW,min_q=0)
        L=np.array([skull(x,-.35-1.0*(1-abs(x)/1.5)**.6,.004) for x in np.linspace(-1.5,1.5,15)]); m.add(strap(gf(L,1,axis=0,mode='nearest'),nz2(L-HC),.012,.002),'leather',LEATH,HEADW,0,min_q=0)
def hood(m,col=(.5,.5,.5),team=1.,cape=True,tail=True,lay='cloth',off=0.):
    n=m.n(48,14); a=np.linspace(-PI,PI,n,endpoint=False); b=np.abs(a); lo=np.interp(b,[0,.60,.80,1.0,PI],[.36,.32,-.10,-.45,-.55]); G=[]
    for t in np.linspace(0,1,m.n(12,4)): e=lo+(1.5-lo)*t; q=skull(a,e,.0175+off+.010*np.sin(t*PI)*(off==0)+.0035*np.sin(a*5+e*4)); q[:,1]+=.022*t**2*(off==0); q[:,2]-=.035*ss(.2,1.,t)*np.maximum(0,-np.cos(a))**.5*(off==0); G.append(q)
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.004,-.004]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add(plate(P,outward(P,F,HC),.005,.012),lay,col,HEADW,team,ang=80,grime=.2)
    l=G[0]; m.add(tube(l,.0055 if off==0 else .003,n=m.n(7,4),closed=True),lay,col,HEADW,team,ang=80,min_q=1)
    if tail: L=smooth_line([(0,1.800,-.105),(0,1.800,-.150),(.006,1.760,-.182),(.010,1.690,-.192),(.012,1.625,-.190)],m.n(3,1)); t=np.linspace(0,1,len(L)); m.add(tube(L,np.interp(t,[0,.3,1],[.052,.030,.009]),np.interp(t,[0,.3,1],[.040,.026,.008]),m.n(12,5),up=(1,0,0)),'cloth',col,HEADW,team,ang=80)
    if lay=='cloth': aventail(m,'cloth',col,team,y1=1.425,rx=.232,rz=.150)
def surcoat(m,y1=.56,cross=WHT,col=(.5,.5,.5),team=1.,belt_y=1.0,off=.024,short=False,trim=None):
    cuirass(m,col,None,off,1.005,1.475,'cloth',trim or col); 
    for p in m.parts[-(3 if m.q else 3):]:
        pass
    skirt(m,1.020,y1,off-.002,.070,col,team,split_=2,folds=9,amp=.013,rows=10)
    if cross is None or m.q>2: return
    for sg in(1,-1):   # sewn on, before and behind
        o=off+.0052; k=m.n(12,4); ce=0 if sg>0 else PI; y=np.linspace(1.035,1.400,k); L=torso(np.full(k,ce),y,o+(.003 if m.q else 0)); N=np.tile([0,0,float(sg)],(k,1)); m.add(strap(L,N,.050,.0016),'cloth',cross,w_spine,0,ang=60); a=np.linspace(-.62,.62,m.n(11,5))+ce; L=torso(a,1.290,o+(.004 if m.q else .0006)); m.add(strap(L,nz2(np.c_[np.sin(a),a*0,np.cos(a)]),.050,.0016),'cloth',cross,w_spine,0,ang=60)
def _team(m,i0,team):
    for p in m.parts[i0:]:
        if LAY[p['L']]=='cloth': p['t']=team
def tight(P):
    """hose of mail lie close"""
    s=np.sign(P[:,0]); x0,z0=_lx(P[:,1]); dx=P[:,0]*s-x0; dz=P[:,2]-z0; r=np.hypot(dx,dz); g=np.minimum(r,LEG(np.arctan2(dx,dz),P[:,1])+.007); k=g/np.maximum(r,1e-6); return np.c_[s*(x0+dx*k),P[:,1],z0+dz*k]
def spaulders(m,lames=4,rondel=True):
    for i in range(lames if m.q<2 else 2):
        x=.135+.030*i*(1 if m.q<2 else 2); w=.040*(1 if m.q<2 else 1.8); a=np.linspace(-1.55+.06*i,1.55-.06*i,m.n(18,6)); of=.030-.0022*i; G=np.array([arm(1,a,x+d,of+o) for d,o in((-.004,-.002),(w*.4,.0015),(w*.92,0),(w,-.002))]) if m.q<2 else np.array([arm(1,a,x+d,of) for d in(0,w)]); P,F=grid(G); m.add(plate(P,outward(P,F,(x,1.45,-.066)),.0020,.008),'paint',STL,w_shoulder,0,ang=42,wear=.5,mirror=True,var=.06)
        if m.q==0:
            for q in(-1.1,1.1): c=arm(1,q,x+w*.6,of+.0012); m.add(dome(c,c-[x,1.45,-.066],.0046,.003,6,2),'paint',BRASS,w_shoulder,mirror=True)
def limb(m,s0,s1,fn,wt,prof,n=16,arc_=PI,lay='paint',col=STL,ctr=None,mirror=True):
    """a closed or open plate round a limb; prof: (place along it, distance off the skin)"""
    a=np.linspace(-arc_,arc_,m.n(n,6),endpoint=arc_<PI-1e-3); G=np.array([fn(a,s0+(s1-s0)*t,o) for t,o in prof]); P,F=grid(G,cu=arc_>=PI-1e-3); m.add(plate(P,outward(P,F,P.mean(0)),.002,.008),lay,col,wt,0,ang=45,wear=.45,mirror=mirror,grime=.2)
AR=lambda a,x,o:arm(1,a,x,o); LG=lambda a,y,o:leg(1,a,y,o)
def w_elbow(P): t=ss(.40,.49,np.abs(P[:,0])); W=np.zeros((len(P),NB)); L=P[:,0]>0; W[L,7]=1-t[L]; W[L,8]=t[L]; W[~L,11]=1-t[~L]; W[~L,12]=t[~L]; return W
def w_knee(P): t=ss(.60,.48,P[:,1]); W=np.zeros((len(P),NB)); L=P[:,0]>0; W[L,14]=1-t[L]; W[L,15]=t[L]; W[~L,18]=1-t[~L]; W[~L,19]=t[~L]; return W
def cops(m,elbow=True,knee=True,vamb=True,shin=True,foot_=True):
    one=lambda b:{b:1.}
    if elbow and m.q<3: limb(m,.375,.515,AR,w_elbow,[(0,.012),(.2,.016),(.5,.026),(.8,.016),(1,.012)] if m.q<2 else [(0,.014),(.5,.026),(1,.014)],14,2.1); 
    if elbow and m.q==0: c=arm(1,PI/2,.445,.026); m.add(dome(c+[0,0,.0],(0,.1,1),.026,.010,12,3),'paint',STL,w_elbow,mirror=True,ang=60,wear=.4)
    if vamb and m.q<3: limb(m,.505,.655,AR,{'lowerarm_l':1},[(0,.012),(.08,.0135),(.5,.0125),(.92,.0135),(1,.0165)] if m.q<2 else [(0,.013),(1,.015)],14)
    if knee: 
        limb(m,.600,.470,LG,w_knee,[(0,.012),(.2,.016),(.38,.024),(.5,.030),(.62,.024),(.8,.016),(1,.012)] if m.q<2 else [(0,.014),(.5,.030),(1,.014)],16,1.9)
        if m.q==0:
            c=leg(1,PI/2,.535,.016); m.add(plate(*(lambda P,F:(P,outward(P,F,(.09,.535,-.04))))(*grid(np.array([[c+[.004+.010*(1-(y*y)),y*.042,z*.034*(1-.35*abs(y))] for z in np.linspace(-1,1,5)] for y in np.linspace(-1,1,6)]))),.002,0),'paint',STL,w_knee,mirror=True,ang=50,wear=.4); m.add(dome(c+[.016,0,0],(1,0,0),.007,.004,8,2),'paint',BRASS,w_knee,mirror=True)
    if shin:
        W=lambda Q:calf(np.c_[Q[:,0],np.clip(Q[:,1],.16,.49),Q[:,2]]); limb(m,.485,.105,LG,W,[(0,.012),(.06,.0135),(.3,.0125),(.7,.0115),(.94,.0125),(1,.018)] if m.q<2 else [(0,.013),(.5,.012),(1,.015)],18)
        if m.q==0:
            for y in(.42,.30,.18): L=leg(1,np.linspace(PI*.55,PI*1.45,8),y,.0135); m.add(strap(L,nz2((L-[.0985,y,-.06])*[1,0,1]),.012,.0022),'leather',LEATH,W,0,mirror=True)
    if foot_:
        part(m,'boot','paint',STL,0,1300,grime=.35,fn=lambda P:P*[1,1,1]); part(m,'sole','leather',0x1c1410,0,300)
        if m.q==0:
            P,F,W,A=tunic('boot',0,'art-coat.js','g'); t=tree(P,np.c_[F,F[:,2]])
            wf=lambda Q:(lambda u:np.einsum('n,b->nb',1-u,np.eye(NB)[16])+np.einsum('n,b->nb',u,np.eye(NB)[17]))(ss(.0,.05,Q[:,2]))
            for z in np.linspace(.090,-.050,7):
                L=[];N=[]
                for q in np.linspace(-1.45,1.45,11):
                    d=np.array([np.sin(q),np.cos(q),0]); h=t.ray_cast(Vector(np.array([.092,.045,z])+d*.2),Vector(-d),.2)
                    if h[0] is not None: L.append(np.array(h[0])+d*.0012); N.append(d)
                if len(L)>5: m.add(strap(gf(np.array(L),.7,axis=0,mode='nearest'),np.array(N),.0235,.0034),'paint',STL,wf,0,mirror=True,ang=45,wear=.45)
def heater(m,face=(.5,.5,.5),team=1.,mark_=WHT,c=(.56,1.558,-.06)):
    """a curved board covered in painted hide, bound at the edge"""
    c=np.array(c); W,Zt,Zb,k=.275,.36,-.42,1.05; half=lambda z:np.where(z>.10,W,W*np.sqrt(np.maximum(0,1-((.10-z)/(.10-Zb))**1.75))); hy=lambda x:.030-k*x*x
    to=lambda x,z,o=0.:np.stack([c[0]+x,c[1]+hy(np.asarray(x))+o,c[2]+np.asarray(z)+0*x],-1); nz_,nx=m.n(16,6),m.n(11,5); z=Zt-(Zt-Zb)*np.linspace(0,1,nz_)**.92; X=np.linspace(-1,1,nx)
    top=lambda x:.018*np.cos(x/W*PI/2); 
    for o,l,col,t,s in((.012,'paint',face,team,1),(-.004,'leather',0x6b4a30,0,-1)):
        G=np.array([to(X*half(zz),np.full(nx,zz)+(top(X*W) if i==0 else 0),o) for i,zz in enumerate(z)]); P,F=grid(G); F=F if fnorm(P,F)[0][:,1].sum()*s>0 else F[:,::-1]; m.add((P,F),l,col,SHIELD,t,ang=60,uv=np.c_[P[:,0],P[:,2]],grime=.35)
    e=[(x,Zt+top(x)) for x in np.linspace(-W,W,m.n(12,5))]+[(half(zz),zz) for zz in np.linspace(Zt,Zb+.012,m.n(15,6))[1:]]+[(0,Zb)]+[(-half(zz),zz) for zz in np.linspace(Zb+.012,Zt,m.n(15,6))[:-1]]; e=np.array(e); m.add(tube(to(e[:,0],e[:,1],.004),.0095,.0105,m.n(8,4),closed=True,up=(0,1,0)),'leather',0x3e2718,SHIELD,0,ang=70,wear=.3)
    if m.q==0:
        for x,zz in e[::3]: r=np.hypot(x,zz); m.add(dome(to(x*(1-.020/max(r,.1)),zz*(1-.020/max(r,.1)),.0125),(0,1,0),.0050,.0035,6,2),'paint',BRASS,SHIELD)
    if m.q<3:
        fx=lambda P,F:F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; w=.030
        for poly in([(-w,Zt-.004),(w,Zt-.004),(w,Zb+.085),(0,Zb+.030),(-w,Zb+.085)],[(-half(.115)+.012,.085),(-half(.115)+.012,.145),(half(.115)-.012,.145),(half(.115)-.012,.085)]): P,F=flat(np.array(poly),lambda x,z:to(x,z,.0136),step=.05 if m.q==0 else .12); m.add((P,fx(P,F)),'paint',mark_,SHIELD,0,ang=85,uv=np.c_[P[:,0],P[:,2]],grime=.4,ao=.6)
    if m.q==0:
        for x in(-.10,.075): L=np.array([to(x,zz,-.006-.045*np.cos((zz-.03)/.075*PI/2)) for zz in np.linspace(-.045,.105,9)]); m.add(strap(L,np.tile([0,-1.,0],(9,1)),.030,.003),'leather',LEATH,SHIELD,0)
def longsword(m,L=.74,w=.026,guard=.105,grip=.105,col=0xc2c8cc,pommel=.024):
    T=HAND; X=(1,0,0); z0=.055; t=np.array([0,.5,.86,.95,1.]); ww=np.array([1,.80,.62,.36,.02])*w; R=[]
    for q,b in zip(t,ww): zz=z0+q*L; k=.0040*np.interp(q,[0,1],[1,.5]); R.append([(b,0,zz),(b*.45,k,zz),(b*.18,k*(.55 if q<.8 else 1),zz),(-b*.18,k*(.55 if q<.8 else 1),zz),(-b*.45,k,zz),(-b,0,zz),(-b*.45,-k,zz),(-b*.18,-k*(.55 if q<.8 else 1),zz),(b*.18,-k*(.55 if q<.8 else 1),zz),(b*.45,-k,zz)])
    P,F=grid(np.array(R),cu=True); m.add((P,outward(P,F,(0,0,.4))),'paint',col,T,0,ang=14,grime=.05,ao=.4)
    x=np.linspace(-guard,guard,m.n(9,3)); m.add(tube(np.c_[x,x*0,z0-.004+.012*(x/guard)**2],np.interp(np.abs(x),[0,guard],[.0085,.0065]),np.interp(np.abs(x),[0,guard],[.0075,.0075]),m.n(8,4),up=(0,1,0),shape=3),'paint',BRASS,T,0,ang=45,wear=.3)
    zz=np.linspace(-grip*.55,z0-.010,m.n(15,4)); m.add(tube(np.c_[zz*0,zz*0,zz],.0125+(.0009*np.cos(np.arange(len(zz))*PI) if m.q==0 else 0),.0105,m.n(10,4),up=X),'leather',0x3a2416,T,0,ang=70); m.add(lathe([(.0005,-.0125),(pommel*.75,-.0115),(pommel,-.005),(pommel,.005),(pommel*.75,.0115),(.0005,.0125)],(0,0,-grip*.55-pommel*.85),(0,1,0),m.n(16,6),up=(0,0,1)),'paint',BRASS,T,0,ang=40,wear=.3)
def swordbelt(m,y=.975,L=.66,s=-1):
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); Q=torso(a,y+.030*np.sin(a)*-s*1.,.040); m.add(strap(Q,np.stack([np.sin(a),a*0,np.cos(a)],1),.032,.0034,closed=True),'leather',0x4a2c1a,{'pelvis':.8,'spine_01':.2},0,ang=50,wear=.3); scabbard(m,x=-.232,L=L,col=0x3a2416,y=.955,z=-.02,w=.029,tilt=(-.05,-1,-.24))
    if m.q==0: c=torso(.0,y,.046); b=np.linspace(0,TAU,12,endpoint=False); m.add(tube(c+np.stack([np.sin(b)*.020,np.cos(b)*.019,b*0],1),.0028,n=6,closed=True,up=(0,0,1)),'paint',BRASS,{'pelvis':1}); L=np.array([c+[.024,0,0],c+[.030,-.05,.004],c+[.028,-.13,.014]]); m.add(strap(smooth_line(L,3),np.tile([0,0,1.],(7,1)),.028,.0028),'leather',0x4a2c1a,w_skirt,0)
def gauntlet_cuffs(m):
    if m.q<3: limb(m,.612,.690,AR,{'lowerarm_l':1},[(0,.026),(.5,.019),(1,.0125)],14)
def man_at_arms(q=0,cap=False):
    m=Man(q); mail(m,'long',lambda c:(c[:,1]>1.06)&(np.abs(c[:,0])<.115)&(c[:,1]<1.38),flat=lambda P:ss(.90,1.0,P[:,1])*ss(1.47,1.43,P[:,1]),n0=3400); part(m,'trou','mail',MAILC,0,900,cut=lambda c:(c[:,1]>.66)|(c[:,1]<.40),fn=tight); cops(m,foot_=True); i=len(m.parts); surcoat(m,y1=.62); _t(m,i); spaulders(m); swordbelt(m); aventail(m); greathelm(m) if cap else bascinet(m); heater(m); longsword(m)
    if cap: cloak(m,0xd9d0b8,0,y1=.60,off=.044)
    return m
def _t(m,i):
    for p in m.parts[i:]:
        if LAY[p['L']]=='cloth' and p['C'].ndim==1 and np.allclose(p['C'],.5): p['t']=1.
def knight(q=0):
    m=Man(q); mail(m,'long',lambda c:(c[:,1]>1.06)&(np.abs(c[:,0])<.115)&(c[:,1]<1.38),flat=lambda P:ss(.90,1.0,P[:,1])*ss(1.47,1.43,P[:,1]),n0=3000); part(m,'trou','mail',MAILC,0,900,cut=lambda c:(c[:,1]>.66)|(c[:,1]<.40),fn=tight); cops(m); i=len(m.parts); surcoat(m,y1=.66); _t(m,i); spaulders(m,5); swordbelt(m); aventail(m); greathelm(m); heater(m); lance(m); spurs(m); return m
def spurs(m):
    if m.q: return
    m.add(tube(np.array([[.060,.075,-.105],[.075,.075,-.140],[.092,.075,-.150],[.110,.075,-.140],[.125,.075,-.105]]),.0035,n=6),'paint',BRASS,{'foot_l':1},mirror=True); m.add(tube(np.array([[.092,.075,-.150],[.092,.083,-.185]]),.0035,n=6),'paint',BRASS,{'foot_l':1},mirror=True); c=np.array([.092,.085,-.192]); b=np.arange(12)/12*TAU; r=np.where(np.arange(12)%2,.008,.019); P,F=flat(np.c_[np.cos(b)*r,np.sin(b)*r],lambda x,z:np.stack([c[0]+0*x,c[1]+x,c[2]+z],-1)); m.add((np.vstack([P+[.001,0,0],P-[.001,0,0]]),np.vstack([F,F[:,::-1]+len(P)])),'paint',BRASS,{'foot_l':1},mirror=True)
def lance(m,L=1.95,B=.95):
    T=HAND; X=(1,0,0); z=np.array([-B,-.35,-.10,.02,.10,.6,1.3,L]); m.add(tube(np.c_[z*0,z*0,z],[.0165,.0215,.0170,.0170,.0245,.0215,.0170,.0125],n=m.n(10,4),up=X),'planks',0xd8b48a,T,1.*0,ang=60)
    if m.q<2:   # painted in a spiral
        t=np.linspace(0,1,m.n(70,24)); a=t*TAU*7; r=np.interp(t,[0,1],[.0245,.0135]); m.add(strap(np.c_[np.cos(a)*r,np.sin(a)*r,.14+t*(L-.22)],np.c_[np.cos(a),np.sin(a),a*0],.030,.0010),'paint',(.5,.5,.5),T,1.,ang=80,min_q=0)
    m.add(lathe([(.017,.070),(.030,.085),(.074,.155),(.078,.162),(.070,.160),(.024,.105)],(0,0,0),(0,0,1),m.n(18,6)),'paint',STL,T,0,ang=45,wear=.4); m.add(lathe([(.0135,L-.05),(.0155,L+.0),(.0110,L+.04),(.0200,L+.075),(.0130,L+.13),(.0006,L+.21)],(0,0,0),(0,0,1),m.n(8,4)),'paint',STL,T,0,ang=40,wear=.3)
    # a pennon
    n=m.n(14,4); u=np.linspace(0,1,n); G=[]
    for v in np.linspace(-1,1,m.n(5,2)): w=.085*(1-u*.88); G.append(np.c_[.014*np.sin(u*9+v)*u,-.018+v*w-.020*u,L-.14-u*.52])
    P,F=grid(np.array(G)); m.add((np.vstack([P,P]),np.vstack([F,F[:,::-1]+len(P)])),'cloth',(.5,.5,.5),T,1.,ang=80,ao=0); m.add((np.vstack([P*[1,.30,1]+[.0016,-.012,0],P*[1,.30,1]-[.0016,.012,0]]),np.vstack([F,F[:,::-1]+len(P)])) if 0 else (np.vstack([P,P]),np.vstack([F,F[:,::-1]+len(P)])),'cloth',(.5,.5,.5),T,1.,ang=80,ao=0,min_q=-1)
def gambeson(m,col=0xb09a70,kind='long',flat=None):
    """quilted linen, stitched in ridges"""
    under(m,kind,None,flat,col=lin(col),team=0,n0=5200); p=m.parts[-1]
    if m.q==0: P=p['P']; N=vnorm(P,p['F']); x=np.abs(P[:,0]); ar=(x>.21)&(P[:,1]>1.3); u=np.where(ar,np.arctan2(P[:,2]+.068,P[:,1]-1.455)*.055,np.arctan2(P[:,0],P[:,2]+.045)*.17); r=np.abs(np.sin(u/.030*PI)); p['P']=P+N*(.0055*r**.6-.002)[:,None]; p['C']=lin(col)*(.62+.38*np.clip(r*1.8,0,1))[:,None]
def longbowman(q=0):
    m=Man(q); gambeson(m,0xa08a62); part(m,'trou','cloth',0x4a4034,0,1300,cut=lambda c:c[:,1]>.68); boots(m,0x4a2f1c); rope_belt(m,LEATH,w=.036,off=.022); hood(m); quiver(m,0x6a4a2c); bow(m,.84,0x9a7442,False)
    if q<3: limb(m,.520,.640,AR,{'lowerarm_l':1},[(0,.016),(.5,.015),(1,.013)],12,PI,'leather',0x5a3420,mirror=False)
    if q<2: dagger(m)
    return m
def dagger(m,s=-1): scabbard(m,x=.195*s,L=.26,col=0x3a2416,y=.985,z=.055,w=.018,tilt=(.10*s,-1,.06)); hilt(m,.195*s,.985,.055,(.10*s,-1,.06),grip=0x5a3a22,g=.026,pom=.012,l=.095,wt={'pelvis':.8,'spine_01':.2})
def crossbowman(q=0):
    m=Man(q); gambeson(m,0xb8a47c,flat=lambda P:ss(.94,1.0,P[:,1])*ss(1.47,1.43,P[:,1])); part(m,'trou','cloth',0x5a3a2a,0,1300,cut=lambda c:c[:,1]>.68); boots(m,0x3e2a1a); i=len(m.parts); surcoat(m,y1=.76,cross=WHT,off=.030); _t(m,i); rope_belt(m,LEATH,w=.040,off=.036); aventail(m,'mail',MAILC); hood(m,MAILC,0.,tail=False,lay='mail',off=-.010); kettle(m); 
    wt={'pelvis':.8,'thigh_r':.2}; L=np.array([[-.215,.79,-.045],[-.222,.90,-.045],[-.215,.985,-.045]]); m.add(tube(L,[.052,.055,.060],[.030,.032,.036],m.n(12,5),up=(1,0,0),shape=3),'leather',0x5a3d24,wt,0,ang=50,min_q=2)
    if q==0: arrows(m,(-.215,.97,-.045),(0,1,0),7,wt,.040,.020,.09); dagger(m,1)
    xbow(m); return m
def xbow(m):
    T=HAND; X=(1,0,0); z=np.array([-.36,-.30,-.18,-.05,.08,.20,.34,.44]); m.add(tube(np.c_[z*0,np.interp(z,[-.36,-.1,.44],[-.030,-.004,.0]),z],[.020,.021,.019,.021,.024,.024,.022,.018],[.030,.032,.024,.022,.026,.027,.024,.018],m.n(10,4),up=X,shape=3),'planks',0x8a5c38,T,0,ang=50,wear=.25)
    x=np.linspace(-1,1,m.n(17,6)); L=np.c_[x*.345,np.full(len(x),.014),.405-.085*np.abs(x)**1.8]; m.add(tube(L,np.interp(np.abs(x),[0,1],[.0085,.0050]),np.interp(np.abs(x),[0,1],[.0190,.0090]),m.n(8,4),up=(0,0,1),shape=3),'paint',0x70767b,T,0,ang=45,wear=.4)
    for s in(1,-1): m.add(tube(np.array([[s*.340,.020,.322],[0,.030,.155]]),.0026,n=4,up=(0,1,0)),'none',(.42,.38,.30),T,0,ao=0)
    if m.q<2:
        b=np.linspace(0,PI,9); m.add(tube(np.c_[np.cos(b)*.036,b*0,.445+np.sin(b)*.062],.0045,n=6,up=(0,1,0)),'paint',0x70767b,T); m.add(lathe([(.0005,-.012),(.016,-.012),(.016,.012),(.0005,.012)],(0,.024,.152),(1,0,0),10),'none',(.40,.34,.22),T,ang=40)
        m.add(tube(smooth_line([(0,-.022,.12),(0,-.045,.06),(0,-.052,-.05),(0,-.046,-.17)],3),.0045,n=6,up=X),'paint',0x70767b,T); m.add(tube(np.array([[0,.032,.17],[0,.032,.46]]),.0052,n=6,up=X),'planks',0xc9a878,T); m.add(lathe([(.0052,.455),(.0095,.47),(.0005,.52)],(0,.032,0),(0,0,1),6),'paint',IRON,T,ang=30)
        for z in(.355,.39): 
            for s in(1,-1): m.add(tube(np.array([[-.026,.020*s,z-.012*s],[.026,.020*s,z+.012*s]]),.0045,n=5),'cloth',(.36,.31,.22),T,0,min_q=0)
def crewman(q=0): m=Man(q); gambeson(m,0xb8a47c); part(m,'trou','cloth',0x6a5d4a,0,1300,cut=lambda c:c[:,1]>.68); boots(m,0x4a3a2a); rope_belt(m,LEATH,off=.022); hood(m); return m
def captain(q=0): return man_at_arms(q,True)
