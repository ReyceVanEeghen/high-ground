"""What an armourer, a tailor and a painter need: surfaces measured on the body, plates with real edges, straps, rivets, emblems; light worked into the corners; three levels of detail."""
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from body import *
PI=np.pi; TAU=2*PI
def lin(h): return np.array([((h>>s&255)/255.)**2.2 for s in(16,8,0)]) if isinstance(h,(int,np.integer)) else np.asarray(h,float)
LAY=['none','cloth','outfit','leather','paint','plate','hessian','planks','thatch','skin','mail']
UVS=dict(cloth=2.4,outfit=2.4,leather=3.,paint=2.2,plate=2.2,hessian=5.,planks=1.6,thatch=3.,none=1.,skin=1.,mail=1.)
rng=np.random.default_rng(7)
def noise(P,f,s=0):
    """smooth, cheap, the same every time"""
    P=np.asarray(P)*f; o=np.zeros(len(P)); r=np.random.default_rng(100+s)
    for k in range(5): d=nz(r.normal(size=3)); o+=np.sin(P@d*(1+k*.55)+r.uniform(0,TAU))/(1+k*.4)
    return o/2.6
# ---------- measuring the body
def tree(P,F): return BVHTree.FromPolygons([Vector(p) for p in P],[list(map(int,dict.fromkeys(f))) for f in F])
_arm=BW[:,[BI[b] for b in('upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r')]].sum(1); _leg=BW[:,14:22].sum(1); _hd=BW[:,5]
TB=tree(BODY,[f for f in BF if _arm[f].max()<.5 and _hd[f].max()<.6]); TA=tree(BODY,BF); TH=tree(HEAD,BF)
def cast(t,o,d,far=2.):
    """the outermost point of the body in that direction"""
    d=Vector(nz(d)); h=t.ray_cast(Vector(o)+d*far,-d,far*1.02); return None if h[0] is None else (h[0]-Vector(o)).length
from scipy.ndimage import gaussian_filter1d as gf, map_coordinates as mc
class Tab:
    """a table of distances, smoothed, read at any point"""
    def __init__(s,U,V,fn,harm=None,sv=1.,closed=True):
        T=np.array([[fn(u,v) or np.nan for u in U] for v in V],float)
        for r in T:
            k=np.isnan(r)
            if k.all(): r[:]=0
            elif k.any(): r[k]=np.interp(np.flatnonzero(k),np.flatnonzero(~k),r[~k],period=len(r) if closed else None)
        bad=T.sum(1)==0
        if bad.any() and not bad.all():
            g=np.flatnonzero(~bad)
            for i in np.flatnonzero(bad): T[i]=T[g[np.abs(g-i).argmin()]]
        if harm: f=np.fft.rfft(T,axis=1); f*=np.exp(-(np.arange(f.shape[1])/harm)**4); T=np.fft.irfft(f,T.shape[1],axis=1)
        T=gf(T,sv,axis=0,mode='nearest'); s.T=T; s.U0,s.dU=U[0],U[1]-U[0]; s.V0,s.dV=V[0],V[1]-V[0]; s.c=closed
    def __call__(s,u,v):
        u=np.asarray(u,float); v=np.asarray(v,float); u,v=np.broadcast_arrays(u,v); x=(u-s.U0)/s.dU; y=np.clip((v-s.V0)/s.dV,0,s.T.shape[0]-1)
        T=np.concatenate([s.T,s.T[:,:1]],1) if s.c else s.T; x=x%s.T.shape[1] if s.c else np.clip(x,0,s.T.shape[1]-1)
        return mc(T,[y.ravel(),x.ravel()],order=1,mode='nearest').reshape(u.shape)
_th=np.arange(64)/64*TAU
def zc(y): return np.interp(y,[.60,.95,1.05,1.2,1.35,1.5],[-.035,-.035,-.030,-.034,-.045,-.050])
TORSO=Tab(_th,np.arange(.86,1.50,.0125),lambda a,y:(lambda r:min(r,.205) if r else r)(cast(TB,(0,y,zc(y)),(np.sin(a),0,np.cos(a)),.6)),harm=6,sv=1.6)
def torso(a,y,off=0.):
    """a point off meters from the trunk; a: 0 in front, going to his left"""
    a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float)); r=TORSO(a,y)+off; return np.stack([np.sin(a)*r,y+0.,zc(y)+np.cos(a)*r],-1)
