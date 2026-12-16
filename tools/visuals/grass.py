import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *; from meshio import *
import cv2,glob
R='/home/claude/dl/zhangjiashu210303__cc0-assets-cn/3D模型/08_植物自然/'; OUT='/home/claude/work/build/nature/'
g1='中型草丛01';g2='中型草丛02';be='草百慕大01'
# cell: list of (model, name filter, count, spread m, scale), ortho width m
C=[([(g1,'large_a',4,.12,1),(g1,'mid_a',5,.14,1.2)],.4),([(g1,'large_b',4,.12,1.1),(g1,'mid_c',5,.14,1.3)],.4),([(g1,'mid',9,.14,1.45)],.4),([(g2,'_e',3,.08,1),(g2,'_c',5,.12,1.1)],.46),
   ([(g2,'_d',5,.12,1),(g2,'_b',6,.13,1.2)],.4),([('蒲公英01','_a_',1,.0,1.3),('蒲公英01','_c_',2,.12,1.3),(g1,'large_b',3,.13,1.1)],.4),([('杂草植物02','_a_',3,.1,1.4),(g1,'mid',6,.13,1.4)],.4),([('荨麻植物','',2,.07,.5),('蕨类02','fern_02_d',2,.07,.6)],.42)]
rng=np.random.default_rng(2); atlas=np.zeros((512,1024,4),np.uint8)
for j,(parts,w) in enumerate(C):
    reset()
    for d,f,n,sp,sc in parts:
        new=imp(glob.glob(R+d+'/*.gltf')[0]); src=[o for o in new if o.type=='MESH' and f in o.name]; 
        for k in range(n):
            o=src[k%len(src)]; c=o.copy(); bpy.context.scene.collection.objects.link(c); c.parent=None; c.location=(rng.uniform(-sp,sp),rng.uniform(-sp,sp),-.01); c.rotation_euler=(0,0,rng.uniform(0,6.28)); s=sc*rng.uniform(.85,1.15); c.scale=(s,s,s)
        for o in new: o.hide_render=True; 
    for m in bpy.data.materials:
        nt=m.node_tree
        if not nt: continue
        img=[n for n in nt.nodes if n.type=='TEX_IMAGE' and n.image and 'diff' in n.image.name.lower()]; out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL']
        if not img or not out: continue
        a=nt.nodes.new('ShaderNodeBsdfDiffuse'); b=nt.nodes.new('ShaderNodeBsdfTranslucent'); x=nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value=.35
        for q in (a,b): nt.links.new(img[0].outputs['Color'],q.inputs['Color'])
        nt.links.new(a.outputs[0],x.inputs[1]); nt.links.new(b.outputs[0],x.inputs[2]); bw=nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(img[0].outputs['Color'],bw.inputs[0]); gt=nt.nodes.new('ShaderNodeMath'); gt.operation='GREATER_THAN'; gt.inputs[1].default_value=.012; nt.links.new(bw.outputs[0],gt.inputs[0]); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); y=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(gt.outputs[0],y.inputs[0]); nt.links.new(tr.outputs[0],y.inputs[1]); nt.links.new(x.outputs[0],y.inputs[2]); nt.links.new(y.outputs[0],out[0].inputs['Surface'])
    world((1,1,1),1); cycles(256,256,48,True,False).cycles.transparent_max_bounces=16; cam_look(Vector((0,-5,w/2+.9)),Vector((0,0,w/2-.035)),50,ortho=w); render('/tmp/g.png')
    im=fillalpha(cv2.imread('/tmp/g.png',cv2.IMREAD_UNCHANGED)); y,x=(j//4)*256,(j%4)*256; atlas[y:y+256,x:x+256]=im
cv2.imwrite(OUT+'grass.png',atlas)
