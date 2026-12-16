import sys; sys.path.insert(0,'/home/claude/work/bl'); sys.path.insert(0,'/home/claude/work')
from common import *; from meshio import *; from clips import *
import cv2,json
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
D='/home/claude/dl/Dallolz__moorfall-assets/'; OUT='/home/claude/work/build/units/'; KIT='/home/claude/work/build/kit/'
kj=json.load(open(KIT+'props.json')); LY=kj['_layers'][:22]; LAY={n:i for i,n in enumerate(LY)}
def newlayer(n,A,Nn=None,R=210):
    i=len(LY); LY.append(n); LAY[n]=i; A=cv2.resize(A,(512,512),interpolation=cv2.INTER_AREA); cv2.imwrite(KIT+f'{i:02d}_a.png',A); m=np.zeros((512,512,3),np.uint8)+np.array([R,128,128],np.uint8)
    if Nn is not None: m=np.dstack([np.full((512,512),R,np.uint8),Nn])
    cv2.imwrite(KIT+f'{i:02d}_n.png',m)
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r','weapon']
BI={b:i for i,b in enumerate(BONES)}; par=lambda n:'hand_'+n[-1] if any(n.startswith(f) for f in('index','middle','ring','pinky','thumb')) else ('ball_'+n[-1] if n.startswith('ball') else ('head' if n.startswith('head') else n))
peas=G(D+'outfits/Male_Peasant.glb'); sup=G(D+'characters/Superhero_Male.glb'); REST=peas.globals(); RN={n.get('name','').lower():i for i,n in enumerate(peas.j['nodes'])}
def image(g,k):
    im=g.j['images'][k]; v=g.j['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); return cv2.imdecode(np.frombuffer(g.bufs[v['buffer']][o:o+v['byteLength']],np.uint8),cv2.IMREAD_COLOR)
def prims(g,name):
    for n in g.j['nodes']:
        if n.get('name')==name and 'mesh' in n:
            sk=g.j['skins'][n['skin']]; jn=[g.j['nodes'][i]['name'].lower() for i in sk['joints']]
            for p in g.j['meshes'][n['mesh']]['primitives']:
                a=p['attributes']; yield dict(P=g.acc(a['POSITION']).astype(float),N=g.acc(a['NORMAL']).astype(float),U=g.acc(a['TEXCOORD_0']).astype(float),J=g.acc(a['JOINTS_0']).astype(int),W=g.acc(a['WEIGHTS_0']).astype(float),I=g.acc(p['indices'])[:,0].astype(int),jn=jn,mat=g.j['materials'][p['material']])
# grip: curl fingers from the rifle clip into the rest mesh, then fingers ride with the hand
F,_,_=sample('rifle-walk',6,peas); FM=F[2]
def grip(m):
    P,N=m['P'].copy(),m['N'].copy()
    for s in 'lr':
        h=RN['hand_'+s]; X={}
        for j,n in enumerate(m['jn']):
            if par(n)=='hand_'+s: T_=REST[h]@np.linalg.inv(FM[h])@FM[RN[n]]@np.linalg.inv(REST[RN[n]]); X[j]=T_
        mask=np.zeros(len(P)); A=np.zeros((len(P),4,4))
        for k in range(4):
            for j,T_ in X.items(): q=m['J'][:,k]==j; A[q]+=T_*m['W'][q,k][:,None,None]; mask[q]+=m['W'][q,k]
        q=mask>.5; A[q]/=mask[q][:,None,None]; P[q]=(A[q]@np.c_[P[q],np.ones(q.sum())][:,:,None])[:,:3,0]; N[q]=(A[q][:,:3,:3]@N[q][:,:,None])[:,:,0]
    m['P'],m['N']=P,N
def part(m,keep,lay,col,team,key=None):
    B=np.zeros((len(m['P']),len(BONES)))
    for k in range(4):
        for j,n in enumerate(m['jn']): q=m['J'][:,k]==j; B[q,BI[par(n)] if par(n) in BI else 0]+=m['W'][q,k]
    t=m['I'].reshape(-1,3); t=t[keep(m['P'][t].mean(1))]; c=col if callable(col) else (lambda P,U:np.tile(col,(len(P),1))); return dict(P=m['P'],N=m['N'],U=m['U'],B=B,C=c(m['P'],m['U']),M=np.full(len(m['P']),team,float) if not callable(team) else team(m['P'],m['U']),L=LAY.get(lay,-1),I=t.reshape(-1))
lin=lambda h:np.array([((h>>s&255)/255)**2.2 for s in(16,8,0)])
# outfit texture becomes a neutral detail map; islands normalised per garment
tp=image(peas,[i for i,im in enumerate(peas.j['images']) if 'peasant' in im['name'].lower() and 'base' in im['name'].lower()][0] if any('peasant' in im['name'].lower() and 'base' in im['name'].lower() for im in peas.j['images']) else 0); print('images',[i['name'] for i in peas.j['images']],tp.shape)
g=cv2.cvtColor(tp,cv2.COLOR_BGR2GRAY).astype(np.float32); S=g.shape[0]; res=np.full_like(g,128)
ms={n:list(prims(peas,n)) for n in('Male_Peasant_Body','Male_Peasant_Legs','Male_Peasant_Feet','Male_Peasant_Arms')}
for n,l in ms.items():
    for m in l:
        if 'Regular' in m['mat']['name']: continue
        k=np.zeros((S,S),np.uint8); cv2.fillPoly(k,[(m['U'][t]*S).astype(np.int32) for t in m['I'].reshape(-1,3)],255); k=cv2.dilate(k,np.ones((5,5))); med=np.percentile(g[k>0],60 if 'Feet' not in n else 70); v=g/max(med,1)*150; res[k>0]=np.clip(v,18,235)[k>0]
newlayer('outfit',cv2.cvtColor(res.astype(np.uint8),cv2.COLOR_GRAY2BGR),R=215)
st=[i for i,im in enumerate(sup.j['images']) if 'superhero' in im['name'].lower()][0]; newlayer('skin',image(sup,st),R=150)
for l in ms.values():
    for m in l: grip(m)
SK=np.array([.95,.95,.95]); TUN=lin(0xe8e8e8); parts=[]
yes=lambda c:np.ones(len(c),bool)
def trims(P,U): # texture-dark trims (belt, cuffs) read as leather rather than cloth
    v=res[np.clip((U[:,1]*S).astype(int),0,S-1),np.clip((U[:,0]*S).astype(int),0,S-1)]; return v
for m in ms['Male_Peasant_Body']:
    if 'Regular' in m['mat']['name']: continue
    parts.append(part(m,lambda c:np.abs(c[:,0])<.215,'outfit',TUN,1))
for m in ms['Male_Peasant_Legs']: parts.append(part(m,yes,'outfit',lin(0xb8b4a8),.75))
for m in ms['Male_Peasant_Feet']: parts.append(part(m,yes,'outfit',lambda P,U:np.where((P[:,1]>.30)[:,None],lin(0xb0ab9c),np.where((P[:,1]>.14)[:,None],lin(0x7d7256),lin(0x3a2a1e))),lambda P,U:(P[:,1]>.30)*.7))
for m in ms['Male_Peasant_Arms']:
    if 'Regular' in m['mat']['name']: parts.append(part(m,lambda c:np.abs(c[:,0])>.655,'none',lin(0xc08a68),0))
for nm in('SuperHero_Male','Eyes'):
    for m in prims(sup,nm): parts.append(part(m,lambda c:c[:,1]>1.505,'skin' if nm!='Eyes' else 'none',np.array([.8,.8,.8]) if nm!='Eyes' else np.array([.05,.04,.035]),0))
def W1(n,b): B=np.zeros((n,len(BONES))); B[:,BI[b]]=1; return B
def sleeve(s):
    P=[];N=[];U=[];B=[]; rs=[(.15,.096,.088),(.19,.092,.086),(.25,.080,.078),(.32,.072,.070),(.385,.070,.067),(.42,.072,.070),(.445,.071,.072),(.47,.068,.067),(.52,.063,.061),(.58,.058,.056),(.635,.053,.051),(.655,.047,.045),(.672,.050,.048),(.69,.046,.044)]; n=12; rr=np.random.default_rng(5)
    for i,(x,ry,rz) in enumerate(rs):
        cy=1.455+(.012 if x<.2 else 0); cz=-.065-.004*min(1,x/.4)
        for j in range(n+1):
            a=j/n*2*math.pi; w=1+.05*math.sin(a*3+i*2.1)+.035*math.sin(a*2-i*1.3); P.append((s*x,cy+math.cos(a)*ry*w,cz+math.sin(a)*rz*w)); N.append((0,math.cos(a),math.sin(a))); U.append((j/n*1.1,x*2.2))
            b=np.zeros(len(BONES)); c='l' if s>0 else 'r'; e=np.clip((x-.40)/.09,0,1); sh=np.clip((.23-x)/.09,0,1); b[BI['upperarm_'+c]]=(1-e)*(1-sh*.6); b[BI['lowerarm_'+c]]=e; b[BI['clavicle_'+c]]=(1-e)*sh*.6; B.append(b)
    I=[]
    for i in range(len(rs)-1):
        for j in range(n): a=i*(n+1)+j; q=[a,a+1,a+n+1,a+1,a+n+2,a+n+1]; I+=q if s<0 else q[::-1]
    return dict(P=np.array(P),N=np.array(N),U=np.array(U),B=np.array(B),C=np.tile(TUN,(len(P),1)),M=np.ones(len(P)),L=LAY['cloth'],I=np.array(I))
body=parts+[sleeve(1),sleeve(-1)]
# ---- gear, modelled here ----
def prim(P,I,lay,col,bone,team=0,sc=1.6,smooth=True,U=None):
    P=np.array(P,float); I=np.array(I).reshape(-1,3); fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    if smooth: N=np.zeros_like(P); [np.add.at(N,I[:,k],fn) for k in range(3)]
    else: P=P[I].reshape(-1,3); N=np.repeat(fn,3,0); I=np.arange(len(P)).reshape(-1,3); U=None if U is None else U
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    if U is None: a=np.abs(N).argmax(1); U=np.where((a==0)[:,None],P[:,[2,1]],np.where((a==1)[:,None],P[:,[0,2]],P[:,[0,1]]))*sc
    return dict(P=P,N=N,U=np.array(U)*1.0,B=W1(len(P),bone),C=np.tile(lin(col),(len(P),1)),M=np.full(len(P),team,float),L=LAY.get(lay,-1),I=I.reshape(-1))
def lathe(prof,c,ex,ez,lay,col,bone,team,n=16,fz=None,tilt=0):
    P=[];I=[]
    for i,(r,y) in enumerate(prof):
        for j in range(n): a=j/n*2*math.pi; x,z=math.sin(a)*r*ex,math.cos(a)*r*ez; yy=y+(fz(a,i,r) if fz else 0); t=tilt; P.append((c[0]+x,c[1]+yy*math.cos(t)-z*math.sin(t),c[2]+z*math.cos(t)+yy*math.sin(t)))
    for i in range(len(prof)-1):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n; I+=[a,b,a+n,b,b+n,a+n]
    q=prim(P,I,lay,col,bone,team); w=q['P']-np.array([c[0],c[1]+np.mean([y for _,y in prof])*.3,c[2]])
    if (w*q['N']).sum()<0: q['N']=-q['N']; q['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1)
    return q
def box(w,h,d,c,lay,col,bone,team=0,r=(0,0,0),bev=.22):
    b=min(w,h,d)*bev; X,Y,Z=w/2,h/2,d/2; bm=bpy.data.meshes.new('b'); import bmesh; B=bmesh.new(); bmesh.ops.create_cube(B,size=1); bmesh.ops.scale(B,vec=(w,h,d),verts=B.verts); bmesh.ops.bevel(B,geom=B.edges[:],offset=b,segments=1,affect='EDGES'); bmesh.ops.triangulate(B,faces=B.faces); R=np.array(Euler(r).to_matrix()); P=np.array([v.co for v in B.verts])@R.T+np.array(c); I=[[v.index for v in f.verts] for f in B.faces]; B.free(); return prim(P,I,lay,col,bone,team,smooth=False)
def rod(a,b,r0,r1,lay,col,bone,team=0,n=8):
    a,b=np.array(a,float),np.array(b,float); d=(b-a)/np.linalg.norm(b-a); u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); u/=np.linalg.norm(u); v=np.cross(d,u); P=[];I=[]
    for e,r in((a,r0),(b,r1)): P+=[e+(u*math.cos(j/n*6.283)+v*math.sin(j/n*6.283))*r for j in range(n)]
    P+=[a,b]
    for j in range(n): k=(j+1)%n; I+=[j,n+j,k,k,n+j,n+k, 2*n,j,k, 2*n+1,n+k,n+j]
    q=prim(P,I,lay,col,bone,team)
    # consistent outward normals
    c=(a+b)/2; w=q['P']-c; w=w-np.outer(w@d,d); 
    if (w*q['N']).sum()<0: q['N']=-q['N']; q['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1)
    return q
def strip(pts,w,lay,col,bones,n=(0,0,1),off=.0): # webbing strap along points, hugging the torso
    P=[];I=[];pts=np.array(pts,float); B=np.zeros((len(pts)*2,len(BONES)))
    for i,p in enumerate(pts): P+=[p+np.array([w/2,0,0]),p-np.array([w/2,0,0])]; B[2*i:2*i+2,BI[bones[i]]]=1
    for i in range(len(pts)-1): a=2*i; I+=[a,a+1,a+2,a+1,a+3,a+2]
    q=prim(P,I,lay,col,'spine_03'); c=np.array([0,1.2,-.04]); 
    if ((q['P']-c)*q['N']).sum()<0: q['N']=-q['N']; q['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1)
    q['B']=B; return q
allp=np.concatenate([p['P'][np.unique(p['I'])] for p in body]); hd=allp[(allp[:,1]>1.62)&(np.abs(allp[:,0])<.2)]; hc=(hd.min(0)+hd.max(0))/2; print('head box',hd.min(0).round(3),hd.max(0).round(3)); ty=hd[:,1].max(); hx,hz=(hd[:,0].max()-hd[:,0].min())/2,(hd[:,2].max()-hd[:,2].min())/2; cz=hc[2]
tors=lambda y:allp[(np.abs(allp[:,1]-y)<.03)&(np.abs(allp[:,0])<.1)]; fr=lambda y:tors(y)[:,2].max(); bk=lambda y:tors(y)[:,2].min()
WEB=0x8d815e; LE=0x4a3524; ST=0x3b3d3e
def helm(side):
    e,z=hx*1.16,hz*1.16
    if side=='P':
        q=[lathe([(.02,.125),(.45,.112),(.72,.085),(.90,.045),(.98,0),(1.0,-.035),(1.10,-.046),(1.09,-.052),(.96,-.045)],(0,ty-.085,cz-.004),e,z,'paint',0xd0d0d0,'head',.95,16,lambda a,i,r:(.010*max(0,math.cos(a)) if i>4 else 0),-.10)]
    else:
        fl=lambda a,i,r:(-.045*max(0,-math.cos(a))**.6-.028*abs(math.sin(a))+.02*max(0,math.cos(a)) if i>3 else 0)
        q=[lathe([(.02,.118),(.48,.108),(.78,.082),(.95,.04),(1.0,.0),(1.02,-.022),(1.20,-.055),(1.19,-.061),(.98,-.04)],(0,ty-.085,cz-.004),e,z,'paint',0xc8c8c8,'head',.95,16,fl,-.06)]
    q+=[rod((s*hx*.98,ty-.13,cz+.01),(s*hx*.45,ty-.265,cz+hz*.62),.006,.006,'leather',LE,'head',n=4) for s in(-1,1)]; return q
def web(pack=True,pouch=True,bag=True):
    q=[]; yb=1.02
    for s in(-1,1):
        q+=[strip([(s*.095,yb+.02,fr(1.03)+.014),(s*.105,1.16,fr(1.16)+.014),(s*.11,1.30,fr(1.30)+.012),(s*.11,1.40,fr(1.40)+.016),(s*.105,1.485,-.03)],.034,'leather',WEB,['spine_01','spine_02','spine_03','spine_03','spine_03'])]
        if pouch:
            for k in range(2): q+=[box(.062,.085,.045,(s*(.075+k*.07),yb-.005,fr(1.0)+.018-k*.018),'leather',0x6e5a3a,'spine_01',0,(0,s*(.15+k*.3),0)),box(.064,.03,.05,(s*(.075+k*.07),yb+.028,fr(1.0)+.020-k*.018),'leather',0x7d6846,'spine_01',0,(0,s*(.15+k*.3),0))]
    if pack: z=bk(1.28)-.075; q+=[box(.30,.34,.14,(0,1.27,z),'hessian',0x8c8158,'spine_03',.35),box(.31,.10,.155,(0,1.40,z-.002),'hessian',0x9a8e64,'spine_03',.35),rod((-.19,1.475,z+.005),(.19,1.475,z+.005),.062,.062,'cloth',0x6f6c52,'spine_03',.3,10)]+[box(.022,.36,.165,(s*.085,1.28,z-.004),'leather',LE,'spine_03') for s in(-1,1)]+[lathe([(.01,.0),(.07,.0),(.078,.02),(.078,.1),(.07,.12),(.01,.12)],(0,1.15,z-.09),1,.6,'paint',0x77786a,'spine_03',0,10)]
    if bag: q+=[box(.13,.13,.06,(.17,.93,-.10),'hessian',0x8a7d55,'pelvis',.2,(0,-.5,0)),lathe([(.01,0),(.045,0),(.052,.03),(.05,.11),(.03,.135),(.018,.16),(.005,.162)],(-.185,.87,-.06),1,.75,'hessian',0x7c7858,'pelvis',.2,10),rod((-.15,.98,-.15),(-.16,.62,-.16),.013,.011,'planks',0xffd9a8,'pelvis',0,6),box(.11,.15,.015,(-.152,.97,-.172),'paint',0x3e4238,'pelvis')]
    return q
# weapon space: origin at the right grip, barrel along +z, up +y (rest pose sits at the bind of 'weapon' = origin)
def wep(list_):
    for q in list_: q['B']=W1(len(q['P']),'weapon')
    return list_
rj=kj['rifle']; import base64
rp=np.frombuffer(base64.b64decode(rj['p']),np.int16).reshape(-1,3)/32767*np.array(rj['s'])+np.array(rj['c']); rn=np.frombuffer(base64.b64decode(rj['q']),np.int8).reshape(-1,3)/127.; ru=np.frombuffer(base64.b64decode(rj['u']),np.uint16).reshape(-1,2)/65535.; ri=np.frombuffer(base64.b64decode(rj['i']),np.uint16).astype(int)
print('rifle bounds',rp.min(0).round(3),rp.max(0).round(3)); ax=np.array([np.ptp(q[:,1]) if len(q) else 0 for q in [rp[(rp[:,0]>x-.03)&(rp[:,0]<x+.03)] for x in np.linspace(rp[:,0].min()+.03,rp[:,0].max()-.03,9)]]); print('rifle height along x',ax.round(3))
but=rp[:,0].min() if ax[0]>ax[-1] else rp[:,0].max(); sg=1 if ax[0]>ax[-1] else -1
RZ=np.stack([-rp[:,2]*sg,rp[:,1],(rp[:,0]-but)*sg],1); RNn=np.stack([-rn[:,2]*sg,rn[:,1],rn[:,0]*sg],1); gy=RZ[(RZ[:,2]>.30)&(RZ[:,2]<.40)][:,1].mean(); RZ=(RZ-np.array([RZ[:,0].mean(),gy,.34]))*np.array([1.12,1.12,1.12])
def rifle(scope=False,bay=True):
    q=[dict(P=RZ,N=RNn,U=ru,B=W1(len(RZ),'weapon'),C=np.full((len(RZ),3),1.15),M=np.zeros(len(RZ)),L=LAY['rifle'],I=ri)]; m=RZ[:,2].max(); my=RZ[RZ[:,2]>m-.05][:,1].mean()
    if bay: q+=[box(.012,.026,.24,(0,my-.005,m+.09),'paint',0x5c6164,'weapon')]
    if scope: q+=[rod((0,.085,.0),(0,.085,.24),.017,.02,'paint',0x1d1f20,'weapon')]
    return wep(q)
rlow=lambda:wep([rod((0,-.02,-.36),(0,.02,.10),.030,.022,'planks',0xffc890,'weapon',0,5),rod((0,.02,.10),(0,.045,.50),.020,.015,'planks',0xffc890,'weapon',0,5),rod((0,.05,.1),(0,.06,.92),.011,.009,'paint',0x2c2e30,'weapon',0,4)])
smg=lambda:wep([box(.04,.055,.28,(0,.04,.10),'paint',0x2e3032,'weapon'),rod((0,.045,.24),(0,.045,.47),.018,.018,'paint',0x26282a,'weapon'),rod((0,.045,.47),(0,.045,.56),.009,.009,'paint',0x1c1d1e,'weapon'),box(.028,.20,.045,(0,-.075,.17),'paint',0x2a2c2e,'weapon',0,(.12,0,0)),box(.036,.085,.26,(0,.0,-.17),'planks',0xffc890,'weapon',0,(-.2,0,0)),box(.03,.09,.045,(0,-.03,.0),'planks',0xe0a870,'weapon',0,(-.25,0,0))])
sab=lambda:wep([box(.012,.035,.42,(0,.0,.28),'paint',0xb4babd,'weapon'),box(.010,.030,.36,(0,.03,.64),'paint',0xb4babd,'weapon',0,(-.12,0,0)),rod((0,0,-.06),(0,0,.07),.016,.016,'leather',0x3a2a1e,'weapon',0,6),box(.05,.10,.02,(0,-.01,.07),'paint',0xb08d3a,'weapon')])
tube=lambda:wep([rod((.0,.12,-.55),(0,.12,.62),.052,.052,'paint',0x5a5f48,'weapon',.5,12),rod((0,.12,.60),(0,.12,.68),.066,.07,'paint',0x3a3d34,'weapon',0,12),rod((0,.12,-.55),(0,.12,-.63),.055,.072,'paint',0x3a3d34,'weapon',0,12),box(.03,.11,.04,(0,.02,.0),'paint',0x2a2c2e,'weapon'),box(.02,.07,.05,(-.06,.19,.12),'paint',0x2a2c2e,'weapon')])
flam=lambda:wep([rod((0,.03,-.15),(0,.03,.62),.022,.018,'paint',0x2f3133,'weapon'),rod((0,.03,.6),(0,.03,.72),.03,.034,'paint',0x1f2021,'weapon'),box(.035,.10,.05,(0,-.03,.0),'paint',0x2a2c2e,'weapon'),box(.035,.09,.05,(0,-.03,.34),'paint',0x2a2c2e,'weapon')])
def ghil():
    rr=np.random.default_rng(3); q=[lathe([(.02,.13),(.5,.12),(.85,.085),(1.05,.03),(1.12,-.04),(1.25,-.12),(1.5,-.2)],(0,ty-.085,cz-.01),hx*1.2,hz*1.2,'hessian',0x77744a,'head',.4,12,None,-.1)]
    for k in range(34): y=rr.uniform(1.12,1.5); s=rr.choice([-1,1]); x=rr.uniform(0,.2)*s; z=bk(y)-.02 if rr.random()<.75 else fr(y)+.02; c=rr.choice([0x6f7144,0x585c36,0x857a4c,0x4a4d30]); q+=[box(.05,.11,.02,(x,y,z),'hessian',int(c),'spine_03',0,(rr.uniform(-.5,.5),rr.uniform(-1,1),rr.uniform(-.8,.8)))]
    return q
tank=lambda:[rod((s*.085,1.08,bk(1.25)-.09),(s*.085,1.44,bk(1.25)-.09),.075,.075,'paint',0x77705a,'spine_03',.4,12) for s in(-1,1)]+[rod((s*.085,1.44,bk(1.25)-.09),(s*.085,1.48,bk(1.25)-.09),.06,.02,'paint',0x77705a,'spine_03',.4,12) for s in(-1,1)]+[rod((0,1.02,bk(1.25)-.12),(0,1.2,bk(1.25)-.2),.045,.045,'paint',0x8a3a28,'spine_03',0,10)]
sat=lambda:[box(.28,.26,.12,(0,1.26,bk(1.28)-.07),'hessian',0x84774e,'spine_03',.3),box(.2,.2,.09,(-.2,.93,-.03),'hessian',0x8f8156,'pelvis',.2,(0,.4,0)),rod((.1,1.05,bk(1.28)-.14),(.1,1.55,bk(1.28)-.14),.013,.013,'planks',0xffd9a8,'spine_03',0,6),box(.13,.15,.014,(.1,1.6,bk(1.28)-.14),'paint',0x44473c,'spine_03')]+wep([rod((0,0,-.03),(0,.0,.15),.014,.014,'planks',0xe0b080,'weapon',0,6),rod((0,0,.15),(0,0,.25),.034,.034,'paint',0x4c5040,'weapon',0,8)])
K_={'rifleP':helm('P')+web()+rifle(),'rifleE':helm('E')+web()+rifle(),'assaultP':helm('P')+web(False)+smg(),'assaultE':helm('E')+web(False)+smg(),'sniper':ghil()+web(False,True,False)+rifle(True,False),'rocketP':helm('P')+web(False)+tube()+[box(.26,.34,.12,(0,1.27,bk(1.28)-.07),'hessian',0x7d7650,'spine_03',.3)],'rocketE':helm('E')+web(False)+tube()+[box(.26,.34,.12,(0,1.27,bk(1.28)-.07),'hessian',0x7d7650,'spine_03',.3)],'sapperP':helm('P')+web(False)+sat(),'sapperE':helm('E')+web(False)+sat(),'flameP':helm('P')+web(False,False,False)+tank()+flam(),'flameE':helm('E')+web(False,False,False)+tank()+flam(),'cavP':helm('P')+web(False)+sab(),'cavE':helm('E')+web(False)+sab(),'crewP':helm('P')+web(False),'crewE':helm('E')+web(False)}
TG=[(4000,.24),(1250,.06),(380,.10)]
LOW={'rifleP':helm('P')+web()+rlow(),'rifleE':helm('E')+web()+rlow(),'sniper':ghil()+web(False,True,False)+rlow()}
def build(ps,tris,wshare):
    """merge parts, decimate, transfer attributes, vertex AO"""
    V=[];T_=[];UV=[];L=[];o=0; src=[]
    for q in ps: n=len(q['P']); t=q['I'].reshape(-1,3)+o; V.append(q['P']); T_.append(t); UV.append(q['U'][q['I']]); L.append(np.full(len(t),q['L'])); src.append(q); o+=n
    V=np.concatenate(V);T_=np.concatenate(T_);UV=np.concatenate(UV);L=np.concatenate(L); B=np.concatenate([q['B'] for q in ps]); C=np.concatenate([q['C'] for q in ps]); M=np.concatenate([q['M'] for q in ps]); gun=B[:,BI['weapon']]>.5
    bv=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(i) for i in t) for t in T_[~gun[T_[:,0]]]]); outs=[]
    for grp in(False,True):
        sel=gun[T_[:,0]]==grp
        if not sel.any(): continue
        n=sel.sum(); tgt=tris*(wshare if grp else 1-wshare) if gun.any() else tris; sm=[]
        for lay in np.unique(L[sel]):
            q=T_[sel&(L==lay)]; u=UV.reshape(-1,3,2)[sel&(L==lay)]; me=bpy.data.meshes.new('m'); uq,inv=np.unique(q.reshape(-1),return_inverse=True); me.from_pydata([tuple(v) for v in V[uq]],[],[tuple(int(i) for i in t) for t in inv.reshape(-1,3)]); l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',u.astype(np.float32).ravel()); me.validate(); ob=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(ob); sm.append((lay,ob,len(q)))
        tot=sum(x[2] for x in sm)
        for lay,ob,k in sm:
            bpy.context.view_layer.objects.active=ob; md=ob.modifiers.new('w','WELD'); md.merge_threshold=.0015; md=ob.modifiers.new('d','DECIMATE'); md.ratio=min(1,max(tgt/tot,min(1,6/k))); md.use_collapse_triangulate=True
            for p in ob.data.polygons: p.use_smooth=True
            dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg); m=e.to_mesh(); m.calc_loop_triangles(); nt=len(m.loop_triangles)
            if nt:
                li=np.empty(nt*3,np.int32); m.loop_triangles.foreach_get('loops',li); vi=np.empty(len(m.loops),np.int32); m.loops.foreach_get('vertex_index',vi); co=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',co); co=co.reshape(-1,3); uv=np.empty(len(m.loops)*2,np.float32); m.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); outs.append((co[vi[li]],uv[li],np.full(nt*3,lay)))
            e.to_mesh_clear(); bpy.data.objects.remove(ob)
    P=np.concatenate([x[0] for x in outs]).astype(float);U=np.concatenate([x[1] for x in outs]);La=np.concatenate([x[2] for x in outs])
    Nn=np.concatenate([q['N'] for q in ps]); uses=np.zeros(len(V),bool); uses[T_.reshape(-1)]=True; ids=np.where(uses)[0]; lv=np.concatenate([np.full(len(q['P']),q['L']) for q in ps]); tr=np.empty(len(P),int)
    fn=np.repeat(np.cross(P[1::3]-P[0::3],P[2::3]-P[0::3]),3,0); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    for lay in np.unique(La): a=ids[lv[ids]==lay]; kd=cKDTree(np.c_[V[a],Nn[a]*.004]); q=La==lay; tr[q]=a[kd.query(np.c_[P[q],fn[q]*.004])[1]]
    N=Nn[tr]; N=np.where((N*fn).sum(1,keepdims=True)<-.1,fn,N)
    b=B[tr]; o4=np.argsort(-b,1)[:,:4]; w4=np.take_along_axis(b,o4,1); w4/=w4.sum(1,keepdims=True); w8=np.round(w4*255).astype(int); w8[:,0]+=255-w8.sum(1)
    col=np.c_[C[tr],M[tr]]; f,inv=weld(P,N,U,np.c_[La,o4[:,0],col]); rng=np.random.default_rng(1); H=rng.normal(size=(40,3)); H/=np.linalg.norm(H,axis=1,keepdims=True); ao=[]
    for p,n,gg in zip(P[f],N[f],b[f][:,BI['weapon']]>.5):
        if gg: ao.append(1); continue
        h=H*np.sign(H@n)[:,None]; k=0
        for d in h[:26]: k+=bv.ray_cast(Vector(p+n*.006),Vector(d),.45)[0] is None
        ao.append(k/26)
    ao=np.array(ao); c=col[f]; c[:,:3]=np.sqrt(np.clip(c[:,:3]*.5,0,1))*(.45+.55*ao[:,None])**.7; d=pack(P[f],N[f],np.zeros((len(f),2)),inv,c,o4[f],w8[f]); uu=U[f]; d['u']=b64(uu.astype(np.float32)); d['uf']=1; d['l']=b64((La[f]+1).astype(np.uint8)); return d
