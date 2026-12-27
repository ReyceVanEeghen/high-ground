# WWII vehicles for High Ground: bevelled armour, cast turrets, linked tracks, dished wheels, stowage. Own work, CC0.
# axes are the game's: x right, y up, z forward. tag 0 fixed colour, 1 team paint, 2 team dark, 3 team light
import bpy,bmesh,numpy as np,json,base64,math,sys
from mathutils import Vector as Ve, Matrix as Mx, Euler
B='/home/claude/work/build/'; LY=json.load(open(B+'kit/props.json'))['_layers']; L={n:i for i,n in enumerate(LY)}
rnd=np.random.RandomState(4)
RUB=(.016,.0155,.015);TRK=(.050,.045,.040);WORN=(.15,.14,.13);GUN=(.030,.033,.037);WOOD=(.062,.046,.031);CANV=(.105,.10,.062);BLK=(.004,.004,.004);LAMP=(.55,.50,.36);RUST=(.050,.032,.022);KHA=(.11,.105,.055);ROPE=(.13,.10,.06);STL=(.10,.10,.10)
P=None
def begin():
    global P; P={k:[] for k in'VNCLTUF'}; P['o']=0
def emit(bm,col,tag=0,lay='paint',bev=0,seg=2,ang=32,sc=.45,M=None):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if M is not None: bmesh.ops.transform(bm,matrix=M,verts=bm.verts)
    if M is not None and M.determinant()<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); ob=bpy.data.objects.new('o',me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth=True
    if bev:
        m=ob.modifiers.new('b','BEVEL'); m.width=bev; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(28); m.use_clamp_overlap=True; w=ob.modifiers.new('w','WEIGHTED_NORMAL'); w.weight=100; w.keep_sharp=False
    else: me.set_sharp_from_angle(angle=math.radians(ang))
    dg=bpy.context.evaluated_depsgraph_get(); ev=ob.evaluated_get(dg); m2=ev.to_mesh(); m2.calc_loop_triangles()
    n=len(m2.loop_triangles); T=np.zeros(n*3,int); m2.loop_triangles.foreach_get('loops',T); co=np.zeros(len(m2.vertices)*3); m2.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.zeros(len(m2.loops),int); m2.loops.foreach_get('vertex_index',vi); cn=np.zeros(len(m2.loops)*3); m2.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3)
    p=co[vi[T]]; q=cn[T]; key=np.round(np.concatenate([p*4000,q*60],1)).astype(np.int64); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1)
    V,N=p[ix],q[ix]; a=np.abs(N); sx=(a[:,0]>=a[:,1])&(a[:,0]>=a[:,2]); sy=~sx&(a[:,1]>=a[:,2]); U=np.where(sx[:,None],V[:,[2,1]],np.where(sy[:,None],V[:,[0,2]],V[:,[0,1]]))*sc
    k=len(V); P['V'].append(V);P['N'].append(N);P['U'].append(U+rnd.rand(2));P['C'].append(np.tile(col if tag==0 else(1,1,1),(k,1)));P['L'].append(np.full(k,L[lay]));P['T'].append(np.full(k,tag));P['F'].append(inv.reshape(-1,3)+P['o']);P['o']+=k
    ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
def hull(pts,col=None,tag=1,bev=.03,seg=2,lay='paint',**k):
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in pts]; r=bmesh.ops.convex_hull(bm,input=vs); bmesh.ops.delete(bm,geom=list({g for g in r['geom_interior']+r['geom_unused'] if isinstance(g,bmesh.types.BMVert)}),context='VERTS'); bmesh.ops.dissolve_limit(bm,angle_limit=.02,verts=bm.verts,edges=bm.edges); emit(bm,col or(1,1,1),tag,lay,bev,seg,**k)
def prism(prof,x0,x1,**k): hull([(x,y,z) for x in(x0,x1) for z,y in prof],**k)
def rot(r): return Euler(r,'XYZ').to_matrix().to_4x4() if r else Mx.Identity(4)
def box(w,h,d,x,y,z,r=None,col=None,tag=1,bev=.012,seg=1,lay='paint',**k):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); emit(bm,col or(1,1,1),tag if col is None else 0,lay,bev,seg,M=Mx.Translation((x,y,z))@rot(r)@Mx.Diagonal((w,h,d,1)),**k)
AX={'x':Mx.Rotation(math.pi/2,4,'Y'),'y':Mx.Rotation(-math.pi/2,4,'X'),'z':Mx.Identity(4)}
def lathe(prof,ax,pos,n=16,col=None,tag=1,lay='paint',r=None,ang=32,flip=1,ring=False,**k): # prof: (along, radius)
    bm=bmesh.new(); rings=[]
    for a,q in prof:
        if q<1e-5: rings.append([bm.verts.new((0,0,a*flip))])
        else: rings.append([bm.verts.new((q*math.cos(t*2*math.pi/n),q*math.sin(t*2*math.pi/n),a*flip)) for t in range(n)])
    for A,Bq in zip(rings,rings[1:]+(rings[:1] if ring else [])):
        for i in range(n):
            j=(i+1)%n
            if len(A)==1 and len(Bq)==1: continue
            f=[A[0],Bq[i],Bq[j]] if len(A)==1 else [A[i],A[j],Bq[0]] if len(Bq)==1 else [A[i],A[j],Bq[j],Bq[i]]
            bm.faces.new(f)
    for R in(() if ring else(rings[0],rings[-1])):
        if len(R)>1: bm.faces.new(R)
    emit(bm,col or(1,1,1),tag if col is None else 0,lay,M=Mx.Translation(pos)@rot(r)@AX[ax],ang=ang,**k)
def cyl(ax,r,l,x,y,z,n=12,col=None,tag=1,r2=None,ch=.12,ro=None,**k):
    r2=r if r2 is None else r2; c=min(r,r2,l)*ch; lathe([(-l/2,r-c),(-l/2+c,r),(l/2-c,r2),(l/2,r2-c)],ax,(x,y,z),n,col,tag,r=ro,**k)
