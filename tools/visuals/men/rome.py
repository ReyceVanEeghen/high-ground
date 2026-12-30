from lib import *
STEEL=0xa9afb4; BRASS=0xb98d3e; LEATH=0x5a3420; DARK=0x2e1c12; RED=0x8e2a22
def ring(n): return np.linspace(0,TAU,n,endpoint=False)
def part(m,kind,lay,col,team=0,n0=2600,src='art-coat.js',grp='g',cut=None,fn=None,grime=.2,uvk=1.):
    """another piece of the clothes the game has: trousers, boots, a coat"""
    P,F,W,A=tunic(kind,0,src,grp)
    if fn is not None: P=fn(P)
    if cut is not None: F=F[~cut(P[F].mean(1))]
    P,F,W=thin(P,np.c_[F,F[:,2]],W,[n0,n0*2//5,n0//6,n0//18][m.q]); s=np.sign(P[:,0]); x=np.abs(P[:,0]); ar=(x>.21)&(P[:,1]>1.2); lg=P[:,1]<.95; th=np.where(ar,np.arctan2(P[:,2]+.068,P[:,1]-1.455)*.055,np.where(lg,np.arctan2(P[:,0]-s*.095,P[:,2]+.045)*.075,np.arctan2(P[:,0],P[:,2]+.045)*.17)); m.add((P,F),lay,col,W,team,ang=75,uv=np.c_[th,np.where(ar,x,P[:,1])]*uvk,grime=grime)
def boots(m,col=0x3a2618,sole=0x1c1410): part(m,'boot','leather',col,0,1700); part(m,'sole','leather',sole,0,300)
def under(m,kind='short',cut=None,flat=None,col=(.50,.50,.50),team=1.,lay='cloth',n0=4200):
    """the tunic the game's cloth was hung for. flat(P): 0 to 1, how closely armour presses it to him; cut(c): hidden faces that are left out"""
    P,F,W,A=tunic(kind,0 if m.q==0 else 1)
    if flat is None: flat=lambda P:np.exp(-((P[:,1]-1.012)/.030)**4)*.9   # drawn in under the belt
    if flat is not None:
        x=np.abs(P[:,0]); k=np.clip(flat(P),0,1); tr=k*(1-ss(.165,.205,x)*(P[:,1]>1.30)); a=np.arctan2(P[:,0],P[:,2]-zc(P[:,1])); r=np.hypot(P[:,0],P[:,2]-zc(P[:,1])); g=np.minimum(r,TORSO(a,P[:,1])+.0045); q=np.where(r>1e-6,1-tr*(1-g/np.maximum(r,1e-6)),1); P=P.copy(); P[:,0]*=q; z=zc(P[:,1]); P[:,2]=z+(P[:,2]-z)*q
        sh=k*ss(.12,.17,x)*(P[:,1]>1.30)*ss(.30,.25,x); y0,z0=_axx(x); b=np.arctan2(P[:,2]-z0,P[:,1]-y0); r=np.hypot(P[:,2]-z0,P[:,1]-y0); g=np.minimum(r,ARM(b,x)+.005); q=1-sh*(1-g/np.maximum(r,1e-6)); P[:,1]=y0+(P[:,1]-y0)*q; P[:,2]=z0+(P[:,2]-z0)*q
    if cut is not None: F=F[~cut(P[F].mean(1))]
    lim=[n0,1400,620,170][m.q]
    if len(F)>lim: P,F,W=thin(P,F,W,lim); F=F[:,:3]
    u=np.unique(F); mp=np.full(len(P),-1); mp[u]=np.arange(len(u)); P,W,F=P[u],W[u],mp[F]; F=np.c_[F,F[:,2]]
    x=np.abs(P[:,0]); ar=(x>.21)&(P[:,1]>1.3); th=np.where(ar,np.arctan2(P[:,2]+.068,P[:,1]-1.455)*.055,np.arctan2(P[:,0],P[:,2]+.045)*.17); uv=np.c_[th,np.where(ar,x,P[:,1])]; m.add((P,F),lay,col,W,team,ang=75,uv=uv,grime=.16)
from lib import _ax as _axx
def loop_strap(m,c,top,w_,off,t=.0028,col=LEATH,n=44,W=w_spine,min_q=2,rng_=None,lay='leather',wear=.2,team=0,sm=1.6):
    """a strap round him in one plane: c its centre, top the way to the shoulder it hangs from"""
    c=np.asarray(c,float); u=nz(top); v=np.array([0,0,1.]); a=np.linspace(0,TAU,m.n(n,14),endpoint=False) if rng_ is None else np.linspace(*rng_,m.n(n,8)); L=[]
    tr=tree(BODY,[f for f in BF if np.abs(BODY[f][:,0]).max()<.30 and BODY[f][:,1].max()<1.56]) if not hasattr(loop_strap,'t') else loop_strap.t; loop_strap.t=tr
    for q in a:
        d=u*np.cos(q)+v*np.sin(q); h=cast(tr,c,d,.6); L.append(c+d*((h or .15)+off))
    L=np.array(L); md='wrap' if rng_ is None else 'nearest'; R=gf(np.linalg.norm(L-c,axis=1),sm*m.k,mode=md); L=c+(L-c)/np.linalg.norm(L-c,axis=1,keepdims=True)*R[:,None]; N=(L-c); S=np.cross(u,v); N/=np.linalg.norm(N,axis=1,keepdims=True); m.add(strap(L,N,w_,t,closed=rng_ is None),lay,col,W,team,ang=50,wear=wear,min_q=min_q); return L,N
def bare_legs(m,skin=(.42,.245,.165),lo=.10):
    P,F,W,A=tunic('legs',0 if m.q==0 else 1); F=F[P[F][:,:,1].max(1)>lo]; u=np.unique(F); mp=np.full(len(P),-1); mp[u]=np.arange(len(u)); P,F,W=thin(P[u],np.c_[mp[F],mp[F][:,2]],W[u],[1500,420,200,70][m.q]); m.add((P,F),'skin',skin,W,0,ang=80,grime=.25)
def foot(m,s=1):
    """the bare foot itself, toes and all"""
    f=BF[(BODY[BF][:,:,1].max(1)<.135)&(BODY[BF][:,:,0].min(1)>0)]; u=np.unique(f); mp=np.full(len(BODY),-1); mp[u]=np.arange(len(u)); P=BODY[u].copy(); P[:,1]+=(.0165-P[:,1].min())*(1-ss(.02,.13,P[:,1])); return P,mp[f],BW[u]
def caligae(m,col=0x5a3520,shin=True):
    """an open boot: thick nailed sole, a net of straps over the foot, thongs up the shin"""
    P,F,W=foot(m)
    if m.q<2: P2,F2,W2=thin(P,F,W,[640,150][m.q]); m.add((P2,F2),'skin',(.42,.245,.165),W2,0,ang=80,mirror=True,grime=.4)
    # the sole follows the outline of the foot
    b=P[P[:,1]<.02]; c=np.array([b[:,0].mean(),(b[:,2].min()+b[:,2].max())/2]); a=np.arange(28)/28*TAU; R=[]
    for q in a: d=np.array([np.sin(q),np.cos(q)]); R.append((((P[P[:,1]<.05][:,[0,2]]-c)@d).max()))
    R=gf(np.array(R),.8,mode='wrap')+.002; o=np.c_[c[0]+np.sin(a)*R,c[1]+np.cos(a)*R]; y0=P[:,1].min(); k=m.n(20,8); sel=np.linspace(0,28,k,endpoint=False).astype(int); o=o[sel]; w=lambda Q:(lambda t:np.einsum('n,b->nb',1-t,np.eye(NB)[BI['foot_l']])+np.einsum('n,b->nb',t,np.eye(NB)[BI['ball_l']]))(ss(.0,.05,Q[:,2]))
    G=[np.c_[o[:,0]*s_+c[0]*(1-s_),np.full(k,y),o[:,1]*s_+c[1]*(1-s_)] for s_,y in((.02,.001),(.97,.0),(1.,.004),(1.,.0165),(.95,.0185),(.02,.0170))]; V,Q=grid(np.array(G),cu=True); m.add((V,outward(V,Q,V.mean(0))),'leather',0x3a2416,w,0,mirror=True,ang=50)
    if m.q>=2:
        a=ring(6); m.add(grid(np.array([leg(1,a,y,.006) for y in(.06,.12,.20,.26)]),cu=True),'leather',col,calf,0,mirror=True); return
    # straps: planes cut across the foot, laid on it
    tf=tree(P,F)
    def loop(c,n,up,w_,a0,a1,off=.0035,k=14):
        n=nz(n); u=nz(np.asarray(up,float)-n*np.dot(up,n)); v=np.cross(n,u); L=[];N=[]
        for a in np.linspace(a0,a1,m.n(k,7)):
            d=u*np.cos(a)+v*np.sin(a); h=tf.ray_cast(Vector(np.asarray(c)+d*.25),Vector(-d),.25)
            if h[0] is None: continue
            L.append(np.array(h[0])+d*off); N.append(d)
        if len(L)<4: return
        L=gf(np.array(L),.8,axis=0,mode='nearest'); m.add(strap(L,np.array(N),w_,.0026),'leather',col,calf_f,0,mirror=True,ang=50,wear=.25)
    def calf_f(Q): 
        t=ss(.01,.05,Q[:,2])*(Q[:,1]<.09); W=calf(np.abs(Q)*[1,1,0]+Q*[0,0,1]); f=W[:,BI['foot_l']]*t; W[:,BI['foot_l']]-=f; W[:,BI['ball_l']]+=f; return W
    x0=.092
    for z,t,w_ in((.062,.0,.013),(.030,.10,.012),(-.002,.25,.012),(-.032,.45,.012)): loop((x0,.030,z),(0,-t,1),(0,1,0),w_,-1.75,1.75)
    L=[(x0,.030+.0,.075)]
    # up the middle, then round the ankle and shin
    mid=[];mn=[]
    for z in np.linspace(.072,-.030,m.n(9,5)):
        h=tf.ray_cast(Vector((x0+.004,.3,z)),Vector((0,-1,0)),.4)
        if h[0] is not None: mid.append(np.array(h[0])+[0,.006,0]); mn.append([0,1,.35])
    if len(mid)>3: m.add(strap(np.array(mid),np.array([nz(v) for v in mn]),.014,.0026),'leather',col,calf_f,0,mirror=True,ang=50,wear=.25)
    a=np.linspace(0,TAU,m.n(20,9),endpoint=False)
    if not shin: return
    for y,t in((.105,.010),(.135,-.012),(.165,.012),(.195,-.012),(.225,.012)):
        L=leg(1,a,y+t*np.cos(a),.0035); N=nz3(L-np.array([_c(y)[0],0,_c(y)[1]]),y); m.add(strap(L,N,.0105,.0026,closed=True),'leather',col,calf,0,mirror=True,ang=50,wear=.25)
    for q in(-.55,.55,1.9,-1.9,PI):
        y=np.linspace(.085,.238,m.n(7,4)); L=leg(1,np.full(len(y),q),y,.0055); N=np.stack([np.full(len(y),np.sin(q)),y*0,np.full(len(y),np.cos(q))],1); m.add(strap(L,N,.0095,.0024),'leather',col,calf,0,mirror=True,ang=50,wear=.25)
def _c(y): from lib import _lx as f; return f(y)
def nz3(D,y): D=D.copy(); D[:,1]=0; return D/np.linalg.norm(D,axis=1,keepdims=True)
from lib import _lx
def _c(y): return _lx(y)
def galea(m,crest=None,met=STEEL,trim=BRASS):
    """the Gallic pattern: a deep bowl, a brow guard, a ribbed plate down the neck, ear guards, hinged cheek pieces"""
    H=HEADW; na=m.n(32,12)
    lo=lambda a:np.interp(np.abs((a+PI)%TAU-PI),[0,.9,1.35,1.75,2.3,PI],[.235,.225,.205,-.05,-.42,-.50])   # the lower edge: over the brow, above the ear, down behind
    a=np.linspace(0,TAU,na,endpoint=False); ne=m.n(10,5); R=[]
    for i in range(ne):
        t=i/(ne-1); e=lo(a)*(1-t)+1.50*t; off=.0135+.007*np.sin(np.clip((e-.15)/1.35,0,1)*PI)*1.0; q=skull(a,e,off); c=np.array([0,HC[1],HC[2]]); R.append(q)
    R=np.array(R); 
    P,F=grid(R,cu=True); P=np.vstack([P,skull(0,PI/2,.0215)]); o=(ne-1)*na; F=np.vstack([F,[[o+j,o+(j+1)%na,len(P)-1,len(P)-1] for j in range(na)]]); F=outward(P,F,HC)
    m.add(plate(P,F,.0022,.012,full=m.q==0),'paint',met,H,0,ang=45,wear=.35,grime=.10)
    # ribs worked in the back of the bowl and the eyebrows on the front
    if m.q==0:
        for k,e0 in enumerate((-.10,-.22,-.34)):
            b=np.linspace(PI-.95+.06*k,PI+.95-.06*k,16); L=skull(b,np.full(16,e0),.0150); m.add(tube(L,.0034,.0026,6),'paint',met,H,ang=60,wear=.3)
        for s in(1,-1):
            for k in range(3):
                b=np.linspace(.10+.03*k,.92-.05*k,12); e=.40+.105*k+.20*np.sin(np.linspace(0,PI*.85,12)); m.add(tube(skull(s*b,e,.0178),np.interp(np.linspace(0,1,12),[0,.2,.8,1],[.0008,.0030,.0030,.0008]),.0022,6),'paint',met,H,ang=60,wear=.35)
    # brow guard: a bar standing off the front
    n=m.n(24,9); b=np.linspace(-1.42,1.42,n); T=np.array([skull(b,np.interp(np.abs(b),[0,1,1.42],[.265,.255,.225]),x+.0*b) for x in(.0150,.0330,.0345,.0150)]); T[1][:,1]+=.004; T[2][:,1]-=.004; T[3][:,1]-=.007; P,F=grid(T,cv=True); m.add((P,outward(P,F,HC+[0,0,.0])),'paint',met,H,0,ang=35,wear=.5)
    # neck guard
    nb=m.n(18,8); b=np.linspace(PI-1.18,PI+1.18,nb); base=skull(b,np.full(nb,-.47),.014); 
    def ng(t): 
        r=.004+.062*t*np.cos((b-PI)*.92)**.55; d=np.stack([np.sin(b),b*0,np.cos(b)],1); Q=base+d*r[:,None]; Q[:,1]+=-.004-.026*t+.010*np.sin(t*PI)*0; return Q
    nt=m.n(6,3); G=[ng(t)+np.array([0,(.0022*np.sin(t*PI*5) if m.q==0 else 0),0]) for t in np.linspace(0,1,nt)]; P,F=grid(np.array(G)); up=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add(plate(P,up,.0022,.01,full=True),'paint',met,H,0,ang=50,wear=.4)
    if m.q<2:
        m.add(tube(ng(1.)+[0,.0008,0],.0028,.0024,6),'paint',trim,H,ang=60,wear=.2)                                   # brass binding
        L=skull(b,np.full(nb,-.455),.0165); m.add(tube(L,.0026,.0022,6),'paint',trim,H,ang=60)
    # cheek pieces: hinged above the ear, cut away for eye and mouth, tied under the chin
    nu,nv=m.n(8,5),m.n(12,6)
    def cheek(u,v):   # v 0 top..1 bottom ; u 0 back..1 front
        e=np.interp(v,[0,.25,.5,.75,1],[.17,-.10,-.38,-.66,-.90]); fr=np.interp(v,[0,.10,.28,.45,.58,.70,.85,1.],[1.12,1.00,1.12,.72,.74,.92,.60,.50]); bk=np.interp(v,[0,.3,.6,.85,1],[1.70,1.72,1.66,1.42,1.05]); return bk+(fr-bk)*u,e
    U,V=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv)); A,E=cheek(U,V); A=gf(A,.8,axis=0,mode='nearest') if m.q==0 else A; Q=skull(A,E,.0115+.0030*np.sin(U*PI)*np.sin(V*PI)); P,F=grid(Q); F=outward(P,F,HC); m.add(plate(P,F,.0018,.008,full=True),'paint',met,H,0,ang=45,mirror=True,wear=.4)
    if m.q==0:
        ed=np.concatenate([Q[0],Q[1:-1,-1],Q[-1,::-1],Q[-2:0:-1,0]]); c=(ed-HC); ed=ed+c/np.linalg.norm(c,axis=1,keepdims=True)*.0006; m.add(tube(ed,.0020,.0020,5,closed=True),'paint',trim,H,ang=70,mirror=True)
        for u,v in((.5,.10),(.45,.40),(.45,.72)):
            a_,e_=cheek(u,v); c=skull(a_,e_,.0135); m.add(dome(c,c-HC,.0068,.0045,10,3),'paint',trim,H,ang=60,mirror=True)
        c=skull(1.42,.20,.017); d=nz(c-HC); m.add(tube(np.array([c-np.array([.0,0,.020]),c+np.array([0,0,.020])]),.0040,n=8),'paint',trim,H,mirror=True)
        c=skull(.50,-.93,.012); 
        # ear guards
        b=np.linspace(1.36,1.92,9); G=np.array([skull(b,.17+.10*np.sin((b-1.36)/.56*PI)-.0*t,.0145+.016*t) for t in(0,.5,1.)]); P,F=grid(G); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add(plate(P,F,.0016,.006,full=True),'paint',trim,H,ang=45,mirror=True,wear=.2)
    if m.q<2:
        for s in(1,-1):
            for q,e in((.55,.33),(1.05,.31)): c=skull(s*q,e,.0185); m.add(dome(c,c-HC,.0075,.005,m.n(10,5),2),'paint',trim,H,ang=60)
    # ties under the chin
    if m.q==0:
        L=smooth_line([skull(.50,-.90,.010),skull(.30,-1.12,.010),(0,1.571,.052),skull(-.30,-1.12,.010),skull(-.50,-.90,.010)],3); m.add(tube(L,.0032,.0018,6),'leather',DARK,H,ang=70)
    t=skull(0,PI/2,.020)
    if crest is None:
        m.add(lathe([(.011,-.002),(.0125,.004),(.0065,.009),(.0060,.016),(.0085,.021),(.0045,.026),(.0004,.028)],t,(0,1,0),m.n(12,5)),'paint',trim,H,ang=50)
    else: hair_crest(m,t,crest)
