import sys; sys.path.insert(0,'/home/claude/work/bl'); sys.path.insert(0,'/home/claude/work'); sys.path.insert(0,'/home/claude/reycevaneeghen/high-ground/tools/visuals')
from common import *
from meshio import *
from glb import *
import numpy as np,json
D='/home/claude/dl/Dallolz__moorfall-assets/'; g=G(D+'outfits/Male_Peasant.glb'); R=g.globals(); d={n.get('name','').lower():np.array(R[i]).tolist() for i,n in enumerate(g.j['nodes'])}
json.dump(d,open('/tmp/man/rest.json','w'))
for k,v in d.items():
    if k.endswith('_r') or 'index' in k or 'ring' in k: continue
    print(k,np.array(v)[:3,3].round(3))