def tube(pts,r,col,n=6,lay='paint',tag=0):
    Q=[Ve(p) for p in pts]; bm=bmesh.new(); R=[]
    for i,p in enumerate(Q):
        t=(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized(); u=t.cross(Ve((0,1,0)) if abs(t.y)<.9 else Ve((1,0,0))).normalized(); w=t.cross(u); R.append([bm.verts.new(p+(u*math.cos(a*2*math.pi/n)+w*math.sin(a*2*math.pi/n))*r) for a in range(n)])
    for A,b in zip(R,R[1:]):
        for i in range(n): bm.faces.new((A[i],A[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(R[0]);bm.faces.new(R[-1]); emit(bm,col,tag,lay,ang=60)
def curve(a,b,sag,n=8): return [tuple(a[i]+(b[i]-a[i])*t+(-sag*4*t*(1-t) if i==1 else 0) for i in range(3)) for t in np.linspace(0,1,n)]
def bolt(x,y,z,ax='y',s=.028,d=1): lathe([(0,s),(s*.55,s*.85),(s*.8,s*.4)],ax,(x,y,z),6,tag=2,flip=d)
def bolts(a,b,n,ax='y',s=.026,d=1):
    for t in np.linspace(0,1,n): bolt(*[a[i]+(b[i]-a[i])*t for i in range(3)],ax,s,d)
def wheel(x,y,z,r,w,d,n=14,bolts_=6,tag=1,deep=.10):
    h=w/2
    lathe([(-h,r*.70),(-h,r-.035),(-h+.03,r),(h-.03,r),(h,r-.035),(h,r*.74),(h-.02,r*.72),(-h+.02,r*.68)],'x',(x,y,z),n,col=RUB,flip=d,ring=True)
    lathe([(-h+.01,r*.3),(-h+.02,r*.74),(h-.015,r*.74),(h-.03,r*.68),(h-deep,r*.58),(h-deep-.01,r*.40),(h-.03,r*.30),(h+.015,r*.27),(h+.03,r*.20),(h+.03,0)],'x',(x,y,z),n,tag=tag,flip=d)
    for i in range(bolts_):
        a=i/bolts_*6.283; lathe([(0,.020),(.016,.016)],'x',(x+d*(h-deep+.0),y+math.sin(a)*r*.49,z+math.cos(a)*r*.49),6,tag=2,flip=d)
def sprocket(x,y,z,r,w,d,teeth=14):
    h=w/2
    for s in(-1,1): lathe([(-.022,r*.5),(-.022,r),(.022,r),(.022,r*.5)],'x',(x+s*h*.62,y,z),teeth*2,tag=2,ring=True)
    lathe([(-h*.7,r*.55),(h*.62,r*.72),(h*.75,r*.60),(h*.95,r*.40),(h+.02,r*.34),(h+.03,0)],'x',(x,y,z),18,tag=1,flip=d)
    for i in range(teeth):
        a=i/teeth*6.283
        for s in(-1,1): box(.045,.07,.07,x+s*h*.62,y+math.sin(a)*(r+.01),z+math.cos(a)*(r+.01),(-a,0,0),col=STL,bev=0)
    for i in range(8): a=i/8*6.283; lathe([(0,.02),(.018,.015)],'x',(x+d*h*.93,y+math.sin(a)*r*.46,z+math.cos(a)*r*.46),6,tag=2,flip=d)
def track(x,w,circ,n,sag=.03,rolls=3,th=.055):
    # belt around the wheels: hull of circles, gentle sag between return rollers
    pts=[]
    for z,y,r in circ:
        for a in np.linspace(0,2*math.pi,48,endpoint=False): pts.append((z+math.cos(a)*(r+th*.5),y+math.sin(a)*(r+th*.5)))
    pts=np.array(pts); from scipy.spatial import ConvexHull
    H=pts[ConvexHull(pts).vertices]; H=np.vstack([H,H[:1]]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(H,axis=0).T))]; Lg=s[-1]; pit=Lg/n; zc=(H[:,0].max()+H[:,0].min())/2; ym=H[:,1].max()
    Z0,Z1=H[:,0].min()+.4,H[:,0].max()-.4
    def at(t):
        t%=Lg; z=np.interp(t,s,H[:,0]); y=np.interp(t,s,H[:,1])
        if y>ym-.25 and Z0<z<Z1: y-=sag*abs(math.sin((z-Z0)/(Z1-Z0)*math.pi*(rolls+1)))
        return np.array([z,y])
    bmB,bmW=bmesh.new(),bmesh.new()
    for i in range(n):
        a,b=at(i*pit),at((i+1)*pit); c=(a+b)/2; t=b-a; ang=math.atan2(t[1],t[0]); M=Mx.Translation((x,c[1],c[0]))@Mx.Rotation(-ang,4,'X')
        for bm,(ww,hh,dd,oy,oz) in((bmB,(w,th*.62,pit*.90,0,0)),(bmB,(.045,.10,pit*.42,.06,0)),(bmW,(w*.96,th*.62,pit*.22,-th*.5,0)),(bmB,(w*1.04,th*.40,pit*.28,0,pit*.5))): bmesh.ops.create_cube(bm,size=1,matrix=M@Mx.Translation((0,oy,oz))@Mx.Diagonal((ww,hh,dd,1)))
    emit(bmB,TRK,0,'paint',ang=20); emit(bmW,WORN,0,'paint',ang=20)
def lamp(x,y,z,r=.1,d=1): lathe([(-.09,.02),(-.06,r*.75),(.05,r),(.06,r*.9)],'z',(x,y,z),14,tag=2); lathe([(.04,r*.88),(.075,r*.5),(.085,0)],'z',(x,y,z),14,col=LAMP); cyl('y',.018,.12,x,y-r-.04,z-.02,6,col=GUN)
def jerry(x,y,z,ry=0): box(.14,.40,.30,x,y,z,(0,ry,0),col=KHA,bev=.03,seg=2); box(.03,.05,.20,x,y+.225,z,(0,ry,0),col=KHA,bev=.01)
def roll(x,y,z,l,r=.13,ax='x',col=CANV):
    cyl(ax,r,l,x,y,z,12,col=col,lay='hessian',ch=.35)
    for s in(-.3,.3): cyl(ax,r*1.06,.035,x+(s*l if ax=='x' else 0),y,z+(s*l if ax=='z' else 0),12,col=(.05,.03,.018))
def crate(x,y,z,w=.5,h=.26,d=.34,ry=0):
    box(w,h,d,x,y,z,(0,ry,0),col=WOOD,lay='planks',bev=.008)
    for s in(-.32,.32): box(.05,h+.02,d+.02,x+math.cos(ry)*s*w,y,z-math.sin(ry)*s*w,(0,ry,0),col=(.075,.05,.03),lay='planks',bev=0)
def shovel(x,y,z,l=1.1): cyl('z',.022,l,x,y,z,6,col=WOOD,lay='planks'); box(.17,.025,.24,x,y,z+l/2+.1,col=STL,bev=.01); box(.12,.025,.03,x,y,z-l/2,col=WOOD,bev=0)
def drum(x,y,z,l=.8,r=.2,ax='z'):
    cyl(ax,r,l,x,y,z,16,tag=1,ch=.2)
    for s in(-.3,.3): cyl(ax,r*1.04,.05,x+(s*l if ax=='x' else 0),y,z+(s*l if ax=='z' else 0),16,tag=2)
def links(x,y,z,n,r=None,w=.34,ax='x'):
    for i in range(n): box(.125,.06,w,x+(i-(n-1)/2)*.135,y,z,r,col=TRK,bev=.012); 
def grille(x,y,z,w,d,n,r=None):
    box(w+.07,.05,d+.07,x,y,z,r,tag=2,bev=.015); box(w,.056,d,x,y+.002,z,r,col=BLK,bev=0)
    M=rot(r)
    for i in range(n): p=M@Ve((0,.035,(i-(n-1)/2)*d/n)); box(w,.014,d/n*.62,x+p.x,y+p.y,z+p.z,((r[0] if r else 0)+.5,0,0),tag=1,bev=0)
LINE=(.010,.010,.009)
def seam(pts,r=.011,col=LINE): tube(pts,r,col,4)
def weld(pts,r=.017): tube(pts,r,(1,1,1),5,tag=2)
def panel(w,h,d,x,y,z,r=None,tag=1,gap=.022,nb=0,flat='y',bs=.020):
    # a plate fixed on another: dark gap all round it, bevelled edge, bolts near its border
    a=[w,h,d]; k={'x':0,'y':1,'z':2}[flat]; g=[v+gap*2 for v in a]; g[k]=a[k]*.45
    box(*g,x,y,z,r,col=LINE,bev=0); box(w,h,d,x,y,z,r,tag=tag,bev=.010)
    if nb:
        M=rot(r); u,v=[i for i in range(3) if i!=k]
        for sg in((1,) if flat!='x' else(1,-1)):
            for i in range(nb):
                for e in(-1,1):
                    p=[0,0,0]; p[k]=a[k]/2*sg; p[u]=a[u]*(i/(nb-1)-.5)*.86; p[v]=e*(a[v]/2-.045); q=M@Ve(p); n=[0,0,0]; n[k]=1
                    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); emit(bm,(1,1,1),2,'paint',M=Mx.Translation((x+q.x,y+q.y,z+q.z))@M@Mx.Diagonal((bs*1.6,bs*1.6,bs*1.6,1)))
def handle(a,b,up,r=.013): A,B=Ve(a),Ve(b); U=Ve(up); tube([tuple(A),tuple(A+U),tuple(B+U),tuple(B)],r,STL,5)
def hinge(x,y,z,l=.12,ax='x'): cyl(ax,.022,l,x,y,z,8,tag=2)
def text(t,size,x,y,z,r,tag=3):
    cu=bpy.data.curves.new('t','FONT'); cu.body=t; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=2; cu.extrude=.004; ob=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(ob); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bm=bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(ob); emit(bm,(1,1,1),tag,'paint',ang=20,M=Mx.Translation((x,y,z))@rot(r))
def axe(x,y,z,l=.8,ry=0): M=rot((0,ry,0)); cyl('z',.020,l,x,y,z,6,col=WOOD,lay='planks',ro=(0,ry,0)); q=M@Ve((.05,0,l/2-.06)); box(.17,.03,.10,x+q.x,y,z+q.z,(0,ry,0),col=STL,bev=.006)
def cupola(x,y,z,r=.33,h=.26,blocks=7,open_=True):
    lathe([(-.02,r*1.22),(.03,r*1.2),(.07,r*1.02),(h-.03,r),(h,r*.95),(h,r*.74),(h-.10,r*.72)],'y',(x,y,z),20,tag=1)
    for i in range(blocks): a=i/blocks*6.283+.4; box(.15,.085,.07,x+math.sin(a)*r*1.0,y+h*.58,z+math.cos(a)*r*1.0,(0,a,0),tag=2,bev=.012); box(.11,.045,.08,x+math.sin(a)*r*1.02,y+h*.60,z+math.cos(a)*r*1.02,(0,a,0),col=(.02,.035,.04),bev=0)
    if open_:
        for s in(-1,1): lathe([(-.02,r*.66),(.02,r*.70),(.03,r*.5),(.03,0)],'y',(x+s*r*1.25,y+h+.12,z-.02),16,tag=1,r=(0,0,-s*1.25)); 
def barrel(x,y,z0,z1,r,sleeve,brake=0,n=18):
    L0=z1-z0; p=[(0,sleeve),(L0*.20,sleeve*.97),(L0*.205,sleeve*.82),(L0*.42,sleeve*.78),(L0*.425,r*1.12)]
    if brake:
        b=L0-brake; R=r*1.95; p+=[(b-.06,r),(b-.02,r*1.25),(b,R*.92),(b+brake*.10,R),(b+brake*.20,R),(b+brake*.22,r*1.25),(b+brake*.46,r*1.25),(b+brake*.48,R),(b+brake*.60,R),(b+brake*.62,r*1.2),(b+brake*.84,r*1.2),(b+brake*.86,R*.95),(L0-.012,R*.95),(L0,R*.90)]
        for a,c in((.34,0),(.73,0)):
            for s in(-1,1): box(.05,r*2.1,brake*.06,x+s*r*1.3,y,z0+b+brake*a,tag=2,bev=0)
    else: p+=[(L0-.14,r),(L0-.12,r*1.25),(L0-.008,r*1.25),(L0,r*1.2)]
    lathe(p,'z',(x,y,z0),n,col=None,tag=2); lathe([(0,r*.74),(.004,r*.74),(.004,0)],'z',(x,y,z1),n,col=BLK)
def out(name):
    V,N,C,Ls,T,U,F=[np.concatenate(P[k]) for k in'VNCLTUF']; c=(V.max(0)+V.min(0))/2; s=(V.max(0)-V.min(0))/2+1e-6; e=lambda a:base64.b64encode(a.tobytes()).decode(); assert len(V)<65535,len(V)
    OUT[name]={'n':len(V),'c':c.round(5).tolist(),'s':s.round(5).tolist(),'p':e(((V-c)/s*32767).round().astype('<i2')),'q':e((N*127).round().astype('i1')),'l':e((Ls+1+T*32).astype('u1')),'k':e((np.clip(C,0,1)*255).round().astype('u1')),'kn':3,'i':e(F.astype('<u2').reshape(-1)),'t':len(F)}
    print(name,len(V),len(F),V.min(0).round(2),V.max(0).round(2))
OUT={}
# ---------------------------------------------------------------- running gear shared by the medium tank and the tank destroyer
def gear(zf=1.72,zr=-1.74,x=1.22,n=54):
    for d in(1,):
        rw=[-1.12+i*.46 for i in range(6)]
        for z in rw: wheel(d*x,.335,z,.265,.40,d); box(.10,.12,.34,d*.96,.46,z-.14,(.5,0,0),tag=2)
        sprocket(d*x,.60,zf,.325,.44,d); wheel(d*x,.58,zr,.285,.40,d,deep=.14)
        for z in(-.95,-.05,.85): cyl('x',.085,.36,d*x,.805,z,10,col=STL)
        track(d*x,.45,[(zf,.60,.35),(zr,.58,.29)]+[(z,.335,.27) for z in rw],n)
def hullLow():
    prism([(-1.86,.44),(1.52,.42),(2.02,.78),(1.78,1.02),(-1.95,1.02),(-2.02,.72)],-.95,.95,bev=.04)
    for d in(-1,1):
        box(.50,.035,3.55,d*1.225,1.015,-.05,tag=1,bev=.01); hull([(d*a,y,z) for a in(.98,1.475) for y,z in((1.03,1.70),(1.0,1.70),(.98,2.02),(.95,2.02),(.83,2.22),(.80,2.20))],tag=1,bev=.008); hull([(d*a,y,z) for a in(.98,1.475) for y,z in((1.03,-1.80),(1.0,-1.80),(.96,-2.08),(.93,-2.06),(.80,-2.24),(.78,-2.21))],tag=1,bev=.008)
        for z in(-1.2,0,1.2): box(.48,.05,.04,d*1.225,.985,z,tag=2,bev=0)
        box(.09,.16,.10,d*.62,.66,2.02,(.4,0,0),tag=2,bev=.02); tube([(d*.62,.62,2.10),(d*.62,.52,2.17),(d*.62,.46,2.10),(d*.62,.50,2.02)],.022,STL); box(.09,.18,.08,d*.62,.72,-2.04,tag=2,bev=.02)
def hullMore():
    for d in(-1,1):
        for i in range(9): box(.49,.016,.030,d*1.225,1.038,-1.62+i*.40,tag=2,bev=0)               # ribs pressed into the track guards
        seam([(d*1.47,1.035,-1.80),(d*1.47,1.035,1.70)],.012); seam([(d*.985,1.04,-1.80),(d*.985,1.04,1.70)],.012)
        for i in range(6): a=i/6*6.283; bolt(d*(.62)+math.cos(a)*.0,.62+math.sin(a)*.13,2.0-.10+math.cos(a)*.0,'z',.024)
        tube(curve((d*.62,.70,-2.10),(d*.05,.74,-2.12),.16,7),.024,(.06,.055,.05))
        for z in(-1.5,-.9,-.3,.3,.9,1.5): box(.05,.10,.16,d*1.0,.93,z,(0,0,d*.5),tag=2,bev=.008)
    weld([(-.95,1.02,1.78),(.95,1.02,1.78)]); seam([(-.95,.785,2.025),(.95,.785,2.025)],.012); bolts((-.80,.90,1.92),(.80,.90,1.92),12,'z',.020)
    panel(.50,.34,.02,-.62,.86,-2.005,(0,0,0),nb=3,flat='z',bs=.018) if False else None
def deckStuff(yt=1.56):
    for x in(-.46,.46): grille(x,yt+.012,-1.22,.74,.66,8)
    box(.10,.05,.9,0,yt+.02,-1.2,tag=2); cyl('y',.07,.08,.0,yt+.05,-.72,10,tag=2)
    for d in(-1,1):
        tube([(d*.72,1.12,-1.98),(d*.72,1.10,-2.16),(d*.70,1.20,-2.24),(d*.66,1.42,-2.26)],.065,RUST,8); lathe([(-.02,.085),(.22,.085),(.22,.06)],'y',(d*.66,1.38,-2.26),10,col=RUST)
begin(); gear(); out('gearM'); begin(); hullLow()
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((1.42,1.03,1.46),(1.42,1.03,-1.94),(1.10,1.56,.98),(1.10,1.56,-1.72),(1.40,1.10,1.43),(1.40,1.12,-1.95))]+[(s*.95,1.03,1.80) for s in(-1,1)],bev=.035,seg=2)
hullMore()
deckStuff()
TH=math.atan2(.32,.53)
for d in(-1,1):
    # bolted-on side armour, its weld seams, and the lids and stowage above it
    for i,(z,l) in enumerate(((.62,.66),(-.10,.70),(-.86,.74),(-1.55,.56))): v=.52; panel(.034,.40,l,d*(1.42-.32*v+.012),1.03+.53*v,z,(0,0,d*TH),nb=4,flat='x',bs=.017)
    weld([(d*1.105,1.555,1.0),(d*1.105,1.555,-1.72)],.016); weld([(d*1.40,1.055,1.42),(d*1.09,1.555,1.0)],.018); weld([(d*1.40,1.055,-1.93),(d*1.09,1.555,-1.72)],.018); weld([(d*.94,1.05,1.80),(d*1.40,1.05,1.46)],.016)
    for z in(.30,-.46): handle((d*1.13,1.545,z),(d*1.13,1.545,z+.22),(d*.05,.05,0))
    tube([(d*.72,1.24,1.66),(d*.72,1.44,1.62),(d*1.0,1.44,1.56),(d*1.0,1.20,1.62)],.013,STL,5); tube([(d*.86,1.22,1.72),(d*.86,1.46,1.60)],.013,STL,5)