def hair_crest(m,t,o):
    """horsehair in a curved box. across: from ear to ear, the way a centurion wore it"""
    H=HEADW; ac=o.get('across'); n=m.n(34,11); a=np.linspace(-1.12,1.12,n) if ac else np.linspace(-.95,2.05,n); r0=.108; c=np.array([0,1.712,-.008])
    d=np.stack([np.sin(a),np.cos(a),a*0],1) if ac else np.stack([a*0,np.cos(a),-np.sin(a)],1); sd=np.array([0,0,1.]) if ac else np.array([1.,0,0]); B=[]
    for i in range(n): e=(a[i],0); B.append(c+d[i]*r0)
    B=np.array(B); 
    for i in range(n): 
        k=TH.ray_cast(Vector(c+d[i]*.4),Vector(-d[i]),.4); B[i]=np.array(k[0])+d[i]*.030
    B=gf(B,1.2,axis=0,mode='nearest'); m.add(tube(B-d*.004,.0105,.0075,8 if m.q==0 else 5,up=sd,shape=3.5),'paint',BRASS,H,ang=45)
    h=o.get('h',.070)*(1-.35*np.abs(np.linspace(-1,1,n))**3); q=m.n(5,2); 
    for s in(1,-1):
        G=[]; 
        for k in range(q+1):
            t_=k/q; w=.0078+.011*t_**.7*(1 if k<q else .55); j=(rng.normal(0,.0022,n) if m.q==0 and k>1 else 0); jj=(np.zeros(n)+j)[:,None]; G.append(B+d*((np.zeros(n)+h*t_)[:,None]+jj)+sd[None]*(s*(w+(.0016 if m.q==0 else 0)*np.sin(np.arange(n)*2.4+k)))[:,None] if n else B)
        G.append(B+d*(np.zeros(n)+h*1.03)[:,None]); P,F=grid(np.array(G)); nn=fnorm(P,F)[0]; F=F if (nn@sd).sum()*s>0 else F[:,::-1]; m.add((P,F),'thatch',o['col'],H,o.get('team',0),ang=75,uv=np.c_[np.tile(np.linspace(0,.5,n),q+2),np.repeat(np.linspace(0,.09,q+2),n)],grime=.15)