reset(); out={'img':{},'mesh':{}}
for k,gr in K_.items():
    out['mesh'][k]=[build(body+(gr if not j or k not in LOW else LOW[k]),t,w if any(q['B'][0,BI['weapon']]>.5 for q in gr) else 0) for j,(t,w) in enumerate(TG)]; print(k,[ (m['t'],m['n']) for m in out['mesh'][k]],flush=True)
# ---- clips to bone matrices ----
IB=np.stack([np.linalg.inv(REST[RN[b]]) for b in BONES[:-1]]+[np.eye(4)]); fr_=[]; clips={}
def frame_dir(M): pr=(M[RN['middle_01_r']][:3,3]+M[RN['hand_r']][:3,3])/2; pl=(M[RN['middle_01_l']][:3,3]+M[RN['hand_l']][:3,3])/2; return pr,pl
def basis(z,up=(0,1,0)): z=z/np.linalg.norm(z); x=np.cross(up,z); x/=np.linalg.norm(x); y=np.cross(z,x); R=np.eye(4); R[:3,0],R[:3,1],R[:3,2]=x,y,z; return R
def wmat(M,mode,fix=None):
    if fix is not None: return M[RN['hand_r']]@fix
    pr,pl=frame_dir(M); d=(pl-pr)/np.linalg.norm(pl-pr)
    if mode=='aim': d=d*.18+np.array([0,0,1.]); R=basis(d); R[:3,3]=pr+np.array([0,.015,0]); return R
    R=basis(d+np.array([0,.06,0])); R[:3,3]=pr+np.array([0,.01,0]); return R
