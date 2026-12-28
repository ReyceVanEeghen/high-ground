"""The listening page as three files that can be put anywhere: the page, the effects and the music. python3 tools/sound/listen.py out"""
import re,sys,shutil,glob,os,json
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');o=sys.argv[1];os.makedirs(o,exist_ok=True);at={}
for name,pat in (('sounds.mp3','*.mp3'),('music.mp3','music/*.mp3')):
    b=b''
    for f in sorted(glob.glob(R+'/sound/'+pat)):
        d=open(f,'rb').read();at[os.path.relpath(f,R+'/sound')[:-4]]=[name,len(b),len(d)];b+=d
    open(o+'/'+name,'wb').write(b)
t=re.search(r'const DB=(\{[^}]*\})',open(R+'/sound/hg-moments.js').read()).group(1)
h=open(R+'/tools/sound/listen.html').read()
for a,b in (('/*TRIM*/{}/*END*/',t),('/*AT*/{}/*END*/',json.dumps(at,separators=(',',':'))),('<script src="../../sound/hg-close.js"></script>','<script>'+open(R+'/sound/hg-close.js').read()+'</script>')):
    assert h.count(a)==1,a; h=h.replace(a,b)
open(o+'/index.html','w').write(h)