def segmentata(m,met=STEEL):
    """hoops round the trunk, curved strips over the shoulders, buckles and hooks of brass"""
    nh=6 if m.q<2 else 3; y0,y1=1.030,1.318; h=(y1-y0)/nh; na=m.n(18,7)
    for i in range(nh):
        yb=y0+i*h; yt=yb+h*1.30; w=spine(yb+h*.5)
        for s in(1,-1):
            a=np.linspace(.022,PI-.020,na); pr=[(yt,.0130),(yb+h*.55,.0190),(yb+.0035,.0205),(yb,.0185)] if m.q<2 else [(yt,.012),(yb,.021)]
            G=np.array([torso(s*a,y,o) for y,o in pr]); P,F=grid(G); F=outward(P,F,(0,yb+h/2,-.03)); m.add(plate(P,F,.0018,.008),'paint',met,w,0,ang=42,wear=.45,var=.10,grime=.12)
        if m.q==0:
            for s in(1,-1):   # hooks and lace, front and back
                for a0 in(.105,PI-.105):
                    c=torso(s*a0,yb+h*.42,.0205); d=nz(c-np.array([0,yb+h*.42,-.03])); e=torso(s*(a0-.05 if a0<1 else a0+.05),yb+h*.42,.0265); m.add(tube(np.array([c-d*.002,(c+e)/2+d*.004,e,e+[0,.008,0]]),.0022,n=6),'paint',BRASS,w,ang=60); m.add(dome(c+d*.0,d,.0048,.003,8,2),'paint',BRASS,w,ang=60)
            for a0 in(0,PI):
                y=yb+h*.42; q=[torso(a0+x,y+dy,.0275) for x,dy in((-.055,0),(0,-.004),(.055,0))]; m.add(tube(smooth_line(q,3),.0017,n=5),'leather',LEATH,w,ang=70)
    # breast and back plates
    y0,y1=1.318,1.435; na=m.n(14,5)
    for a0,a1 in((.022,1.02),(PI-1.02,PI-.02)):
        ny=m.n(6,3); G=[]
        for t in np.linspace(0,1,ny):
            y=y0+(y1-y0)*t; al=np.linspace(a0,a1,na); ne=np.interp(t,[0,.55,.85,1],[0,0,.16,.34]); al=(a0+ne)+(al-a0)*(a1-a0-ne)/(a1-a0) if a0<1 else a0+(al-a0)*(a1-a0-ne)/(a1-a0); G.append(torso(al,y,.0195+.003*np.sin(t*PI)))
        P,F=grid(np.array(G)); F=outward(P,F,(0,1.36,-.045)); m.add(plate(P,F,.0018,.008),'paint',met,wmix((1.,'spine_03')),0,ang=42,wear=.45,mirror=True,var=.08)
        if m.q==0:
            for y in(1.338,1.375,1.412):
                for k in(.16,.55): c=torso(a0+(a1-a0)*k if a0<1 else a1-(a1-a0)*k,y,.0212); m.add(dome(c,c-[0,y,-.045],.0050,.0032,8,2),'paint',BRASS,{'spine_03':1},ang=60,mirror=True)
    if m.q==0:   # buckled straps joining the two halves
        for a0,z in((0,1),(PI,-1)):
            for y in(1.350,1.398):
                L=np.array([torso(a0+x,y,.0240) for x in np.linspace(-.23,.23,9)]); N=L-[0,y,-.045]; N/=np.linalg.norm(N,axis=1,keepdims=True); m.add(strap(L,N,.013,.0022),'leather',LEATH,{'spine_03':1},ang=50); c=torso(a0,y,.0275); m.add(tube(c+np.array([[-.010,-.009,0],[.010,-.009,0],[.010,.009,0],[-.010,.009,0]]),.0018,n=6,closed=True,up=(0,0,1)),'paint',BRASS,{'spine_03':1},ang=60)
    # over the shoulders: the inner plates lie on the outer ones
    xs=np.array([.088,.122,.156,.190,.222,.252]) if m.q<2 else np.array([.09,.17,.25]); wd=.046 if m.q<2 else .10; na=m.n(17,8)
    for i,x in enumerate(xs):
        lp=np.interp(i/(len(xs)-1),[0,.4,1],[1.62,1.75,1.55]); a=np.linspace(-lp-.10,lp,na); of=np.interp(i/(len(xs)-1),[0,.5,1],[.0275,.0225,.0185]); G=np.array([arm(1,a,x+d,of+o) for d,o in((-.004,-.001),(wd*.35,.0012),(wd*.75,.0010),(wd*.97,-.0006),(wd,-.0025))]) if m.q<2 else np.array([arm(1,a,x+d,of) for d in(0,wd)])
        if i<2: # the ones by the neck stand up a little and stop at the collarbone
            G[:,:,1]+=.004*(1-i*.5)
        P,F=grid(G); F=outward(P,F,(x+.02,1.45,-.066)); m.add(plate(P,F,.0018,.008),'paint',met,w_shoulder,0,ang=42,wear=.5,var=.10,mirror=True)
        if m.q==0:
            for q in(-1.05,0.,1.05): c=arm(1,q,x+wd*.55,of+.0012); m.add(dome(c,c-np.array([x+wd*.55,1.45,-.066]),.0046,.003,8,2),'paint',BRASS,w_shoulder,ang=60,mirror=True)