def add(key,name,mode,fps=24,t0=0,t1=None,loop=True,edit=None):
    F,_,T=sample(name,fps,peas,t0,t1,loop); fix=None
    if mode=='hand': f0=sample('rifle-walk',6,peas)[0][1]; fix=np.linalg.inv(f0[RN['hand_r']])@wmat(f0,'hands')
    if mode=='reload': fix=np.linalg.inv(F[0][RN['hand_r']])@wmat(F[0],'hands')
    if edit: F=edit(F)
    clips[key]=[len(fr_),len(F),fps]; tr=np.stack([(M[RN['foot_l']][:3,3],M[RN['foot_r']][:3,3]) for M in F])
    for M in F: W=wmat(M,mode,fix); fr_.append(np.stack([M[RN[b]] for b in BONES[:-1]]+[W])@IB)
    print(key,clips[key],'foot z range',np.ptp(tr[:,0,2]).round(3)); return F
def kneel(F):
    K2=sample('kneel',24,peas)[0]; k=max(K2,key=lambda M:-M[RN['pelvis']][1,3]); out=[]; low=[RN[b] for b in('pelvis','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r')]
    for M in F:
        d=k[RN['pelvis']][:3,3]-M[RN['pelvis']][:3,3]; N_={i:(k[i] if i in low else np.block([[M[i][:3,:3],(M[i][:3,3]+d)[:,None]],[np.zeros((1,3)),np.ones((1,1))]])) for i in M}; out.append(N_)
    return out
