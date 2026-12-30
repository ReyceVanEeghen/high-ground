from rome import *; from cloth import *
BZ=0xb98a45; BZ2=0x8a6230; LIN=0xd6cab0; IRON=0x8d9399
COL=[dict(a=0x24608f,t=0xe9dfc4,cr=0xd8ccb2,cr2=0x274a78),dict(a=0x9e2b22,t=0xe0b24c,cr=0x8a1f18,cr2=0x2a1614),dict(a=0x7d3a72,t=0xe6b84a)]
# ---------- the Corinthian helmet: one sheet of bronze, eyes cut like almonds
def HR(a,y,off=0.):
    a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float)); t=np.clip((y-1.735)/.165,0,1); k=np.sqrt(np.maximum(0,1-t*t)); lo=np.clip((1.735-y)/.17,0,1); c=np.cos(a); f=np.maximum(0,c); b=np.maximum(0,-c); rx=(.1120-.006*lo+.010*lo**3)*k+off; rz=(.1390+.030*lo*lo*b*b+.012*lo*f)*k+off; 
    # drawn in at the nape and out again at the hem
    pinch=-.010*np.exp(-((y-1.640)/.030)**2)*b**.5; rx=rx+pinch; rz=rz+pinch
    return np.stack([np.sin(a)*rx,y+off*t,-.012+np.cos(a)*rz],-1)
def corinth(m,met=BZ,trim=BZ2,crest=None):
    H=HEADW; e0,e1=.085,.66; kf,kn,kb=m.n(8,2),m.n(3,1) if m.q<2 else 1,m.n(17,5); af=np.linspace(e0,e1,kf+1); an=np.linspace(0,e0,kn+1); ab=np.linspace(e1,PI,kb+1); L=[]
    u=lambda a:(np.abs(a)-e0)/(e1-e0)
    brow=lambda a:np.where(np.abs(a)<e0,1.7255,np.where(np.abs(a)<e1,1.7255+.0125*np.sin(np.clip(u(a),0,1)*PI*.88),1.7255+.0125*np.sin(.88*PI)*np.exp(-np.maximum(0,np.abs(a)-e1)*6)))
    low=lambda a:1.7255+.0125*np.sin(.88*PI)-(.0465)*np.clip(1-u(a),0,1)**.55-.006*np.sin(np.clip(u(a),0,1)*PI)
    hem=lambda a:np.interp(np.abs(a),[e1,.95,1.25,1.65,2.3,PI],[1.572,1.592,1.602,1.590,1.566,1.558]); chin=lambda a:1.538+.034*np.clip(u(a),0,1)**1.3
    A=np.concatenate([an,af[1:],ab[1:]]); nr=m.n(9,4); ph=np.linspace(0,1,nr)
    def dome(s):
        G=[]
        for i,p in enumerate(ph): yb=brow(A); q=PI/2*p; y=yb+(1.8985-yb)*np.sin(q); G.append(HR(s*A,y))
        P,F=grid(np.array(G)); return P,F if s<0 else F
    for s in(1,-1):
        L.append(dome(s))
        r=np.linspace(0,1,m.n(5,2)); L.append(grid(np.array([HR(s*an,1.632+.010*(an/e0)+(brow(an)-1.632-.010*(an/e0))*t,.0035*(1-t)) for t in r])))                  # nose guard
        r=np.linspace(0,1,m.n(8,3)); C=np.array([HR(s*af,chin(af)+(low(af)-chin(af))*t) for t in r]); L.append(grid(C))                                                # cheek
        S=np.array([HR(s*ab,hem(ab)+(brow(ab)-hem(ab))*t) for t in r]); S[:,0]=C[:,-1]; S[-1]=HR(s*ab,brow(ab)); L.append(grid(S))
    for i,(P,F) in enumerate(L): L[i]=(P,outward(P,F,np.array([0,1.70,-.012])))
    P,F=weld(L,4e-4)
    if m.q==0: # worked from behind: a ridge over each eye, running back
        a=np.arctan2(P[:,0],P[:,2]+.012); N=vnorm(P,F); h=brow(a); P=P+N*(.0034*np.exp(-((P[:,1]-h-.016-.010*np.sin(np.clip(np.abs(a)/1.6,0,1)*PI))/.0060)**2)*ss(2.0,1.3,np.abs(a))*ss(.02,.12,np.abs(a)))[:,None]
    m.add(plate(P,F,.0028,.012,full=m.q<2),'paint',met,H,0,ang=50,wear=.35,grime=.16,var=0)
    if m.q==0:
        N=vnorm(P,F)
        for w in rims(F):
            if len(w)>7: l=P[w]+N[w]*.0002; m.add(tube(l,.0026,.0026,6,closed=True),'paint',trim,H,ang=70)
        for s in(1,-1):   # a line of pricked dots round the edge would be lost in play: two chased lines do
            a=np.linspace(1.0,PI-.05,20); m.add(tube(HR(s*a,hem(a)+.016,.0006),.0013,.0011,4),'paint',trim,H,ang=80)
    if crest: plume(m,crest)
def plume(m,o,y0=1.735,back=2.15,front=-.70):
    H=HEADW; ac=o.get('across'); n=m.n(38,11); a=np.linspace(-1.25,1.25,n) if ac else np.linspace(front,back,n); 
    if ac: d=np.stack([np.sin(a),np.cos(a),a*0],1); B=np.stack([np.sin(a)*.112,1.735+np.cos(a)*.165,a*0-.012],1); sd=np.array([0,0,1.])
    else: d=np.stack([a*0,np.cos(a),-np.sin(a)],1); B=np.stack([a*0,1.735+np.cos(a)*.165*(np.cos(a)>0)+np.minimum(0,np.cos(a))*.10,-.012-np.sin(a)*np.where(a>0,.141,.141)],1); sd=np.array([1.,0,0])
    B=B+d*.013; d=nz2(d); m.add(tube(B-d*.007,.0085,.0070,m.n(8,4),up=sd,shape=4),'paint',BZ2,H,ang=45,wear=.2)
    t=np.linspace(0,1,n); h=o.get('h',.120)*(.60+.40*np.sin(np.clip(t*.96+.06,0,1)*PI)); q=m.n(5,2); 
    c=lin(o['col']); c2=lin(o.get('col2',o['col'])); band=(np.floor(t*n/ (3.2 if m.q==0 else 1.2)).astype(int)%4<1)[:,None]*1.; C=c*(1-band)+c2*band
    for s in(1,-1):
        G=[]; K=[]
        for k in range(q+2):
            v=min(1,k/q); w=(.0075+.0125*v**.6)*(1 if k<q else .72 if k==q else .05); j=rng.normal(0,.0028,n)*(m.q==0)*(k>=q); G.append(B+d*(h*v*(1.03 if k>q else 1)+j)[:,None]+sd*(s*(w+.0014*np.sin(np.arange(n)*2.4+k)*(m.q==0)))[:,None]); K.append(C*(.62+.38*v))
        P,F=grid(np.array(G)); nn=fnorm(P,F)[0]; F=F if (nn@sd).sum()*s>0 else F[:,::-1]; m.add((P,F),'thatch',np.concatenate(K),H,0,ang=80,uv=np.c_[np.tile(t*.5,q+2),np.repeat(np.linspace(0,.12,q+2),n)],grime=.10)
