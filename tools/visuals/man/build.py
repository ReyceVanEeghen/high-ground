import sys; sys.path.insert(0,'/tmp/man'); from faces import *; import hand as HN, base64, bpy, bmesh
from mathutils.bvhtree import BVHTree; from mathutils import Vector
rng=np.random.default_rng(4)
def normals(P,F):
    N=np.zeros_like(P)
    for f in F:
        q=P[f]; n=np.zeros(3)
        for i in range(len(f)): n+=np.cross(q[i],q[(i+1)%len(f)])
        N[f]+=n
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def ao(P,N,trees,dist,n=72):
    i=np.arange(n)+.5; ph=np.arccos(1-i/n); th=np.pi*(1+5**.5)*i; D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]; out=np.zeros(len(P))
    for v in range(len(P)):
        z=N[v]; x=nz(np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0])); y=np.cross(z,x); d=D[:,:1]*x+D[:,1:2]*y+D[:,2:]*z; o=Vector(P[v]+z*.0009); h=0
        for q in d: h+=any(t.ray_cast(o,Vector(q),dist)[0] is not None for t in trees)
        out[v]=1-h/n
    return out
nz=lambda v:v/(np.linalg.norm(v)+1e-12); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
lin=lambda *c:np.array(c,float)
SKIN=lin(.43,.252,.172)
BONE={'head':5,'neck':4,'sp':3}
def bones():
    w=np.zeros((len(V0),3))
    for n,L in W.items():
        k=1 if n in('neck01','neck02') else .5 if n=='neck03' else 2 if n.startswith(('clavicle','shoulder','upperarm','spine','breast')) else 0
        for v,x in L:
            if k==.5: w[int(v),0]+=x*.6; w[int(v),1]+=x*.4
            else: w[int(v),k]+=x
    return w/np.maximum(w.sum(1,keepdims=True),1e-9)
BW=bones()
def one(d,F=None):
    V=shape(d); eye=(joint(V,'l-eye')+joint(V,'r-eye'))/2; ec=V[sorted({i for f in G['helper-l-eye'] for i in f})]; off=np.array([0,1.697,.0805])-np.array([0,eye[1],ec[:,2].max()]); P=V+off; q=ss(1.565,1.505,P[:,1])*(np.abs(P[:,0])<.2); ax=P[:,0]; az=P[:,2]+.046; r=np.hypot(ax,az); lim=.0665-.004*ss(1.52,1.47,P[:,1]); k=np.where(r>lim,1-q*(1-lim/np.maximum(r,1e-6)),1); P[:,0]=ax*k; P[:,2]=az*k-.046; return P,off
P0,_=one(FACES['a'])
keep=lambda c:abs(c[0])<.12 and (c[1]>1.575 or c[1]>1.478 and np.hypot(c[0],c[2]+.046)<.075 or c[1]>1.482 and np.hypot(c[0],c[2]+.045)<.084 or c[1]>1.462 and abs(c[0])<.040 and c[2]>-.02)
sel=[f for f in G['body'] if keep(P0[f].mean(0))]
# only what is joined to the face
P=P0; A=ao(P,normals(P,G['body']),[BVHTree.FromPolygons([Vector(p) for p in P],sel)],.06)
_mz=lambda f:(lambda c:abs(c[0])<.045 and 1.545<c[1]<1.65 and c[2]>.01)(P0[f].mean(0))   # keep the whole pocket behind the lips: a shout opens it
sel=[f for f in sel if _mz(f) or A[f].max()>.06 or P0[f][:,1].mean()>1.622 or P0[f][:,2].mean()>-.005]+[f for g in('helper-upper-teeth','helper-lower-teeth') for f in G[g]]           # the inside of the mouth and nose is never seen
_t={i for g in('helper-upper-teeth','helper-lower-teeth') for f in G[g] for i in f}
_bt=BVHTree.FromPolygons([Vector(p) for p in P0],[f for f in sel if f[0] not in _t])
def seen(f):
    c=P0[f].mean(0); n=normals(P0,[f])[f[0]]
    if n[2]<-.1: return False
    d=Vector((c[0]*9,0,1)).normalized(); return _bt.ray_cast(Vector(c+n*.0006),d,.1)[0] is None
