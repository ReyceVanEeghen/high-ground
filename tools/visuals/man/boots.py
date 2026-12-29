# Real boots: a last with a toe cap, welted sole, heel and laces, in place of a foot painted brown.   python3 tools/visuals/man/boots.py   (writes boot, sole and lace into visuals/art-coat.js)
import json,base64,os,numpy as np,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../visuals/art-coat.js'); s=open(f).read(); i=s.index('={')+1; j=s.rindex('}')+1; C=json.loads(s[i:j]); S=C['s']; G=C['g']
un=lambda q,t:np.frombuffer(base64.b64decode(q),t); en=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode(); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
if 'foot0' not in C: C['foot0']=G['boot'][0]           # the foot it stands on, kept for its bones
o=C['foot0']; P0=un(o['p'],np.int16).reshape(-1,3)/S+[0,1,0]; B0=un(o['b'],np.uint8).reshape(-1,3); W0=un(o['w'],np.uint8).reshape(-1,3)
X0=.097; TURN=.13                                      # the left foot, toes a little out
def scene():
    for x in list(bpy.data.objects): bpy.data.objects.remove(x)
def ball(c,r):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=(0,0,0)); x=bpy.context.object; x.scale=r; x.location=c; bpy.ops.object.transform_apply(location=True,scale=True); return x
def loft(R,n=28):  # rings of (centre x,y,z, half width, half depth) from top to bottom
    V=[];F=[]
    for c in R:
        for k in range(n): a=2*np.pi*k/n; V.append((c[0]+np.sin(a)*c[3],c[1],c[2]+np.cos(a)*c[4]))
    for r in range(len(R)-1):
        for k in range(n): F.append((r*n+k,r*n+(k+1)%n,(r+1)*n+(k+1)%n,(r+1)*n+k))
    F+= [tuple(range(n))[::-1],tuple((len(R)-1)*n+k for k in range(n))]; me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); x=bpy.data.objects.new('l',me); bpy.context.scene.collection.objects.link(x); return x
scene()
L=[loft([(0,.336,-.084,.053,.057),(0,.29,-.087,.054,.057),(0,.24,-.092,.051,.055),(0,.19,-.096,.046,.052),(0,.15,-.097,.043,.053),(0,.115,-.096,.042,.056),(0,.08,-.098,.041,.056),(0,.03,-.100,.040,.052)]),
   ball((0,.052,-.108),(.041,.050,.052)),ball((0,.062,-.050),(.040,.052,.070)),ball((.002,.046,.005),(.045,.040,.075)),ball((.004,.040,.055),(.049,.035,.062)),ball((.003,.040,.082),(.045,.033,.048))]
for x in bpy.context.selected_objects: x.select_set(False)
for x in L: x.select_set(True)
bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); ob=bpy.context.object
m=ob.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.0055; m=ob.modifiers.new('s','SMOOTH'); m.factor=.6; m.iterations=9
e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([v.co for v in e.vertices]); F=[list(p.vertices) for p in e.polygons]
F=[q for q in F if not (V[q][:,1].mean()>.330)]        # open at the top
V[:,1]=np.maximum(V[:,1],.014)                         # flat underneath, on the sole
# leather creases across the instep and at the ankle, a seam round the toe cap
def dents(V,N):
    x,y,z=V.T; g=lambda a,w:np.exp(-(a/w)**2); d=np.zeros(len(V))
    for k,(z0,a) in enumerate([(.012,.0022),(-.004,.0026),(-.022,.0020)]): d-=a*g(z-z0-.012*np.sin(x*40+k),.0045)*ss(.045,.065,y)
    for k,y0 in enumerate([.118,.138,.160,.186]): d-=.0024*g(y-y0-.010*np.sin(np.arctan2(x,z+.095)*2+k*2),.0050)
    cap=z-(.052-.10*x*x*40*0-np.abs(x)*.25); d+=.0016*ss(-.002,.002,cap)*(y>.016)-.0012*g(cap,.0022); return V+N*d[:,None]
def nrm(V,F):
    T=np.array([t for q in F for t in ([[q[0],q[1],q[2]]] if len(q)==3 else [[q[0],q[1],q[2]],[q[0],q[2],q[3]]])]); n=np.zeros_like(V); c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for a in range(3): np.add.at(n,T[:,a],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9),T
V=dents(V,nrm(V,F)[0]); BOOT=(V,F)
# the sole: a welt that stands out all round, a waist, a heel
def outline(n=56):
    P=[]
    for k in range(n):
        a=2*np.pi*k/n; z=-.030+np.cos(a)*.150; w=np.interp(z,[-.180,-.170,-.140,-.10,-.05,0,.04,.08,.105,.118,.120],[.0,.020,.037,.041,.036,.041,.050,.049,.036,.016,.0]); P.append((np.sign(np.sin(a))*w+(.004*ss(-.02,.08,z)),z))
    return P
def slab(O,ys,grow):
    n=len(O); V=[];F=[]
    for y,g in zip(ys,grow):
        for x,z in O: l=np.hypot(x,z+.03) or 1; V.append((x+x/l*g,y,z+(z+.03)/l*g))
    for r in range(len(ys)-1):
        for k in range(n): F.append([r*n+k,(r+1)*n+k,(r+1)*n+(k+1)%n,r*n+(k+1)%n])
    c=len(V); V.append((0,ys[-1],-.03)); F+=[[ (len(ys)-1)*n+k,c,(len(ys)-1)*n+(k+1)%n] for k in range(n)]; c=len(V); V.append((0,ys[0],-.03)); F+=[[k,(k+1)%n,c] for k in range(n)]; return V,F
