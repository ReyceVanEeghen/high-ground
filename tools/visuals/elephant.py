# sculpts the war elephant as one smooth surface (blended shapes -> marching cubes -> simplify). Own work, CC0.
import numpy as np, json, base64, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.ndimage import map_coordinates
B='/home/claude/work/build/'; LY=json.load(open(B+'kit/props.json'))['_layers']; L={n:i for i,n in enumerate(LY)}
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ell(p,c,r,yaw=0,roll=0):
    q=p-np.array(c)
    if yaw: s,co=np.sin(yaw),np.cos(yaw); q=np.stack([q[...,0]*co-q[...,2]*s,q[...,1],q[...,0]*s+q[...,2]*co],-1)
    if roll: s,co=np.sin(roll),np.cos(roll); q=np.stack([q[...,0]*co-q[...,1]*s,q[...,0]*s+q[...,1]*co,q[...,2]],-1)
    r=np.array(r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)+1e-6; return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def chain(p,pts,k=.05):
    d=None
    # smooth centre line
    P=np.array(pts,float);n=len(P);T=np.linspace(0,n-1,(n-1)*4+1);Q=[]
    for t in T:
        i=min(int(t),n-2);f=t-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,n-1)];Q.append(.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
    for i in range(len(Q)-1):
        e=cap(p,Q[i][:3],Q[i+1][:3],Q[i][3],Q[i+1][3]);d=e if d is None else smin(d,e,k)
    return d
def noise(p,s,seed):
    r=np.random.RandomState(seed);g=r.rand(24,24,24);q=(p*s)%23;return map_coordinates(g,[q[...,0].ravel(),q[...,1].ravel(),q[...,2].ravel()],order=1,mode='wrap').reshape(p.shape[:-1])-.5
def trunk(p): return chain(p,[(0,3.12,2.18,.40),(0,2.72,2.52,.315),(0,2.2,2.70,.245),(0,1.6,2.74,.195),(0,1.05,2.74,.155),(0,.70,2.88,.125),(0,.60,3.12,.105),(0,.70,3.28,.095)],.06)
def torso(p):
    d=ell(p,(0,2.50,-.10),(.90,.93,1.38)); d=smin(d,ell(p,(0,2.62,.80),(.80,.98,.70)),.35); d=smin(d,ell(p,(0,2.62,-.95),(.80,.92,.72)),.35)
    for s in(-1,1):
        d=smin(d,ell(p,(s*.52,2.0,.95),(.42,.75,.46)),.30); d=smin(d,ell(p,(s*.50,2.0,-.98),(.46,.80,.56)),.30)
    return d
def body(p):
    d=torso(p); d=smin(d,cap(p,(0,2.80,1.15),(0,3.02,1.80),.66,.52),.30)
    h=ell(p,(0,3.12,1.98),(.47,.58,.52))
    for s in(-1,1): h=smin(h,ell(p,(s*.17,3.50,1.90),(.27,.28,.34)),.14); h=smin(h,ell(p,(s*.27,2.86,2.12),(.22,.30,.30)),.16); h=smin(h,ell(p,(s*.33,3.20,2.22),(.13,.13,.17)),.10)
    d=smin(d,h,.16); d=smin(d,trunk(p),.14); d=smin(d,chain(p,[(0,2.70,2.05,.23),(0,2.48,2.30,.13),(0,2.40,2.46,.07)]),.10)
    for s in(-1,1):
        q=p.copy(); q[...,0]-=s*(.10*np.clip((1.75-p[...,2]),0,1)**2*1.6+.05*np.sin(p[...,1]*5+p[...,2]*3)); 
        e=ell(q,(s*.74,2.82,1.50),(.055,.70,.60),yaw=s*.42,roll=s*.10); e=smin(e,ell(q,(s*.66,2.50,1.55),(.05,.45,.36),yaw=s*.42),.12); d=smin(d,e,.07)
    d=smin(d,chain(p,[(0,3.12,-1.52,.12),(0,2.75,-1.80,.07),(0,2.1,-1.90,.05),(0,1.55,-1.88,.04)]),.10)
    # folds: rings on the trunk, loose skin on the flanks and neck
    y=p[...,1]; z=p[...,2]; tr=np.clip((z-2.30)/.25,0,1); d=d+tr*.010*np.sin((y+z*.2)*46)+(1-tr)*(.030*noise(p,2.2,1)+.016*noise(p,6.5,2)+.006*np.sin(y*30+noise(p,2,3)*9)*np.clip(1-abs(z-1.1)/.7,0,1))
    return d
def legF(p):
    d=chain(p,[(0,.10,0,.30),(0,-.40,.02,.385),(0,-.95,.06,.325),(0,-1.45,.0,.285),(0,-1.80,.02,.325),(0,-1.98,.04,.36)],.08); return np.maximum(d+.018*noise(p,5,4)+.007*np.sin(p[...,1]*34)*np.clip(1-abs(p[...,1]+1.05)/.5,0,1),-1.99-p[...,1])
def legR(p):
    d=chain(p,[(0,.10,-.02,.32),(0,-.36,.10,.42),(0,-.90,.08,.33),(0,-1.30,-.08,.275),(0,-1.78,-.02,.31),(0,-1.98,.02,.345)],.08); return np.maximum(d+.018*noise(p,5,5)+.007*np.sin(p[...,1]*34)*np.clip(1-abs(p[...,1]+1.15)/.5,0,1),-1.99-p[...,1])
def mesh(f,lo,hi,h,tris):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=f(P); V,F,_,_=marching_cubes(D,0,spacing=(h,)*3); V=V+np.array(lo); V=V.astype(np.float32)
    if len(F)>tris: V,F=fs.simplify(V,F.astype(np.int32),target_count=tris,agg=3)
    e=.012; N=np.stack([f(V+np.eye(3)[k]*e)-f(V-np.eye(3)[k]*e) for k in range(3)],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]]; fn=np.cross(b-a,c-a)
    if (fn*(N[F[:,0]])).sum()<0: F=F[:,::-1]
    return V,N,F