def focale(m,col=0x9c8a62):
    """a scarf wound round the neck and tucked in"""
    n=m.n(30,10); a=np.linspace(0,TAU,n,endpoint=False)
    for k,(y,r,t,dz) in enumerate(((1.508,.086,.0165,-.040),(1.530,.077,.0145,-.042)) if m.q<2 else ((1.518,.082,.022,-.041),)):
        L=np.stack([np.sin(a)*r*1.02,y+.012*-np.cos(a)+.003*np.sin(a*3+k),dz+np.cos(a)*r*.98],1); P,F=tube(L,t,t*.72,m.n(9,4),closed=True); 
        if m.q==0: N=vnorm(P,F); P=P+N*(.0032*np.sin(np.arctan2(P[:,0],P[:,2]+.04)*13+P[:,1]*160+k))[:,None]
        m.add((P,F),'cloth',col,{'neck_01':.45,'spine_03':.55},0,ang=80,grime=.3)
    if m.q==0:
        for s,l in((1,.085),(-1,.070)): L=smooth_line([(0,1.502,.052),(s*.012,1.482,.070),(s*.022,1.480-l*.5,.081),(s*.026,1.480-l,.083)],3); P,F=tube(L,np.interp(np.linspace(0,1,len(L)),[0,.3,1],[.010,.014,.020]),np.interp(np.linspace(0,1,len(L)),[0,.3,1],[.010,.007,.003]),8); m.add((P,F),'cloth',col,{'spine_03':1},ang=80,grime=.3)
        m.add(dome((0,1.500,.056),(0,-.1,1),.015,.013,10,3),'cloth',col,{'spine_03':1},ang=80)
