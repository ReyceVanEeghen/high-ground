# from the fine cloth to what the game draws: light copies that share their corners, pattern pieces laid flat on a picture, and the folds of the fine cloth as slopes on it
import sys,json,base64,io; sys.path.insert(0,'/tmp/man'); import numpy as np, bpy, cv2; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf; from ras import raster,fill
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); S=1024
def tri(F): return np.array([t for f in F for t in ([f[:3]] if f[2]==f[3] else [f[:3],[f[0],f[2],f[3]]])])
def nn(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,k],n) for k in range(3)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def thin(P,T,n):
    me=bpy.data.meshes.new('t'); me.from_pydata(P.tolist(),[],T.tolist()); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob); m=ob.modifiers.new('d','DECIMATE'); m.ratio=n/len(T); m.use_collapse_triangulate=True; e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q=np.array([v.co for v in e.vertices]); ix=cKDTree(P).query(q)[1]; R=[[int(ix[v]) for v in p.vertices] for p in e.polygons]; bpy.data.objects.remove(ob); return np.array([t for t in R if len(set(t))==3])
# ---- pattern pieces. piece(c): which one a triangle belongs to; place(p,k): where a corner lies on it, in texels
def jp(c):
    if abs(c[0])>.192+.05*max(0,1.40-c[1]): a=np.arctan2(c[2]+.066,c[1]-1.4545); return ('L' if c[0]>0 else 'R')+('+' if a>0 else '-')
    return 'F' if c[2]>-.050 else 'B'
def jl(p,k):
    x,y,z=p
    if k[0] in 'LR':
        a=np.arctan2(z+.066,y-1.4545); 
        if abs(a)>2.2: a=abs(a)*(1 if k[1]=='+' else -1)+0*(a)
        return [(0 if k[0]=='L' else 512)+6+(min(max(abs(x),.17),.69)-.17)/.52*500, 646+(a/np.pi*.5+.5)*372]
    zz=(z+.050)*(1 if k=='F' else -1); th=np.arctan2(x,max(zz,.004)+.0); u1=th*.160; u2=x*1.5; b=ss(1.33,1.42,y); u=u1*(1-b)+u2*b; t=y if y<1.40 else 1.40+np.arctan2(y-1.40,max(zz,.002))*.102; return [(0 if k=='F' else 512)+256+np.clip(u/.262,-1,1)*250, 634-(t-.895)/(1.575-.895)*628]
def tp(c): a=np.arctan2(c[2]+.045,(abs(c[0])-.088)); return ('L' if c[0]>0 else 'R')+('+' if a>0 else '-')
def tl(p,k):
    x=p[0]*(1 if k[0]=='L' else -1); a=np.arctan2(p[2]+.045,x-.088)
    if abs(a)>2.2: a=abs(a)*(1 if k[1]=='+' else -1)
    return [(0 if k[0]=='L' else 512)+256+a/np.pi*250, 1018-(p[1]-.225)/(1.045-.225)*1012]