sel=[f for f in sel if f[0] in _t or _mz(f) or not(A[f].max()<.16 and abs(P0[f][:,0].mean())>.0195 and 1.565<P0[f][:,1].mean()<1.645 and P0[f][:,2].mean()>-.03) or seen(f)]
sel=[f for f in sel if f[0] not in _t or np.abs(P0[f][:,0]).max()<.0175]                  # back teeth came through the cheek when he shouts
ids=sorted({i for f in sel for i in f}); mp={v:i for i,v in enumerate(ids)}; F=[[mp[i] for i in f] for f in sel]; TEETH=np.isin(ids,sorted({i for g in('helper-upper-teeth','helper-lower-teeth') for f in G[g] for i in f})); print('head verts',len(ids),'quads',len(F),'teeth',TEETH.sum())
X='expression/units/caucasian/'
SHOUT={X+'mouth-open':.62,X+'mouth-retraction':.45,X+'mouth-upward-retraction':.55,X+'eyebrows-left-down':.55,X+'eyebrows-right-down':.55,X+'eye-left-slit':.35,X+'eye-right-slit':.35,X+'nose-left-elevation':.6,X+'nose-right-elevation':.6,X+'neck-platysma':.6}
DEAD={X+'eye-left-closure':.80,X+'eye-right-closure':.80,X+'mouth-open':.16,X+'eyebrows-left-up':.12,X+'eyebrows-right-up':.12}
add=lambda d,e:{**d,**{k:d.get(k,0)+v for k,v in e.items()}}
out={}
def paint(P,A,N,P1,mo):
    x=np.abs(P[:,0]); y=P[:,1]; z=P[:,2]; C=np.tile(SKIN,(len(P),1)); m=mo[1]; tip=P[z.argmax()]
    red=lambda c,k:C.__setitem__(slice(None),C*(1-k[:,None])+np.asarray(c)*k[:,None])
    red((.52,.215,.145),.55*np.exp(-((x-.040)**2/.0004+(y-tip[1]-.004)**2/.0003))*(z>.02))            # cheeks
    red((.54,.225,.155),.6*np.exp(-((x)**2/.00022+(y-tip[1])**2/.00022+(z-tip[2])**2/.0004)))       # nose
    red((.50,.20,.14),.55*ss(.070,.080,x)*np.exp(-((y-1.690)/.035)**2)*(z<.02))                    # ears
    red((.40,.225,.155),.5*np.exp(-((x-.030)**2/.0003+(y-1.697)**2/.00016))*(z>.02))               # round the eyes
    lip=np.exp(-((x/.0235)**4))*np.exp(-((y-m)/.0088)**4)*(z>mo[2]-.018); red((.335,.130,.100),.80*lip)
    stub=ss(m+.030,m+.012,y)*ss(1.515,1.560,y)*ss(-.045,-.010,z)*(1-lip); side=ss(.052,.062,x)*ss(1.715,1.690,y)*ss(-.02,.0,z)*ss(1.54,1.58,y); stub=np.clip(np.maximum(stub,side*.85),0,1)*(1-.55*np.exp(-((x-.030)**2+(y-m-.016)**2)/.00022))
    t=np.clip((x-.0115)/.0455,0,1); yb=1.697+.0165+.0070*np.sin(np.pi*np.clip(t*.80,0,1))-.002*t; brow=np.exp(-((y-yb)/(.0056-.0028*t))**4)*(x>.009)*(x<.0585)*(z>.01)
    # hair cut short: down in front of the ear, over the ear, to the nape
    zz=z; hl=np.interp(zz,[-.12,-.075,-.055,-.030,-.012,.012,.030,.050,.075,.10],[1.632,1.640,1.660,1.728,1.700,1.712,1.752,1.762,1.768,1.768])+.004*np.sin(x*140+zz*90); hair=ss(-.004,.010,y-hl)*(P[:,1]>1.60); ear=(x>.0755)&(y<1.735)&(zz>-.045)&(zz<.02); hair[ear]=0; brow=np.maximum(brow,hair)
    C*=(.34+.66*np.clip(A*1.45,0,1)[:,None]**.9)
    return C,stub,brow