ARMX=np.arange(.09,.70,.0125)
def _ax(x): return np.interp(x,[.09,.19,.45,.69],[1.440,1.4500,1.4540,1.4555]),np.interp(x,[.09,.19,.45,.69],[-.060,-.0654,-.073,-.0657])
ARM=Tab(_th,ARMX,lambda a,x:cast(TA,(x,_ax(x)[0],_ax(x)[1]),(0,np.cos(a),np.sin(a)),.32),harm=6,sv=1.5)
def arm(s,a,x,off=0.):
    """round the arm: a 0 on top, going forward"""
    a,x=np.broadcast_arrays(np.asarray(a,float),np.asarray(x,float)); r=ARM(a,x)+off; y0,z0=_ax(x); return np.stack([s*x,y0+np.cos(a)*r,z0+np.sin(a)*r],-1)
def _lx(y): return np.interp(y,[.03,.0865,.5425,.70,.90],[.0935,.0920,.1000,.0995,.095]),np.interp(y,[.03,.0865,.30,.5425,.70,.90],[-.075,-.080,-.066,-.040,-.036,-.036])
LEG=Tab(_th,np.arange(.075,.86,.0125),lambda a,y:cast(TA,(_lx(y)[0],y,_lx(y)[1]),(np.sin(a),0,np.cos(a)),.12),harm=7,sv=1.1)
def leg(s,a,y,off=0.):
    a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float)); r=LEG(a,y)+off; x0,z0=_lx(y); return np.stack([s*(x0+np.sin(a)*r),y+0.,z0+np.cos(a)*r],-1)
HC=np.array([0,1.715,-.006])
SKULL=Tab(_th,np.linspace(-1.25,PI/2,46),lambda a,e:cast(TH,HC,(np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)),.5),harm=5,sv=1.4)
def skull(a,e,off=0.):
    a,e=np.broadcast_arrays(np.asarray(a,float),np.asarray(e,float)); r=SKULL(a,e)+off; return np.stack([np.sin(a)*np.cos(e)*r,HC[1]+np.sin(e)*r,HC[2]+np.cos(a)*np.cos(e)*r],-1)
# ---------- making things
def grid(P,cu=False,cv=False):
    """points in rows and columns -> points, quads"""
    P=np.asarray(P,float); m,n=P.shape[:2]; I=np.arange(m*n).reshape(m,n); 
    if cu: I=np.concatenate([I,I[:,:1]],1)
    if cv: I=np.concatenate([I,I[:1]],0)
    return P.reshape(-1,3),np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
def fnorm(P,F):
    a=P[F[:,0]];b=P[F[:,1]];c=P[F[:,2]];d=P[F[:,3]]; n=np.cross(c-a,d-b); l=np.linalg.norm(n,axis=1,keepdims=True); return n/np.maximum(l,1e-12),l[:,0]
def vnorm(P,F):
    n,l=fnorm(P,F); N=np.zeros_like(P)
    for k in range(4): np.add.at(N,F[:,k],n*l[:,None])
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def outward(P,F,c):
    """faces look away from c"""
    n,_=fnorm(P,F); return F if ((P[F].mean(1)-c)*n).sum()>0 else F[:,::-1]
def plate(P,F,t,lip=.010,full=False,bevel=.0012):
    """thickness: a rounded edge and a turned lip behind it (or the whole back)"""
    N=vnorm(P,F); E={}
    for f in F:
        q=[v for i,v in enumerate(f) if v!=f[i-1]]
        for i in range(len(q)): E[(q[i],q[(i+1)%len(q)])]=1
    bd=[(a,b) for a,b in E if (b,a) not in E]; vs=sorted({v for e in bd for v in e}); mp={v:i for i,v in enumerate(vs)}; n=len(P); m=len(vs); V=np.array(vs); 
    into=np.zeros((m,3)); cnt=np.zeros(m)
    for a,b in bd:
        d=nz(np.cross(N[a],P[b]-P[a])); into[mp[a]]+=d; into[mp[b]]+=d
    into/=np.maximum(np.linalg.norm(into,axis=1,keepdims=True),1e-9); R1=P[V]-N[V]*t*.5-into*bevel; R2=P[V]-N[V]*t; out=[P,R1,R2]; G=[F]; S=lambda k,a:n+k*m+mp[a]
    G.append(np.array([[b,a,S(0,a),S(0,b)] for a,b in bd])); G.append(np.array([[S(0,b),S(0,a),S(1,a),S(1,b)] for a,b in bd]))
    if full: Q=P-N*t; o=n+2*m; out.append(Q); G.append(F[:,::-1]+o); G.append(np.array([[S(1,b),S(1,a),o+a,o+b] for a,b in bd]))
    elif lip: out.append(R2+into*lip); G.append(np.array([[S(1,b),S(1,a),S(2,a),S(2,b)] for a,b in bd]))
    return np.concatenate(out),np.concatenate(G)
