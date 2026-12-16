# preview.py outdir size view file...   view: f|q (front / three-quarter)
import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *
a=args(); out,size,view=a[0],int(a[1]),a[2]
for f in a[3:]:
    reset(); objs=imp(f); [bpy.data.objects.remove(o) for o in list(objs) if o.type=='MESH' and o.name.startswith('Icosphere')]; objs=[o for o in bpy.data.objects]; ms=[o for o in objs if o.type=='MESH']; mn,mx=bbox(ms); c=(mn+mx)/2; r=(mx-mn).length/2
    tris=sum(len(o.data.loop_triangles) or sum(len(p.vertices)-2 for p in o.data.polygons) for o in ms)
    world(); sun(); d=Vector((.1,-1,.12)) if view=='f' else Vector((.75,-1,.45)); d.normalize()
    cam_look(c+d*r*2.75,c,50); cycles(size,size,10)
    n=os.path.splitext(os.path.basename(f))[0]
    print('INFO',n,'tris',tris,'size',[round(x,2) for x in (mx-mn)],'meshes',[(o.name,len(o.data.vertices)) for o in ms][:8],'actions',[x.name for x in bpy.data.actions][:6],len(bpy.data.actions),'mats',[m.name for m in bpy.data.materials][:8])
    render(f'{out}/{n}.png')