eyT=[f for f in G['body']]
lids=None
for k,d in FACES.items():
    P,off=one(d); N=normals(P,G['body']); Q=P[ids]; mo=None; a=ao(Q,N[ids],[BVHTree.FromPolygons([Vector(p) for p in Q],F)],.045) if 1 else A[ids]
    pf=np.where((np.abs(Q[:,0])<.006)&(Q[:,1]>1.585)&(Q[:,1]<1.632)&(Q[:,2]>.045))[0]; mo=Q[pf[a[pf].argmin()]]
    front=Q[(np.abs(Q[:,0])<.004)&(Q[:,1]>1.60)&(Q[:,1]<1.66)&(Q[:,2]>.05)]; 
    E=P[sorted({i for f in G['helper-l-eye'] for i in f})]; ec=(E.max(0)+E.min(0))/2; er=(E.max(0)-E.min(0)).mean()/2
    C,st,br=paint(Q,a,N[ids],P,mo); inn=(a<.22)&(Q[:,1]<mo[1]+.016)&(Q[:,1]>mo[1]-.024)&(Q[:,2]<mo[2]-.003)&(np.abs(Q[:,0])<.032); C[inn]=[.030,.008,.007]; ty=Q[TEETH][:,1]; C[TEETH]=lin(.25,.215,.155)*(.06+.94*ss(.052,.070,Q[TEETH][:,2])*np.exp(-((ty-mo[1])/.0075)**4))[:,None]; st[TEETH]=br[TEETH]=0; Pd,_=one(d); x1=one(add(d,SHOUT))[0][ids]-Pd[ids]; x2=one(add(d,DEAD))[0][ids]-Pd[ids]
    # the pocket behind the lips: dark, and never through the cheek whatever the mouth does
    bv=BVHTree.FromPolygons([Vector(p) for p in Q],F); pk=(np.abs(Q[:,0])<.05)&(Q[:,1]>mo[1]-.05)&(Q[:,1]<mo[1]+.035)&(Q[:,2]>-.01)&(Q[:,2]<mo[2]+.004); pk[pk]=[bv.ray_cast(Vector((p[0]*1.0,p[1],p[2]+.0008)),Vector((p[0]*6,0,1)).normalized(),.12)[0] is not None for p in Q[pk]]; pk|=TEETH
    C[pk&~TEETH]=[.030,.008,.007]; st[pk]=br[pk]=0; Fo=[f for f in F if not any(pk[i] for i in f)]
    for xx in(x1,x2):
        Y=Q+xx; bo=BVHTree.FromPolygons([Vector(p) for p in Y],Fo); nf=0
        for i in np.where(pk)[0]:
            dv=Vector((Y[i][0]*6,0,1)).normalized(); h=bo.ray_cast(Vector(Y[i])+dv*.15,-dv,.25)[0]
            if h is not None:
                gap=(h-Vector(Y[i])).dot(dv)
                if gap<.004: xx[i]-=np.array(dv)*(.004-gap); nf+=1
        print(k,'pocket',int(pk.sum()),'pushed',nf)
    de=np.minimum(np.linalg.norm(Q-ec,axis=1),np.linalg.norm(Q-ec*[-1,1,1],axis=1)); lid=ss(er+.0032,er+.0008,de)*(Q[:,2]>.04); C*=(1-.72*lid[:,None]); C[:]=C*(1-.0*lid[:,None])
    out[k]=dict(P=Q,N=N[ids],C=C,st=st,br=br,ec=ec,er=er,mo=mo,x1=x1,x2=x2); print(k,'eye',ec.round(4),round(er,4),'mouth',mo.round(3),Q.min(0).round(3),Q.max(0).round(3),'ao',a.min().round(2))
B=BW[ids]; B[TEETH]=[1,0,0]
# neck of the shirt: fade the lower rim into the chest bone
np.savez('/tmp/man/heads.npz',F=np.array([f if len(f)==4 else f+[f[2]] for f in F]),B=B,**{f'{k}_{q}':v for k,o in out.items() for q,v in o.items()})
o,s=HN.posed(); Fh=[f for f in G['body'] if all(s[i]>.3 for i in f) and o[f][:,0].mean()>.42]; hi=sorted({i for f in Fh for i in f}); mp={v:i for i,v in enumerate(hi)}; H=o[hi]; Fh=[[mp[i] for i in f] for f in Fh]
# forearm set on the game's own elbow
x=H[:,0]; m=x<.686; H[m,1]=H[m,1]+(1.455-1.4515)*ss(.686,.60,x[m]); 
for x0 in np.arange(.44,.68,.03):
    q=H[(x>x0)&(x<x0+.03)]; print(round(x0,2),q[:,1:].mean(0).round(3),(q[:,1:].max(0)-q[:,1:].min(0)).round(3))
