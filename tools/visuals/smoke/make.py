# raw puffs -> one opaque picture (colour channels left, density right) inside visuals/hg-smoke.js
import sys,base64,io,numpy as np
from PIL import Image
a=np.frombuffer(open(sys.argv[1],'rb').read(),np.uint8).reshape(512,512,4)
im=np.concatenate([a[:,:,:3],np.repeat(a[:,:,3:],3,2)],1);b=io.BytesIO();Image.fromarray(im).save(b,'WEBP',quality=82,method=6)
open(sys.argv[2],'w').write('/* Four billowing puffs, shaped with FastNoiseLite (MIT) by tools/visuals/smoke. Left half: which way each spot faces, and its tone. Right half: how thick it is. */\nif(window.HGV)HGV.puffs="data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'";\n');print(len(b.getvalue()),'bytes')