def smooth_line(L,k=4,closed=False):
    """a line through the points, k steps between each"""
    L=np.asarray(L,float); n=len(L); o=[]
    for i in range(n if closed else n-1):
        g=lambda j:L[j%n] if closed else L[min(max(j,0),n-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for q in range(k): t=q/k; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: o.append(L[-1])
    return np.array(o)
def frames(L,up,closed=False):
    T=np.roll(L,-1,0)-np.roll(L,1,0) if closed else np.gradient(L,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9); U=np.asarray(up,float); U=np.broadcast_to(U,L.shape); X=np.cross(U,T); X/=np.maximum(np.linalg.norm(X,axis=1,keepdims=True),1e-9); return X,np.cross(T,X),T
def tube(L,rx,ry=None,n=10,up=(0,1,0),closed=False,cap=True,shape=2.):
    """a rope, rod, moulding. rx, ry: along the line; shape 2 round, more: squarer"""
    L=np.asarray(L,float); m=len(L); X,Y,T=frames(L,up,closed); rx=np.broadcast_to(np.asarray(rx,float),(m,)); ry=rx if ry is None else np.broadcast_to(np.asarray(ry,float),(m,)); a=np.arange(n)/n*TAU; ca,sa=np.cos(a),np.sin(a); e=2/shape; ca=np.sign(ca)*np.abs(ca)**e; sa=np.sign(sa)*np.abs(sa)**e
    P=L[:,None]+X[:,None]*(ca*rx[:,None])[...,None]+Y[:,None]*(sa*ry[:,None])[...,None]; V,F=grid(P,cu=True,cv=closed); F=F[:,::-1]
    if cap and not closed:
        for e_,o in((0,0),(m-1,(m-1)*n)):
            c=len(V); V=np.vstack([V,L[e_]]); q=np.array([[o+j,o+(j+1)%n,c,c] for j in range(n)]); F=np.vstack([F,q if e_==0 else q[:,::-1]])
    return V,outward(V,F,L.mean(0)) if m<4 else F if _outer(V,F,L,n,m) else F[:,::-1]
def _outer(V,F,L,n,m):
    k=(m//2)*n; f=F[(F[:,0]//n==m//2)|(F[:,1]//n==m//2)][:n]; nn,_=fnorm(V,f); return ((V[f].mean(1)-L[m//2])*nn).sum()>0
def strap(L,N,w,t=.0022,crown=.0008,closed=False):
    """a band w wide lying on a surface: L its middle, N away from the skin"""
    L=np.asarray(L,float); N=np.asarray(N,float); T=np.roll(L,-1,0)-np.roll(L,1,0) if closed else np.gradient(L,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-9); S=np.cross(N,T); S/=np.maximum(np.linalg.norm(S,axis=1,keepdims=True),1e-9); w=np.broadcast_to(np.asarray(w,float),(len(L),))[:,None]/2; e=.0009
    R=[L-S*w,L-S*w+N*(t-e),L-S*(w-e)+N*t,L+N*(t+crown),L+S*(w-e)+N*t,L+S*w+N*(t-e),L+S*w]; P,F=grid(np.stack(R,1),cv=closed); n,_=fnorm(P,F); k=np.repeat(np.arange(len(F)//6),6)[:len(F)]
    if (n[2::6]*N[:len(n[2::6])]).sum()<0: F=F[:,::-1]
    return P,F
def dome(c,n,r,h,k=8,rows=2,base=.35):
    """a rivet, a boss: c on the surface, n outward"""
    if r<.0078: k,rows=min(k,6),2
    n=nz(n); u=nz(np.cross(n,[0,1,0] if abs(n[1])<.9 else [1,0,0])); v=np.cross(n,u); a=np.arange(k)/k*TAU; P=[]; 
    for i in range(rows+1): t=i/rows*PI/2*(1-.0); 
    R=[[c+(u*np.cos(b)+v*np.sin(b))*r*np.cos(i/rows*PI/2*.999)+n*h*np.sin(i/rows*PI/2) for b in a] for i in range(rows)]; P,F=grid(np.array(R),cu=True); P=np.vstack([P,c+n*h]); o=(rows-1)*k; F=np.vstack([F,[[o+j,o+(j+1)%k,len(P)-1,len(P)-1] for j in range(k)]]); return P,outward(P,F,c-n*r)
def lathe(pr,c,ax=(0,0,1),n=16,sx=1.,sy=1.,up=(0,1,0)):
    """pr: (radius, height along ax)"""
    ax=nz(ax); u=nz(np.cross(up,ax)); v=np.cross(ax,u); a=np.arange(n)/n*TAU; P=np.array([[np.asarray(c)+u*np.cos(b)*r*sx+v*np.sin(b)*r*sy+ax*h for b in a] for r,h in pr]); P,F=grid(P,cu=True); return P,F
def flat(poly,to,h=0.,step=.03):
    """a painted figure: a smooth outline filled with triangles small enough to follow the board. to(x,y)->point"""
    p=[Vector((x,y,0)) for x,y in poly]; T=[list(t) for t in tessellate_polygon([p])]; V=[tuple(q) for q in np.asarray(poly,float)]; 
    for _ in range(6):
        big=False; E={}; o=[]
        def mid(a,b):
            k=(min(a,b),max(a,b))
            if k not in E: E[k]=len(V); V.append(tuple((np.array(V[a])+np.array(V[b]))/2))
            return E[k]
        L=lambda a,b:np.hypot(V[a][0]-V[b][0],V[a][1]-V[b][1])
        cut={k:1 for t in T for k in[tuple(sorted((t[i],t[(i+1)%3]))) for i in range(3)] if L(*k)>step}
        for t in T:
            a,b,c=t; m=[mid(x,y) if tuple(sorted((x,y))) in cut else None for x,y in((a,b),(b,c),(c,a))]; k=sum(x is not None for x in m)
            if k==0: o.append(t); continue
            big=True
            while (k==1 and m[0] is None) or (k==2 and m[2] is not None): a,b,c=b,c,a; m=m[1:]+m[:1]
            if k==1: o+=[[a,m[0],c],[m[0],b,c]]
            elif k==2: o+=[[a,m[0],c],[m[0],m[1],c],[m[0],b,m[1]]]
            else: o+=[[a,m[0],m[2]],[m[0],b,m[1]],[m[2],m[1],c],[m[0],m[1],m[2]]]
        T=o
        if not big: break
    V=np.array(V); P=to(V[:,0],V[:,1]); return P,np.array([[a,b,c,c] for a,b,c in T])
def weld(L,eps=2e-4):
    """patches that share an edge become one skin"""
    P=np.concatenate([p for p,_ in L]); o=np.cumsum([0]+[len(p) for p,_ in L[:-1]]); F=np.concatenate([f+k for (_,f),k in zip(L,o)]); from scipy.spatial import cKDTree; t=cKDTree(P); mp=np.arange(len(P))
    for i,j in t.query_pairs(eps):
        a,b=mp[i],mp[j]
        while mp[a]!=a: a=mp[a]
        while mp[b]!=b: b=mp[b]
        mp[max(a,b)]=min(a,b)
    for i in range(len(mp)):
        while mp[mp[i]]!=mp[i]: mp[i]=mp[mp[i]]
    F=mp[F]; u=np.unique(F); k=np.full(len(P),-1); k[u]=np.arange(len(u)); F=k[F]; q=[]
    for f in F:
        d=[]
        for v in f:
            if v not in d: d.append(v)
        if len(d)==4: q.append(d)
        elif len(d)==3: q.append(d+[d[2]])
    return P[u],np.array(q)
def rims(F):
    """the open edges, as closed walks"""
    E={}
    for f in F:
        q=[v for i,v in enumerate(f) if v!=f[i-1]]
        for i in range(len(q)): E[(q[i],q[(i+1)%len(q)])]=1
    nx={a:b for a,b in E if (b,a) not in E}; out=[]
    while nx:
        a=next(iter(nx)); w=[a]; b=nx.pop(a)
        while b in nx and b!=w[0]: w.append(b); b=nx.pop(b)
        out.append(w)
    return out
def thin(P,F,W,n):
    """the same shape in about n triangles"""
    T=np.array([t for f in F for t in ([[f[0],f[1],f[2]]] if len(set(f))==3 or len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]])],int); T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    if len(T)<=n: return P,F,W
    me=bpy.data.meshes.new('t'); me.from_pydata(P.tolist(),[],T.tolist()); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob); d=ob.modifiers.new('d','DECIMATE'); d.ratio=n/len(T); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); Q=np.array([v.co for v in e.vertices]).reshape(-1,3); G=np.array([list(p.vertices)[:3] for p in e.polygons]).reshape(-1,3); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    if not len(G): return P[:0],np.zeros((0,4),int),W[:0]
    from scipy.spatial import cKDTree; W=W[cKDTree(P).query(Q)[1]]; return Q,np.c_[G,G[:,2]],W
# ---------- the man
class Man:
    def __init__(s,q=0): s.q=q; s.parts=[]; s.k=[1.,.62,.42,.28][q]
    def n(s,x,lo=3): return max(lo,int(round(x*s.k)))
    def add(s,PF,lay,col,w,team=0.,ang=40,uv=None,wear=0.,grime=.12,var=.05,seed=None,mirror=False,ao=1.,min_q=9,two=False):
        """w: {bone: share}, or a function of the points, or 'skin' (as the skin under it). wear: how bright the edges are rubbed. min_q: left out of copies coarser than this"""
        if s.q>min_q: return
        P,F=PF; P=np.asarray(P,float); F=np.asarray(F,int); W=s.weigh(P,w); s.parts.append(dict(P=P,F=F,L=LAY.index(lay),C=lin(col) if np.ndim(col)<2 else np.asarray(col,float),W=W,t=team,ang=ang,uv=uv,wear=wear,grime=grime,var=var*rng.uniform(-1,1),ao=ao))
        if mirror:
            Q=P*[-1,1,1]; W2=s.mirror(W); s.parts.append({**s.parts[-1],'P':Q,'F':F[:,::-1],'W':W2,'var':var*rng.uniform(-1,1),'uv':uv})
    def mirror(s,W):
        o=W.copy()
        for b in BONES:
            if b.endswith('_l'): i,j=BI[b],BI[b[:-1]+'r']; o[:,i]=W[:,j]; o[:,j]=W[:,i]
        return o
    def weigh(s,P,w):
        if isinstance(w,str):
            from scipy.spatial import cKDTree
            if not hasattr(Man,'_t'): Man._t=cKDTree(BODY)
            d,i=Man._t.query(P,k=6); g=1/(d+.004)**2; g/=g.sum(1,keepdims=True); return (BW[i]*g[...,None]).sum(1)
        if callable(w): return w(P)
        if isinstance(w,np.ndarray): return w
        W=np.zeros((len(P),NB)); 
        for b,v in w.items(): W[:,BI[b]]=v
        return W/W.sum(1,keepdims=True)
    def tris(s): return sum(int((p['F'][:,2]!=p['F'][:,3]).sum())+len(p['F']) for p in s.parts)
    def fit(s,n):
        """down to n triangles in all: pieces of one stuff are thinned together, the smallest are dropped"""
        t=s.tris()
        if t<=n: return s
        G={}
        for p in s.parts:
            if p['C'].ndim>1: k=('own',id(p))
            else: k=(p['L'],tuple(np.round(p['C'],2)),p['t'],p['W'][:,22].mean()>.5,p['W'][:,BI['lowerarm_l']].mean()>.95,p['W'][:,5].mean()>.9)
            G.setdefault(k,[]).append(p)
        out=[]
        for k,L in G.items():
            o=0;P=[];F=[];W=[];U=[]
            for p in L: P.append(p['P']);F.append(p['F']+o);W.append(p['W']);U.append(p['uv'] if p['uv'] is not None else unwrap(p['P'],vnorm(p['P'],p['F'])));o+=len(p['P'])
            P,F,W,U=map(np.concatenate,(P,F,W,U)); m=int((F[:,2]!=F[:,3]).sum())+len(F); Q,F2,W2=thin(P,F,W,max(4,int(n*m/t)))
            if len(F2):
                from scipy.spatial import cKDTree; out.append({**L[0],'P':Q,'F':F2,'W':W2,'uv':U[cKDTree(P).query(Q)[1]],'ang':max(55,L[0]['ang']),'wear':0.,'var':0.})
        s.parts=out; return s
    def sizes(s):
        return sorted(((len(p['F']),LAY[p['L']],i) for i,p in enumerate(s.parts)),reverse=True)
    def bake(s,rays=40,body=True,tri=True):
        """every part: corners split where they are sharp, light in the hollows, cloth and metal laid out in meters"""
        Va=[];Fa=[];o=0
        for p in s.parts: Va.append(p['P']); Fa+=[[v+o for v in f] for f in p['F']]; o+=len(p['P'])
        own=tree(np.concatenate(Va),Fa); bt=[own]+([TA] if body else []); k=np.arange(rays)+.5; ph=np.arccos(1-k/rays); th=PI*(1+5**.5)*k; D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]; out=dict(P=[],N=[],U=[],L=[],C=[],T=[],W=[],I=[]); base=0
        for p in s.parts:
            P,F,N,src=split(p['P'],p['F'],p['ang']); n=len(P); C=np.tile(p['C'],(n,1)) if p['C'].ndim==1 else p['C'][src]; lay=LAY[p['L']]
            a=np.ones(n)
            if p['ao'] and rays:
                R=.16
                for i in range(n):
                    z=N[i]; x=np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0]); x/=np.linalg.norm(x)+1e-9; y=np.cross(z,x); og=Vector(P[i]+z*.0022); h=0.
                    for d in D:
                        dv=Vector(d[0]*x+d[1]*y+d[2]*z)
                        for t in bt:
                            r=t.ray_cast(og,dv,R)
                            if r[0] is not None: h+=1-.6*r[3]/R; break
                    a[i]=1-h/rays
                a=1-(1-a)*p['ao']
            sh=.26+.74*np.clip(a*1.30,0,1)
            C=C*(1+p['var'])
            if p['wear']:
                e=np.zeros(len(p['P'])); E={}
                for f in p['F']:
                    q=[v for i,v in enumerate(f) if v!=f[i-1]]
                    for i in range(len(q)): k2=tuple(sorted((q[i],q[(i+1)%len(q)]))); E.setdefault(k2,[]).append(f)
                fn,_=fnorm(p['P'],p['F'])
                ed={}
                for fi,f in enumerate(p['F']):
                    q=[v for i,v in enumerate(f) if v!=f[i-1]]
                    for i in range(len(q)): ed.setdefault(tuple(sorted((q[i],q[(i+1)%len(q)]))),[]).append(fi)
                for k2,l in ed.items():
                    if len(l)==2 and (fn[l[0]]@fn[l[1]])<.82: e[list(k2)]=1
                C=C*(1+p['wear']*(e[src]*(.55+.45*noise(P,38,3)))[:,None])
            g=p['grime']*np.clip(.5+noise(P,9,5)*.7+noise(P,31,6)*.35,0,1)*np.interp(P[:,1],[0,.35,1.,1.8],[2.6,1.6,1.,.75]); g=np.clip(g,0,.75)[:,None]; C=C*(1-g*.75) if lay in('paint','plate','mail') else C*(1-g)+np.array([.105,.080,.055])*g
            C=C*sh[:,None]; out['P'].append(P); out['N'].append(N); out['C'].append(np.clip(C,0,2)); out['L'].append(np.full(n,p['L'])); out['T'].append(np.full(n,p['t'])); out['W'].append(p['W'][src]); out['U'].append((p['uv'][src] if p['uv'] is not None else unwrap(P,N))*UVS[lay]); q=[]
            for f in F: q+= [[f[0],f[1],f[2]]] if len(set(f))==3 and f[2]==f[3] else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]
            q=np.array(q); q=q[(q[:,0]!=q[:,1])&(q[:,1]!=q[:,2])&(q[:,0]!=q[:,2])]; out['I'].append(q+base); base+=n
        return {k:np.concatenate(v) for k,v in out.items()}
