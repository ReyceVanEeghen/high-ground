# cuts a garment to the body, hangs it as real cloth with the arms down, takes it back to the arms-out pose. Fine enough (6 mm) for the folds to be the cloth's own
import sys,time,os; sys.path.insert(0,'/tmp/man'); import numpy as np, bpy, bmesh; from fit import *; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree; from scipy.spatial.transform import Rotation as Ro
M_='macrodetails/'; U_=M_+'universal-male-young-'; BODY={M_+'caucasian-male-young':1,U_+'averagemuscle-averageweight':.40,U_+'maxmuscle-averageweight':.14,U_+'averagemuscle-minweight':.46}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
V,PB,WB=fitted(BODY); BF=G['body']; X,CL=anims(); a_,n_=CL['idle'][:2]; MP=X[a_+6]; JO=np.array([JG(b) if b!='weapon' else np.zeros(3) for b in BONES]); idb=np.array(sorted({i for f in BF for i in f}))
def pose(t):
    if t>=1: return MP
    M=np.zeros((23,3,4))
    for b in range(23):
        U,_,Vt=np.linalg.svd(MP[b,:,:3]); r=Ro.from_matrix(U@Vt).as_rotvec()*t; Rt=Ro.from_rotvec(r).as_matrix(); j=JO[b]; jp=MP[b,:,:3]@j+MP[b,:,3]; p=j*(1-t)+jp*t; M[b,:,:3]=Rt; M[b,:,3]=p-Rt@j
    return M
