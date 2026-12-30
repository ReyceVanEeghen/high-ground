"""a quick look, without the game: python3 view.py out.jpg army.maker [pose]"""
import bpy,math,importlib; from lib import *
def look(ds,path,cam,to,lens=60,w=1000,h=1100,spp=20):
    s=bpy.context.scene; 
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=False; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Standard'; w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; b=w_.node_tree.nodes['Background']; b.inputs[0].default_value=(.55,.62,.72,1); b.inputs[1].default_value=.7
    l=bpy.data.lights.new('s','SUN'); l.energy=3.4; l.angle=.03; l.color=(1,.94,.85); o=bpy.data.objects.new('s',l); o.rotation_euler=(math.radians(48),0,math.radians(30)); s.collection.objects.link(o)
    for d,off,rz in ds:
        P=d['P']; c,sn=math.cos(rz),math.sin(rz); P=np.c_[P[:,0]*c+P[:,2]*sn,P[:,1],-P[:,0]*sn+P[:,2]*c]+np.array(off); N=d['N']; N=np.c_[N[:,0]*c+N[:,2]*sn,N[:,1],-N[:,0]*sn+N[:,2]*c]
        me=bpy.data.meshes.new('m'); me.from_pydata(np.c_[P[:,0],-P[:,2],P[:,1]].tolist(),[],d['I'].tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.normals_split_custom_set_from_vertices(np.c_[N[:,0],-N[:,2],N[:,1]].tolist())
        C=d['C'].copy(); t=d['T'][:,None]; C=C*(1-t)+C*2*np.array([.42,.035,.030])*t; a=me.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype(np.float32).ravel())
        met=np.isin(d['L'],[LAY.index('paint'),LAY.index('plate'),LAY.index('mail')])&(d['T']<.1)&~((d['C'][:,0]>d['C'][:,2]*6)); f=d['I']
        for k,(rg,mt_) in enumerate(((.8,0.),(.32,.85))):
            m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rg; b.inputs['Metallic'].default_value=mt_; n=m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name='C'; m.node_tree.links.new(n.outputs[0],b.inputs['Base Color']); me.materials.append(m)
        me.polygons.foreach_set('material_index',met[f[:,0]].astype(int)); o=bpy.data.objects.new('m',me); s.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_start=.01; o=bpy.data.objects.new('c',c); f=lambda p:Vector((p[0],-p[2],p[1])); o.location=f(cam); o.rotation_euler=(f(to)-f(cam)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o); s.camera=o; s.render.filepath=path; s.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
_an=None
def poses():
    global _an
    if _an is None: d=packed('art-eras.js','e')['anim']; _an=(np.frombuffer(base64.b64decode(d['d']),np.float16).reshape(d['frames'],d['bones'],3,4).astype(float),d['clips'])
    return _an
def posed(d,clip='sidle',x=0.):
    X,C=poses(); a,n=C[clip][:2]; M=X[a+int(round(x*(n-1)))]; W=d['W']; A=np.einsum('nb,bij->nij',W[:,:min(W.shape[1],len(M))],M[:W.shape[1]]); e=dict(d); e['P']=np.einsum('nij,nj->ni',A[:,:,:3],d['P'])+A[:,:,3]; N=np.einsum('nij,nj->ni',A[:,:,:3],d['N']); e['N']=N/np.linalg.norm(N,axis=1,keepdims=True); return e
def skinbody():
    F=[f for f in BF]; P,F,N,src=split(BODY,BF[BODY[BF][:,:,1].max(1)>.12],80); return dict(P=P,N=N,I=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]),C=np.tile([.42,.25,.17],(len(P),1)),T=np.zeros(len(P)),L=np.zeros(len(P),int),W=BW[src])
def four(m):
    m.parts=[p for p in m.parts if not(p['W'][:,BI['lowerarm_l']].min()>.99)]; return m
if __name__=='__main__':
    import sys,time; out,what=sys.argv[1:3]; clip=sys.argv[3] if len(sys.argv)>3 else 'sidle'; a,b=what.split('.'); t=time.time(); fn=getattr(importlib.import_module(a),b); m=fn(int(sys.argv[4]) if len(sys.argv)>4 else 0); m=four(m) if 'bare' in out else m; d=m.bake(int(sys.argv[5]) if len(sys.argv)>5 else 24); print('points',len(d['P']),'faces',len(d['I']),round(time.time()-t,1),'s')
    e=posed(d,clip,.0); sk=posed(skinbody(),clip,.0); look([(e,(-.95,0,0),.35),(sk,(-.95,0,0),.35),(e,(0,0,0),-1.0),(sk,(0,0,0),-1.0),(e,(.95,0,0),3.5),(sk,(.95,0,0),3.5)],out,(0,1.25,4.2),(0,.98,0),50,1800,1250)