def split(P,F,ang):
    """a corner of its own for every side of a sharp edge"""
    fn,l=fnorm(P,F); c=np.cos(np.radians(ang)); by=[[] for _ in P]
    for i,f in enumerate(F):
        for v in dict.fromkeys(f.tolist()): by[v].append(i)
    G=F.copy(); nP=[];nN=[];src=[]
    for v,L in enumerate(by):
        if not L: continue
        gr=[]
        for i in L:
            for g in gr:
                if any(fn[i]@fn[j]>c for j in g): g.append(i); break
            else: gr.append([i])
        i=0
        while i<len(gr):
            j=i+1
            while j<len(gr):
                if any(fn[a]@fn[b]>c for a in gr[i] for b in gr[j]): gr[i]+=gr.pop(j); j=i+1
                else: j+=1
            i+=1
        for g in gr:
            n=(fn[g]*l[g][:,None]).sum(0); m=np.linalg.norm(n); k=len(nP); nP.append(P[v]); nN.append(n/m if m>1e-14 else np.array([0,1.,0])); src.append(v)
            for i in g: G[i][F[i]==v]=k
    return np.array(nP),G,np.array(nN),np.array(src)
def unwrap(P,N):
    """meters along the surface, seen from the side it faces most"""
    a=np.abs(N); m=a.argmax(1); cyl=np.arctan2(P[:,0],P[:,2]+.04); r=np.hypot(P[:,0],P[:,2]+.04); U=np.where((m==1)[:,None],P[:,[0,2]],np.where((m==0)[:,None],P[:,[2,1]],P[:,[0,1]])); return U