def cingulum(m,y=1.006,col=LEATH,apron=True,off=.021,plates=True):
    n=m.n(40,12); a=np.linspace(0,TAU,n,endpoint=False); L=torso(a,y-.006*np.cos(a),off); N=np.stack([np.sin(a),a*0,np.cos(a)],1); w={'pelvis':.55,'spine_01':.45}; m.add(strap(L,N,.040,.0032,closed=True),'leather',col,w,ang=45,wear=.2)
    if m.q==0 and plates:
        for i in range(-6,7):
            if abs(i)<1: continue
            q=i*.205; c=torso(q,y-.006*np.cos(q),off+.0036); d=np.array([np.sin(q),0,np.cos(q)]); t=np.cross([0,1,0],d); V=[]
            G=np.array([[c+t*x*.0165+np.array([0,1,0])*z*.0165+d*h for x,z in((-1,-1),(1,-1),(1,1),(-1,1))] for h in(.0,.0022)]); P,F=grid(G,cu=True); F=np.vstack([F,[4,5,6,7]]); m.add((P,outward(P,F,c-d*.01)),'paint',BRASS,w,ang=30,wear=.2); m.add(dome(c+d*.002,d,.0075,.0042,9,2),'paint',BRASS,w,ang=60)
        c=torso(0,y-.006,off+.006); m.add(tube(np.array([c+[np.sin(b)*.021,np.cos(b)*.019,0] for b in np.linspace(0,TAU,14,endpoint=False)]),.0030,n=6,closed=True,up=(0,0,1)),'paint',BRASS,w,ang=60); m.add(tube(np.array([c-[.018,0,0],c+[.020,0,.002]]),.0020,n=6),'paint',STEEL,w)
    if apron:
        for i in range(4):
            x=(i-1.5)*.030; k=m.n(9,3); ys=np.linspace(y-.018,.775-.008*abs(i-1.5),k); z=np.array([torso(x*6,max(yy,.90),off+.004)[2] for yy in ys])+np.interp(ys,[.77,.90,.98],[.046,.030,.004]); L=np.stack([np.full(k,x)*np.interp(ys,[.77,1.],[1.12,1.]),ys,z],1); N=np.tile(nz([0,.10,1]),(k,1)); m.add(strap(L,N,.0225,.0026),'leather',col,w_skirt,ang=45,wear=.2)
            if m.q==0:
                for j in range(7): yy=y-.040-j*.0265; c=np.array([np.interp(yy,ys[::-1],L[::-1,0]),yy,np.interp(yy,ys[::-1],z[::-1])+.0032]); m.add(dome(c,(0,.1,1),.0070,.0042,8,2),'paint',BRASS,w_skirt,ang=60)
                c=np.array([L[-1,0],ys[-1]-.012,z[-1]+.001]); m.add(lathe([(.0005,-.016),(.0085,-.008),(.0060,.002),(.0070,.008)],c,(0,1,0),8,1,.45),'paint',BRASS,w_skirt,ang=50)