SP={'jacket':(jp,jl,(3000,1250,420,200)),'trousers':(tp,tl,(2300,850,290,160))}
def bake(n):
    d=np.load(f'/tmp/ppl/g_{n}.npz'); P,W=d['P'],d['W']; T=tri(d['F'].tolist()); N=nn(P,T); piece,place,lod=SP[n]; L=[]; print(n,'fine',len(P),len(T))
    for k in lod: L.append(thin(P,T,k)); print(' copy',len(L[-1]),end='')
    # the corners of the light copy that is seen from nearest lie on the evened-out cloth; what is lost comes back from the picture
    key={}; of=[]; uv=[]; IX=[]
    for t3 in L:
        I=[]
        for t in t3:
            k=piece(P[t].mean(0)); r=[]
            for v in t:
                q=(int(v),k)
                if q not in key: key[q]=len(of); of.append(int(v)); uv.append(place(P[v],k))
                r.append(key[q])
            I.append(r)
        IX.append(np.array(I))
    of=np.array(of); uv=np.array(uv,float); # one corner, one piece: join the two halves of a round piece where the split is not needed
    print(' corners',len(of)); I0=IX[0]; Ln=nn(P,L[0]); 
    nl=np.zeros_like(P); used=np.unique(L[0]); nl[used]=Ln[used]; m=np.linalg.norm(nl,axis=1)<.5; nl[m]=N[m]
    X=uv[I0]; ok=(X.max(1)-X.min(1)).max(1)<300; print(' long triangles',int((~ok).sum())); I1=I0[ok]; X=X[ok]; Pt=P[of[I1]]; e1=Pt[:,1]-Pt[:,0]; e2=Pt[:,2]-Pt[:,0]; u1=X[:,1]-X[:,0]; u2=X[:,2]-X[:,0]; det=u1[:,0]*u2[:,1]-u1[:,1]*u2[:,0]; det=np.where(np.abs(det)<1e-6,1e-6,det); Tu=(e1*u2[:,1:2]-e2*u1[:,1:2])/det[:,None]; Tv=(e2*u1[:,0:1]-e1*u2[:,0:1])/det[:,None]
    fn=np.cross(e1,e2); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
    # gradients of u and v over the cloth, as the card works them out
    gu=np.cross(Tv,fn); gu/=((gu*Tu).sum(1,keepdims=True)+1e-12); gv=np.cross(fn,Tu); gv/=((gv*Tv).sum(1,keepdims=True)+1e-12); mx=np.maximum(np.linalg.norm(gu,axis=1),np.linalg.norm(gv,axis=1))[:,None]; gu/=mx; gv/=mx
    A=np.concatenate([Pt,nl[of[I1]],np.repeat(gu[:,None],3,1),np.repeat(gv[:,None],3,1)],-1); O=raster(X,A,S,S); cov=~np.isnan(O[...,0]); print(' covers',cov.mean().round(2))
    bt=BVHTree.FromPolygons([Vector(p) for p in P],T.tolist()); iy,ix=np.where(cov); q=O[iy,ix]; n0=q[:,3:6]/(np.linalg.norm(q[:,3:6],axis=1,keepdims=True)+1e-9); hn=n0.copy(); ht=np.zeros(len(q))
    for i in range(len(q)):
        o=q[i,:3]+n0[i]*.020; h=bt.ray_cast(Vector(o),Vector(-n0[i]),.045)
        if h[0] is None: continue
        t=T[h[2]]; a,b,c=P[t]; v0,v1,v2=b-a,c-a,np.array(h[0])-a; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; dn=d00*d11-d01*d01
        if abs(dn)<1e-18: continue
        v=(d11*d20-d01*d21)/dn; w=(d00*d21-d01*d20)/dn; m_=N[t[0]]*(1-v-w)+N[t[1]]*v+N[t[2]]*w
        if m_@n0[i]>.15: hn[i]=m_/np.linalg.norm(m_); ht[i]=.020-h[3]
    k=hn/np.maximum((hn*n0).sum(1,keepdims=True),.2)-n0; a=q[:,6:9]; b=q[:,9:12]; aa=(a*a).sum(1); bb=(b*b).sum(1); ab=(a*b).sum(1); ka=(k*a).sum(1); kb=(k*b).sum(1); D=np.maximum(aa*bb-ab*ab,1e-6); gx=(ka*bb-kb*ab)/D; gy=(kb*aa-ka*ab)/D
    M=np.full((S,S,3),np.nan,np.float32); M[iy,ix]=np.c_[np.clip(gx,-1.6,1.6),np.clip(gy,-1.6,1.6),ht*100]; M=fill(M,16); M[...,:2]=gf(M[...,:2],(.8,.8,0))
    # shade between the folds, from the fine cloth
    from people_ao import ao; Af=ao(P,N,bt,.055,28); Af=np.clip(Af,0,1); AO=fill(raster(X,Af[of[I1]][...,None],S,S),16)[...,0]
    tr=cKDTree(P); 
    # finer than corners: hollows of the height map
    H=M[...,2]; ho=np.clip((gf(H,14)-H)*.55,0,.6); AO=np.clip(AO*1.18,0,1)*(1-ho)
    np.savez_compressed(f'/tmp/ppl/b_{n}.npz',of=of,uv=uv,P=P[of],N=nl[of],W=W[of],A=Af[of],g=M[...,:2],h=H,ao=AO.astype(np.float32),**{f'i{j}':v for j,v in enumerate(IX)})
    v=np.clip(np.dstack([M[...,0]*.35+.5,M[...,1]*.35+.5,AO]),0,1); cv2.imwrite(f'/tmp/ppl/b_{n}.jpg',(np.hstack([v,np.repeat((AO*np.clip(1-(M[...,0]*.5+M[...,1]*.6),.2,1.8)*.6)[...,None],3,2)])*255).astype(np.uint8)[...,::-1])
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in(sys.argv[1:] or ['jacket','trousers']): bake(n)
