import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *; from meshio import *
import cv2,glob,json,csv
M='/home/claude/dl/zhangjiashu210303__cc0-assets-cn/3D模型/'; TX='/home/claude/dl/zhangjiashu210303__cc0-assets-cn/贴图/'; OUT='/home/claude/work/build/kit/'
T={r[1]:r for r in csv.reader(open('/home/claude/dl/cn_tex.csv',encoding='utf-8-sig'))}; S=512; layers=[]
def rd(p,c=1): return cv2.resize(cv2.imdecode(np.fromfile(p,np.uint8),c),(S,S),interpolation=cv2.INTER_AREA)
def put(name,A,N,R):
    cv2.imwrite(OUT+f'{len(layers):02d}_a.png',A); nr=np.dstack([R,N[:,:,1],N[:,:,2]]); cv2.imwrite(OUT+f'{len(layers):02d}_n.png',nr); layers.append(name); return len(layers)-1
def maps(d,stem):
    f=[q for q in glob.glob(d+'/**/*.jpg',recursive=True) if stem in os.path.basename(q)]; g=lambda k:[q for q in f if k in q]
    A=rd(g('diff')[0]); N=rd((g('nor_gl') or g('nor'))[0]); r=g('arm') or g('rough'); R=rd(r[0])[:,:,1] if r else np.full((S,S),200,np.uint8)
    if g('arm'): ao=rd(g('arm')[0])[:,:,2:3].astype(np.float32)/255; A=(A*(.5+.5*ao)).astype(np.uint8)
    return A,N,R
out={}
def mesh(key,d,sel,stem,tris,layer=None,scale=1,rz=0,centre=True):
    reset(); imp(glob.glob(M+d+'/*.gltf')[0]); obs=[o for o in bpy.data.objects if o.type=='MESH' and any(s in o.name for s in sel)]; 
    for o in bpy.data.objects: 
        if o not in obs and o.type=='MESH': o.hide_render=True
    bpy.context.view_layer.update(); Ps=[];Ns=[];Us=[]; tot=sum(len(o.data.polygons) for o in obs)
    for o in obs:
        md=o.modifiers.new('w','WELD'); md.merge_threshold=.0005; md=o.modifiers.new('d','DECIMATE'); md.ratio=min(1,tris/max(tot,1)); P,N,U,_,_=grab(o); Ps.append(P);Ns.append(N);Us.append(U)
    P,N,U=map(np.concatenate,(Ps,Ns,Us))
    if rz: c,s=math.cos(rz),math.sin(rz); m=np.array([[c,0,s],[0,1,0],[-s,0,c]]); P=P@m.T; N=N@m.T
    if centre: mn,mx=P.min(0),P.max(0); P=P-np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2])
    P=P*scale; U=np.clip(U,0,1)
    if layer is None: layer=put(key,*maps(M+d,stem))
    p,n,u,i,_=finish(P,N,U); out[key]=dict(pack(p,n,u,i),L=layer); print(key,out[key]['t'],'tris layer',layer,'size',(p.max(0)-p.min(0)).round(2)); return layer
NA='08_植物自然/'; CO='03_收纳容器/'
L=mesh('rock0',NA+'岩石苔藓套装01',['rock01'],'diff',420) if False else None
l=None
for j,s in enumerate(['rock01','rock02','rock03','rock04','rock05','rock06']): l=mesh('rock%d'%j,NA+'岩石苔藓套装01',[s],'',420,l)
mesh('stump',NA+'树桩01',['tree_stump'],'',500); mesh('trunk',NA+'枯死树干02',['dead_tree'],'',500)
mesh('crate',CO+'老旧军用板条箱',['old_military_crate'],'',500); mesh('wcrate',CO+'木制军用板条箱',['wooden_military'],'',700)
mesh('barrel',CO+'木制木桶01',['barrel01'],'barrel01',420); mesh('jerry',CO+'绿色金属汽油桶',['metal_jerrycan'],'',350); mesh('ammo',CO+'弹药箱',['ammo_box'],'',300); mesh('tyre','14_载具/旧轮胎',['old_tyre'],'',300)
mesh('rifle','11_武器/栓动步枪7.62',['bolt_action'],'',620,centre=False)
for nm,src in [('stone','Rustic Stone Wall'),('plaster','Worn Plaster Wall'),('tiles','Roof Tiles 14'),('planks','Weathered Planks'),('hessian','Hessian 230'),('paint','Green Metal Rust'),('rust','Rust Coarse 01'),('thatch','Thatch Roof Angled'),('leather','Brown Leather'),('bark','Bark Brown 02'),('cloth','Denim Fabric 02'),('plate','Metal Plate')]:
    r=T[src]; d=TX+r[12]+'/'; A=rd(d+r[7]); N=rd(d+r[8]); R=rd(d+r[9])[:,:,0]; ao=rd(d+r[10]).astype(np.float32)/255 if r[10] else 1
    if nm in('paint','cloth','leather','hessian'): # neutral: tinted by vertex colour
        g=(A.astype(np.float32).mean(2,keepdims=True)*.75+A*.25); g=g/g.mean()*(150 if nm!='cloth' else 150); A=np.clip(g,0,255).astype(np.uint8)
    put(nm,(A*(.6+.4*ao)).astype(np.uint8),N,R)
out['_layers']=layers; json.dump(out,open(OUT+'props.json','w')); print(layers)