def baldric(m,off=.030,s=1,col=LEATH,w_=.026):
    """from one shoulder to the other hip"""
    return loop_strap(m,(-.030*s,1.245,-.045),(.115*s,.27,0),w_,off,col=col)
def scabbard(m,x=-.222,L=.52,col=0x6a2018,y=.985,z=-.035,hilt=False,w=.031,tilt=(-.03,-1,-.13),s=1):
    d=nz(tilt); a=np.array([x*s,y,z]); t=np.linspace(0,1,m.n(8,3)); C=a+d*(t*L)[:,None]; wd=np.interp(t,[0,.75,.92,1],[1,.97,.60,.10])*w; wt={'pelvis':.62,'thigh_l' if x*s>0 else 'thigh_r':.38}; m.add(tube(C,.0100*np.interp(t,[0,.9,1],[1,.8,.3]),wd,m.n(14,6),up=(1,0,0),shape=2.6),'leather',col,wt,ang=45)
    if m.q<2:
        for q,h in((.02,.030),(.26,.012),(.70,.022)): c=a+d*(q*L); m.add(tube(np.array([c-d*h/2,c+d*h/2]),.0125,w+.0025,14,up=(1,0,0),shape=2.6),'paint',BRASS,wt,ang=40)
        c=a+d*L; m.add(dome(c-d*.004,d,.010,.012,9,3),'paint',BRASS,wt,ang=60)
        for q in(.03,.27):
            for e in(-1,1): c=a+d*(q*L)+np.array([0,0,1])*e*(w+.006); m.add(tube(np.array([c+[0,np.cos(b)*.0085,np.sin(b)*.0085] for b in np.linspace(0,TAU,9,endpoint=False)]),.0017,n=5,closed=True,up=(1,0,0)),'paint',BRASS,wt,ang=60,min_q=0)
