"""Packs the two strips into visuals/hg-smoke.js: python3 pack.py dirt smoke  (the .npy files). Colours in the left half, thickness in the right"""
import sys,numpy as np,io,base64,re,json,os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../visuals/');out=[]
for k,f,q in(('d',sys.argv[1],52),('s',sys.argv[2],82)):
    a=np.load(f+'.npy').copy()
    if k=='s':a[...,2]/=1.5
    # colour runs on under the edges, so that the packing does not bleed darkness into them
    from scipy.ndimage import gaussian_filter
    w=a[...,3:];c=a[...,:3]*w;acc=c.copy();W=w.copy()
    for s in(3,8):
        acc+=np.stack([gaussian_filter(c[...,i],s) for i in range(3)],2)*.02;W+=gaussian_filter(w[...,0],s)[...,None]*.02
    c=acc/np.maximum(W,1e-4)
    n=a.shape[0];im=np.zeros((n,n*2,3));im[:,:n]=c;im[:,n:]=w;b=io.BytesIO();Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8)).save(b,'webp',quality=q,method=6);d=b.getvalue();print(k,n,len(d));out.append(k+':"data:image/webp;base64,'+base64.b64encode(d).decode()+'"')
p=R+'hg-smoke.js';s=open(p).read();s=re.sub(r'\n/\* bursts:.*',"",s,flags=re.S).rstrip('\n')
open(p,'w').write(s+"\n/* bursts: earth thrown by a shell, and burning gas that turns to smoke, 36 pictures each, simulated by tools/visuals/blast (own work) */\nif(window.HGV)HGV.bursts={"+','.join(out)+"};\n")
S=json.load(open(sys.argv[2]+'.json'))['S'];p=R+'hg-blast.js';s=open(p).read();s=re.sub(r'/\*SMOKE\*/.*?/\*END\*/','/*SMOKE*/'+json.dumps(S).replace(' ','').replace('0.','.')+'/*END*/',s,flags=re.S);open(p,'w').write(s)