def ao(f,V,N):
    o=np.zeros(len(V))
    for i,s in enumerate((.06,.14,.30,.55)): o+=np.clip(s-f(V+N*s),0,None)/s*(.42,.3,.22,.16)[i]
    return np.clip(1-o,.25,1)
def part(V,N,F,col,lay,sc): return dict(V=V,N=N,F=F,C=np.clip(col,0,1),L=np.full(len(V),lay),sc=sc)
def tri(q): # triplanar-ish uv
    V,N=q['V'],np.abs(q['N']); a=(N[:,0]>=N[:,1])&(N[:,0]>=N[:,2]); b=~a&(N[:,1]>=N[:,2]); U=np.where(a[:,None],V[:,[2,1]],np.where(b[:,None],V[:,[0,2]],V[:,[0,1]])); return U*q['sc']
b6=lambda a:base64.b64encode(a.tobytes()).decode()
def pack(ps):
    V=[];N=[];C=[];Ls=[];U=[];F=[];o=0
    for q in ps: V.append(q['V']);N.append(q['N']);C.append(q['C']);Ls.append(q['L']);U.append(tri(q));F.append(q['F']+o);o+=len(q['V'])
    V,N,C,Ls,U,F=map(np.concatenate,(V,N,C,Ls,U,F)); c=(V.max(0)+V.min(0))/2; s=(V.max(0)-V.min(0))/2+1e-6
    s2=np.clip(C,0,1); return {'n':len(V),'c':c.round(5).tolist(),'s':s.round(5).tolist(),'p':b6(((V-c)/s*32767).round().astype('<i2')),'q':b6((N*127).round().astype('i1')),'u':b6(U.astype('<f4')),'uf':1,'l':b6((Ls+1).astype('u1')),'k':b6((s2*255).round().astype('u1')),'kn':3,'i':b6(F.astype('<u2').reshape(-1)),'t':len(F)}
def skin(f,V,N,y0=0):
    a=ao(f,V,N); m=.5+noise(V,1.3,7)*.5+noise(V,4,8)*.35; c=np.array([.190,.188,.186])*(.78+.5*m)[:,None]; up=np.clip(N[:,1],0,1); c=c+(np.array([.29,.265,.23])-c)*(up*.24)[:,None]
    y=V[:,1]+y0; mud=np.clip(1-y/1.1,0,1)*.6; c=c+(np.array([.165,.135,.10])-c)*mud[:,None]
    if y0==0:
        pk=np.clip((V[:,2]-2.55)/.5,0,1)*.35+np.clip((np.abs(V[:,0])-.88)/.2,0,1)*(V[:,2]>.9)*.40; c=c+(np.array([.36,.22,.18])-c)*np.clip(pk,0,.5)[:,None]
    return c*(a**1.25)[:,None]