Nh=normals(H,Fh); ah=ao(H,Nh,[BVHTree.FromPolygons([Vector(p) for p in H],Fh)],.03); w=HN.w[hi]; dom=w.argmax(1); nm=[HN.names[i] for i in dom]
Ch=np.tile(SKIN,(len(H),1)); kn=np.zeros(len(H))
tips={f:HN.fk(f,HN.POSE[f])[1] for f in range(1,6)}
for f in range(1,6):
    for k in(0,1,2): kn=np.maximum(kn,.8*np.exp(-((H-tips[f][k])**2).sum(1)/.00016)*(Nh[:,1]>-.2))
Ch=Ch*(1-.5*kn[:,None])+lin(.50,.20,.135)*.5*kn[:,None]; Ch*=(.36+.64*np.clip(ah*1.4,0,1)[:,None]**.9)
fa=ss(.700,.655,H[:,0]); 
np.savez('/tmp/man/hands.npz',P=H,N=Nh,C=Ch,F=np.array([f if len(f)==4 else f+[f[2]] for f in Fh]),fa=fa); print('hand',len(H),len(Fh))

# ---- the bare upper arm, for the armies that show it
import fit
Vf,Pf,Wf=fit.fitted(FACES['a']); Fa=[f for f in G['body'] if .20<Pf[f][:,0].mean()<.515 and Pf[f][:,1].mean()>1.3]; ai=sorted({i for f in Fa for i in f}); mp={v:i for i,v in enumerate(ai)}; AP=Pf[ai].copy(); Fa=[[mp[i] for i in f] for f in Fa]; AN=normals(AP,Fa); lft=[7,8,6,3]; AW=Wf[ai][:,lft]; AW/=np.maximum(AW.sum(1,keepdims=True),1e-9)
hx=[(H[(H[:,0]>x0-.015)&(H[:,0]<x0+.015)][:,1:].mean(0)) for x0 in(.47,.50)]; ax=[(AP[(AP[:,0]>x0-.015)&(AP[:,0]<x0+.015)][:,1:].mean(0)) for x0 in(.47,.50)]; dd=(np.array(hx)-np.array(ax)).mean(0); print('arm meets forearm, off by',dd.round(4)); AP[:,1:]+=dd*ss(.38,.47,AP[:,0])[:,None]
Ca=np.tile(SKIN,(len(AP),1)); Ca*=(.55+.45*ss(.21,.27,AP[:,0]))[:,None]
# ---- the crowd's copy: fewer faces over some of the same points
def thin(P,F,n,wt=None):
    me=bpy.data.meshes.new('t'); me.from_pydata(P.tolist(),[],[list(map(int,f)) for f in F]); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob)
    if wt is not None: g=ob.vertex_groups.new(name='g'); [g.add([i],float(x),'REPLACE') for i,x in enumerate(wt)]
    t=ob.modifiers.new('tr','TRIANGULATE'); m=ob.modifiers.new('d','DECIMATE'); tri=sum(len(f)-2 for f in F); m.ratio=n/tri
    if wt is not None: m.vertex_group='g'; m.vertex_group_factor=2
    dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg).to_mesh(); from scipy.spatial import cKDTree; q=np.array([v.co for v in e.vertices]); idx=cKDTree(P).query(q)[1]; T=[]
    for p in e.polygons:
        a=[int(idx[v]) for v in p.vertices]
        for j in range(1,len(a)-1):
            if len({a[0],a[j],a[j+1]})==3: T.append([a[0],a[j],a[j+1]])
    return np.array(T)
Pa=out['a']['P']; z=(Pa[:,2]>.02)&(Pa[:,1]>1.58)&(Pa[:,1]<1.74); TH_=thin(Pa,F,1000); TA=thin(H,Fh,420); TU=thin(AP,Fa,110); print('light head',len(TH_),'light hand',len(TA))