panel(.86,.022,.60,-.50,1.565,-.72,nb=3); panel(.86,.022,.60,.50,1.565,-.72,nb=3); panel(1.90,.020,.26,0,1.565,-1.62,nb=6)
for x in(-.72,-.28,.28,.72): hinge(x,1.585,-.41)
for x in(-.5,.5): handle((x-.10,1.575,-.88),(x+.10,1.575,-.88),(0,.05,0))
for x in(-.50,.52): panel(.50,.030,.40,x,1.575,.62,nb=3); hinge(x-.14,1.60,.83,.10); hinge(x+.14,1.60,.83,.10); handle((x-.09,1.59,.55),(x+.09,1.59,.55),(0,.05,0)); box(.18,.075,.08,x,1.615,.76,tag=2,bev=.012); box(.13,.04,.02,x,1.622,.803,col=(.02,.035,.04),bev=0)
cyl('y',.07,.05,0,1.585,.62,12,tag=2)
axe(1.02,1.60,-1.20,.70); tube([(-1.02,1.60,-1.45),(-1.02,1.60,-.55)],.018,STL,6); cyl('z',.07,.36,-1.02,1.66,-.95,12,col=(.10,.022,.016)); cyl('z',.026,.10,-1.02,1.66,-.73,8,col=GUN)
box(.34,.20,.16,-.72,1.18,-2.05,tag=1,bev=.02); box(.36,.02,.18,-.72,1.28,-2.05,tag=2,bev=0); box(.22,.24,.10,.40,.92,-2.05,col=GUN,bev=.02); cyl('y',.05,.30,.40,.92,-2.12,8,col=STL)
text('214',.20,0,.90,-2.045,(0,math.pi,0))
G=(math.atan2(.53,.72)) # glacis slope
def gl(x,t,o=.02): return (x,1.03+.53*t+o*.80,1.72-.74*t+o*.60)
p=gl(-.50,.60,.0); box(.52,.10,.30,p[0],p[1]+.02,p[2],(G,0,0),tag=1,bev=.03); box(.30,.05,.05,p[0],p[1]+.07,p[2]+.15,(G,0,0),col=(.02,.035,.04),bev=.005); box(.56,.05,.34,-.50,1.585,.80,tag=2,bev=.02)
p=gl(.52,.50,.02); lathe([(-.06,.19),(.02,.185),(.09,.14),(.12,.07),(.12,0)],'z',p,16,tag=2,r=(-.35,0,0)); cyl('z',.028,.42,p[0],p[1]+.04,p[2]+.26,8,col=GUN)
links(0,*gl(0,.12,.05)[1:],7,(G,0,0),.30); box(1.02,.03,.05,0,*gl(0,.12,.09)[1:],(G,0,0),tag=2,bev=0)
for d in(-1,1):
    lamp(d*.86,1.30,1.60,.095); bolts((d*1.30,1.30,1.10),(d*1.30,1.30,-1.75),11,'x',.022,d); 
    tube([(d*1.02,1.60,.86)]+curve((d*1.16,1.575,.6),(d*1.16,1.575,-1.3),.0,6)+[(d*1.05,1.59,-1.62)],.024,(.06,.055,.05))
    box(.30,.05,.62,d*1.0,1.585,-.1,tag=2,bev=.015)
