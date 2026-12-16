import bpy,math,sys,os,mathutils
from mathutils import Vector,Matrix,Quaternion,Euler
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def cycles(w,h,samples=12,film=False,denoise=True):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=denoise
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.film_transparent=film
    s.cycles.max_bounces=4; s.render.threads_mode='FIXED'; s.render.threads=2; s.view_settings.view_transform='Standard'
    return s
def world(col=(.5,.55,.62),st=.9):
    w=bpy.data.worlds.new('W'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=st
def sun(rot=(math.radians(50),0,math.radians(35)),e=3.2):
    l=bpy.data.lights.new('S','SUN'); l.energy=e; l.angle=.05; o=bpy.data.objects.new('S',l); o.rotation_euler=rot; bpy.context.scene.collection.objects.link(o); return o
def cam_look(eye,at,lens=50,ortho=None):
    c=bpy.data.cameras.new('C'); o=bpy.data.objects.new('C',c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o
    o.location=eye; d=Vector(at)-Vector(eye); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_end=5000; c.clip_start=.01
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    return o
def bbox(objs):
    mn=Vector((1e9,)*3); mx=Vector((-1e9,)*3); dg=bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type!='MESH': continue
        e=o.evaluated_get(dg)
        for c in e.bound_box:
            p=e.matrix_world@Vector(c)
            for i in range(3): mn[i]=min(mn[i],p[i]); mx[i]=max(mx[i],p[i])
    return mn,mx
def imp(path):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]
def render(path):
    s=bpy.context.scene; s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
def args():
    return sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