def nz2(d): return d/np.linalg.norm(d,axis=1,keepdims=True)
# ---------- body armour
def MUSC(a,y):
    a=(a+PI)%TAU-PI; f=np.maximum(0,np.cos(a)); b=np.maximum(0,-np.cos(a)); x=np.sin(a); g=lambda u,s:np.exp(-(u/s)**2); d=0*x
    for s in(1,-1): d=d+.021*g(x-s*.40,.30)*g(y-1.335,.050)*f+.012*g(x-s*.42,.26)*g(y-1.345,.070)*b
    d=d-.010*g(x,.06)*g(y-1.24,.17)*f-.007*g(x,.07)*g(y-1.22,.20)*b+.010*g(y-1.180,.030)*g(x,.40)*f-.009*g(y-1.232,.017)*g(np.abs(x)-.32,.26)*f
    for y0 in(1.140,1.090):
        for s in(1,-1): d=d+.0085*g(x-s*.17,.12)*g(y-y0,.021)*f
    return d-.006*g(y-1.030,.02)*0
def neckline(a,front=.105,back=.055,side=.0):
    """how far below the collar the top edge runs"""
    c=np.cos(a); return np.where(c>0,front*np.abs(c)**1.6,back*np.abs(c)**1.6)
def cuirass(m,met=BZ,shape=MUSC,off=.017,y0=1.000,top=1.468,lay='paint',trim=BZ2,armhole=True):
    """two sheets, breast and back, hinged at the side"""
    na,nv=m.n(26,6),m.n(20,5)
    for a0,a1 in((-PI/2,PI/2),(PI/2,3*PI/2)):
        a=np.linspace(a0,a1,na); c=np.abs(np.cos(a)); sn=np.abs(np.sin(a)); e=np.interp(sn,[0,.62,.80,.93,1.],[0,0,.045,.110,.145]) if armhole else 0*a; yt=top-neckline(a,.080,.022)*(sn<.50)*(1-(sn/.50)**3)-e; G=[]
        for t in np.linspace(0,1,nv): y=y0+(yt-y0)*t+(-.030*np.maximum(0,np.cos(a))**2*(1-t)**3 if shape is MUSC else 0); G.append(torso(a,y,off+.006*(1-t)**6*1.5+(shape(a,y) if shape is not None else 0)))
        P,F=grid(np.array(G)); F=outward(P,F,(0,1.2,-.035)); m.add(plate(P,F,.0025,.012),lay,met,w_spine,0,ang=50,wear=.35,grime=.14,var=0)
        if m.q==0:
            for w in rims(F): m.add(tube(P[w],.0032,.0032,6,closed=True),'paint' if lay=='paint' else lay,trim,w_spine,ang=70)
    if m.q==0:
        for s in(1,-1):
            for y in(1.10,1.20): c=torso(s*PI/2,y,off+.004); m.add(tube(np.array([c-[0,.018,0],c+[0,.018,0]]),.0052,n=8,up=(0,0,1)),'paint',trim,w_spine)
    for s in(1,-1): shoulder_strap(m,s,.098,.052,met if lay=='paint' else trim,lay)
def shoulder_strap(m,s,x,w,col,lay='paint',off=.018,a0=-.86,a1=.86,ends=None,t=.0035):
    """over the shoulder from back to breast"""
    L=[];N=[]; tr=TB
    for q in np.linspace(a0,a1,m.n(15,6)):
        d=np.array([0,np.cos(q*1.35),np.sin(q*1.35)]); o=(s*x,1.36,-.052); h=cast(tr,o,d,.4) or .13; L.append(np.array(o)+d*(h+off)); N.append(d)
    L=gf(np.array(L),1.0*m.k,axis=0,mode='nearest'); m.add(strap(L,np.array(N),w,t),lay,col,{'spine_03':1.},0,ang=45,wear=.3); return L,np.array(N)