box(.30,.20,.62,1.28,1.145,.55,tag=1,bev=.02); box(.31,.02,.64,1.28,1.235,.55,tag=2,bev=0); crate(-1.28,1.16,.30,.30,.22,.50); jerry(-1.30,1.24,-.28); jerry(-1.30,1.24,-.46); shovel(1.36,1.06,-.75,.95); drum(-1.26,1.22,-1.22,.72,.17); drum(1.26,1.22,-1.50,.60,.17)
roll(0,1.19,-2.10,1.25,.13); box(.52,.20,.02,0,.90,-2.03,tag=3,bev=0); cyl('y',.82,.12,0,1.61,-.02,28,tag=2)
out('tankH')
begin()
tu=lambda s,a,y,z:(s*a,y,z)
hull([tu(s,a,y,z) for s in(-1,1) for a,y,z in((.50,-.24,.92),(.80,-.24,.45),(.86,-.24,-.40),(.62,-.22,-1.05),(.54,-.02,.96),(.92,-.04,.42),(.97,-.02,-.45),(.70,-.02,-1.42),(.36,.31,.66),(.60,.35,.28),(.66,.35,-.45),(.52,.31,-1.18))],bev=.11,seg=4)
lathe([(-.50,.10),(-.46,.24),(-.30,.27),(.30,.27),(.46,.24),(.50,.10)],'x',(0,.02,.96),18,tag=1); lathe([(-.1,.26),(.12,.24),(.24,.19),(.30,.17)],'z',(0,.02,1.05),18,tag=1); lathe([(0,.05),(.02,.045),(.02,0)],'z',(.33,.05,1.23),10,col=BLK); cyl('z',.026,.40,.30,-.02,1.36,8,col=GUN)
cupola(-.05,.34,-.42); lathe([(0,.25),(.03,.24),(.05,.18),(.05,0)],'y',(.42,.335,.05),16,tag=2); lathe([(0,.15),(.05,.14),(.10,.08),(.11,0)],'y',(-.36,.33,.28),14,tag=2)
for a,z in((.5,.5),(.58,-.9)):
    for s in(-1,1): tube([(s*a,.28,z-.06),(s*a,.36,z-.05),(s*a,.36,z+.05),(s*a,.28,z+.06)],.016,STL,5)
for s in(-1,1):
    box(.03,.07,.30,s*.965,.06,.16,(0,0,s*.14),col=BLK,bev=0); tube([(s*.96,.10,-.2),(s*1.02,.11,-.2),(s*1.02,.11,-.75),(s*.93,.10,-.75)],.014,STL,5)
    for i in range(3): cyl('z',.055,.22,s*(.80+.03*i),.22-.07*i,.66+.02*i,8,tag=2,ro=(-.5,s*.45,0))
box(1.02,.26,.40,0,.0,-1.56,tag=1,bev=.03); box(1.04,.02,.42,0,.10,-1.56,tag=2,bev=0); roll(0,.235,-1.54,.95,.115); box(.44,.16,.012,0,-.02,-1.768,tag=3,bev=0); links(.55,.375,-.78,3,None,.30)
weld([(-.86,-.03,.46),(-.50,-.01,.97)],.018); weld([(.86,-.03,.46),(.50,-.01,.97)],.018)
for s in(-1,1):
    weld([(s*.93,-.05,.42),(s*.985,-.03,-.45),(s*.72,-.03,-1.42)],.017); weld([(s*.60,.345,.28),(s*.66,.345,-.45),(s*.52,.31,-1.18)],.015)
    # a spare run of track hung along the turret, on brackets
    for i in range(5): box(.075,.30,.135,s*(.905+.0*i),.165,-.62-i*.150,(0,s*(-.10-.05*i if False else -.10),s*.42),col=TRK,bev=.010); box(.05,.10,.05,s*(.945),.175,-.62-i*.150,(0,0,s*.42),col=WORN,bev=0)
    seam([(s*.925,.335,-.56),(s*.90,.335,-1.32)],.014,STL); 
    text('214',.30,s*.905,.135,-.12,(0,s*math.pi/2,0)) if False else None
    M_=Mx.Translation((s*.862,.165,-.13))@Mx.Rotation(s*.72,4,'Z')@Mx.Rotation(s*math.pi/2,4,'Y')
    e_=M_.to_euler('XYZ'); text('214',.27,s*.862,.165,-.13,tuple(e_))
    handle((s*.70,.30,.05),(s*.72,.30,-.20),(s*.05,.06,0))
panel(.46,.022,.40,.40,.345,-.42,nb=3); hinge(.28,.37,-.21,.09); hinge(.52,.37,-.21,.09); handle((.32,.355,-.55),(.48,.355,-.55),(0,.05,0))
panel(.30,.020,.26,.36,.335,.42,nb=2); box(.15,.08,.09,-.40,.37,.50,tag=2,bev=.012); box(.11,.045,.02,-.40,.375,.547,col=(.02,.035,.04),bev=0)
bolts((-.40,.27,.80),(.40,.27,.80),7,'y',.020); bolts((-.42,.10,1.20),(.42,.10,1.20),2,'z',.03); seam([(-.51,.02,1.06),(-.51,.27,.92),(.51,.27,.92),(.51,.02,1.06)],.013)
for x in(-.35,0,.35): box(.05,.27,.415,x,.005,-1.56,tag=2,bev=.006)
box(.09,.06,.03,-.18,.04,-1.775,col=STL,bev=0); box(.09,.06,.03,.18,.04,-1.775,col=STL,bev=0)
tube([(-.95,-.10,-.95),(-1.02,-.12,-1.1),(-.98,-.10,-1.35),(-.80,-.08,-1.52)],.022,(.06,.055,.05),6)
tube([(.60,.30,-.98),(.60,.44,-.98)],.03,GUN); tube([(.60,.44,-.98),(.61,1.2,-1.0),(.63,2.1,-1.06)],.010,GUN,4)
cyl('z',.030,.62,.24,.74,-.12,8,col=GUN); box(.10,.11,.34,.24,.74,-.42,col=GUN); tube([(.24,.60,-.40),(.24,.72,-.40)],.02,GUN); box(.10,.12,.16,.34,.70,-.36,col=KHA)
out('tankT')
begin(); barrel(0,.02,1.22,3.24,.085,.165,.40); out('tankG')
begin()   # the enemy hangs thin plates along the sides
for d in(-1,1):
    tube([(d*1.53,1.02,-1.75),(d*1.53,1.02,1.60)],.020,GUN,6)
    for i in range(6):
        if(i==4 and d>0):
            continue
        z=-1.50+i*.565; tl=.05*(i==1)-.04*(i==3); box(.024,.60,.535,d*(1.545+.012*(i%2)),.74+.012*(i%3),z,(0,.0,d*(.03+tl)),tag=1,bev=.008); bolts((d*1.565,.97,z-.20),(d*1.565,.97,z+.20),3,'x',.022,d)
        seam([(d*(1.56+.012*(i%2)),.47,z+.272),(d*(1.555+.012*(i%2)),1.0,z+.272)],.010); box(.10,.04,.05,d*1.50,1.03,z,tag=2,bev=0)
out('tankS')
begin()   # yours carries sandbags on the nose, a log and spare wheels
BG=(.115,.095,.060)
def bag(x,y,z,w=.40,ry=0,rx=0): bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=10,v_segments=7,radius=.5); emit(bm,BG,0,'hessian',M=Mx.Translation((x,y,z))@rot((rx,ry,0))@Mx.Diagonal((w,.17,.26,1)),ang=70)
for j,(n,t) in enumerate(((4,.10),(4,.42))):
    for i in range(n): x=(i-(n-1)/2)*.40+(.12 if j else -.04); y,z=1.03+.53*t,1.72-.74*t; bag(x,y+.10,z+.08,.42,rnd.uniform(-.12,.12),.45)
cyl('z',.10,2.5,-1.36,1.18,-.35,10,col=(.075,.055,.036),lay='bark'); 
for z in(-1.2,.5): lathe([(-.02,.115),(.02,.115),(.02,.10),(-.02,.10)],'z',(-1.36,1.18,z),12,col=GUN,ring=True)
lathe([(-.09,.17),(-.09,.27),(.09,.27),(.09,.17)],'x',(1.33,1.32,-.55),18,col=RUB,ring=True); lathe([(-.05,.03),(-.05,.19),(.04,.19),(.05,.10),(.05,0)],'x',(1.33,1.32,-.55),18,tag=1)
out('tankA')
# ---------------------------------------------------------------- tank destroyer
begin(); hullLow()
prism([(-1.95,1.02),(1.74,1.02),(1.16,1.28),(-1.45,1.28),(-1.95,1.14)],-.96,.96,bev=.03)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((1.40,1.04,1.22),(1.42,1.04,-.95),(1.36,1.20,1.15),(1.40,1.20,-.98),(.98,1.80,.72),(1.02,1.80,-.80))]+[(s*1.0,1.10,1.46) for s in(-1,1)],bev=.04,seg=2)
hullMore()
TS=math.atan2(.40,.62)
for d in(-1,1):
    for z,l in((.12,.34),(-.62,.48)): panel(.034,.44,l,d*(1.20+.012),1.50,z if z<0 else .62,(0,0,d*TS),nb=3,flat='x',bs=.017)
    weld([(d*1.38,1.20,1.15),(d*.98,1.80,.72)],.018); weld([(d*1.40,1.20,-.98),(d*1.02,1.80,-.80)],.018); weld([(d*.98,1.80,.72),(d*1.02,1.80,-.80)],.016); weld([(d*1.40,1.20,1.15),(d*1.42,1.20,-.98)],.016)
    tube([(d*.66,1.16,1.84),(d*.66,1.36,1.80),(d*.94,1.36,1.76),(d*.94,1.12,1.80)],.013,STL,5); hinge(d*.46,1.30,-1.10); handle((d*.46-.10,1.30,-1.74),(d*.46+.10,1.30,-1.74),(0,.05,0))
    for z in(.35,-.35): handle((d*1.03,1.79,z),(d*1.03,1.79,z+.2),(d*.04,.06,0))
