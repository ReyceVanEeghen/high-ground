# rounds texture coordinates to 1/2048 so the soldier packs compress better. No change to the format, and a fifth of a pixel at most on a 512 texture.
import json,base64,numpy as np,gzip
V='/home/claude/reycevaneeghen/high-ground/visuals/'
for f in('art-eras.js','art-units.js'):
    s=open(V+f).read(); i,j=s.index('{'),s.rindex(')'); d=json.loads(s[i:j]); n=0
    def sq(m):
        global n
        if m.get('uf'): u=np.frombuffer(base64.b64decode(m['u']),np.float32); m['u']=base64.b64encode((np.round(u*2048)/2048).astype(np.float32).tobytes()).decode()
    for k in d['mesh']:
        for m in d['mesh'][k]: sq(m)
    for k in('horse','bard'):
        for m in (d.get(k) or []) if isinstance(d.get(k),list) else []: sq(m)
    o=s[:i]+json.dumps(d,separators=(',',':'))+s[j:]; print(f,'gz',len(gzip.compress(s.encode(),6)),'->',len(gzip.compress(o.encode(),6))); open(V+f,'w').write(o)