def pugio(m):
    d=nz((.04,-1,.12)); a=np.array([.178,.975,.045]); t=np.linspace(0,1,8); w=np.array([.024,.021,.019,.022,.025,.021,.012,.002]); wt={'pelvis':.7,'thigh_l':.3}; m.add(tube(a+d*(t*.24)[:,None],.0075,w,m.n(10,5),up=(1,0,0),shape=2.8),'paint',0x8b9094,wt,ang=45,min_q=1)
    if m.q==0:
        g=-d; m.add(tube(a+g*np.linspace(0,.105,9)[:,None],np.array([.006,.006,.0065,.006,.009,.006,.006,.009,.007]),np.array([.022,.012,.010,.010,.016,.010,.010,.021,.019]),8,up=(1,0,0),shape=2.8),'paint',0x7b7f82,wt,ang=45)
def cuff_cloth(m): pass
def scutum(m,team=1.,face=(.50,.50,.50),art=0xdcc898):
    """boards glued crosswise and bent, bound in brass, painted by hand"""
    c=np.array([.56,1.565,-.015]); W,H,R=.34,.515,.42; T=SHIELD; nx,nz_=m.n(13,6),m.n(9,4)
    def to(x,z,o=0.): # x along the arc
        a=np.asarray(x)/R; r=R+o; return np.stack([c[0]+np.sin(a)*r,c[1]-R+np.cos(a)*r+.014,c[2]+np.asarray(z)+0*a],-1)
    rc=.055; 
    def lim(z): q=np.clip(np.abs(z)-(H-rc),0,rc); return W-rc+np.sqrt(np.maximum(rc*rc-q*q,0))
    Z=np.concatenate([np.linspace(-H,-H+rc,5),np.linspace(-H+rc,H-rc,nz_)[1:-1],np.linspace(H-rc,H,5)]) if m.q<2 else np.linspace(-H,H,4); X=np.linspace(-1,1,nx); G=np.array([to(X*lim(z),np.full(nx,z)) for z in Z]); P,F=grid(G); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; uv=np.tile(np.stack(np.meshgrid(X*W,Z),-1).reshape(-1,2),1)
    m.add((P,F),'paint',face,T,team,ang=60,uv=uv,wear=.2,grime=.35)
    Q=np.array([to(X*lim(z),np.full(nx,z),-.008) for z in Z]); P,F=grid(Q); F=F if fnorm(P,F)[0][:,1].sum()<0 else F[:,::-1]; m.add((P,F),'planks',0xb08a5c,T,0,ang=60,uv=uv[:,::-1],grime=.3)
    # binding
    e=[]
    for z in np.linspace(-H+rc,H-rc,m.n(14,4)): e.append((W,z))
    for q in np.linspace(0,PI/2,m.n(6,3))[1:]: e.append((W-rc+rc*np.cos(q),H-rc+rc*np.sin(q)))
    for x in np.linspace(W-rc,-W+rc,m.n(16,5))[1:]: e.append((x,H))
    e=np.array(e); e=np.vstack([e,-e]); B=to(e[:,0],e[:,1],-.004); m.add(tube(B,.0062,.0085,m.n(8,4),closed=True,up=(0,1,0)),'paint',BRASS,T,ang=60,wear=.25,grime=.3)
    if m.q==0:
        for x,z in e[::4]: p=to(x*(1-.018/W*np.sign(1)),z*(1-.012/H),.0012); m.add(dome(p,(0,1,0),.0042,.0028,7,2),'paint',BRASS,T,ang=60)
    # iron boss on its plate
    px,pz=.105,.128; G=np.array([to(np.linspace(-px,px,m.n(9,4)),np.full(m.n(9,4),z),.0035) for z in np.linspace(-pz,pz,m.n(9,4))]); P,F=grid(G); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add(plate(P,F,.003,0),'paint',BRASS,T,ang=45,wear=.35,min_q=1); q=to(0,0,.003); m.add(lathe([(.092,0),(.090,.003),(.078,.005),(.074,.012),(.068,.030),(.052,.048),(.030,.059),(.010,.063),(.0005,.0635)],q,(0,1,0),m.n(26,8),up=(0,0,1)),'paint',BRASS,T,ang=45,wear=.2)
    if m.q==0:
        for x in(-1,1):
            for z in(-1,1): p=to(x*(px-.014),z*(pz-.014),.0038); m.add(dome(p,(0,1,0),.0068,.004,8,2),'paint',BRASS,T,ang=60)
    # what is painted on it: wings and thunderbolts, one brush for the four quarters
    if m.q<2:
        lift=lambda x,z:to(x,z,.0016); st=.040 if m.q==0 else .06; k=3 if m.q==0 else 1
        def fig(K,mir=((1,1),(-1,1),(1,-1),(-1,-1)),c2=art):
            o=smooth_line([(x,z,0) for x,z in K],k,closed=True)[:,:2]
            for sx,sz in mir: P,F=flat(o*[sx,sz],lift,step=st); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add((P,F),'paint',c2,T,0,ang=80,uv=np.c_[P[:,0],P[:,2]],grime=.4,ao=.6)
        # three feathers to a wing
        for r0,l,a0,b_ in((.150,.150,.20,.022),(.150,.190,.52,.024),(.155,.245,.82,.026)):
            q=[]; 
            for t,w in((0,.35),(.25,.9),(.6,1.),(.85,.65),(1,.0)): q.append((r0+l*t,w))
            up=[];dn=[]
            for r,w in q: a=a0+(r-r0)*1.1; x,z=r*np.cos(a),r*np.sin(a)*1.18; n=np.array([-np.sin(a),np.cos(a)]); up.append((min(x+n[0]*w*b_,W-.03),z+n[1]*w*b_)); dn.append((min(x-n[0]*w*b_,W-.03),z-n[1]*w*b_))
            fig(up+dn[::-1][1:])
        bolt=[(0,.150),(.020,.225),(.006,.228),(.026,.305),(.010,.308),(.018,.372),(.030,.372),(0,.455),(-.030,.372),(-.002,.372),(-.012,.300),(.006,.298),(-.016,.222),(0,.220)]
        for sz in(1,-1): P,F=flat(np.array(bolt)*[sz,sz],lift,step=st); F=F if fnorm(P,F)[0][:,1].sum()>0 else F[:,::-1]; m.add((P,F),'paint',0xe6dcc0,T,0,ang=80,uv=np.c_[P[:,0],P[:,2]],grime=.35,ao=.6)
    if m.q==0:   # behind: battens, the grip, a strap for the forearm
        for z in(-.30,.30): p=np.array([to(x,z,-.014) for x in np.linspace(-W+.05,W-.05,9)]); m.add(tube(p,.0085,.0055,6,up=(0,1,0),shape=4),'planks',0x8a6844,T,ang=40)
        p=np.array([[c[0]+x,c[1]-.030,c[2]] for x in np.linspace(-.17,.17,5)]); 