add('idle','rifle-idle','hands',12); add('walk','rifle-walk','hands'); add('run','rifle-run','hands'); add('aim','rifle-fire','aim',12); add('kaim','rifle-fire','aim',12,edit=kneel); add('reload','rifle-reload','reload',16); add('throw','grenade-throw','hand',20)
add('die0','death-a','hand',16,0,2.6,False); add('die1','death-b','hand',20,loop=False); add('die2','death-c','hand',20,loop=False); add('die3','death-d','hand',20,loop=False); add('hit','hit-chest','hands',24,loop=False); add('mount','mount-idle','hand',12); add('slash','one-hand-slash-combo','hand',20,0,1.2); add('stab','spear-thrust','hands',24); add('work','fixing-kneeling','hand',12); add('idle2','idle-a','hand',10); add('cheer','cheer-one-arms','hand',16)
A=np.stack(fr_); A=A[:,:,:3,:].reshape(len(A),-1,4); print('frames',A.shape); half=A.astype(np.float16); out['anim']={'bones':len(BONES),'frames':len(fr_),'d':b64(half),'clips':clips}
# ---- horse ----
HG=G('/home/claude/dl/Mesh2Motion__mesh2motion-app/static/assets/horse/model.glb'); HR=HG.globals(); HN={n.get('name','').lower():i for i,n in enumerate(HG.j['nodes'])}; m=list(prims(HG,'Horse'))[0]; jn=[n for n in m['jn'] if 'leaf' not in n]; HB=[n for n in jn if not n.startswith('ear_2') and n not in('mouth_tip',)]; hb={n:i for i,n in enumerate(HB)}; Pn={HG.j['nodes'][c]['name'].lower():HG.j['nodes'][p]['name'].lower() for c,p in HG.parents().items()}
def up(n):
    while n not in hb: n=Pn[n]
    return n
