# bare arms, bare legs and bare feet for the armies that show them: the same anatomical body the faces and hands come from (MakeHuman, CC0), on the game's own bones.
# writes visuals/art-bare.js: one left arm and one left leg (the right ones are mirrored), each with four copies for the distance that share their corners
import sys,json,base64,io,contextlib; sys.path.insert(0,'/tmp/man'); import numpy as np, bpy; from scipy.spatial import cKDTree; from mathutils import Vector; from mathutils.bvhtree import BVHTree
with contextlib.redirect_stdout(io.StringIO()): import hand as HN; import fit; from mh import *
import os; RT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../visuals/')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); U_='macrodetails/universal-male-young-'
BODY={'macrodetails/caucasian-male-young':1,U_+'averagemuscle-averageweight':.42,U_+'maxmuscle-averageweight':.44,U_+'averagemuscle-minweight':.14}
V,PB,WB=fit.fitted(BODY); BF=G['body']; BI=fit.BI
# ---- the arm. Below the elbow it is the very forearm the hands were cut from, corner for corner, so there is no seam at the wrist
o,s=HN.posed(); x=o[:,0]; m=x<.686; o[m,1]+=(1.455-1.4515)*ss(.686,.60,x[m])
# the hand was turned in a quarter of the way when it closed round its shaft: the forearm takes that turn up little by little, as a forearm does
pol=lambda P:(np.arctan2(P[:,2]+.066,P[:,1]-1.4545),np.hypot(P[:,2]+.066,P[:,1]-1.4545)); (a0,r0),(a1,r1)=pol(PB),pol(o); k=ss(.47,.655,PB[:,0]); a=a0+np.angle(np.exp(1j*(a1-a0)))*k; r=r0*(1-k)+r1*k; A=np.c_[PB[:,0]*(1-k)+o[:,0]*k,1.4545+np.cos(a)*r,-.066+np.sin(a)*r]; A[k<=0]=PB[k<=0]; A[k>=1]=o[k>=1]
Fa=[f for f in BF if A[f][:,0].mean()>.172 and A[f][:,1].mean()>1.3 and A[f][:,0].mean()<.705 and A[f][:,0].max()<.74]
Fl=[f for f in BF if PB[f][:,0].mean()>-.002 and PB[f][:,1].mean()<.86 and PB[f][:,0].min()>-.004]
def sub(P,F,W):
    i=np.array(sorted({v for f in F for v in f})); mp={v:j for j,v in enumerate(i)}; Q,W2,F2=catmull(P[i],W[i],[[mp[v] for v in f] for f in F]); return Q,W2,F2
def tri(F): return np.array([t for f in F for t in ([f[0],f[1],f[2]],[f[0],f[2],f[3]])])
def nn(P,T): N=np.zeros_like(P); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(N,T[:,j],n) for j in range(3)]; return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def ao(P,N,T,d,n=48):
    tr=BVHTree.FromPolygons([Vector(p) for p in P],T.tolist()); g=np.random.default_rng(1).normal(size=(n,3)); g/=np.linalg.norm(g,axis=1,keepdims=True); r=np.zeros(len(P))
    for i in range(len(P)):
        D=g*np.sign(g@N[i])[:,None]; w=D@N[i]; a=Vector(P[i]+N[i]*.0008); r[i]=sum(c*(1 if (h:=tr.ray_cast(a,Vector(v),d))[0] is None else min(1,h[3]/d)) for v,c in zip(D,w))/w.sum()
    return r