weld([(-.98,1.80,.72),(.98,1.80,.72)],.016); weld([(-1.02,1.80,-.80),(1.02,1.80,-.80)],.016); panel(1.70,.020,.30,0,1.29,-1.80,nb=6)
panel(.52,.022,.44,.46,1.815,.30,nb=3) if False else None
axe(-1.18,1.30,-1.30,.70); cyl('z',.07,.36,1.10,1.36,-1.75,12,col=(.10,.022,.016)); text('31',.30,0,1.52,-.93,(-.18,math.pi,0))
for x in(-.46,.46): grille(x,1.295,-1.42,.72,.60,7,(.0,0,0))
hull([(.14+s*a,1.42+y,z) for s in(-1,1) for a,y,z in((.42,-.24,1.18),(.42,.28,1.0),(.30,-.22,1.62),(.30,.20,1.60),(.20,-.12,1.86),(.20,.12,1.86))],tag=1,bev=.09,seg=4); bolts((-.30,1.72,1.06),(.58,1.72,1.06),5,'z',.03); 
box(.44,.18,.10,-.64,1.48,1.16,(-.6,0,0),tag=2,bev=.02); box(.30,.05,.12,-.64,1.49,1.17,(-.6,0,0),col=BLK,bev=0)
cupola(-.55,1.79,-.25); box(.66,.05,.58,.50,1.82,-.40,tag=2,bev=.02); box(.60,.36,.03,.52,2.02,.22,(-.2,0,0),tag=1,bev=.01); cyl('z',.03,.75,.52,2.04,.52,8,col=GUN); box(.10,.12,.36,.52,2.02,.06,col=GUN); lathe([(0,.15),(.05,.14),(.10,.08),(.11,0)],'y',(0,1.79,.36),14,tag=2)
for d in(-1,1):
    lamp(d*.80,1.22,1.80,.09)
    for i in range(5): box(.05,.30,.135,d*1.30,1.48,.42-i*.16,(0,0,d*.52),col=TRK,bev=.012)
    tube([(d*.72,1.12,-1.98),(d*.72,1.10,-2.16),(d*.70,1.20,-2.24),(d*.66,1.36,-2.26)],.065,RUST,8); bolts((d*1.44,1.10,1.0),(d*1.44,1.10,-.9),9,'x',.022,d)
    tube(curve((d*1.02,1.08,1.5),(d*1.46,1.06,-1.2),0,6),.022,(.06,.055,.05))
links(-.02,1.17,1.52,6,(.42,0,0),.28); crate(1.22,1.16,-1.35,.30,.24,.5); jerry(-1.24,1.24,-1.25); jerry(-1.24,1.24,-1.43); roll(0,1.20,-2.06,1.2,.13); roll(.0,1.94,-.86,1.3,.12); shovel(-1.38,1.07,.2,.9); tube([(.95,1.78,-.72),(.96,2.6,-.75),(.98,3.6,-.82)],.011,GUN,4); box(.5,.2,.02,0,.90,-2.03,tag=3,bev=0)
out('stugH'); begin(); barrel(.14,1.42,1.80,4.74,.085,.150,.46); out('stugG')
# ---------------------------------------------------------------- heavy tank destroyer
begin()
for d in(1,):
    for i in range(8): ox=.15 if i%2 else -.15; wheel(d*(1.75+ox),.50,-2.22+i*.62,.455,.26,d,16,8)
    sprocket(d*1.75,.80,2.86,.44,.62,d,18); wheel(d*1.75,.74,-2.92,.40,.5,d,20,8)
    track(d*1.75,.66,[(2.86,.80,.47),(-2.92,.74,.41)]+[(-2.22+i*.62,.50,.46) for i in range(8)],64,.045,4,.07)
out('gearJ'); begin()
for d in(-1,1):
    box(.74,.04,6.2,d*1.76,1.40,-.05,tag=1,bev=.01); hull([(d*a,y,z) for a in(1.40,2.13) for y,z in((1.42,3.0),(1.38,3.0),(1.30,3.38),(1.26,3.36),(1.05,3.56),(1.02,3.52))],tag=1,bev=.01)
    for i in range(5):
        if i==3 and d>0: continue
        box(.04,.62,1.12,d*(2.13+.01*(i%2)),1.10+.01*(i%3),-2.35+i*1.2,(0,0,d*(.03+.03*(i==1))),tag=1,bev=.012); bolts((d*2.16,1.34,-2.75+i*1.2),(d*2.16,1.34,-1.95+i*1.2),3,'x',.028,d)
    lamp(d*1.45,1.72,3.16,.11); tube([(d*.55,1.2,-3.2),(d*.55,1.35,-3.45),(d*.55,1.8,-3.5),(d*.55,2.45,-3.48)],.10,RUST,10); box(.66,.5,.36,d*1.15,1.42,-3.42,tag=1,bev=.04); tube(curve((d*1.5,1.50,2.8),(d*1.7,1.47,-2.6),0,7),.03,(.06,.055,.05))
    box(.12,.24,.12,d*.9,.86,3.58,(.5,0,0),tag=2,bev=.02); tube([(d*.9,.82,3.66),(d*.9,.68,3.76),(d*.9,.60,3.66),(d*.9,.66,3.56)],.032,STL)
    for i in range(4): box(.06,.34,.22,d*1.80,1.98,-.7-i*.25,(0,0,d*.52),col=TRK,bev=.015)
prism([(-3.05,.55),(2.9,.52),(3.62,1.02),(2.95,1.42),(-3.2,1.42),(-3.3,1.0)],-1.40,1.40,bev=.05)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((2.06,1.42,2.35),(2.08,1.42,-3.05),(2.0,1.55,2.25),(2.02,1.62,-3.15),(1.30,2.66,1.10),(1.36,2.66,-1.15),(1.60,1.86,-3.05),(1.62,1.95,-1.80))]+[(s*1.38,1.42,3.0) for s in(-1,1)],bev=.05,seg=2)
lathe([(-.30,.60),(0,.62),(.25,.54),(.50,.40),(.62,.28)],'z',(0,2.0,2.10),20,tag=1); bolts((-.46,2.46,1.75),(.46,2.46,1.75),5,'z',.035)
p=(.92,1.95,2.18); lathe([(-.10,.23),(.02,.22),(.12,.16),(.16,.08),(.16,0)],'z',p,16,tag=2,r=(-.3,0,0)); cyl('z',.034,.5,.92,1.98,2.50,8,col=GUN); box(.5,.16,.16,-.92,2.12,1.92,(-.75,0,0),tag=2,bev=.03); box(.32,.05,.18,-.92,2.14,1.94,(-.75,0,0),col=BLK,bev=0)
cupola(-.75,2.65,.50,.36,.24,7); lathe([(0,.32),(.04,.31),(.07,.22),(.07,0)],'y',(.72,2.65,.30),18,tag=2); lathe([(0,.18),(.06,.17),(.12,.10),(.13,0)],'y',(0,2.65,-.5),14,tag=2)
for x in(-.75,.75): lathe([(0,.50),(.05,.49),(.07,.42),(.02,.40),(.02,0)],'y',(x,1.93,-2.35),20,tag=2,r=(-.08,0,0)); grille(x,1.95,-2.35,.56,.56,6,(.08,0,0))
links(0,1.60,2.82,8,(.62,0,0),.36); roll(0,2.80,-.95,1.8,.16); crate(.95,2.79,-.62,.5,.26,.36,.2); tube([(1.2,2.6,-1.0),(1.21,3.6,-1.05),(1.24,4.9,-1.15)],.013,GUN,4); shovel(-1.98,1.62,.6,1.3); box(.7,.28,.02,0,1.62,-3.24,tag=3,bev=0)
out('jagH'); begin(); barrel(0,2.0,2.45,8.45,.135,.24,.66,20); out('jagG')
# ---------------------------------------------------------------- the Mammoth: land battleship
begin()
for d in(1,):
    for i in range(9): ox=.22 if i%2 else -.22; wheel(d*(2.60+ox),.56,-2.92+i*.74,.50,.40,d,16,8,deep=.12)
    sprocket(d*2.60,.84,3.62,.50,.94,d,18); wheel(d*2.60,.80,-3.62,.46,.8,d,20,8)
    track(d*2.60,1.02,[(3.62,.84,.53),(-3.62,.80,.47)]+[(-2.92+i*.74,.56,.50) for i in range(9)],66,.05,5,.085)
out('gearX'); begin()
for d in(-1,1):
    box(1.12,.07,7.9,d*2.62,1.60,0,tag=2,bev=.015); hull([(d*a,y,z) for a in(2.05,3.2) for y,z in((1.64,3.9),(1.57,3.9),(1.48,4.28),(1.42,4.25),(1.16,4.46),(1.12,4.41))],tag=1,bev=.012)
    for i in range(6):
        if(i==4 and d>0)or(i==1 and d<0): continue
        box(.09,.86,1.18,d*3.24,1.16+.015*(i%3),-3.12+i*1.25,(0,0,d*(.02+.05*(i==2))),tag=1,bev=.025); bolts((d*3.29,1.48,-3.55+i*1.25),(d*3.29,1.48,-2.69+i*1.25),4,'x',.04,d); bolts((d*3.29,.86,-3.55+i*1.25),(d*3.29,.86,-2.69+i*1.25),4,'x',.035,d)
    # bow turrets
    cyl('y',.62,.14,d*1.52,2.52,2.02,20,tag=2); lathe([(0,.58),(.18,.57),(.34,.48),(.46,.30),(.50,0)],'y',(d*1.52,2.56,2.02),20,tag=1)
    box(.34,.24,.22,d*1.52,2.80,2.50,tag=2,bev=.05); 
    for s in(-.07,.07): cyl('z',.04,1.15,d*1.52+s,2.80,3.10,8,col=GUN); cyl('z',.055,.16,d*1.52+s,2.80,3.64,8,col=GUN)
    lathe([(0,.16),(.04,.15),(.06,0)],'y',(d*1.52,3.04,1.9),12,tag=2)
    lamp(d*1.95,1.98,3.35,.16); box(.20,.36,.2,d*1.15,.95,4.02,(.5,0,0),tag=2,bev=.04); tube([(d*1.15,.90,4.12),(d*1.15,.68,4.28),(d*1.15,.55,4.12),(d*1.15,.66,3.98)],.05,STL,8)
    # exhaust stacks, fuel drums, cables
    tube([(d*1.72,2.30,-3.35),(d*1.72,2.75,-3.5),(d*1.72,3.70,-3.5)],.15,RUST,12); lathe([(0,.19),(.5,.19),(.5,.15),(.35,.14)],'y',(d*1.72,3.25,-3.5),14,col=RUST)
    for q in(0,1): drum(d*2.62,1.90,-2.45-q*1.05,.9,.27)
    crate(d*2.62,1.80,.55,.62,.34,.46,.1); jerry(d*2.90,1.86,-.25); jerry(d*2.90,1.86,-.47); jerry(d*2.90,1.86,-.69); tube(curve((d*2.25,1.70,3.4),(d*2.25,1.68,-1.6),0,8),.045,(.06,.055,.05),8)
    bolts((d*2.50,2.08,1.9),(d*2.50,2.08,-3.1),12,'x',.042,d); box(.10,.16,1.1,d*2.58,2.02,-.2,(0,0,d*.45),col=BLK,bev=0)