def linothorax(m,c,lin_=LIN):
    """layers of linen glued stiff: a tube laced at the side, flaps over the shoulders, two rows of feathers below"""
    na=m.n(40,12); a=np.linspace(0,TAU,na,endpoint=False); prof=[(1.000,.022),(1.04,.019),(1.12,.018),(1.22,.019),(1.30,.020),(1.352,.021)] if m.q<2 else [(1.0,.022),(1.18,.019),(1.352,.021)]
    G=np.array([torso(a,y+(0 if y<1.33 else np.interp(np.abs(np.sin(a)),[0,.35,.62,.82,1.],[.055,.075,.092,.020,-.030])*np.where(np.cos(a)<0,1.10,1.)),o) for y,o in prof]); P,F=grid(G,cu=True); F=outward(P,F,(0,1.18,-.035)); m.add(plate(P,F,.006,.010),'cloth',lin_,w_spine,0,ang=60,grime=.3,uv=None)
    if m.q<2:
        for y,w,col in((1.013,.018,c['a']),(1.300,.014,c['a']),(1.034,.006,0xb08a3a)): L=torso(a,y,.0215+(.001 if w<.01 else 0)); N=np.stack([np.sin(a),a*0,np.cos(a)],1); m.add(strap(L,N,w,.0016,closed=True),'cloth',col,w_spine,0,ang=60)
        if m.q==0: # scales sewn on at the waist, bronze
            for r in range(3):
                n=42; b=(np.arange(n)+.5*(r%2))/n*TAU
                for q in b:
                    y=1.150-r*.022; p=torso(q,y,.0225+.0010*(3-r)); d=np.array([np.sin(q),0,np.cos(q)]); t=np.cross([0,1,0],d); G=np.array([p+t*x*.0115+np.array([0,1,0])*z+d*h for x,z,h in((-1,.010,-.001),(1,.010,-.001),(.95,-.006,.0025),(0,-.017,.0030),(-.95,-.006,.0025))]); m.parts.append(None); m.parts.pop(); m._sc=getattr(m,'_sc',[]); m._sc.append(G)
            V=np.concatenate(m._sc); F=np.concatenate([np.array([[0,3,2,1],[0,4,3,3]])+5*i for i in range(len(m._sc))]); nn=fnorm(V,F)[0]; F=F if (nn*(V[F].mean(1)-[0,1.13,-.035])).sum()>0 else F[:,::-1]; m.add((V,F),'paint',BZ,w_spine,0,ang=30,wear=0,ao=.8)
    for s in(1,-1):
        L,N=shoulder_strap(m,s,.092,.082,lin_,'cloth',off=.027,a0=-1.05,a1=1.02,t=.006)
        if m.q==0:
            S=nz2(np.cross(N,np.gradient(L,axis=0)))
            for e in(1,-1): m.add(strap(L+S*e*.034+N*.0062,N,.006,.0012),'cloth',c['a'],{'spine_03':1.},0,ang=60)
            p=L[-1]+N[-1]*.008-np.gradient(L,axis=0)[-1]*.7; m.add(dome(p,N[-1],.011,.006,10,3),'paint',BZ,{'spine_03':1.},ang=60); k=np.array([0,1.262,torso(0,1.262,.030)[2]]); m.add(tube(smooth_line([p,(p+k)/2+[0,-.006,.012],k],3),.0024,n=5),'leather',LEATH,{'spine_03':.6,'spine_02':.4},ang=70)
def pteryges(m,c,col,tip,lay='cloth',y0=1.012,rows=((.026,.190,0.),(.034,.150,.5)),n=21,w=.043,fringe=True):
    for ri,(off,l,ph) in enumerate(rows):
        if m.q>1 and ri: continue
        k=[n,n,12,8][m.q]
        for i in range(k):
            a=(i+ph)/k*TAU; ww=w*n/k; q=m.n(6,3); ys=np.linspace(0,l,q); p=torso(a,y0,off); hip=max(0,float(TORSO(a,.90)-TORSO(a,y0))); d=np.array([np.sin(a),0,np.cos(a)]); L=np.array([p+d*(hip*ss(0,.12,t)+.010*t/l)-np.array([0,t,0]) for t in ys]); N=np.tile(nz(d+[0,.12,0]),(q,1)); m.add(strap(L,N,ww,.0032),lay,col if ri else col*.0+lin(col)*.90 if 0 else col,w_skirt,0,ang=50,grime=.3,var=.10)
            if m.q==0:
                m.add(strap(L[-2:]*[1,1,1]+N[-2:]*.0034,N[-2:],ww*.98,.0010),'cloth',tip,w_skirt,0,ang=50)
                if fringe:
                    t_=np.cross([0,1,0],d)
                    V=[];G=[]
                    for j in range(5): x=(j/4-.5)*ww*.8; o=L[-1]+t_*x; V+= [o+N[0]*.002-t_*.003,o+N[0]*.002+t_*.003,o+N[0]*.004-np.array([0,.018,0])]; G.append([3*j,3*j+1,3*j+2,3*j+2])
                    V=np.array(V);G=np.array(G); nn=fnorm(V,G)[0]; G=G if (nn@d).sum()>0 else G[:,[1,0,2,2]]; m.add((V,G),'cloth',tip,w_skirt,0,ang=80,ao=0)
def greaves(m,met=BZ,trim=BZ2,y0=.112,y1=.500,knee=True,off=.0075):
    """sprung round the calf, beaten to its muscles, a cap for the knee"""
    na,nv=m.n(20,6),m.n(16,4); w=2.30; a=np.linspace(-1,1,na); G=[]
    for t in np.linspace(0,1,nv):
        y=y0+(y1-y0)*t; b=a*w*np.interp(t,[0,.15,.8,1],[.80,1.,1.,.62]); yy=y+(.050*np.cos(a*PI/2)**2*ss(.75,1,t) if knee else 0)-.020*np.cos(a*PI/2)**2*(1-t)**4; o=off+.0040*np.exp(-((t-.60)/.22)**2)*np.maximum(0,np.cos(b*2.05+.2))+.0035*np.exp(-(b/.20)**2)*ss(.95,.6,t)*ss(0,.1,t)+(.0165*np.exp(-((yy-.505)/.036)**2)*np.exp(-(b/.62)**2) if knee else 0); G.append(leg(1,b,yy,o))
    P,F=grid(np.array(G)); F=outward(P,F,(.0985,.3,-.055)); W=lambda Q:calf(np.c_[Q[:,0],np.clip(Q[:,1],.16,.50),Q[:,2]]); m.add(plate(P,F,.0020,.010),'paint',met,W,0,ang=55,wear=.35,mirror=True,grime=.3,var=0)
    if m.q==0:
        for w_ in rims(F): m.add(tube(P[w_],.0024,.0024,5,closed=True),'paint',trim,W,ang=70,mirror=True)