# ---------- how things move
def wmix(*L):
    """[(points -> share, bone)...]"""
    def f(P):
        W=np.zeros((len(P),NB))
        for g,b in L: W[:,BI[b]]+=np.maximum(0,g(P) if callable(g) else np.full(len(P),float(g)))
        return W/np.maximum(W.sum(1,keepdims=True),1e-9)
    return f
def spine(y):
    """the whole of a stiff hoop bends at one height"""
    k=np.array([.96,1.09,1.20,1.34]); v=[np.interp(y,k,np.eye(4)[i]) for i in range(4)]; return {BONES[i]:float(v[i]) for i in range(4) if v[i]>1e-4}
def w_spine(P):
    W=np.zeros((len(P),NB))
    for i in range(4): W[:,i]=np.interp(P[:,1],[.96,1.09,1.20,1.34],np.eye(4)[i])
    return W
def w_shoulder(P):
    x=np.abs(P[:,0]); u=ss(.125,.250,x); c=(1-u)*ss(.05,.12,x)*.75; W=np.zeros((len(P),NB)); L=P[:,0]>0; W[:,3]=1-u-c
    for m,sd in((L,'l'),(~L,'r')): W[m,BI['clavicle_'+sd]]=c[m]; W[m,BI['upperarm_'+sd]]=u[m]
    return W
def w_skirt(P):
    """hanging from the hips, pushed by the thighs, more the lower it is"""
    x=P[:,0]; t=np.clip((.985-P[:,1])/.10,0,1); t=t*t*(3-2*t)*np.interp(P[:,2],[-.12,-.03],[.70,.94]); s=ss(-.06,.06,x); W=np.zeros((len(P),NB)); W[:,0]=1-t; W[:,BI['thigh_l']]=t*s; W[:,BI['thigh_r']]=t*(1-s); return W
def calf(P): 
    W=np.zeros((len(P),NB)); L=P[:,0]>0; f=ss(.135,.075,P[:,1]); k=ss(.50,.60,P[:,1])*.5
    for m,sd in((L,'l'),(~L,'r')): W[m,BI['foot_'+sd]]=f[m]; W[m,BI['calf_'+sd]]=(1-f[m])*(1-k[m]); W[m,BI['thigh_'+sd]]=(1-f[m])*k[m]
    return W
HEADW={'head':1.}; SHIELD={'lowerarm_l':1.}; HAND={'weapon':1.}
