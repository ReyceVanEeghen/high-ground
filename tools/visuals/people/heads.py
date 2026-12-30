# ten men: shapes, how each face moves when he shouts and when he is dead, and where every corner lies on the skin. Corner order is that of art-man.js, so its copies for the distance still fit
import sys; sys.path.insert(0,'/tmp/man'); from prep import *; import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
M='macrodetails/'; U=M+'universal-male-young-'; UO=M+'universal-male-old-'; CA=M+'caucasian-male-young'; CO=M+'caucasian-male-old'; AS=M+'asian-male-young'; AO_=M+'asian-male-old'; AF=M+'african-male-young'; AFO=M+'african-male-old'
def mac(eth,age=0,muscle=.35,thin=.30):
    d={}; y=1-age
    for (a,o),k in eth.items(): d[a]=d.get(a,0)+k*y; d[o]=d.get(o,0)+k*age
    for u,k in((U,y),(UO,age)):
        if k>0: d[u+'averagemuscle-averageweight']=k*(1-muscle-thin); d[u+'maxmuscle-averageweight']=k*muscle; d[u+'averagemuscle-minweight']=k*thin
    return d
C1={(CA,CO):1}; A1={(AS,AO_):1}; N1={(AF,AFO):1}
X='expression/units/caucasian/'
CALM={X+'eyebrows-left-down':.16,X+'eyebrows-right-down':.16,X+'mouth-compression':.10}
def f(m,**k): return {**m,**CALM,**{a.replace('__','/').replace('_','-').replace('SIDE','*'):v for a,v in k.items()}}
FACES={
 # a: nineteen, oval, soft jaw
 'a':f(mac(C1,0,.25,.45),head__head_oval=.35,nose__nose_scale_vert_incr=.10,chin__chin_width_decr=.10,eyes__SIDE_eye_scale_incr=.10,mouth__mouth_scale_horiz_incr=.05),
 # b: long face, high nose, hollow cheeks
 'b':f(mac(C1,.18,.25,.60),head__head_rectangular=.45,cheek__SIDE_cheek_volume_decr=.35,nose__nose_hump_incr=.35,nose__nose_scale_vert_incr=.25,chin__chin_height_incr=.20,eyebrows__eyebrows_trans_down=.15),
 # c: past forty, square, broad nose
 'c':f(mac(C1,.55,.45,.10),head__head_square=.45,nose__nose_width2_incr=.30,nose__nose_hump_incr=.20,eyes__SIDE_eye_bag_incr=.35,chin__chin_width_incr=.25,eyebrows__eyebrows_trans_down=.25,ears__SIDE_ear_wing_decr=.55,ears__SIDE_ear_scale_decr=.25),
 # d: Japanese, slim
 'd':f(mac(A1,.05,.30,.45),head__head_oval=.25,cheek__SIDE_cheek_bones_incr=.25),
 # e: round and boyish, short nose
 'e':f(mac(C1,.02,.30,.15),head__head_round=.30,nose__nose_point_up=.20,nose__nose_scale_vert_decr=.15,cheek__SIDE_cheek_volume_incr=.15,ears__SIDE_ear_wing_incr=.25),
 # f: southern, strong nose, dark brow, narrow chin
 'f':f(mac({(CA,CO):.8,(AF,AFO):.2},.22,.40,.25),nose__nose_hump_incr=.50,nose__nose_scale_depth_incr=.20,head__head_diamond=.25,chin__chin_triangle=.20,eyebrows__eyebrows_trans_forward=.25),
 # g: Black, twenty-five
 'g':f(mac(N1,.10,.40,.30),head__head_oval=.20,cheek__SIDE_cheek_bones_incr=.15,mouth__mouth_scale_horiz_incr=.05),
 # h: Japanese, forty, broad cheekbones, heavy lids
 'h':f(mac(A1,.45,.40,.15),head__head_square=.35,cheek__SIDE_cheek_bones_incr=.40,eyes__SIDE_eye_bag_incr=.30,nose__nose_width2_incr=.15,ears__SIDE_ear_wing_decr=.45,ears__SIDE_ear_scale_decr=.20),
 # i: steppe and north mixed, wide jaw, deep eyes
 'i':f(mac({(CA,CO):.62,(AS,AO_):.38},.25,.45,.15),head__head_square=.30,chin__chin_jaw_drop_incr=.12,eyebrows__eyebrows_trans_forward=.30,cheek__SIDE_cheek_bones_incr=.30),
 # j: near fifty, thin, lined
 'j':f(mac(C1,.75,.15,.60),head__head_oval=.20,head__head_age_incr=.20,cheek__SIDE_cheek_volume_decr=.30,nose__nose_scale_vert_incr=.20,ears__SIDE_ear_wing_decr=.75,ears__SIDE_ear_scale_decr=.30),
}
def ok(d):
    o={}
    for n,k in d.items():
        p=MH+'targets/'+(n.replace('*','l'))+'.target'
        if os.path.exists(p): o[n]=k
        else: print('no target',n)
    return o
FACES={k:ok(v) for k,v in FACES.items()}
def neck(P):
    q=ss(1.565,1.505,P[:,1])*(np.abs(P[:,0])<.2); ax=P[:,0]; az=P[:,2]+.046; r=np.hypot(ax,az); lim=.0665-.004*ss(1.52,1.47,P[:,1]); k=np.where(r>lim,1-q*(1-lim/np.maximum(r,1e-6)),1); P[:,0]=ax*k; P[:,2]=az*k-.046; return P