def sandals(m,col=0x5a3520,shin=False): caligae(m,col,shin)
# ---------- the shield: a bowl of poplar under bronze
def aspis(m,face,mark_,dev,R=.455,d=.105,rim=BZ,c=(.535,1.505,-.110)):
    c=np.array(c); T=SHIELD; n=m.n(48,12); h=lambda r:np.where(r>.90*R,0,d*np.sqrt(np.maximum(0,1-(np.minimum(r,.9*R)/(.90*R))**2.4))); up=np.array([0,1.,0])
    def to(x,z,o=.0): r=np.hypot(x,z); return np.stack([c[0]+x,c[1]+h(r)+o,c[2]+z],-1)
    a=np.arange(n)/n*TAU; rr=np.array([.02,.2,.42,.62,.76,.85,.893])*R if m.q<2 else np.array([.02,.5,.80,.893])*R; G=np.array([to(np.sin(a)*r,np.cos(a)*r,.012) for r in rr]); P,F=grid(G,cu=True); F=np.vstack([F,[[j,(j+1)%n,(n//2),(n//2)] for j in range(0)]]) if 0 else F; P=np.vstack([P,to(0.,0.,.012)[None]]); F=np.vstack([F,[[j,(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); fix=lambda P,F,s=1:F if fnorm(P,F)[0][:,1].sum()*s>0 else F[:,::-1]
    m.add((P,fix(P,F)),'paint',face,T,0,ang=60,uv=np.c_[P[:,0],P[:,2]],grime=.35)
    G=np.array([to(np.sin(a)*r*R,np.cos(a)*r*R,o) for r,o in((.885,.010),(.900,.0165),(.930,.0150),(.970,.0130),(.993,.0090),(1.,.002),(.990,-.005),(.94,-.004))]); P,F=grid(G,cu=True); m.add((P,outward(P,F,c+[0,0,0]) if 0 else F if _rim_ok(P,F,c,R) else F[:,::-1]),'paint',rim,T,0,ang=50,wear=.3,grime=.25)
    if m.q==0:
        for r in(.912,.955): m.add(tube(to(np.sin(a)*r*R,np.cos(a)*r*R,.0150),.0020,n=5,closed=True,up=up),'paint',BZ2,T,ang=70)
    # inside: boards, arm band of bronze, a cord to hold
    G=np.array([to(np.sin(a)*r,np.cos(a)*r,-.002) for r in rr[1:]]+[to(np.sin(a)*R*.95,np.cos(a)*R*.95,-.004)]); P,F=grid(G,cu=True); P=np.vstack([P,to(0.,0.,-.002)[None]]); F=np.vstack([F,[[j,(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); nn=fnorm(P,F)[0]; m.add((P,F if nn[:,1].sum()<0 else F[:,::-1]),'leather' if m.q else 'planks',0x7a4c2c,T,0,ang=60,uv=np.c_[P[:,0],P[:,2]],grime=.2)
    if m.q==0:
        z=np.linspace(-.40,.40,13); L=to(z*0,z,-.004); m.add(strap(L,np.tile([0,-1.,0],(13,1)),.040,.0025),'paint',BZ,T,ang=50); b=np.linspace(-PI/2,PI/2,9); q=np.array([[c[0],c[1]+d-.005-np.cos(x)*.115,c[2]+.112+np.sin(x)*.068] for x in b]); m.add(strap(q,np.array([[0,-np.cos(x),np.sin(x)] for x in b]),.075,.003),'paint',BZ,T,ang=50)
        L=smooth_line([to(R*.80,.10,-.004),to(R*.74,0,-.045),to(R*.80,-.10,-.004)],4); m.add(tube(L,.0060,n=6),'cloth',0x9e2b22,T,ang=70); b=np.arange(16)/16*TAU; k=np.stack([to(np.sin(x)*R*.78,np.cos(x)*R*.78,-.010-.014*np.abs(np.sin(x*4))) for x in np.linspace(0,TAU,40,endpoint=False)]); m.add(tube(k,.0032,n=5,closed=True),'cloth',0xb9a37a,T,ang=80)
    if m.q<3:
        st=.055 if m.q==0 else .14; 
        def fig(poly,col=mark_,o=.0135): P,F=flat(np.array(poly),lambda x,z:to(x,z,o),step=st); m.add((P,fix(P,F)),'paint',col,T,0,ang=85,uv=np.c_[P[:,0],P[:,2]],grime=.4,ao=.6)
        dev(fig,R,m)
        b=np.arange(m.n(48,14))/m.n(48,14)*TAU; ro,ri=.800*R,.765*R; G=np.array([to(np.sin(b)*r,np.cos(b)*r,.0138) for r in(ri,ro)]); P,F=grid(G,cu=True); m.add((P,fix(P,F)),'paint',mark_,T,0,ang=85,grime=.4,ao=.6)
def _rim_ok(P,F,c,R):
    nn,_=fnorm(P,F); q=P[F].mean(1)-c; q[:,1]=0; s=np.linalg.norm(q,axis=1); k=s>.985*R; return (nn[k]*q[k]).sum()>0
def lam(fig,R,m): w=.040; h=.265; b=.225; fig([(0,h+.03),(w*.95,h+.03),(b+w,-.225),(b+w*1.25,-.250),(b-w*1.25,-.250),(b-w*.9,-.225),(.0,h-.085),(-b+w*.9,-.225),(-b+w*1.25,-.250),(-b-w*1.25,-.250),(-b-w,-.225),(-w*.95,h+.03)])
def sun(fig,R,m):
    for i in range(16): a=i/16*TAU; l=.205 if i%2 else .300; u=np.array([np.sin(a),np.cos(a)]); v=np.array([u[1],-u[0]]); fig([u*.075+v*.0165,u*l*.6+v*.0095,u*l,u*l*.6-v*.0095,u*.075-v*.0165])
    b=np.arange(20)/20*TAU; fig(np.c_[np.sin(b),np.cos(b)]*.064,o=.0145); fig(np.c_[np.sin(b),np.cos(b)]*.030,col=0xd6a43c,o=.0155)
def owl(fig,R,m):
    b=np.arange(28)/28*TAU; disc=lambda x,z,r,c,o:fig(np.c_[x+np.sin(b)*r,z+np.cos(b)*r],col=c,o=o); body=smooth_line([(0,.255,0),(.11,.245,0),(.150,.180,0),(.125,.10,0),(.150,-.02,0),(.105,-.16,0),(.045,-.215,0),(0,-.265,0),(-.045,-.215,0),(-.105,-.16,0),(-.150,-.02,0),(-.125,.10,0),(-.150,.180,0),(-.11,.245,0)],3,True)[:,:2]; fig(body)
    for s in(1,-1): disc(s*.062,.165,.052,0x2a3b52,.0145); disc(s*.062,.165,.036,0xe9dfc4,.0155); disc(s*.062,.165,.016,0x1a1a1a,.0165)
    fig([(0,.135),(.018,.110),(0,.070),(-.018,.110)],col=0xd6a43c,o=.0165)
def spear(m,L=1.42,B=.78,wood=0x7a5432,head=.285,butt=True,apple=False,col=IRON,grip=True):
    T=HAND; X=(1,0,0); m.add(tube(np.array([[0,0,-B],[0,0,-B*.3],[0,0,L*.45],[0,0,L]]),[.0130,.0138,.0132,.0105],n=m.n(8,4),up=X),'planks',wood,T,0,ang=60,uv=None)
    z=np.array([-.075,-.055,.015,.055,.085,.130,.180,.235,head]); w=np.array([.0145,.0142,.0118,.0130,.0265,.0300,.0225,.0120,.0006]); t=np.array([.0145,.0142,.0118,.0085,.0070,.0064,.0055,.0042,.0006]); R=[]
    for zz,a,b in zip(z,w,t):
        q=np.arange(8)/8*TAU; e=1. if zz<.03 else 1.; R.append(np.stack([np.sign(np.cos(q))*np.abs(np.cos(q))**(1. if zz<.05 else 1.3)*a,np.sin(q)*b,np.full(8,L+zz)],1))
    P,F=grid(np.array(R),cu=True); m.add((P,outward(P,F,(0,0,L+.1))),'paint',col,T,0,ang=26,wear=.2,grime=.08)
    if butt and not apple: m.add(lathe([(.0165,.075),(.0170,.030),(.0140,-.010),(.0155,-.022),(.0125,-.040),(.0085,-.12),(.0008,-.195)],(0,0,-B),(0,0,1),m.n(8,4)),'paint',BZ2,T,0,ang=40,wear=.3)
    if apple: m.add(lathe([(.0160,.03),(.018,.0),(.0290,-.018),(.0315,-.036),(.0240,-.056),(.006,-.070),(.0005,-.072)],(0,0,-B),(0,0,1),m.n(12,5)),'paint',0xd9a63c,T,0,ang=60,wear=.2)
    if grip and m.q==0: z=np.linspace(-.095,.095,25); m.add(tube(np.c_[z*0,z*0,z],.0152+.0009*np.cos(np.arange(25)*PI),n=8,up=X),'leather',LEATH,T,ang=70)
def xiphos(m,col=0x4a2c1a): scabbard(m,x=.205,L=.50,col=col,y=1.02,z=-.02,w=.027,tilt=(.06,-1,-.22))
def hilt(m,x=.205,y=1.02,z=-.02,tilt=(.06,-1,-.22),grip=0xcdbb94,g=.042,pom=.017,wt={'pelvis':.8,'spine_01':.2},l=.105,metal=BRASS):
    if m.q>1: return
    d=-nz(tilt); a=np.array([x,y,z]); m.add(tube(np.array([a+d*.004,a+d*.014]),.0075,g,8,up=(1,0,0),shape=3),'paint',metal,wt); m.add(tube(a+d*np.linspace(.014,l,7)[:,None],[.0085,.0095,.0105,.0105,.0100,.009,.0095],n=7),'none' if grip==0xcdbb94 else 'leather',grip,wt); m.add(dome(a+d*(l-.004),d,pom,.016,9,3),'paint',metal,wt,ang=60); m.add(dome(a+d*(l-.002),-d,pom,.006,9,2),'paint',metal,wt,ang=60)
def hoplite(q=0,v=0,cap=False):
    c=COL[v]; m=Man(q); under(m,'short',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.115)&(c[:,1]<1.36),flat=lambda P:ss(.80,.93,P[:,1])); bare_legs(m); sandals(m)
    if v: cuirass(m); pteryges(m,c,0x7a4226,0xd9a63c,'leather'); cloak(m,c['a'],0,y1=.50,trim=None,off=.034)
    elif cap: cuirass(m); pteryges(m,c,LIN,c['a']); cloak(m,c['a'],0,y1=.50,trim=0xc79a4c,off=.034)
    else: linothorax(m,c); pteryges(m,c,LIN,c['a'])
    greaves(m,0xc79a55 if not v else BZ); loop_strap(m,(.030,1.245,-.045),(-.115,.27,0),.022,.036,col=LEATH); xiphos(m); hilt(m)
    corinth(m,crest=dict(col=c['cr2'] if cap else c['cr'],col2=c['cr'] if cap else c['cr2'],across=cap)); aspis(m,0xb03a28 if v else c['t'],0xe8dcbc if v else 0x23557f,lam if v else owl if cap else sun); spear(m); return m
def spartan(q=0): return hoplite(q,1)
def rope_belt(m,col,y=1.015,w=.034,lay='leather',off=.019,buckle=BRASS,tail=0):
    n=m.n(36,10); a=np.linspace(0,TAU,n,endpoint=False); L=torso(a,y,off); N=np.stack([np.sin(a),a*0,np.cos(a)],1); wt={'pelvis':.55,'spine_01':.45}; m.add(strap(L,N,w,.0032,closed=True),lay,col,wt,0,ang=50,wear=.2)
    if m.q==0 and buckle: c=torso(0,y,off+.005); b=np.linspace(0,TAU,12,endpoint=False); m.add(tube(c+np.stack([np.sin(b)*.019,np.cos(b)*(w/2+.003),b*0],1),.0027,n=6,closed=True,up=(0,0,1)),'paint',buckle,wt,ang=60); m.add(tube(np.array([c-[.016,0,0],c+[.018,0,.002]]),.0018,n=5),'paint',buckle,wt)
    if tail and m.q<2:
        for k in range(tail):
            x=.012+k*.026-.013*(tail-1); ys=np.linspace(y-.01,y-.22-.02*k,7); z=np.array([torso(0,max(yy,.90),off+.006)[2] for yy in ys])+np.interp(ys,[.78,.90,1.],[.050,.034,.002]); m.add(strap(np.stack([np.full(7,x),ys,z],1),np.tile([0,0,1.],(7,1)),w*.62,.0025),lay,col,w_skirt,0,ang=50)
def tiara(m,col=0xa88a4e,band=0x7d3a72):
    """the soft Persian cap, wound round jaw and neck"""
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); G=[]
    for e in np.linspace(.25,1.52,m.n(12,4)):
        t=(e-.25)/1.27; w=.004*np.sin(a*3+e*9)+.003*np.sin(a*7+e*5); q=skull(a,e,.016+.012*np.sin(t*PI)+w); q[:,1]+=.050*t**2; q[:,2]-=.030*t**2; G.append(q)
    P,F=grid(np.array(G),cu=True); m.add((P,outward(P,F,HC)),'cloth',col,HEADW,0,ang=80,grime=.25)
    L=np.array([[0,1.858,-.040],[.004,1.880,-.075],[.012,1.872,-.115],[.020,1.832,-.140],[.024,1.795,-.142]]); m.add(tube(smooth_line(L,m.n(3,1)),np.interp(np.linspace(0,1,(len(L)-1)*m.n(3,1)+1),[0,.3,.7,1],[.060,.046,.030,.010]),np.interp(np.linspace(0,1,(len(L)-1)*m.n(3,1)+1),[0,.3,.7,1],[.044,.036,.026,.009]),m.n(16,6),up=(1,0,0)),'cloth',col,HEADW,0,ang=80,grime=.25)
    # flaps: everything but the face
    na,nv=m.n(34,10),m.n(12,4); b=np.linspace(.62,TAU-.62,na); G=[]
    for t in np.linspace(0,1,nv):
        e=.30-1.42*t; f=.0040*np.sin(b*6+t*7)+.003*np.sin(b*11-t*9); q=skull(b,np.full(na,max(e,-1.15)),.015+.006*t+f); q[:,1]-=.030*ss(.72,1,t); r=q-[0,0,-.020]; G.append(q+np.c_[r[:,0],r[:,0]*0,r[:,2]]*.02*ss(.70,1,t)); 
    P,F=grid(np.array(G)); hw=lambda Q:(lambda t:np.einsum('n,b->nb',1-t,np.eye(NB)[4])+np.einsum('n,b->nb',t,np.eye(NB)[5]))(ss(1.545,1.60,Q[:,1])); m.add(plate(P,outward(P,F,HC),.004,.012),'cloth',col,hw,0,ang=80,grime=.25)
    b=np.linspace(-.66,.66,m.n(16,6)); G=[]
    for t in np.linspace(0,1,m.n(6,3)): e=-.62-.52*t+.10*(b/.66)**2*(1-t); G.append(skull(b,e,.014+.010*np.sin(t*PI)+.0025*np.sin(b*9+t*6)))
    P,F=grid(np.array(G)); m.add(plate(P,outward(P,F,HC),.004,.008),'cloth',col,hw,0,ang=80,grime=.25)
    L=skull(a,np.full(n,.34),.0205); c=nz2(np.c_[np.sin(a),a*0,np.cos(a)]); m.add(strap(L,c,.022,.004,closed=True),'cloth',band,HEADW,0,ang=70)
    if m.q==0:
        for i in range(12): q=i/12*TAU; p=skull(q,.34,.0250); m.add(dome(p,p-HC,.0072,.003,6,2),'paint',0xd9a63c,HEADW)
def scales(m,y0,y1,off,col=0xb08d45,sx=.0165,sy=.021,hide=None,lay='paint'):
    """rows of small plates, each covering the joint of two below"""
    if m.q>0:
        na=m.n(30,8); a=np.linspace(0,TAU,na,endpoint=False); G=np.array([torso(a,y,off) for y in np.linspace(y0,y1,m.n(6,3))]); P,F=grid(G,cu=True); m.add((P,outward(P,F,(0,1.2,-.035))),lay,col,w_spine,0,ang=70); return
    V=[];K=[]; ys=np.arange(y1,y0,-sy)
    for r,y in enumerate(ys):
        n=int(TAU*.158/sx/1.); 
        for i in range(n):
            q=(i+.5*(r%2))/n*TAU
            if hide is not None and hide(q,y): continue
            p=torso(q,y,off+.0008*(r%2)); d=np.array([np.sin(q),0,np.cos(q)]); t=np.cross([0,1,0],d); o=len(V)*5; V.append(np.array([p+t*x*sx*.54+np.array([0,1,0])*z*sy+d*h for x,z,h in((-1,.55,-.0015),(1,.55,-.0015),(.96,-.45,.0030),(0,-.85,.0036),(-.96,-.45,.0030))])); K+= [[o,o+3,o+2,o+1],[o,o+4,o+3,o+3]]
    V=np.concatenate(V); K=np.array(K); nn=fnorm(V,K)[0]; K=K if (nn*(V[K].mean(1)*[1,0,1]-[0,0,-.035])).sum()>0 else K[:,::-1]; nv=len(V)//5; sh=np.repeat(rng.uniform(.82,1.15,nv),5)[:,None]; m.add((V,K),lay,lin(col)*sh,w_spine,0,ang=25,wear=0,ao=.9,grime=.15)
def wicker(m,band,c=(.535,1.505,-.10)):
    """osiers laced through hide"""
    c=np.array(c); W,H=.245,.45; nx,ny=m.n(26,6),m.n(40,5); u=np.linspace(-1,1,nx); v=np.linspace(-1,1,ny); U,V=np.meshgrid(u,v); 
    def to(U,V,o): w=W*(1-.30*np.abs(V)**3.2)*(1-.16*np.exp(-V*V*18)); return np.stack([c[0]+U*w,c[1]+.055*(1-U*U)+o,c[2]+V*H],-1)
    P=to(U,V,.012+(.0042*np.sin(V*70+np.floor((U+1)*7)*PI) if m.q==0 else 0)); C=np.where((np.abs(np.abs(V)-.52)<.075)[...,None],lin(band),np.where(((np.floor((U+1)*7)+np.floor((V+1)*18))%2==0)[...,None],lin(0xb99a62),lin(0x9a7a46))); A,F=grid(P); F=F if fnorm(A,F)[0][:,1].sum()>0 else F[:,::-1]; m.add((A,F),'hessian',C.reshape(-1,3),SHIELD,0,ang=60,grime=.3)
    k,l=m.n(8,3),m.n(12,3); A,F=grid(to(*np.meshgrid(np.linspace(-1,1,k),np.linspace(-1,1,l)),-.003)); F=F if fnorm(A,F)[0][:,1].sum()<0 else F[:,::-1]; m.add((A,F),'leather',0x6b4c30,SHIELD,0,ang=60)
    b=np.linspace(0,TAU,m.n(44,14),endpoint=False); q=np.maximum(np.abs(np.sin(b)),np.abs(np.cos(b))); m.add(tube(to(np.sin(b)/q,np.cos(b)/q,.005),.0115,.0105,m.n(8,4),closed=True,up=(0,1,0)),'leather',0x4a2c1a,SHIELD,0,ang=70,wear=.3); m.add(lathe([(.055,.0),(.052,.012),(.036,.026),(.014,.034),(.0005,.036)],c+[0,.066,0],(0,1,0),m.n(18,6),up=(0,0,1)),'paint',BZ,SHIELD,0,ang=50,wear=.3)
def bowcase(m,col=0x6a4427,trim=0x7d3a72,s=1):
    wt={'pelvis':.75,'thigh_l' if s>0 else 'thigh_r':.25}; L=np.array([[.205,.60,.03],[.215,.72,.0],[.215,.88,-.03],[.205,1.0,-.055]])*[s,1,1]; m.add(tube(smooth_line(L,2),np.interp(np.linspace(0,1,7),[0,.3,1],[.034,.066,.080]),np.interp(np.linspace(0,1,7),[0,.3,1],[.018,.032,.038]),m.n(14,6),up=(1,0,0)),'leather',col,wt,0,ang=60,min_q=2); m.add(tube(L[2:]*[1,1,1]+[[0,.05,-.008],[0,-.04,.005]],.0835,.0405,m.n(14,6),up=(1,0,0)),'cloth',trim,wt,0,ang=60,min_q=1)
    if m.q==0: arrows(m,L[3]+[0,-.02,-.02],(0,1,-.15),6,wt,.055,.018,.10)
def arrows(m,o,d,n,wt,rx,rz,l):
    d=nz(d); r=np.random.default_rng(5)
    for i in range(n):
        p=np.asarray(o)+[r.uniform(-rz,rz),0,r.uniform(-rx,rx)]; q=p+d*(l+r.uniform(-.02,.02)); m.add(tube(np.array([p,q]),.0032,n=5,up=(1,0,0)),'planks',0xc9a878,wt)
        for k in range(3): b=k/3*TAU+i; s_=np.array([np.cos(b),0,np.sin(b)]); V=np.array([q-d*.055,q-d*.062+s_*.011,q-d*.004+s_*.010,q]); m.add((V,np.array([[0,1,2,3],[3,2,1,0]])),'cloth',(.30,.27,.22) if i%2 else (.18,.16,.14),wt,0,ang=10,ao=0)
def quiver(m,col=0x5a3d24,x=.09,trim=0x3a2416):
    z=torso(PI,1.30,.055)[2]; a=np.array([-x,1.06,z+.018]); b=np.array([x,1.50,z-.012]); t=np.linspace(0,1,5)[:,None]; w={'spine_03':.8,'spine_02':.2}; m.add(tube(a+(b-a)*t,[.036,.043,.045,.047,.049],[.030,.036,.038,.040,.042],m.n(14,6),up=(0,0,1)),'leather',col,w,0,ang=50,wear=.2,min_q=2); d=nz(b-a)
    if m.q<2:
        for q in(.06,.52,.97): c=a+(b-a)*q; m.add(tube(np.array([c-d*.010,c+d*.010]),.0505,.0435,m.n(14,6),up=(0,0,1)),'leather',trim,w,0,ang=50)
    if m.q==0: arrows(m,b-d*.06,d,8,w,.024,.024,.16)
    elif m.q<3: m.add(tube(np.array([b,b+d*.10]),.030,n=5,up=(0,0,1)),'cloth',(.24,.21,.17),w,0)
    loop_strap(m,(0,1.245,-.045),(.115,.27,0),.024,.014,col=0x3a2416)
def pelta(m,face,trim=LEATH,c=(.535,1.505,-.03),R=.31):
    c=np.array(c); n=m.n(44,12); a=np.arange(n)/n*TAU; E=R*np.where(np.cos(a)>.55,1-.95*(np.cos(a)-.55),1.); to=lambda q,o:np.stack([c[0]+np.sin(a)*E*q*1.08,c[1]+.050*(1-q*q)+o+0*a,c[2]+np.cos(a)*E*q],1)
    for o,l,col,up in((.012,'paint',face,1),(-.003,'leather',0x6a4a2e,-1)):
        P,F=grid(np.array([to(q,o) for q in((.02,.35,.65,.88,1.) if m.q==0 else (.02,.6,1.))]),cu=True); F=F if fnorm(P,F)[0][:,1].sum()*up>0 else F[:,::-1]; m.add((P,F),l,col,SHIELD,0,ang=60,uv=np.c_[P[:,0],P[:,2]],grime=.35)
    m.add(tube(to(1.,.004),.0085,n=m.n(8,4),closed=True,up=(0,1,0)),'leather',trim,SHIELD,0,ang=70,wear=.3)
    if m.q<2:   # a crescent and a star, under a painted band
        up=lambda x,z:np.stack([c[0]+x,c[1]+.050*(1-(np.hypot(x,z)/R)**2)+.0135,c[2]+z],-1); fx=lambda P,F:F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]
        b=np.linspace(-2.2,2.2,22)+PI; o=np.c_[np.sin(b)*.150,-.010+np.cos(b)*.150]; b2=np.linspace(2.0,-2.0,18)+PI; n_=np.c_[np.sin(b2)*.128,.030+np.cos(b2)*.128]; P,F=flat(np.vstack([o,n_]),up,step=.06); m.add((P,fx(P,F)),'paint',0xe8dcbc,SHIELD,0,ang=85,grime=.35)
        q=np.arange(16)/16*TAU; r=np.where(np.arange(16)%2,.020,.052); P,F=flat(np.c_[np.sin(q)*r,.045+np.cos(q)*r],up,step=.06); m.add((P,fx(P,F)),'paint',0xe8dcbc,SHIELD,0,ang=85,grime=.35)
def felt_hat(m,kind,col):
    n=m.n(36,10); a=np.linspace(0,TAU,n,endpoint=False); G=[]
    if kind=='pilos':
        for e in np.linspace(.22,1.50,m.n(11,4)): t=(e-.22)/1.28; q=skull(a,e,.014+.006*np.sin(a*4+e*5)*.4); q[:,1]+=.055*t**1.6; G.append(q)
    else:
        for r,y in((.205,1.742),(.200,1.750),(.150,1.752),(.118,1.752)): G.append(np.stack([np.sin(a)*r*.94,y+.012*np.sin(a*2+.6)*(r/.2)-.010*(r/.2)**2*np.cos(a),-.012+np.cos(a)*(r+.010)],1))
        for e in np.linspace(.42,1.50,m.n(7,3)): G.append(skull(a,e,.014))
    P,F=grid(np.array(G),cu=True); P=np.vstack([P,P[-n:].mean(0)+[0,.004,0]]); o=len(P)-1-n; F=np.vstack([F,[[o+j,o+(j+1)%n,len(P)-1,len(P)-1] for j in range(n)]]); m.add(plate(P,outward(P,F,HC-[0,.05,0]),.004,0,full=m.q<2),'cloth',col,HEADW,0,ang=70,grime=.3)
    L=skull(a,np.full(n,.40 if kind!='pilos' else .26),.0175); m.add(strap(L,nz2(np.c_[np.sin(a),a*0,np.cos(a)]),.016,.0025,closed=True),'leather',LEATH,HEADW,0,min_q=1)
def bow(m,h=.60,wood=0x7a5230,recurve=True):
    """bow, string and the arrow on it, as the game's hands expect them"""
    BW_={'weapon':1.}; pts=[(0,.02),(h*.35,.015),(h*.68,-.04),(h*.9,-.10),(h,-.15)]; k=m.n(4,2)
    for s in(1,-1):
        L=smooth_line([(0,s*y,z) for y,z in pts],k); 
        if recurve: L[-k:,2]+=np.linspace(0,.030,k)
        t=np.linspace(0,1,len(L)); m.add(tube(L,np.interp(t,[0,.3,1],[.0135,.0150,.0065]),np.interp(t,[0,.3,1],[.0125,.0085,.0060]),m.n(8,4),up=(1,0,0)),'planks',wood,BW_,0,ang=60,wear=.2)
        S=np.array([[0,s*h,-.15],[0,0,0]]); V,F=tube(S,.0026,n=4 if m.q else 5,up=(1,0,0),cap=False); W=np.zeros((len(V),NB)); top=np.abs(V[:,1])>h*.5; W[top,22]=1; W[~top,23]=1; m.add((V,F),'none',(.55,.50,.40),W,0,ao=0)
    m.add(tube(np.array([[0,y,.02] for y in np.linspace(-.055,.055,9)]),.0175,.0185,m.n(8,4),up=(1,0,0)),'leather',LEATH,BW_,0,min_q=1)
    A_={'arrow':1.}; 
    def ar(PF,l,c,ang=60): W=np.zeros((len(PF[0]),NB)); W[:,24]=1; m.add(PF,l,c,W,0,ang=ang,ao=0)
    ar(tube(np.array([[0,0,0],[0,0,.72]]),.0042,n=5,up=(1,0,0)),'planks',0xc9a878); ar(lathe([(.0045,.715),(.0085,.735),(.0005,.785)],(0,0,0),(0,0,1),6),'paint',IRON,30)
    if m.q<2:
        for b in(PI/2,PI/2+TAU/3,PI/2-TAU/3): s_=np.array([np.cos(b),np.sin(b),0]); V=np.array([[0,0,.015],[0,0,.015],[0,0,.095],[0,0,.105]])+np.array([[0],[.014],[.013],[0]])*s_; ar((V,np.array([[0,1,2,3],[3,2,1,0]])),'cloth',(.40,.36,.30),10)
def light(m,legs='bare'):
    under(m,'short'); 
    if legs=='bare': bare_legs(m); caligae(m)
def immortal(q=0):
    c=COL[2]; m=Man(q); under(m,'long',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.110)&(c[:,1]<1.36),flat=lambda P:ss(.97,1.02,P[:,1])*ss(1.46,1.42,P[:,1]),n0=4600); part(m,'trou','cloth',0xc79a3e,0,1500,cut=lambda c:c[:,1]>.68); boots(m,0x6a4a2a); scales(m,1.045,1.425,.016,hide=lambda a,y:y>1.38 and abs(np.cos(a))>.93); rope_belt(m,c['t'],w=.052,lay='cloth',off=.020,buckle=None,tail=2); bowcase(m); tiara(m,0xb08f52,c['a'])
    n=m.n(30,10); a=np.linspace(0,TAU,n,endpoint=False); L=np.stack([np.sin(a)*.090,1.478+.012*-np.cos(a),-.040+np.cos(a)*.090],1); m.add(tube(L,.0068,n=6,closed=True),'paint',0xd9a63c,{'spine_03':1},min_q=1); wicker(m,c['a']); spear(m,1.22,.62,apple=True); return m
def gk_archer(q=0,v=0): m=Man(q); light(m); rope_belt(m,LEATH); quiver(m); felt_hat(m,'pilos' if v else 'petasos',0x6d5a40 if v else 0xa58a5c); bow(m); return m
def civ_archer(q=0): return gk_archer(q,1)
def persian_archer(q=0): c=COL[2]; m=Man(q); under(m,'long',n0=4600); part(m,'trou','cloth',0x8a5a3a,0,1500,cut=lambda c:c[:,1]>.68); boots(m,0x5a3d22); rope_belt(m,c['t'],w=.050,lay='cloth',buckle=None,tail=2); bowcase(m); tiara(m,0x9c7a44,c['a']); bow(m); return m
def peltast(q=0,v=0): m=Man(q); light(m); rope_belt(m,LEATH); felt_hat(m,'pilos',0x7a3a2a if v else 0x8a7a58); pelta(m,0x8a2f24 if v else 0x2b6690); spear(m,.90,.55,head=.20,butt=False); return m
def civ_peltast(q=0): return peltast(q,1)
def raider(q=0): c=COL[2]; m=Man(q); under(m,'long',n0=4600); part(m,'trou','cloth',0xa8763a,0,1500,cut=lambda c:c[:,1]>.68); boots(m,0x5a3d22); rope_belt(m,c['t'],w=.045,lay='cloth',buckle=None,tail=2); tiara(m,0xa8763a,c['a']); pelta(m,0xb08a4a); spear(m,.90,.55,head=.20,butt=False); return m
def gk_rider(q=0,v=0):
    c=COL[v]; m=Man(q); under(m,'short',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.115)&(c[:,1]<1.36),flat=lambda P:ss(.80,.93,P[:,1])); bare_legs(m); caligae(m)
    if v: linothorax(m,c)
    else: cuirass(m)
    pteryges(m,c,LIN,c['a']); xiphos(m); hilt(m); corinth(m,crest=dict(col=c['cr2'],col2=c['cr'])); cloak(m,c['a'],0,y1=.72,off=.034); spear(m,1.50,.80); return m
def civ_rider(q=0): return gk_rider(q,1)
def persian_rider(q=0): c=COL[2]; m=Man(q); under(m,'long',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.110)&(c[:,1]<1.36),flat=lambda P:ss(.97,1.02,P[:,1])*ss(1.46,1.42,P[:,1]),n0=4600); part(m,'trou','cloth',0xc79a3e,0,1500,cut=lambda c:c[:,1]>.68); boots(m,0x6a4a2a); scales(m,1.045,1.425,.016); rope_belt(m,c['t'],w=.050,lay='cloth',off=.020,buckle=None); tiara(m,0xa88a4e,c['a']); cloak(m,c['a'],0,y1=.75,off=.034); spear(m,1.50,.80); return m
def captain(q=0): return hoplite(q,0,True)
def civ_captain(q=0): return hoplite(q,1,True)
