# the skin of hands, bare arms and bare legs: one picture and one relief for all, tinted per man. Left hand only: the right one is its mirror
import sys; sys.path.insert(0,'/tmp/man'); import numpy as np, cv2, io, contextlib
from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf
with contextlib.redirect_stdout(io.StringIO()):
    from prep import *; import hand as HN
from ras import raster,fill
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
S=1024; HW,HB=716,676; hid=np.load('/tmp/ppl/ids.npz')['hand']; Hp=un(D['hand']['p'],np.int16).reshape(-1,3)/D['s']+[0,D['oy'],0]; Hn=un(D['hand']['nn'],np.int8).reshape(-1,3)/127.
new={int(b):i for i,b in enumerate(hid)}; Fh=[f for f in FU['body'] if all(a in new for a,_ in f)]
A0=lambda t:np.array([(t[0]-.5695)/.194*HW,(1-(t[1]-.0105)/.186)*HB])
isl={b for f in Fh for a,b in f if VT[b][1]<.3}
def armuv(P,back=1):   # arm: angle across, length down
    a=np.arctan2(P[2]+.066,P[1]-1.4545); return np.array([HW+8+(a/np.pi*.5+.5)*(S-HW-14),6+(abs(P[0])-.18)/(.72-.18)*(HB-12)])
def leguv(P,sx=1):
    a=np.arctan2(P[2]+.04,(P[0]*sx)-.092); return np.array([8+(P[1]-.05)/(1.0-.05)*(S-16),HB+8+(a/np.pi*.5+.5)*(S-HB-16)])
class Hand:
    """corners of the hand on the picture; the seam gives some of them two places"""
    def __init__(s):
        s.of=list(range(len(Hp))); s.uv=np.full((len(Hp),2),-9.*S); s.key={}; s.pl={}
        for f in Fh:
            for a,b in f: s.pl.setdefault(new[a],set()).add(b)
        for v,L in s.pl.items(): L=sorted(L); s.uv[v]=s.place(v,L[0]); s.key[(v,L[0])]=v
    def place(s,v,b): return A0(VT[b]) if b in isl else armuv(Hp[v])
    def get(s,v,b):
        if (v,b) in s.key: return s.key[(v,b)]
        i=len(s.of); s.of.append(v); s.uv=np.concatenate([s.uv,s.place(v,b)[None]]); s.key[(v,b)]=i; return i
    def tri(s,t):
        t=[int(v) for v in t]; L=[s.pl.get(v) for v in t]
        if any(not l for l in L): return t
        best=None
        for a in L[0]:
            q=[a]+[min(l,key=lambda b:9 if (b in isl)!=(a in isl) else np.hypot(*(VT[b]-VT[a]))) for l in L[1:]]; c=sum(np.hypot(*(VT[q[i]]-VT[q[j]])) for i in range(3) for j in range(i))
            if best is None or c<best[0]: best=(c,q)
        return [s.get(v,b) for v,b in zip(t,best[1])]
