import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *
import glob
for d in args():
    reset(); f=glob.glob(d+'/*.gltf')[0]; imp(f); mn,mx=bbox(bpy.data.objects)
    print('##',d.split('/')[-1],[round(x,2) for x in mn],[round(x,2) for x in mx])
    for o in bpy.data.objects:
        if o.type=='MESH': print('   ',o.name[:40],len(o.data.polygons),[(m.name if m else None) for m in o.data.materials],[round(x,2) for x in o.location],[round(x,2) for x in o.dimensions])