def tint(V,N,f,c): return np.array(c)[None]*(ao(f,V,N)**1.0)[:,None]
out={}
V,N,F=mesh(body,(-1.5,.4,-2.2),(1.5,4.0,3.6),.045,9500); ps=[part(V,N,F,skin(body,V,N),L['leather'],.55)]
for s in(-1,1):
    tk=lambda p,s=s:chain(p,[(s*.25,2.72,2.30,.085),(s*.33,2.36,2.66,.082),(s*.37,2.12,3.06,.066),(s*.36,2.12,3.42,.044),(s*.31,2.26,3.66,.012)],.02); V,N,F=mesh(tk,(s*.33-.3,1.9,2.1),(s*.33+.3,2.95,3.8),.022,420); yl=np.clip((V[:,2]-2.4)/.5,0,1)[:,None]; ps.append(part(V,N,F,np.array([.30,.24,.15])*(1-yl)+np.array([.50,.46,.36])*yl,L['paint'],.3))
    gb=lambda p,s=s:ell(p,(s*.425,3.10,2.28),(.045,.045,.05)); V,N,F=mesh(gb,(s*.425-.08,3.0,2.2),(s*.425+.08,3.2,2.36),.018,90); ps.append(part(V,N,F,np.tile([.012,.008,.006],(len(V),1)),L['paint'],.3))
tf=lambda p:ell(p,(0,1.42,-1.88),(.075,.22,.075)); V,N,F=mesh(tf,(-.12,1.1,-2.05),(.12,1.75,-1.7),.025,200); ps.append(part(V,N,F,np.tile([.02,.016,.013],(len(V),1)),L['thatch'],.8)); out['eleB']=pack(ps)
for nm,f,nz in(('eleF',legF,.35),('eleK',legR,.32)):
    V,N,F=mesh(f,(-.65,-2.05,-.65),(.65,1.0,.75),.04,1500); ps=[part(V,N,F,skin(f,V,N,2.0),L['leather'],.55)]
    for a in(-.75,-.25,.25,.75):
        c=(np.sin(a)*.315,-1.88,np.cos(a)*.315+.03); n=lambda p,c=c,a=a:ell(p,c,(.075,.085,.05),yaw=-a); V,N,F=mesh(n,(c[0]-.14,-2.02,c[2]-.14),(c[0]+.14,-1.74,c[2]+.14),.025,70); ps.append(part(V,N,F,np.tile([.20,.165,.12],(len(V),1)),L['paint'],.3))
    out[nm]=pack(ps)
z0,z1=-1.12,.78
fold=lambda p:.022*np.sin(p[...,2]*13+np.sin(p[...,1]*3))*np.clip((3.2-p[...,1])/.6,0,1)
def rug(off,za,zb,yb): return lambda p:np.maximum(np.maximum(torso(p)-off-fold(p),np.maximum(za-p[...,2],p[...,2]-zb)),yb+.07*np.abs(np.sin(p[...,2]*5.2))-p[...,1])
f=rug(.075,z0,z1,2.06); V,N,F=mesh(f,(-1.2,1.9,-1.4),(1.2,3.8,1.0),.04,2600); out['eleC']=pack([part(V,N,F,tint(V,N,f,[1,1,1]),L['cloth'],.6)])
def trim(p): d=rug(.092,z0-.012,z1+.012,2.045)(p); q=np.minimum(np.minimum(p[...,2]-z0,z1-p[...,2]),(p[...,1]-2.06-.07*np.abs(np.sin(p[...,2]*5.2)))); return np.maximum(d,q-.085)
V,N,F=mesh(trim,(-1.2,1.9,-1.4),(1.2,3.8,1.0),.032,3200); out['eleG']=pack([part(V,N,F,np.tile([.55,.36,.10],(len(V),1)),L['cloth'],.6)])
# head cloth with gold edge
def headc(p): return np.maximum(body(p)-.035,np.maximum(np.abs(p[...,0])-.26*np.clip((p[...,1]-2.72)/.65,0,1),np.maximum(2.75-p[...,1],2.02-p[...,2]-(p[...,1]-3.4).clip(0)*.7)))
V,N,F=mesh(headc,(-.5,2.6,1.4),(.5,4.0,2.9),.034,1100); out['eleH']=pack([part(V,N,F,tint(V,N,headc,[1,1,1]),L['cloth'],.6)])
json.dump(out,open(B+'units/elephant.json','w')); print({k:(v['n'],v['t']) for k,v in out.items()})