prism([(-3.75,.60),(3.35,.55),(4.22,1.10),(3.45,1.66),(-3.95,1.66),(-4.10,1.15)],-2.05,2.05,bev=.06)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((2.74,1.64,2.55),(2.78,1.64,-3.45),(2.70,1.80,2.45),(2.74,1.84,-3.50),(2.14,2.50,1.95),(2.20,2.50,-3.15))]+[(s*1.95,1.64,3.62) for s in(-1,1)]+[(s*1.3,2.50,2.45) for s in(-1,1)],bev=.07,seg=3)
links(0,1.98,3.28,11,(.68,0,0),.46); box(2.3,.05,.08,0,1.80,3.52,(.68,0,0),tag=2,bev=0); box(.66,.2,.2,0,2.36,2.72,(-.5,0,0),tag=2,bev=.04); box(.44,.06,.22,0,2.38,2.74,(-.5,0,0),col=BLK,bev=0)
for x in(-.92,.92): grille(x,2.52,-2.55,1.3,1.05,11); 
for x in(-.5,.5): lathe([(0,.42),(.06,.41),(.08,.34),(.03,.33),(.03,0)],'y',(x*2.9,2.50,-1.55),18,tag=2)
roll(0,2.72,-3.28,2.6,.20); cyl('y',1.62,.16,0,2.56,-.05,32,tag=2); box(1.3,.55,.10,0,1.2,-4.08,(.1,0,0),tag=2,bev=.03); box(1.0,.42,.02,0,1.98,-3.82,(.25,0,0),tag=3,bev=0)
out('mamH')
begin()
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((1.10,-.52,1.70),(1.62,-.52,.85),(1.70,-.52,-1.20),(1.25,-.48,-2.25),(1.18,-.10,1.78),(1.80,-.12,.82),(1.88,-.10,-1.25),(1.38,-.06,-2.55),(.85,.62,1.25),(1.22,.70,.55),(1.30,.70,-1.20),(1.0,.60,-2.15))],bev=.12,seg=3)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((1.05,-.42,1.72),(1.12,0,1.95),(1.05,.46,1.60),(.95,-.34,2.12),(.98,.02,2.25),(.92,.36,2.05))],tag=1,bev=.10,seg=3)
for x in(-.60,.60): barrel(x,.05,2.05,6.10,.175,.30,.70,20); bolts((x-.3,.44,1.95),(x+.3,.44,1.95),3,'z',.04)
for s in(-1,1):
    hull([(s*(1.98+q),y,z) for q in(0,.07) for y,z in((-.38,.75),(-.38,-1.25),(.42,-1.15),(.42,.55))],tag=1,bev=.02,M=None)
    for y,z in((-.2,.5),(-.2,-1.0),(.28,.35),(.28,-.95)): cyl('x',.05,.28,s*1.90,y,z,8,tag=2); bolt(s*2.05,y,z,'x',.04,s)
    for i in range(4): cyl('z',.085,.34,s*(1.32+.08*i),.50-.11*i,1.12-.03*i,10,tag=2,ro=(-.5,s*.5,0))
    tube([(s*.55,.68,.7),(s*.55,.80,.72),(s*.55,.80,.9),(s*.55,.68,.92)],.025,STL,6)
# rangefinder bridge, commander's tower, flak gun, basket
cyl('x',.15,4.3,0,1.02,-.62,14,tag=1); 
for s in(-1,1): cyl('x',.21,.34,s*2.05,1.02,-.62,14,tag=2); lathe([(0,.13),(.03,.12),(.03,0)],'z',(s*2.05,1.02,-.42),12,col=(.02,.05,.06)); box(.16,.36,.3,s*.75,.82,-.62,tag=2,bev=.03)
cyl('y',.62,.5,.0,.92,-1.28,20,tag=1,ch=.06); cupola(0,1.16,-1.28,.42,.28,8); lathe([(0,.34),(.05,.33),(.08,.24),(.08,0)],'y',(-.78,.69,.18),18,tag=2); lathe([(0,.20),(.07,.19),(.14,.10),(.15,0)],'y',(.15,.69,.62),14,tag=2)
tube([(.82,.68,.1),(.82,1.16,.1)],.06,GUN,8); box(.20,.20,.55,.82,1.22,.12,col=GUN,bev=.02); 
for q in(-.06,.06): cyl('z',.032,1.2,.82+q,1.26,.90,8,col=GUN)
box(.62,.50,.04,.82,1.24,.42,(-.15,0,0),tag=1,bev=.012); cyl('x',.14,.10,1.0,1.24,.1,14,col=KHA)
for y in(-.25,.05,.35): tube([(-1.15,y,-2.45),(-1.15,y,-3.05),(1.15,y,-3.05),(1.15,y,-2.45)],.026,GUN,6)
for x in(-1.15,-.4,.4,1.15): tube([(x,-.28,-3.05),(x,.36,-3.05)],.026,GUN,6)
box(2.3,.03,.6,0,-.28,-2.75,col=GUN,bev=0); roll(-.4,-.08,-2.80,1.3,.18); crate(.72,-.1,-2.78,.62,.34,.4); jerry(.25,-.05,-2.66); roll(.2,.22,-2.78,1.5,.14,col=(.09,.10,.06))
for x,h in((-1.2,2.6),(1.15,1.9)): tube([(x,.62,-1.9),(x,.85,-1.9)],.05,GUN,8); tube([(x,.85,-1.9),(x+.01,.85+h*.5,-1.94),(x+.05,.85+h,-2.05)],.014,GUN,4)
box(.8,.34,.02,0,.28,-2.44,(.35,0,0),tag=3,bev=0); links(1.02,.755,-.2,4,None,.4)
out('mamT')
# ---------------------------------------------------------------- armoured car
def tyre(x,y,z,r,w,d,hubtag=1):
    h=w/2; lathe([(-h,r*.55),(-h*1.05,r*.8),(-h*.8,r*.97),(-h*.35,r),(h*.35,r),(h*.8,r*.97),(h*1.05,r*.8),(h,r*.56),(h*.7,r*.54),(-h*.8,r*.54)],'x',(x,y,z),24,col=RUB,flip=d,ring=True)
    lathe([(-h*.9,r*.3),(-h*.9,r*.58),(h*.9,r*.58),(h*.8,r*.52),(h*.35,r*.44),(h*.3,r*.25),(h*.7,r*.2),(h*.85,r*.14),(h*.85,0)],'x',(x,y,z),18,tag=hubtag,flip=d)
    for i in range(22):
        a=i/22*6.283
        for s in(-1,1): box(w*.42,.035,.055,x+s*w*.22,y+math.sin(a+s*.07)*r*1.0,z+math.cos(a+s*.07)*r*1.0,(-(a+s*.07),s*.35,0),col=(.02,.0195,.019),bev=0)
    for i in range(6): a=i/6*6.283; lathe([(0,.026),(.02,.02)],'x',(x+d*h*.34,y+math.sin(a)*r*.35,z+math.cos(a)*r*.35),6,tag=2,flip=d)
begin(); tyre(0,0,0,.54,.32,1); out('tyre'); begin()
for d in(-1,1):
    for z in(1.28,-1.22): cyl('x',.07,1.0,d*.45,.56,z,8,col=GUN)
    for z in(1.28,-1.22): hull([(d*a,y,z+q) for a in(.72,1.20) for q,y in((-.74,.86),(-.72,.90),(-.45,1.16),(-.43,1.20),(.45,1.16),(.43,1.20),(.74,.90),(.72,.94))]+[(d*a,1.22,z) for a in(.72,1.2)],tag=1,bev=.015) if False else None
    for z in(1.28,-1.22):
        for i in range(6): a=(i+.5)/6*2.7+.22; box(.50,.03,.36,d*.96,.56+math.sin(a)*.68,z+math.cos(a)*.68,(-(a-math.pi/2),0,0),tag=1,bev=.008)
    box(.34,.36,.86,d*1.0,.90,.03,tag=1,bev=.03); box(.35,.02,.88,d*1.0,1.02,.03,tag=2,bev=0); lamp(d*.72,1.30,1.86,.11); tube([(d*1.08,1.1,1.75),(d*1.10,2.0,1.82)],.012,GUN,4); cyl('y',.035,.05,d*1.10,2.02,1.82,6,col=(.4,.38,.32))
    box(.03,.10,.26,d*.80,1.57,.72,(0,0,d*.35),tag=2,bev=.01); box(.03,.035,.20,d*.815,1.575,.72,(0,0,d*.35),col=BLK,bev=0); bolts((d*.88,1.25,1.2),(d*.88,1.25,-1.5),9,'x',.02,d)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((.50,.62,1.95),(.50,.62,-1.95),(.88,1.20,1.10),(.90,1.22,-1.35),(.46,1.02,2.28),(.50,1.12,-2.22),(.56,1.86,.78),(.60,1.86,-1.10),(.42,1.28,1.90),(.46,1.52,-2.0))],bev=.035,seg=2)