def thin(P,T,n,wt=None):
    me=bpy.data.meshes.new('t'); me.from_pydata(P.tolist(),[],T.tolist()); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob)
    if wt is not None: g=ob.vertex_groups.new(name='g'); [g.add([i],float(x),'REPLACE') for i,x in enumerate(wt)]
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=n/len(T); m.use_collapse_triangulate=True
    if wt is not None: m.vertex_group='g'; m.vertex_group_factor=1.5; m.invert_vertex_group=True
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q=np.array([v.co for v in e.vertices]); ix=cKDTree(P).query(q)[1]; R=[[int(ix[v]) for v in p.vertices] for p in e.polygons]; bpy.data.objects.remove(ob); return np.array([t for t in R if len(set(t))==3])
b=lambda a,t:base64.b64encode(np.ascontiguousarray(np.asarray(a).astype(t)).tobytes()).decode(); S=16000; O=dict(s=S)
def pack(name,P,W,T,uv,wrap,lods,wt,oy,zone=None):
    """uv: a picture place for each corner; where it goes round and meets itself the corners are doubled"""
    N=nn(P,T); C=ao(P,N,T,.05); L=[T if n>=len(T) else thin(P,T,n,wt) for n in lods]; ex={}; of=list(range(len(P))); UV=list(map(list,uv(P,N,None))); 
    def fixed(T):
        R=[]
        for t in T:
            t=list(map(int,t)); z=zone(P[t].mean(0)) if zone else 0; q=[]; u=np.array([uv(P[[v]],N[[v]],z)[0] for v in t])
            r=u[:,wrap[z]].max()-u[:,wrap[z]].min() if wrap[z] is not None else 0
            for v,w in zip(t,u):
                if r>.5*SP[name] and w[wrap[z]]<MID[name]: w=w.copy(); w[wrap[z]]+=SP[name]
                key=(v,z,round(float(w[0]),4),round(float(w[1]),4))
                if key not in ex: ex[key]=len(ex)
                q.append(ex[key])
            R.append(q)
        return np.array(R)
    I=[fixed(t) for t in L]; K=list(ex); v=np.array([k[0] for k in K]); u=np.array([[k[2],k[3]] for k in K]); o3=np.argsort(-W,1)[:,:3]; w3=np.take_along_axis(W,o3,1); w3/=w3.sum(1,keepdims=True)
    O[name]=dict(n=len(K),oy=oy,p=b((P[v]-[0,oy,0])*S,np.int16),nn=b(np.clip(N[v]*127,-127,127).round(),np.int8),a=b(np.clip(C[v],0,1)*255,np.uint8),uv=b(np.clip(u*30000,0,65535).round(),np.uint16),b=b(o3[v],np.uint8),w=b((w3[v]*255).round(),np.uint8),i=[b(t,np.uint16) for t in I]); print(name,'corners',len(K),'triangles',[len(t) for t in I],'kB',len(json.dumps(O[name]))//1000,'ao',C.min().round(2)); return N,C,L
HW,HB=716,676; SP={'arm':(1024-HW-14)/1024,'leg':(1024-HB-16)/1024}; MID={'arm':(HW+8)/1024+SP['arm']/2,'leg':(HB+8)/1024+SP['leg']/2}
def armuv(P,N,z): a=np.arctan2(P[:,2]+.066,P[:,1]-1.4545); return np.c_[(HW+8+(a/np.pi*.5+.5)*(1024-HW-14))/1024,(6+(np.abs(P[:,0])-.18)/.54*(HB-12))/1024]
def leguv(P,N,z):
    a=np.arctan2(P[:,2]+.04,P[:,0]-.092); r=np.c_[(8+(P[:,1]-.05)/.95*1008)/1024,(HB+8+(a/np.pi*.5+.5)*(1024-HB-16))/1024]
    if z: r=np.c_[(690+(P[:,2]+.13)*930)/1024,(HB+60+(P[:,0]-.03+(.085-P[:,1])*.8)*900)/1024]   # the foot lies flat on a plain piece of skin
    return r
P,W,F=sub(A,Fa,WB); x=P[:,0]; W=np.zeros_like(W); a=ss(.13,.21,x); e=ss(.400,.497,x); h=ss(.655,.700,x); W[:,3]=1-a; W[:,7]=a*(1-e); W[:,8]=e*(1-h); W[:,9]=h; T=tri(F); pack('arm',P,W,T,armuv,{0:0},(820,180,66,32),.25+.6*np.exp(-((x-.45)/.06)**2),1.5)
P,W,F=sub(PB,Fl,WB); y=P[:,1]; z=P[:,2]; W=np.zeros_like(W); k=ss(.465,.622,y); f=ss(.125,.070,y); t=ss(.028,.062,z)*ss(.10,.07,y); W[:,14]=k; W[:,15]=(1-k)*(1-f); W[:,16]=f*(1-t); W[:,17]=f*t; T=tri(F); print('leg',P.min(0).round(3),P.max(0).round(3))
wt=np.maximum(np.where(y<.10,.75,np.where(y<.62,.40,.2)),.72*np.exp(-((y-.545)/.07)**2)); pack('leg',P,W,T,leguv,{0:1,1:None},(2150,440,128,58),wt,.5,lambda c:int(c[1]<.078 or c[1]<.105 and c[2]>.02))
open(RT+'art-bare.js','w').write('/* Bare arms, legs and feet. Shape: MakeHuman base mesh and targets (makehumancommunity, CC0), set on our bones and shaded by tools/visuals/people/bare.py */\nif(window.HGV)HGV.artBare='+json.dumps(O,separators=(',',':'))+';\n'); print('art-bare.js kB',os.path.getsize(RT+'art-bare.js')//1000)
