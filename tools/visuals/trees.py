import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *; from meshio import *
import cv2,glob,json
from scipy.cluster.vq import kmeans2
R='/home/claude/dl/zhangjiashu210303__cc0-assets-cn/3D模型/08_植物自然/'; OUT='/home/claude/work/build/nature/'
def matte():
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nt=m.node_tree; img=None
        for n in nt.nodes:
            if n.type=='TEX_IMAGE' and n.image and 'diff' in n.image.name.lower(): img=n
        out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; d=nt.nodes.new('ShaderNodeBsdfDiffuse')
        if img: nt.links.new(img.outputs['Color'],d.inputs['Color'])
        nt.links.new(d.outputs[0],out.inputs['Surface'])
def sub(name,co,tri,uv,mat):
    me=bpy.data.meshes.new(name); u,inv=np.unique(tri.reshape(-1),return_inverse=True); n=len(tri)
    me.vertices.add(len(u)); me.vertices.foreach_set('co',co[u].ravel()); me.loops.add(n*3); me.loops.foreach_set('vertex_index',inv.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*3,3,dtype=np.int32))
    l=me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',uv.ravel()); me.update(); me.validate(); me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def shot(p): render(p); return cv2.imread(p,cv2.IMREAD_UNCHANGED)
CFG={'oak':('海岛树01','leaves',None,120,1.3),'ash':('小型树02','leaves',None,110,1.3),'fir':('中型冷杉树苗','twigs','_a_',150,1.0)}
rng=np.random.default_rng(4); META={}
for key,(d,lk,pick,K,sz) in CFG.items():
    reset(); imp(glob.glob(R+d+'/*.gltf')[0]); o=[o for o in bpy.data.objects if o.type=='MESH' and (not pick or pick in o.name)][0]
    for q in list(bpy.data.objects):
        if q is not o: bpy.data.objects.remove(q)
    matte(); me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    tv=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('vertices',tv); tv=tv.reshape(-1,3); tl=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',tl); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get('material_index',mi)
    uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[tl].reshape(-1,3,2); mats=list(me.materials); H=co[:,2].max()
    leaf=np.isin(mi,[i for i,m in enumerate(mats) if lk in m.name]); cen=co[tv[leaf]].mean(1); LT=np.where(leaf)[0]
    s=cen[rng.choice(len(cen),min(30000,len(cen)),False)]; C,_=kmeans2(s,K,minit='++',seed=3,iter=12)
    from scipy.spatial import cKDTree
    _,lab=cKDTree(C).query(cen); cnt=np.bincount(lab,minlength=K); rad=np.array([np.percentile(np.linalg.norm(cen[lab==k]-C[k],axis=1),90) if cnt[k]>50 else 0 for k in range(K)])
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _,wv=np.unique(np.round(co,3),axis=0,return_inverse=True); wv=wv.reshape(-1); wi=np.where(~leaf)[0]; tw=wv[tv[wi]]; n_=wv.max()+1
    _,cc=connected_components(coo_matrix((np.ones(len(tw)*2),(np.r_[tw[:,0],tw[:,1]],np.r_[tw[:,1],tw[:,2]])),shape=(n_,n_)),directed=False); tc=cc[tw[:,0]]; tcn=co[tv[wi]].mean(1)
    uq,tc=np.unique(tc,return_inverse=True); lo=np.full((len(uq),3),1e9); hi=-lo; np.minimum.at(lo,tc,tcn); np.maximum.at(hi,tc,tcn); dg_=np.linalg.norm(hi-lo,axis=1); thr=np.sort(dg_)[-min(len(dg_),26)]; big=np.zeros(nt,bool); big[wi]=dg_[tc]>=max(thr,.35)
    print('  wood parts',len(uq),'kept tris',big.sum())
    axis=np.array([np.median(cen[:,0]),np.median(cen[:,1])]); print(key,'H',round(float(H),2),'leaf',leaf.sum(),'wood',(~leaf).sum(),'K',(cnt>50).sum(),'rad',np.percentile(rad,[10,50,90]).round(2))
    # bake eight representative clusters
    for m in mats: m.use_backface_culling=False
    o.hide_render=True; world((1,1,1),1.0); sc=cycles(256,256,24,True,False); good=[k for k in np.argsort(-cnt) if cnt[k]>np.median(cnt)*.8]; reps=[good[int(i)] for i in np.linspace(0,len(good)-1,8)]; atlas=np.zeros((1024,1024,4),np.uint8); cam=None
    for j,k in enumerate(reps):
        sel=LT[lab==k]
        # leaves of the cluster plus the wood inside it
        wsel=np.where((~leaf)&(~big)&(np.linalg.norm(co[tv].mean(1)-C[k],axis=1)<rad[k]*.95))[0]; obs=[]
        for ss in (sel,wsel):
            for mm in np.unique(mi[ss]): q=ss[mi[ss]==mm]; obs.append(sub('c',co,tv[q],uv[q],mats[mm]))
        dr=Vector((C[k][0]-axis[0],C[k][1]-axis[1],0.12 if key!='fir' else .5)); dr=dr.normalized() if dr.length>.01 else Vector((1,0,0)); c=Vector(C[k].tolist())
        if key=='fir': dr=Vector((dr.y,-dr.x,.25)).normalized()
        cam=cam_look(c+dr*6,c,50,ortho=rad[k]*2.3); im=shot('/tmp/c.png'); atlas[(j//4)*256:(j//4)*256+256,(j%4)*256:(j%4)*256+256]=im
        for q in obs+[cam]: bpy.data.objects.remove(q)
    up=atlas[:512].copy()
    for j in range(8):
        y,x=(j//4)*256,(j%4)*256; up[y:y+256,x:x+256]=fillalpha(up[y:y+256,x:x+256])
    atlas[:512]=up
    # wood textures
    woods=[i for i,m in enumerate(mats) if lk not in m.name]; slot={}
    for j,i in enumerate(woods[:2]):
        img=[n.image for n in mats[i].node_tree.nodes if n.type=='TEX_IMAGE' and n.image and 'diff' in n.image.name.lower()][0]
        bp=np.array(img.pixels[:],np.float32).reshape(img.size[1],img.size[0],4)[::-1]
        t=cv2.resize((bp[:,:,2::-1]*255).clip(0,255).astype(np.uint8),(512,512),interpolation=cv2.INTER_AREA); atlas[512:,j*512:j*512+512,:3]=t; atlas[512:,j*512:j*512+512,3]=255; slot[i]=j
    cv2.imwrite(OUT+key+'.png',atlas)
    # trunk mesh, decimated. keep the big pieces only
    def trunk(target):
        ob=[]; 
        w=np.where(big)[0]; r=np.hypot(co[tv[w]].mean(1)[:,0]-axis[0],co[tv[w]].mean(1)[:,1]-axis[1])
        for mm in woods[:2]:
            q=w[mi[w]==mm]
            if not len(q): continue
            a=sub('w',co,tv[q],uv[q],mats[mm]); bpy.context.view_layer.objects.active=a; md=a.modifiers.new('w','WELD'); md.merge_threshold=.002; md=a.modifiers.new('d','DECIMATE'); share=target*(.6 if mm==woods[0] and len(woods)>1 else (.4 if len(woods)>1 else 1)); md.ratio=min(1,share/len(q)); P,N,U,_,_=grab(a); j=slot[mm]; U=np.clip(U%1,.004,.996); U=np.stack([j*.5+U[:,0]*.5,.5+U[:,1]*.5],1); ob.append((P,N,U)); bpy.data.objects.remove(a)
        return [np.concatenate(z) for z in zip(*ob)]
    ks=[k for k in range(K) if cnt[k]>50]; mc=np.array([axis[0],axis[1],np.median(cen[:,2])]); ext=np.percentile(np.linalg.norm(cen-mc,axis=1),95)
    def cards(sel,scale,quads):
        P=[];N=[];U=[];E=[]
        for k in sel:
            c=C[k]; r=rad[k]*1.15*scale*sz**.5; out=(c-mc)/ext; ao=np.clip(.45+.6*np.linalg.norm(out),.4,1)*np.clip(.72+.3*(c[2]/H),.6,1); j=rng.integers(8); cu,cv=(j%4)*.25,(j//4)*.25; yaw0=rng.uniform(0,math.pi)
            for q in range(quads):
                yw=yaw0+q*math.pi/quads; tl=rng.uniform(-.35,.35); rt=np.array([math.cos(yw),math.sin(yw),0]); up2=np.array([-math.sin(yw)*math.sin(tl),math.cos(yw)*math.sin(tl),math.cos(tl)]); fl=rng.random()<.5
                n=out/ (np.linalg.norm(out)+1e-6)*.75+np.array([0,0,.55]); n/=np.linalg.norm(n); qs=[(-1,-1),(1,-1),(1,1),(-1,-1),(1,1),(-1,1)]
                for a,b in qs:
                    P.append(c+rt*a*r+up2*b*r); nn=n+rt*a*.28+up2*b*.28; N.append(nn/np.linalg.norm(nn)); u=(1-a)/2 if fl else (1+a)/2; U.append((cu+(.01+u*.98)*.25,cv+(.01+(1-b)/2*.98)*.25)); E.append((ao,np.clip(c[2]/H,0,1),1))
        P,N=np.array(P),np.array(N); sw=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1); return sw(P),sw(N),np.array(U),np.array(E)
    out={}
    for L,(tt,sel,sca,qd) in enumerate([(1300,ks,1,2),(260,ks[::3],1.75,2)]):
        P,N,U=trunk(tt); E=np.stack([np.clip(.6+.4*P[:,1]/H,.5,1),np.clip(P[:,1]/H,0,1)**2*.3,np.zeros(len(P))],1); a,b,c,e=cards(sel,sca,qd); P,N,U,E=np.concatenate([P,a]),np.concatenate([N,b]),np.concatenate([U,c]),np.concatenate([E,e])
        p,n,u,i,e=finish(P,N,U,E); out['l%d'%L]=pack(p,n,u,i,e); print('  LOD',L,out['l%d'%L]['t'],'tris',len(p),'verts')
    out['h']=float(H); json.dump(out,open(OUT+key+'.json','w'))