box(.5,.16,.06,-.28,1.60,1.36,(-.95,0,0),tag=2,bev=.015); box(.5,.16,.06,.28,1.60,1.36,(-.95,0,0),tag=2,bev=.015)
for x in(-.28,.28): box(.22,.04,.08,x,1.615,1.37,(-.95,0,0),col=BLK,bev=0)
grille(0,1.70,-1.55,.72,.66,7,(-.36,0,0)); roll(0,1.44,-2.20,.9,.12); tyre(0,1.30,2.12,.30,.16,1) if False else None
jerry(1.02,1.28,-.2); jerry(1.02,1.28,0); crate(-1.02,1.21,.05,.3,.24,.5); shovel(-.86,1.50,-.4,.95); box(1.5,.10,.08,0,.74,2.28,col=GUN,bev=.02); tube([(-.66,1.7,-1.0),(-.67,2.8,-1.05),(-.70,4.0,-1.14)],.011,GUN,4); box(.44,.16,.02,-.3,.98,2.30,(.4,0,0),tag=3,bev=0)
out('acarH'); begin()
hull([(math.sin((i+.5)/8*6.283)*r,y,math.cos((i+.5)/8*6.283)*r*(1.05)) for i in range(8) for r,y in((.84,-.20),(.60,.22))],bev=.025,seg=2)
box(.42,.26,.16,0,.12,.70,(-.3,0,0),tag=2,bev=.04); box(.40,.34,.05,-.02,.36,.42,(-.2,0,0),tag=1,bev=.015); cyl('y',.50,.03,0,.225,0,16,col=BLK)
for s in(-1,1):
    tube([(s*.60,.24,-.52),(s*.82,.62,-.52),(s*.82,.62,.50),(s*.60,.24,.50)],.018,STL,5)
    for i in range(6): z=-.42+i*.17; tube([(s*.60,.24,z),(s*.82,.62,z)],.007,STL,3)
    for q in(.33,.66): tube([(s*(.60+.22*q),.24+.38*q,-.5),(s*(.60+.22*q),.24+.38*q,.48)],.007,STL,3)
bolts((-.5,-.12,.74),(.5,-.12,.74),5,'z',.02); out('acarT')
begin(); lathe([(0,.085),(.5,.085),(.52,.06),(.95,.055),(.97,.046),(1.55,.042),(1.57,.075),(1.78,.075),(1.78,.03)],'z',(0,.26,.35),12,col=GUN)
for i in range(6): cyl('z',.095,.03,0,.26,.42+i*.07,12,col=GUN)
cyl('z',.03,.8,.2,.22,.8,8,col=GUN); box(.36,.18,.42,.06,.20,.28,tag=2,bev=.03); out('acarG')
# ---------------------------------------------------------------- half-track
begin()
for d in(1,):
    tyre(d*1.04,.50,1.75,.49,.30,d)
    rw=[-2.05+i*.42 for i in range(6)]
    for i,z in enumerate(rw): wheel(d*(1.04+(.09 if i%2 else -.09)),.40,z,.335,.20,d,18,6)
    sprocket(d*1.04,.56,.42,.30,.36,d,12); wheel(d*1.04,.48,-2.42,.27,.3,d); track(d*1.04,.40,[(.42,.56,.32),(-2.42,.48,.28)]+[(z,.40,.34) for z in rw],46,.03,3)
out('gearH'); begin()
for d in(-1,1):
    for i in range(6): a=(i+.5)/6*2.5+.25; box(.50,.03,.36,d*1.04,.50+math.sin(a)*.64,1.75+math.cos(a)*.64,(-(a-math.pi/2),0,0),tag=1,bev=.008)
    box(.52,.04,3.2,d*1.06,.99,-.95,tag=1,bev=.01)
    hull([(d*a,y,z) for a,y in((1.00,1.0),(.94,1.0),(1.30,1.45),(1.25,1.45),(1.06,2.04),(1.00,2.04)) for z in((.62,) if 0 else(.70,-2.42))],tag=1,bev=.015) if False else None
    hull([(d*a,y,z) for z in(.66,-2.40) for a,y in((.98,1.0),(1.04,1.0),(1.24,1.46),(1.30,1.46))],tag=1,bev=.012); hull([(d*a,y,z) for z,zt in((.62,.42),(-2.40,-2.30)) for a,y in((1.24,1.44),(1.30,1.44))]+[(d*a,2.04,z) for z in(.36,-2.28) for a in(1.04,1.10)],tag=1,bev=.012)
    bolts((d*1.30,1.50,.5),(d*1.30,1.50,-2.3),11,'x',.02,d); box(.03,.08,.26,d*1.20,1.78,.18,(0,0,d*.32),col=BLK,bev=0); box(.40,.05,2.5,d*.62,1.42,-1.1,col=WOOD,lay='planks'); box(.05,.36,2.5,d*.90,1.60,-1.1,col=WOOD,lay='planks')
    lamp(d*.74,1.36,2.36,.10); jerry(d*1.36,1.26,-2.0); jerry(d*1.36,1.26,-1.8); box(.28,.22,.6,d*1.30,1.14,-.2,tag=1,bev=.02); tube([(d*1.20,1.0,2.25),(d*1.22,1.75,2.3)],.011,GUN,4); cyl('y',.032,.05,d*1.22,1.77,2.3,6,col=(.4,.38,.32))
box(1.6,.5,4.5,0,.82,-.15,tag=2,bev=.04); box(1.9,.05,3.1,0,1.06,-.88,col=WOOD,lay='planks')
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((.62,.85,2.48),(.70,1.18,2.44),(.56,1.46,2.30),(.86,.95,.75),(.92,1.40,.70),(.80,1.62,.72))],bev=.04,seg=2)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((.92,1.40,.74),(1.04,1.42,.30),(.80,1.64,.72),(.82,2.02,.36),(.86,2.02,.30),(1.0,1.44,.24))],bev=.02)
for x in(-.42,.42): box(.50,.16,.05,x,1.86,.56,(-.72,0,0),tag=2,bev=.015); box(.34,.04,.07,x,1.865,.57,(-.72,0,0),col=BLK,bev=0)
grille(0,1.555,1.45,.8,.8,6,(.10,0,0))
for i in range(7): box(.07,.36,.05,-.42+i*.14,1.12,2.49,(-.12,0,0),tag=2,bev=.01)
hull([(s*a,y,z) for s in(-1,1) for a,y,z in((.98,1.06,-2.40),(1.28,1.46,-2.44),(1.06,2.04,-2.28),(.98,1.06,-2.46),(1.28,1.46,-2.50),(1.06,2.04,-2.34))],bev=.012); box(.035,.8,.03,0,1.5,-2.50,(.08,0,0),tag=2,bev=0); roll(0,2.06,-2.44,1.5,.16); box(1.8,.10,.10,0,.74,2.56,col=GUN,bev=.02); crate(.62,1.22,-2.05,.5,.28,.4); shovel(1.34,1.06,.7,.9); tube([(-.84,2.0,.4),(-.85,2.9,.36),(-.88,3.9,.28)],.011,GUN,4); box(.5,.28,.012,0,1.72,-2.47,(.12,0,0),tag=3,bev=0)
out('htH'); begin()
lathe([(0,.10),(.12,.10),(.14,.05),(1.0,.045),(1.02,.06),(1.12,.06)],'z',(0,.22,.05),10,col=GUN); box(.12,.16,.5,0,.20,-.05,col=GUN,bev=.015); box(.82,.50,.05,0,.22,.22,(-.15,0,0),tag=1,bev=.015); tube([(0,-.35,0),(0,.14,0)],.04,GUN,8); box(.14,.16,.2,.15,.16,.0,col=KHA,bev=.01); out('htT')
# ---------------------------------------------------------------- field gun on a split trail
begin()
for d in(-1,1):
    tyre(d*1.12,.62,.35,.60,.26,d); cyl('x',.07,.5,d*.85,.62,.35,10,col=GUN)
    a=.42; hull([(d*(.30+q),y,z) for q,y,z in((-.07,.50,.25),(.07,.50,.25),(-.07,.74,.25),(.07,.74,.25))]+[(d*(.30+math.sin(a)*3.0+q),y,.25-math.cos(a)*3.0) for q,y in((-.06,.16),(.06,.16),(-.06,.34),(.06,.34))],tag=1,bev=.025)
    ex,ez=d*(.30+math.sin(a)*3.05),.25-math.cos(a)*3.05; box(.34,.40,.05,ex,.12,ez-.05,(.3,d*-a,0),tag=2,bev=.015); box(.05,.10,.45,ex-d*.06,.34,ez+.2,(0,d*-a,0),col=GUN,bev=.015)
    for t in(.25,.5,.75): box(.17,.28-.1*t,.05,d*(.30+math.sin(a)*3*t),.60-.36*t,.25-math.cos(a)*3*t,(0,d*-a,0),tag=2,bev=.01)
    cyl('z',.03,1.1,d*(.30+math.sin(a)*1.5)+d*.10,.50,.25-math.cos(a)*1.5,6,col=WOOD,lay='planks',ro=(0,d*-a+(math.pi if d<0 else 0)*0,0))
    # shield: centre leaves, angled wings, top flaps
    hull([(d*x,y,z) for x,y,z in((.20,.86,.80),(.80,.86,.80),(.20,2.10,.56),(.80,2.10,.56),(.20,.86,.765),(.80,.86,.765),(.20,2.10,.525),(.80,2.10,.525))],tag=1,bev=.008)
    hull([(d*x,y,z) for x,y,z in((.80,.96,.78),(1.42,1.02,.42),(.80,2.10,.56),(1.36,1.98,.26),(.80,.96,.745),(1.41,1.02,.385),(.80,2.10,.525),(1.35,1.98,.225))],tag=1,bev=.008)
    hull([(d*x,y,z) for x,y,z in((.22,2.12,.55),(.78,2.12,.55),(.28,2.46,.38),(.72,2.46,.38),(.22,2.12,.52),(.78,2.12,.52),(.28,2.46,.35),(.72,2.46,.35))],tag=1,bev=.008)
    bolts((d*.26,1.0,.78),(d*.26,2.0,.585),6,'z',.022); bolts((d*.76,1.0,.78),(d*.76,2.0,.585),6,'z',.022); bolts((d*1.32,1.10,.48),(d*1.28,1.90,.32),5,'z',.022); cyl('x',.028,.14,d*.5,2.11,.555,8,col=GUN); box(.10,.9,.06,d*.60,1.45,.60,(-.19,0,0),tag=2,bev=.01)
    tube([(d*.55,.75,.45),(d*.62,1.3,.60)],.025,GUN)
