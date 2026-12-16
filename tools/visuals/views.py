# views.py out.png cell file [hide,names] : front, side, back, 3/4 renders side by side
import sys; sys.path.insert(0,'/home/claude/work/bl')
from common import *
import numpy as np
a=args(); out,cell,f=a[0],int(a[1]),a[2]; hide=a[3].split(',') if len(a)>3 and a[3] else []
angs=[float(x) for x in a[4].split(',')] if len(a)>4 else [0,90,180,35]
reset(); objs=imp(f) if not f.endswith('.blend') else (bpy.ops.wm.open_mainfile(filepath=f),list(bpy.data.objects))[1]
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere') or any(h and h in o.name for h in hide): bpy.data.objects.remove(o)
ms=[o for o in bpy.data.objects if o.type=='MESH' and not o.hide_render]; mn,mx=bbox(ms); c=(mn+mx)/2
world(); sun((math.radians(48),0,math.radians(30)),3); s=cycles(cell,cell,14); H=max(mx-mn)*1.06
cam=cam_look(c+Vector((0,-20,0)),c,50,ortho=H); ims=[]
for i,an in enumerate(angs):
    t=math.radians(an); d=Vector((math.sin(t),-math.cos(t),.18)); cam.location=c+d*20; cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
    render(f'/tmp/_v{i}.png'); im=bpy.data.images.load(f'/tmp/_v{i}.png',check_existing=False); px=np.array(im.pixels[:]).reshape(cell,cell,4); ims.append(px)
S=np.concatenate(ims,1); im=bpy.data.images.new('S',S.shape[1],S.shape[0]); im.pixels=S.ravel().tolist(); im.filepath_raw=out; im.file_format='PNG'; im.save()
