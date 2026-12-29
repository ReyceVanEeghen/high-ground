# sews a coat and trousers onto the body, then lets them hang: real folds, taken back to the arms-out pose
from fit import *; from faces import FACES; from rend import *; import bmesh, time
from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree
V,PB,WB=fitted(FACES['a']); X,CL=anims(); BF=[f for f in G['body']]; a,n=CL['idle'][:2]; MP=X[a+6]
JO=np.array([JG(b) if b!='weapon' else np.zeros(3) for b in BONES]); from scipy.spatial.transform import Rotation as Ro, Slerp
def pose(t):
    M=np.zeros((23,3,4)); 
    for b in range(23):
        R=MP[b,:,:3]; U,_,Vt=np.linalg.svd(R); R=U@Vt; r=Ro.from_matrix(R).as_rotvec()*t; Rt=Ro.from_rotvec(r).as_matrix(); j=JO[b]; jp=MP[b,:,:3]@j+MP[b,:,3]; p=j*(1-t)+jp*t; M[b,:,:3]=Rt; M[b,:,3]=p-Rt@j
    if t>=1: return MP
    return M
def obj(P,F,name):
    m=bpy.data.meshes.new(name); m.from_pydata(P.tolist(),[],[list(map(int,f)) for f in F]); m.update(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def get(o):
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); m=e.to_mesh(); P=np.array([v.co for v in m.vertices]); F=[list(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return P,F
def vox(P,F,size,extra=None,smooth=6):
    o=obj(P,F,'v')
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0); 
    if extra is not None:
        vs=[bm.verts.new(p) for p in extra[0]]; [bm.faces.new([vs[i] for i in f]) for f in extra[1]]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=size; m.adaptivity=0; s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.5; r=get(o); bpy.data.objects.remove(o); return r
def vnormals(P,F):
    N=np.zeros_like(P); F=np.array([f for f in F if len(f)==4]); n=np.cross(P[F[:,2]]-P[F[:,0]],P[F[:,3]]-P[F[:,1]]); 
    for k in range(4): np.add.at(N,F[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def cut(P,F,keep):
    c=np.array([P[f].mean(0) for f in F]); F=[f for f,k in zip(F,keep(c)) if k]; ids=np.unique([i for f in F for i in f]); mp=np.full(len(P),-1); mp[ids]=np.arange(len(ids)); return P[ids],[[int(mp[i]) for i in f] for f in F]
tree=cKDTree(PB[sorted({i for f in BF for i in f})]); idb=np.array(sorted({i for f in BF for i in f}))
def weights(P,only=None,k=10,smooth=8,F=None):
    w=WB[idb].copy()
    if only is not None:
        m=np.zeros(23); m[[BI[b] for b in only]]=1; w=w*m; ok=w.sum(1)>.35; t=cKDTree(PB[idb[ok]]); ww=w[ok]/w[ok].sum(1,keepdims=True)
    else: t=tree; ww=w
    d,i=t.query(P,k=k); q=1/(d+.004)**2; W_=(ww[i]*q[:,:,None]).sum(1)/q.sum(1,keepdims=True)
    if F is not None:
        E=np.array([[f[j],f[(j+1)%len(f)]] for f in F for j in range(len(f))]); 
        for _ in range(smooth):
            s=np.zeros_like(W_); c=np.zeros(len(P)); np.add.at(s,E[:,0],W_[E[:,1]]); np.add.at(s,E[:,1],W_[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1); W_=.5*W_+.5*s/np.maximum(c,1)[:,None]
    return W_/W_.sum(1,keepdims=True)
def edge(P,F,planes=None,it=12):
    """the cut edges run true, like a hem"""
    from collections import Counter
    c=Counter(tuple(sorted((f[j],f[(j+1)%len(f)]))) for f in F for j in range(len(f))); B={}
    for (a,b),n in c.items():
        if n==1: B.setdefault(a,[]).append(b); B.setdefault(b,[]).append(a)
    ids=[v for v in B if len(B[v])==2]; P=P.copy()
    for _ in range(it): Q=P.copy(); Q[ids]=[(P[B[v][0]]+P[B[v][1]]+P[v]*2)/4 for v in ids]; P=Q
    return P,set(B)
def lap(P,F,it,k=.5,keep=None):
    E=np.array([[f[j],f[(j+1)%len(f)]] for f in F for j in range(len(f))]); P=P.copy(); m=np.ones(len(P)) if keep is None else keep
    for _ in range(it):
        s=np.zeros_like(P); c=np.zeros(len(P)); np.add.at(s,E[:,0],P[E[:,1]]); np.add.at(s,E[:,1],P[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1); P+=(s/np.maximum(c,1)[:,None]-P)*(k*m)[:,None]
    return P
def hang(P,F,W_,pin,sett,frames=46,rest=34,step=2,extra_body=None):
    """P,F: the garment in the arms-out pose; pin: 0..1 how firmly each point follows the body"""
    s=bpy.context.scene; s.frame_start=1; T=frames+rest; s.frame_end=T; bo=obj(PB,BF,'body'); go=obj(P,F,'cloth'); base=skin(P,W_,MP)[0]
    for o,Q,WW in((bo,PB,WB),(go,P,W_)):
        o.shape_key_add(name='b'); 
        ks=o.data.shape_keys; 
        for i in range(0,frames+1,step):
            t=i/frames; t=t*t*(3-2*t); D,_=skin(Q,WW,pose(t)) if t>0 else (Q,None); k=o.shape_key_add(name=f'k{i}',from_mix=False); k.data.foreach_set('co',D.astype(np.float32).ravel())
            for fr,v in((1+i-step,0),(1+i,1),(1+i+step,0)):
                if i==frames and fr>1+i: continue
                if fr<1: continue
                k.value=v; k.keyframe_insert('value',frame=fr)
        act=ks.animation_data.action
        cs=act.fcurves if hasattr(act,'fcurves') and len(getattr(act,'fcurves'))else [c for l in act.layers for st in l.strips for cb in st.channelbags for c in cb.fcurves]
        for c in cs:
            for kp in c.keyframe_points: kp.interpolation='LINEAR'
    if sett.get('rest') is not None: k=go.shape_key_add(name='rest',from_mix=False); k.data.foreach_set('co',sett['rest'].astype(np.float32).ravel()); k.value=0
    c=bo.modifiers.new('c','COLLISION'); bo.collision.thickness_outer=.004; bo.collision.cloth_friction=18; bo.collision.damping=.6
    g=go.vertex_groups.new(name='pin'); [g.add([int(i)],float(pin[i]),'REPLACE') for i in np.where(pin>0)[0]]
    m=go.modifiers.new('cl','CLOTH'); q=m.settings; q.vertex_group_mass='pin'; q.quality=sett.get('quality',7); q.mass=sett.get('mass',.35); q.tension_stiffness=q.shear_stiffness=sett.get('ten',22); q.compression_stiffness=sett.get('com',10); q.bending_stiffness=sett.get('bend',1.2); q.bending_damping=.8; q.tension_damping=q.compression_damping=6; q.air_damping=2; q.pin_stiffness=sett.get('pin',1.); q.shrink_min=sett.get('shrink',-.05); q.shrink_max=q.shrink_min; q.effector_weights.gravity=1
    if sett.get('rest') is not None: q.rest_shape_key=go.data.shape_keys.key_blocks['rest']
    s.gravity=(0,-9.8,0)
    m.collision_settings.collision_quality=3; m.collision_settings.distance_min=.004; m.collision_settings.use_self_collision=sett.get('self',False); m.collision_settings.self_distance_min=.004; m.point_cache.frame_start=1; m.point_cache.frame_end=T
    t0=time.time()
    for f in range(1,T+1): s.frame_set(f); go.evaluated_get(bpy.context.evaluated_depsgraph_get())
    Q,_=get(go); print('cloth',len(P),'took',round(time.time()-t0),'s','moved',np.abs(Q-skin(P,W_,MP)[0]).max().round(3)); 
    Q=lap(Q,F,sett.get('sm',2),.5)
    A=np.einsum('nb,bij->nij',W_,MP); R0=np.einsum('nij,nj->ni',np.linalg.inv(A[:,:,:3]),Q-A[:,:,3]); bpy.data.objects.remove(go); bpy.data.objects.remove(bo); return Q,R0