def gladius(m,L=.52):
    X=(1,0,0); T=HAND; t=np.array([0,.03,.45,.78,.86,.95,1.]); w=np.array([.0275,.0280,.0255,.0280,.0240,.0090,.0006]); z=.062+t*(L-.02); n=len(t); R=[]
    for zz,ww in zip(z,w): k=.0042*min(1,ww/.02); R.append([(ww,0,zz),(ww*.42,k,zz),(0,k*1.25,zz),(-ww*.42,k,zz),(-ww,0,zz),(-ww*.42,-k,zz),(0,-k*1.25,zz),(ww*.42,-k,zz)])
    P,F=grid(np.array(R),cu=True); m.add((P,outward(P,F,(0,0,.3))),'paint',0xc2c8cc,T,ang=16,wear=.0,grime=.04,ao=.4)
    m.add(tube(np.array([[0,0,.044],[0,0,.050],[0,0,.060],[0,0,.066]]),[.036,.040,.040,.034],[.016,.019,.019,.015],m.n(16,6),up=(0,1,0),shape=2.8),'planks',0x6a4426,T,ang=45); m.add(tube(np.array([[0,0,.066],[0,0,.0685]]),.035,.015,m.n(14,5),up=(0,1,0),shape=2.8),'paint',BRASS,T,ang=45,min_q=1)
    k=m.n(17,5); zz=np.linspace(-.046,.044,k); m.add(tube(np.stack([zz*0,zz*0,zz],1),.0132+(.0016*np.cos(np.linspace(0,8*PI,k)) if m.q==0 else 0),.0118+(.0016*np.cos(np.linspace(0,8*PI,k)) if m.q==0 else 0),m.n(12,5),up=(0,1,0)),'none',0xcdbb94,T,ang=60)
    m.add(lathe([(.010,-.088),(.021,-.082),(.0275,-.068),(.0255,-.054),(.013,-.046)],(0,0,0),(0,0,1),m.n(16,6)),'planks',0x6a4426,T,ang=50); m.add(dome((0,0,-.087),(0,0,-1),.006,.006,8,2),'paint',BRASS,T,min_q=0)
def legionary(q=0,centurion=False):
    m=Man(q)
    if centurion:
        # discs won in other wars, on a harness of straps
        if q<2:
            for s in(1,-1):
                for i,y in enumerate((1.300,1.215,1.130)): c=torso(s*.42,y,.036); d=nz(c-[0,y,-.035]); m.add(lathe([(.0005,.0075),(.012,.0070),(.014,.0030),(.024,.0035),(.030,.0060),(.033,.0)],c,d,18),'paint',(0xc79a42,0xa9afb4)[i%2],w_spine,0,ang=45,wear=.3)
                L=torso(np.full(8,s*.42),np.linspace(1.08,1.36,8),.0335); m.add(strap(L,np.tile(nz([np.sin(s*.42),0,np.cos(s*.42)]),(8,1)),.020,.0026),'leather',LEATH,w_spine,0,ang=50)
            for y in(1.300,1.215,1.130): b=np.linspace(-.42,.42,9); L=torso(b,y,.0338); m.add(strap(L,np.c_[np.sin(b),b*0,np.cos(b)],.016,.0024),'leather',LEATH,w_spine,0,ang=50)
        import cloth; cloth.cloak(m,0x7d2420,0,y1=.70,off=.040)
    under(m,'short',lambda c:(c[:,1]>1.10)&(np.abs(c[:,0])<.125)&(c[:,1]<1.44)|(c[:,1]>1.485)&(np.abs(c[:,0])<.12),flat=lambda P:ss(.985,1.03,P[:,1])); bare_legs(m); caligae(m); segmentata(m); focale(m); cingulum(m); baldric(m,.030); scabbard(m); pugio(m); galea(m,dict(across=1,col=0x9c2a22) if centurion else None); scutum(m); gladius(m); return m