P=m['P'];B=np.zeros((len(P),len(HB)))
for k in range(4):
    for j,n in enumerate(m['jn']): q=m['J'][:,k]==j; B[q,hb[up(n)]]+=m['W'][q,k]
pal=image(HG,0); u=m['U']; c=pal[np.clip((u[:,1]%1*pal.shape[0]).astype(int),0,pal.shape[0]-1),np.clip((u[:,0]%1*pal.shape[1]).astype(int),0,pal.shape[1]-1)][:,::-1]/255.; uc,iv=np.unique((c*20).round(),axis=0,return_inverse=True); print('horse palette',[(x/20).round(2).tolist() for x in uc],np.bincount(iv.reshape(-1)))
lum=c.mean(1); coat=(c[:,0]>.4)&(c[:,2]<.35); y=P[:,1]; col=np.tile(lin(0xd8d0c8),(len(P),1)); mask=np.zeros(len(P)); mask[coat]=1; leg=np.clip((.75-y)/.45,0,1); col[coat]*= (1-.72*leg[coat])[:,None]; col[~coat&(lum<.3)]=lin(0x1d1714); col[~coat&(lum>=.3)]=lin(0x4a3b30)
print('horse size',P.min(0).round(2),P.max(0).round(2)); HM=dict(P=P,N=m['N'],U=np.stack([P[:,2]*.9,P[:,1]*.9],1),B=B,C=col,M=mask,L=LAY['cloth'],I=m['I'])
bk2=P[(np.abs(P[:,0])<.1)&(P[:,2]>-.35)&(P[:,2]<.25)]; sy=bk2[:,1].max(); print('saddle y',sy); 
BONES_=BONES; BI_=BI
sd=[box(.52,.05,.62,(0,sy+.0,-.12),'cloth',0x8d8a70,'pelvis',.0),box(.36,.10,.48,(0,sy+.05,-.10),'leather',0x5b3c24,'pelvis'),box(.34,.12,.07,(0,sy+.12,-.32),'leather',0x5b3c24,'pelvis'),rod((-.26,sy+.12,-.42),(.26,sy+.12,-.42),.08,.08,'cloth',0x6f6c52,'pelvis',0,8)]+[box(.10,.28,.30,(s*.33,sy-.18,-.42),'leather',0x6a4a2c,'pelvis') for s in(-1,1)]
sp=up('spine_2'); 
for q in sd: b=np.zeros((len(q['P']),len(HB))); b[:,hb[sp]]=1; q['B']=b
BONES=HB; BI=dict(hb,weapon=0); B0=HM['B']
def buildH(t):
    global BI
    BI={'weapon':len(HB)}; 
    for q in [HM]+sd: 
        if q['B'].shape[1]==len(HB): q['B']=np.c_[q['B'],np.zeros(len(q['B']))]
    return build([HM]+sd,t,0)
