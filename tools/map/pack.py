# writes map/<era>.webp and the data block of map/hg-map.js
import json,re,os,sys
from PIL import Image
W='/home/claude/work/map/'; M=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','map'); o={}
# only the maps named are repacked: python3 pack.py gk
s=open(M+'/hg-map.js').read(); o=json.loads(re.search(r'FX=(\{.*?\});\n',s,re.S).group(1))
for e in sys.argv[1:] or('gk','jp','ww','rome','med','nap','scifi'):
    Image.open(W+f'atlas_{e}.png').save(f'{M}/{e}.webp',quality=77,method=6); d=json.load(open(W+f'atlas_{e}.json')); o[e]=d; print(e,os.path.getsize(f'{M}/{e}.webp')//1024,'KB')
s=re.sub(r'FX=\{.*?\};\n',lambda m:'FX='+json.dumps(o,separators=(',',':'))+';\n',s,count=1,flags=re.S); open(M+'/hg-map.js','w').write(s); print('data',len(json.dumps(o,separators=(',',':'))))