def straps(Pq,Nq):
    # over the cheek in front of the ear, along the jaw, under the chin and up the other side
    tr=BVHTree.FromPolygons([Vector(p) for p in Pq],F); path=[]
    for a in np.linspace(-1,1,33):
        s=abs(a); y=np.interp(s,[0,.18,.36,.55,.78,1],[1.566,1.568,1.590,1.625,1.690,1.752]); th=np.interp(s,[0,.18,.36,.55,.78,1],[0,.42,.95,1.25,1.42,1.50])*np.sign(a); z0=np.interp(s,[0,.36,1],[.030,.020,.012]); o=Vector((0,y,z0)); dv=Vector((np.sin(th),-.55*max(0,1-s*3.2),np.cos(th))).normalized(); h=tr.ray_cast(o+dv*.25,-dv,.25)
        path.append((np.array(h[0]),np.array(h[1])) if h[0] is not None else None)
    path=[p for p in path if p is not None]; X=np.array([p[0] for p in path]); 
    for _ in range(3): X[1:-1]=(X[:-2]+2*X[1:-1]+X[2:])/4
    N=np.array([p[1] for p in path]); 
    for _ in range(4): N[1:-1]=(N[:-2]+2*N[1:-1]+N[2:])/4
    N/=np.linalg.norm(N,axis=1,keepdims=True); return np.c_[X+N*.0022,N]
for k,o in out.items(): o['strap']=straps(o['P'],o['N'])
b=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode(); en=lambda c:np.clip(np.sqrt(np.clip(c,0,2)/2)*255,0,255).round(); i8=lambda n:np.clip(n*127,-127,127).round()
S_=16000
def tri(F): return np.array([t for f in F for t in ([[f[0],f[1],f[2]]] if len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]])])
d=dict(s=S_,oy=1.5,n=len(ids),i=b(tri(F),np.uint16),t=b(TH_,np.uint16),b=b((B*255).round(),np.uint8),heads={k:dict(p=b((o['P']-[0,1.5,0])*S_,np.int16),n=b(i8(o['N']),np.int8),c=b(en(o['C']),np.uint8),m=b(np.c_[o['st'],o['br']]*255,np.uint8),x=b(np.clip(np.c_[o['x1'],o['x2']]/.036*127,-127,127).round(),np.int8),e=[round(float(v),5) for v in [*o['ec'],o['er']]],st=[round(float(v),4) for v in o['strap'].ravel()]) for k,o in out.items()},arm=dict(n=len(AP),p=b((AP-[0,1.5,0])*S_,np.int16),nn=b(i8(AN),np.int8),c=b(en(Ca),np.uint8),w=b((AW*255).round(),np.uint8),i=b(tri(Fa),np.uint16),t=b(TU,np.uint16)),hand=dict(n=len(H),p=b((H-[0,1.5,0])*S_,np.int16),nn=b(i8(Nh),np.int8),c=b(en(Ch),np.uint8),f=b(fa*255,np.uint8),i=b(tri(Fh),np.uint16),t=b(TA,np.uint16)))
s_='/* Faces, necks, hands and forearms of every soldier. Shape: MakeHuman base mesh and targets (makehumancommunity, CC0). Posed, painted and shaded by tools/visuals/man_*.py */\nif(window.HGV)HGV.artMan='+json.dumps(d,separators=(',',':'))+';\n'
open('/home/claude/reycevaneeghen/high-ground/visuals/art-man.js','w').write(s_); print('bytes',len(s_))

scene(1800,1100,20)
for i,(k,o) in enumerate(out.items()):
    for r,(dx,) in enumerate(((o['x1'],),(o['x2'],))):
        c=o['C']*(1-.45*o['st'][:,None])*(1-.8*o['br'][:,None]); mesh(o['P']+dx,F,c,(i*.27-.54,.16-r*.32,0),rz=.35,rough=.5)
        for sx in(1,-1):
            u,v=np.meshgrid(np.linspace(0,1.3,9),np.linspace(0,6.2832,17)); e=np.c_[(np.sin(u)*np.cos(v)).ravel(),(np.sin(u)*np.sin(v)).ravel(),np.cos(u).ravel()]; rr=u.ravel(); ec=np.where(rr[:,None]<.16,.01,np.where(rr[:,None]<.44,lin(.10,.07,.045),.42)); fc=[[a*9+b_,a*9+b_+1,a*9+b_+10,a*9+b_+9] for a in range(16) for b_ in range(8)]; mesh(e*o['er']+o['ec']*[sx,1,1],fc,ec,(i*.27-.54,.16-r*.32,0),rz=.35,rough=.1)
shoot('/tmp/man/expr.jpg',(0,1.68,1.9),(0,1.65,0),48)
