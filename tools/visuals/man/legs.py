# The trousers came off the cloth simulation with the thighs grown together almost to the knee: a skirt, as soon as a man steps out. This cuts them apart below the crotch,
# closes the inside of each leg, and hangs every point on its own leg.   python3 tools/visuals/man/legs.py   (rewrites "trou" in visuals/art-coat.js; run once after finish.py)
import json,base64,os,numpy as np,bpy,bmesh
from scipy.spatial import cKDTree
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../visuals/art-coat.js'); s=open(f).read(); i=s.index('={')+1; j=s.rindex('}')+1; C=json.loads(s[i:j]); S=C['s']; TOP=.795
un=lambda q,t:np.frombuffer(base64.b64decode(q),t); en=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode(); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for q in range(len(C['g']['trou'])):
    o=C['g']['trou'][q]; P=un(o['p'],np.int16).reshape(-1,3)/S+[0,1,0]; N=un(o['nn'],np.int8).reshape(-1,3)/127; F=un(o['i'],np.uint16).reshape(-1,3).astype(int); A=un(o['a'],np.uint8); B=un(o['b'],np.uint8).reshape(-1,3); W=un(o['w'],np.uint8).reshape(-1,3)
    K,inv=np.unique(np.round(P,4),axis=0,return_inverse=True); inv=inv.ravel(); G=inv[F]; G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]; _,u=np.unique(np.sort(G,1),axis=0,return_index=True); G=G[np.sort(u)]
    bm=bmesh.new(); V=[bm.verts.new(p) for p in K]
    for t in G:
        try: bm.faces.new([V[k] for k in t])
        except ValueError: pass
    low=[x for x in bm.faces if min(v.co.y for v in x.verts)<TOP and min(v.co.x for v in x.verts)<.004 and max(v.co.x for v in x.verts)>-.004]
    # everything that lies on the middle line first moves exactly onto it, then the cloth is cut there
    geo=list({e for x in low for e in x.edges}|{v for x in low for v in x.verts}|set(low)); bmesh.ops.bisect_plane(bm,geom=geo,dist=.004,plane_co=(0,0,0),plane_no=(1,0,0),use_snap_center=True)
    bmesh.ops.triangulate(bm,faces=[x for x in bm.faces if len(x.verts)>3]); bm.verts.index_update(); X=np.array([v.co for v in bm.verts]); T=np.array([[v.index for v in x.verts] for x in bm.faces]); X[np.abs(X[:,0])<1e-4,0]=0
    on=X[:,0]==0; T=T[~(on[T].all(1)&(X[T][:,:,1].max(1)<TOP+.02))]; fs=np.where(X[T][:,:,0].mean(1)>0,1,-1); X=list(map(list,X)); T=T.tolist(); dup={}; new=0; sd=np.sign(np.array(X)[:,0]).astype(int).tolist()
    # below the crotch each side has points of its own along the middle, and from them a wall: front seam to back seam, row by row
    for z,(t,g) in enumerate(zip(T,fs)):
        for a in range(3):
            v=t[a]
            if on[v] and X[v][1]<TOP:
                if (v,g) not in dup: dup[(v,g)]=len(X); X.append(list(X[v])); sd.append(int(g))
                t[a]=dup[(v,g)]
    for g in(1,-1):
        L=[k for (v,q2),k in dup.items() if q2==g]; Y=np.array([X[k] for k in L]); cz=np.interp(Y[:,1],[.5,.8],[Y[Y[:,1]<.62][:,2].mean() if (Y[:,1]<.62).any() else Y[:,2].mean(),Y[Y[:,1]>.7][:,2].mean() if (Y[:,1]>.7).any() else Y[:,2].mean()])
        fr=[k for _,k in sorted((-X[k][1],k) for k,m in zip(L,Y[:,2]>cz) if m)]; bk=[k for _,k in sorted((-X[k][1],k) for k,m in zip(L,Y[:,2]>cz) if not m)]; a=b=0
        while a<len(fr)-1 or b<len(bk)-1:
            if b>=len(bk)-1 or a<len(fr)-1 and X[fr[a+1]][1]>X[bk[b+1]][1]: t=[fr[a],fr[a+1],bk[b]]; a+=1
            else: t=[fr[a],bk[b+1],bk[b]]; b+=1
            P3=np.array([X[k] for k in t]); nx=np.cross(P3[1]-P3[0],P3[2]-P3[0])[0]; T.append(t if nx*g<0 else t[::-1]); new+=1
    X=np.array(X); T=np.array(T); sd=np.array(sd); sd=np.where(sd==0,np.where(X[:,0]>=0,1,-1),sd); keep=np.unique(T); re=np.full(len(X),-1); re[keep]=np.arange(len(keep)); X=X[keep]; sd=sd[keep]; T=re[T]; bm.free()
    d,k=cKDTree(P).query(X); nn=np.zeros_like(X); fn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])
    for a in range(3): np.add.at(nn,T[:,a],fn)
    nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9); a=A[k].astype(float); b=B[k].copy(); w=W[k].astype(float).copy()
    inside=(np.abs(X[:,0])<.02)&(X[:,1]<TOP+.01); X[inside,0]=sd[inside]*(.010+.016*ss(TOP,.60,X[inside,1])); a[inside]=np.minimum(a[inside],150)
    for z in range(3):  # the other leg has no say here
        other=((b[:,z]>=18)&(b[:,z]<=21)&(sd>0)|(b[:,z]>=14)&(b[:,z]<=17)&(sd<0))&(X[:,1]<.90); b[other,z]=np.where(sd[other]>0,b[other,z]-4,b[other,z]+4)
    low=X[:,1]<TOP
    print('trou',q,len(F),'->',len(T),'inside',new,'verts',len(X)); w=np.where(w.sum(1,keepdims=True)>0,w,1)
    assert len(X)<65536; o.update(n=len(X),p=en(np.round((X-[0,1,0])*S),np.int16),nn=en(np.round(nn*127),np.int8),i=en(T,np.uint16),a=en(np.round(a),np.uint8),b=en(b,np.uint8),w=en(np.round(w),np.uint8))
open(f,'w').write(s[:i]+json.dumps(C,separators=(',',':'))+s[j:])
