import bpy,numpy as np,math
from mathutils import Vector
def scene(w=900,h=600,spp=24):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=spp; s.cycles.use_denoising=False; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Standard'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True; w_.node_tree.nodes['Background'].inputs[0].default_value=(.55,.62,.72,1); w_.node_tree.nodes['Background'].inputs[1].default_value=.55
    l=bpy.data.lights.new('s','SUN'); l.energy=3.2; l.angle=.03; l.color=(1,.94,.85); o=bpy.data.objects.new('s',l); o.rotation_euler=(math.radians(50),0,math.radians(35)); s.collection.objects.link(o); return s
def mesh(P,F,col=None,off=(0,0,0),rough=.55,smooth=True,rz=0,name='m'):
    P=np.asarray(P); c,s_=math.cos(rz),math.sin(rz); P=np.c_[P[:,0]*c+P[:,2]*s_,P[:,1],-P[:,0]*s_+P[:,2]*c]+np.array(off); Q=np.c_[P[:,0],-P[:,2],P[:,1]]   # y up -> z up
    m=bpy.data.meshes.new(name); m.from_pydata(Q.tolist(),[],[list(map(int,f)) for f in F]); 
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    mt=bpy.data.materials.new('m'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if col is not None and np.ndim(col)==2:
        a=m.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel()); n=mt.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name='C'; mt.node_tree.links.new(n.outputs[0],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*(col if col is not None else (.62,.42,.32)),1)
    m.materials.append(mt); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o
def shoot(path,pos,look,lens=85):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.clip_start=.01; o=bpy.data.objects.new('c',c); f=lambda p:Vector((p[0],-p[2],p[1])); o.location=f(pos); o.rotation_euler=(f(look)-f(pos)).to_track_quat('-Z','Y').to_euler(); s=bpy.context.scene; s.collection.objects.link(o); s.camera=o; s.render.filepath=path; s.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