def hd(d): return neck(one(d))
def nrm(P,F):
    N=np.zeros_like(P)
    for f_ in F:
        q=P[f_]; n=np.zeros(3)
        for i in range(len(f_)): n+=np.cross(q[i],q[(i+1)%len(f_)])
        N[f_]+=n
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
import faces as OF
ids=cKDTree(neck(one(OF.FACES['a']))).query(un(D['heads']['a']['p'],np.int16).reshape(-1,3)/D['s']+[0,D['oy'],0]); print('match mm',ids[0].max()*1000,(np.diff(ids[1])>0).all()); ids=ids[1]
hz=np.load('/tmp/man/heads.npz'); Fq=hz['F']; Bw=hz['B']; TEETH=np.isin(ids,sorted({i for g in('helper-upper-teeth','helper-lower-teeth') for f_ in G[g] for i in f_}))
Fl=[list(q[:3]) if q[2]==q[3] else list(q) for q in Fq]
def sph(n):
    i=np.arange(n)+.5; ph=np.arccos(1-i/n); th=np.pi*(1+5**.5)*i; return np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]
nz=lambda v:v/(np.linalg.norm(v)+1e-12)
def ao(P,N,trees,dist,n=64):
    Dv=sph(n); out=np.zeros(len(P))
    for v in range(len(P)):
        z=N[v]; x=nz(np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0])); y=np.cross(z,x); d=Dv[:,:1]*x+Dv[:,1:2]*y+Dv[:,2:]*z; o=Vector(P[v]+z*.0009); out[v]=1-sum(any(t.ray_cast(o,Vector(q),dist)[0] is not None for t in trees) for q in d)/n
    return out
SHOUT={X+'mouth-open':.62,X+'mouth-retraction':.45,X+'mouth-upward-retraction':.55,X+'eyebrows-left-down':.55,X+'eyebrows-right-down':.55,X+'eye-left-slit':.35,X+'eye-right-slit':.35,X+'nose-left-elevation':.6,X+'nose-right-elevation':.6,X+'neck-platysma':.6}
DEAD={X+'eye-left-closure':.80,X+'eye-right-closure':.80,X+'mouth-open':.16,X+'eyebrows-left-up':.12,X+'eyebrows-right-up':.12}
add=lambda d,e:{**d,**{k:d.get(k,0)+v for k,v in e.items()}}
if __name__=='__main__':
    # skin coordinates: the head's own island; what lies on the seam behind the skull is there twice
    uvs={}
    for g in('body','helper-upper-teeth','helper-lower-teeth'):
        for f_ in FU[g]:
            for a,b in f_: uvs.setdefault(a,set()).add(b)
    H_=lambda b:VT[b][0]>.635 and .15<VT[b][1]<.86
    uv=np.zeros((len(ids),2)); seam={}
    for v,b in enumerate(ids):
        L=[q for q in uvs.get(b,[]) if H_(q)]
        if not L: uv[v]=(-1,-1); continue
        uv[v]=VT[L[0]]
        if len(L)>1 and max(abs(VT[a][1]-VT[c][1]) for a in L for c in L)>.05: seam[v]=(max((VT[q] for q in L),key=lambda t:t[1]),min((VT[q] for q in L),key=lambda t:t[1]))
    nk=np.array([any(VT[q][0]<.64 and VT[q][1]>.75 for q in uvs.get(b,[])) for b in ids]); print('neck',int(nk.sum()),'no skin',int((uv[:,0]<0).sum()),'seam',len(seam)); out={}
    for k,d in FACES.items():
        P=hd(d); N=nrm(P,G['body'])[ids]; Q=P[ids]; a=ao(Q,N,[BVHTree.FromPolygons([Vector(p) for p in Q],Fl)],.045)
        pf=np.where((np.abs(Q[:,0])<.006)&(Q[:,1]>1.575)&(Q[:,1]<1.640)&(Q[:,2]>.040))[0]; mo=Q[pf[a[pf].argmin()]]; E=P[sorted({i for f_ in G['helper-l-eye'] for i in f_})]; ec=(E.max(0)+E.min(0))/2; er=(E.max(0)-E.min(0)).mean()/2
        x1=hd(add(d,SHOUT))[ids]-Q; x2=hd(add(d,DEAD))[ids]-Q
        bv=BVHTree.FromPolygons([Vector(p) for p in Q],Fl); pk=(np.abs(Q[:,0])<.05)&(Q[:,1]>mo[1]-.05)&(Q[:,1]<mo[1]+.035)&(Q[:,2]>-.01)&(Q[:,2]<mo[2]+.004); pk[pk]=[bv.ray_cast(Vector((p[0],p[1],p[2]+.0008)),Vector((p[0]*6,0,1)).normalized(),.12)[0] is not None for p in Q[pk]]; pk|=TEETH; Fo=[f_ for f_ in Fl if not any(pk[i] for i in f_)]
        for xx in(x1,x2):
            Y=Q+xx; bo=BVHTree.FromPolygons([Vector(p) for p in Y],Fo)
            for i in np.where(pk)[0]:
                dv=Vector((Y[i][0]*6,0,1)).normalized(); h=bo.ray_cast(Vector(Y[i])+dv*.15,-dv,.25)[0]
                if h is not None:
                    gap=(h-Vector(Y[i])).dot(dv)
                    if gap<.004: xx[i]-=np.array(dv)*(.004-gap)
        out[k]=dict(P=Q,N=N,A=a,x1=x1,x2=x2,ec=ec,er=er,mo=mo,pk=pk); print(k,'eye',ec.round(4),round(er,4),'mouth',mo.round(3),'head',Q.min(0).round(3),Q.max(0).round(3))
    np.savez('/tmp/ppl/heads.npz',ids=ids,F=Fq,B=Bw,T=TEETH,uv=uv,nk=nk,sv=np.array(list(seam)),su=np.array([np.r_[a,b] for a,b in seam.values()]),**{f'{k}_{q}':v for k,o in out.items() for q,v in o.items()})