def add(A,Bm): c=len(A[0]); A[0].extend(Bm[0]); A[1].extend([[v+c for v in q] for q in Bm[1]])
SO=([],[]); O=outline(); add(SO,slab([(x,z) for x,z in O],[.0075,.0085,.0165,.0185],[-.001,.0015,.0022,.0005]))
Hl=[(x*.96,z) for x,z in O if z<-.078]; Hl=[(x,z) for x,z in O]; Hl=[(x*.97,min(z,-.080)) for x,z in Hl]; add(SO,slab(Hl,[.0,.0010,.0090],[-.0015,0,0]))
SV=np.array(SO[0]); BT=BVHTree.FromPolygons([Vector(v) for v in V],F)
# laces: a tongue's edge of eyelets and a bar of cord between each pair
LV,LF=[],[]
def cord(p,q,r,up):
    p,q=np.array(p),np.array(q); d=(q-p)/np.linalg.norm(q-p); u=np.cross(d,up); u/=np.linalg.norm(u); w=np.cross(u,d); c=len(LV); m=(p+q)/2+w*r*1.1
    for x in(p,m,q):
        for k in range(5): a=2*np.pi*k/5; LV.append(x+u*np.cos(a)*r+w*np.sin(a)*r)
    for a in(0,5):
        for k in range(5): LF.append([c+a+k,c+a+5+k,c+a+5+(k+1)%5,c+a+(k+1)%5])
def front(x,t):  # a point on the front of the boot, t from the toe end of the lacing up the shin
    y=np.interp(t,[0,.35,.6,1],[.078,.100,.128,.215]); z0=np.interp(t,[0,.35,.6,1],[.020,-.012,-.035,-.030]); o=Vector((x,y,z0)); dv=Vector((0,np.interp(t,[0,.5,1],[.9,.5,0]),np.interp(t,[0,.5,1],[.45,.86,1]))).normalized(); h=BT.ray_cast(o+dv*.12,-dv,.25); return (np.array(h[0])+np.array(h[1])*.0016,np.array(h[1])) if h[0] is not None else None
for k in range(9):
    t=k/8; a,b=front(-.013,t),front(.013,t); c=front(.013,min(1,t+.09))
    if a and b: cord(a[0],b[0],.0019,(a[1]+b[1])/2)
    if a and c and k<8: cord(a[0],c[0],.0017,(a[1]+c[1])/2)
LV=np.array(LV)
def put(V): V=np.asarray(V,float).copy(); c,q=np.cos(TURN),np.sin(TURN); z=V[:,2]+.10; x=V[:,0]; k=ss(.20,.10,V[:,1]); X=x+k*(x*c+z*q-x); Z=z+k*(z*c-x*q-z); return np.c_[X+X0,V[:,1],Z-.10]
t0=cKDTree(P0[P0[:,0]>0]); I0=np.where(P0[:,0]>0)[0]
def ao(V,N,T):
    bt=BVHTree.FromPolygons([Vector(v) for v in np.concatenate([put(BOOT[0]),put(SV)])],[list(q) for q in BOOT[1]]+[[v+len(BOOT[0]) for v in q] for q in SO[1]]); r=np.random.default_rng(3); D=r.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); A=np.zeros(len(V))
    for k,(p,n) in enumerate(zip(V,N)):
        c=D@n; q=0;w=0
        for d,e in zip(D[c>.15],c[c>.15]):
            h=bt.ray_cast(Vector(p+n*.0015),Vector(d),.06); g=p[1]+d[1]*.06<0; w+=e; q+=e*(0 if h[0] is not None else .45 if g else 1)
        A[k]=q/max(w,1e-9)
    return A
def thin(V,T,n):
    me=bpy.data.meshes.new('t'); me.from_pydata(V.tolist(),[],T.tolist()); x=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(x); m=x.modifiers.new('d','DECIMATE'); m.ratio=min(1,n/len(T)); e=x.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); return np.array([v.co for v in e.vertices]),[list(p.vertices) for p in e.polygons]
def pack(V,F,n):
    V=put(V); _,T=nrm(V,F)
    if n and n<len(T): V,F=thin(V,T,n); _,T=nrm(V,F)
    N,_=nrm(V,T.tolist()); a=ao(V,N,T); k=I0[t0.query(V)[1]]; b=B0[k].copy(); w=W0[k].copy(); sole=V[:,1]<.03; M=V*[-1,1,1]; Nm=N*[-1,1,1]; b2=np.where((b>=14)&(b<=17),b+4,b); c=len(V)
    return dict(n=2*c,p=en(np.round((np.r_[V,M]-[0,1,0])*S),np.int16),nn=en(np.round(np.r_[N,Nm]*127),np.int8),i=en(np.r_[T,T[:,::-1]+c],np.uint16),a=en(np.round(np.r_[a,a]*255),np.uint8),b=en(np.r_[b,b2],np.uint8),w=en(np.r_[w,w],np.uint8))
def outward(V,F):  # all faces the right way round
    V=np.asarray(V,float); return V,F
import sys
for k,(V_,F_,lo) in dict(boot=(BOOT[0],BOOT[1],(1500,190)),sole=(SV,SO[1],(420,64)),lace=(LV,LF,(9999,0))).items():
    c=np.asarray(V_,float); N,T=nrm(c,F_); d=(c[T[:,0]]*np.cross(c[T[:,1]],c[T[:,2]])).sum()*1e4
    if d<0: F_=[q[::-1] for q in F_]
    G[k]=[pack(V_,F_,lo[0]),pack(V_,F_,lo[1]) if lo[1] else None]; print(k,[x and len(un(x['i'],np.uint16))//3 for x in G[k]],'outward',round(float(d),2))
open(f,'w').write(s[:i]+json.dumps(C,separators=(',',':'))+s[j:])