if __name__=='__main__':
    K=Hand(); T=[]
    for f in Fh: q=[K.get(new[a],b) for a,b in f]; T+=[[q[0],q[j],q[j+1]] for j in range(1,len(q)-1)]
    T=np.array(T); of=np.array(K.of); X=K.uv[T]; m=(X[:,:,0].max(1)<HW)&((X.max(1)-X.min(1)).max(1)<120); T=T[m]; X=X[m]; FW=np.zeros((len(Hp),6),np.float32)
    for i_,nm in enumerate(HN.names):
        if 'finger' in nm: FW[:,int(nm.split('finger')[1][0])]+=HN.w[hid][:,i_]
    O=raster(X,np.concatenate([Hp[of[T]],Hn[of[T]],FW[of[T]]],-1),S,S); cov=~np.isnan(O[...,0]); print('hand covers',cov.mean().round(2)); O=fill(O,14); o=O[...,:3].astype(float).copy(); n=O[...,3:6].astype(float).copy(); fg=O[...,6:].copy()
    yy,xx=np.mgrid[0:S,0:S]+.5; am=(xx>=HW)&(yy<HB); L_=.18+(yy-6)/(HB-12)*.54; th=((xx-HW-8)/(S-HW-14)-.5)*2*np.pi; R_=np.interp(L_,[.18,.30,.44,.52,.70],[.060,.050,.041,.043,.028]); o[am]=np.stack([L_,1.4545+np.cos(th)*R_,-.066+np.sin(th)*R_],-1)[am]; n[am]=np.stack([0*L_,np.cos(th),np.sin(th)],-1)[am]
    lg=yy>=HB; Y_=.05+(xx-8)/(S-16)*.95; tl=((yy-HB-8)/(S-HB-16)-.5)*2*np.pi; o[lg]=np.stack([.092+np.cos(tl)*.06,Y_,-.04+np.sin(tl)*.06],-1)[lg]; n[lg]=np.stack([np.cos(tl),0*tl,np.sin(tl)],-1)[lg]; hd=(xx<HW)&(yy<HB); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
    # a base tone of our own; the shader turns it into the tone of the man's face
    med=np.array([.735,.455,.325]); b=np.tile(med,(S,S,1)); rng=np.random.default_rng(3); ns=lambda sz,sd:cv2.resize(np.random.default_rng(sd).random((int(S/sz)+3,)*2).astype(np.float32),(S,S),interpolation=cv2.INTER_CUBIC)
    palm=ss(.1,-.5,n[...,1])*hd; b*=1-palm[...,None]*np.array([-.06,.05,.08]); b*=1+(gf(ns(50,1),3)-.5)[...,None]*[.10,.18,.20]+(ns(12,2)-.5)[...,None]*[.06,.11,.13]+(ns(3.4,3)-.5)[...,None]*[.03,.05,.055]
    H=np.zeros((S,S)); gl=np.zeros((S,S)); red=np.zeros((S,S)); wr=np.zeros((S,S))
    J={f:np.array(HN.fk(f,HN.POSE[f])[1]) for f in range(1,6)}; print({f:j.shape for f,j in J.items()})
    for f in range(1,6):
        j=J[f]; d=j[-1]-j[-2]; d/=np.linalg.norm(d); p=j[-2]-j[-3]; p/=np.linalg.norm(p); up=p-(p@d)*d; up=up/np.linalg.norm(up) if np.linalg.norm(up)>.15 else np.array([0,1.,0]); sd=np.cross(d,up)
        # the real end of the finger is where the skin ends, not where the last joint is said to be
        r=Hp-j[-1]; q=FW[:,f]>.6; tip=(r@d)[q].max(); r=o-j[-1]; a=r@d-tip; s=r@sd; w=.0056 if f!=1 else .0072; near=(fg[...,f]>.5)&(np.abs(s)<.013)&(a>-.030)&(a<.004)&((n@up)>.25)&hd&(np.linalg.norm(r,axis=-1)<.034)
        c=-.0078 if f!=1 else -.0092; l=.0066 if f!=1 else .0082; e=(np.abs(s)/w)**3.2+(np.abs(a-c)/l)**3.2; pl=near*ss(1.10,.86,e); rim=near*np.exp(-((e-1.14)/.18)**2); H+=pl*.00030-rim*.00045; gl=np.maximum(gl,pl); b=b*(1-pl[...,None])+(np.array([.66,.40,.32])*(1-.22*ss(c+.2*l,c-.8*l,a))[...,None]+np.array([.14,.17,.15])*ss(c+l*.62,c+l*.78,a)[...,None])*pl[...,None]; b*=1-.34*rim[...,None]
        for q in range(1,len(j)-1):   # folds over each finger joint
            dd=j[q+1]-j[q-1]; dd/=np.linalg.norm(dd); pp=j[q]-j[q-1]; pp/=np.linalg.norm(pp); qq=j[q+1]-j[q]; qq/=np.linalg.norm(qq); U=pp-qq; U=U/np.linalg.norm(U) if np.linalg.norm(U)>.1 else np.array([0,1.,0]); r=o-(j[q]+U*.006); a=r@dd; s=np.linalg.norm(r-a[...,None]*dd,axis=-1); m=(fg[...,f]>.35)*((n@U)>.15)*hd*np.exp(-(s/.0085)**4)*(np.abs(a)<.012); red=np.maximum(red,m*np.exp(-(a/.0062)**2)*.7)
            for k in(-.0042,-.0020,0,.0021,.0044): t_=np.exp(-((a-k-.0007*np.sin(s*700+k*900))/.00046)**2); H-=m*t_*.00022; wr=np.maximum(wr,m*t_*.7)
            m2=(fg[...,f]>.35)*((n@U)<-.25)*hd*np.exp(-(s/.012)**4)*(np.abs(a)<.006); H-=m2*np.exp(-(a/.0006)**2)*.00045; wr=np.maximum(wr,m2*np.exp(-(a/.0008)**2)*.8)
    wrist=np.array([.690,1.462,-.066]); back=ss(.10,.55,n[...,1])*hd
    for f in(2,3,4,5):
        k=J[f][0]; r=np.linalg.norm(o-(k+[0,.009,0]),axis=-1); red=np.maximum(red,.9*back*np.exp(-(r/.0085)**2)); ax=k-wrist; Lx=np.linalg.norm(ax); ax/=Lx; q=o-wrist; t=q@ax; e=q-t[...,None]*ax; s=np.hypot(e[...,0],e[...,2]); H+=back*np.exp(-(s/.0019)**2)*ss(0,.03,t)*ss(Lx+.002,Lx-.016,t)*.00050
    # veins wander over the back of the hand and up the forearm
    w1=ns(90,8)-.5; w2=ns(34,9)-.5; vein=np.exp(-((np.abs(((o[...,2]*52+w1*1.5+w2*.55+o[...,0]*7)%1)-.5))/.075)**2)*ss(.45,.62,ns(150,12)*.7+.3*ns(60,13)); vs=back*ss(.70,.72,o[...,0])*ss(.765,.750,o[...,0])+am*ss(.40,.50,L_)*.7; H+=gf(vein,1.6)*vs*.00050; b*=1-(gf(vein,2)*vs)[...,None]*np.array([.13,.07,.03])
    b=b*(1-red[...,None]*np.array([.02,.22,.20])); b*=1-wr[...,None]*np.array([.16,.26,.28])
    q,_=cKDTree(rng.random((62000,2))*S).query(np.stack([xx,yy],-1).reshape(-1,2)); q=q.reshape(S,S)/4.1; H-=np.exp(-(q/.34)**2)*.000040*(1-gl); H+=(ns(2.4,20)-.5)*.000035*(1-gl)
    hm=np.zeros((S*2,S*2),np.uint8)   # hair on forearms and shins
    for _ in range(5200):
        if rng.random()<.45: x0=HW+rng.random()*(S-HW); y0=rng.uniform(.42,1)*HB; dx,dy=rng.normal(0,2.5),rng.uniform(5,12)
        else: x0=rng.uniform(.08,.62)*S; y0=HB+rng.random()*(S-HB); dx,dy=-rng.uniform(5,13),rng.normal(0,2.5)
        cv2.line(hm,(int(x0*2),int(y0*2)),(int((x0+dx)*2),int((y0+dy)*2)),int(rng.uniform(60,170)),1,cv2.LINE_AA)
    hr=cv2.resize(hm,(S,S),interpolation=cv2.INTER_AREA).astype(np.float32)/255; hr[hd]=0
    dX=np.clip(gf(np.linalg.norm(np.gradient(o,axis=1),axis=-1),2),1.5e-4,2e-3); dY=np.clip(gf(np.linalg.norm(np.gradient(o,axis=0),axis=-1),2),1.5e-4,2e-3); g=np.stack([-np.gradient(H,axis=1)/dX,-np.gradient(H,axis=0)/dY],-1); cav=np.clip(1+(H-gf(H,3))*3200,.55,1.15)
    np.savez_compressed('/tmp/ppl/limbs.npz',col=b.astype(np.float32),g=g.astype(np.float32),cav=cav.astype(np.float32),gl=gl.astype(np.float32),hr=hr,med=med,cov=cov)
    p=np.clip(b*cav[...,None]*(1-.75*hr[...,None]),0,1)**(1/2.2)*255; sh=np.clip(-(g[...,0]*.4+g[...,1]*.5)+1,.3,1.7)[...,None]; cv2.imwrite('/tmp/ppl/limbs.jpg',np.hstack([p,np.clip(p*sh,0,255)])[...,::-1],[1,92])
