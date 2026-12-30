# trench props for The Birch Line: Poly Haven scans (CC0) -> one small pack. python3 pack.py
import codecs,json,subprocess,os,glob,math,base64,sys
import bpy,numpy as np,cv2
SRC='/home/claude/zhangjiashu210303/cc0-assets-cn';OUT='/home/claude/mod/visuals/art-birch.js'
raw=[l.rstrip('\n').strip('"') for l in open('/tmp/cc0.txt')]
def d(s):
    try: return codecs.escape_decode(s.encode())[0].decode('utf8')
    except Exception: return s
T=[d(x) for x in raw]
# key: folder, texture stem, triangles, height it should stand in metres (None: as scanned), only materials containing
W=[('can','塑料汽油桶','plastic_jerrycan',420),('gallon','塑料瓶加仑','plastic_bottle_gallon',300),('carton','纸板箱01','cardboard_box_01',220),('tins','俄式食物罐01','russian_food_cans_01',700),('flask','塑料保温瓶','plastic_thermos',300),('pot','搪瓷罐01','pot_enamel_01',360),('chest','金属工具箱','metal_tool_chest',420),('spade','锈蚀铲01','rusted_spade_01',360),('pick','脏旧鹤嘴锄01','picke_dirty_01',300),('gen','便携发电机','portable_generator',9000),('stove','桶式火炉','barrel_stove',900),('radio','复古收音机电台','vintage_radio_transceiver',800),('laptop','经典笔记本电脑','classic_laptop',420),('pcrate','塑料板条箱01','plastic_crate_01',520),('cement','水泥袋','cement_bag',320),('stool','折叠木凳','folding_wooden_stool',420),('root','根簇01','root_cluster_01',500),('rat','城市老鼠','street_rat',420),('jerry','绿色金属汽油桶','metal_jerrycan_green',420),('crate','老旧军用板条箱','old_military_crate',420),('wcrate','木制军用板条箱','wooden_military_crate',700),('ammo','弹药箱','ammo_box',360),('axe','手斧','hatchet',260),('torch','复古手电筒','vintage_flashlight',260)]
C=256;NX=6;NY=4;A=np.zeros((NY*C,NX*C,3),np.uint8);N=np.zeros((NY*C,NX*C,3),np.uint8);R={};only=sys.argv[1:]
for k,(key,fold,stem,tris) in enumerate(W):
    L=[x for x in T if x.startswith('3D') and x.split('/')[2]==fold and not x.endswith('缩略图.jpg')]
    subprocess.run(['git','-C',SRC,'-c','core.quotepath=off','checkout','-q','HEAD','--']+L,check=True)
    dr=SRC+'/'+'/'.join(L[0].split('/')[:3]);bpy.ops.wm.read_factory_settings(use_empty=True);g=glob.glob(glob.escape(dr)+'/*.gltf')[0];bpy.ops.import_scene.gltf(filepath=g)
    im=sorted(q for q in glob.glob(glob.escape(dr)+'/**/*.jpg',recursive=True));pick=lambda s:next((q for q in im if s in os.path.basename(q) and 'accessor' not in q and 'glass' not in q),None)
    obs=[o for o in bpy.data.objects if o.type=='MESH'];
    if key=='radio': obs=[o for o in obs if not any('accessor' in (m.material.name if m.material else '') for m in o.material_slots)]
    if key in('root','jerry'): obs=obs[:1] if key=='root' else obs
    tot=sum(len(o.data.polygons) for o in obs);P=[];Nn=[];U=[]
    for o in obs:
        w=o.modifiers.new('w','WELD');w.merge_threshold=.0004;m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/max(1,tot*1.6));dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();uv=me.uv_layers.active.data if me.uv_layers.active else None;M=o.matrix_world;Q=M.to_3x3().inverted_safe().transposed();cn=me.corner_normals
        for t in me.loop_triangles:
            for li,vi in zip(t.loops,t.vertices):
                p=M@me.vertices[vi].co;n=(Q@cn[li].vector).normalized();P.append((p.x,p.z,-p.y));Nn.append((n.x,n.z,-n.y));U.append((uv[li].uv.x,1-uv[li].uv.y) if uv else (0,0))
        e.to_mesh_clear()
    P=np.array(P,np.float32);Nn=np.array(Nn,np.float32);U=np.array(U,np.float32);mn,mx=P.min(0),P.max(0);P-=np.array([(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2],np.float32);sz=mx-mn
    U=U-np.floor(U.min(0)+1e-4) if U.max()>1.02 or U.min()<-.02 else U;U=np.clip(U,.004,.996);cx,cy=k%NX,k//NX
    DF=pick('_diff') or pick('diff') or pick('_col') or pick('color');print(key,[os.path.basename(q) for q in im]) if not DF else None;a=cv2.imdecode(np.fromfile(DF,np.uint8),1);n=cv2.imdecode(np.fromfile(pick('_nor_gl') or pick('_nor'),np.uint8),1);r=pick('_arm') or pick('_rough');ar=cv2.imdecode(np.fromfile(r,np.uint8),1) if r else None
    f=lambda i:cv2.resize(i,(C,C),interpolation=cv2.INTER_AREA);a=f(a);n=f(n)
    RC=dict(can=(70,86,72,.95),chest=(62,78,70,.95),pcrate=(58,64,56,.95),torch=(58,70,62,.92),cement=(150,160,164,.82),gen=(66,84,76,.72),pot=(120,128,130,.8),axe=(80,96,110,.5))   # plain army paint, b g r and how much
    if key=='tins': a=cv2.GaussianBlur(a,(0,0),9);a=(np.array([128,136,138],np.float32)*(cv2.GaussianBlur(cv2.cvtColor(f(cv2.imdecode(np.fromfile(DF,np.uint8),1)),cv2.COLOR_BGR2GRAY),(0,0),2.2).astype(np.float32)[:,:,None]/170*.35+.62)).clip(0,255).astype(np.uint8);a[150:]=(a[150:]*np.array([.62,.78,.74])).astype(np.uint8)
    if key=='cement': a=cv2.GaussianBlur(a,(0,0),2.4)
    if key in RC: b_,g_,r_,k_=RC[key];l=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32);m=np.percentile(l,60)+1;a=(a*(1-k_)+np.array([b_,g_,r_],np.float32)*(l/m).clip(.25,1.7)[:,:,None]*k_).clip(0,255).astype(np.uint8)
    if ar is not None:
        ar=f(ar);ao=ar[:,:,2:3].astype(np.float32)/255 if '_arm' in r else 1;a=np.clip(a*(.45+.55*ao),0,255).astype(np.uint8);n[:,:,0]=ar[:,:,1]  # blue of the normal carries roughness
    A[cy*C:cy*C+C,cx*C:cx*C+C]=a;N[cy*C:cy*C+C,cx*C:cx*C+C]=n;U=(U+np.array([cx,cy]))/np.array([NX,NY])
    # share corners
    s=max(1e-6,float(np.abs(P).max()));qp=np.round(P/s*32000).astype(np.int16);qn=np.round(Nn*127).astype(np.int8);qu=np.round(U*65535).astype(np.uint16);K=np.concatenate([qp.astype(np.int32),qn.astype(np.int32),qu.astype(np.int32)],1);uq,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    b=lambda x:base64.b64encode(x.tobytes()).decode();R[key]=dict(s=round(s,4),d=[round(float(v),3) for v in sz],p=b(qp[ix]),n=b(qn[ix]),u=b(qu[ix]),i=b(inv.astype(np.uint16)));print(key,len(inv)//3,'tris',len(ix),'verts size',sz.round(2),os.path.basename(DF))
w=lambda i,q:'data:image/webp;base64,'+base64.b64encode(cv2.imencode('.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()).decode()
open(OUT,'w').write('HGV.load("birch",'+json.dumps(dict(a=w(A,82),n=w(N,84),m=R),separators=(',',':'))+');');print(os.path.getsize(OUT));cv2.imwrite('/tmp/atlas.jpg',A)