hull([(x,y,z) for x in(-.34,.34) for y,z in((.46,.55),(.46,.05),(.84,.45),(.84,.0))],tag=1,bev=.04); cyl('y',.26,.18,0,.90,.22,16,tag=2)
for d in(-1,1): hull([(d*x,y,z) for x in(.24,.31) for y,z in((.92,.42),(.92,-.05),(1.50,.22),(1.50,.0))],tag=1,bev=.015); cyl('x',.07,.12,d*.30,1.36,.10,12,tag=2)
box(.42,.12,.02,-.48,1.62,.63,(-.19,0,0),col=BLK,bev=0)
lathe([(-.02,.19),(.02,.19),(.02,.15),(-.02,.15)],'x',(-.52,1.18,-.02),18,col=GUN,ring=True); box(.02,.34,.03,-.52,1.18,-.02,col=GUN,bev=0); box(.02,.03,.34,-.52,1.18,-.02,col=GUN,bev=0); cyl('x',.025,.22,-.42,1.18,-.02,8,col=GUN); cyl('x',.02,.09,-.58,1.32,-.02,6,col=WOOD)
box(.10,.22,.12,-.42,1.60,.14,col=GUN,bev=.02); cyl('z',.03,.22,-.42,1.70,.22,8,col=GUN)
crate(-1.95,.18,-1.5,.75,.34,.5,.1); crate(-2.1,.15,-.7,.6,.28,.44,.4)
for q in(-.14,0,.14): cyl('x',.065,.52,-1.95,.40,-1.5+q,10,col=(.20,.14,.04)); lathe([(0,.062),(.10,.05),(.20,0)],'x',(-1.69,.40,-1.5+q),10,col=(.06,.055,.05))
for q in range(4): cyl('x',.065,.55,1.55+.1*(q%2),.065,-1.2-.17*q,10,col=(.20,.14,.04),ro=(0,.2*q,0))
out('fgB'); begin(); RX=(-.171,0,0); A=lambda t,n=0:(0,1.3+.17*t+.985*n,.1+.985*t-.17*n)
lathe([(-.55,.15),(-.10,.17),(.05,.17),(.06,.155),(1.95,.14),(1.96,.165),(2.05,.165),(2.06,.125),(4.95,.098),(4.97,.15),(5.0,.185),(5.08,.19),(5.10,.12),(5.24,.12),(5.26,.185),(5.36,.185),(5.38,.12),(5.50,.12),(5.52,.18),(5.60,.18)],'z',A(0),18,tag=2,r=RX); lathe([(0,.085),(.004,.085),(.004,0)],'z',A(5.60),14,col=BLK,r=RX)
hull([(x,)+A(t,n)[1:] for x in(-.23,.23) for t,n in((-.95,-.22),(-.95,.16),(-.80,.24),(-.35,.24),(-.35,-.22))],tag=2,bev=.04,seg=2); box(.30,.34,.10,*A(-.98),RX,col=STL,bev=.02); box(.10,.05,.20,.29,*A(-.7,.12)[1:],RX,col=GUN,bev=.01)
box(.34,.12,2.5,*A(.75,-.26),RX,tag=1,bev=.03); cyl('z',.085,2.1,*A(1.0,.27),12,tag=1,ro=RX); cyl('z',.05,.5,*A(2.15,.27),10,col=STL,ro=RX); cyl('z',.07,1.7,*A(.9,-.36),12,tag=2,ro=RX); box(.40,.50,.12,*A(1.95,.02),RX,tag=2,bev=.03)
out('fgG')
# ---------------------------------------------------------------- twin light flak
begin()
cyl('y',1.28,.14,0,.07,0,28,tag=2); lathe([(0,.62),(.06,.60),(.12,.46),(.62,.34),(.70,.42),(.78,.42)],'y',(0,.12,0),24,tag=1)
for i in range(4):
    a=i*math.pi/2+.785; box(.26,.18,1.3,math.sin(a)*1.5,.14,math.cos(a)*1.5,(0,a,0),tag=1,bev=.03); cyl('y',.20,.06,math.sin(a)*2.05,.04,math.cos(a)*2.05,14,tag=2); cyl('y',.045,.46,math.sin(a)*2.05,.26,math.cos(a)*2.05,8,col=STL); cyl('x',.018,.28,math.sin(a)*2.05,.48,math.cos(a)*2.05,6,col=STL)
for i in range(12): a=i/12*6.283; bolt(math.sin(a)*1.16,.14,math.cos(a)*1.16,'y',.035)
crate(1.35,.30,-1.25,.6,.32,.42,.5); crate(1.95,.18,-.75,.6,.3,.42,1.0); out('flB'); begin()
E=-.97; RX=(E,0,0)
cyl('y',.52,.10,0,-.36,0,24,tag=2)
for d in(-1,1):
    hull([(d*x,y,z) for x in(.46,.53) for y,z in((-.32,.36),(-.32,-.40),(.50,.16),(.50,-.16),(.10,.34),(.10,-.36))],tag=1,bev=.02); cyl('x',.11,.12,d*.52,.32,0,14,tag=2)
    # shield halves
    hull([(d*x,y,z) for x,y,z in((.10,-.40,.62),(1.05,-.34,.30),(.10,.72,.52),(.96,.64,.22),(.10,-.40,.59),(1.05,-.34,.27),(.10,.72,.49),(.96,.64,.19))],tag=1,bev=.01); bolts((d*.92,-.24,.36),(d*.88,.56,.26),5,'z',.022); bolts((d*.16,-.3,.63),(d*.16,.62,.53),5,'z',.022)
    # seats, pedals, wheels
    tube([(d*.50,-.30,-.2),(d*.72,-.34,-.5),(d*.74,-.30,-.78)],.035,GUN); lathe([(0,.17),(.03,.18),(.04,.12),(.02,0)],'y',(d*.74,-.28,-.80),14,col=(.05,.03,.02),lay='leather'); box(.30,.26,.03,d*.74,-.02,-.98,(.15,0,0),col=(.05,.03,.02),lay='leather',bev=.01)
    lathe([(-.015,.15),(.015,.15),(.015,.12),(-.015,.12)],'x',(d*.60,.16,-.42),16,col=GUN,ring=True); box(.02,.27,.03,d*.60,.16,-.42,col=GUN,bev=0); cyl('x',.016,.10,d*.66,.28,-.42,6,col=WOOD)
    q=lambda t,n=0:(d*.28,.32+t*.825+n*.565,t*.565-n*.825)
    c_,s_=math.cos(-E),math.sin(-E); q=lambda t,n=0:(d*.28,.32+t*s_+n*c_,t*c_-n*s_)
    box(.20,.24,.86,*q(-.10),RX,col=GUN,bev=.03); box(.24,.16,.30,*q(-.45,.02),RX,tag=2,bev=.02); lathe([(0,.085),(.02,.095),(.30,.09),(.32,.06),(.62,.06),(.63,.048),(1.52,.040),(1.54,.05),(1.66,.085),(1.80,.10)],'z',q(.32),14,col=GUN,r=RX); lathe([(0,.08),(.004,.08),(.004,0)],'z',q(2.12),12,col=BLK,r=RX)
    for i in range(7): cyl('z',.105,.022,*q(.38+i*.04),12,col=STL,ro=RX)
    for i in range(4): cyl('x',.028,.24,*q(-.22+i*.075,.22),8,col=(.20,.14,.04))
    box(.22,.20,.34,*q(-.12,.16),RX,col=GUN,bev=.015)
box(.60,.10,.40,0,.32-.0,.0,RX,tag=2,bev=.02)
tube([(.50,.50,-.1),(.50,1.0,-.35)],.02,GUN); 
for r in(.16,.09): lathe([(-.005,r),(.005,r),(.005,r-.012),(-.005,r-.012)],'z',(.50,1.14,-.40),16,col=GUN,r=(-.5,0,0),ring=True)
box(.012,.32,.008,.50,1.14,-.40,(-.5,0,0),col=GUN,bev=0); box(.32,.012,.008,.50,1.14,-.40,(-.5,0,0),col=GUN,bev=0)
out('flT')
json.dump(OUT,open(B+'units/vehicles.json','w')); print('MB',len(json.dumps(OUT))/1e6)