def obj(P,F,name):
    m=bpy.data.meshes.new(name); m.from_pydata(P.tolist(),[],[list(map(int,f)) for f in F]); m.update(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def get(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); P=np.array([v.co for v in m.vertices]); F=[list(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return P,F
def nn(P,F):
    F=np.array([f if len(f)==4 else list(f)+[f[2]] for f in F]); N=np.zeros_like(P); n=np.cross(P[F[:,2]]-P[F[:,0]],P[F[:,3]]-P[F[:,1]]); [np.add.at(N,F[:,k],n) for k in range(4)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def edges(F): return np.unique(np.sort(np.array([[f[j],f[(j+1)%len(f)]] for f in F for j in range(len(f))]),1),axis=0)
def lap(P,E,it,k=.5,keep=1.):
    P=P.copy(); c=np.bincount(E.ravel(),minlength=len(P))[:,None]
    for _ in range(it): s=np.zeros_like(P); np.add.at(s,E[:,0],P[E[:,1]]); np.add.at(s,E[:,1],P[E[:,0]]); P+=(s/np.maximum(c,1)-P)*k*keep
    return P
def vox(P,F,size,smooth=6,plugs=()):
    o=obj(P,F,'v'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0)
    for p,f in plugs: vs=[bm.verts.new(q) for q in p]; [bm.faces.new([vs[i] for i in g]) for g in f]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=size; s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.5; r=get(o); bpy.data.objects.remove(o); return r
def cut(P,F,keep):
    c=np.array([P[f].mean(0) for f in F]); k=keep(c); F=[f for f,q in zip(F,k) if q]; ids=np.unique([i for f in F for i in f]); mp=np.full(len(P),-1); mp[ids]=np.arange(len(ids)); return P[ids],[[int(mp[i]) for i in f] for f in F]
def hem(P,F,it=14):
    E=edges(F); c={}; 
    for f in F:
        for j in range(len(f)): e=tuple(sorted((f[j],f[(j+1)%len(f)]))); c[e]=c.get(e,0)+1
    B={}
    for (a,b),n in c.items():
        if n==1: B.setdefault(a,[]).append(b); B.setdefault(b,[]).append(a)
    I=np.array([v for v in B if len(B[v])==2]); J=np.array([B[v] for v in I]); P=P.copy()
    for _ in range(it): P[I]=(P[J[:,0]]+P[J[:,1]]+2*P[I])/4
    return P,I
def weights(P,only,E,k=12,smooth=30):
    w=WB[idb].copy(); m=np.zeros(23); m[[BI[b] for b in only]]=1; w=w*m; ok=w.sum(1)>.35; t=cKDTree(PB[idb[ok]]); ww=w[ok]/w[ok].sum(1,keepdims=True); d,i=t.query(P,k=k); q=1/(d+.004)**2; W_=(ww[i]*q[:,:,None]).sum(1)/q.sum(1,keepdims=True); W_=lap(W_,E,smooth); return W_/W_.sum(1,keepdims=True)
def hang(P,F,W_,pin,rest,s_):
    # the body stands still in the pose; the cloth starts round it and settles, free to find its folds
    sc=bpy.context.scene; T=s_.get('settle',46); sc.frame_start=1; sc.frame_end=T; bo=obj(skin(PB,WB,MP)[0],BF,'body'); Q0=skin(P,W_,MP)[0]; go=obj(Q0,F,'cloth'); go.shape_key_add(name='b')
    k=go.shape_key_add(name='rest',from_mix=False); k.data.foreach_set('co',rest.astype(np.float32).ravel()); k.value=0
    bo.modifiers.new('c','COLLISION'); bo.collision.thickness_outer=.003; bo.collision.cloth_friction=14; bo.collision.damping=.6
    g=go.vertex_groups.new(name='pin'); [g.add([int(i)],float(pin[i]),'REPLACE') for i in np.where(pin>0)[0]]
    m=go.modifiers.new('cl','CLOTH'); q=m.settings; q.vertex_group_mass='pin'; q.quality=s_.get('quality',7); q.mass=.12; q.tension_stiffness=q.shear_stiffness=s_.get('ten',30); q.compression_stiffness=s_.get('com',14); q.bending_stiffness=s_.get('bend',.9); q.bending_damping=.6; q.tension_damping=q.compression_damping=6; q.air_damping=2; q.pin_stiffness=1.; q.rest_shape_key=go.data.shape_keys.key_blocks['rest']; sc.gravity=(0,-9.8,0)
    m.collision_settings.collision_quality=4; m.collision_settings.distance_min=.003; m.collision_settings.use_self_collision=s_.get('self',False); m.collision_settings.self_distance_min=.003; m.point_cache.frame_start=1; m.point_cache.frame_end=T; t0=time.time()
    for f in range(1,T+1): sc.frame_set(f); go.evaluated_get(bpy.context.evaluated_depsgraph_get()); (f%8==0) and print(f,round(time.time()-t0),'s',flush=True)
    Q=get(go)[0]; print('cloth',len(P),'took',round(time.time()-t0),'s, moved mm',(np.abs(Q-skin(P,W_,MP)[0]).max()*1000).round(),flush=True); bpy.data.objects.remove(go); bpy.data.objects.remove(bo); return Q
def back(Q,W_):   # out of the pose again
    A=np.einsum('nb,bij->nij',W_,MP); return np.einsum('nij,nj->ni',np.linalg.inv(A[:,:,:3]),Q-A[:,:,3])
def mirror(R0,P):   # the arm that hung freely lends its folds to the one that was caught against the chest
    D=R0-P; L=np.where(P[:,0]>.0)[0]; tr=cKDTree(P[L]); r=np.where(P[:,0]<-.02)[0]; d,i=tr.query(P[r]*[-1,1,1],k=4); q=1/(d+.001)**2; q/=q.sum(1,keepdims=True); DM=(D[L][i]*q[:,:,None]).sum(1)*[-1,1,1]; b=np.maximum(ss(.10,.17,np.abs(P[r,0])),ss(.02,.09,np.abs(P[r,0]))*ss(1.26,1.36,P[r,1]))[:,None]; D[r]=D[r]*(1-b)+DM*b; return P+D
def raw(n,f):   # the hanging takes minutes: kept, unless the pattern has changed
    p=f'/tmp/ppl/raw_{n}.npy'
    if os.path.exists(p) and 'again' not in sys.argv: return np.load(p)
    q=f(); np.save(p,q); return q
def save(n,R0,F,W_): np.savez_compressed(f'/tmp/ppl/g_{n}.npz',P=R0,F=np.array([f if len(f)==4 else f+[f[2]] for f in F]),W=W_)
ARMS=['clavicle_l','upperarm_l','lowerarm_l','clavicle_r','upperarm_r','lowerarm_r','spine_01','spine_02','spine_03','pelvis','thigh_l','thigh_r']; LEGS=['pelvis','thigh_l','calf_l','thigh_r','calf_r','spine_01']
def jacket(size=.0075,low=.905):
    P,F=cut(PB,BF,lambda c:(c[:,1]>.84)&(c[:,1]<1.56)&(np.abs(c[:,0])<.72)); x=np.abs(P[:,0]); e=np.where(x>.19,np.interp(x,[.19,.24,.30,.44,.58,.68],[.012,.011,.0095,.0095,.0100,.0085]),np.interp(P[:,1],[.88,1.0,1.12,1.25,1.40,1.48],[.013,.011,.014,.012,.009,.007])); P=P+nn(P,F)*e[:,None]
    P,F=vox(P,F,size,10); P,F=cut(P,F,lambda c:(np.abs(c[:,0])<.672)&(c[:,1]>low)&~((np.hypot(c[:,0],(c[:,2]+.048)*.95)<.076)&(c[:,1]>1.470))); P,HI=hem(P,F,30); hb=HI[P[HI,1]<1.0]; P[hb,1]=low+.004; E=edges(F); W_=weights(P,ARMS,E); x=np.abs(P[:,0]); y=P[:,1]
    belt=np.exp(-((y-1.004)/.018)**4)*(x<.25); neck=(np.hypot(P[:,0],P[:,2]+.048)<.092)&(y>1.45); cuff=ss(.648,.664,x); top=.35*ss(1.43,1.47,y)*(x<.17); pin=np.maximum.reduce([belt*.85,neck*1.,cuff,top,np.full(len(P),.06),.10*np.exp(-((x-.19)/.05)**2)*(y>1.2)])
    d=P-[0,0,-.030]; d[:,1]=0; P=P-d*(belt*.05)[:,None]; RS=P.copy(); RS[:,1]=1.005+(y-1.005)*np.where(y>1.005,1.050,1.02); RS[:,0]=np.sign(P[:,0])*(x+np.clip(x-.20,0,1)*.085); q=x>.2; RS[q,1:]=[1.4545,-.066]+(RS[q,1:]-[1.4545,-.066])*1.03; print('jacket',len(P)); Q=raw('jacket',lambda:hang(P,F,W_,pin,RS,{})); R0=lap(mirror(back(Q,W_),P),E,1,.4); save('jacket',R0,F,W_)
def trousers(size=.0078):
    P,F=cut(PB,BF,lambda c:(c[:,1]<1.10)&(c[:,1]>.10)&(np.abs(c[:,0])<.3)); s0=np.where(P[:,0]>=0,1,-1); P=P+nn(P,F)*np.interp(P[:,1],[.2,.40,.55,.8,.95,1.],[.016,.017,.015,.013,.010,.007])[:,None]
    # the legs stay two: whatever would grow together between the thighs is held apart
    gap=.0115*ss(.815,.775,P[:,1])*ss(.40,.55,P[:,1]); low_=P[:,1]<.815; P[low_,0]=s0[low_]*np.maximum(P[low_,0]*s0[low_],gap[low_])
    P,F=vox(P,F,size,8); P,F=cut(P,F,lambda c:(c[:,1]<1.035)&(c[:,1]>.235)); P,_=hem(P,F); E=edges(F); W_=weights(P,LEGS,E); y=P[:,1]; low_=y<.80; sd=P[:,0]>0
    for a,b in(('thigh_l','thigh_r'),('calf_l','calf_r')):
        A,B=BI[a],BI[b]; k=ss(.86,.78,y); t=W_[:,A]+W_[:,B]; W_[:,A]=W_[:,A]*(1-k)+np.where(sd,t,0)*k; W_[:,B]=W_[:,B]*(1-k)+np.where(sd,0,t)*k
    pin=np.maximum.reduce([np.full(len(P),.04),ss(.975,1.0,y),ss(.275,.255,y)]); cx=np.where(sd,.091,-.091); g=ss(.30,.25,y); P[:,0]+=(cx-P[:,0])*g*.14; P[:,2]+=(-.055-P[:,2])*g*.14; RS=P.copy(); RS[:,1]=.99+(y-.99)*1.065; print('trousers',len(P)); Q=raw('trousers',lambda:hang(P,F,W_,pin,RS,{})); save('trousers',lap(back(Q,W_),E,1,.4),F,W_)
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in([a for a in sys.argv[1:] if a!='again'] or ['jacket','trousers']): globals()[n]()