out['horse']=[buildH(t) for t in(2600,900,320)]; print('horse',[x['t'] for x in out['horse']]); IB=np.stack([np.linalg.inv(HR[HN[b]]) for b in HB]); hf=[]; hc_={}; sad=[]
for k,n,f,lp in(('idle','h-idle',12,1),('walk','h-walk',24,1),('trot','h-trot',30,1),('run','h-run',40,1),('die','h-death',20,0),('rear','h-rear',16,0)):
    F,_,_=sample(n,f,HG,loop=bool(lp)); hc_[k]=[len(hf),len(F),f]
    for M in F: hf.append(np.stack([M[HN[b]] for b in HB])@IB); S0=M[HN[sp]]@np.linalg.inv(HR[HN[sp]]); sad.append(S0[:3].reshape(-1))
A=np.stack(hf)[:,:,:3,:].reshape(len(hf),-1,4); out['hanim']={'bones':len(HB),'frames':len(hf),'d':b64(A.astype(np.float16)),'clips':hc_,'saddle':[round(float(x),4) for x in np.array(sad).ravel()],'sy':float(sy)}; print('horse clips',hc_)
out['bones']=BONES_; json.dump(out,open(OUT+'units.json','w')); kj['_layers']=LY; json.dump(kj,open(KIT+'props.json','w')); print('size MB',os.path.getsize(OUT+'units.json')/1e6)
